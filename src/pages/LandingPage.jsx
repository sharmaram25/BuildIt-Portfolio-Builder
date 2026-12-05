import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuArrowRight, LuArrowUpRight, LuPlus, LuGlobe, LuFileText, LuCheck, LuChevronLeft, LuChevronRight, LuSun, LuMoon, LuCommand, LuWifiOff } from 'react-icons/lu';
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
import { SECTIONS } from '../sections/registry';
import { useProjects } from '../store/projects';
import { useToast } from '../store/toast';
import { relativeTime, cx } from '../lib/utils';

const DEMO_ACCENTS = ['vermilion', 'cobalt', 'forest', 'violet', 'ink', 'saffron'];
const DEMO_FONTS = ['editorial', 'soft', 'contemporary', 'technical'];

const SAMPLE_JD = `Senior Backend Engineer, Platform. You will design and operate Kafka pipelines and Postgres databases on Kubernetes. Requirements: deep experience with Kafka, Postgres and Kubernetes; Go or Rust; Terraform and AWS. GraphQL and Elixir are a plus. Kafka at scale, Postgres tuning, GraphQL APIs, observability with OpenTelemetry.`;

const FAQS = [
  ['Is it really free?', 'Yes. No account, no paywall, no watermark you can’t remove. Host your website wherever you like — most hosts are free for a single page.'],
  ['Will people see my site exactly as I designed it?', 'Yes. Exported sites carry their own fonts, images, styles and motion inside one file, so they look identical on any device and browser — even offline or behind a corporate firewall. The only exceptions are things that must live elsewhere by nature, like YouTube videos and maps.'],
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
    const displayRole = role.trim() || 'Independent product designer — Berlin';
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
      p.name = name.trim() ? `${name.trim()} — portfolio` : fresh.name;
      await save(p);
      navigate(`/editor/${p.id}${view === 'resume' ? '?mode=resume' : ''}`);
    } catch {
      toast.error('Couldn’t start — storage may be disabled in this browser.');
      setBusy(false);
    }
  };

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[400px_1fr] lg:gap-12">
      {DEMO_FONTS.map((id) => <FontLoad key={id} id={id} />)}
      {/* Controls */}
      <div className="rounded-2xl border border-ink/10 bg-white/80 p-5 shadow-panel backdrop-blur">
        <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-600">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-flame/60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-flame" /></span>
          Try it — it updates live
        </p>
        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="try-name" className="field-label">Your name</label>
            <input id="try-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Lena Vogt" maxLength={40} className="input h-10 text-[14px]" />
          </div>
          <div>
            <label htmlFor="try-role" className="field-label">What you do</label>
            <input id="try-role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Product designer — Berlin" maxLength={60} className="input h-10 text-[14px]" />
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
                className={cx('h-8 w-8 rounded-full border border-black/10 transition-transform duration-200 ease-[cubic-bezier(.3,1.5,.5,1)] hover:scale-110 active:scale-90', accent === id && 'ring-2 ring-ink ring-offset-2')}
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
          {busy ? <Spinner /> : null} Start with this <LuArrowRight className="h-4 w-4" />
        </button>
        <p className="mt-2 text-center text-[12px] text-ink-600">Free · no account · you can change everything later</p>
      </div>

      {/* Stage */}
      <div className="relative">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="w-[240px]">
            <Segmented value={view} onChange={setView} label="Preview" options={[{ value: 'site', label: 'Website', icon: LuGlobe }, { value: 'resume', label: 'Résumé', icon: LuFileText }]} />
          </div>
          <p className="hidden text-[12.5px] text-ink-600 md:block">Same content, two outputs — rendered live</p>
        </div>
        <div className="relative" style={{ perspective: '1600px' }}>
          <div className={cx('transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)]', view === 'site' ? 'opacity-100 [transform:none]' : 'pointer-events-none opacity-0 [transform:rotateY(-8deg)_scale(.96)]')}>
            <BrowserFrame url={`${(name.trim() || 'lena vogt').toLowerCase().replace(/[^a-z0-9]+/g, '')}.com`}>
              <SiteThumbnail project={demo} lazy={false} aspect="aspect-[16/10.5]" />
            </BrowserFrame>
          </div>
          <div className={cx('absolute inset-0 flex justify-center transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)]', view === 'resume' ? 'opacity-100 [transform:none]' : 'pointer-events-none opacity-0 [transform:rotateY(8deg)_scale(.96)]')}>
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
      <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-flame">Hero</p>
      <h4
        ref={ref}
        contentEditable="plaintext-only"
        suppressContentEditableWarning
        spellCheck={false}
        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.currentTarget.blur())}
        className="mt-2 cursor-text rounded font-display text-[1.9rem] leading-[1.05] text-ink outline-none ring-flame/60 transition-shadow hover:ring-1 focus:ring-2"
      >
        Click this headline and type.
      </h4>
      <p className="mt-3 text-[13px] text-ink-600">That’s how editing feels on the canvas — no forms in the way.</p>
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
      <p className="mt-3 text-[11.5px] text-ink-600">Real output from the Engineer template against a sample posting.</p>
    </div>
  );
}

