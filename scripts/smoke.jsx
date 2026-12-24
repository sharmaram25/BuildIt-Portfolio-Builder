import { renderToString, renderToStaticMarkup } from 'react-dom/server';
import SiteRenderer from '../src/sections/SiteRenderer';
import ResumeDocument from '../src/resume/ResumeDocument';
import { TEMPLATES } from '../src/sections/templates';
import { SECTIONS, createSection, normalizeSection } from '../src/sections/registry';
import { createProject, normalizeProject, importProject, exportProjectJSON, duplicateProject } from '../src/lib/projects';
import { analyse } from '../src/lib/health';
import { resumeToText, resumeToMarkdown, resumeTips, RESUME_TEMPLATES, draftLetter, letterToText, setBullet, insertBullet, removeBullet, setProse, bulletsOf, buildResume } from '../src/lib/resume';
import { matchKeywords, extractKeywords } from '../src/lib/jobmatch';
import { toJsonResume, fromJsonResume, isJsonResume } from '../src/lib/jsonresume';
import { reviewWriting, fixPatch, composeLine, lineCore } from '../src/lib/writing';
import { buildGuide, resumeSample } from '../src/lib/guide';
import { applyDetails } from '../src/lib/details';
import { ownDetails, leftoverItems, isSampleEmail } from '../src/lib/sample';
import { findMatches, replaceInProject } from '../src/lib/findreplace';
import { parseVideo } from '../src/lib/media';
import { detectPlatform } from '../src/sections/icons';
import { createSaver, describeSaveError } from '../src/lib/saver';
import { mergeNewest, saveProject, getProject, listProjects } from '../src/lib/storage';
import { uniqueAnchor } from '../src/store/editor';

const buildResumeHeader = (p) => buildResume(p).header;
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('FAIL', msg); } };
const tryit = (label, fn) => { try { return fn(); } catch (e) { fails++; console.log('ERROR', label, e.stack.split('\n').slice(0, 4).join('\n')); } };

// every template, every mode, both colour modes
for (const t of TEMPLATES) {
  const p = createProject({ templateId: t.id });
  ok(p.sections.length === t.sections.length, `${t.id} section count`);
  for (const mode of ['preview', 'edit', 'export'])
    for (const m of ['light', 'dark']) {
      const html = tryit(`${t.id}/${mode}/${m}`, () => renderToString(<SiteRenderer project={{ ...p, theme: { ...p.theme, mode: m } }} mode={mode} />));
      if (html) ok(html.length > 2000, `${t.id} ${mode} renders content`);
    }
  for (const tpl of Object.keys(RESUME_TEMPLATES))
    for (const paper of ['a4', 'letter']) {
      const r = { ...p, resume: { ...p.resume, template: tpl, paper, showPhoto: true } };
      tryit(`resume ${t.id}/${tpl}/${paper}`, () => renderToStaticMarkup(<ResumeDocument project={r} onSelect={() => {}} />));
    }
  const txt = tryit(`txt ${t.id}`, () => resumeToText(p));
  ok(txt && txt.length > 50, `${t.id} resume text`);
  tryit(`md ${t.id}`, () => resumeToMarkdown(p));
  tryit(`tips ${t.id}`, () => resumeTips(p, 1));
  const h = tryit(`health ${t.id}`, () => analyse(p));
  ok(h && h.checks.some((c) => c.id.startsWith('sample-')), `${t.id} flags sample content`);
  // JSON round trip
  const back = tryit(`roundtrip ${t.id}`, () => importProject(exportProjectJSON(p)));
  ok(back && back.sections.length === p.sections.length && back.id !== p.id, `${t.id} json roundtrip`);
  tryit(`dup ${t.id}`, () => duplicateProject(p));
}

// every section type alone, blank data, each variant
for (const [type, def] of Object.entries(SECTIONS)) {
  for (const v of def.variants.length ? def.variants : [{ value: 'default' }])
    for (const tone of ['default', 'muted', 'dark', 'accent']) {
      const s = createSection(type, null, { variant: v.value, tone });
      const p = { ...createProject(), sections: [s] };
      tryit(`${type}/${v.value}/${tone}`, () => renderToString(<SiteRenderer project={p} mode="edit" />));
      // emptied lists
      const empty = { ...s, data: Object.fromEntries(Object.entries(s.data).map(([k, val]) => [k, Array.isArray(val) ? [] : ''])) };
      tryit(`${type}/${v.value}/empty`, () => renderToString(<SiteRenderer project={{ ...p, sections: [empty] }} mode="preview" />));
    }
}

