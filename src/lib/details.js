// “Your details”: one short form that replaces the template's person everywhere.
import { buildResume } from './resume';
import { baseOf, isSampleEmail } from './sample';
import { createSection } from '../sections/registry';

const CONTACT_KEYS = ['email', 'phone', 'location'];

/**
 * Put a person's name, headline and contact details everywhere the project shows them.
 * Sections keep their “sample content” mark: their other text is still the template's.
 */
export function applyDetails(project, { name = '', headline = '', email = '', phone = '', location = '' }) {
  const d = { name: name.trim(), headline: headline.trim(), email: email.trim(), phone: phone.trim(), location: location.trim() };
  const old = buildResume(project).header;
  const base = baseOf(project);
  const title = d.headline || old.headline;
  const blank = !project.sections.length;

  let sections = project.sections.map((s) => ({ ...s, data: { ...s.data } }));
  let profile = sections.find((s) => s.type === 'personal_info');
  if (!profile) {
    profile = blank
      ? createSection('personal_info', { availability: '', email: '', location: '' })
      : { ...createSection('personal_info', { bio: '', availability: '', email: '', location: '' }, { inNav: false }), hidden: true, touched: true }; // feeds the résumé only
    sections.push(profile);
  }
  if (d.name) profile.data.name = d.name;
  profile.data.title = title;

  const contacts = sections.filter((s) => s.type === 'contact');
  for (const k of CONTACT_KEYS) {
    if (k === 'email' && !d.email) continue;
    const holders = [profile, ...contacts].filter((s) => s.data[k]);
    if (!holders.length) holders.push(profile.hidden || !contacts.length ? profile : contacts[0]);
    holders.forEach((s) => (s.data[k] = d[k]));
  }

  const hero = sections.find((s) => s.type === 'hero_banner');
  const sampleHero = base.sections.find((s) => s.type === 'hero_banner') || createSection('hero_banner');
  if (hero && d.headline && [sampleHero?.data.eyebrow, old.headline].includes(hero.data.eyebrow) && hero.data.eyebrow) hero.data.eyebrow = d.headline;
  if (d.email) {
    sections.filter((s) => s.type === 'newsletter' && (s.data.email === old.email || isSampleEmail(s.data.email))).forEach((s) => (s.data.email = d.email));
    if (old.email) sections = JSON.parse(JSON.stringify(sections).replaceAll(`mailto:${old.email}`, `mailto:${d.email}`));
  }

  const site = project.settings.siteName;
  const resume = d.headline && project.resume.headline === old.headline ? { ...project.resume, headline: '' } : project.resume;
  return {
    ...project,
    name: d.name && project.name === base.name ? `${d.name}, portfolio` : project.name,
    settings: d.name && site && [base.settings.siteName, old.name].includes(site) ? { ...project.settings, siteName: d.name } : project.settings,
    resume,
    sections,
  };
}
