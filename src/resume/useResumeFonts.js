import { useEffect } from 'react';
import { RESUME_FONTS } from '../lib/resume';

const SERIF_DISPLAY = RESUME_FONTS.serif.url;

/** Load the résumé body font plus the serif used for Classic/Executive names. */
export function useResumeFonts(fontId) {
  useEffect(() => {
    const urls = [RESUME_FONTS[fontId]?.url, SERIF_DISPLAY].filter(Boolean);
    for (const url of urls) {
      if (document.querySelector(`link[href="${url}"]`)) continue;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.crossOrigin = 'anonymous';
      link.href = url;
      document.head.appendChild(link);
    }
  }, [fontId]);
}
