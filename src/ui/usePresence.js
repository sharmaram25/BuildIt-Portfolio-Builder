import { useEffect, useState } from 'react';

export const EXIT_MS = 160;

/** Keeps something on screen just long enough to animate out: { mounted, closing } */
export function usePresence(open, ms = EXIT_MS) {
  const [shown, setShown] = useState(open);
  useEffect(() => {
    if (open) return setShown(true);
    const t = setTimeout(() => setShown(false), ms);
    return () => clearTimeout(t);
  }, [open, ms]);
  return { mounted: open || shown, closing: !open && shown };
}
