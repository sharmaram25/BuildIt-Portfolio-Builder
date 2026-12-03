/** @type {import('tailwindcss').Config} */
const site = (v) => `rgb(var(${v}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // App chrome — warm paper & ink. Every pairing used is >= 4.5:1.
        paper: { DEFAULT: '#f6f4ef', 50: '#fbfaf7', 100: '#f6f4ef', 200: '#ece8df', 300: '#ddd7ca' },
        ink: { DEFAULT: '#16140f', 900: '#16140f', 800: '#2a2620', 700: '#3d3830', 600: '#57514a', 500: '#6b645a', 400: '#8f877b', 300: '#b9b1a4' },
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
        display: ['Fraunces', 'Georgia', 'serif'],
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
        'fade-up': { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } },
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        'scale-in': { from: { opacity: 0, transform: 'scale(0.97)' }, to: { opacity: 1, transform: 'none' } },
      },
      animation: {
        'fade-up': 'fade-up 220ms cubic-bezier(.2,.8,.2,1) both',
        'fade-in': 'fade-in 180ms ease-out both',
        'scale-in': 'scale-in 180ms cubic-bezier(.2,.8,.2,1) both',
      },
    },
  },
  plugins: [],
};
