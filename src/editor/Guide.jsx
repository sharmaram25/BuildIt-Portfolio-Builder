import { useMemo } from 'react';
import { LuCheck, LuChevronRight, LuDownload, LuMail, LuTarget } from 'react-icons/lu';
import { useEditor } from '../store/editor';
import { useTools } from './tools';
import { buildGuide } from '../lib/guide';
import { cx } from '../lib/utils';

function heading(done, total, mode) {
  if (done === total) return mode === 'resume' ? 'Your résumé is ready to send' : 'Your website is ready to publish';
  if (done < 2) return mode === 'resume' ? 'Make this résumé yours' : 'Make this website yours';
  if (total - done <= 2) return 'Nearly there';
  return done * 2 > total ? 'Good progress' : 'Good start';
}

/** Shown beside the page when no section is selected: the next step, what's left, and what's already good. */
export default function Guide() {
  const { project } = useEditor();
  const { mode, pages, run, openShortcuts } = useTools();
  const { steps, next, done, total, wins } = useMemo(() => buildGuide(project, mode, pages), [project, mode, pages]);

  return (
    <div className="flex min-h-full flex-col px-5 pb-5 pt-5">
      <h2 className="font-display text-[21px] leading-tight text-ink">{heading(done, total, mode)}</h2>
      <p className="mt-1 text-[13px] text-ink-600" role="status">{done} of {total} steps done</p>
      <div className="mt-3 flex gap-1" aria-hidden="true">
        {steps.map((s, i) => (
          <span key={s.id} className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
            <span className={cx('block h-full origin-left rounded-full bg-emerald-700 transition-transform duration-slow', i < done ? 'scale-x-100' : 'scale-x-0')} />
          </span>
        ))}
      </div>

      {next ? (
        <section key={next.id} aria-label="Next step" className="mt-5 animate-fade-up rounded-xl bg-paper-100 p-4">
          <p className="text-[12px] font-medium text-ink-600">Next</p>
          <h3 className="mt-0.5 text-[16px] font-semibold leading-snug text-ink">{next.title}</h3>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-700">{next.why}</p>
          <button className="btn btn-md btn-primary mt-4 w-full" onClick={() => run(next.action)}>{next.action.label}</button>
        </section>
      ) : (
        <section aria-label="Finished" className="mt-5 animate-fade-up space-y-2">
          <button className="btn btn-md btn-primary w-full" onClick={() => run({ do: mode === 'resume' ? 'pdf' : 'publish' })}>
            <LuDownload className="h-4 w-4" /> {mode === 'resume' ? 'Download résumé PDF' : 'Publish my website'}
          </button>
          {mode === 'resume' && (
            <>
              <button className="btn btn-md btn-secondary w-full" onClick={() => run({ do: 'tab', tab: 'tailor' })}><LuTarget className="h-4 w-4" /> Match it to a job posting</button>
              <button className="btn btn-md btn-secondary w-full" onClick={() => run({ do: 'tab', tab: 'letter' })}><LuMail className="h-4 w-4" /> Write a cover letter</button>
            </>
          )}
        </section>
      )}

      <ol className="-mx-2 mt-4" aria-label="All steps">
        {steps.map((s) => (
          <li key={s.id}>
            <button
              onClick={() => run(s.action)}
              disabled={!s.action}
              aria-current={s === next ? 'step' : undefined}
              className="group flex w-full items-center gap-3 rounded-lg px-2 py-[7px] text-left transition-colors enabled:hover:bg-ink/[0.045]"
            >
              <span className={cx('flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors duration-slow', s.done ? 'border-emerald-700 bg-emerald-700 text-white' : s === next ? 'border-2 border-ink' : 'border-ink/30')}>
                {s.done && <LuCheck aria-hidden="true" className="h-3 w-3 animate-pop" />}
              </span>
              <span className={cx('min-w-0 flex-1 text-[13.5px]', s.done ? 'text-ink-600' : 'font-medium text-ink')}>
                {s.title}
                <span className="sr-only">{s.done ? ' (done)' : ' (to do)'}</span>
              </span>
              {s.action && <LuChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-500 opacity-0 transition-[opacity,transform] group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100" />}
            </button>
          </li>
        ))}
      </ol>

      {wins.length > 0 && (
        <section className="mt-5 border-t border-ink/10 pt-4">
          <h3 className="text-[13px] font-semibold text-ink">What’s working</h3>
          <ul className="mt-2 space-y-1.5">
            {wins.map((w) => (
              <li key={w} className="flex items-start gap-2 text-[13px] leading-snug text-ink-700">
                <LuCheck aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" /> {w}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-6 text-[12.5px] text-ink-600">
        <span>Click anything on the page to edit it.</span>
        <button className="shrink-0 underline underline-offset-2 hover:text-ink" onClick={openShortcuts}>Shortcuts</button>
      </div>
    </div>
  );
}
