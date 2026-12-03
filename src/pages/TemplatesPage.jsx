import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LuArrowRight, LuEye, LuPlus, LuMonitor, LuSmartphone } from 'react-icons/lu';
import { SiteHeader, SiteFooter } from '../ui/Chrome';
import SiteThumbnail from '../ui/SiteThumbnail';
import LiveFrame from '../ui/LiveFrame';
import { Modal, Segmented, Spinner } from '../ui';
import { TEMPLATES, TEMPLATE_CATEGORIES } from '../sections/templates';
import { SECTIONS } from '../sections/registry';
import { createProject } from '../lib/projects';
import { ACCENTS, FONT_PAIRS, accentSwatch } from '../lib/theme';
import { useProjects } from '../store/projects';
import { useToast } from '../store/toast';
import { cx } from '../lib/utils';

function PreviewModal({ tpl, onClose, onUse, busy }) {
  const [device, setDevice] = useState('desktop');
  const project = useMemo(() => (tpl ? createProject({ templateId: tpl.id }) : null), [tpl]);
  if (!tpl) return null;
  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={`${tpl.name} template`}
      description={tpl.description}
      footer={
        <>
          <div className="mr-auto w-[200px]">
            <Segmented value={device} onChange={setDevice} label="Preview device" size="sm" options={[{ value: 'desktop', label: 'Desktop', icon: LuMonitor }, { value: 'mobile', label: 'Phone', icon: LuSmartphone }]} />
          </div>
          <button className="btn btn-md btn-ghost" onClick={onClose}>Close</button>
          <button className="btn btn-md btn-accent" onClick={() => onUse(tpl.id)} disabled={busy}>{busy ? <Spinner /> : null}Use this template</button>
        </>
      }
    >
      <div className="overflow-hidden rounded-lg border border-ink/10 bg-paper-200">
        <div className={cx('mx-auto', device === 'mobile' ? 'w-[360px] py-4' : 'w-full')}>
          <LiveFrame
            key={device}
            project={project}
            width={device === 'mobile' ? 390 : 1200}
            height={device === 'mobile' ? 760 : 1400}
            scrollable
            title={`${tpl.name} template preview`}
            className={cx('w-full overflow-hidden', device === 'mobile' && 'rounded-2xl border border-ink/15')}
          />
        </div>
      </div>
      <p className="mt-3 text-[12.5px] text-ink-600">Scroll inside the preview. All people and companies in templates are fictional.</p>
    </Modal>
  );
}

function ThemeDots({ theme }) {
  return (
    <span className="inline-flex items-center gap-2 text-[12px] text-ink-600">
      <span className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ background: accentSwatch(theme.accent, theme.mode) }} aria-hidden="true" />
      {ACCENTS[theme.accent]?.label} · {FONT_PAIRS[theme.fonts]?.label} · {theme.mode === 'dark' ? 'Dark' : 'Light'}
    </span>
  );
}

export default function TemplatesPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { create } = useProjects();
  const [cat, setCat] = useState('All');
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(null);
  const projects = useMemo(() => Object.fromEntries(TEMPLATES.map((t) => [t.id, createProject({ templateId: t.id })])), []);
  const list = TEMPLATES.filter((t) => cat === 'All' || t.category === cat);

  useEffect(() => {
    document.title = 'Website templates — BuildIt';
  }, []);

  const use = async (templateId) => {
    setBusy(templateId || 'blank');
    try {
      const p = await create(templateId ? { templateId } : { name: 'My portfolio' });
      navigate(`/editor/${p.id}`);
    } catch {
      toast.error('Couldn’t create a portfolio. Storage may be disabled in this browser.');
      setBusy(null);
    }
  };

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] px-5 pb-24 pt-14 md:px-8 md:pt-20">
        <p className="eyebrow">Website templates</p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
          <h1 className="max-w-3xl font-display text-5xl leading-[1] text-ink md:text-7xl">Start close. Make it yours.</h1>
          <p className="max-w-sm text-[15px] leading-relaxed text-ink-700">Each template is a complete website and a matching résumé, written for a real kind of career. Change the theme, layouts and sections whenever you like.</p>
        </div>

        <div className="mt-10 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by category">
          {TEMPLATE_CATEGORIES.map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className={cx('rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors', cat === c ? 'bg-ink text-paper-50' : 'bg-white text-ink-700 ring-1 ring-ink/10 hover:ring-ink/30')}>
              {c}
            </button>
          ))}
        </div>

        <div className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {cat === 'All' && (
            <button onClick={() => use(null)} disabled={!!busy} className="group flex flex-col text-left">
              <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-dashed border-ink/25 bg-paper-50 transition-colors group-hover:border-ink/50 group-hover:bg-white">
                <span className="flex flex-col items-center gap-3 text-ink-700">
                  {busy === 'blank' ? <Spinner className="h-5 w-5" /> : <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-paper-50"><LuPlus className="h-5 w-5" /></span>}
                  <span className="font-display text-3xl text-ink">Blank page</span>
                </span>
              </div>
              <div className="mt-4">
                <h2 className="text-[16px] font-semibold text-ink">Start from scratch</h2>
                <p className="mt-1 text-[14px] text-ink-700">Pick sections one by one from {Object.keys(SECTIONS).length} building blocks.</p>
              </div>
            </button>
          )}
          {list.map((t) => (
            <article key={t.id} className="group flex flex-col">
              <div className="relative overflow-hidden rounded-xl border border-ink/10 bg-white shadow-panel">
                <SiteThumbnail project={projects[t.id]} aspect="aspect-[4/3]" width={1200} />
                <div className="absolute inset-0 flex items-end justify-center gap-2 bg-gradient-to-t from-ink/55 via-ink/0 to-transparent p-4 opacity-0 transition-opacity duration-200 focus-within:opacity-100 group-hover:opacity-100">
                  <button onClick={() => setPreview(t)} className="btn btn-md bg-white text-ink hover:bg-paper-50"><LuEye className="h-4 w-4" /> Preview</button>
                  <button onClick={() => use(t.id)} disabled={!!busy} className="btn btn-md btn-accent">{busy === t.id ? <Spinner /> : null} Use template</button>
                </div>
              </div>
              <div className="mt-4 flex items-baseline justify-between gap-3">
                <h2 className="text-[16px] font-semibold text-ink">{t.name}</h2>
                <span className="text-[12.5px] text-ink-600">{t.category}</span>
              </div>
              <p className="mt-1 text-[14px] leading-relaxed text-ink-700">{t.bestFor} · includes a résumé</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <ThemeDots theme={t.theme} />
                <button onClick={() => setPreview(t)} className="inline-flex items-center gap-1 text-[13px] font-medium text-ink hover:underline underline-offset-4 sm:hidden">
                  Preview <LuArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </main>
      <SiteFooter />
      <PreviewModal tpl={preview} onClose={() => setPreview(null)} onUse={use} busy={!!busy} />
    </div>
  );
}
