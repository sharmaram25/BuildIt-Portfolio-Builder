import { useEffect, useRef, useState } from 'react';
import ResumeDocument from './ResumeDocument';
import { useEditor } from '../store/editor';
import { normalizeResume, PAPER, marginOf, MM, RESUME_FONTS } from '../lib/resume';
import { useResumeFonts } from './useResumeFonts';

/** Number of printed pages for a measured content height. */
export function pageCount(contentPx, paperKey, marginMm = 14) {
  const paper = PAPER[paperKey] || PAPER.a4;
  const perPage = (paper.heightMm - marginMm * 2) * MM;
  return Math.max(1, Math.ceil((contentPx - 2) / perPage));
}

export default function ResumeCanvas({ onPages, doc = 'resume' }) {
  const { project, selectedId, actions } = useEditor();
  const cfg = normalizeResume(project.resume);
  const paper = PAPER[cfg.paper] || PAPER.a4;
  const wrap = useRef(null);
  const content = useRef(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(0);
  useResumeFonts(cfg.font);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1.1, (e.contentRect.width - 64) / paper.widthPx)));
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [paper.widthPx]);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setHeight(e.contentRect.height));
    if (content.current) ro.observe(content.current);
    return () => ro.disconnect();
  }, []);

  const margin = marginOf(cfg);
  const pages = pageCount(height, cfg.paper, margin);
  useEffect(() => onPages?.(pages), [pages, onPages]);

  const perPage = (paper.heightMm - margin * 2) * MM;
  const marginPx = margin * MM;
  const totalPx = Math.max(paper.heightMm * MM, pages * perPage + marginPx * 2);

  return (
    <div ref={wrap} className="thin-scroll relative min-w-0 flex-1 overflow-auto bg-paper-200/70" onClick={() => actions.select(null)}>
      <div className="flex justify-center px-8 py-8">
        <div style={{ width: paper.widthPx * scale, height: totalPx * scale }} className="relative shrink-0">
          <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: paper.widthPx }} className="absolute left-0 top-0 shadow-pop ring-1 ring-ink/10">
            <ResumeDocument
              project={project}
              onSelect={actions.select}
              selectedId={selectedId}
              contentRef={content}
              minHeight={totalPx}
              doc={doc}
              onToggleItem={(id) => actions.resume({ hiddenItems: { ...(cfg.hiddenItems || {}), [id]: !cfg.hiddenItems?.[id] } })}
            />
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
      <p className="pb-8 text-center text-[12px] text-ink-600">
        {doc === 'letter' ? 'Cover letter' : `Résumé · ${cfg.name}`} · {paper.label} · {pages} page{pages > 1 ? 's' : ''} · {RESUME_FONTS[cfg.font]?.label} · Click any part to edit it
      </p>
    </div>
  );
}
