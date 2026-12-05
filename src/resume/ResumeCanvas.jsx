import { memo, useDeferredValue, useEffect, useRef, useState } from 'react';
import { LuMinus, LuPlus, LuMaximize2, LuCheck } from 'react-icons/lu';
import ResumeDocument, { applyResumeEdit } from './ResumeDocument';
import { useEditor } from '../store/editor';
import { normalizeResume, PAPER, marginOf, MM, RESUME_FONTS, RESUME_TEMPLATES } from '../lib/resume';
import { useResumeFonts } from './useResumeFonts';
import { cx } from '../lib/utils';

/** Number of printed pages for a measured content height. */
export function pageCount(contentPx, paperKey, marginMm = 14) {
  const paper = PAPER[paperKey] || PAPER.a4;
  const perPage = (paper.heightMm - marginMm * 2) * MM;
  return Math.max(1, Math.ceil((contentPx - 2) / perPage));
}

/** A real, miniature render of the résumé in one design — click to switch. */
const DesignThumb = memo(function DesignThumb({ project, id, active, onPick }) {
  const r = { ...project, resume: { ...project.resume, template: id } };
  const paper = PAPER[normalizeResume(project.resume).paper] || PAPER.a4;
  const w = 86;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onPick(id);
      }}
      aria-pressed={active}
      title={RESUME_TEMPLATES[id].note}
      className="group flex shrink-0 flex-col items-center gap-1.5"
    >
      <span
        className={cx('relative block overflow-hidden rounded-md bg-white shadow-sm ring-1 transition-[transform,box-shadow] duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md group-active:scale-95', active ? 'ring-2 ring-ink' : 'ring-ink/10 group-hover:ring-ink/30')}
        style={{ width: w, height: Math.round(w * 1.3) }}
      >
        <span className="pointer-events-none absolute left-0 top-0 block" style={{ width: paper.widthPx, zoom: w / paper.widthPx }}>
          <ResumeDocument project={r} />
        </span>
        {active && <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-white"><LuCheck className="h-2.5 w-2.5" /></span>}
      </span>
      <span className={cx('text-[11.5px]', active ? 'font-semibold text-ink' : 'text-ink-600 group-hover:text-ink')}>{RESUME_TEMPLATES[id].label}</span>
    </button>
  );
});

function DesignStrip({ project, current, onPick }) {
  // Thumbnails re-render at low priority so typing on the page stays instant
  const deferred = useDeferredValue(project);
  return (
    <div className="thin-scroll sticky top-0 z-10 flex gap-3 overflow-x-auto border-b border-ink/10 bg-paper-100/90 px-6 pb-2.5 pt-3 backdrop-blur" onClick={(e) => e.stopPropagation()}>
      {Object.keys(RESUME_TEMPLATES).map((id) => (
        <DesignThumb key={id} id={id} project={deferred} active={current === id} onPick={onPick} />
      ))}
    </div>
  );
}

const ZOOMS = [0.5, 0.67, 0.8, 1, 1.25, 1.5];

