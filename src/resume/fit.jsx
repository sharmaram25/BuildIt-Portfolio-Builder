// "Fit to N pages": render the résumé off-screen with progressively tighter settings and keep the
// first one that actually fits — measured, not guessed.
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import ResumeDocument from './ResumeDocument';
import { pageCount } from './ResumeCanvas';
import { normalizeResume, marginOf } from '../lib/resume';

const STEPS = [
  { density: 'normal', scale: 100, margin: 'normal' },
  { density: 'normal', scale: 96, margin: 'normal' },
  { density: 'compact', scale: 100, margin: 'normal' },
  { density: 'compact', scale: 96, margin: 'normal' },
  { density: 'compact', scale: 96, margin: 'narrow' },
  { density: 'compact', scale: 92, margin: 'narrow' },
  { density: 'compact', scale: 92, margin: 'narrow', maxProjects: 2 },
  { density: 'compact', scale: 90, margin: 'narrow', maxProjects: 1 },
  { density: 'compact', scale: 88, margin: 'narrow', maxProjects: 1 },
];

/** Returns { patch, pages, fits } — the gentlest settings that fit `target` pages. */
export function findFit(project, target = 1) {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:fixed;left:-12000px;top:0;visibility:hidden;pointer-events:none;';
  document.body.appendChild(host);
  const root = createRoot(host);
  const base = normalizeResume(project.resume);
  const measure = (patch) => {
    const resume = { ...base, ...patch, maxProjects: Math.min(base.maxProjects || 99, patch.maxProjects ?? 99) };
    let el = null;
    flushSync(() => root.render(<ResumeDocument project={{ ...project, resume }} contentRef={(n) => (el = n)} />));
    return pageCount(el?.getBoundingClientRect().height || 0, resume.paper, marginOf(resume));
  };
  let result = null;
  try {
    for (const step of STEPS) {
      const pages = measure(step);
      result = { patch: { ...step, maxProjects: Math.min(base.maxProjects || 99, step.maxProjects ?? base.maxProjects ?? 99) }, pages, fits: pages <= target };
      if (result.fits) break;
    }
  } finally {
    root.unmount();
    host.remove();
  }
  return result;
}
