// Theme engine.
// Every colour a published site uses comes from a token set generated here.
// Sections never use raw colours — only semantic tokens (bg, card, text, muted…)
// which are guaranteed to meet WCAG AA contrast (verified by scripts/check-contrast.mjs).

// ---------- colour math ----------
export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
}

/** Mix colour a into b. amount = share of a (0..1). */
export function mix(a, b, amount) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(A.map((v, i) => v * amount + B[i] * (1 - amount)));
}

function channel(c) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// ---------- neutrals ----------
const NEUTRALS = {
  cool: {
    light: { bg: '#ffffff', surface: '#f3f5f8', card: '#ffffff', cardOnBg: '#f8fafc', text: '#0f172a', muted: '#475569', border: '#e2e8f0' },
    dark: { bg: '#0b1020', surface: '#111a2e', card: '#18223a', cardOnBg: '#131c31', text: '#eef2f7', muted: '#a4b1c4', border: '#28354f' },
    deep: { bg: '#060912', surface: '#0b1020', card: '#131b2e', cardOnBg: '#0f1626', text: '#eef2f7', muted: '#a4b1c4', border: '#222d44' },
  },
  warm: {
    light: { bg: '#fbfaf7', surface: '#f2eee6', card: '#ffffff', cardOnBg: '#ffffff', text: '#1c1917', muted: '#57534e', border: '#e6e0d4' },
    dark: { bg: '#151311', surface: '#1e1b18', card: '#262220', cardOnBg: '#201d1a', text: '#f5f1ea', muted: '#b6ad9f', border: '#3a342e' },
    deep: { bg: '#0c0b0a', surface: '#151311', card: '#1f1c19', cardOnBg: '#1a1816', text: '#f5f1ea', muted: '#b6ad9f', border: '#332e29' },
  },
};

// ---------- accents ----------
// solid: button/fill colour. onLight/onDark: accent used as *text* on light/dark grounds.
export const ACCENTS = {
  ink: { label: 'Ink', solid: '#18181b', solidDark: '#f4f4f5', onLight: '#18181b', onDark: '#f4f4f5' },
  cobalt: { label: 'Cobalt', solid: '#1d4ed8', onLight: '#1d4ed8', onDark: '#93b4fd' },
  indigo: { label: 'Indigo', solid: '#4338ca', onLight: '#4338ca', onDark: '#a5b4fc' },
  violet: { label: 'Violet', solid: '#6d28d9', onLight: '#6d28d9', onDark: '#c4b5fd' },
  forest: { label: 'Forest', solid: '#166534', onLight: '#166534', onDark: '#86efac' },
  teal: { label: 'Teal', solid: '#0d6b64', onLight: '#0b625b', onDark: '#5eead4' },
  vermilion: { label: 'Vermilion', solid: '#a8380a', onLight: '#b13a0a', onDark: '#fdba74' },
  crimson: { label: 'Crimson', solid: '#be123c', onLight: '#be123c', onDark: '#fda4af' },
  saffron: { label: 'Saffron', solid: '#f2b632', solidFg: '#1c1917', onLight: '#92400e', onDark: '#fcd34d' },
  plum: { label: 'Plum', solid: '#86198f', onLight: '#86198f', onDark: '#f0abfc' },
};

