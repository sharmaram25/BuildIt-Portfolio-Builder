// The “what next” guide: a few steps from template to finished, and what is already good.
// Only the user's own content counts. A template's polished sample never earns a tick.
import { analyse } from './health';
import { buildResume } from './resume';
import { reviewWriting } from './writing';
import { baseOf, isSample, leftoverItems, ownDetails } from './sample';
import { sectionLabel } from '../sections/registry';

const WORK = ['projects', 'gallery', 'experience', 'services', 'blog_posts', 'video_showcase'];
const names = (list) => {
  const n = list.map(sectionLabel);
  return n.length > 3 ? `${n.slice(0, 2).join(', ')} and ${n.length - 2} more` : n.join(', ').replace(/, ([^,]*)$/, ' and $1');
};
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** Open a section, at the first leftover sample entry if it has one. */
const open = (project, section, label) => ({ label, do: 'select', id: section.id, itemId: leftoverItems(project, section)[0]?.id });

function resumeSteps(project, pages) {
  const r = buildResume(project);
  const review = reviewWriting(project);
  const me = ownDetails(project);
  const find = (type) => project.sections.find((s) => s.type === type);
  const own = (type) => project.sections.some((s) => s.type === type && s.data.items?.length) && !project.sections.some((s) => s.type === type && isSample(project, s));
  const included = r.blocks.map((b) => b.key);

  const text = r.blocks.find((b) => b.key === 'summary')?.text || '';
  const sampleText = buildResume(baseOf(project)).blocks.find((b) => b.key === 'summary')?.text;
  const summary = text.length >= 40 && text !== sampleText && !/^Two or three sentences/.test(text);
  const exp = find('experience');
  const hasWork = own('experience') || (!exp && own('projects'));
  const left = exp ? leftoverItems(project, exp) : [];
  const skills = find('skills');
  const rest = project.sections.filter((s) => ['education', 'projects', 'achievements'].includes(s.type) && included.includes(s.type) && isSample(project, s));
  const wording = review.issues.filter((i) => i.level === 'warn' && i.title !== 'Few measurable results');
  const measured = review.bullets > 0 && review.withNumbers / review.bullets >= 0.5;

  const steps = [
    { id: 'details', done: !!(me.name && (me.email || me.phone)), title: 'Add your name and contact details', why: 'Fill them in once. They appear on your résumé and your website.', action: { label: 'Fill in my details', do: 'details' } },
    { id: 'summary', done: summary, title: 'Introduce yourself', why: 'Two or three sentences: what you do, how long you’ve done it, and what you’re good at.', action: { label: 'Write my summary', do: 'summary' } },
    {
      id: 'experience', done: hasWork, title: 'Add your work experience',
      why: left.length ? `“${[left[0].role, left[0].company].filter(Boolean).join(', ')}” is still from the template. Change it or remove it.` : 'Start with your most recent job. Internships, volunteering and freelance work count too.',
      action: exp ? open(project, exp, 'Edit my experience') : { label: 'Add experience', do: 'add', type: 'experience' },
    },
    { id: 'results', done: hasWork && measured, title: 'Show what your work changed', why: hasWork && review.bullets ? `${review.withNumbers} of ${plural(review.bullets, 'line')} include a number. People, time, money or a percentage all work.` : 'One clear result says more than a list of duties. You can build a line step by step.', action: { label: 'Write a strong line', do: 'line' } },
    { id: 'skills', done: own('skills') && (skills?.data.items || []).length >= 3, title: 'List your skills', why: 'Name the tools and methods you’d be happy to be asked about in an interview.', action: skills ? open(project, skills, 'Edit my skills') : { label: 'Add skills', do: 'add', type: 'skills' } },
    { id: 'rest', done: !rest.length, title: rest.length ? 'Replace the remaining examples' : 'No example entries left', why: `${names(rest)} still ${rest.length === 1 ? 'has' : 'have'} text from the template. Edit it, or hide what you don’t need.`, action: rest[0] && open(project, rest[0], `Open ${sectionLabel(rest[0])}`) },
    { id: 'wording', done: hasWork && review.bullets > 0 && !wording.length, title: 'Check the wording', why: wording.length ? `${plural(wording.length, 'line')} could be stronger. Most take one click to fix.` : 'A quick check for weak openings, tense and repetition.', action: { label: 'Review my writing', do: 'tab', tab: 'review' } },
  ];
  if (pages > 2) steps.push({ id: 'length', done: false, title: 'Bring it down to two pages', why: `It’s ${pages} pages now. BuildIt can adjust the spacing and text size for you.`, action: { label: 'Open fit options', do: 'tab', tab: 'design' } });

  const wins = [];
  if (hasWork) {
    if (review.withNumbers) wins.push(`${review.withNumbers} of ${plural(review.bullets, 'line')} ${review.withNumbers === 1 ? 'shows' : 'show'} a measurable result`);
    const jobs = r.blocks.find((b) => b.key === 'experience')?.items || [];
    if (jobs.length && jobs.every((x) => x.start || x.end)) wins.push(jobs.length === 1 ? 'Your job has dates' : 'Every job has dates');
    if (review.bullets && !wording.length) wins.push('No weak openings or first person');
    if (pages <= 2) wins.push(pages === 1 ? 'It fits on one page' : 'It fits on two pages');
  }
  return { steps, wins };
}

