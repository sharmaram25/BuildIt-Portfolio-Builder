// Résumé engine. A résumé is *derived* from the same sections as the website,
// so the two never drift apart. Only presentation settings live in project.resume.
import { SOCIAL_PLATFORMS } from '../sections/icons';
import { paragraphs } from './utils';

export const RESUME_BLOCKS = {
  summary: { label: 'Summary', defaultTitle: 'Summary', source: null },
  experience: { label: 'Experience', defaultTitle: 'Experience', source: 'experience' },
  projects: { label: 'Projects', defaultTitle: 'Selected projects', source: 'projects' },
  education: { label: 'Education', defaultTitle: 'Education', source: 'education' },
  skills: { label: 'Skills', defaultTitle: 'Skills', source: 'skills' },
  achievements: { label: 'Awards & certifications', defaultTitle: 'Awards & certifications', source: 'achievements' },
  publications: { label: 'Publications & talks', defaultTitle: 'Publications & talks', source: 'blog_posts' },
  services: { label: 'Services', defaultTitle: 'Services', source: 'services' },
};

export const RESUME_TEMPLATES = {
  classic: { label: 'Classic', note: 'Centered header, serif headings. Timeless.' },
  modern: { label: 'Modern', note: 'Two columns with a sidebar and accent colour.' },
  compact: { label: 'Compact (ATS)', note: 'Plain, single column. Best for application portals.' },
  executive: { label: 'Executive', note: 'Bold name band, generous spacing.' },
  minimal: { label: 'Minimal', note: 'Light name, labels in a quiet left column. Lots of air.' },
  timeline: { label: 'Timeline', note: 'Dates in a left rail with a connecting line — a career at a glance.' },
  sidebar: { label: 'Sidebar', note: 'Tinted full-height sidebar for contact and skills; experience gets the room.' },
  elegant: { label: 'Elegant', note: 'Centred serif name, small caps and hairline dividers.' },
};

