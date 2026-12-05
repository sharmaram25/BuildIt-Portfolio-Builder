import { renderToString, renderToStaticMarkup } from 'react-dom/server';
import SiteRenderer from '../src/sections/SiteRenderer';
import ResumeDocument from '../src/resume/ResumeDocument';
import { TEMPLATES } from '../src/sections/templates';
import { SECTIONS, createSection, normalizeSection } from '../src/sections/registry';
import { createProject, normalizeProject, importProject, exportProjectJSON, duplicateProject } from '../src/lib/projects';
import { analyse } from '../src/lib/health';
import { resumeToText, resumeToMarkdown, resumeTips, RESUME_TEMPLATES, draftLetter, letterToText, setBullet, insertBullet, removeBullet, setProse, bulletsOf } from '../src/lib/resume';
import { matchKeywords, extractKeywords } from '../src/lib/jobmatch';
import { toJsonResume, fromJsonResume, isJsonResume } from '../src/lib/jsonresume';
import { reviewWriting, fixPatch } from '../src/lib/writing';
import { findMatches, replaceInProject } from '../src/lib/findreplace';
import { parseVideo } from '../src/lib/media';
import { detectPlatform } from '../src/sections/icons';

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

console.log(fails ? `\n${fails} problem(s)` : '\nAll smoke checks passed.');
process.exitCode = fails ? 1 : 0;