// blank project
const blank = createProject();
tryit('blank render', () => renderToString(<SiteRenderer project={blank} mode="edit" />));
tryit('blank resume', () => renderToStaticMarkup(<ResumeDocument project={blank} />));
ok(analyse(blank).checks.some((c) => c.id === 'empty'), 'blank flagged empty');
ok(resumeToText(blank).length > 0, 'blank resume text');

// legacy v1 import
const legacy = JSON.stringify({ portfolio: { title: 'Old', components: [
  { type: 'personal_info', data: { name: 'Jane', title: 'Dev', image: 'x.jpg' } },
  { type: 'stats', data: { stats: [{ number: '50', suffix: '+', label: 'Projects' }] } },
  { type: 'faq', data: { questions: [{ question: 'Q?', answer: 'A' }] } },
  { type: 'bogus', data: {} },
] } });
const imp = tryit('legacy import', () => importProject(legacy));
ok(imp && imp.sections.length === 3, 'legacy sections migrated (unknown dropped)');
ok(imp && imp.sections[0].data.photo === 'x.jpg', 'legacy photo mapped');
ok(imp && imp.sections[1].data.items[0].value === '50+', 'legacy stats mapped');
ok(imp && imp.sections[2].data.items[0].question === 'Q?', 'legacy faq mapped');
tryit('bad json', () => { try { importProject('{nope'); ok(false, 'bad json should throw'); } catch (e) { ok(/JSON/.test(e.message), 'bad json message'); } });
ok(normalizeSection({ type: 'nope' }) === null, 'unknown section null');
ok(normalizeProject({ sections: [{ type: 'projects', data: { items: [{ title: 'a', tags: 'x, y' }] } }] }).sections[0].data.items[0].tags.length === 2, 'tags string -> array');

// helpers
ok(parseVideo('https://youtu.be/dQw4w9WgXcQ')?.src.includes('youtube-nocookie.com/embed/dQw4w9WgXcQ'), 'youtube');
ok(parseVideo('https://vimeo.com/76979871')?.src.includes('player.vimeo.com/video/76979871'), 'vimeo');
ok(parseVideo('https://example.com/x')?.kind === 'unknown', 'unknown video');
ok(detectPlatform('https://www.linkedin.com/in/x') === 'linkedin' && detectPlatform('https://bsky.app/profile/x') === 'bluesky', 'platform detect');

