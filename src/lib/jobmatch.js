// Job-posting keyword match. Runs entirely in the browser.
// Extracts the terms a posting emphasises and checks which appear in the résumé.

const STOP = new Set(`a about above across after again against all also am an and any are aren as at be because been before being below between both but by can cannot could did do does doing down during each either else ever every few for from further get gets getting give given go going got had has have having he her here hers herself him himself his how i if in into is it its itself just less let like likely made make makes making many may me might more most much must my myself need needs no nor not now of off often on once one only or other others our ours ourselves out over own per plus rather really same shall she should since so some such than that the their theirs them themselves then there these they this those though through thus to too toward under until up upon us use used uses using very via was we well were what whatever when where whether which while who whom whose why will with within without would yet you your yours yourself yourselves
ability able across actively additional advantage applicants apply applying approach area areas around based benefits best bonus build building candidate candidates career challenges closely collaborate collaborative company competitive comfortable confident contribute contributing create creating culture day days deep deliver delivering demonstrated desire develop developing different diverse drive driven duties easy effective effectively employer employment encouraged ensure environment equal etc excellent excited exciting expect expected experience experienced expertise familiar familiarity fast field first focus focused full fun gender good great grow growing growth help helping high highly hire hiring ideal identify impact important include includes including individual join joining key knowledge large lead leading learn learning level life looking love manage managing meet member members mission months more new nice number offer offers office opportunity opportunities orientation organization others outstanding paid part people perks plus position positive preferred previous problem problems process product products professional proficiency proficient program programs proven provide providing qualifications qualified quality race range related relevant remote report reporting required requirements responsibilities responsible results role roles salary self sexual skill skills small solid solutions someone start status strong success successful support supporting take team teams things time today tools track understand understanding unique values variety want way ways week what who wide willing work working world year years`.split(/\s+/));

const tokenize = (text) =>
  (String(text).match(/[A-Za-z][A-Za-z0-9+#.\-/]*[A-Za-z0-9+#]|[A-Za-z]/g) || []).map((t) => t.replace(/[.\-/]+$/, ''));

const norm = (s) => s.toLowerCase();

/** Extract up to `max` weighted keywords/phrases from a job posting. */
export function extractKeywords(text, max = 24) {
  if (!text?.trim()) return [];
  const tokens = tokenize(text);
  const counts = new Map();
  const caps = new Map();
  const bump = (k, w = 1) => counts.set(k, (counts.get(k) || 0) + w);

  for (let i = 0; i < tokens.length; i++) {
    const raw = tokens[i];
    const t = norm(raw);
    if (t.length < 2 || STOP.has(t) || /^\d+$/.test(t)) continue;
    // Tech-ish tokens (C++, Node.js, CI/CD, ALL CAPS, CamelCase) are strong signals
    const techy = /[+#./]|\d/.test(raw) || /^[A-Z]{2,}$/.test(raw) || /[a-z][A-Z]/.test(raw);
    const capitalised = /^[A-Z]/.test(raw) && i > 0 && !/[.!?:]$/.test(tokens[i - 1]);
    if (t.length >= 3 || techy) bump(t, techy ? 2 : 1);
    if (techy || capitalised) caps.set(t, raw);
    const next = tokens[i + 1];
    if (next) {
      const n = norm(next);
      if (!STOP.has(n) && n.length >= 3 && t.length >= 3 && !/^\d+$/.test(n)) bump(`${t} ${n}`, 1.2);
    }
  }

  const scored = [...counts.entries()]
    .filter(([k, c]) => (k.includes(' ') ? c >= 2.4 : c >= 2 || caps.has(k)))
    .map(([k, c]) => ({ term: k, display: caps.get(k) || k, score: c + (caps.has(k) ? 1.5 : 0) + (k.includes(' ') ? 0.5 : 0) }))
    .sort((a, b) => b.score - a.score);

  // Drop single words already covered by a chosen phrase
  const out = [];
  for (const s of scored) {
    if (out.length >= max) break;
    if (!s.term.includes(' ') && out.some((o) => o.term.includes(' ') && o.term.split(' ').includes(s.term))) continue;
    out.push(s);
  }
  return out;
}

/** Compare a posting against résumé text. */
export function matchKeywords(jobText, resumeText) {
  const kws = extractKeywords(jobText);
  const hay = ` ${norm(resumeText).replace(/[^a-z0-9+#./\s-]/g, ' ').replace(/\s+/g, ' ')} `;
  const has = (term) => {
    const variants = [term, term.replace(/s$/, ''), `${term}s`];
    return variants.some((v) => hay.includes(` ${v} `) || hay.includes(` ${v}.`) || hay.includes(` ${v},`));
  };
  const matched = [];
  const missing = [];
  for (const k of kws) (has(k.term) ? matched : missing).push(k);
  const total = matched.reduce((a, k) => a + k.score, 0) + missing.reduce((a, k) => a + k.score, 0);
  const score = total ? Math.round((matched.reduce((a, k) => a + k.score, 0) / total) * 100) : 0;
  return { score, matched, missing, count: kws.length };
}