function siteSteps(project) {
  const { checks } = analyse(project);
  const me = ownDetails(project);
  const visible = project.sections.filter((s) => !s.hidden);
  const has = (re) => checks.filter((c) => re.test(c.id));
  const intro = visible.find((s) => ['hero_banner', 'personal_info'].includes(s.type));
  const work = visible.filter((s) => WORK.includes(s.type));
  const ownWork = work.some((s) => !isSample(project, s));
  const nextWork = work.find((s) => isSample(project, s));
  const rest = visible.filter((s) => s !== intro && !(s === nextWork && !ownWork) && isSample(project, s));
  const broken = has(/^(link-|nav-cta|anchor-twin|social|video|alt)/);
  const contact = has(/^(contact|email)$/);

  const steps = [
    { id: 'details', done: !!(me.name && me.email), title: 'Put your name on it', why: 'Fill in your details once. They replace the example person on your website and résumé.', action: { label: 'Fill in my details', do: 'details' } },
    { id: 'intro', done: !!intro && !isSample(project, intro), title: 'Say what you do', why: 'This is the first thing visitors read. One plain sentence is enough.', action: intro ? open(project, intro, 'Edit the introduction') : { label: 'Add an introduction', do: 'add', type: 'hero_banner' } },
    { id: 'work', done: ownWork, title: 'Show your work', why: 'Two or three pieces you’re proud of are better than ten. Say what the problem was and what changed.', action: nextWork ? open(project, nextWork, `Edit ${sectionLabel(nextWork)}`) : { label: 'Add projects', do: 'add', type: 'projects' } },
    { id: 'rest', done: visible.length > 0 && !rest.length, title: rest.length || !visible.length ? 'Go through the other sections' : 'No example content left', why: rest.length ? `${names(rest)} still ${rest.length === 1 ? 'has' : 'have'} text from the template. Edit it, or hide what you don’t need.` : 'Add the sections that suit your work. You can hide or remove any of them later.', action: rest[0] ? open(project, rest[0], `Open ${sectionLabel(rest[0])}`) : { label: 'Browse sections', do: 'panel', panel: 'add' } },
    { id: 'contact', done: visible.length > 0 && !contact.length, title: 'Make it easy to reach you', why: contact.some((c) => c.id === 'email') ? 'The email address is still an example, so messages would go nowhere.' : 'Add a contact section so interested people know what to do next.', action: contact.some((c) => c.id === 'email') ? { label: 'Add my email', do: 'details' } : { label: 'Add a contact section', do: 'add', type: 'contact' } },
    { id: 'links', done: ownWork && !broken.length, title: 'Check links and images', why: broken.length ? `${plural(broken.length, 'thing')} to check: ${broken[0].title}${broken.length > 1 ? ', and more' : ''}.` : 'Once your own work is in, make sure every button and picture is right.', action: { label: 'Open the checklist', do: 'panel', panel: 'checklist' } },
    { id: 'search', done: !has(/^seo-desc$/).length, title: 'Describe your site for search', why: 'One or two sentences that appear in Google and when someone shares your link.', action: { label: 'Write a description', do: 'panel', panel: 'settings' } },
  ];
  const wins = [];
  if (me.name && intro && !isSample(project, intro)) wins.push('Your name and what you do are on the first screen');
  if (visible.length && !contact.length && me.email) wins.push('Visitors can contact you');
  if (ownWork && !broken.length) wins.push('Every link goes somewhere');
  return { steps, wins };
}

/** { steps: [{ id, title, why, done, action }], next, done, total, wins } */
export function buildGuide(project, mode, pages = 1) {
  const { steps, wins } = mode === 'resume' ? resumeSteps(project, pages) : siteSteps(project);
  return { steps, wins, next: steps.find((s) => !s.done) || null, done: steps.filter((s) => s.done).length, total: steps.length };
}

/** Sections of the résumé that still show template content, for the warning beside the download button. */
export function resumeSample(project) {
  const keys = buildResume(project).blocks.map((b) => b.key);
  const { steps } = resumeSteps(project, 1);
  const open = new Set(steps.filter((s) => !s.done).map((s) => s.id));
  return project.sections.filter((s) => ['experience', 'education', 'projects', 'skills', 'achievements'].includes(s.type) && keys.includes(s.type) && isSample(project, s)).length + (open.has('details') ? 1 : 0) + (open.has('summary') && keys.includes('summary') ? 1 : 0);
}
