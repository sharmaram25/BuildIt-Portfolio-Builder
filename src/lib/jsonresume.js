// JSON Resume (https://jsonresume.org/schema) interoperability.
import { createProject } from './projects';
import { createSection } from '../sections/registry';
import { detectPlatform } from '../sections/icons';
import { buildResume } from './resume';
import { paragraphs } from './utils';

const year = (d) => (d ? String(d).slice(0, 7).replace(/^(\d{4})-(\d{2})$/, (_, y, m) => `${new Date(`${y}-${m}-01`).toLocaleString('en', { month: 'short' })} ${y}`) : '');
const iso = (s) => {
  if (!s || /present/i.test(s)) return undefined;
  const m = String(s).match(/(\d{4})/);
  return m ? m[1] : undefined;
};

export const isJsonResume = (data) => !!data && typeof data === 'object' && !!data.basics && !data.sections;

/** JSON Resume → BuildIt project (a site + matching résumé). */
export function fromJsonResume(data) {
  const b = data.basics || {};
  const p = createProject({ name: b.name ? `${b.name} — portfolio` : 'Imported résumé' });
  const loc = b.location ? [b.location.city, b.location.region, b.location.countryCode].filter(Boolean).join(', ') : '';
  const sections = [];
  const S = (type, d, style) => sections.push({ ...createSection(type, d, style), touched: true });

  S('personal_info', { name: b.name || '', title: b.label || '', bio: b.summary ? paragraphs(b.summary)[0] : '', email: b.email || '', phone: b.phone || '', location: loc, photo: b.image || '', availability: '' }, { variant: 'split' });
  if (b.summary && paragraphs(b.summary).length > 1) S('about', { title: 'About', content: b.summary, facts: [] }, { inNav: true });

  const work = [...(data.work || []), ...(data.volunteer || []).map((v) => ({ ...v, name: v.organization, position: v.position }))];
  if (work.length)
    S('experience', {
      title: 'Experience',
      items: work.map((w) => ({
        role: w.position || '',
        company: w.name || w.company || '',
        location: w.location || '',
        start: year(w.startDate),
        end: w.endDate ? year(w.endDate) : 'Present',
        description: [w.summary, ...(w.highlights || []).map((h) => `- ${h}`)].filter(Boolean).join('\n'),
      })),
    }, { inNav: true });

  if (data.projects?.length)
    S('projects', {
      title: 'Projects',
      items: data.projects.map((x) => ({ title: x.name || '', description: [x.description, ...(x.highlights || [])].filter(Boolean).join(' '), year: iso(x.startDate) || '', role: (x.roles || []).join(', '), tags: x.keywords || [], liveUrl: x.url || '', repoUrl: '', image: '', imageAlt: '' })),
    }, { variant: 'grid', inNav: true });

  if (data.education?.length)
    S('education', { title: 'Education', items: data.education.map((e) => ({ degree: [e.studyType, e.area].filter(Boolean).join(', '), school: e.institution || '', start: iso(e.startDate) || '', end: iso(e.endDate) || '', details: [e.score && `Score: ${e.score}`, ...(e.courses || []).slice(0, 4)].filter(Boolean).join(' · ') })) });

  const skills = (data.skills || []).flatMap((s) => (s.keywords?.length ? s.keywords.map((k) => ({ name: k, group: s.name || '', level: 75 })) : [{ name: s.name, group: '', level: 75 }]));
  const langs = (data.languages || []).map((l) => ({ name: [l.language, l.fluency && `(${l.fluency})`].filter(Boolean).join(' '), group: 'Languages', level: 75 }));
  if (skills.length || langs.length) S('skills', { title: 'Skills', items: [...skills, ...langs] }, { variant: 'groups' });

  const awards = [...(data.awards || []).map((a) => ({ title: a.title, issuer: a.awarder, date: iso(a.date) || '', description: a.summary || '', url: '' })), ...(data.certificates || []).map((c) => ({ title: c.name, issuer: c.issuer, date: iso(c.date) || '', description: '', url: c.url || '' }))];
  if (awards.length) S('achievements', { title: 'Awards & certifications', items: awards });

  if (data.publications?.length) S('blog_posts', { title: 'Publications', items: data.publications.map((x) => ({ title: x.name, excerpt: x.summary || '', date: iso(x.releaseDate) || '', tag: x.publisher || '', url: x.url || '', image: '' })) });

  if (data.references?.length) S('testimonials', { title: 'References', items: data.references.map((r) => ({ quote: r.reference || '', name: r.name || '', role: '', avatar: '' })) });

  const links = (b.profiles || []).map((pr) => ({ platform: detectPlatform(pr.url || '') || (pr.network || '').toLowerCase().replace(/\W/g, '') || 'other', url: pr.url || '', label: pr.username ? `@${pr.username.replace(/^@/, '')}` : '' }));
  if (b.url) links.unshift({ platform: 'website', url: b.url, label: '' });
  S('contact', { title: 'Get in touch', subtitle: '', email: b.email || '', phone: b.phone || '', location: loc, formEnabled: false }, { variant: 'split', inNav: true });
  if (links.length) S('social_links', { title: 'Elsewhere', items: links }, { variant: 'list' });

  p.sections = sections;
  p.settings.siteName = b.name || '';
  p.resume = { ...p.resume, website: b.url || '' };
  return p;
}

