import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const SRC = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;min-height:100%}body{background:transparent}</style></head><body></body></html>';

/** Mirror the app's stylesheets (incl. Vite HMR updates & loaded fonts) into the iframe. */
function syncStyles(doc) {
  if (!doc?.head) return;
  doc.head.querySelectorAll('[data-mirror]').forEach((n) => n.remove());
  document.head.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
    const copy = node.cloneNode(true);
    copy.setAttribute('data-mirror', '');
    doc.head.appendChild(copy);
  });
}

/**
 * Renders children into an isolated iframe document via a portal, so the site
 * responds to the iframe's width (real media queries) during device preview.
 */
export default function Frame({ children, title, className, style, onDocument }) {
  const ref = useRef(null);
  const [doc, setDoc] = useState(null);

  const handleLoad = () => {
    const d = ref.current?.contentDocument;
    if (!d) return;
    syncStyles(d);
    setDoc(d);
    onDocument?.(d);
  };

  useEffect(() => {
    if (!doc) return;
    let raf = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => syncStyles(doc));
    });
    mo.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      mo.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [doc]);

  return (
    <iframe ref={ref} title={title} srcDoc={SRC} onLoad={handleLoad} className={className} style={style}>
      {doc && createPortal(children, doc.body)}
    </iframe>
  );
}