export const RESUME_FONTS = {
  geist: { label: 'Geist', css: "'Geist', system-ui, sans-serif", url: 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=swap' },
  sans: { label: 'Inter', css: "'Inter', system-ui, sans-serif", url: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap' },
  serif: { label: 'Source Serif', css: "'Source Serif 4', Georgia, serif", url: 'https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700&display=swap' },
  plex: { label: 'IBM Plex Sans', css: "'IBM Plex Sans', system-ui, sans-serif", url: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&display=swap' },
  garamond: { label: 'EB Garamond', css: "'EB Garamond', Georgia, serif", url: 'https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500;600;700&display=swap' },
};

export const PAPER = {
  a4: { label: 'A4', css: 'A4', widthPx: 794, heightMm: 297, widthMm: 210 },
  letter: { label: 'Letter', css: 'letter', widthPx: 816, heightMm: 279.4, widthMm: 215.9 },
};

export const MARGIN_MM = 14;
export const MARGINS = { narrow: 10, normal: 14, wide: 20 };
export const marginOf = (cfg) => MARGINS[cfg?.margin] ?? MARGIN_MM;
export const MM = 96 / 25.4; // px per mm

export const DEFAULT_LETTER = { recipient: '', company: '', role: '', address: '', greeting: '', body: '', closing: 'Kind regards,' };

export const DEFAULT_RESUME = {
  id: 'main',
  name: 'General',
  jobDescription: '',
  template: 'classic',
  paper: 'a4',
  font: 'sans',
  density: 'normal', // compact | normal | relaxed
  scale: 100, // % font size
  accent: true,
  showPhoto: false,
  headline: '',
  summary: '',
  website: '',
  maxProjects: 3,
  margin: 'normal', // narrow | normal | wide
  accentColor: '', // optional résumé-only accent (any colour, contrast-corrected)
  hiddenItems: {}, // entries hidden from this version only
  qr: false, // QR code linking to the portfolio URL (not used by the Compact/ATS design)
  order: ['summary', 'experience', 'projects', 'education', 'skills', 'achievements', 'publications', 'services'],
  blocks: {
    summary: { include: true, title: '' },
    experience: { include: true, title: '' },
    projects: { include: true, title: '' },
    education: { include: true, title: '' },
    skills: { include: true, title: '' },
    achievements: { include: true, title: '' },
    publications: { include: false, title: '' },
    services: { include: false, title: '' },
  },
};

export function normalizeResume(r = {}) {
  const order = Array.isArray(r.order) ? r.order.filter((k) => RESUME_BLOCKS[k]) : [];
  for (const k of DEFAULT_RESUME.order) if (!order.includes(k)) order.push(k);
  const blocks = {};
  for (const k of Object.keys(RESUME_BLOCKS)) blocks[k] = { ...DEFAULT_RESUME.blocks[k], ...(r.blocks?.[k] || {}) };
  return { ...DEFAULT_RESUME, ...r, order, blocks, letter: { ...DEFAULT_LETTER, ...(r.letter || {}) } };
}

const all = (project, type) => project.sections.filter((s) => s.type === type);
const itemsOf = (project, type) => all(project, type).flatMap((s) => (s.data.items || []).map((it) => ({ ...it, _sectionId: s.id })));

const BULLET = /^[-•*](\s+|$)/;

/** Split "- " lines into bullets; plain lines become a lead paragraph. Empty bullets are dropped unless `keepEmpty`. */
export function bulletsOf(text = '', { keepEmpty = false } = {}) {
  const lines = String(text).split('\n').map((l) => l.trim()).filter(Boolean);
  const bullets = [];
  const prose = [];
  for (const l of lines) {
    if (BULLET.test(l)) {
      const b = l.replace(BULLET, '');
      if (b || keepEmpty) bullets.push(b);
    } else prose.push(l);
  }
  return { prose: prose.join(' '), bullets };
}

// ---- Editing a description's bullets in place (used by the résumé canvas). Bullet indexes
// count bullet lines only; prose lines are kept where they are.
function bulletLines(text = '') {
  const lines = String(text).split('\n');
  const idx = [];
  lines.forEach((l, i) => BULLET.test(l.trim()) && idx.push(i));
  return { lines, idx };
}
const tidy = (lines) => lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();

export function setBullet(text, index, value) {
  const { lines, idx } = bulletLines(text);
  if (idx[index] == null) return insertBullet(text, idx.length - 1, value);
  lines[idx[index]] = `- ${value}`;
  return tidy(lines);
}
export function insertBullet(text, afterIndex, value = '') {
  const { lines, idx } = bulletLines(text);
  const at = afterIndex >= 0 && idx[afterIndex] != null ? idx[afterIndex] + 1 : lines.length;
  if (!String(text).trim()) return `- ${value}`;
  lines.splice(at, 0, `- ${value}`);
  return tidy(lines);
}
export function removeBullet(text, index) {
  const { lines, idx } = bulletLines(text);
  if (idx[index] == null) return text;
  lines.splice(idx[index], 1);
  return tidy(lines);
}
/** Replace the lead paragraph (non-bullet lines) and keep the bullets. */
export function setProse(text, value) {
  const { lines } = bulletLines(text);
  const bullets = lines.filter((l) => BULLET.test(l.trim()));
  return tidy([...(value.trim() ? [value.trim()] : []), ...bullets]);
}

const stripMd = (s = '') => String(s).replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

/** Build the résumé model from a project. */
export function buildResume(project, { withHidden = false } = {}) {
  const cfg = normalizeResume(project.resume);
  const hiddenSet = cfg.hiddenItems || {};
  const items = (p, type) => itemsOf(p, type).filter((it) => withHidden || !hiddenSet[it.id]).map((it) => (hiddenSet[it.id] ? { ...it, _hidden: true } : it));
  const profileSec = all(project, 'personal_info')[0];
  const heroSec = all(project, 'hero_banner')[0];
  const aboutSec = all(project, 'about')[0];
  const contactSec = all(project, 'contact')[0];
  const p = profileSec?.data || {};
  const name = p.name || project.settings?.siteName || '';
  const headline = cfg.headline || p.title || heroSec?.data.eyebrow || '';
  const email = p.email || contactSec?.data.email || '';
  const phone = p.phone || contactSec?.data.phone || '';
  const location = p.location || contactSec?.data.location || '';

  const links = [];
  if (cfg.website) links.push({ label: cfg.website.replace(/^https?:\/\//, '').replace(/\/$/, ''), url: cfg.website });
  for (const l of items(project, 'social_links')) {
    if (!l.url || l.platform === 'email') continue;
    const pretty = l.label || l.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    links.push({ label: pretty, url: l.url, platform: SOCIAL_PLATFORMS[l.platform]?.label || '' });
  }

  const summary = stripMd(cfg.summary || p.bio || paragraphs(aboutSec?.data.content || '')[0] || heroSec?.data.subtitle || '');

  const blocks = [];
  for (const key of cfg.order) {
    const bc = cfg.blocks[key];
    if (!bc?.include) continue;
    const def = RESUME_BLOCKS[key];
    const title = bc.title?.trim() || def.defaultTitle;
    let list = [];
    let sectionId = def.source ? all(project, def.source)[0]?.id : profileSec?.id || aboutSec?.id;
    switch (key) {
      case 'summary':
        if (summary) blocks.push({ key, title, text: summary, sectionId });
        continue;
      case 'experience':
        list = items(project, 'experience').map((x) => ({ ...x, ...bulletsOf(stripMd(x.description), { keepEmpty: withHidden }) }));
        break;
      case 'projects':
        list = items(project, 'projects').slice(0, cfg.maxProjects || 99).map((x) => ({ ...x, description: stripMd(x.description) }));
        break;
      case 'education':
        list = items(project, 'education');
        break;
      case 'skills': {
        const groups = {};
        for (const s of items(project, 'skills')) {
          if (!s.name) continue;
          const g = s.group?.trim() || '';
          (groups[g] = groups[g] || { names: [], sectionId: s._sectionId }).names.push(s.name);
        }
        list = Object.entries(groups).map(([group, g]) => ({ group, names: g.names, _sectionId: g.sectionId }));
        break;
      }
      case 'achievements':
        list = items(project, 'achievements');
        break;
      case 'publications':
        list = items(project, 'blog_posts');
        break;
      case 'services':
        list = items(project, 'services');
        break;
      default:
    }
    if (list.length) blocks.push({ key, title, items: list, sectionId });
  }

  return {
    cfg,
    header: { name, headline, email, phone, location, links, photo: cfg.showPhoto ? p.photo : '', photoPos: p.photoPos, qr: cfg.qr && cfg.template !== 'compact' && /^https?:\/\/\S+\.\S+/.test(cfg.website || '') ? cfg.website.trim() : '', sectionId: profileSec?.id, contactSectionId: contactSec?.id, summaryOverride: !!cfg.summary, headlineOverride: !!cfg.headline },
    blocks,
  };
}

export const dateRange = (a, b) => [a, b].filter(Boolean).join(' – ');

/** Plain-text résumé for ATS forms and email. */
export function resumeToText(project) {
  const { header: h, blocks } = buildResume(project);
  const out = [];
  out.push(h.name.toUpperCase());
  if (h.headline) out.push(h.headline);
  out.push([h.location, h.email, h.phone].filter(Boolean).join(' | '));
  if (h.links.length) out.push(h.links.map((l) => l.url).join(' | '));
  for (const b of blocks) {
    out.push('', b.title.toUpperCase(), '-'.repeat(Math.min(b.title.length, 40)));
    if (b.key === 'summary') out.push(b.text);
    else if (b.key === 'experience')
      b.items.forEach((x, i) => {
        if (i) out.push('');
        out.push(`${x.role}${x.company ? ` — ${x.company}` : ''}${x.location ? `, ${x.location}` : ''}`);
        if (x.start || x.end) out.push(dateRange(x.start, x.end));
        if (x.prose) out.push(x.prose);
        x.bullets.forEach((bl) => out.push(`• ${bl}`));
      });
    else if (b.key === 'education') b.items.forEach((e) => out.push(`${e.degree}${e.school ? ` — ${e.school}` : ''}${e.start || e.end ? ` (${dateRange(e.start, e.end)})` : ''}${e.details ? `. ${e.details}` : ''}`));
    else if (b.key === 'skills') b.items.forEach((g) => out.push(`${g.group ? `${g.group}: ` : ''}${g.names.join(', ')}`));
    else if (b.key === 'projects') b.items.forEach((x) => out.push(`${x.title}${x.year ? ` (${x.year})` : ''}${x.description ? ` — ${x.description}` : ''}${x.liveUrl ? ` ${x.liveUrl}` : ''}`));
    else if (b.key === 'achievements') b.items.forEach((a) => out.push(`${a.title}${a.issuer ? ` — ${a.issuer}` : ''}${a.date ? ` (${a.date})` : ''}`));
    else if (b.key === 'publications') b.items.forEach((a) => out.push(`${a.title}${a.tag ? ` — ${a.tag}` : ''}${a.date ? ` (${a.date})` : ''}`));
    else if (b.key === 'services') b.items.forEach((a) => out.push(`${a.title}${a.description ? ` — ${a.description}` : ''}`));
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

export function resumeToMarkdown(project) {
  const { header: h, blocks } = buildResume(project);
  const out = [`# ${h.name}`];
  if (h.headline) out.push(`**${h.headline}**`);
  out.push([h.location, h.email && `[${h.email}](mailto:${h.email})`, h.phone, ...h.links.map((l) => `[${l.label}](${l.url})`)].filter(Boolean).join(' · '));
  for (const b of blocks) {
    out.push('', `## ${b.title}`, '');
    if (b.key === 'summary') out.push(b.text);
    else if (b.key === 'experience')
      b.items.forEach((x) => {
        out.push(`### ${x.role}${x.company ? ` — ${x.company}` : ''}`, `*${[dateRange(x.start, x.end), x.location].filter(Boolean).join(' · ')}*`, '');
        if (x.prose) out.push(x.prose, '');
        x.bullets.forEach((bl) => out.push(`- ${bl}`));
        out.push('');
      });
    else if (b.key === 'skills') b.items.forEach((g) => out.push(`- ${g.group ? `**${g.group}:** ` : ''}${g.names.join(', ')}`));
    else if (b.key === 'education') b.items.forEach((e) => out.push(`- **${e.degree}**, ${e.school}${e.start || e.end ? ` (${dateRange(e.start, e.end)})` : ''}${e.details ? ` — ${e.details}` : ''}`));
    else if (b.key === 'projects') b.items.forEach((x) => out.push(`- **${x.liveUrl ? `[${x.title}](${x.liveUrl})` : x.title}**${x.description ? ` — ${x.description}` : ''}`));
    else b.items.forEach((a) => out.push(`- **${a.title}**${a.issuer || a.tag ? ` — ${a.issuer || a.tag}` : ''}${a.date ? ` (${a.date})` : ''}`));
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

/** Résumé-specific quality tips. */
export function resumeTips(project, pages) {
  const { header, blocks, cfg } = buildResume(project);
  const tips = [];
  if (!header.name) tips.push('Add a Profile section with your name — it becomes the résumé header.');
  if (!header.email && !header.phone) tips.push('Add an email or phone number so recruiters can reach you.');
  const exp = blocks.find((b) => b.key === 'experience');
  if (!exp) tips.push('No experience yet. Add an Experience section (it can be hidden on the website).');
  exp?.items.forEach((x) => {
    if (!x.start && !x.end) tips.push(`“${x.role || 'A role'}” has no dates.`);
    if (!x.bullets.length && (x.prose || '').length > 280) tips.push(`“${x.role}” is one long paragraph — bullet points (start lines with “- ”) are easier to skim.`);
  });
  const sum = blocks.find((b) => b.key === 'summary');
  if (sum && sum.text.length > 600) tips.push('The summary is long. Aim for 2–4 sentences.');
  if (pages > 2) tips.push(`It runs to ${pages} pages. Most recruiters expect one or two — try Compact density or fewer projects.`);
  if (cfg.template !== 'compact' && cfg.showPhoto) tips.push('Photos are expected in some countries but discouraged in others (e.g. US, UK). Check local norms.');
  return tips;
}

const lowerFirst = (s = '') => (s && !/^[A-Z]{2}/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const trimEnd = (s = '') => s.replace(/[.;:,\s]+$/, '');
const andList = (arr) => (arr.length > 1 ? `${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}` : arr[0] || '');

/**
 * A plain, editable cover-letter draft assembled from the user's own content.
 * Bracketed text marks the parts only the writer can supply.
 */
export function draftLetter(project) {
  const { header: h, cfg, blocks } = buildResume(project);
  const L = cfg.letter;
  const role = L.role || '[role]';
  const company = L.company || '[company]';
  const exp = blocks.find((b) => b.key === 'experience')?.items?.[0];
  const skills = (blocks.find((b) => b.key === 'skills')?.items || []).flatMap((g) => g.names).slice(0, 3);
  const summary = blocks.find((b) => b.key === 'summary')?.text || '';
  const firstSentence = summary.split(/(?<=[.!?])\s/)[0] || '';
  const paras = [];
  paras.push(`I’m writing to apply for the ${role} role at ${company}.${firstSentence ? ` ${firstSentence}` : ''}`);
  if (exp) {
    const wins = (exp.bullets || []).slice(0, 2).map((b) => lowerFirst(trimEnd(b)));
    const where = `In my ${/present/i.test(exp.end || '') ? 'current' : 'most recent'} role as ${exp.role}${exp.company ? ` at ${exp.company}` : ''}`;
    paras.push(wins.length ? `${where}, my work has included: ${wins.join('; ')}.` : `${where}, [describe one result you’re proud of — with a number if you can].`);
  }
  paras.push(
    `${skills.length ? `I bring strengths in ${andList(skills)}, and I’d welcome the chance to put them to work at ${company}.` : `I’d welcome the chance to contribute at ${company}.`} [Add one sentence on why this company or team in particular.]`
  );
  paras.push('Thank you for your time and consideration. I’d be glad to talk further whenever suits you.');
  return {
    greeting: L.greeting || (L.recipient ? `Dear ${L.recipient},` : 'Dear Hiring Manager,'),
    body: paras.join('\n\n'),
    signature: h.name,
  };
}

export function letterToText(project) {
  const { header: h, cfg } = buildResume(project);
  const L = cfg.letter;
  const d = draftLetter(project);
  const date = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  const lines = [
    h.name,
    [h.email, h.phone, h.location].filter(Boolean).join(' | '),
    '',
    date,
    '',
    [L.recipient, L.company, L.address].filter(Boolean).join('\n'),
    '',
    L.greeting || d.greeting,
    '',
    L.body || d.body,
    '',
    L.closing || 'Kind regards,',
    h.name,
  ];
  return lines.join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
}
