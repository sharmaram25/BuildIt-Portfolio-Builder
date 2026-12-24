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
import SaveBanner from '../editor/SaveBanner';
import DetailsDialog from '../editor/DetailsDialog';
import LineDialog from '../editor/LineDialog';
import { ToolsProvider } from '../editor/tools';
import { printResume, printSite } from '../lib/print';
import { AddPanel, LayersPanel, ThemePanel, SettingsPanel, ChecklistPanel } from '../editor/panels';
import { analyse } from '../lib/health';
import { getDef } from '../sections/registry';
import { Modal, Spinner, Kbd, LoadFailed, mod } from '../ui';
import { cx } from '../lib/utils';

const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('buildit') : null;
// Identifies this tab so it can tell its own saves from another tab's
const TAB_ID = Math.random().toString(36).slice(2);

const RAIL = [
  { id: 'resume', label: 'Résumé design & export', short: 'Résumé', icon: LuFileText, key: 'R', mode: 'resume' },
  { id: 'add', label: 'Add section', short: 'Add', icon: LuPlus, key: 'A' },
  { id: 'layers', label: 'Page outline', short: 'Outline', icon: LuListTree, key: 'L' },
  { id: 'theme', label: 'Theme', short: 'Theme', icon: LuPalette, key: 'T', mode: 'site' },
  { id: 'settings', label: 'Site settings', short: 'Settings', icon: LuSettings2, key: ',', mode: 'site' },
  { id: 'checklist', label: 'Launch checklist', short: 'Check', icon: LuClipboardCheck, key: 'K', mode: 'site' },
  { id: 'history', label: 'Version history', short: 'History', icon: LuHistory, key: 'H' },
];

// On small laptops only one side panel is open at a time, so the page itself stays readable
const isWide = () => window.innerWidth >= 1200;

