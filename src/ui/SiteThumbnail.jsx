import { useEffect, useRef, useState } from 'react';
import SiteRenderer from '../sections/SiteRenderer';
import { useThemeFonts } from './index';
import { cx } from '../lib/utils';

/**
 * A live, scaled-down render of a portfolio. Rendered at a real desktop width
 * and scaled with CSS so it looks exactly like the real thing.
 */
export default function SiteThumbnail({ project, width = 1280, className, aspect = 'aspect-[16/10]', lazy = true }) {
  const box = useRef(null);
  const [scale, setScale] = useState(0.25);
  const [visible, setVisible] = useState(!lazy);
  useThemeFonts(project.theme?.fonts);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / width));
    ro.observe(el);
    let io;
    if (lazy) {
      io = new IntersectionObserver(([e]) => e.isIntersecting && (setVisible(true), io.disconnect()), { rootMargin: '300px' });
      io.observe(el);
    }
    return () => {
      ro.disconnect();
      io?.disconnect();
    };
  }, [width, lazy]);

  return (
    <div ref={box} className={cx('relative overflow-hidden', aspect, className)} aria-hidden="true">
      {visible && (
        <div className="pointer-events-none absolute left-0 top-0 origin-top-left select-none" style={{ width, transform: `scale(${scale})` }} inert>
          <SiteRenderer project={project} mode="preview" motion={false} />
        </div>
      )}
    </div>
  );
}
