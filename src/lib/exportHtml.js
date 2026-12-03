import { createElement } from 'react';
import SiteRenderer, { siteName } from '../sections/SiteRenderer';
import { fontUrl, buildTokens } from './theme';
import { slugify, clone, initials } from './utils';

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------------------------------------------------------------- CSS
function collectRules() {
  const rules = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let list;
    try {
      list = sheet.cssRules;
    } catch {
      continue; // cross-origin (e.g. Google Fonts) — handled separately
    }
    if (list) rules.push(...Array.from(list));
  }
  return rules;
}

// Strip pseudo-classes/elements and state attributes (but not Tailwind's escaped colons like `md\:flex`)
const PSEUDO = /(?<!\\)::?[a-zA-Z-]+(\((?:[^()]|\([^()]*\))*\))?|\[open\]/g;
// Rules that only apply after JavaScript runs or in other states — always keep
const ALWAYS = /data-reveal|js-motion|is-in|data-motion|prefers-reduced-motion/;

function selectorUsed(doc, selectorText) {
  if (ALWAYS.test(selectorText)) return true;
  return selectorText.split(',').some((sel) => {
    const s = sel.replace(PSEUDO, '').trim();
    if (!s || s === '*' || /^(html|body|:root)\b/.test(s)) return true;
    try {
      return !!doc.querySelector(s);
    } catch {
      return true; // can't evaluate — keep to be safe
    }
  });
}

function pruneCss(rules, doc) {
  const out = [];
  for (const rule of rules) {
    if (rule.type === CSSRule.STYLE_RULE) {
      if (selectorUsed(doc, rule.selectorText)) out.push(rule.cssText);
    } else if (rule.type === CSSRule.MEDIA_RULE || (typeof CSSSupportsRule !== 'undefined' && rule instanceof CSSSupportsRule)) {
      const keep = [];
      for (const r of Array.from(rule.cssRules)) if (r.type !== CSSRule.STYLE_RULE || selectorUsed(doc, r.selectorText)) keep.push(r.cssText);
      if (keep.length) {
        const prelude = rule.type === CSSRule.MEDIA_RULE ? `@media ${rule.conditionText || rule.media.mediaText}` : `@supports ${rule.conditionText}`;
        out.push(`${prelude}{${keep.join('')}}`);
      }
    } else if (rule.type === CSSRule.FONT_FACE_RULE) {
      // App fonts are not needed in the exported site; theme fonts are added below
    } else if (rule.type !== CSSRule.IMPORT_RULE) {
      out.push(rule.cssText);
    }
  }
  return out.join('\n');
}

// ---------------------------------------------------------------- embedding
const blobToDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

async function fetchWithTimeout(url, ms = 15000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctl.signal, mode: 'cors', credentials: 'omit' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  } finally {
    clearTimeout(t);
  }
}

/**
 * Download the theme's font files and inline them as data URLs, so the site
 * renders with the intended typography even offline or where Google is blocked.
 * Keeps the Latin and Latin Extended subsets (covers English and most European languages).
 */
async function embedFonts(fontsId) {
  const res = await fetchWithTimeout(fontUrl(fontsId));
  const css = await res.text();
  const blocks = css.split(/(?=\/\*\s*[\w-]+\s*\*\/\s*@font-face)/).filter((b) => /@font-face/.test(b));
  const wanted = blocks.filter((b) => /\/\*\s*(latin|latin-ext)\s*\*\//.test(b));
  const chosen = wanted.length ? wanted : blocks;
  const cache = new Map();
  let out = '';
  for (const block of chosen) {
    let b = block;
    const urls = [...b.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]);
    for (const u of urls) {
      if (!cache.has(u)) cache.set(u, fetchWithTimeout(u).then((r) => r.blob()).then(blobToDataUrl));
      b = b.replace(u, await cache.get(u));
    }
    out += b.replace(/\/\*[^*]*\*\//g, '').trim() + '\n';
  }
  return out;
}

const IMAGE_KEY = /image|photo|avatar|bgimage|logo|src$/i;

/** Collect remote image URLs used anywhere in the project (content and section styles). */
function remoteImages(project) {
  const found = new Set();
  const walk = (v, key = '') => {
    if (typeof v === 'string') {
      if (IMAGE_KEY.test(key) && /^https?:\/\//i.test(v)) found.add(v);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k));
  };
  walk(project.sections);
  return [...found];
}

/** Fetch an image and re-encode it at a sensible size for the web. */
async function imageToDataUrl(url, maxSize = 1800) {
  const blob = await (await fetchWithTimeout(url, 20000)).blob();
  if (!blob.type.startsWith('image/')) throw new Error('Not an image');
  if (blob.type === 'image/svg+xml' || blob.size < 250_000) return blobToDataUrl(blob);
  const bmp = await createImageBitmap(blob);
  const scale = Math.min(1, maxSize / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const webp = canvas.toDataURL('image/webp', 0.82);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.84);
}

function replaceDeep(v, map, key = '') {
  if (typeof v === 'string') return IMAGE_KEY.test(key) && map.has(v) ? map.get(v) : v;
  if (Array.isArray(v)) return v.map((x) => replaceDeep(x, map, key));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, replaceDeep(x, map, k)]));
  return v;
}

// ---------------------------------------------------------------- head extras
function faviconTag(fav, project) {
  if (!fav) {
    // No favicon chosen: initials on the accent colour, so browser tabs still look intentional
    const t = buildTokens(project.theme).default;
    const text = esc(initials(siteName(project)));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${t.accent}"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="system-ui,sans-serif" font-size="28" font-weight="700" fill="${t.accentFg}">${text}</text></svg>`;
    return `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(svg)}">`;
  }
  if (/^(https?:|data:)/.test(fav)) return `<link rel="icon" href="${esc(fav)}">`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">${esc(fav.slice(0, 2))}</text></svg>`;
  return `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(svg)}">`;
}

