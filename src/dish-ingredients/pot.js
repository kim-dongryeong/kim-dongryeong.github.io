// The pot drawing, the same one the app uses (js/ui.js there): layers are the ratio, height is how much there is.
const ORDER = ['protein', 'veg', 'carb', 'liquid', 'fat', 'sweet', 'salt', 'spice'];
const TOP = 30, BOTTOM = 104;
const seed = (n, k) => ((Math.sin(n * 12.9898 + k.length * 78.233) * 43758.5453) % 1 + 1) % 1;
function texture(k, a, b) {
  if (b - a < 7) return '';
  let out = '';
  for (let i = 0; i < 9; i++) {
    const x = (18 + seed(i, k) * 84).toFixed(1), y = (a + 4 + seed(i + 20, k) * Math.max(0, b - a - 7)).toFixed(1);
    if (k === 'protein') out += `<path d="M${x - 6} ${y}q6-3 12 0" stroke-opacity=".5" stroke-width="1.6"/>`;
    else if (k === 'veg') out += `<circle cx="${x}" cy="${y}" r="${(1.6 + seed(i + 5, k) * 1.6).toFixed(1)}" stroke-opacity=".55" stroke-width="1.3"/>`;
    else if (k === 'liquid') out += `<path d="M${x - 5} ${y}q2.5-2 5 0t5 0" stroke-opacity=".8" stroke-width="1.2"/>`;
  }
  return `<g fill="none" stroke="#fff" stroke-linecap="round">${out}</g>`;
}
/** `totals` is { group: grams }. Returns the svg and the middle of each layer, in percent of the height. */
export function pot(totals, { level = 1, ghost = null, id = 'p', steam = false } = {}) {
  const keys = ORDER.filter((k) => totals[k] > 0), sum = keys.reduce((s, k) => s + totals[k], 0);
  const inner = (BOTTOM - TOP) * Math.max(0, Math.min(1, level)), min = Math.min(2.4, inner / Math.max(1, keys.length)), spare = Math.max(0, inner - min * keys.length);
  let y = BOTTOM, layers = '';
  const at = {};
  keys.forEach((k, i) => {
    const y0 = y - min - spare * (totals[k] / sum);
    layers += `<path d="M8 ${y0.toFixed(2)}q14-1.6 28 0t28 0 28 0 28 0V${(y + 0.6).toFixed(2)}H8z" fill="var(--g-${k})"/>${texture(k, y0, y)}${i && inner > 2 ? `<path d="M8 ${y.toFixed(2)}q14-1.6 28 0t28 0 28 0 28 0" stroke="var(--pot-in)" stroke-width="${Math.min(1, inner / keys.length / 9).toFixed(2)}" fill="none"/>` : ''}`;
    at[k] = ((y0 + y) / 2 / 112) * 100;
    y = y0;
  });
  const body = 'M14 26H106V86a20 20 0 0 1-20 20H34A20 20 0 0 1 14 86z', line = BOTTOM - (BOTTOM - TOP) * (ghost ?? 1);
  return { at, svg: `<svg viewBox="0 0 120 112" aria-hidden="true"><defs><clipPath id="${id}"><path d="M17 28H103V86a17 17 0 0 1-17 17H34A17 17 0 0 1 17 86z"/></clipPath></defs>${steam ? '<g class="steam" fill="none" stroke="var(--line-2)" stroke-width="1.8" stroke-linecap="round"><path d="M44 16q-4-5 0-10"/><path d="M60 14q-4-5 0-10"/><path d="M76 16q-4-5 0-10"/></g>' : ''}<path d="M14 42H6a3 3 0 0 0-3 3v5a3 3 0 0 0 3 3h8M106 42h8a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-8" fill="none" stroke="var(--rim)" stroke-width="3.400" stroke-linejoin="round"/><path d="${body}" fill="var(--pot-in)"/><g clip-path="url(#${id})">${layers}${ghost != null ? `<path d="M10 ${line.toFixed(1)}H110" stroke="var(--rim)" stroke-width="1" stroke-dasharray="3 3"/>` : ''}</g><path d="${body}" fill="none" stroke="var(--pot-wall)" stroke-width="5"/><path d="${body}" fill="none" stroke="var(--pot-edge)" stroke-width=".9" transform="translate(-1.5 -1.2) scale(1.025)"/><path d="M10.500 26H109.500" stroke="var(--rim)" stroke-width="5" stroke-linecap="round"/></svg>` };
}

/** The kimchi stew from the app's example data: grams at 300 g of pork belly. */
export const STEW = [['pork', 'protein', 300], ['tofu', 'protein', 150], ['kimchi', 'veg', 280], ['onion', 'veg', 110], ['leek', 'veg', 45], ['garlic', 'veg', 12], ['water', 'liquid', 420], ['fish', 'salt', 9], ['chilli', 'spice', 8]];
export const MOST = 450;
export const totals = (f = 1, items = STEW) => items.reduce((t, [, g, n]) => ({ ...t, [g]: (t[g] ?? 0) + n * f }), {});
export const grams = (n) => (n < 10 ? Math.round(n * 10) / 10 : Math.round(n)).toLocaleString('en-US');
