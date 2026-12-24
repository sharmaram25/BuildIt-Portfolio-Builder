// Résumé writing review. Local heuristics that catch the most common problems
// recruiters mention: weak openers, no measurable results, first person,
// buzzwords, overlong bullets, tense slips and repetitive verbs.
import { buildResume } from './resume';
import { isSample } from './sample';

const WEAK = /^(responsible for|helped( to)?|assisted( with| in)?|worked on|participated in|involved in|tasked with|duties included|in charge of|was part of|contributed to)\b/i;
const FIRST_PERSON = /\b(I|me|my|myself|we|our)\b/;
const METRIC = /(\d|%|\$|€|£|¥|\b(one|two|three|four|five|six|seven|eight|nine|ten|twice|double[ds]?|tripled?|halved?|hundreds?|thousands?|millions?)\b)/i;
const BUZZ = ['team player', 'hard-working', 'hardworking', 'detail-oriented', 'go-getter', 'synergy', 'results-driven', 'self-starter', 'think outside the box', 'dynamic', 'passionate about', 'rockstar', 'ninja', 'guru', 'best-in-class', 'proven track record'];
const PRESENT = new Set(['lead', 'manage', 'build', 'design', 'develop', 'create', 'drive', 'own', 'run', 'oversee', 'coordinate', 'deliver', 'write', 'maintain', 'support', 'mentor', 'launch', 'grow', 'plan', 'handle', 'analyze', 'analyse', 'implement', 'organize', 'organise', 'teach', 'sell', 'negotiate']);
const STRONG = ['Led', 'Built', 'Shipped', 'Reduced', 'Grew', 'Launched', 'Designed', 'Negotiated', 'Streamlined', 'Automated', 'Increased', 'Cut'];

const IRREGULAR = { lead: 'led', build: 'built', run: 'ran', write: 'wrote', teach: 'taught', sell: 'sold', grow: 'grew', drive: 'drove', plan: 'planned' };
const past = (w) => {
  const p = IRREGULAR[w] || (w.endsWith('e') ? `${w}d` : `${w}ed`);
  return p[0].toUpperCase() + p.slice(1);
};
const firstWord = (s) => (s.match(/^[A-Za-z][\w-]*/) || [''])[0];
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const clip = (s, n = 70) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const dateShape = (d = '') => {
  const v = String(d).trim();
  if (!v || /present|current|now/i.test(v)) return null;
  if (/^\d{4}$/.test(v)) return 'year';
  if (/^[A-Za-z]{3,9}\.? \d{4}$/.test(v)) return 'month-year';
  if (/^\d{1,2}[/.-]\d{4}$/.test(v)) return 'numeric';
  if (/^\d{4}-\d{2}$/.test(v)) return 'iso';
  return 'other';
};

export const hasNumber = (s) => METRIC.test(s);

/** Opening verbs, grouped by what the person wants to say. */
export const VERBS = {
  'I made something': ['Built', 'Designed', 'Launched', 'Wrote', 'Organised'],
  'I improved something': ['Improved', 'Simplified', 'Redesigned', 'Automated', 'Fixed'],
  'I grew or saved': ['Increased', 'Reduced', 'Saved', 'Won', 'Doubled'],
  'I led people': ['Led', 'Managed', 'Coordinated', 'Trained', 'Hired'],
  'I helped people': ['Taught', 'Advised', 'Supported', 'Resolved', 'Cared for'],
};

/** What a line says once a weak opening or “I” is taken off. */
export const lineCore = (line = '') => line.replace(WEAK, '').replace(/^\s*(I|We)\s+/, '').trim();

/** “Redesigned” + “the booking system” + “cutting no-shows by 18%” → one résumé line. */
export function composeLine({ verb = '', what = '', result = '' }) {
  const clean = (s) => s.trim().replace(/[.,;\s]+$/, '').replace(/^(The|A|An|Our|My|New)\b/, (w) => w.toLowerCase());
  const start = [verb.trim(), clean(what)].filter(Boolean).join(' ');
  return cap([start, clean(result)].filter(Boolean).join(', '));
}

/** Apply an issue's suggested fix to the project's source text. Returns the patch, or null. */
export function fixPatch(project, issue) {
  const sec = project.sections.find((s) => s.id === issue.sectionId);
  const item = sec?.data.items?.find((x) => x.id === issue.itemId);
  if (!item || !issue.fix || !issue.quote) return null;
  const desc = String(item.description || '');
  if (!desc.includes(issue.quote)) return null;
  return { sectionId: sec.id, itemId: item.id, description: desc.replace(issue.quote, issue.fix.to) };
}