function RailButton({ item, active, onClick, badge = 0 }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      title={`${item.label} (${item.key})`}
      aria-label={item.label}
      className={cx('relative flex w-[60px] flex-col items-center gap-1 rounded-lg pb-1.5 pt-2 transition-colors', active ? 'bg-ink text-white' : 'text-ink-700 hover:bg-ink/[0.06] hover:text-ink')}
    >
      <item.icon aria-hidden="true" className="h-[18px] w-[18px]" />
      <span className="text-[11px] font-medium leading-none">{item.short}</span>
      {badge > 0 && <span className="absolute right-2 top-1 flex h-4 min-w-[16px] animate-pop items-center justify-center rounded-full bg-flame px-1 text-[10px] font-bold text-white">{badge > 9 ? '9+' : badge}</span>}
    </button>
  );
}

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
  const [panel, setPanel] = useState(!isWide() ? null : initialMode === 'resume' ? 'resume' : project.sections.length ? 'layers' : 'add');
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
      if (m?.type === 'saved' && m.id === project.id && m.tab !== TAB_ID) {
        actions.pauseSaving(); // or the next autosave would overwrite the other tab before you've chosen
        setConflict(true);
      }
    };
    channel.addEventListener('message', onMsg);
    return () => channel.removeEventListener('message', onMsg);
  }, [project.id, actions]);

  const keepMine = async () => {
    setConflict(false);
    actions.resumeSaving();
    // Forced: this tab may have no unsaved edits, but the other tab's version is what's stored
    if (await actions.flush({ force: true })) toast.success('Kept this version');
  };
  const loadLatest = async () => {
    const latest = await projects.get(project.id).catch(() => null);
    if (!latest) return toast.error('Couldn’t read the other version. This tab’s version is unchanged.');
    actions.adopt(latest);
    setConflict(false);
    actions.resumeSaving();
    toast.success('Loaded the version from the other tab', { action: { label: 'Undo', onClick: actions.undo } });
  };

  const copySelected = () => {
    const s = project.sections.find((x) => x.id === selectedId);
    if (!s) return;
    if (copySection(s)) toast.success('Section copied. Paste it here or in any other portfolio');
    else toast.error('That section is too large to copy (try smaller images).');
  };
  const paste = () => {
    const s = sectionFromClipboard();
    if (!s) return toast.info('Nothing to paste yet. Select a section and press Ctrl+C first.');
    const i = project.sections.findIndex((x) => x.id === selectedId);
    actions.insert(s, i >= 0 ? i + 1 : project.sections.length);
    toast.success('Section pasted');
  };
  useAutoSnapshots();
  const [frameDoc, setFrameDoc] = useState(null);
  const [mode, setModeState] = useState(() => initialMode || (sessionStorage.getItem(`buildit:mode:${project.id}`) === 'resume' ? 'resume' : 'site'));
  const [pages, setPages] = useState(1);
  const [resumeTab, setResumeTab] = useState('design');
  const resumeDoc = resumeTab === 'letter' ? 'letter' : 'resume';
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [line, setLine] = useState(null); // the line helper: { issue } while open
  const setMode = (m) => {
    setModeState(m);
    sessionStorage.setItem(`buildit:mode:${project.id}`, m);
    setPanel(!isWide() ? null : m === 'resume' ? 'resume' : 'layers');
  };
  useEffect(() => {
    if (mode === 'resume' && isWide()) setPanel('resume');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (selectedId && !isWide()) setPanel(null);
  }, [selectedId]);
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
      // A failure or a conflict already has its own banner
      actions.flush().then((ok) => ok && toast.success('Saved'));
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
      const id = toast.info('Preparing your document…', { duration: 20000 });
      const run = what === 'site' ? printSite(project) : printResume(project, what === 'letter' ? 'letter' : 'resume');
      return run.catch((e) => {
        console.error(e);
        toast.error('Couldn’t open the print dialog. Please try again.');
      }).finally(() => toast.dismiss(id));
    },
    [project, toast]
  );

  useEffect(() => {
    document.title = `${project.name} · BuildIt`;
  }, [project.name]);

  /** Carries out a step from the guide (see lib/guide.js) or the command palette. */
  const run = (a) => {
    if (a.do === 'details') setDetailsOpen(true);
    else if (a.do === 'select') actions.select(a.id, a.itemId);
    else if (a.do === 'add') actions.add(a.type);
    else if (a.do === 'panel') setPanel(a.panel);
    else if (a.do === 'guide') {
      actions.select(null);
      if (!isWide()) setPanel(null);
    } else if (a.do === 'publish') setExportOpen(true);
    else if (a.do === 'pdf') print('resume');
    else if (a.do === 'tab') {
      if (mode !== 'resume') setMode('resume');
      setPanel('resume');
      setResumeTab(a.tab);
    } else if (a.do === 'line') {
      const exp = project.sections.filter((s) => s.type === 'experience');
      if (exp.some((s) => s.data.items?.length)) setLine({ issue: a.issue || null });
      else if (exp[0]) actions.itemOp(exp[0].id, 'items', 'add');
      else actions.add('experience');
    } else if (a.do === 'summary') {
      const profile = project.sections.find((s) => s.type === 'personal_info');
      if (profile && !project.resume.summary) actions.select(profile.id);
      else run({ do: 'tab', tab: 'tailor' });
    }
  };
  const tools = { mode, pages, run, openShortcuts: () => setShortcutsOpen(true) };

  const panels = {
    add: <AddPanel insertAt={insertAt} setInsertAt={setInsertAt} onClose={() => { setPanel(null); setInsertAt(null); }} />,
    layers: <LayersPanel onClose={() => setPanel(null)} onAdd={() => insert(null)} />,
    theme: <ThemePanel onClose={() => setPanel(null)} />,
    settings: <SettingsPanel onClose={() => setPanel(null)} />,
    checklist: <ChecklistPanel onClose={() => setPanel(null)} openPanel={setPanel} />,
    resume: <ResumePanel onClose={() => setPanel(null)} pages={pages} tab={resumeTab} setTab={setResumeTab} />,
    history: <HistoryPanel onClose={() => setPanel(null)} />,
  };

  return (
    <ToolsProvider value={tools}>
    <div className="flex h-screen flex-col overflow-hidden bg-paper">
      <TopBar onPreview={() => setPreviewOpen(true)} onPalette={() => setPaletteOpen(true)} mode={mode} setMode={setMode} device={device} setDevice={setDevice} onExport={() => setExportOpen(true)} onShortcuts={() => setShortcutsOpen(true)} />
      <SaveBanner conflict={conflict} onKeepMine={keepMine} onLoadOther={loadLatest} />
      <div className="flex min-h-0 flex-1">
        <nav data-tour="rail" aria-label="Editor tools" className="flex w-[72px] shrink-0 flex-col items-center gap-1 border-r border-ink/10 bg-white py-2.5">
          {RAIL.filter((r) => (!r.mode || r.mode === mode) && r.id !== 'history').map((r) => (
            <RailButton key={r.id} item={r} active={panel === r.id} badge={r.id === 'checklist' ? issues : 0} onClick={() => (r.id === 'add' ? (panel === 'add' ? setPanel(null) : insert(null)) : openPanel(r.id))} />
          ))}
          <div className="mt-auto" />
          <RailButton item={RAIL.find((r) => r.id === 'history')} active={panel === 'history'} onClick={() => openPanel('history')} />
        </nav>
        {panel && (
          <aside className="w-[300px] shrink-0 overflow-hidden border-r border-ink/10 bg-white" aria-label="Editor panel">
            <div key={panel} className="h-full animate-panel-in">{panels[panel]}</div>
          </aside>
        )}
        <div key={mode} data-tour="canvas" className="relative flex min-w-0 flex-1 animate-fade-in">
        {mode === 'resume' ? <ResumeCanvas onPages={setPages} doc={resumeDoc} /> : <Canvas device={device} onInsert={insert} onDocument={setFrameDoc} />}
        </div>
        <Inspector panelOpen={!!panel} />
      </div>
      <PreviewOverlay open={previewOpen} onClose={() => setPreviewOpen(false)} project={project} mode={mode} flush={actions.flush} resumeDoc={resumeDoc} />
      <ExportDialog onPrint={print} mode={mode} open={exportOpen} onClose={() => setExportOpen(false)} project={project} flush={actions.flush} onOpenChecklist={() => { setExportOpen(false); setPanel('checklist'); }} />
      <DetailsDialog open={detailsOpen} onClose={() => setDetailsOpen(false)} />
      <LineDialog open={!!line} issue={line?.issue} onClose={() => setLine(null)} />
      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <Tour open={tour.open} onClose={tour.close} />
      <FindReplace open={findOpen} onClose={() => setFindOpen(false)} />
      <CommandPalette run={run} onPreview={() => setPreviewOpen(true)} onPrint={print} onFind={() => setFindOpen(true)} onCopy={copySelected} onPaste={paste} open={paletteOpen} onClose={() => setPaletteOpen(false)} mode={mode} setMode={setMode} setPanel={setPanel} setDevice={setDevice} onExport={() => setExportOpen(true)} />
    </div>
    </ToolsProvider>
  );
}

export default function EditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const initialMode = params.get('mode') === 'resume' ? 'resume' : params.get('mode') === 'site' ? 'site' : null;
  const projects = useProjects();
  const [project, setProject] = useState(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    projects.get(id).then(
      (p) => alive && (setFailed(false), setProject(p)),
      () => alive && setFailed(true)
    );
    return () => {
      alive = false;
    };
  }, [id, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep onSave stable: projects.save changes identity whenever the list updates.
  const saveRef = useRef(projects.save);
  saveRef.current = projects.save;
  const onSave = useCallback(async (p) => {
    await saveRef.current(p);
    channel?.postMessage({ type: 'saved', id: p.id, tab: TAB_ID });
  }, []);

  if (failed && !project) return <LoadFailed onRetry={() => setAttempt((n) => n + 1)} />;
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