export default function ResumeCanvas({ onPages, doc = 'resume' }) {
  const { project, selectedId, actions } = useEditor();
  const cfg = normalizeResume(project.resume);
  const paper = PAPER[cfg.paper] || PAPER.a4;
  const wrap = useRef(null);
  const content = useRef(null);
  const [fitScale, setFitScale] = useState(1);
  const [zoom, setZoom] = useState(null); // null = fit to width
  const [height, setHeight] = useState(0);
  const [strip, setStrip] = useState(() => localStorage.getItem('buildit:design-strip') !== '0');
  useResumeFonts(cfg.font);
  const scale = zoom ?? fitScale;

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setFitScale(Math.min(1.1, (e.contentRect.width - 120) / paper.widthPx)));
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [paper.widthPx]);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setHeight(e.contentRect.height));
    if (content.current) ro.observe(content.current);
    return () => ro.disconnect();
  }, []);

  // Ctrl/⌘ + scroll wheel zooms the paper
  useEffect(() => {
    const el = wrap.current;
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom((z) => Math.min(2, Math.max(0.4, (z ?? fitScale) * (e.deltaY < 0 ? 1.08 : 0.92))));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [fitScale]);

  const margin = marginOf(cfg);
  const pages = pageCount(height, cfg.paper, margin);
  useEffect(() => onPages?.(pages), [pages, onPages]);

  const perPage = (paper.heightMm - margin * 2) * MM;
  const marginPx = margin * MM;
  const totalPx = Math.max(paper.heightMm * MM, pages * perPage + marginPx * 2);

  const step = (dir) => {
    const cur = scale;
    const next = dir > 0 ? ZOOMS.find((z) => z > cur + 0.01) : [...ZOOMS].reverse().find((z) => z < cur - 0.01);
    if (next) setZoom(next);
  };

  // On-paper editing API (text, hiding, reordering, adding entries)
  const editor = {
    onText: (bind, v) => applyResumeEdit(project, actions, bind, v),
    toggleItem: (id) => actions.resume({ hiddenItems: { ...(cfg.hiddenItems || {}), [id]: !cfg.hiddenItems?.[id] } }),
    hideBlock: (key) => actions.resume({ blocks: { [key]: { include: false } } }),
    moveBlock: (key, dir, visible) => {
      const i = visible.indexOf(key);
      const other = visible[i + dir];
      if (!other) return;
      const order = [...cfg.order];
      const a = order.indexOf(key);
      const b = order.indexOf(other);
      [order[a], order[b]] = [order[b], order[a]];
      actions.resume({ order });
    },
    moveItem: (sectionId, itemId, dir) => actions.itemOp(sectionId, 'items', 'move', itemId, dir),
    addItem: (sectionId) => actions.itemOp(sectionId, 'items', 'add'),
  };

  return (
    <div ref={wrap} className="thin-scroll relative min-w-0 flex-1 overflow-auto bg-paper-200/70" onClick={() => actions.select(null)}>
      {doc !== 'letter' && strip && <DesignStrip project={project} current={cfg.template} onPick={(id) => actions.resume({ template: id })} />}
      <div className="flex justify-center px-14 py-8">
        <div style={{ width: paper.widthPx * scale, height: totalPx * scale }} className="relative shrink-0 transition-[width,height] duration-200 ease-out">
          <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: paper.widthPx }} className="absolute left-0 top-0 shadow-pop ring-1 ring-ink/10 transition-transform duration-200 ease-out">
            <ResumeDocument project={project} onSelect={actions.select} selectedId={selectedId} contentRef={content} minHeight={totalPx} doc={doc} editor={editor} />
            {/* page-break guides */}
            {Array.from({ length: pages - 1 }, (_, i) => (
              <div key={i} aria-hidden="true" className="pointer-events-none absolute inset-x-0" style={{ top: marginPx + perPage * (i + 1) }}>
                <div className="border-t border-dashed border-flame/70" />
                <span className="absolute right-2 top-1 rounded bg-flame px-1.5 py-0.5 font-sans text-[10px] font-semibold text-white">Page {i + 2}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="pb-20 text-center text-[12px] text-ink-600">
        {doc === 'letter' ? 'Cover letter' : `Résumé · ${cfg.name}`} · {paper.label} · {pages} page{pages > 1 ? 's' : ''} · {RESUME_FONTS[cfg.font]?.label} · Click any text to edit · hover a section or entry for more
      </p>

      {/* floating zoom & view controls */}
      <div className="sticky bottom-4 z-20 flex justify-center" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-0.5 rounded-xl bg-ink p-1 text-paper-50 shadow-pop">
          <button className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10 active:scale-90" onClick={() => step(-1)} aria-label="Zoom out" title="Zoom out (Ctrl + scroll)"><LuMinus className="h-4 w-4" /></button>
          <button className="h-8 min-w-[56px] rounded-lg px-2 font-mono text-[12px] tabular-nums hover:bg-white/10" onClick={() => setZoom(zoom == null ? 1 : null)} title={zoom == null ? 'Show at 100%' : 'Fit to width'}>{Math.round(scale * 100)}%</button>
          <button className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10 active:scale-90" onClick={() => step(1)} aria-label="Zoom in" title="Zoom in (Ctrl + scroll)"><LuPlus className="h-4 w-4" /></button>
          <button className={cx('flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12px] hover:bg-white/10', zoom == null && 'bg-white/10')} onClick={() => setZoom(null)} title="Fit to width"><LuMaximize2 className="h-3.5 w-3.5" /> Fit</button>
          {doc !== 'letter' && (
            <>
              <span className="mx-1 h-4 w-px bg-white/20" aria-hidden="true" />
              <button
                className={cx('h-8 rounded-lg px-2.5 text-[12px] hover:bg-white/10', strip && 'bg-white/10')}
                onClick={() => {
                  localStorage.setItem('buildit:design-strip', strip ? '0' : '1');
                  setStrip(!strip);
                }}
                aria-pressed={strip}
              >
                Designs
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
