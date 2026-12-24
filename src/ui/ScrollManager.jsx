import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const STORE_KEY = 'buildit:scroll';
const GIVE_UP_MS = 3000;
const SETTLE_MS = 500;

// The browser restores too early (before the previous page has rendered), so this component does it.
if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

/** Scroll position per history entry; sessionStorage carries it over a reload. */
const positions = (() => {
  try {
    return new Map(JSON.parse(sessionStorage.getItem(STORE_KEY) || '[]'));
  } catch {
    return new Map();
  }
})();
const persist = () => {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify([...positions].slice(-50)));
  } catch {
    /* storage is off: positions still work until a reload */
  }
};

const jump = (y) => window.scrollTo({ top: y, left: 0, behavior: 'instant' }); // never animated, whatever the CSS says

/** A typed URL shares the router's "default" key with earlier ones, but isn't a return to them. */
const isFreshVisit = () => performance.getEntriesByType('navigation')[0]?.type === 'navigate';

/** New pages open at the top; back, forward and reload return to where you were. */
export default function ScrollManager() {
  const { key, pathname } = useLocation();
  const type = useNavigationType();
  const entry = `${key}:${pathname}`;
  const current = useRef(entry);
  const restoring = useRef(false);
  const shown = useRef(null); // pathname on screen

  // Before paint, so neither the old position nor the top is ever visible on the wrong page
  useLayoutEffect(() => {
    const first = shown.current === null;
    const samePage = shown.current === pathname;
    shown.current = pathname;
    current.current = entry;

    if (type !== 'POP') {
      if (!samePage) jump(0);
      return;
    }
    const y = first && key === 'default' && isFreshVisit() ? undefined : positions.get(entry);
    if (y === undefined) {
      if (!first && !samePage) jump(0);
      return;
    }
    jump(y);
    if (!first && Math.abs(window.scrollY - y) < 1) return;

    // Still loading (always the case after a reload): hold y while the page grows, unless the reader takes over
    restoring.current = true;
    // The browser's own scroll anchoring would nudge the page away from y while fonts and previews arrive
    const root = document.documentElement;
    root.style.overflowAnchor = 'none';
    const stop = () => {
      restoring.current = false;
      root.style.overflowAnchor = '';
      grow.disconnect();
      clearTimeout(timer);
      ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((ev) => window.removeEventListener(ev, stop));
    };
    const grow = new ResizeObserver(() => {
      jump(y);
      if (Math.abs(window.scrollY - y) < 1) {
        clearTimeout(timer);
        timer = setTimeout(stop, SETTLE_MS);
      }
    });
    grow.observe(document.body);
    let timer = setTimeout(stop, GIVE_UP_MS);
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((ev) => window.addEventListener(ev, stop, { passive: true }));
    return stop;
  }, [entry, key, pathname, type]);

  useEffect(() => {
    const onScroll = () => {
      if (!restoring.current) positions.set(current.current, window.scrollY);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', persist);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', persist);
    };
  }, []);

  return null;
}