function jsonLd(project) {
  const profile = project.sections.find((s) => s.type === 'personal_info' && !s.hidden)?.data;
  const social = project.sections.find((s) => s.type === 'social_links' && !s.hidden)?.data;
  if (!profile?.name) return '';
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    jobTitle: profile.title || undefined,
    email: profile.email ? `mailto:${profile.email}` : undefined,
    address: profile.location || undefined,
    sameAs: (social?.items || []).map((l) => l.url).filter((u) => /^https?:/.test(u)),
  };
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

// Reveal-on-scroll, identical to the live preview. Content stays visible without JavaScript.
const MOTION_SCRIPT = `<script>(function(){var r=document.querySelector('.site-root');if(!r||!('IntersectionObserver' in window))return;var m=r.getAttribute('data-motion');if(!m||m==='none'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var els=r.querySelectorAll('[data-reveal]');els.forEach(function(el){if(el.getBoundingClientRect().top<innerHeight*0.95)el.classList.add('is-in')});document.documentElement.classList.add('js-motion');var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -6% 0px'});els.forEach(function(el){if(!el.classList.contains('is-in'))io.observe(el)})})();</script>`;

// ---------------------------------------------------------------- build
/**
 * Build a standalone HTML file for a project.
 * embed: inline fonts and remote images so the file looks identical anywhere, even offline.
 * Returns { html, report } where report describes what was embedded.
 */
export async function buildSite(project, { embed = true, onProgress } = {}) {
  const report = { fonts: 'linked', images: { total: 0, embedded: 0, failed: [] }, external: [] };
  let source = project;

  if (embed) {
    const urls = remoteImages(project);
    report.images.total = urls.length;
    const map = new Map();
    let done = 0;
    await Promise.all(
      urls.map(async (u) => {
        try {
          map.set(u, await imageToDataUrl(u));
          report.images.embedded++;
        } catch {
          report.images.failed.push(u);
        } finally {
          onProgress?.({ step: 'images', done: ++done, total: urls.length });
        }
      })
    );
    source = { ...clone(project), sections: replaceDeep(project.sections, map) };
  }

  const { renderToStaticMarkup } = await import('react-dom/server');
  const markup = renderToStaticMarkup(createElement(SiteRenderer, { project: source, mode: 'export' }));
  const doc = new DOMParser().parseFromString(`<!doctype html><html><body>${markup}</body></html>`, 'text/html');
  const css = pruneCss(collectRules(), doc);

  // Fonts
  let fontCss = '';
  if (embed) {
    onProgress?.({ step: 'fonts' });
    try {
      fontCss = await embedFonts(source.theme?.fonts);
      report.fonts = 'embedded';
    } catch {
      report.fonts = 'linked';
    }
  }

  // Things that inherently live elsewhere (video players, maps)
  if (doc.querySelector('iframe[src*="youtube"], iframe[src*="vimeo"], iframe[src*="loom"]')) report.external.push('Video embeds load from their provider.');
  if (doc.querySelector('iframe[src*="maps.google"]')) report.external.push('Maps load from Google Maps.');

  const seo = source.settings?.seo || {};
  const name = siteName(source);
  const title = seo.title?.trim() || name;
  const desc = seo.description?.trim() || '';
  const lang = source.settings?.lang || 'en';
  const dark = source.theme?.mode === 'dark';

  const head = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc(title)}</title>`,
    desc && `<meta name="description" content="${esc(desc)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(title)}">`,
    desc && `<meta property="og:description" content="${esc(desc)}">`,
    seo.image && /^https?:/.test(seo.image) && `<meta property="og:image" content="${esc(seo.image)}">`,
    `<meta name="twitter:card" content="${seo.image ? 'summary_large_image' : 'summary'}">`,
    `<meta name="theme-color" content="${dark ? '#0b1020' : '#ffffff'}">`,
    `<meta name="generator" content="BuildIt">`,
    // Hide any image that can't load (e.g. offline and not embedded) instead of showing broken alt text
    `<script>addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='IMG'){t.style.visibility='hidden'}},true)</script>`,
    faviconTag(seo.favicon, source),
    report.fonts === 'embedded'
      ? `<style>${fontCss}</style>`
      : `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${fontUrl(source.theme?.fonts)}">`,
    `<style>html{scroll-behavior:smooth;-webkit-text-size-adjust:100%;text-size-adjust:100%}body{margin:0;-webkit-font-smoothing:antialiased}${css}</style>`,
    jsonLd(source),
    source.settings?.customHead?.trim() || '',
  ]
    .filter(Boolean)
    .join('\n    ');

  const html = `<!doctype html>
<html lang="${esc(lang)}">
  <head>
    ${head}
  </head>
  <body>
    <a href="#main-content" style="position:absolute;left:-9999px;top:0" onfocus="this.style.left='8px'" onblur="this.style.left='-9999px'">Skip to content</a>
    ${markup.replace('<main>', '<main id="main-content">')}
    ${MOTION_SCRIPT}
  </body>
</html>
`;
  return { html, report };
}

/** Backwards-compatible helper returning just the HTML string. */
export async function buildHtml(project, opts) {
  return (await buildSite(project, opts)).html;
}

export function exportFilename(project, ext = 'html') {
  return `${slugify(siteName(project))}.${ext}`;
}
