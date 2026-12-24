import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuPlus, LuGlobe, LuFileText, LuCheck, LuChevronLeft, LuChevronRight, LuSun, LuMoon } from 'react-icons/lu';
import { SiteHeader, SiteFooter, BrowserFrame } from '../ui/Chrome';
import SiteThumbnail from '../ui/SiteThumbnail';
import ResumeThumbnail from '../resume/ResumeThumbnail';
import { Segmented, Spinner, useThemeFonts } from '../ui';

function FontLoad({ id }) {
  useThemeFonts(id);
  return null;
}
import { createProject } from '../lib/projects';
import { resumeToText, RESUME_TEMPLATES } from '../lib/resume';
import { matchKeywords } from '../lib/jobmatch';
import { ACCENTS, FONT_PAIRS, accentSwatch, contrast, deriveAccent, normalizeHex } from '../lib/theme';
import { TEMPLATES } from '../sections/templates';
import { useProjects } from '../store/projects';
import { useToast } from '../store/toast';
import { relativeTime, cx, scrollBehavior } from '../lib/utils';

const DEMO_ACCENTS = ['vermilion', 'cobalt', 'forest', 'violet', 'ink', 'saffron'];
const DEMO_FONTS = ['editorial', 'soft', 'contemporary', 'technical'];

const SAMPLE_JD = `Senior Backend Engineer, Platform. You will design and operate Kafka pipelines and Postgres databases on Kubernetes. Requirements: deep experience with Kafka, Postgres and Kubernetes; Go or Rust; Terraform and AWS. GraphQL and Elixir are a plus. Kafka at scale, Postgres tuning, GraphQL APIs, observability with OpenTelemetry.`;

const FAQS = [
  ['Is it really free?', 'Yes. No account, no paywall, and the “Made with BuildIt” line can be switched off. You host the website yourself, and most hosts are free for a single page.'],
  ['Will people see my site exactly as I designed it?', 'Yes. Exported sites carry their own fonts, images, styles and motion inside one file, so they look the same in any browser, including offline. The exceptions are YouTube videos and maps, which load from their own sites.'],
  ['Will my résumé get through applicant tracking systems?', 'The Compact design avoids columns and graphics, and PDFs keep real, selectable text. For “paste your résumé” boxes, use the plain-text export. No tool can promise a particular result, but these are the formats ATS parsers handle best.'],
  ['Can I keep different résumés for different jobs?', 'Yes. Make a version per application with its own headline, summary, design and choice of entries. They all draw from the same experience, so a fix in one place reaches every version.'],
  ['Where is my work stored?', 'In your browser on this device. Nothing is uploaded. Download a backup from the Export menu to move it to another computer or keep it safe.'],
  ['Can I bring my existing résumé?', 'If you have it as JSON Resume (an open format many tools export), import it and BuildIt builds both your résumé and a website from it.'],
];

