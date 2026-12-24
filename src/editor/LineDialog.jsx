import { useRef, useState } from 'react';
import { LuCheck } from 'react-icons/lu';
import { Modal } from '../ui';
import { useEditor } from '../store/editor';
import { useToast } from '../store/toast';
import { VERBS, composeLine, hasNumber, lineCore } from '../lib/writing';
import { insertBullet } from '../lib/resume';
import { cx } from '../lib/utils';

const BLANK = '…';
const RESULTS = ['saving … hours a week', 'cutting costs by …%', 'used by … people', 'for a team of …', 'finishing … weeks early'];

function Form({ issue, onClose }) {
  const { project, actions } = useEditor();
  const toast = useToast();
  const jobs = project.sections.filter((s) => s.type === 'experience').flatMap((s) => (s.data.items || []).map((it) => ({ ...it, sectionId: s.id })));
  const [jobId, setJobId] = useState(issue?.itemId || jobs[0]?.id);
  const [group, setGroup] = useState(Object.keys(VERBS)[0]);
  const [verb, setVerb] = useState('');
  const [what, setWhat] = useState(() => lineCore(issue?.quote));
  const [result, setResult] = useState('');
  const resultRef = useRef(null);
  const job = jobs.find((j) => j.id === jobId);
  const line = composeLine({ verb, what, result });
  const unfinished = line.includes(BLANK);
  const ready = verb.trim() && what.trim() && !unfinished;

  const pickResult = (text) => {
    setResult(text);
    // Select the blank, so the next key typed fills it
    requestAnimationFrame(() => {
      const el = resultRef.current;
      const i = text.indexOf(BLANK);
      el.focus();
      el.setSelectionRange(i, i + 1);
    });
  };
  const submit = (e) => {
    e.preventDefault();
    if (!ready || !job) return;
    const text = String(job.description || '');
    const description = issue?.quote && text.includes(issue.quote) ? text.replace(issue.quote, () => line) : insertBullet(text, Infinity, line);
    actions.item(job.sectionId, 'items', job.id, { description });
    onClose();
    toast.success(issue ? 'Line updated' : `Added to ${job.role || 'your experience'}`, { action: { label: 'Undo', onClick: actions.undo } });
  };
  const chip = (on) => cx('rounded-md border px-2.5 py-1 text-[13px] transition-colors', on ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white text-ink-800 hover:border-ink/40');

  if (!job) return <p className="text-[14px] text-ink-700">Add a job to your experience first, then come back to write about it.</p>;
  return (
    <form onSubmit={submit} className="space-y-6">
      {issue ? (
        <p className="rounded-lg bg-paper-100 px-3.5 py-3 text-[13.5px] leading-relaxed text-ink-700"><span className="font-medium text-ink">Now:</span> {issue.quote}</p>
      ) : jobs.length > 1 && (
        <div>
          <label className="field-label" htmlFor="l-job">Which job is this about?</label>
          <select id="l-job" className="input h-10 text-[14px]" value={jobId} onChange={(e) => setJobId(e.target.value)}>
            {jobs.map((j) => <option key={j.id} value={j.id}>{[j.role, j.company].filter(Boolean).join(', ') || 'Untitled job'}</option>)}
          </select>
        </div>
      )}

      <fieldset>
        <legend className="field-label">1. What did you do?</legend>
        <select data-autofocus aria-label="Kind of achievement" className="input h-10 text-[14px]" value={group} onChange={(e) => { setGroup(e.target.value); setVerb(''); }}>
          {Object.keys(VERBS).map((g) => <option key={g}>{g}</option>)}
        </select>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {VERBS[group].map((v) => <button key={v} type="button" aria-pressed={verb === v} onClick={() => setVerb(v)} className={chip(verb === v)}>{v}</button>)}
          <input className="input w-[120px] py-1" aria-label="Another verb" placeholder="Another word" value={VERBS[group].includes(verb) ? '' : verb} onChange={(e) => setVerb(e.target.value)} maxLength={30} />
        </div>
        <input className="input mt-2 h-10 text-[14px]" aria-label="What it was" placeholder="e.g. the booking system for 12 clinics" value={what} onChange={(e) => setWhat(e.target.value)} />
      </fieldset>

      <div>
        <label className="field-label" htmlFor="l-result">2. What changed because of it?</label>
        <input ref={resultRef} id="l-result" className="input h-10 text-[14px]" placeholder="e.g. cutting missed appointments by 18%" value={result} onChange={(e) => setResult(e.target.value)} />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {RESULTS.map((r) => <button key={r} type="button" onClick={() => pickResult(r)} className={chip(false)}>{r}</button>)}
        </div>
      </div>

      <div className="rounded-xl border border-ink/15 px-4 py-3.5" aria-live="polite">
        <p className="text-[12px] font-medium text-ink-600">On your résumé</p>
        <p className={cx('mt-1 text-[15px] leading-relaxed', line ? 'text-ink' : 'text-ink-500')}>{line || 'Your line appears here as you type.'}</p>
        {ready && (
          <p className={cx('mt-2 flex items-start gap-1.5 text-[12.5px] leading-snug', result.trim() && hasNumber(line) ? 'text-emerald-800' : 'text-ink-600')}>
            {!result.trim() ? 'Good start. Now add what changed because of it.' : hasNumber(line) ? <><LuCheck aria-hidden="true" className="mt-px h-3.5 w-3.5 shrink-0" /> Clear action and a result people can picture.</> : 'Good line. If you can, add a number: an honest estimate is fine.'}
          </p>
        )}
        {unfinished && <p className="mt-2 text-[12.5px] text-amber-800">Replace the … with your own number.</p>}
      </div>

      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-md btn-ghost" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-md btn-primary" disabled={!ready}>{issue ? 'Replace the line' : 'Add to my résumé'}</button>
      </div>
    </form>
  );
}

/** Builds one experience line from an action and a result. With an `issue`, it rewrites that line. */
export default function LineDialog({ open, issue, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title={issue ? 'Rewrite this line' : 'Write a strong line'} description="Say what you did, then what changed. Everything stays on your computer.">
      <Form key={issue?.id || 'new'} issue={issue} onClose={onClose} />
    </Modal>
  );
}
