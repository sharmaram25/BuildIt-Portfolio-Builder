// Section clipboard: copy a section in one portfolio, paste it into another.
// Stored in localStorage so it works across tabs and portfolios.
import { normalizeSection } from '../sections/registry';
import { uid, clone } from './utils';

const KEY = 'buildit:clipboard';

export function copySection(section) {
  const payload = { format: 'buildit-section', version: 2, copiedAt: Date.now(), section: clone(section) };
  try {
    localStorage.setItem(KEY, JSON.stringify(payload));
  } catch {
    return false; // storage full (very large images)
  }
  try {
    navigator.clipboard?.writeText(JSON.stringify(payload));
  } catch {
    /* system clipboard is optional */
  }
  return true;
}

export function peekClipboard() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null');
    return p?.format === 'buildit-section' ? p : null;
  } catch {
    return null;
  }
}

/** A fresh copy of the clipboard section with new ids, ready to insert. */
export function sectionFromClipboard() {
  const p = peekClipboard();
  if (!p) return null;
  const s = normalizeSection(p.section);
  if (!s) return null;
  s.id = uid('s_');
  for (const [k, v] of Object.entries(s.data)) {
    if (Array.isArray(v) && v.length && typeof v[0] === 'object') s.data[k] = v.map((it) => ({ ...it, id: uid() }));
  }
  return s;
}
