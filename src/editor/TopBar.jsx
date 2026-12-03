import { useEffect, useState, useReducer } from 'react';
import { Link } from 'react-router-dom';
import { LuUndo2, LuRedo2, LuMonitor, LuTablet, LuSmartphone, LuEye, LuKeyboard, LuCloudOff, LuCheck, LuGlobe, LuFileText } from 'react-icons/lu';
import { useEditor } from '../store/editor';
import { LogoMark, Segmented, Spinner, mod } from '../ui';
import { relativeTime, cx } from '../lib/utils';

function SaveStatus() {
  const { saveState, subscribeSave } = useEditor();
  const [, force] = useReducer((x) => x + 1, 0);
  useEffect(() => subscribeSave(force), [subscribeSave]);
  useEffect(() => {
    const t = setInterval(force, 20000);
    return () => clearInterval(t);
  }, []);
  const s = saveState.current;
  if (s.status === 'error') {
    return <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-red-700" title={s.error}><LuCloudOff className="h-3.5 w-3.5" /> Not saved</span>;
  }
  if (s.status === 'saving' || s.status === 'dirty') {
    return <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-600"><Spinner className="h-3 w-3" /> Saving…</span>;
  }
  return <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-600" title="Saved in this browser"><LuCheck className="h-3.5 w-3.5" /> Saved {relativeTime(s.at)}</span>;
}

function NameInput() {
  const { project, actions } = useEditor();
  const [value, setValue] = useState(project.name);
  useEffect(() => setValue(project.name), [project.name]);
  const commit = () => {
    const v = value.trim() || 'Untitled portfolio';
    if (v !== project.name) actions.rename(v);
    else setValue(v);
  };
  return (
    <input
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') {
          setValue(project.name);
          e.currentTarget.blur();
        }
      }}
      aria-label="Portfolio name"
      className="w-[220px] truncate rounded-md border border-transparent bg-transparent px-2 py-1 text-[14px] font-semibold text-ink hover:border-ink/15 focus:border-ink/30 focus:bg-white focus:outline-none"
    />
  );
}

export default function TopBar({ mode, setMode, device, setDevice, onExport, onShortcuts, onPalette }) {
  const { project, actions, canUndo, canRedo } = useEditor();
  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-ink/10 bg-white px-3">
      <div className="flex min-w-0 items-center gap-1.5">
        <Link to="/projects" className="flex h-9 items-center gap-2 rounded-lg pl-1 pr-2 hover:bg-ink/[0.05]" title="Back to My work">
          <LogoMark className="h-7 w-7" />
          <span className="sr-only">Back to My work</span>
        </Link>
        <span className="text-ink-300" aria-hidden="true">/</span>
        <NameInput />
        <div className="ml-1 hidden lg:block"><SaveStatus /></div>
      </div>

      <div data-tour="mode" className="absolute left-1/2 flex -translate-x-1/2 items-center gap-2">
        <Segmented
          value={mode}
          onChange={setMode}
          label="Editing"
          className="w-[210px]"
          options={[
            { value: 'site', label: 'Website', icon: LuGlobe, title: 'Edit your website (R)' },
            { value: 'resume', label: 'Résumé', icon: LuFileText, title: 'Edit your résumé (R)' },
          ]}
        />
        {mode === 'site' && (
          <Segmented
            value={device}
            onChange={setDevice}
            label="Preview device"
            className="hidden w-[112px] xl:inline-flex"
            options={[
              { value: 'desktop', label: '', icon: LuMonitor, title: 'Desktop (1)' },
              { value: 'tablet', label: '', icon: LuTablet, title: 'Tablet — 834px (2)' },
              { value: 'mobile', label: '', icon: LuSmartphone, title: 'Phone — 390px (3)' },
            ]}
          />
        )}
      </div>

      <div className="flex items-center gap-1">
        <button onClick={onPalette} className="mr-1 hidden h-8 items-center gap-2 rounded-lg border border-ink/15 bg-paper-50 pl-2.5 pr-1.5 text-[12.5px] text-ink-600 hover:border-ink/30 hover:text-ink 2xl:flex" title="Command palette">
          Search & actions <kbd className="kbd">{mod} K</kbd>
        </button>
        <button className="icon-btn" onClick={actions.undo} disabled={!canUndo} title={`Undo (${mod}+Z)`} aria-label="Undo"><LuUndo2 className="h-4 w-4" /></button>
        <button className="icon-btn" onClick={actions.redo} disabled={!canRedo} title={`Redo (${mod}+Shift+Z)`} aria-label="Redo"><LuRedo2 className="h-4 w-4" /></button>
        <button className="icon-btn hidden sm:inline-flex" onClick={onShortcuts} title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts"><LuKeyboard className="h-4 w-4" /></button>
        <span className="mx-1.5 h-5 w-px bg-ink/10" aria-hidden="true" />
        <a
          href={mode === 'resume' ? `/resume/${project.id}` : `/preview/${project.id}`}
          target="_blank"
          rel="noopener"
          onClick={() => actions.flush()}
          className={cx('btn btn-sm btn-ghost h-9')}
          title="Open a full preview in a new tab"
        >
          <LuEye className="h-4 w-4" /> <span className="hidden sm:inline">Preview</span>
        </a>
        <button data-tour="publish" onClick={onExport} className="btn btn-sm btn-accent h-9 px-4">{mode === 'resume' ? 'Export' : 'Publish'}</button>
      </div>
    </header>
  );
}
