/** @type {import('tailwindcss').Config} */
const EASE = 'cubic-bezier(.22,.8,.24,1)';
const EXIT = '160ms cubic-bezier(.4,0,.8,.4)'; // matches EXIT_MS in ui/usePresence.js
const site = (v) => `rgb(var(${v}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // App chrome: neutral greys and one accent. Every text pairing used is >= 4.5:1 (scripts/check-chrome.mjs).
        paper: { DEFAULT: '#f4f4f4', 50: '#fafafa', 100: '#f4f4f4', 200: '#e9e9e9', 300: '#d6d6d6' },
        ink: { DEFAULT: '#141414', 900: '#141414', 800: '#282828', 700: '#3b3b3b', 600: '#535353', 500: '#636363', 400: '#8a8a8a', 300: '#b5b5b5' },
        flame: { DEFAULT: '#c2410c', 50: '#fdf3ee', 100: '#fbe3d6', 600: '#c2410c', 700: '#a3360a', 800: '#7c2a08' },
        // Published-site semantic tokens (driven by lib/theme.js)
        site: {
          bg: site('--s-bg'),
          card: site('--s-card'),
          text: site('--s-text'),
          muted: site('--s-muted'),
          border: site('--s-border'),
          accent: site('--s-accent'),
          'accent-fg': site('--s-accent-fg'),
          'accent-text': site('--s-accent-text'),
        },
      },
      fontFamily: {
        sans: ['Geist', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Archivo', 'Geist', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
        heading: 'var(--font-heading)',
        body: 'var(--font-body)',
      },
      borderRadius: {
        site: 'var(--r)',
        'site-sm': 'calc(var(--r) * 0.6)',
        'site-lg': 'calc(var(--r) * 1.6)',
        'site-btn': 'var(--r-btn)',
      },
      maxWidth: {
        site: 'var(--site-width)',
      },
      boxShadow: {
        panel: '0 1px 0 rgba(22,20,15,0.04), 0 8px 24px -12px rgba(22,20,15,0.18)',
        pop: '0 2px 4px rgba(22,20,15,0.06), 0 24px 48px -16px rgba(22,20,15,0.28)',
      },
      keyframes: {
        'fade-up': { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } },
        'fade-down': { from: { opacity: 1, transform: 'none' }, to: { opacity: 0, transform: 'translateY(8px)' } },
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        'fade-out': { from: { opacity: 1 }, to: { opacity: 0 } },
        'scale-in': { from: { opacity: 0, transform: 'translateY(6px) scale(0.975)' }, to: { opacity: 1, transform: 'none' } },
        'scale-out': { from: { opacity: 1, transform: 'none' }, to: { opacity: 0, transform: 'scale(0.985)' } },
        'panel-in': { from: { opacity: 0, transform: 'translateX(-10px)' }, to: { opacity: 1, transform: 'none' } },
        'collapse-in': { from: { opacity: 0, gridTemplateRows: '0fr' }, to: { opacity: 1, gridTemplateRows: '1fr' } },
        'collapse-out': { from: { opacity: 1, gridTemplateRows: '1fr' }, to: { opacity: 0, gridTemplateRows: '0fr' } },
        pop: { from: { opacity: 0, transform: 'scale(0.4)' }, to: { opacity: 1, transform: 'none' } },
      },
      // One curve everywhere: quick to respond, soft to settle. Leaving is faster than arriving.
      transitionTimingFunction: { DEFAULT: EASE },
      transitionDuration: { DEFAULT: '180ms', move: '320ms', slow: '520ms' },
      animation: {
        'fade-up': `fade-up 360ms ${EASE} both`,
        'fade-down': `fade-down ${EXIT} both`,
        'fade-in': `fade-in 260ms ${EASE} both`,
        'fade-out': `fade-out ${EXIT} both`,
        'scale-in': `scale-in 280ms ${EASE} both`,
        'scale-out': `scale-out ${EXIT} both`,
        'panel-in': `panel-in 300ms ${EASE} both`,
        'collapse-in': `collapse-in 300ms ${EASE} both`,
        'collapse-out': `collapse-out 200ms ${EASE} both`,
        pop: `pop 320ms ${EASE} both`,
      },
    },
  },
  plugins: [],
};
