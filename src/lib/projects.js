import { uid, clone } from './utils';
import { DEFAULT_THEME } from './theme';
import { createSection, normalizeSection } from '../sections/registry';
import { getTemplate } from '../sections/templates';
import { normalizeResume } from './resume';

export const SCHEMA_VERSION = 2;

export const DEFAULT_SETTINGS = {
  siteName: '',
  lang: 'en',
  nav: { show: true, ctaLabel: '', ctaHref: '' },
  footer: { show: true, text: '', credit: true },
  seo: { title: '', description: '', image: '', favicon: '' },
  customHead: '',
};

function mergeSettings(s = {}) {
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    nav: { ...DEFAULT_SETTINGS.nav, ...(s.nav || {}) },
    footer: { ...DEFAULT_SETTINGS.footer, ...(s.footer || {}) },
    seo: { ...DEFAULT_SETTINGS.seo, ...(s.seo || {}) },
  };
}

// A blank résumé still needs the essentials to be useful
const RESUME_STARTER = [
  ['personal_info', { name: 'Your Name', title: 'Your role or headline', bio: 'Two or three sentences on what you do, who for, and the results you’re known for.', availability: '', location: 'City, Country', email: 'you@example.com' }, { variant: 'split' }],
  ['experience', { title: 'Experience', items: [{ role: 'Your current role', company: 'Company', location: 'City', start: '2023', end: 'Present', description: '- Lead with an outcome: what changed because of your work?\n- Use numbers where you can (time saved, revenue, users)\n- Keep each bullet to one line' }] }, { inNav: true }],
  ['education', { title: 'Education', items: [{ degree: 'Degree or course', school: 'School or university', start: '2017', end: '2021', details: '' }] }, {}],
  ['skills', { title: 'Skills', items: [{ name: 'Skill one', group: 'Core' }, { name: 'Skill two', group: 'Core' }, { name: 'Tool one', group: 'Tools' }, { name: 'Tool two', group: 'Tools' }] }, { variant: 'groups' }],
  ['contact', { title: 'Get in touch', subtitle: '', email: 'you@example.com', formEnabled: false }, { variant: 'centered', inNav: true }],
];

export function createProject({ templateId = null, name, resumeTemplate, starter } = {}) {
  const now = Date.now();
  const tpl = templateId ? getTemplate(templateId) : null;
  let sections = tpl ? tpl.sections.map((s) => ({ ...createSection(s.type, clone(s.data), s.style), hidden: !!s.hidden })) : [];
  if (!tpl && starter === 'resume') sections = RESUME_STARTER.map(([type, data, style]) => createSection(type, clone(data), style));
  return {
    id: uid('p_'),
    version: SCHEMA_VERSION,
    name: name || (tpl ? `${tpl.name} portfolio` : 'Untitled portfolio'),
    templateId: tpl?.id || null,
    createdAt: now,
    updatedAt: now,
    theme: { ...DEFAULT_THEME, ...(tpl?.theme || {}) },
    settings: mergeSettings(tpl?.settings),
    resume: normalizeResume({ ...(tpl?.resume || {}), ...(resumeTemplate ? { template: resumeTemplate } : {}) }),
    resumeVersions: [],
    sections,
  };
}

/** Bring any stored/imported project up to the current shape. */
export function normalizeProject(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Not a BuildIt project.');
  const sections = (Array.isArray(raw.sections) ? raw.sections : []).map(normalizeSection).filter(Boolean);
  return {
    id: raw.id || uid('p_'),
    version: SCHEMA_VERSION,
    name: String(raw.name || 'Untitled portfolio').slice(0, 120),
    templateId: raw.templateId || null,
    createdAt: raw.createdAt || Date.now(),
    updatedAt: raw.updatedAt || Date.now(),
    theme: { ...DEFAULT_THEME, ...(raw.theme || {}) },
    settings: mergeSettings(raw.settings),
    resume: normalizeResume(raw.resume),
    resumeVersions: (Array.isArray(raw.resumeVersions) ? raw.resumeVersions : []).map(normalizeResume),
    sections,
  };
}