// XSS: markdown links with javascript: must not render as href
const xss = { ...createProject(), sections: [createSection('text_block', { content: '[click](javascript:alert(1)) <script>alert(1)</script>' })] };
const xhtml = renderToStaticMarkup(<SiteRenderer project={xss} mode="export" />);
ok(!/href="javascript:/i.test(xhtml) && !xhtml.includes('<script>alert'), 'no XSS in text block');

// ---- résumé power features
const dev = createProject({ templateId: 'developer' });
for (const t of Object.keys(RESUME_TEMPLATES)) {
  const html = tryit(`letter ${t}`, () => renderToStaticMarkup(<ResumeDocument project={{ ...dev, resume: { ...dev.resume, template: t } }} doc="letter" />));
  ok(html && html.includes('Dear Hiring Manager'), `letter ${t} has greeting`);
}
const draft = draftLetter({ ...dev, resume: { ...dev.resume, letter: { role: 'Staff Engineer', company: 'Acme' } } });
ok(draft.body.includes('Staff Engineer role at Acme') && draft.body.includes('Tailspin'), 'letter draft uses role, company and experience');
ok(letterToText(dev).includes('Maya'), 'letter text');

const jd = `We are hiring a Senior Backend Engineer to join our Platform team. You will design and operate Kafka pipelines and Postgres databases on Kubernetes.
Requirements: 5+ years with Go or Rust, deep experience with Kafka, Postgres and Kubernetes. Experience with Terraform and AWS. Familiarity with GraphQL and Elixir is a plus.
You care about observability (OpenTelemetry), incident response and mentoring. Kafka at scale; Postgres tuning; GraphQL APIs.`;
const m = matchKeywords(jd, resumeToText(dev));
console.log('  job match:', m.score + '%', 'matched:', m.matched.map((k) => k.display).join(', '), '| missing:', m.missing.map((k) => k.display).join(', '));
ok(m.matched.some((k) => /kafka/i.test(k.term)) && m.missing.some((k) => /graphql/i.test(k.term)), 'job match finds covered and missing terms');
ok(extractKeywords('').length === 0, 'empty job description');

const jr = toJsonResume(dev);
ok(jr.basics.name === 'Maya Okafor' || jr.basics.name === 'maya.okafor', 'json resume name: ' + jr.basics.name);
ok(jr.work.length === 3 && jr.work[0].highlights.length >= 2, 'json resume work + highlights');
ok(isJsonResume(jr), 'detects json resume');
const back2 = tryit('from json resume', () => fromJsonResume(jr));
ok(back2 && back2.sections.some((s) => s.type === 'experience' && s.data.items.length === 3), 'json resume round-trips experience');
tryit('json resume project renders', () => renderToString(<SiteRenderer project={back2} mode="preview" />));
tryit('json resume project resume', () => renderToStaticMarkup(<ResumeDocument project={back2} />));

const starter = createProject({ starter: 'resume', resumeTemplate: 'modern' });
ok(starter.sections.length === 5 && starter.resume.template === 'modern', 'résumé starter');
const withVersions = normalizeProject({ ...dev, resumeVersions: [{ name: 'Acme', template: 'compact' }] });
ok(withVersions.resumeVersions[0].template === 'compact' && withVersions.resumeVersions[0].blocks.experience, 'résumé versions normalised');

// ---- writing review
const weak = createProject({ templateId: 'developer' });
weak.sections = weak.sections.map((s) =>
  s.type === 'experience'
    ? { ...s, data: { ...s.data, items: [
        { id: 'a', role: 'Engineer', company: 'Old Co', start: '2018', end: '2020', description: '- Responsible for the billing system\n- Manage a team of engineers\n- I improved our deploys\n- Worked on the API' },
        { id: 'b', role: 'Engineer', company: 'Now Co', start: 'Mar 2021', end: 'Present', description: '- Lead the platform team' },
      ] } }
    : s
);
const rev = reviewWriting(weak);
const titles = rev.issues.map((i) => i.title);
console.log('  writing review:', [...new Set(titles)].join(', '), `| numbers ${rev.withNumbers}/${rev.bullets}`);
ok(titles.includes('Weak opener'), 'flags weak opener');
ok(titles.includes('First person in a bullet'), 'flags first person');
ok(titles.includes('Present tense in a past role') && rev.issues.some((i) => i.detail.includes('“Managed”')), 'flags tense with correct suggestion');
ok(titles.includes('Few measurable results'), 'flags missing numbers');
ok(titles.includes('Mixed date formats'), 'flags mixed dates');
ok(!rev.issues.some((i) => i.quote === '- Lead the platform team' || (i.title.includes('tense') && i.detail.includes('Now Co'))), 'current role present tense is fine');
const strong = reviewWriting(createProject({ templateId: 'developer' }));
ok(!strong.issues.some((i) => i.level === 'warn'), 'strong template has no warnings: ' + strong.issues.filter((i) => i.level === 'warn').map((i) => i.title).join(','));

// ---- find & replace
const fr = createProject({ templateId: 'developer' });
fr.sections[0].data.imagePos = '50% 50%';
const found = findMatches(fr, 'Tailspin');
ok(found.total >= 3, 'find counts matches across sections: ' + found.total);
const replaced = replaceInProject(fr, 'Tailspin', 'Northwind Labs');
ok(findMatches(replaced, 'Tailspin').total === 0 && findMatches(replaced, 'Northwind Labs').total === found.total, 'replace all');
const urlSafe = replaceInProject(fr, 'github', 'XX');
ok(JSON.stringify(urlSafe).includes('https://github.com'), 'urls untouched by replace');
ok(replaceInProject(fr, '50', '99').sections[0].data.imagePos === '50% 50%', 'focal points untouched by replace');
ok(findMatches(fr, 'tailspin', { matchCase: true }).total === 0, 'match case respected');

// ---- QR code renders as an SVG on résumés with a portfolio URL
const q = { ...dev, resume: { ...dev.resume, qr: true, website: 'https://maya.example.dev', template: 'classic' } };
ok(renderToStaticMarkup(<ResumeDocument project={q} />).includes('QR code linking to https://maya.example.dev'), 'QR code on classic résumé');
ok(!renderToStaticMarkup(<ResumeDocument project={{ ...q, resume: { ...q.resume, template: 'compact' } }} />).includes('QR code'), 'no QR on ATS design');

// ---- canvas editing: every template renders with the editing API and a selected section
const noop = () => {};
for (const t of TEMPLATES) {
  const p = createProject({ templateId: t.id });
  for (const s of p.sections) {
    const editor = { selectedId: s.id, data: noop, item: noop, itemOp: noop, select: noop, pickImage: noop };
    const html = tryit(`edit ${t.id}/${s.type}`, () => renderToStaticMarkup(<SiteRenderer project={p} mode="edit" editor={editor} />));
    if (html && (s.data.items || []).length && !['divider', 'spacer'].includes(s.type)) ok(html.includes('data-edit-item'), `${t.id}/${s.type} list items are editable on the canvas`);
  }
}
const editHtml = renderToStaticMarkup(<SiteRenderer project={createProject({ templateId: 'designer' })} mode="edit" editor={{ selectedId: null, data: noop, item: noop, itemOp: noop, select: noop, pickImage: noop }} />);
ok((editHtml.match(/role="textbox"/g) || []).length > 40, 'designer template has inline-editable text everywhere: ' + (editHtml.match(/role="textbox"/g) || []).length);
const pubHtml = renderToStaticMarkup(<SiteRenderer project={createProject({ templateId: 'designer' })} mode="export" />);
ok(!pubHtml.includes('contenteditable') && !pubHtml.includes('data-edit-item') && !pubHtml.includes('data-ph='), 'published HTML carries no editing markup');

// ---- résumé canvas editing & bullet helpers
const rEdit = renderToStaticMarkup(<ResumeDocument project={dev} editor={{ onText: noop, toggleItem: noop }} />);
ok((rEdit.match(/role="textbox"/g) || []).length > 20, 'résumé text is editable on the canvas');
ok(!renderToStaticMarkup(<ResumeDocument project={dev} />).includes('contenteditable'), 'printed résumé has no editing markup');
const desc = 'Intro line\n- First\n- Second';
ok(setBullet(desc, 1, 'Changed') === 'Intro line\n- First\n- Changed', 'setBullet');
ok(insertBullet(desc, 0, 'New') === 'Intro line\n- First\n- New\n- Second', 'insertBullet');
ok(removeBullet(desc, 0) === 'Intro line\n- Second', 'removeBullet');
ok(setProse(desc, 'Other intro') === 'Other intro\n- First\n- Second', 'setProse');
ok(insertBullet('', -1, 'Only') === '- Only', 'insertBullet into empty text');
ok(bulletsOf('- a\n- \n- b').bullets.length === 2 && bulletsOf('- a\n- \n- b', { keepEmpty: true }).bullets.length === 3, 'empty bullets dropped from output, kept while editing');

// ---- one-click review fixes
const fx = createProject({ templateId: 'designer' });
const fxExp = fx.sections.find((s) => s.type === 'experience');
fxExp.data.items = [{ id: 'x1', role: 'Designer', company: 'Old Co', start: '2019', end: '2021', description: '- Design the checkout flow\n- I ran weekly user interviews' }];
const fxIssues = reviewWriting(fx).issues.filter((i) => i.fix);
const tense = fxIssues.find((i) => i.title.includes('tense'));
ok(tense && fixPatch(fx, tense)?.description.includes('- Designed the checkout flow'), 'tense fix rewrites the line');
const fp = fxIssues.find((i) => i.title.includes('First person'));
ok(fp && fixPatch(fx, fp)?.description.includes('- Ran weekly user interviews'), 'first-person fix rewrites the line');

// ---- autosave: only ever reports what storage confirmed
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const saverFor = (save, opts) => {
  const doc = { value: 'v0', rev: 0 };
  const saver = createSaver({ save, getLatest: () => ({ ...doc }), delay: 10, maxWait: 40, retryMs: [15], ...opts });
  return { doc, saver, edit: (v) => { doc.value = v; doc.rev++; saver.touch(); } };
};
{
  const stored = [];
  const { saver, edit } = saverFor(async (v) => { stored.push(v); });
  edit('a'); edit('b');
  ok(saver.getState().status === 'dirty', 'saver: unsaved edits are not shown as saved');
  await wait(40);
  ok(stored.join() === 'b' && saver.getState().status === 'saved', 'saver: rapid edits become one write of the newest version: ' + stored);
  ok((await saver.flush()) && stored.length === 1, 'saver: nothing to write, nothing written');
  ok((await saver.flush({ force: true })) && stored.length === 2, 'saver: force writes even without edits (“Keep this one”)');
}
{
  let writes = 0;
  const { saver, edit } = saverFor(async () => { writes++; }, { delay: 30, maxWait: 60 });
  for (let i = 0; i < 16; i++) { edit('k' + i); await wait(8); }
  ok(writes >= 1, 'saver: non-stop typing is still saved at least every maxWait');
  saver.stop();
}
{
  let broken = true;
  const stored = [];
  const { saver, edit } = saverFor(async (v) => { if (broken) throw Object.assign(new Error('x'), { name: 'QuotaExceededError' }); stored.push(v); });
  edit('a');
  ok((await saver.flush()) === false && saver.getState().status === 'error' && /full/.test(saver.getState().error), 'saver: a failed write is reported as a failure');
  edit('b');
  ok(saver.getState().status === 'error', 'saver: the failure stays visible while editing continues');
  broken = false;
  await wait(80);
  ok(stored.at(-1) === 'b' && saver.getState().status === 'saved' && !saver.getState().error, 'saver: retries by itself and recovers');
}
{
  let active = 0, overlap = false;
  const stored = [];
  const { saver, edit } = saverFor(async (v) => { if (++active > 1) overlap = true; await wait(15); active--; stored.push(v); });
  edit('a');
  const first = saver.flush();
  edit('b');
  const results = await Promise.all([first, saver.flush(), saver.flush()]);
  ok(!overlap && stored.join() === 'a,b' && results.every(Boolean), 'saver: writes never overlap and end on the newest version: ' + stored);
}
{
  const stored = [];
  const { saver, edit } = saverFor(async (v) => { stored.push(v); });
  saver.pause();
  edit('mine');
  await wait(60);
  ok(!stored.length && (await saver.flush()) === false && saver.getState().status === 'paused', 'saver: paused means nothing is written, and flush says so');
  saver.resume();
  ok((await saver.flush()) && stored.join() === 'mine', 'saver: resumes with the pending edit');
}
ok(/full/.test(describeSaveError({ name: 'QuotaExceededError' })) && !/full/.test(describeSaveError(new Error('disk'))), 'storage-full is told apart from other failures');

// ---- storage: localStorage is a stand-in for a missing IndexedDB, never a hiding place for a failed write
const ls = new Map();
const setGlobal = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
setGlobal('localStorage', { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, v), removeItem: (k) => ls.delete(k) });
setGlobal('indexedDB', undefined);
await saveProject({ id: 'p1', name: 'Local', updatedAt: 5 });
ok((await getProject('p1'))?.name === 'Local' && (await listProjects()).length === 1, 'storage: works without IndexedDB');
const failTx = { transaction() { throw Object.assign(new Error('disk'), { name: 'UnknownError' }); }, close() {} };
setGlobal('indexedDB', { open() { const req = {}; queueMicrotask(() => { req.result = failTx; req.onsuccess(); }); return req; } });
const rejected = await saveProject({ id: 'p1', name: 'Newer', updatedAt: 9 }).then(() => false, () => true);
ok(rejected && !ls.get('buildit:projects').includes('Newer'), 'storage: a failed IndexedDB write rejects instead of pretending');
ok(await listProjects().then(() => false, () => true), 'storage: unreadable is an error, not an empty list');
const merged = mergeNewest([{ id: 'a', n: 1, updatedAt: 1 }, { id: 'b', updatedAt: 2 }], [{ id: 'a', n: 2, updatedAt: 3 }, null]);
ok(merged.length === 2 && merged[0].n === 2, 'storage: the newest copy of a project wins');

