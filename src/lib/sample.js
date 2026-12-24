// Tells the user's own content apart from what the template came with.
import { createProject } from './projects';
import { buildResume } from './resume';
import { getDef } from '../sections/registry';

const cache = new Map();
/** The untouched project this one started from. */
export function baseOf(project) {
  const key = project.templateId || '';
  if (!cache.has(key)) cache.set(key, createProject(key ? { templateId: key } : { starter: 'resume' }));
  return cache.get(key);
}

export const isSampleEmail = (e = '') => /[@.]example(\.\w+)?$|^you@/i.test(e.trim());

const PLACEHOLDERS = { name: ['Your Name'], headline: ['What you do'], location: ['City, Country'], email: [], phone: [] };

/** The résumé header without anything that came from the template: { name, headline, email, phone, location } */
export function ownDetails(project) {
  const now = buildResume(project).header;
  const was = buildResume(baseOf(project)).header;
  const out = {};
  for (const k of Object.keys(PLACEHOLDERS)) {
    const v = (now[k] || '').trim();
    out[k] = v === (was[k] || '').trim() || PLACEHOLDERS[k].includes(v) || (k === 'email' && isSampleEmail(v)) ? '' : v;
  }
  return out;
}

// Entries nobody would keep from a template. (A sample skill such as “Python” may well be true.)
const PERSONAL = new Set(['experience', 'education', 'projects', 'testimonials', 'achievements']);
const same = (item, sample) => Object.keys(sample).every((k) => k === 'id' || JSON.stringify(item[k] ?? '') === JSON.stringify(sample[k] ?? ''));

/** Template entries left behind in a section that has otherwise been edited. */
export function leftoverItems(project, section) {
  if (!section.touched || !PERSONAL.has(section.type)) return [];
  const def = getDef(section.type);
  const list = def.fields.find((f) => f.key === 'items');
  const original = baseOf(project).sections.filter((s) => s.type === section.type).flatMap((s) => s.data.items || []);
  const samples = [...original, ...(def.defaults().items || []), ...(list?.newItem ? [list.newItem()] : [])];
  const left = (section.data.items || []).filter((it) => samples.some((s) => same(it, s)));
  // Nothing changed at all: the section was marked as reviewed on purpose
  return left.length === (section.data.items || []).length && left.length === original.length ? [] : left;
}

const LAYOUT_ONLY = ['divider', 'spacer'];
/** True while a section still shows any of the template's content. */
export const isSample = (project, section) => !LAYOUT_ONLY.includes(section.type) && (!section.touched || leftoverItems(project, section).length > 0);
