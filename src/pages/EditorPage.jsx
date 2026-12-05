import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { LuPlus, LuListTree, LuPalette, LuSettings2, LuClipboardCheck, LuFileText, LuHistory } from 'react-icons/lu';
import HistoryPanel, { useAutoSnapshots } from '../editor/HistoryPanel';
import CommandPalette from '../editor/CommandPalette';
import FindReplace from '../editor/FindReplace';
import Tour, { useTour } from '../editor/Tour';
import { copySection, sectionFromClipboard } from '../lib/clipboard';
import ResumeCanvas from '../resume/ResumeCanvas';
import ResumePanel from '../resume/ResumePanel';
import { useProjects } from '../store/projects';
import { EditorProvider, useEditor } from '../store/editor';
import { useToast } from '../store/toast';
import TopBar from '../editor/TopBar';
import Canvas from '../editor/Canvas';
import Inspector from '../editor/Inspector';
import ExportDialog from '../editor/ExportDialog';
import PreviewOverlay from '../editor/PreviewOverlay';
import { printResume, printSite } from '../lib/print';
import { AddPanel, LayersPanel, ThemePanel, SettingsPanel, ChecklistPanel } from '../editor/panels';
import { analyse } from '../lib/health';
import { getDef } from '../sections/registry';
import { Modal, Spinner, Kbd, mod } from '../ui';
import { cx } from '../lib/utils';

const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('buildit') : null;
// Identifies this tab so it can tell its own saves from another tab's
const TAB_ID = Math.random().toString(36).slice(2);

const RAIL = [
  { id: 'resume', label: 'Résumé design & export', icon: LuFileText, key: 'R', mode: 'resume' },
  { id: 'add', label: 'Add section', icon: LuPlus, key: 'A' },
  { id: 'layers', label: 'Page outline', icon: LuListTree, key: 'L' },
  { id: 'theme', label: 'Theme', icon: LuPalette, key: 'T', mode: 'site' },
  { id: 'settings', label: 'Site settings', icon: LuSettings2, key: ',', mode: 'site' },
  { id: 'checklist', label: 'Launch checklist', icon: LuClipboardCheck, key: 'K', mode: 'site' },
  { id: 'history', label: 'Version history', icon: LuHistory, key: 'H' },
];