export const FONT_PAIRS = {
  editorial: { label: 'Editorial', note: 'Instrument Serif + Inter', heading: "'Instrument Serif', Georgia, serif", body: "'Inter', system-ui, sans-serif", weight: 400, tracking: '-0.01em', families: ['Instrument+Serif:ital@0;1', 'Inter:wght@400;500;600;700'] },
  modern: { label: 'Modern', note: 'Inter Tight + Inter', heading: "'Inter Tight', 'Inter', system-ui, sans-serif", body: "'Inter', system-ui, sans-serif", weight: 650, tracking: '-0.03em', families: ['Inter+Tight:wght@500;600;700', 'Inter:wght@400;500;600;700'] },
  grotesk: { label: 'Grotesk', note: 'Space Grotesk + Inter', heading: "'Space Grotesk', system-ui, sans-serif", body: "'Inter', system-ui, sans-serif", weight: 600, tracking: '-0.02em', families: ['Space+Grotesk:wght@500;600;700', 'Inter:wght@400;500;600;700'] },
  classic: { label: 'Classic', note: 'Fraunces + Source Sans 3', heading: "'Fraunces', Georgia, serif", body: "'Source Sans 3', system-ui, sans-serif", weight: 600, tracking: '-0.02em', families: ['Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700', 'Source+Sans+3:wght@400;500;600;700'] },
  elegant: { label: 'Elegant', note: 'DM Serif Display + DM Sans', heading: "'DM Serif Display', Georgia, serif", body: "'DM Sans', system-ui, sans-serif", weight: 400, tracking: '-0.01em', families: ['DM+Serif+Display', 'DM+Sans:wght@400;500;600;700'] },
  technical: { label: 'Technical', note: 'JetBrains Mono + IBM Plex Sans', heading: "'JetBrains Mono', ui-monospace, monospace", body: "'IBM Plex Sans', system-ui, sans-serif", weight: 600, tracking: '-0.04em', families: ['JetBrains+Mono:wght@500;600;700', 'IBM+Plex+Sans:wght@400;500;600;700'] },
  contemporary: { label: 'Contemporary', note: 'Geist', heading: "'Geist', system-ui, sans-serif", body: "'Geist', system-ui, sans-serif", weight: 600, tracking: '-0.035em', families: ['Geist:wght@400;500;600;700'] },
  literary: { label: 'Literary', note: 'Newsreader + Geist', heading: "'Newsreader', Georgia, serif", body: "'Geist', system-ui, sans-serif", weight: 500, tracking: '-0.015em', families: ['Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..700', 'Geist:wght@400;500;600;700'] },
  soft: { label: 'Soft serif', note: 'Fraunces + Geist', heading: "'Fraunces', Georgia, serif", body: "'Geist', system-ui, sans-serif", weight: 500, tracking: '-0.02em', families: ['Fraunces:opsz,wght@9..144,400..700', 'Geist:wght@400;500;600;700'] },
  humanist: { label: 'Humanist', note: 'Manrope', heading: "'Manrope', system-ui, sans-serif", body: "'Manrope', system-ui, sans-serif", weight: 700, tracking: '-0.03em', families: ['Manrope:wght@400;500;600;700;800'] },
};

export const RADII = { none: 0, small: 6, medium: 12, large: 22 };

export const DEFAULT_THEME = {
  mode: 'light', // light | dark
  neutral: 'cool', // cool | warm
  accent: 'cobalt', // an ACCENTS key, or 'custom'
  customAccent: '#2f6f4f',
  fonts: 'modern',
  radius: 'medium',
  buttons: 'match', // match | pill
  width: 'normal', // narrow | normal | wide
  motion: 'subtle', // none | subtle | expressive
};

export function normalizeHex(v = '') {
  const s = String(v).trim().replace(/^#?/, '#');
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(s)) return ('#' + s.slice(1).split('').map((c) => c + c).join('')).toLowerCase();
  return null;
}

const ALL_LIGHT = Object.values(NEUTRALS).flatMap((n) => [n.light.bg, n.light.surface, n.light.card, n.light.cardOnBg]);
const ALL_DARK = Object.values(NEUTRALS).flatMap((n) => [n.dark.bg, n.dark.surface, n.dark.card, n.dark.cardOnBg, n.deep.bg, n.deep.surface, n.deep.card, n.deep.cardOnBg]);
const TARGET = 4.6; // a hair above AA so rounding never tips it under

/**
 * Turn any colour into a full accent definition that meets AA everywhere:
 * the button fill is darkened until its label is legible, and the text shades
 * are darkened (light themes) or lightened (dark themes) until they read on
 * every background and accent-tinted chip.
 */
export function deriveAccent(input) {
  const base = normalizeHex(input) || DEFAULT_THEME.customAccent;
  const fgOf = (c) => (contrast(c, '#ffffff') >= contrast(c, '#111111') ? '#ffffff' : '#111111');
  // Pick the label colour first, then push the fill away from it until there is
  // headroom for muted text and tinted chips inside full accent bands (≥ 6.5:1).
  const labelIsWhite = contrast(base, '#ffffff') >= contrast(base, '#1c1917');
  const label = labelIsWhite ? '#ffffff' : '#1c1917';
  let solid = base;
  for (let i = 0; i < 80 && contrast(solid, label) < 6.5; i++) solid = mix(labelIsWhite ? '#000000' : '#ffffff', solid, 0.05);

  const okLight = (c) => ALL_LIGHT.every((g) => contrast(c, g) >= TARGET && contrast(c, mix(solid, g, 0.1)) >= TARGET);
  let onLight = base;
  for (let i = 0; i < 80 && !okLight(onLight); i++) onLight = mix('#000000', onLight, 0.05);

  const okDark = (c) => contrast(c, fgOf(c)) >= TARGET && ALL_DARK.every((g) => contrast(c, g) >= TARGET && contrast(c, mix(c, g, 0.1)) >= TARGET);
  let onDark = base;
  for (let i = 0; i < 80 && !okDark(onDark); i++) onDark = mix('#ffffff', onDark, 0.05);

  return { label: 'Custom', solid, solidFg: labelIsWhite ? undefined : '#1c1917', onLight, onDark };
}