/** BuildIt project → JSON Resume. */
export function toJsonResume(project) {
  const { header: h, cfg } = buildResume(project);
  const find = (t) => project.sections.filter((s) => s.type === t).flatMap((s) => s.data.items || []);
  const profile = project.sections.find((s) => s.type === 'personal_info')?.data || {};
  const lines = (txt = '') => txt.split('\n').map((l) => l.trim()).filter(Boolean);
  const groups = {};
  for (const s of find('skills')) if (s.name) (groups[s.group || 'Skills'] = groups[s.group || 'Skills'] || []).push(s.name);
  return {
    $schema: 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json',
    basics: {
      name: h.name,
      label: h.headline,
      image: profile.photo && /^https?:/.test(profile.photo) ? profile.photo : undefined,
      email: h.email || undefined,
      phone: h.phone || undefined,
      url: cfg.website || undefined,
      summary: cfg.summary || profile.bio || undefined,
      location: h.location ? { city: h.location } : undefined,
      profiles: find('social_links').filter((l) => l.url).map((l) => ({ network: l.platform, url: l.url, username: l.label?.replace(/^@/, '') || undefined })),
    },
    work: find('experience').map((x) => ({
      name: x.company,
      position: x.role,
      location: x.location || undefined,
      startDate: iso(x.start),
      endDate: iso(x.end),
      summary: lines(x.description).filter((l) => !/^[-•*]\s/.test(l)).join(' ') || undefined,
      highlights: lines(x.description).filter((l) => /^[-•*]\s/.test(l)).map((l) => l.replace(/^[-•*]\s+/, '')),
    })),
    education: find('education').map((e) => ({ institution: e.school, studyType: e.degree, startDate: iso(e.start), endDate: iso(e.end), courses: e.details ? [e.details] : [] })),
    projects: find('projects').map((x) => ({ name: x.title, description: x.description, url: x.liveUrl || x.repoUrl || undefined, keywords: x.tags || [], roles: x.role ? [x.role] : [], startDate: iso(x.year) })),
    skills: Object.entries(groups).map(([name, keywords]) => ({ name, keywords })),
    awards: find('achievements').map((a) => ({ title: a.title, awarder: a.issuer, date: iso(a.date), summary: a.description || undefined })),
    publications: find('blog_posts').map((x) => ({ name: x.title, publisher: x.tag, releaseDate: iso(x.date), url: x.url || undefined, summary: x.excerpt || undefined })),
    meta: { generator: 'BuildIt', lastModified: new Date(project.updatedAt || Date.now()).toISOString() },
  };
}
