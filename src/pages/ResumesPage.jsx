import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LuArrowRight, LuUpload, LuPlus, LuCheck } from 'react-icons/lu';
import { SiteHeader, SiteFooter } from '../ui/Chrome';
import ResumeThumbnail from '../resume/ResumeThumbnail';
import { Spinner } from '../ui';
import { createProject } from '../lib/projects';
import { RESUME_TEMPLATES } from '../lib/resume';
import { TEMPLATES } from '../sections/templates';
import { useProjects } from '../store/projects';
import { useToast } from '../store/toast';
import { cx } from '../lib/utils';

const DESIGN_SOURCE = { classic: 'designer', modern: 'developer', compact: 'student', executive: 'consultant' };

const POINTS = [
  'Eight designs, from ATS-safe Compact to Timeline, Sidebar and Elegant',
  'A4 or US Letter, with live page breaks and one-click fit-to-page',
  'Separate versions for each application: own headline, summary and sections',
  'Paste a job posting to see which of its keywords you’re missing',
  'A matching cover letter in the same design',
  'Export to PDF, plain text, Markdown or JSON Resume',
];

export default function ResumesPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { create, importText } = useProjects();
  const fileInput = useRef(null);
  const [busy, setBusy] = useState(null);
  const samples = useMemo(
    () =>
      Object.keys(RESUME_TEMPLATES).map((design) => {
        const p = createProject({ templateId: DESIGN_SOURCE[design] });
        p.resume = { ...p.resume, template: design };
        return { design, project: p };
      }),
    []
  );

  useEffect(() => {
    document.title = 'Résumé builder — BuildIt';
  }, []);

  const start = async (key, opts) => {
    setBusy(key);
    try {
      const p = await create(opts);
      navigate(`/editor/${p.id}?mode=resume`);
    } catch {
      toast.error('Couldn’t create a résumé. Storage may be disabled in this browser.');
      setBusy(null);
    }
  };

  const onImport = async (file) => {
    if (!file) return;
    setBusy('import');
    try {
      const p = await importText(await file.text());
      toast.success(`Imported “${p.name}”`);
      navigate(`/editor/${p.id}?mode=resume`);
    } catch (e) {
      toast.error(e.message || 'Import failed.');
      setBusy(null);
    }
  };

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        <section className="mx-auto grid max-w-[1200px] gap-14 px-5 pb-16 pt-14 md:grid-cols-[1.05fr_0.95fr] md:px-8 md:pt-20">
          <div>
            <p className="eyebrow">Résumé builder</p>
            <h1 className="mt-4 font-display text-5xl leading-[1.02] text-ink md:text-[4.4rem]">
              A résumé you can <em>tailor in minutes</em>, not hours.
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink-700">
              Write your experience once. BuildIt lays it out as a clean, recruiter-friendly résumé and keeps it in step with your portfolio website, so updating one updates both.
            </p>
            <ul className="mt-8 space-y-2.5">
              {POINTS.map((p) => (
                <li key={p} className="flex gap-3 text-[15px] text-ink-800">
                  <LuCheck aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-flame" />
                  {p}
                </li>
              ))}
            </ul>
            <div className="mt-9 flex flex-wrap gap-3">
              <button onClick={() => start('blank', { name: 'My résumé', starter: 'resume', resumeTemplate: 'classic' })} disabled={!!busy} className="btn btn-lg btn-accent">
                {busy === 'blank' ? <Spinner /> : null} Start a résumé <LuArrowRight className="h-4 w-4" />
              </button>
              <button onClick={() => fileInput.current?.click()} disabled={!!busy} className="btn btn-lg btn-secondary">
                {busy === 'import' ? <Spinner /> : <LuUpload className="h-4 w-4" />} Import resume.json
              </button>
              <input ref={fileInput} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { onImport(e.target.files?.[0]); e.target.value = ''; }} />
            </div>
            <p className="mt-3 text-[13px] text-ink-600">Accepts <a className="underline underline-offset-2 hover:text-ink" href="https://jsonresume.org" target="_blank" rel="noopener noreferrer">JSON Resume</a> files and BuildIt backups.</p>
          </div>

          <div className="relative hidden md:block">
            <div className="absolute right-0 top-10 w-[62%] rotate-[3deg] overflow-hidden rounded-[4px] shadow-pop ring-1 ring-ink/10">
              <ResumeThumbnail project={samples[1].project} />
            </div>
            <div className="relative w-[70%] -rotate-[2deg] overflow-hidden rounded-[4px] shadow-pop ring-1 ring-ink/10">
              <ResumeThumbnail project={samples[3].project} />
            </div>
          </div>
        </section>

        <section className="border-t border-ink/[0.08] bg-paper-50">
          <div className="mx-auto max-w-[1200px] px-5 py-16 md:px-8 md:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Designs</p>
                <h2 className="mt-3 font-display text-4xl text-ink md:text-5xl">Pick a look. Switch any time.</h2>
              </div>
              <p className="max-w-sm text-[15px] text-ink-700">Every design uses the same content, so changing your mind costs nothing.</p>
            </div>
            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {samples.map(({ design, project }) => (
                <button key={design} onClick={() => start(design, { templateId: DESIGN_SOURCE[design], resumeTemplate: design })} disabled={!!busy} className="group text-left">
                  <div className="overflow-hidden rounded-[4px] shadow-panel ring-1 ring-ink/10 transition-transform duration-300 group-hover:-translate-y-1">
                    <ResumeThumbnail project={project} />
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <h3 className="text-[15px] font-semibold text-ink">{RESUME_TEMPLATES[design].label}</h3>
                    <span className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-700 group-hover:text-ink">{busy === design ? <Spinner /> : <>Use <LuArrowRight className="h-3.5 w-3.5" /></>}</span>
                  </div>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-ink-700">{RESUME_TEMPLATES[design].note}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-ink/[0.08]">
          <div className="mx-auto max-w-[1200px] px-5 py-16 md:px-8 md:py-20">
            <p className="eyebrow">Start from your field</p>
            <h2 className="mt-3 max-w-2xl font-display text-4xl text-ink md:text-5xl">Career templates come with a résumé and a website.</h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-700">Example content shows what strong entries look like. Replace it with your own, and use the website whenever you’re ready, or never.</p>
            <ul className="mt-10 grid gap-px overflow-hidden rounded-xl border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-3">
              {TEMPLATES.map((t) => (
                <li key={t.id} className="bg-white">
                  <button onClick={() => start(t.id, { templateId: t.id })} disabled={!!busy} className={cx('flex h-full w-full items-start justify-between gap-4 p-5 text-left transition-colors hover:bg-paper-50')}>
                    <span>
                      <span className="block text-[15px] font-semibold text-ink">{t.name}</span>
                      <span className="mt-1 block text-[13.5px] text-ink-700">{t.bestFor}</span>
                      <span className="mt-2 block font-mono text-[11px] uppercase tracking-[0.1em] text-ink-600">{RESUME_TEMPLATES[t.resume?.template || 'classic'].label} résumé</span>
                    </span>
                    {busy === t.id ? <Spinner /> : <LuPlus aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-ink-500" />}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