export function duplicateProject(project) {
  const copy = clone(project);
  copy.id = uid('p_');
  copy.name = `${project.name} (copy)`;
  copy.createdAt = copy.updatedAt = Date.now();
  copy.sections = copy.sections.map((s) => ({ ...s, id: uid('s_') }));
  return copy;
}

/** Parse an exported .json backup (or a v1 BuildIt autosave) into a fresh project. */
export function importProject(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That file isn’t valid JSON.');
  }
  if (data?.format === 'buildit-project' && data.project) data = data.project;
  if (data?.portfolio?.components) data = fromLegacy(data.portfolio);
  if (!Array.isArray(data?.sections)) throw new Error('This doesn’t look like a BuildIt portfolio backup.');
  const project = normalizeProject(data);
  project.id = uid('p_');
  project.updatedAt = Date.now();
  return project;
}

export function exportProjectJSON(project) {
  return JSON.stringify({ format: 'buildit-project', version: SCHEMA_VERSION, exportedAt: new Date().toISOString(), project }, null, 2);
}

// ---------- v1 (legacy) migration ----------
const LEGACY_KEYS = ['portfolio-builder-autosave', 'portfolio-builder-save'];

function fromLegacy(portfolio) {
  const map = {
    personal_info: (d) => ({ name: d.name, title: d.title, email: d.email, phone: d.phone, location: d.location, photo: d.photo || d.image || '', bio: d.bio || '' }),
    about: (d) => ({ content: d.content || d.about || '' }),
    hero_banner: (d) => ({ title: d.title || d.headline, subtitle: d.subtitle, primaryLabel: d.ctaText || d.primaryButtonText, primaryHref: d.ctaLink || '#contact', image: d.backgroundImage || '' }),
    stats: (d) => ({ title: d.title || '', items: (d.stats || []).map((s) => ({ value: s.value || `${s.number ?? ''}${s.suffix ?? ''}`, label: s.label })) }),
    faq: (d) => ({ title: d.title, items: (d.faqs || d.questions || []).map((q) => ({ question: q.question, answer: q.answer })) }),
    skills: (d) => ({ items: (d.skills || []).map((s) => ({ name: s.name, level: s.level, group: '' })) }),
    projects: (d) => ({ items: (d.projects || []).map((p) => ({ title: p.title, description: p.description, image: p.image || '', tags: p.technologies || [], liveUrl: p.liveUrl, repoUrl: p.githubUrl })) }),
    experience: (d) => ({ items: (d.experiences || []).map((x) => ({ role: x.position, company: x.company, start: x.startDate, end: x.endDate, description: x.description })) }),
    education: (d) => ({ items: (d.education || []).map((e) => ({ degree: e.degree, school: e.institution, start: e.startDate, end: e.endDate, details: e.gpa ? `GPA ${e.gpa}` : '' })) }),
    testimonials: (d) => ({ items: (d.testimonials || []).map((t) => ({ quote: t.content, name: t.name, role: [t.position, t.company].filter(Boolean).join(', '), avatar: t.avatar || '' })) }),
    pricing: (d) => ({ title: d.title, items: (d.plans || []).map((p) => ({ name: p.name, price: p.price, period: p.period, features: p.features || [], highlighted: !!(p.highlighted || p.popular) })) }),
    contact: (d) => ({ title: d.title, subtitle: d.subtitle }),
    text_block: (d) => ({ content: d.content }),
  };
  const strip = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ''));
  return {
    name: portfolio.title || 'Imported portfolio',
    sections: (portfolio.components || []).map((c) => ({ type: c.type, data: strip((map[c.type] || (() => ({})))(c.data || {})), touched: true })),
  };
}

/** One-time pickup of work saved by the previous version of the app. */
export function takeLegacyProjects() {
  const found = [];
  for (const key of LEGACY_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed?.portfolio?.components?.length) {
        const p = normalizeProject(fromLegacy(parsed.portfolio));
        p.name = `${p.name} (recovered)`;
        found.push(p);
      }
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }
  ['selectedTemplate', 'template-backup'].forEach((k) => localStorage.removeItem(k));
  return found;
}
