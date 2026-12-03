import { useCallback, useEffect, useRef, useState } from 'react';
import { LuRotateCcw, LuTrash2, LuBookmarkPlus, LuBookmark, LuClock } from 'react-icons/lu';
import { useEditor } from '../store/editor';
import { useToast } from '../store/toast';
import { PanelShell } from './panels';
import { listSnapshots, saveSnapshot, deleteSnapshot } from '../lib/storage';
import { normalizeProject } from '../lib/projects';
import { relativeTime, cx } from '../lib/utils';
import { Spinner } from '../ui';

const AUTO_EVERY = 10 * 60 * 1000; // 10 minutes of editing

/**
 * Takes automatic restore points: one when the editor opens, then every
 * 10 minutes while changes are being made. Mount once per editor session.
 */
export function useAutoSnapshots() {
  const { project, rev } = useEditor();
  const last = useRef({ at: 0, rev: -1 });
  const latest = useRef(project);
  latest.current = project;

  useEffect(() => {
    // Restore point for "how it was when I opened it"
    saveSnapshot(latest.current, { auto: true, label: 'Opened for editing' });
    last.current = { at: Date.now(), rev: 0 };
  }, []);

  useEffect(() => {
    if (rev === last.current.rev) return;
    if (Date.now() - last.current.at < AUTO_EVERY) return;
    const t = setTimeout(() => {
      saveSnapshot(latest.current, { auto: true, label: 'Autosaved version' });
      last.current = { at: Date.now(), rev };
    }, 3000);
    return () => clearTimeout(t);
  }, [rev]);
}

export default function HistoryPanel({ onClose }) {
  const { project, actions } = useEditor();
  const toast = useToast();
  const [list, setList] = useState(undefined);
  const [label, setLabel] = useState('');

  const refresh = useCallback(() => listSnapshots(project.id).then(setList), [project.id]);
  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = async (e) => {
    e?.preventDefault();
    const snap = await saveSnapshot(project, { label: label.trim() || 'Saved version' });
    if (!snap) return toast.error('Version history isn’t available in this browser.');
    setLabel('');
    toast.success('Version saved');
    refresh();
  };

  const restore = async (snap) => {
    // Keep the current state recoverable too
    await saveSnapshot(project, { auto: true, label: 'Before restoring a version' });
    actions.restore(normalizeProject(snap.project));
    toast.success(`Restored “${snap.label || 'version'}”`, { action: { label: 'Undo', onClick: actions.undo } });
    refresh();
  };

  return (
    <PanelShell title="Version history" subtitle="Restore points kept in this browser" onClose={onClose}>
      <form onSubmit={save} className="space-y-2 border-b border-ink/10 px-4 py-4">
        <label htmlFor="vlabel" className="field-label">Save the current version</label>
        <div className="flex gap-1.5">
          <input id="vlabel" className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Before redesign" maxLength={60} />
          <button type="submit" className="btn btn-sm btn-primary h-[34px] shrink-0"><LuBookmarkPlus className="h-4 w-4" /> Save</button>
        </div>
        <p className="field-hint">Automatic restore points are also taken when you open the editor and every 10 minutes while you work.</p>
      </form>
      <div className="px-2 py-2">
        {list === undefined && <div className="flex justify-center py-8 text-ink-600"><Spinner /></div>}
        {list === null && <p className="px-3 py-6 text-[13px] text-ink-600">Version history needs IndexedDB, which this browser has disabled.</p>}
        {list?.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-ink-600">No versions yet.</p>}
        <ol className="space-y-0.5">
          {list?.map((s) => (
            <li key={s.id} className="group flex items-start gap-2.5 rounded-lg px-2.5 py-2.5 hover:bg-ink/[0.04]">
              {s.auto ? <LuClock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-ink-500" /> : <LuBookmark aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-flame" />}
              <div className="min-w-0 flex-1">
                <p className={cx('truncate text-[13px] text-ink', !s.auto && 'font-semibold')}>{s.label || 'Version'}</p>
                <p className="text-[11.5px] text-ink-600" title={new Date(s.at).toLocaleString()}>
                  {relativeTime(s.at)} · {s.sections} section{s.sections === 1 ? '' : 's'}
                </p>
              </div>
              <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                <button className="btn btn-sm btn-secondary h-7 px-2 text-[12px]" onClick={() => restore(s)} title="Restore this version"><LuRotateCcw className="h-3.5 w-3.5" /> Restore</button>
                <button className="icon-btn h-7 w-7" onClick={async () => { await deleteSnapshot(s.id); refresh(); }} aria-label={`Delete version ${s.label}`}><LuTrash2 className="h-3.5 w-3.5" /></button>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </PanelShell>
  );
}
