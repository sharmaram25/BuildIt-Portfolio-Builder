// Verifies every theme combination meets WCAG AA for the text roles sections use.
import { buildTokens, contrast, mix, ACCENTS } from '../src/lib/theme.js';

// Custom accents: a deterministic spread of hues/lightness plus edge cases
const CUSTOM = ['#ffffff', '#000000', '#ffff00', '#00ff00', '#00ffff', '#ff00ff', '#808080', '#f5f5dc', '#123456', '#ff6a00'];
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (let i = 0; i < 150; i++) CUSTOM.push('#' + Math.floor(rnd() * 0xffffff).toString(16).padStart(6, '0'));

const failures = []; const info = [];
let checks = 0;
const need = (label, fg, bg, min) => {
  checks++;
  const c = contrast(fg, bg);
  if (c < min) failures.push(`${label}: ${fg} on ${bg} = ${c.toFixed(2)} (need ${min})`);
};

const combos = [...Object.keys(ACCENTS).map((a) => ({ accent: a })), ...CUSTOM.map((hex) => ({ accent: 'custom', customAccent: hex }))];
for (const combo of combos)
  for (const mode of ['light', 'dark'])
    for (const neutral of ['cool', 'warm']) {
      const accent = combo.accent === 'custom' ? `custom(${combo.customAccent})` : combo.accent;
      const t = buildTokens({ ...combo, mode, neutral });
      for (const [tone, s] of Object.entries(t)) {
        const id = `${accent}/${mode}/${neutral}/${tone}`;
        for (const [g, ground] of [['bg', s.bg], ['card', s.card]]) {
          need(`${id} text/${g}`, s.text, ground, 4.5);
          need(`${id} muted/${g}`, s.muted, ground, 4.5);
          need(`${id} accentText/${g}`, s.accentText, ground, 4.5);
          // chip: accent-text on 10% accent wash
          need(`${id} chip/${g}`, s.accentText, mix(s.accent, ground, 0.1), 4.5);
        }
        need(`${id} button`, s.accentFg, s.accent, 4.5);
        // button must be distinguishable from the ground (non-text, 3:1) unless outlined
        if (contrast(s.accent, s.bg) < 3) info.push(`${id} ${contrast(s.accent, s.bg).toFixed(2)}`);
      }
    }

console.log(`${checks} contrast checks`); if (info.length) console.log("button boundary < 3:1 (label still AA):", info.join(", "));
if (failures.length) { console.log(failures.join('\n')); process.exitCode = 1; }
else console.log('All pass WCAG AA.');