/** The interactive hero: your name, your colours, both outputs, live. */
function TryIt() {
  const navigate = useNavigate();
  const toast = useToast();
  const { create, save } = useProjects();
  const base = useMemo(() => createProject({ templateId: 'designer' }), []);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [accent, setAccent] = useState('vermilion');
  const [fonts, setFonts] = useState('editorial');
  const [mode, setMode] = useState('light');
  const [view, setView] = useState('site');
  const [busy, setBusy] = useState(false);

  const apply = (p) => {
    const displayName = name.trim() || 'Lena Vogt';
    const displayRole = role.trim() || 'Independent product designer in Berlin';
    return {
      ...p,
      theme: { ...p.theme, accent, fonts, mode },
      settings: { ...p.settings, siteName: displayName },
      resume: { ...p.resume, headline: displayRole, template: 'modern' },
      sections: p.sections.map((s) => (s.type === 'hero_banner' ? { ...s, data: { ...s.data, eyebrow: displayRole } } : s)),
    };
  };
  const demo = useMemo(() => apply(base), [base, name, role, accent, fonts, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => {
    setBusy(true);
    try {
      const fresh = await create({ templateId: 'designer' });
      const p = apply(fresh);
      p.name = name.trim() ? `${name.trim()}, portfolio` : fresh.name;
      await save(p);
      navigate(`/editor/${p.id}${view === 'resume' ? '?mode=resume' : ''}`);
    } catch {
      toast.error('Couldn’t start. Storage may be disabled in this browser.');
      setBusy(false);
    }
  };

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[400px_1fr] lg:gap-12">
      {DEMO_FONTS.map((id) => <FontLoad key={id} id={id} />)}
      {/* Controls */}
      <div className="rounded-xl border border-ink/10 bg-white p-5">
        <h2 className="text-[15px] font-semibold text-ink">Try it with your name</h2>
        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="try-name" className="field-label">Your name</label>
            <input id="try-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Lena Vogt" maxLength={40} className="input h-10 text-[14px]" />
          </div>
          <div>
            <label htmlFor="try-role" className="field-label">What you do</label>
            <input id="try-role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Product designer in Berlin" maxLength={60} className="input h-10 text-[14px]" />
          </div>
        </div>
        <div className="mt-5">
          <p className="field-label">Accent</p>
          <div className="flex gap-2">
            {DEMO_ACCENTS.map((id) => (
              <button
                key={id}
                onClick={() => setAccent(id)}
                aria-pressed={accent === id}
                aria-label={ACCENTS[id].label}
                title={ACCENTS[id].label}
                className={cx('h-8 w-8 rounded-full border border-black/10 transition-transform duration-200', accent === id && 'ring-2 ring-ink ring-offset-2')}
                style={{ background: accentSwatch(id, mode) }}
              />
            ))}
          </div>
        </div>
        <div className="mt-5">
          <p className="field-label">Type</p>
          <div className="grid grid-cols-4 gap-1.5">
            {DEMO_FONTS.map((id) => (
              <button
                key={id}
                onClick={() => setFonts(id)}
                aria-pressed={fonts === id}
                className={cx('flex h-14 flex-col items-center justify-center rounded-lg border transition-all active:scale-95', fonts === id ? 'border-ink bg-ink text-paper-50' : 'border-ink/15 text-ink hover:border-ink/40')}
              >
                <span className="text-[20px] leading-none" style={{ fontFamily: FONT_PAIRS[id].heading, fontWeight: FONT_PAIRS[id].weight }}>Aa</span>
                <span className={cx('mt-1 text-[10px]', fonts === id ? 'text-paper-200' : 'text-ink-600')}>{FONT_PAIRS[id].label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between gap-3">
          <p className="field-label !mb-0">Mode</p>
          <div className="w-[150px]">
            <Segmented value={mode} onChange={setMode} size="sm" label="Colour mode" options={[{ value: 'light', label: 'Light', icon: LuSun }, { value: 'dark', label: 'Dark', icon: LuMoon }]} />
          </div>
        </div>
        <button onClick={start} disabled={busy} className="btn btn-lg btn-accent mt-6 w-full">
          {busy ? <Spinner /> : null} Start with this
        </button>
        <p className="mt-2 text-center text-[12px] text-ink-600">This opens the editor. You can change everything later.</p>
      </div>

      {/* Stage */}
      <div className="relative">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="w-[240px]">
            <Segmented value={view} onChange={setView} label="Preview" options={[{ value: 'site', label: 'Website', icon: LuGlobe }, { value: 'resume', label: 'Résumé', icon: LuFileText }]} />
          </div>
        </div>
        <div className="relative">
          <div className={cx('transition-opacity duration-200', view === 'site' ? 'opacity-100' : 'pointer-events-none opacity-0')}>
            <BrowserFrame url={`${(name.trim() || 'lena vogt').toLowerCase().replace(/[^a-z0-9]+/g, '')}.com`}>
              <SiteThumbnail project={demo} lazy={false} aspect="aspect-[16/10.5]" />
            </BrowserFrame>
          </div>
          <div className={cx('absolute inset-0 flex justify-center transition-opacity duration-200', view === 'resume' ? 'opacity-100' : 'pointer-events-none opacity-0')}>
            <div className="h-full overflow-hidden rounded-[3px] shadow-pop ring-1 ring-ink/10" style={{ aspectRatio: '210 / 297' }}>
              <ResumeThumbnail project={demo} className="h-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EditDemo() {
  const ref = useRef(null);
  return (
    <div className="rounded-xl border border-ink/10 bg-paper-50 p-5">
      <p
        ref={ref}
        contentEditable="plaintext-only"
        suppressContentEditableWarning
        spellCheck={false}
        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.currentTarget.blur())}
        role="textbox"
        aria-label="Example headline"
        className="cursor-text rounded font-display text-[1.9rem] leading-[1.05] text-ink outline-none ring-flame/60 transition-shadow hover:ring-1 focus:ring-2"
      >
        Click this headline and type.
      </p>
      <p className="mt-3 text-[13px] text-ink-600">Text on your page works the same way in the editor.</p>
    </div>
  );
}

function ContrastDemo() {
  const [hex, setHex] = useState('#e85d75');
  const d = deriveAccent(hex);
  const ratio = contrast(d.onLight, '#ffffff');
  return (
    <div>
      <div className="grid grid-cols-5 gap-1.5">
        {Object.entries(ACCENTS).map(([id, a]) => (
          <div key={id} className="overflow-hidden rounded-md ring-1 ring-black/5">
            <div className="h-8" style={{ background: a.solid }} />
            <p className="bg-white px-1 py-0.5 text-center font-mono text-[9.5px] text-ink-700">{contrast(a.onLight, '#ffffff').toFixed(1)}:1</p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3 rounded-lg border border-ink/10 bg-white p-2.5">
        <label className="relative h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-black/10" style={{ background: normalizeHex(hex) || '#e85d75' }}>
          <input type="color" value={normalizeHex(hex) || '#e85d75'} onChange={(e) => setHex(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Try any colour" />
        </label>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-medium text-ink">Try any colour</p>
          <p className="text-[11.5px] text-ink-600">Text shade tuned to <span className="font-mono">{d.onLight}</span></p>
        </div>
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[11px] text-emerald-900 ring-1 ring-emerald-200">{ratio.toFixed(1)}:1 AA</span>
      </div>
    </div>
  );
}

function MatchDemo() {
  const project = useMemo(() => createProject({ templateId: 'developer' }), []);
  const m = useMemo(() => matchKeywords(SAMPLE_JD, resumeToText(project)), [project]);
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="text-[12.5px] font-medium text-ink">Keyword coverage</p>
        <p className="font-mono text-[22px] text-emerald-800">{m.score}%</p>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-ink" style={{ width: `${m.score}%` }} /></div>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {m.matched.slice(0, 7).map((k) => (
          <li key={k.term} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11.5px] text-emerald-900 ring-1 ring-emerald-200"><LuCheck className="h-3 w-3" />{k.display}</li>
        ))}
        {m.missing.map((k) => (
          <li key={k.term} className="inline-flex items-center gap-1 rounded-full border border-dashed border-ink/30 px-2 py-0.5 text-[11.5px] text-ink-800"><LuPlus className="h-3 w-3" />{k.display}</li>
        ))}
      </ul>
      <p className="mt-3 text-[11.5px] text-ink-600">The Engineer template’s résumé, checked against a sample job posting.</p>
    </div>
  );
}

function Feature({ title, body, children }) {
  return (
    <div className="grid gap-8 border-t border-ink/10 py-12 md:grid-cols-[1fr_1.15fr] md:gap-16">
      <div>
        <h3 className="font-display text-2xl leading-snug text-ink">{title}</h3>
        <p className="mt-3 max-w-md text-[16px] leading-relaxed text-ink-700">{body}</p>
      </div>
      <div>{children}</div>
    </div>
  );
}

const ALSO = [
  ['A version for each application', 'Give each résumé its own headline, summary, design and choice of entries. Your main one doesn’t change.'],
  ['Works offline', 'After your first visit BuildIt opens without a connection.'],
  ['Undo and version history', 'Changes save as you type. You can undo 100 steps, or go back to an earlier version.'],
  ['One-file websites', 'The exported page contains its own fonts and images, so you can put it on any host or email it.'],
  ['Pre-publish checks', 'BuildIt lists leftover sample text, missing image descriptions and links that go nowhere.'],
  ['Import and export', 'Bring in a JSON Resume file, and export to PDF, plain text, Markdown or JSON.'],
];

function TemplateRail() {
  const rail = useRef(null);
  const items = useMemo(() => TEMPLATES.map((t) => ({ tpl: t, project: createProject({ templateId: t.id }) })), []);
  const scroll = (dir) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: scrollBehavior() });
  return (
    <div className="relative">
      <div ref={rail} className="thin-scroll -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-4 md:-mx-8 md:scroll-px-8 md:px-8">
        {items.map(({ tpl, project }) => (
          <Link key={tpl.id} to="/templates" className="group w-[300px] shrink-0 snap-start md:w-[340px]">
            <div className="overflow-hidden rounded-xl border border-ink/10 bg-white shadow-panel transition-colors group-hover:border-ink/40">
              <SiteThumbnail project={project} aspect="aspect-[4/5]" width={1200} />
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-3">
              <h3 className="text-[15px] font-semibold text-ink">{tpl.name}</h3>
              <span className="text-[12px] text-ink-600">{RESUME_TEMPLATES[tpl.resume?.template || 'classic'].label} résumé</span>
            </div>
            <p className="mt-0.5 text-[13.5px] text-ink-700">{tpl.bestFor}</p>
          </Link>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        <button onClick={() => scroll(-1)} className="icon-btn h-10 w-10 border border-ink/15 bg-white" aria-label="Scroll templates left"><LuChevronLeft className="h-4 w-4" /></button>
        <button onClick={() => scroll(1)} className="icon-btn h-10 w-10 border border-ink/15 bg-white" aria-label="Scroll templates right"><LuChevronRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { projects } = useProjects();
  const recent = projects[0];

  useEffect(() => {
    document.title = 'BuildIt: portfolio and résumé builder';
  }, []);

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />

      <section className="mx-auto max-w-[1200px] px-5 pb-20 pt-14 md:px-8 md:pt-20">
        <h1 className="font-display text-[2.8rem] leading-[1.04] text-ink md:text-[4.4rem]">
          Write your experience once. <br />
          Get a website and a résumé.
        </h1>
        <div className="mt-8 flex items-start justify-between gap-16">
          <p className="max-w-xl text-[17px] leading-relaxed text-ink-700">BuildIt is a free editor that runs in your browser. When you change a job or a project, both update. There’s no account, and your work stays on this computer.</p>
          <div className="shrink-0">
            <div className="flex items-center gap-3">
              <Link to="/templates" className="btn btn-lg btn-accent">Make a website</Link>
              <Link to="/resumes" className="btn btn-lg btn-secondary">Make a résumé</Link>
            </div>
            {recent && (
              <Link to={`/editor/${recent.id}`} className="mt-5 block text-[14px] text-ink-700 underline underline-offset-4 hover:text-ink">
                Continue “{recent.name}”, edited {relativeTime(recent.updatedAt)}
              </Link>
            )}
          </div>
        </div>
        <div className="mt-14">
          <TryIt />
        </div>
      </section>

      <section className="border-t border-ink/10 bg-white">
        <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8">
          <h2 className="mb-10 font-display text-3xl text-ink md:text-4xl">What you can do with it</h2>
          <Feature title="Edit the page itself" body="Click any text on your website or résumé and type. Projects, jobs and quotes can be reordered, copied or removed where they are.">
            <EditDemo />
          </Feature>
          <Feature title="Use any colour" body="BuildIt adjusts text shades so they stay readable against whatever you pick, to the WCAG AA standard. Try one here.">
            <ContrastDemo />
          </Feature>
          <Feature title="Compare your résumé with a job posting" body="Paste the posting and see which of its terms your résumé already mentions and which it doesn’t. The comparison runs on your computer.">
            <MatchDemo />
          </Feature>
          <dl className="grid gap-x-16 gap-y-8 border-t border-ink/10 pt-12 sm:grid-cols-2">
            {ALSO.map(([t, d]) => (
              <div key={t}>
                <dt className="text-[16px] font-semibold text-ink">{t}</dt>
                <dd className="mt-1.5 max-w-md text-[15px] leading-relaxed text-ink-700">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="border-t border-ink/10">
        <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="font-display text-3xl text-ink md:text-4xl">{TEMPLATES.length} templates, by profession</h2>
            <Link to="/templates" className="btn btn-md btn-secondary">See all templates</Link>
          </div>
          <div className="mt-10">
            <TemplateRail />
          </div>
        </div>
      </section>

      <section className="border-t border-ink/[0.08]">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-20 md:grid-cols-[0.8fr_1.2fr] md:gap-20 md:px-8">
          <div>
            <h2 className="font-display text-3xl text-ink md:text-4xl">Questions</h2>
          </div>
          <div className="divide-y divide-ink/10 border-y border-ink/10">
            {FAQS.map(([q, a], i) => (
              <details key={q} className="smooth group" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {q}
                  <LuPlus aria-hidden="true" className="h-5 w-5 shrink-0 text-ink-500 transition-transform duration-300 group-open:rotate-45" />
                </summary>
                <p className="-mt-1 pb-6 pr-10 text-[15px] leading-relaxed text-ink-700">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