// ---- published links
const site = (sections, settings) => ({ ...createProject(), sections, ...(settings ? { settings: { ...createProject().settings, ...settings } } : {}) });
const linkIds = (p) => analyse(p).checks.filter((c) => /^(link-|nav-cta|anchor-twin)/.test(c.id));
for (const t of TEMPLATES) {
  const bad = linkIds(createProject({ templateId: t.id }));
  ok(!bad.length, `${t.id} template has no dead links: ${bad.map((b) => b.title).join('; ')}`);
}
const heroLinks = (data) => createSection('hero_banner', { primaryLabel: 'Work', primaryHref: '#work', secondaryLabel: '', secondaryHref: '', ...data });
ok(linkIds(site([heroLinks()])).length === 1, 'links: a button to a section that isn’t there is flagged');
ok(!linkIds(site([heroLinks(), createSection('projects')])).length, 'links: fine once the section exists');
ok(linkIds(site([heroLinks(), { ...createSection('projects'), hidden: true }])).length === 1, 'links: hidden sections can’t be linked to');
ok(linkIds(site([heroLinks({ primaryHref: '' })])).length === 1 && !linkIds(site([heroLinks({ primaryLabel: '' })])).length, 'links: a button needs a link; no label means no button');
const navCta = { nav: { show: true, ctaLabel: 'Hire me', ctaHref: '' } };
ok(linkIds(site([], navCta)).length === 1 && !linkIds(site([createSection('contact')], navCta)).length, 'links: the menu button falls back to #contact');
ok(linkIds(site([createSection('projects'), createSection('projects')])).some((c) => c.id === 'anchor-twin'), 'links: duplicate section links are flagged');
const taken = (...a) => a.map((anchor) => ({ style: { anchor } }));
ok(uniqueAnchor(taken('work'), 'work') === 'work-2' && uniqueAnchor(taken('work', 'work-2'), 'work-2') === 'work-3' && uniqueAnchor(taken('a'), 'b') === 'b', 'new sections get their own link');

