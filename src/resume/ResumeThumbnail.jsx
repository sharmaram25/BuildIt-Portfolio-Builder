import { useEffect, useRef, useState } from 'react';
import ResumeDocument from './ResumeDocument';
import { useResumeFonts } from './useResumeFonts';
import { PAPER, normalizeResume } from '../lib/resume';
import { cx } from '../lib/utils';

/** A live, scaled render of a résumé's first page. */
export default function ResumeThumbnail({ project, className, pages = 1 }) {
  const box = useRef(null);
  const [scale, setScale] = useState(0.4);
  const cfg = normalizeResume(project.resume);
  const paper = PAPER[cfg.paper] || PAPER.a4;
  useResumeFonts(cfg.font);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / paper.widthPx));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, [paper.widthPx]);
  const ratio = (paper.heightMm / paper.widthMm) * pages;
  return (
    <div ref={box} className={cx('relative overflow-hidden bg-white', className)} style={{ aspectRatio: `1 / ${ratio}` }} aria-hidden="true">
      <div className="pointer-events-none absolute left-0 top-0 origin-top-left select-none" style={{ transform: `scale(${scale})`, width: paper.widthPx }} inert>
        <ResumeDocument project={project} />
      </div>
    </div>
  );
}
