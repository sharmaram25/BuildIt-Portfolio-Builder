import { contrast } from '../src/lib/theme.js';
const grounds = { paper: '#f4f4f4', paper50: '#fafafa', paper200: '#e9e9e9', white: '#ffffff', flame50: '#fdf3ee' };
const fgs = { ink: '#141414', 'ink-700': '#3b3b3b', 'ink-600': '#535353', 'ink-500': '#636363', 'ink-400': '#8a8a8a', flame: '#c2410c', 'flame-700': '#a3360a' };
let bad = 0;
for (const [g, gv] of Object.entries(grounds)) for (const [f, fv] of Object.entries(fgs)) {
  const c = contrast(fv, gv); const ok = c >= 4.5;
  if (!ok) bad++;
  console.log(`${ok ? 'ok ' : 'LOW'} ${f.padEnd(10)} on ${g.padEnd(8)} ${c.toFixed(2)}`);
}
console.log('white on flame', contrast('#ffffff', '#c2410c').toFixed(2), '| paper on ink', contrast('#fafafa', '#141414').toFixed(2), '| ink-300 on ink', contrast('#b5b5b5', '#141414').toFixed(2));
