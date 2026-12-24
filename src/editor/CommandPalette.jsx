import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LuSearch, LuCornerDownLeft } from 'react-icons/lu';
import { useEditor } from '../store/editor';
import { SECTIONS, sectionLabel, getDef } from '../sections/registry';
import { ACCENTS, FONT_PAIRS } from '../lib/theme';
import { RESUME_TEMPLATES } from '../lib/resume';
import { cx } from '../lib/utils';
import { useDialog } from '../ui/useDialog';
import { usePresence } from '../ui/usePresence';

/** Simple subsequence fuzzy score: higher is better, -1 = no match. */
function score(text, q) {
  if (!q) return 0;
  const t = text.toLowerCase();
  const idx = t.indexOf(q);
  if (idx >= 0) return 100 - idx;
  let ti = 0;
  for (const ch of q) {
    ti = t.indexOf(ch, ti);
    if (ti < 0) return -1;
    ti++;
  }
  return 10;
}

export default function CommandPalette({ run: runTool, open, onClose, mode, setMode, setPanel, setDevice, onExport, onFind, onCopy, onPaste, onPreview, onPrint }) {
  const { project, actions } = useEditor();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef(null);
  const dialog = useDialog(open, onClose);
  const { mounted, closing } = usePresence(open);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
    }
  }, [open]);

  const commands = useMemo(() => {
    const c = [];
    const add = (group, label, run, hint) => c.push({ group, label, run, hint });
    project.sections.forEach((s) => add('Go to section', `${sectionLabel(s)}`, () => actions.select(s.id), getDef(s.type)?.label));
    Object.entries(SECTIONS).forEach(([type, d]) => add('Add section', `Add ${d.label}`, () => actions.add(type), d.description));
    add('Write', 'Fill in my details', () => runTool({ do: 'details' }), 'Name, headline and contact');
    add('Write', 'Write a strong experience line', () => runTool({ do: 'line' }));
    add('Write', 'Review my writing', () => { setMode('resume'); runTool({ do: 'tab', tab: 'review' }); });
    add('Editor', mode === 'resume' ? 'Switch to website' : 'Switch to résumé', () => setMode(mode === 'resume' ? 'site' : 'resume'), 'R');
    add('Editor', 'Publish & export…', onExport);
    add('Editor', 'Find & replace…', onFind, 'Ctrl ⇧ F');
    add('Editor', 'Copy selected section', onCopy, 'Ctrl C');
    add('Editor', 'Paste section', onPaste, 'Ctrl V');
    add('Editor', 'Replay the editor tour', () => window.dispatchEvent(new Event('buildit:tour')));
    add('Editor', 'Undo', actions.undo, 'Ctrl Z');
    add('Editor', 'Redo', actions.redo, 'Ctrl ⇧ Z');
    add('Editor', 'Open page outline', () => setPanel('layers'), 'L');
    add('Editor', 'Open version history', () => setPanel('history'), 'H');
    add('Editor', 'Open launch checklist', () => { setMode('site'); setPanel('checklist'); }, 'K');
    add('Editor', 'Open site settings', () => { setMode('site'); setPanel('settings'); });
    add('Editor', 'Open résumé settings', () => setMode('resume'));
    add('Preview', 'Preview on desktop', () => { setMode('site'); setDevice('desktop'); }, '1');
    add('Preview', 'Preview on tablet', () => { setMode('site'); setDevice('tablet'); }, '2');
    add('Preview', 'Preview on phone', () => { setMode('site'); setDevice('mobile'); }, '3');
    add('Preview', 'Open full-screen preview', onPreview, 'P');
    add('Preview', 'Save website as PDF', () => onPrint('site'));
    add('Theme', project.theme.mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode', () => actions.theme({ mode: project.theme.mode === 'dark' ? 'light' : 'dark' }));
    add('Theme', project.theme.neutral === 'warm' ? 'Use cool neutrals' : 'Use warm neutrals', () => actions.theme({ neutral: project.theme.neutral === 'warm' ? 'cool' : 'warm' }));
    Object.entries(ACCENTS).forEach(([id, a]) => add('Theme', `Accent colour: ${a.label}`, () => actions.theme({ accent: id })));
    Object.entries(FONT_PAIRS).forEach(([id, f]) => add('Theme', `Typography: ${f.label}`, () => actions.theme({ fonts: id }), f.note));
    Object.entries(RESUME_TEMPLATES).forEach(([id, t]) => add('Résumé', `Résumé design: ${t.label}`, () => { setMode('resume'); actions.resume({ template: id }); }));
    add('Résumé', 'Download résumé PDF', () => onPrint('resume'));
    add('Résumé', 'Download cover letter PDF', () => onPrint('letter'));
    return c;
  }, [project, mode, actions, setMode, setPanel, setDevice, onExport, onFind, onCopy, onPaste, onPreview, onPrint, runTool]);

  const query = q.trim().toLowerCase();
  const results = useMemo(() => {
    if (!query) return commands.filter((c) => c.group !== 'Add section' && !c.label.startsWith('Accent') && !c.label.startsWith('Typography') && !c.label.startsWith('Résumé design')).slice(0, 40);
    return commands
      .map((c) => ({ c, s: Math.max(score(c.label, query), score(`${c.group} ${c.label}`, query) - 5) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 40)
      .map((x) => x.c);
  }, [commands, query]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!mounted) return null;

  const run = (cmd) => {
    onClose();
    setTimeout(() => cmd.run(), 0);
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      run(results[active]);
    }
  };

  let lastGroup = null;
  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-start justify-center px-4 pt-[12vh]" onKeyDown={onKey} inert={closing}>
      <div className={cx('absolute inset-0 bg-ink/30', closing ? 'animate-fade-out' : 'animate-fade-in')} onClick={onClose} />
      <div ref={dialog} tabIndex={-1} role={closing ? undefined : 'dialog'} aria-modal="true" aria-label="Command palette" className={cx('outline-none relative w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-pop ring-1 ring-ink/10', closing ? 'animate-scale-out' : 'animate-scale-in')}>
        <div className="flex items-center gap-3 border-b border-ink/10 px-4">
          <LuSearch aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-500" />
          <input
            data-autofocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search sections, actions, themes…"
            className="h-14 w-full bg-transparent text-[15px] text-ink placeholder:text-ink-500 focus:outline-none"
            role="combobox"
            aria-label="Search actions"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={results.length ? `cmd-${active}` : undefined}
          />
          <kbd className="kbd shrink-0">Esc</kbd>
        </div>
        <ul id="palette-list" ref={listRef} role="listbox" className="thin-scroll max-h-[50vh] overflow-y-auto p-1.5">
          {results.map((c, i) => {
            const header = c.group !== lastGroup ? c.group : null;
            lastGroup = c.group;
            return (
              <li key={`${c.group}-${c.label}-${i}`} role="presentation">
                {header && <p className="group-label px-2.5 pb-1 pt-2.5">{header}</p>}
                <button
                  id={`cmd-${i}`}
                  data-idx={i}
                  role="option"
                  tabIndex={-1}
                  aria-selected={i === active}
                  onMouseMove={() => setActive(i)}
                  onClick={() => run(c)}
                  className={cx('flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-[13.5px]', i === active ? 'bg-ink text-paper-50' : 'text-ink-800')}
                >
                  <span className="min-w-0 flex-1 truncate">{c.label}</span>
                  {c.hint && <span className={cx('max-w-[45%] shrink-0 truncate text-[11.5px]', i === active ? 'text-paper-300' : 'text-ink-600')}>{c.hint}</span>}
                  {i === active && <LuCornerDownLeft aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-paper-300" />}
                </button>
              </li>
            );
          })}
          {!results.length && <li className="px-3 py-8 text-center text-[13px] text-ink-600">No matches for “{q}”.</li>}
        </ul>
      </div>
    </div>,
    document.body
  );
}