// ---- from template to your own: details, leftovers and the guide
ok(isSampleEmail('hello@lenavogt.example') && isSampleEmail('you@example.com') && !isSampleEmail('ada@mensah.dev') && !isSampleEmail('ada@examples.com'), 'sample email addresses');
const ME = { name: 'Ada Mensah', headline: 'Data scientist', email: 'ada@mensah.dev', phone: '', location: 'Accra' };
for (const t of [...TEMPLATES, { id: null }]) {
  const p = createProject({ templateId: t.id });
  for (const mode of ['site', 'resume']) {
    const g = tryit(`guide ${t.id}/${mode}`, () => buildGuide(p, mode));
    const early = g.steps.filter((s) => s.done && ['details', 'summary', 'experience', 'results', 'skills', 'wording', 'intro', 'work'].includes(s.id));
    ok(!early.length && !g.wins.length, `${t.id}/${mode} gives no credit for the template’s content: ${early.map((s) => s.id)} ${g.wins}`);
    ok(g.steps.every((s) => s.done || (s.action?.label && s.why)), `${t.id}/${mode} every open step can be acted on`);
  }
  const before = buildResumeHeader(p);
  const mine = tryit(`details ${t.id}`, () => applyDetails(p, ME));
  const text = resumeToText(mine);
  ok(/ADA MENSAH/.test(text) && text.includes('ada@mensah.dev') && text.includes('Data scientist') && text.includes('Accra'), `${t.id} details reach the résumé`);
  ok(!before.name || !text.includes(before.name.toUpperCase()), `${t.id} the example person’s name is gone from the résumé header`);
  ok(!before.phone || !JSON.stringify(mine.sections).includes(before.phone), `${t.id} the example phone number is gone`);
  ok(!/@[\w.-]*example/.test(renderToStaticMarkup(<SiteRenderer project={mine} mode="export" />)), `${t.id} no example email on the website`);
  ok(Object.keys(ME).every((k) => ownDetails(mine)[k] === ME[k]), `${t.id} details read back`);
  ok(buildGuide(mine, 'resume').steps[0].done && buildGuide(mine, 'site').steps[0].done, `${t.id} details step is done`);
}
const edited = createProject({ templateId: 'designer' });
const job = edited.sections.find((s) => s.type === 'experience');
job.touched = true;
ok(!leftoverItems(edited, job).length, 'leftovers: a section marked as reviewed stays reviewed');
job.data.items[0] = { ...job.data.items[0], role: 'Analyst', company: 'Volta' };
ok(leftoverItems(edited, job).length === job.data.items.length - 1, 'leftovers: jobs left from the template are found');
ok(analyse(edited).checks.some((c) => c.id === `leftover-${job.id}`) === !job.hidden, 'leftovers: listed in the checklist when visible');
ok(!buildGuide(edited, 'resume').steps.find((s) => s.id === 'experience').done && resumeSample(edited) > 0, 'leftovers: keep the experience step open');
ok(reviewWriting(createProject({ templateId: 'designer' })).sample && reviewWriting(edited).partly, 'review knows whose words it is reading');
ok(composeLine({ verb: 'Redesigned', what: 'The booking system. ', result: 'cutting no-shows by 18%.' }) === 'Redesigned the booking system, cutting no-shows by 18%', 'line helper composes');
ok(composeLine({ verb: '', what: 'taught Python' }) === 'Taught Python' && composeLine({}) === '', 'line helper handles gaps');
ok(lineCore('Responsible for the weekly rota') === 'the weekly rota' && lineCore('I ran the shop') === 'ran the shop', 'line helper keeps the substance of a weak line');

console.log(fails ? `\n${fails} problem(s)` : '\nAll smoke checks passed.');
process.exitCode = fails ? 1 : 0;