export function reviewWriting(project) {
  const r = buildResume(project);
  const issues = [];
  const add = (level, title, detail, sectionId, quote, extra = {}) => issues.push({ id: `${title}-${issues.length}`, level, title, detail, sectionId, quote, ...extra });
  const exp = r.blocks.find((b) => b.key === 'experience');
  const bullets = [];

  (exp?.items || []).forEach((x) => {
    const lines = [...(x.bullets || []), ...(x.prose ? [x.prose] : [])];
    const isCurrent = /present|current|now/i.test(x.end || '');
    lines.forEach((line) => {
      bullets.push({ line, x });
      const at = { itemId: x.id };
      if (WEAK.test(line)) add('warn', 'Weak opener', `“${clip(line)}”. Start with what you did: ${STRONG.slice(0, 4).join(', ')}…`, x._sectionId, line, at);
      if (FIRST_PERSON.test(line)) {
        const fixed = /^(I|We)\s+/.test(line) ? cap(line.replace(/^(I|We)\s+/, '')) : null;
        add('warn', 'First person in a bullet', `“${clip(line)}”. Résumé bullets usually drop “I”, “my” and “we”.`, x._sectionId, line, { ...at, fix: fixed && { to: fixed, label: `Change to “${clip(fixed, 40)}”` } });
      }
      if (line.length > 220) add('info', 'Long bullet', `“${clip(line, 50)}” is ${line.length} characters. Aim for one or two lines.`, x._sectionId, line, at);
      const w = firstWord(line).toLowerCase();
      if (!isCurrent && PRESENT.has(w)) {
        const to = past(w) + line.slice(firstWord(line).length);
        add('info', 'Present tense in a past role', `“${clip(line)}” is under ${x.role || 'a past role'}, which has ended. Try “${past(w)}”.`, x._sectionId, line, { ...at, fix: { to, label: `Change to “${past(w)}”` } });
      }
    });
  });

  // Measurable results
  const withNumbers = bullets.filter((b) => METRIC.test(b.line)).length;
  if (bullets.length >= 3 && withNumbers / bullets.length < 0.5) {
    const example = bullets.find((b) => !METRIC.test(b.line));
    add('warn', 'Few measurable results', `${withNumbers} of ${bullets.length} experience lines include a number. Add scale or outcomes: users, %, time saved, revenue, team size.`, example?.x._sectionId, example?.line, { itemId: example?.x.id });
  }

  // Repeated opening verbs
  const counts = {};
  bullets.forEach((b) => {
    const w = firstWord(b.line);
    if (w) counts[w.toLowerCase()] = (counts[w.toLowerCase()] || 0) + 1;
  });
  Object.entries(counts)
    .filter(([, n]) => n >= 3)
    .forEach(([w, n]) => add('info', 'Repeated verb', `${n} lines start with “${w[0].toUpperCase()}${w.slice(1)}”. Vary them to keep the reader’s attention.`, exp?.sectionId));

  // Buzzwords anywhere in the résumé text
  const allText = [r.blocks.find((b) => b.key === 'summary')?.text || '', ...bullets.map((b) => b.line)].join(' ').toLowerCase();
  const buzz = BUZZ.filter((b) => allText.includes(b));
  if (buzz.length) add('info', 'Clichés', `“${buzz.slice(0, 3).join('”, “')}”. Show it with an example instead of claiming it.`, r.blocks.find((b) => b.key === 'summary')?.sectionId || exp?.sectionId);

  // Date formats
  const shapes = new Set();
  ['experience', 'education'].forEach((k) => r.blocks.find((b) => b.key === k)?.items.forEach((x) => [x.start, x.end].forEach((d) => dateShape(d) && shapes.add(dateShape(d)))));
  if (shapes.size > 1) add('info', 'Mixed date formats', 'Some dates are years and others include months. Pick one style for every entry.', exp?.sectionId);

  // Summary
  const sum = r.blocks.find((b) => b.key === 'summary');
  if (sum && FIRST_PERSON.test(sum.text) && /\b(I am|I'm)\b/.test(sum.text)) add('info', 'Summary starts with “I am”', 'A summary often reads stronger as a headline-style sentence: “Product designer with 8 years…”.', sum.sectionId);

  const score = bullets.length ? Math.round((withNumbers / bullets.length) * 100) : null;
  // Advice about the template's fictional jobs would be misleading
  const sample = project.sections.some((s) => s.type === 'experience' && !s.touched);
  const partly = !sample && project.sections.some((s) => s.type === 'experience' && isSample(project, s));
  return { issues, bullets: bullets.length, withNumbers, score, sample, partly };
}
