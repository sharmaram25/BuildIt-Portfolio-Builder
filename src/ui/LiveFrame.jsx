import { useEffect, useRef, useState } from 'react';
import Frame from '../editor/Frame';
import SiteRenderer from '../sections/SiteRenderer';
import { buildTokens } from '../lib/theme';
import { useThemeFonts } from './index';
import { scrollBehavior } from '../lib/utils';

/**
 * Renders a portfolio inside a real iframe viewport of `width`px (so mobile
 * breakpoints apply), scaled to fit its container. Optional internal scrolling.
 */
export default function LiveFrame({ project, width = 390, height = 844, scrollable = false, title = 'Portfolio preview', className }) {
  const box = useRef(null);
  const [scale, setScale] = useState(1);
  const [doc, setDoc] = useState(null);
  useThemeFonts(project.theme?.fonts, doc);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1, e.contentRect.width / width)));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, [width]);

  useEffect(() => {
    if (!doc) return;
    doc.body.style.background = buildTokens(project.theme).default.bg;
    doc.documentElement.style.overflow = scrollable ? 'auto' : 'hidden';
    doc.documentElement.style.scrollbarWidth = 'none';
  }, [doc, project.theme, scrollable]);

  return (
    <div ref={box} className={className} style={{ height: height * scale }}>
      <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
        <Frame title={title} className="block h-full w-full border-0" onDocument={setDoc}>
          <div
            onClickCapture={(e) => {
              // srcdoc iframes resolve "#id" against the parent URL, so handle in-page links ourselves
              const a = e.target.closest?.('a');
              if (!a) return;
              e.preventDefault();
              const h = a.getAttribute('href') || '';
              if (scrollable && h.length > 1 && h.startsWith('#')) a.ownerDocument.getElementById(h.slice(1))?.scrollIntoView({ behavior: scrollBehavior() });
            }}
            onSubmitCapture={(e) => e.preventDefault()}
          >
            <SiteRenderer project={project} mode="preview" />
          </div>
        </Frame>
      </div>
    </div>
  );
}
