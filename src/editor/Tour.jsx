import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '../lib/utils';
import { useDialog } from '../ui/useDialog';

const KEY = 'buildit:tour-done';

const STEPS = [
  { target: 'canvas', title: 'This is your page', body: 'It’s a real browser view of your site. Click any heading or paragraph and just start typing. Changes save automatically.', place: 'center' },
  { target: 'inspector', title: 'What to do next', body: 'This guide takes you from the example to your own page, one step at a time. Select a section and its content and layout options appear here instead.', place: 'left' },
  { target: 'rail', title: 'Your tools', body: 'Add sections, drag them into order, change fonts and colours, check for problems before you publish, or go back to an earlier version.', place: 'right' },
  { target: 'mode', title: 'Your résumé lives here too', body: 'Flip to Résumé to see the same content as a print-ready document, then tailor it for each job.', place: 'below' },
  { target: 'publish', title: 'Share it when you’re ready', body: 'Download your website as a single file, or your résumé as a PDF.', place: 'below-left' },
];

export function useTour() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!localStorage.getItem(KEY)) {
      const t = setTimeout(() => setOpen(true), 900);
      return () => clearTimeout(t);
    }
  }, []);
  useEffect(() => {
    const replay = () => setOpen(true);
    window.addEventListener('buildit:tour', replay);
    return () => window.removeEventListener('buildit:tour', replay);
  }, []);
  const close = useCallback(() => {
    localStorage.setItem(KEY, '1');
    setOpen(false);
  }, []);
  return { open, close };
}

export default function Tour({ open, onClose }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const step = STEPS[i];
  const dialog = useDialog(open, onClose);

  useEffect(() => {
    if (open) setI(0);
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const measure = () => {
      const el = document.querySelector(`[data-tour="${step.target}"]`);
      setRect(el ? el.getBoundingClientRect() : null);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'ArrowRight') i < STEPS.length - 1 ? setI(i + 1) : onClose();
      else if (e.key === 'ArrowLeft' && i > 0) setI(i - 1);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, i, onClose]);

  if (!open) return null;

  const pad = 6;
  const hole = rect && { top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 };
  const W = 320;
  let pos = { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
  if (hole) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const clampX = (x) => Math.max(16, Math.min(vw - W - 16, x));
    if (step.place === 'left') pos = { top: Math.min(vh - 260, Math.max(16, hole.top + 40)), left: clampX(hole.left - W - 16) };
    else if (step.place === 'right') pos = { top: Math.max(16, hole.top + 40), left: clampX(hole.left + hole.width + 16) };
    else if (step.place === 'below') pos = { top: hole.top + hole.height + 14, left: clampX(hole.left + hole.width / 2 - W / 2) };
    else if (step.place === 'below-left') pos = { top: hole.top + hole.height + 14, left: clampX(hole.left + hole.width - W) };
    else pos = { top: hole.top + Math.min(hole.height / 2, 260), left: clampX(hole.left + hole.width / 2 - W / 2) };
  }

  return createPortal(
    <div ref={dialog} tabIndex={-1} className="fixed inset-0 z-[96] outline-none" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body">
      {/* Spotlight: a rounded window punched through a dimmed backdrop */}
      {hole ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-xl transition-all duration-slow"
          style={{ ...hole, boxShadow: '0 0 0 9999px rgba(22,20,15,0.5), 0 0 0 2px rgba(255,255,255,0.9)' }}
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-ink/50" />
      )}
      <div className="absolute inset-0" onClick={onClose} />
      <div
        aria-live="polite"
        className="absolute w-[320px] animate-scale-in rounded-2xl bg-white transition-[top,left] duration-slow p-5 shadow-pop ring-1 ring-ink/10"
        style={pos}
      >
        <p className="text-[12.5px] text-ink-600">Step {i + 1} of {STEPS.length}</p>
        <h2 id="tour-title" className="mt-2 font-display text-[1.6rem] leading-tight text-ink">{step.title}</h2>
        <p id="tour-body" className="mt-2 text-[13.5px] leading-relaxed text-ink-700">{step.body}</p>
        <div className="mt-5 flex items-center justify-between">
          <div className="flex gap-1.5" aria-hidden="true">
            {STEPS.map((_, j) => <span key={j} className={cx('h-1.5 rounded-full transition-all duration-300', j === i ? 'w-5 bg-ink' : 'w-1.5 bg-ink/20')} />)}
          </div>
          <div className="flex gap-1.5">
            {i === 0 ? (
              <button className="btn btn-sm btn-ghost" onClick={onClose}>Skip</button>
            ) : (
              <button className="btn btn-sm btn-ghost" onClick={() => setI(i - 1)}>Back</button>
            )}
            <button className="btn btn-sm btn-primary" data-autofocus onClick={() => (i < STEPS.length - 1 ? setI(i + 1) : onClose())}>
              {i < STEPS.length - 1 ? 'Next' : 'Start building'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