function ShortcutsDialog({ open, onClose }) {
  const rows = [
    ['Command palette', [mod, 'K']],
    ['Undo', [mod, 'Z']],
    ['Redo', [mod, '⇧', 'Z']],
    ['Duplicate selected section', [mod, 'D']],
    ['Copy / paste section (works across portfolios)', [mod, 'C / V']],
    ['Find & replace', [mod, '⇧', 'F']],
    ['Delete selected section', ['Del']],
    ['Move section up / down', ['Alt', '↑ / ↓']],
    ['Cycle the section’s layout', ['⇧', 'L']],
    ['Deselect', ['Esc']],
    ['Save now', [mod, 'S']],
    ['Add section', ['A']],
    ['Page outline', ['L']],
    ['Theme', ['T']],
    ['Launch checklist', ['K']],
    ['Version history', ['H']],
    ['Desktop / tablet / phone preview', ['1', '2', '3']],
    ['Switch website ↔ résumé', ['R']],
    ['Full-screen preview', ['P']],
    ['Show shortcuts', ['?']],
    ['Replay the editor tour', ['Palette → “tour”']],
  ];
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts" size="sm">
      <dl className="divide-y divide-ink/10">
        {rows.map(([label, keys]) => (
          <div key={label} className="flex items-center justify-between gap-4 py-2">
            <dt className="text-[13px] text-ink-700">{label}</dt>
            <dd className="flex gap-1">{keys.map((k) => <Kbd key={k}>{k}</Kbd>)}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}

function Workspace({ initialMode }) {
  const editor = useEditor();
  const { project, selectedId, actions } = editor;
  const toast = useToast();
  const [panel, setPanel] = useState(initialMode === 'resume' ? 'resume' : project.sections.length ? 'layers' : 'add');
  const [insertAt, setInsertAt] = useState(null);
  const [device, setDevice] = useState('desktop');
  const [exportOpen, setExportOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const tour = useTour();
  const [conflict, setConflict] = useState(false);
  const projects = useProjects();

  // Another tab saved this same portfolio: offer a clear choice instead of silently overwriting
  useEffect(() => {
    if (!channel) return;
    const onMsg = (ev) => {
      const m = ev.data;
      if (m?.type === 'saved' && m.id === project.id && m.tab !== TAB_ID) setConflict(true);
    };
    channel.addEventListener('message', onMsg);
    return () => channel.removeEventListener('message', onMsg);
  }, [project.id]);

  const loadLatest = async () => {
    const latest = await projects.get(project.id);
    if (latest) actions.restore(latest);
    setConflict(false);
    toast.success('Loaded the latest version from the other tab', { action: { label: 'Undo', onClick: actions.undo } });
  };

  const copySelected = () => {
    const s = project.sections.find((x) => x.id === selectedId);
    if (!s) return;
    if (copySection(s)) toast.success('Section copied — paste it here or in any other portfolio');
    else toast.error('That section is too large to copy (try smaller images).');
  };
  const paste = () => {
    const s = sectionFromClipboard();
    if (!s) return toast.info('Nothing to paste yet — select a section and press Ctrl+C first.');
    const i = project.sections.findIndex((x) => x.id === selectedId);
    actions.insert(s, i >= 0 ? i + 1 : project.sections.length);
    toast.success('Section pasted');
  };
  useAutoSnapshots();
  const [frameDoc, setFrameDoc] = useState(null);
  const [mode, setModeState] = useState(() => initialMode || (sessionStorage.getItem(`buildit:mode:${project.id}`) === 'resume' ? 'resume' : 'site'));
  const [pages, setPages] = useState(1);
  const [resumeDoc, setResumeDoc] = useState('resume');
  const setMode = (m) => {
    setModeState(m);
    sessionStorage.setItem(`buildit:mode:${project.id}`, m);
    setPanel(m === 'resume' ? 'resume' : 'layers');
  };
  useEffect(() => {
    if (mode === 'resume' && panel === null) setPanel('resume');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const issues = useMemo(() => analyse(project).blocking, [project]);

  const openPanel = (id) => setPanel((p) => (p === id && id !== 'add' ? null : id));

  const insert = useCallback((index) => {
    setInsertAt(index);
    setPanel('add');
  }, []);

  // Keyboard shortcuts — bound to the app window and the canvas iframe
  const handler = useRef(null);
  handler.current = (e) => {
    const el = e.target;
    const typing = el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
    const cmd = e.metaKey || e.ctrlKey;
    const k = e.key.toLowerCase();
    if (cmd && k === 'z' && !typing) {
      e.preventDefault();
      e.shiftKey ? actions.redo() : actions.undo();
      return;
    }
    if (cmd && k === 'y' && !typing) {
      e.preventDefault();
      actions.redo();
      return;
    }
    if (cmd && k === 'k') {
      e.preventDefault();
      setPaletteOpen((o) => !o);
      return;
    }
    if (cmd && e.shiftKey && k === 'f') {
      e.preventDefault();
      setFindOpen(true);
      return;
    }
    if (cmd && k === 's') {
      e.preventDefault();
      actions.flush().then(() => toast.success('Saved'));
      return;
    }
    if (typing || document.querySelector('[role="dialog"]')) return;
    const hasTextSelection = !!(el?.ownerDocument?.getSelection?.()?.toString() || window.getSelection?.()?.toString());
    if (cmd && k === 'c' && selectedId && !hasTextSelection) {
      e.preventDefault();
      copySelected();
    } else if (cmd && k === 'v') {
      e.preventDefault();
      paste();
    } else if (cmd && k === 'd' && selectedId) {
      e.preventDefault();
      actions.duplicate(selectedId);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
      e.preventDefault();
      actions.remove(selectedId);
    } else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && selectedId) {
      e.preventDefault();
      const i = project.sections.findIndex((s) => s.id === selectedId);
      actions.move(selectedId, i + (e.key === 'ArrowUp' ? -1 : 1));
    } else if (e.shiftKey && k === 'l' && selectedId && mode === 'site') {
      // Cycle the selected section's layouts
      e.preventDefault();
      const s = project.sections.find((x) => x.id === selectedId);
      const vs = getDef(s?.type)?.variants || [];
      if (vs.length > 1) {
        const next = vs[(vs.findIndex((v) => v.value === s.style.variant) + 1) % vs.length];
        actions.style(selectedId, { variant: next.value });
        toast.info(`Layout: ${next.label}`);
      }
    } else if (e.key === 'Escape') {
      actions.select(null);
    } else if (!cmd && !e.altKey) {
      if (e.key === '?') setShortcutsOpen(true);
      else if (k === 'r') setMode(mode === 'resume' ? 'site' : 'resume');
      else if (k === 'p') setPreviewOpen(true);
      else if (k === 'a') insert(null);
      else if (k === 'l') openPanel('layers');
      else if (k === 'h') openPanel('history');
      else if (k === 't' && mode === 'site') openPanel('theme');
      else if (k === 'k' && mode === 'site') openPanel('checklist');
      else if (k === ',' && mode === 'site') openPanel('settings');
      else if (k === '1') setDevice('desktop');
      else if (k === '2') setDevice('tablet');
      else if (k === '3') setDevice('mobile');
    }
  };
  useEffect(() => {
    const fn = (e) => handler.current(e);
    window.addEventListener('keydown', fn);
    frameDoc?.addEventListener('keydown', fn);
    return () => {
      window.removeEventListener('keydown', fn);
      frameDoc?.removeEventListener('keydown', fn);
    };
  }, [frameDoc]);

  const print = useCallback(
    (what) => {
      const run = what === 'site' ? printSite(project) : printResume(project, what === 'letter' ? 'letter' : 'resume');
      return run.catch((e) => {
        console.error(e);
        toast.error('Couldn’t open the print dialog. Please try again.');
      });
    },
    [project, toast]
  );

  useEffect(() => {
    document.title = `${project.name} — BuildIt`;
  }, [project.name]);

  const panels = {
    add: <AddPanel insertAt={insertAt} setInsertAt={setInsertAt} onClose={() => { setPanel(null); setInsertAt(null); }} />,
    layers: <LayersPanel onClose={() => setPanel(null)} onAdd={() => insert(null)} />,
    theme: <ThemePanel onClose={() => setPanel(null)} />,
    settings: <SettingsPanel onClose={() => setPanel(null)} />,
    checklist: <ChecklistPanel onClose={() => setPanel(null)} openPanel={setPanel} />,
    resume: <ResumePanel onClose={() => setPanel(null)} pages={pages} doc={resumeDoc} setDoc={setResumeDoc} />,
    history: <HistoryPanel onClose={() => setPanel(null)} />,
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-paper">
      <TopBar onPreview={() => setPreviewOpen(true)} onPalette={() => setPaletteOpen(true)} mode={mode} setMode={setMode} device={device} setDevice={setDevice} onExport={() => setExportOpen(true)} onShortcuts={() => setShortcutsOpen(true)} />
      <div className="flex min-h-0 flex-1">
        <nav data-tour="rail" aria-label="Editor tools" className="flex w-[52px] shrink-0 flex-col items-center gap-1 border-r border-ink/10 bg-white py-2.5">
          {RAIL.filter((r) => (!r.mode || r.mode === mode) && r.id !== 'history').map((r) => (
            <button
              key={r.id}
              onClick={() => (r.id === 'add' ? (panel === 'add' ? setPanel(null) : insert(null)) : openPanel(r.id))}
              aria-pressed={panel === r.id}
              title={`${r.label} (${r.key})`}
              aria-label={r.label}
              className={cx('relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors', panel === r.id ? 'bg-ink text-paper-50' : 'text-ink-600 hover:bg-ink/[0.06] hover:text-ink')}
            >
              <r.icon className="h-[18px] w-[18px]" />
              {r.id === 'checklist' && issues > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-flame px-1 text-[10px] font-bold text-white">{issues > 9 ? '9+' : issues}</span>
              )}
            </button>
          ))}
          <div className="mt-auto" />
          <button
            onClick={() => openPanel('history')}
            aria-pressed={panel === 'history'}
            title="Version history (H)"
            aria-label="Version history"
            className={cx('flex h-10 w-10 items-center justify-center rounded-lg transition-colors', panel === 'history' ? 'bg-ink text-paper-50' : 'text-ink-600 hover:bg-ink/[0.06] hover:text-ink')}
          >
            <LuHistory className="h-[18px] w-[18px]" />
          </button>
        </nav>
        {panel && <aside className="w-[300px] shrink-0 animate-fade-in border-r border-ink/10 bg-white" aria-label="Editor panel">{panels[panel]}</aside>}
        <div data-tour="canvas" className="relative flex min-w-0 flex-1">
        {conflict && (
          <div role="alert" className="absolute inset-x-4 top-4 z-30 flex animate-fade-up items-center gap-3 rounded-xl bg-ink px-4 py-3 text-[13px] text-paper-50 shadow-pop">
            <span className="flex-1">This portfolio was just changed in another tab. Which version do you want to keep?</span>
            <button onClick={loadLatest} className="btn btn-sm bg-white text-ink hover:bg-paper-100">Load the other tab’s version</button>
            <button onClick={() => { setConflict(false); actions.flush(); }} className="btn btn-sm text-paper-50 hover:bg-white/10">Keep mine</button>
          </div>
        )}
        {mode === 'resume' ? <ResumeCanvas onPages={setPages} doc={resumeDoc} /> : <Canvas device={device} onInsert={insert} onDocument={setFrameDoc} />}
        </div>
        <Inspector />
      </div>
      <PreviewOverlay open={previewOpen} onClose={() => setPreviewOpen(false)} project={project} mode={mode} flush={actions.flush} resumeDoc={resumeDoc} />
      <ExportDialog onPrint={print} mode={mode} open={exportOpen} onClose={() => setExportOpen(false)} project={project} flush={actions.flush} onOpenChecklist={() => { setExportOpen(false); setPanel('checklist'); }} />
      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <Tour open={tour.open} onClose={tour.close} />
      <FindReplace open={findOpen} onClose={() => setFindOpen(false)} />
      <CommandPalette onPreview={() => setPreviewOpen(true)} onPrint={print} onFind={() => setFindOpen(true)} onCopy={copySelected} onPaste={paste} open={paletteOpen} onClose={() => setPaletteOpen(false)} mode={mode} setMode={setMode} setPanel={setPanel} setDevice={setDevice} onExport={() => setExportOpen(true)} />
    </div>
  );
}

export default function EditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const initialMode = params.get('mode') === 'resume' ? 'resume' : params.get('mode') === 'site' ? 'site' : null;
  const projects = useProjects();
  const [project, setProject] = useState(undefined);

  useEffect(() => {
    let alive = true;
    projects.get(id).then((p) => alive && setProject(p));
    return () => {
      alive = false;
    };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep onSave stable: projects.save changes identity whenever the list updates.
  const saveRef = useRef(projects.save);
  saveRef.current = projects.save;
  const onSave = useCallback(async (p) => {
    await saveRef.current(p);
    channel?.postMessage({ type: 'saved', id: p.id, tab: TAB_ID });
  }, []);

  if (project === undefined) {
    return <div className="flex h-screen items-center justify-center bg-paper text-ink-600"><Spinner className="h-5 w-5" /></div>;
  }
  if (project === null) {
    return (
      <div className="flex h-screen items-center justify-center bg-paper p-8 text-center">
        <div>
          <p className="font-display text-4xl text-ink">That portfolio isn’t here.</p>
          <p className="mt-3 text-ink-600">It may have been deleted, or it was created in a different browser.</p>
          <Link to="/projects" className="btn btn-md btn-primary mt-6">My work</Link>
        </div>
      </div>
    );
  }
  return (
    <EditorProvider project={project} onSave={onSave}>
      <Workspace initialMode={initialMode} />
    </EditorProvider>
  );
}

