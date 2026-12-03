import { useEffect, useMemo, useState } from 'react';
import { LuReplace, LuArrowRight } from 'react-icons/lu';
import { Modal, Toggle } from '../ui';
import { useEditor } from '../store/editor';
import { useToast } from '../store/toast';
import { findMatches, replaceInProject } from '../lib/findreplace';

export default function FindReplace({ open, onClose }) {
  const { project, actions } = useEditor();
  const toast = useToast();
  const [find, setFind] = useState('');
  const [replace, setReplace] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const opts = { matchCase, wholeWord };
  const result = useMemo(() => findMatches(project, find, { matchCase, wholeWord }), [project, find, matchCase, wholeWord]);

  useEffect(() => {
    if (open) {
      // Pre-fill with any text selected on the page
      const sel = window.getSelection?.()?.toString().trim();
      if (sel && sel.length < 60) setFind(sel);
    }
  }, [open]);

  const apply = () => {
    if (!result.total) return;
    actions.apply(replaceInProject(project, find, replace, opts));
    toast.success(`Replaced ${result.total} occurrence${result.total > 1 ? 's' : ''}`, { action: { label: 'Undo', onClick: actions.undo } });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Find & replace"
      description="Across every section of your website and résumé — including hidden ones. Links and images are never changed."
      size="lg"
      footer={
        <>
          <span className="mr-auto text-[12.5px] text-ink-600">{find ? `${result.total} match${result.total === 1 ? '' : 'es'} in ${result.groups.length} place${result.groups.length === 1 ? '' : 's'}` : 'Type something to find'}</span>
          <button className="btn btn-md btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-md btn-primary" disabled={!result.total} onClick={apply}>
            <LuReplace className="h-4 w-4" /> Replace all
          </button>
        </>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); apply(); }} className="space-y-3">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <div>
            <label className="field-label" htmlFor="fr-find">Find</label>
            <input id="fr-find" data-autofocus className="input h-10 text-[14px]" value={find} onChange={(e) => setFind(e.target.value)} placeholder="e.g. Acme Corp" />
          </div>
          <LuArrowRight aria-hidden="true" className="mb-3 h-4 w-4 text-ink-500" />
          <div>
            <label className="field-label" htmlFor="fr-replace">Replace with</label>
            <input id="fr-replace" className="input h-10 text-[14px]" value={replace} onChange={(e) => setReplace(e.target.value)} placeholder="Leave empty to delete" />
          </div>
        </div>
        <div className="flex gap-6 rounded-lg bg-paper-50 px-3 py-2.5 ring-1 ring-ink/10">
          <div className="flex-1"><Toggle checked={matchCase} onChange={setMatchCase} label="Match case" /></div>
          <div className="flex-1"><Toggle checked={wholeWord} onChange={setWholeWord} label="Whole words only" /></div>
        </div>
        <button type="submit" className="hidden" />
      </form>

      {find && (
        <div className="mt-5">
          {result.groups.length === 0 ? (
            <p className="rounded-lg border border-dashed border-ink/20 px-4 py-6 text-center text-[13px] text-ink-600">No matches for “{find}”.</p>
          ) : (
            <ul className="thin-scroll max-h-[38vh] space-y-2 overflow-y-auto pr-1">
              {result.groups.map((g, i) => (
                <li key={i} className="rounded-lg border border-ink/10 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12.5px] font-semibold text-ink">{g.where}</p>
                    <span className="rounded-full bg-ink/[0.06] px-2 py-px font-mono text-[11px] text-ink-700">{g.count}</span>
                  </div>
                  <ul className="mt-1.5 space-y-1">
                    {g.snippets.map((s, j) => (
                      <li key={j} className="truncate text-[12.5px] text-ink-700">
                        {s.before}
                        <mark className="rounded-sm bg-flame-100 px-0.5 text-ink line-through decoration-flame/60">{s.match}</mark>
                        {replace && <mark className="ml-0.5 rounded-sm bg-emerald-100 px-0.5 text-emerald-950">{replace}</mark>}
                        {s.after}
                      </li>
                    ))}
                    {g.count > g.snippets.length && <li className="text-[11.5px] text-ink-600">and {g.count - g.snippets.length} more</li>}
                  </ul>
                  {g.sectionId && (
                    <button
                      type="button"
                      className="mt-1.5 text-[11.5px] font-semibold text-ink underline underline-offset-2"
                      onClick={() => {
                        actions.select(g.sectionId);
                        onClose();
                      }}
                    >
                      Go to section
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Modal>
  );
}
