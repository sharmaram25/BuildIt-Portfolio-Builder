// Find & replace across every piece of text in a project (sections, résumé text, letter).
import { sectionLabel } from '../sections/registry';

// Never touch identifiers, URLs, images or colours
const SKIP_KEY = /^(id|image|photo|avatar|bgImage|logo|url|liveUrl|repoUrl|href|.*Href|formAction|resumeUrl|platform|icon|variant|tone|anchor|.*Pos|_.*)$/i;

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const makeRegex = (q, { matchCase = false, wholeWord = false } = {}) => (q ? new RegExp(`${wholeWord ? '\\b' : ''}${esc(q)}${wholeWord ? '\\b' : ''}`, matchCase ? 'g' : 'gi') : null);

function walk(value, visit, key = '') {
  if (typeof value === 'string') return SKIP_KEY.test(key) || /^(https?:|data:|mailto:|tel:|#)/i.test(value) ? value : visit(value, key);
  if (Array.isArray(value)) return value.map((v) => walk(v, visit, key));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v, visit, k)]));
  return value;
}

/** Matches grouped by where they are, with a short snippet of context. */
export function findMatches(project, query, opts) {
  const re = makeRegex(query, opts);
  if (!re) return { total: 0, groups: [] };
  const groups = [];
  const collect = (where, sectionId, obj) => {
    const snippets = [];
    walk(obj, (str) => {
      for (const m of str.matchAll(re)) {
        const start = Math.max(0, m.index - 28);
        const end = Math.min(str.length, m.index + m[0].length + 28);
        snippets.push({ before: (start > 0 ? '…' : '') + str.slice(start, m.index), match: m[0], after: str.slice(m.index + m[0].length, end) + (end < str.length ? '…' : '') });
      }
      return str;
    });
    if (snippets.length) groups.push({ where, sectionId, count: snippets.length, snippets: snippets.slice(0, 4) });
  };
  project.sections.forEach((s) => collect(sectionLabel(s) + (s.hidden ? ' (hidden)' : ''), s.id, s.data));
  if (project.resume) collect('Résumé text', null, { headline: project.resume.headline, summary: project.resume.summary, letter: project.resume.letter });
  return { total: groups.reduce((a, g) => a + g.count, 0), groups };
}

/** Returns a new project with every match replaced. */
export function replaceInProject(project, query, replacement, opts) {
  const re = makeRegex(query, opts);
  if (!re) return project;
  const swap = (str) => str.replace(re, () => replacement);
  return {
    ...project,
    sections: project.sections.map((s) => ({ ...s, data: walk(s.data, swap) })),
    resume: project.resume ? { ...project.resume, headline: swap(project.resume.headline || ''), summary: swap(project.resume.summary || ''), letter: walk(project.resume.letter || {}, swap) } : project.resume,
  };
}