function Tile({ eyebrow, title, children, className }) {
  return (
    <div className={cx('group flex flex-col rounded-2xl border border-ink/10 bg-white p-6 shadow-[0_1px_0_rgba(22,20,15,0.03)] transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] hover:-translate-y-0.5 hover:shadow-panel', className)}>
      <p className="eyebrow">{eyebrow}</p>
      <h3 className="mt-2 text-[19px] font-semibold leading-snug tracking-[-0.015em] text-ink">{title}</h3>
      <div className="mt-5 flex-1">{children}</div>
    </div>
  );
}

function TemplateRail() {
  const rail = useRef(null);
  const items = useMemo(() => TEMPLATES.map((t) => ({ tpl: t, project: createProject({ templateId: t.id }) })), []);
  const scroll = (dir) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <div className="relative">
      <div ref={rail} className="thin-scroll -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 md:-mx-8 md:px-8">
        {items.map(({ tpl, project }) => (
          <Link key={tpl.id} to="/templates" className="group w-[300px] shrink-0 snap-start md:w-[340px]">
            <div className="overflow-hidden rounded-xl border border-ink/10 bg-white shadow-panel transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:-translate-y-1">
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
    document.title = 'BuildIt — portfolio & résumé builder';
  }, []);

  const facts = [
    [Object.keys(SECTIONS).length, 'section types'],
    [TEMPLATES.length, 'career templates'],
    [Object.keys(RESUME_TEMPLATES).length, 'résumé designs'],
    ['24k+', 'contrast checks passing'],
    ['0', 'accounts needed'],
  ];

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="grain pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
        <div className="relative mx-auto max-w-[1200px] px-5 pb-20 pt-10 md:px-8 md:pt-16">
          <div className="mx-auto max-w-4xl text-center">
            <Link to="/resumes" className="group inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white/80 py-1 pl-1 pr-3 text-[12.5px] text-ink-700 shadow-sm backdrop-blur transition-transform active:scale-95">
              <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-wider text-paper-50">New</span>
              Tailor your résumé to any job posting
              <LuArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <h1 className="mt-7 font-display text-[3.3rem] leading-[0.97] text-ink md:text-[5.6rem]">
              Your work, told well —<br className="hidden md:block" /> <em className="text-flame">online and on paper.</em>
            </h1>
            <p className="mx-auto mt-7 max-w-2xl text-[17px] leading-relaxed text-ink-700 md:text-lg">
              Write your experience once. BuildIt turns it into a personal website and a recruiter-ready résumé that stay in sync — beautifully designed, readable by everyone, and entirely yours.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/templates" className="btn btn-lg btn-accent"><LuGlobe className="h-4 w-4" /> Build a portfolio</Link>
              <Link to="/resumes" className="btn btn-lg btn-primary"><LuFileText className="h-4 w-4" /> Build a résumé</Link>
            </div>
            {recent && (
              <Link to={`/editor/${recent.id}`} className="mt-5 inline-flex items-center gap-2 text-[13.5px] text-ink-700 hover:text-ink">
                <span className="h-1.5 w-1.5 rounded-full bg-flame" aria-hidden="true" />
                Pick up where you left off: “{recent.name}”, edited {relativeTime(recent.updatedAt)}
                <LuArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
          <div className="mt-16">
            <TryIt />
          </div>
        </div>
      </section>

      {/* Facts */}
      <section className="border-y border-ink/[0.08] bg-white">
        <dl className="mx-auto grid max-w-[1200px] grid-cols-2 divide-ink/[0.08] px-5 md:grid-cols-5 md:divide-x md:px-8">
          {facts.map(([n, l]) => (
            <div key={l} className="flex flex-col-reverse items-center py-8 text-center">
              <dt className="mt-1 text-[13px] text-ink-600">{l}</dt>
              <dd className="font-display text-4xl text-ink">{n}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Bento: real fragments of the product */}
      <section className="bg-paper-50">
        <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8 md:py-28">
          <div className="max-w-2xl">
            <p className="eyebrow">The more you use it</p>
            <h2 className="mt-4 font-display text-5xl leading-[1.02] text-ink md:text-[3.6rem]">Simple on day one. Deep by day ten.</h2>
            <p className="mt-4 text-[16px] leading-relaxed text-ink-700">Everything below is the real thing, running right here — not a picture of it.</p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-6">
            <Tile eyebrow="Editing" title="Click anything. Type." className="md:col-span-3">
              <EditDemo />
            </Tile>
            <Tile eyebrow="Colour" title="Any colour. Always readable." className="md:col-span-3">
              <ContrastDemo />
            </Tile>
            <Tile eyebrow="Résumé" title="See what a job posting wants." className="md:col-span-2">
              <MatchDemo />
            </Tile>
            <Tile eyebrow="Versions" title="One résumé per application." className="md:col-span-2">
              <ul className="space-y-1.5 text-[13px]">
                {[['General', '4 sections · Classic'], ['Acme — Senior Designer', '5 sections · Modern'], ['Globex — Design Lead', '6 sections · Executive']].map(([n, m], i) => (
                  <li key={n} className={cx('flex items-center justify-between rounded-lg px-3 py-2.5', i === 1 ? 'bg-ink text-paper-50' : 'bg-paper-50 text-ink ring-1 ring-ink/10')}>
                    <span className="font-medium">{n}</span>
                    <span className={cx('text-[11.5px]', i === 1 ? 'text-paper-200' : 'text-ink-600')}>{m}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[12px] text-ink-600">Hide an old job from one version without touching the others.</p>
            </Tile>
            <Tile eyebrow="Publishing" title="Looks the same for everyone." className="md:col-span-2">
              <ul className="space-y-2 rounded-lg bg-paper-50 p-3 text-[12.5px] text-ink-700 ring-1 ring-ink/10">
                {['Fonts embedded in the file', 'Images embedded in the file', 'Styles and motion built in', 'Opens offline, on any device'].map((x) => (
                  <li key={x} className="flex gap-2"><LuCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" /> {x}</li>
                ))}
              </ul>
              <p className="mt-3 flex items-center gap-1.5 text-[12px] text-ink-600"><LuWifiOff className="h-3.5 w-3.5" /> Verified with the network switched off.</p>
            </Tile>
            <Tile eyebrow="Speed" title="Every action, one shortcut away." className="md:col-span-3">
              <div className="overflow-hidden rounded-xl bg-white ring-1 ring-ink/10">
                <div className="flex items-center gap-2 border-b border-ink/10 px-3 py-2.5 text-[13px] text-ink-600">
                  <LuCommand className="h-3.5 w-3.5" /> accent fo<span className="animate-pulse">|</span>
                </div>
                <div className="p-1.5 text-[13px]">
                  <p className="rounded-md bg-ink px-2.5 py-2 text-paper-50">Accent colour: Forest</p>
                  <p className="px-2.5 py-2 text-ink-700">Typography: Soft serif</p>
                  <p className="px-2.5 py-2 text-ink-700">Résumé design: Executive</p>
                </div>
              </div>
            </Tile>
            <Tile eyebrow="Safety net" title="Nothing you do is permanent." className="md:col-span-3">
              <ul className="space-y-2 text-[13px] text-ink-700">
                <li className="flex justify-between rounded-lg bg-paper-50 px-3 py-2 ring-1 ring-ink/10"><span className="font-medium text-ink">Before redesign</span><span className="text-ink-600">2 h ago</span></li>
                <li className="flex justify-between rounded-lg px-3 py-2 ring-1 ring-ink/10"><span>Autosaved version</span><span className="text-ink-600">10 min ago</span></li>
                <li className="flex justify-between rounded-lg px-3 py-2 ring-1 ring-ink/10"><span>Opened for editing</span><span className="text-ink-600">just now</span></li>
              </ul>
              <p className="mt-3 text-[12px] text-ink-600">Autosave, 100 steps of undo, and restore points you can name.</p>
            </Tile>
          </div>
        </div>
      </section>

      {/* Templates */}
      <section className="border-t border-ink/[0.08]">
        <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8 md:py-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow">Starting points</p>
              <h2 className="mt-4 max-w-2xl font-display text-5xl leading-[1.02] text-ink md:text-[3.6rem]">Seventeen careers, each with a website and a résumé.</h2>
            </div>
            <Link to="/templates" className="btn btn-md btn-secondary">See every template <LuArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="mt-12">
            <TemplateRail />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-ink/[0.08] bg-ink text-paper-50">
        <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8 md:py-28">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-300">How it works</p>
          <div className="mt-10 grid gap-12 md:grid-cols-3 md:gap-10">
            {[
              ['Start from your field', 'Choose a template written for your kind of work, import a JSON Resume, or begin with the essentials.'],
              ['Tell it once', 'Click any text to edit it. Add roles and projects, drag to reorder, tune colours and type. Both outputs update as you go.'],
              ['Send it out', 'Run the pre-flight check, then publish a self-contained site, download a résumé PDF, or share a private link.'],
            ].map(([t, d], i) => (
              <div key={t} className="border-t border-paper-50/20 pt-6">
                <span className="font-display text-6xl leading-none text-flame-100">{i + 1}</span>
                <h3 className="mt-5 text-xl font-semibold">{t}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-300">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-ink/[0.08]">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-20 md:grid-cols-[0.8fr_1.2fr] md:gap-20 md:px-8 md:py-28">
          <div>
            <p className="eyebrow">Questions</p>
            <h2 className="mt-4 font-display text-5xl leading-[1.02] text-ink">Straight answers.</h2>
          </div>
          <div className="divide-y divide-ink/10 border-y border-ink/10">
            {FAQS.map(([q, a], i) => (
              <details key={q} className="group" open={i === 0}>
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

      {/* CTA */}
      <section className="border-t border-ink/[0.08] bg-paper-50">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start gap-8 px-5 py-20 md:flex-row md:items-end md:justify-between md:px-8 md:py-24">
          <h2 className="max-w-3xl font-display text-5xl leading-[1.02] text-ink md:text-[4.2rem]">The next opportunity won’t wait for you to update your résumé.</h2>
          <div className="flex shrink-0 flex-col gap-2">
            <Link to="/resumes" className="btn btn-lg btn-accent">Get ready now <LuArrowUpRight className="h-4 w-4" /></Link>
            <span className="text-center text-[12.5px] text-ink-600">About 20 minutes, start to finish</span>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