export function resolveAccent(theme) {
  if (theme?.accent === 'custom') return deriveAccent(theme.customAccent);
  return ACCENTS[theme?.accent] || ACCENTS.cobalt;
}

export function fontUrl(pairId) {
  const pair = FONT_PAIRS[pairId] || FONT_PAIRS.modern;
  return `https://fonts.googleapis.com/css2?${pair.families.map((f) => `family=${f}`).join('&')}&display=swap`;
}

function fgFor(bg) {
  return contrast(bg, '#ffffff') >= contrast(bg, '#111111') ? '#ffffff' : '#111111';
}

/** Build the four tone token sets for a theme. */
export function buildTokens(themeInput) {
  const theme = { ...DEFAULT_THEME, ...(themeInput || {}) };
  const family = NEUTRALS[theme.neutral] || NEUTRALS.cool;
  const accent = resolveAccent(theme);
  const isDark = theme.mode === 'dark';

  const base = isDark ? family.dark : family.light;
  const solid = isDark && accent.solidDark ? accent.solidDark : accent.solid;
  const solidFg = accent.solidFg || fgFor(solid);

  // On dark grounds buttons use the light accent shade with dark text,
  // so the button stands out from the background as well as being legible.
  const ground = (n, dark) => {
    const btn = dark ? accent.onDark : solid;
    return {
      bg: n.bg,
      card: n.cardOnBg,
      text: n.text,
      muted: n.muted,
      border: n.border,
      accent: btn,
      accentFg: dark ? fgFor(btn) : solidFg,
      accentText: dark ? accent.onDark : accent.onLight,
    };
  };

  const def = ground(base, isDark);
  const muted = { ...ground({ ...base, bg: base.surface, cardOnBg: base.card }, isDark) };

  // "dark" tone: inverted band (light theme) or deeper band (dark theme)
  const darkN = isDark ? family.deep : family.dark;
  const dark = ground(darkN, true);

  // "accent" tone: full colour band. Cards sink into the band (darker under
  // light text, lighter under dark text) so text contrast only increases on them.
  const lightText = solidFg === '#ffffff';
  const accentTone = {
    bg: solid,
    card: mix(lightText ? '#000000' : '#ffffff', solid, lightText ? 0.18 : 0.3),
    text: solidFg,
    muted: mix(solidFg, solid, 0.92),
    border: mix(solidFg, solid, 0.3),
    accent: solidFg,
    accentFg: solid,
    accentText: solidFg,
  };

  return { default: def, muted, dark, accent: accentTone };
}

const VAR_NAMES = {
  bg: '--s-bg',
  card: '--s-card',
  text: '--s-text',
  muted: '--s-muted',
  border: '--s-border',
  accent: '--s-accent',
  accentFg: '--s-accent-fg',
  accentText: '--s-accent-text',
};

/** CSS custom properties for one tone, as a React style object. */
export function toneStyle(tokens, tone = 'default') {
  const set = tokens[tone] || tokens.default;
  const style = {};
  for (const [k, name] of Object.entries(VAR_NAMES)) {
    style[name] = hexToRgb(set[k]).join(' ');
  }
  return style;
}

/** Root-level variables: fonts, radius, width + default tone. */
export function rootStyle(themeInput) {
  const theme = { ...DEFAULT_THEME, ...(themeInput || {}) };
  const tokens = buildTokens(theme);
  const fonts = FONT_PAIRS[theme.fonts] || FONT_PAIRS.modern;
  const r = RADII[theme.radius] ?? 12;
  const width = { narrow: '960px', normal: '1120px', wide: '1280px' }[theme.width] || '1120px';
  return {
    ...toneStyle(tokens, 'default'),
    '--font-heading': fonts.heading,
    '--font-body': fonts.body,
    '--heading-weight': fonts.weight,
    '--heading-tracking': fonts.tracking,
    '--r': `${r}px`,
    '--r-btn': theme.buttons === 'pill' ? '999px' : `${Math.min(r, 14)}px`,
    '--site-width': width,
    colorScheme: theme.mode === 'dark' ? 'dark' : 'light',
  };
}

/** Swatch helpers for the theme picker UI. */
export function accentSwatch(id, mode = 'light', custom) {
  const a = id === 'custom' ? deriveAccent(custom) : ACCENTS[id];
  if (!a) return '#000';
  return mode === 'dark' && a.solidDark ? a.solidDark : a.solid;
}
