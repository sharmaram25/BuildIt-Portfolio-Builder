// In-place printing. Documents are rendered into a hidden, same-origin iframe and printed from
// there — no new tab, no popup blocker, and no dependence on the host serving deep links.
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import ResumeDocument, { resumePrintCss } from '../resume/ResumeDocument';
import SiteRenderer, { siteName } from '../sections/SiteRenderer';
import { buildResume, normalizeResume, RESUME_FONTS } from './resume';
import { buildTokens, fontUrl } from './theme';

const timeout = (ms) => new Promise((r) => setTimeout(r, ms));
const nextFrame = (win) => new Promise((r) => win.requestAnimationFrame(() => r()));

function waitFor(el, events = ['load', 'error']) {
  return new Promise((resolve) => {
    const done = () => resolve();
    events.forEach((ev) => el.addEventListener(ev, done, { once: true }));
  });
}

let busy = false;
let cleanupPrevious = null;

/**
 * Render `element` into a hidden iframe, wait for styles, fonts and images, then open the
 * browser's print dialog (where "Save as PDF" lives). Resolves once the dialog is open/closed.
 */
export async function printElement(element, { title = document.title, css = '', fontUrls = [], width = 1100, background = '#fff' } = {}) {
  if (busy) return;
  busy = true;
  cleanupPrevious?.();
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.tabIndex = -1;
  iframe.title = 'Print preview';
  iframe.style.cssText = `position:fixed;left:-${width + 200}px;top:0;width:${width}px;height:900px;border:0;`;
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  doc.open();
  doc.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><title></title></head><body></body></html>');
  doc.close();
  doc.title = title;

  // App styles (Tailwind + site tokens), plus the fonts this document needs
  const pending = [];
  document.head.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
    const copy = node.cloneNode(true);
    doc.head.appendChild(copy);
    if (copy.tagName === 'LINK') pending.push(waitFor(copy));
  });
  for (const url of fontUrls.filter(Boolean)) {
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.crossOrigin = 'anonymous';
    link.href = url;
    doc.head.appendChild(link);
    pending.push(waitFor(link));
  }
  const style = doc.createElement('style');
  style.textContent = `html,body{margin:0;background:${background}} ${css}`;
  doc.head.appendChild(style);

  const host = doc.createElement('div');
  doc.body.appendChild(host);
  const root = createRoot(host);
  flushSync(() => root.render(element));

  const prevTitle = document.title;
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    busy = false;
    if (cleanupPrevious === cleanup) cleanupPrevious = null;
    document.title = prevTitle;
    try {
      root.unmount();
    } catch {
      /* already gone */
    }
    iframe.remove();
  };

  try {
    await Promise.race([Promise.all(pending), timeout(5000)]);
    // Lazy images below the (hidden) fold would otherwise never load before printing
    doc.querySelectorAll('img').forEach((img) => {
      img.loading = 'eager';
      img.decoding = 'sync';
    });
    await Promise.race([
      Promise.all(Array.from(doc.images).map((img) => (img.complete ? null : waitFor(img)))),
      timeout(6000),
    ]);
    await Promise.race([doc.fonts?.ready, timeout(4000)]);
    const win = iframe.contentWindow;
    await nextFrame(win);
    await nextFrame(win);
    // Chrome and Edge name the PDF after the top page's title
    document.title = title;
    win.addEventListener('afterprint', () => setTimeout(cleanup, 300), { once: true });
    cleanupPrevious = cleanup;
    win.focus();
    win.print();
    busy = false; // print() blocks until the dialog closes in most browsers
    // print() blocks in most browsers; where it doesn't, afterprint handles cleanup. Safety net:
    setTimeout(cleanup, 10 * 60 * 1000);
    setTimeout(() => {
      document.title = prevTitle;
    }, 1500);
  } catch (e) {
    cleanup();
    throw e;
  }
}

/** Print the active résumé version (or its cover letter) — the browser saves it as a PDF. */
export function printResume(project, doc = 'resume') {
  const cfg = normalizeResume(project.resume);
  const name = buildResume(project).header.name || 'Resume';
  return printElement(<ResumeDocument project={project} doc={doc} print />, {
    title: `${name} — ${doc === 'letter' ? 'Cover letter' : 'Résumé'}`,
    css: resumePrintCss(cfg),
    fontUrls: [RESUME_FONTS[cfg.font]?.url, RESUME_FONTS.serif.url],
    width: 900,
  });
}

/** Print the website itself as a document. */
export function printSite(project) {
  const bg = buildTokens(project.theme).default.bg;
  return printElement(<SiteRenderer project={project} mode="preview" motion={false} />, {
    title: project.settings?.seo?.title || siteName(project),
    css: `@page { size: A4; margin: 0; } header.sticky { position: static !important; } body { background: ${bg}; }`,
    fontUrls: [fontUrl(project.theme?.fonts)],
    width: 1100,
    background: bg,
  });
}
