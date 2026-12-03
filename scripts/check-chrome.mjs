import { contrast } from '../src/lib/theme.js';
const grounds = { paper: '#f6f4ef', paper50: '#fbfaf7', paper200: '#ece8df', white: '#ffffff', flame50: '#fdf3ee' };
const fgs = { ink: '#16140f', 'ink-700': '#3d3830', 'ink-600': '#57514a', 'ink-500': '#6b645a', 'ink-400': '#8f877b', flame: '#c2410c', 'flame-700': '#a3360a' };
let bad = 0;
for (const [g, gv] of Object.entries(grounds)) for (const [f, fv] of Object.entries(fgs)) {
  const c = contrast(fv, gv); const ok = c >= 4.5;
  if (!ok) bad++;
  console.log(`${ok ? 'ok ' : 'LOW'} ${f.padEnd(10)} on ${g.padEnd(8)} ${c.toFixed(2)}`);
}
console.log('white on flame', contrast('#ffffff', '#c2410c').toFixed(2), '| paper on ink', contrast('#fbfaf7', '#16140f').toFixed(2), '| ink-300 on ink', contrast('#b9b1a4', '#16140f').toFixed(2));
