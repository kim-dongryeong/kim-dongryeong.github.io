// Hand-made SVG artwork for the plant personality test: answer icons and the 8 result plants.
// Everything is plain SVG strings (no external images), so it can be inlined in HTML and drawn onto a canvas.
import type { TypeId } from './data';

const K = '#24352b'; // outline ink
const S = `stroke="${K}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
const wrap = (body: string, label = '') =>
  `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${body}</svg>`;

const ICON_BODIES: Record<string, string> = {
  map: `<path d="M10 16l14-5 16 5 14-5v37l-14 5-16-5-14 5z" fill="#cfe9d6" ${S}/><path d="M24 11v37M40 16v37" ${S} fill="none"/><path d="M44 24c0 5-5 10-5 10s-5-5-5-10a5 5 0 0 1 10 0z" fill="#ff7a6b" ${S}/>`,
  bed: `<rect x="8" y="30" width="48" height="16" rx="4" fill="#ffd9a8" ${S}/><path d="M8 46v6M56 46v6" ${S}/><rect x="12" y="22" width="14" height="10" rx="4" fill="#fff" ${S}/><path d="M28 30c4-6 22-6 28 0" fill="#9ec9ff" ${S}/><text x="44" y="20" font-size="12" font-weight="800" fill="${K}" font-family="sans-serif">z</text><text x="51" y="13" font-size="9" font-weight="800" fill="${K}" font-family="sans-serif">z</text>`,
  coffee: `<path d="M14 24h30v14a12 12 0 0 1-12 12h-6a12 12 0 0 1-12-12z" fill="#fff" ${S}/><path d="M44 28h4a6 6 0 0 1 0 12h-5" fill="none" ${S}/><path d="M16 30h26" stroke="#a8754a" stroke-width="5"/><path d="M24 10c-3 4 3 6 0 10M32 10c-3 4 3 6 0 10" fill="none" ${S}/><path d="M10 54h40" ${S}/>`,
  chat: `<path d="M8 14h34a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H22l-9 7v-7H8a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6z" fill="#ffe17a" ${S}/><path d="M50 26h6a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6h-3v6l-8-6H36" fill="#bfe3ff" ${S}/><circle cx="15" cy="26" r="2.5" fill="${K}"/><circle cx="25" cy="26" r="2.5" fill="${K}"/><circle cx="35" cy="26" r="2.5" fill="${K}"/>`,
  run: `<path d="M8 40c0-6 6-10 12-10h8l8-8h6l-4 14h14a6 6 0 0 1 6 6v4H8z" fill="#ff8a7a" ${S}/><path d="M8 50h50" ${S}/><path d="M22 36v6M30 36v6" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M2 22h10M4 30h6M0 14h8" ${S}/>`,
  people: `<circle cx="22" cy="22" r="8" fill="#ffd2b0" ${S}/><circle cx="42" cy="22" r="8" fill="#ffd2b0" ${S}/><path d="M8 52c0-10 6-16 14-16s14 6 14 16z" fill="#9ed6b4" ${S}/><path d="M28 52c0-10 6-16 14-16s14 6 14 16z" fill="#a9c8ff" ${S}/>`,
  house: `<path d="M10 30L32 12l22 18v22H10z" fill="#ffe4c2" ${S}/><path d="M6 32L32 10l26 22" fill="none" ${S}/><rect x="26" y="36" width="12" height="16" rx="2" fill="#ff9f7a" ${S}/><rect x="15" y="34" width="7" height="7" fill="#bfe3ff" ${S}/>`,
  clock: `<circle cx="32" cy="34" r="20" fill="#fff" ${S}/><path d="M32 22v12l8 5" fill="none" ${S}/><path d="M14 14l-6 6M50 14l6 6" ${S}/><circle cx="32" cy="34" r="20" fill="none" stroke="#7ac7a0" stroke-width="3" stroke-dasharray="4 8"/>`,
  list: `<rect x="12" y="8" width="40" height="50" rx="5" fill="#fff" ${S}/><rect x="22" y="4" width="20" height="8" rx="3" fill="#ffd27a" ${S}/><path d="M20 24l3 3 5-6M20 36l3 3 5-6M20 48l3 3 5-6" fill="none" stroke="#2f9e6a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 25h10M34 37h10M34 49h6" ${S}/>`,
  plane: `<path d="M6 36l50-22c4-2 7 2 4 5L34 44l-6 14-6-12-14-4z" fill="#bfe3ff" ${S}/><path d="M22 46l38-27" ${S}/><path d="M4 54c8 0 10-4 16-4" fill="none" ${S} stroke-dasharray="2 6"/>`,
  candle: `<rect x="20" y="30" width="24" height="26" rx="4" fill="#d9c8ff" ${S}/><path d="M32 30v-6" ${S}/><path d="M32 8c-6 8-5 14 0 14s6-6 0-14z" fill="#ffc847" ${S}/><path d="M24 40h16" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M8 18l4 2M56 18l-4 2M12 8l3 4M52 8l-3 4" ${S}/>`,
  heart: `<path d="M32 54S8 40 8 24a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 16-24 30-24 30z" fill="#ff8fa3" ${S}/><path d="M18 22a6 6 0 0 1 6-5" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  mic: `<rect x="22" y="6" width="20" height="32" rx="10" fill="#ffb27a" ${S}/><path d="M14 30a18 18 0 0 0 36 0" fill="none" ${S}/><path d="M32 48v10M22 58h20" ${S}/><path d="M28 14v10" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  bulb: `<path d="M32 6a18 18 0 0 0-10 33v7h20v-7A18 18 0 0 0 32 6z" fill="#ffe17a" ${S}/><path d="M24 52h16M27 58h10" ${S}/><path d="M26 20a8 8 0 0 1 6-5" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  pen: `<rect x="10" y="10" width="34" height="44" rx="4" fill="#fff" ${S}/><path d="M18 22h18M18 30h18M18 38h10" ${S}/><path d="M54 14l4 4-20 20-7 3 3-7z" fill="#7ac7a0" ${S}/>`,
  rocket: `<path d="M32 4c10 8 14 20 10 36H22C18 24 22 12 32 4z" fill="#fff" ${S}/><circle cx="32" cy="22" r="5" fill="#9ec9ff" ${S}/><path d="M22 32l-8 10v6l8-4M42 32l8 10v6l-8-4" fill="#ff8a7a" ${S}/><path d="M26 44c0 8 6 14 6 14s6-6 6-14" fill="#ffc847" ${S}/>`,
  repeat: `<path d="M12 28a20 20 0 0 1 34-12l6 6" fill="none" ${S}/><path d="M52 12v10H42" fill="none" ${S}/><path d="M52 36a20 20 0 0 1-34 12l-6-6" fill="none" ${S}/><path d="M12 52V42h10" fill="none" ${S}/><circle cx="32" cy="32" r="6" fill="#ffb27a" ${S}/>`,
  eye: `<path d="M4 32s10-18 28-18 28 18 28 18-10 18-28 18S4 32 4 32z" fill="#fff" ${S}/><circle cx="32" cy="32" r="10" fill="#7ac7a0" ${S}/><circle cx="32" cy="32" r="4" fill="${K}"/><circle cx="35" cy="29" r="2" fill="#fff"/>`,
  stack: `<rect x="10" y="40" width="44" height="12" rx="3" fill="#ff9f7a" ${S}/><rect x="14" y="28" width="38" height="12" rx="3" fill="#ffe17a" ${S}/><rect x="8" y="16" width="40" height="12" rx="3" fill="#a9c8ff" ${S}/><rect x="16" y="4" width="32" height="12" rx="3" fill="#cfe9d6" ${S}/>`,
  phone: `<rect x="18" y="4" width="28" height="56" rx="6" fill="#d9c8ff" ${S}/><rect x="22" y="12" width="20" height="34" rx="2" fill="#fff" ${S}/><circle cx="32" cy="52" r="2.5" fill="${K}"/><path d="M27 24h10M27 31h6" stroke="#9e8bd6" stroke-width="3" stroke-linecap="round"/>`,
  bike: `<circle cx="16" cy="42" r="11" fill="#fff" ${S}/><circle cx="48" cy="42" r="11" fill="#fff" ${S}/><path d="M16 42l10-18h16l6 18M26 24l8 18h14M22 18h10M40 18h6" fill="none" ${S}/><path d="M26 24l-4-6" ${S}/>`,
  cake: `<path d="M10 34h44v20H10z" fill="#ffe4c2" ${S}/><path d="M10 34c4 6 8 6 11 0 3 6 8 6 11 0 3 6 8 6 11 0 3 6 8 6 11 0" fill="#ff8fa3" ${S}/><path d="M32 34V20" ${S}/><path d="M32 8c-4 5-3 9 0 9s4-4 0-9z" fill="#ffc847" ${S}/><path d="M6 54h52" ${S}/>`,
  headphones: `<path d="M10 40v-8a22 22 0 0 1 44 0v8" fill="none" ${S}/><rect x="6" y="36" width="12" height="20" rx="5" fill="#7ac7a0" ${S}/><rect x="46" y="36" width="12" height="20" rx="5" fill="#7ac7a0" ${S}/><path d="M28 46l4-4 4 4M32 42v10" stroke="#ff8a7a" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  box: `<rect x="10" y="20" width="44" height="34" rx="3" fill="#fff" ${S}/><path d="M10 20l8-10h28l8 10" fill="#efe6d6" ${S}/><path d="M24 34h16" ${S}/>`,
  star: `<path d="M32 6l7 15 16 2-12 11 3 16-14-8-14 8 3-16L9 23l16-2z" fill="#ffd34d" ${S}/><circle cx="52" cy="52" r="5" fill="#ff8fa3" ${S}/><circle cx="12" cy="52" r="4" fill="#9ec9ff" ${S}/>`,
  paint: `<path d="M32 6C16 6 6 18 6 30c0 14 12 24 22 24 6 0 6-6 2-9-3-3-1-8 4-8h8c10 0 16-6 16-14C58 14 46 6 32 6z" fill="#fff4dc" ${S}/><circle cx="20" cy="26" r="4" fill="#ff8a7a"/><circle cx="30" cy="17" r="4" fill="#ffc847"/><circle cx="42" cy="19" r="4" fill="#7ac7a0"/><circle cx="48" cy="30" r="4" fill="#9ec9ff"/>`,
  key: `<circle cx="20" cy="32" r="12" fill="#ffd34d" ${S}/><circle cx="20" cy="32" r="4" fill="#fff" ${S}/><path d="M32 32h26M48 32v8M56 32v6" fill="none" ${S}/>`,
  pizza: `<path d="M8 14c16-8 32-8 48 0L32 58z" fill="#ffd27a" ${S}/><path d="M8 14c16-8 32-8 48 0" fill="none" stroke="#e0a060" stroke-width="6" stroke-linecap="round"/><circle cx="26" cy="24" r="4" fill="#ff6b5b" ${S}/><circle cx="38" cy="30" r="4" fill="#ff6b5b" ${S}/><circle cx="31" cy="42" r="3.5" fill="#ff6b5b" ${S}/>`,
  link: `<rect x="6" y="22" width="28" height="20" rx="10" fill="none" ${S}/><rect x="30" y="22" width="28" height="20" rx="10" fill="none" stroke="#2f9e6a" stroke-width="3"/><path d="M22 32h20" ${S}/>`,
  train: `<rect x="14" y="6" width="36" height="42" rx="8" fill="#9ec9ff" ${S}/><rect x="20" y="14" width="24" height="14" rx="3" fill="#fff" ${S}/><circle cx="22" cy="38" r="3" fill="${K}"/><circle cx="42" cy="38" r="3" fill="${K}"/><path d="M20 48l-6 10M44 48l6 10M16 56h32" ${S}/>`,
  check: `<circle cx="32" cy="32" r="24" fill="#9ed6b4" ${S}/><path d="M20 33l8 8 16-17" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  moon: `<path d="M40 8a24 24 0 1 0 16 36A20 20 0 0 1 40 8z" fill="#ffe17a" ${S}/><circle cx="14" cy="14" r="2" fill="${K}"/><path d="M50 14l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#fff" ${S}/>`,
  frame: `<rect x="8" y="10" width="48" height="40" rx="3" fill="#fff4dc" ${S}/><rect x="14" y="16" width="36" height="28" fill="#cfe9d6" ${S}/><path d="M14 40l10-10 8 8 6-6 12 10" fill="#7ac7a0" ${S}/><circle cx="40" cy="24" r="3" fill="#ffc847"/><path d="M20 58h24" ${S}/>`,
  camera: `<rect x="6" y="18" width="52" height="36" rx="6" fill="#ff9f7a" ${S}/><path d="M22 18l4-8h12l4 8" fill="#fff" ${S}/><circle cx="32" cy="36" r="11" fill="#fff" ${S}/><circle cx="32" cy="36" r="5" fill="#9ec9ff" ${S}/><circle cx="49" cy="26" r="2.5" fill="#fff"/>`,
  edge: `<circle cx="14" cy="24" r="6" fill="#e8e3da" stroke="#b9b2a5" stroke-width="2"/><circle cx="30" cy="24" r="6" fill="#e8e3da" stroke="#b9b2a5" stroke-width="2"/><path d="M6 48c0-8 4-14 8-14s8 6 8 14M22 48c0-8 4-14 8-14s8 6 8 14" fill="#e8e3da" stroke="#b9b2a5" stroke-width="2"/><circle cx="50" cy="24" r="7" fill="#ffd2b0" ${S}/><path d="M38 52c0-10 5-16 12-16s12 6 12 16z" fill="#7ac7a0" ${S}/><path d="M47 25q3 3 6 0" fill="none" stroke="${K}" stroke-width="2" stroke-linecap="round"/>`,
  flag: `<path d="M16 58V6" ${S}/><path d="M16 8h34l-8 10 8 10H16" fill="#ff8a7a" ${S}/><circle cx="16" cy="58" r="2" fill="${K}"/>`,
  mountain: `<path d="M2 54l20-32 12 18 8-10 20 24z" fill="#9ed6b4" ${S}/><path d="M16 32l6-10 6 9-6-2z" fill="#fff" ${S}/><circle cx="48" cy="14" r="7" fill="#ffd34d" ${S}/>`,
  leaf: `<path d="M12 52C10 28 26 10 54 10c0 28-16 44-42 42z" fill="#9ed6b4" ${S}/><path d="M12 52L40 24M24 40h10M30 34v-10" fill="none" ${S}/>`,
  trophy: `<path d="M18 8h28v14a14 14 0 0 1-28 0z" fill="#ffd34d" ${S}/><path d="M18 14H8c0 10 6 14 12 14M46 14h10c0 10-6 14-12 14" fill="none" ${S}/><path d="M32 36v10M22 56h20l-2-10H24z" fill="#ffe9a8" ${S}/><path d="M26 14v8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
};

export function icon(key: string): string {
  if (key.startsWith('swatch:')) {
    const c = key.slice(7);
    return wrap(`<path d="M32 6c14 0 26 10 26 24 0 12-10 18-18 18h-4c-4 0-6 3-4 6 3 4 0 8-6 8C14 62 6 48 6 32 6 18 18 6 32 6z" fill="${c}" ${S}/><circle cx="20" cy="22" r="5" fill="#fff" opacity=".7"/>`);
  }
  return wrap(ICON_BODIES[key] ?? ICON_BODIES.leaf);
}

/* ---------------- result plants ---------------- */
// Each plant: viewBox 0 0 200 220, pot at the bottom with a little face. `bg` draws a soft blob behind (off for small use).

const face = (cx: number, cy: number, blush = '#ff9aa8') => `
  <g class="face">
    <ellipse cx="${cx - 14}" cy="${cy}" rx="3.6" ry="4.6" fill="${K}"/><ellipse cx="${cx + 14}" cy="${cy}" rx="3.6" ry="4.6" fill="${K}"/>
    <circle cx="${cx - 13}" cy="${cy - 1.6}" r="1.3" fill="#fff"/><circle cx="${cx + 15}" cy="${cy - 1.6}" r="1.3" fill="#fff"/>
    <path d="M${cx - 5} ${cy + 6} q5 5 10 0" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="${cx - 24}" cy="${cy + 8}" rx="6" ry="3.5" fill="${blush}" opacity=".7"/><ellipse cx="${cx + 24}" cy="${cy + 8}" rx="6" ry="3.5" fill="${blush}" opacity=".7"/>
  </g>`;

const pot = (fill: string, rim: string, shape: 'round' | 'tapered' | 'box' = 'tapered') => {
  const body = shape === 'round'
    ? `<path d="M52 150h96l-6 44a14 14 0 0 1-14 12H72a14 14 0 0 1-14-12z" fill="${fill}" stroke="${K}" stroke-width="4" stroke-linejoin="round"/>`
    : shape === 'box'
      ? `<path d="M50 150h100v48a8 8 0 0 1-8 8H58a8 8 0 0 1-8-8z" fill="${fill}" stroke="${K}" stroke-width="4" stroke-linejoin="round"/>`
      : `<path d="M54 150h92l-10 56H64z" fill="${fill}" stroke="${K}" stroke-width="4" stroke-linejoin="round"/>`;
  return `${body}<rect x="44" y="138" width="112" height="18" rx="7" fill="${rim}" stroke="${K}" stroke-width="4"/>${face(100, 178)}`;
};

const leafPath = (x: number, y: number, len: number, ang: number, w: number, fill: string, vein = true) => {
  const g = `<g transform="translate(${x} ${y}) rotate(${ang})"><path d="M0 0 C ${w} ${-len * 0.3}, ${w} ${-len * 0.75}, 0 ${-len} C ${-w} ${-len * 0.75}, ${-w} ${-len * 0.3}, 0 0z" fill="${fill}" stroke="${K}" stroke-width="3.5" stroke-linejoin="round"/>${vein ? `<path d="M0 -4 V ${-len + 8}" stroke="${K}" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>` : ''}</g>`;
  return g;
};

const PLANTS: Record<TypeId, string> = {
  monstera: (() => {
    const lf = (x: number, y: number, ang: number, s: number, c: string) => `
      <g transform="translate(${x} ${y}) rotate(${ang}) scale(${s})">
        <path d="M0 0 C 40 -10, 52 -50, 30 -78 C 14 -96, -14 -96, -30 -78 C -52 -50, -40 -10, 0 0z" fill="${c}" stroke="${K}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M0 -4 V -84" stroke="${K}" stroke-width="2.6" opacity=".5"/>
        <path d="M44 -42 l-22 -2 M40 -64 l-22 6 M-44 -42 l22 -2 M-40 -64 l22 6" stroke="${K}" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="14" cy="-30" rx="5" ry="3" fill="#fffaf0" stroke="${K}" stroke-width="2.5"/><ellipse cx="-14" cy="-52" rx="5" ry="3" fill="#fffaf0" stroke="${K}" stroke-width="2.5"/>
      </g>`;
    return `<path d="M100 140 C 98 110, 80 96, 64 86 M100 140 C 104 104, 128 92, 142 80 M100 140 V 70" stroke="#2c6e48" stroke-width="5" fill="none" stroke-linecap="round"/>
      ${lf(64, 92, -38, 0.78, '#3fa36b')}${lf(140, 86, 36, 0.8, '#4cb87a')}${lf(100, 76, 0, 0.72, '#2f8e5a')}
      ${pot('#f2c9a8', '#e8b48e', 'tapered')}`;
  })(),
  cactus: `
      <path d="M78 140 V 64 a22 22 0 0 1 44 0 V 140z" fill="#6fbf73" stroke="${K}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M78 104 h-14 a12 12 0 0 1-12-12 v-18 a8 8 0 0 1 16 0 v14 h10" fill="#6fbf73" stroke="${K}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M122 90 h14 a12 12 0 0 0 12-12 v-14 a8 8 0 0 0-16 0 v10 h-10" fill="#6fbf73" stroke="${K}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M92 60 v70 M108 60 v70" stroke="#4a9a52" stroke-width="3" stroke-linecap="round"/>
      <g stroke="${K}" stroke-width="2.4" stroke-linecap="round"><path d="M84 76 l-5 -3 M116 72 l5 -3 M86 112 l-5 2 M114 118 l5 2 M100 50 v-6 M58 70 l-4 -3 M142 60 l4 -3"/></g>
      <g transform="translate(100 38)"><circle r="7" fill="#ff8fb1" stroke="${K}" stroke-width="3"/><circle cx="-9" cy="-3" r="6" fill="#ffb3c9" stroke="${K}" stroke-width="3"/><circle cx="9" cy="-3" r="6" fill="#ffb3c9" stroke="${K}" stroke-width="3"/><circle r="3.5" fill="#ffd34d"/></g>
      ${pot('#e7a96f', '#d9925a', 'round')}`,
  sunflower: (() => {
    const petals = Array.from({ length: 14 }, (_, i) => `<ellipse cx="0" cy="-30" rx="9" ry="18" transform="rotate(${i * (360 / 14)})" fill="#ffcc2e" stroke="${K}" stroke-width="3"/>`).join('');
    return `<path d="M100 140 V 74" stroke="#3f8f4a" stroke-width="6" stroke-linecap="round"/>
      ${leafPath(100, 124, 40, -62, 14, '#6cbf5d')}${leafPath(100, 108, 36, 58, 13, '#5bb04f')}
      <g transform="translate(100 62)">${petals}<circle r="22" fill="#8a5a2b" stroke="${K}" stroke-width="3.5"/>
      <g fill="#5e3a19">${Array.from({ length: 9 }, (_, i) => `<circle cx="${Math.cos(i * 0.7) * (6 + (i % 3) * 4)}" cy="${Math.sin(i * 0.7) * (6 + (i % 3) * 4)}" r="2"/>`).join('')}</g></g>
      ${pot('#6aa9e8', '#5596d6', 'tapered')}`;
  })(),
  fern: (() => {
    const frond = (ang: number, len: number, c: string) => {
      const pinnae = Array.from({ length: 7 }, (_, i) => {
        const y = -14 - i * (len / 8);
        const s = 1 - i * 0.11;
        return `<ellipse cx="${9 * s}" cy="${y}" rx="${10 * s}" ry="${4.2 * s}" transform="rotate(-25 0 ${y})" fill="${c}" stroke="${K}" stroke-width="2.4"/><ellipse cx="${-9 * s}" cy="${y}" rx="${10 * s}" ry="${4.2 * s}" transform="rotate(25 0 ${y})" fill="${c}" stroke="${K}" stroke-width="2.4"/>`;
      }).join('');
      return `<g transform="translate(100 142) rotate(${ang})"><path d="M0 0 V ${-len}" stroke="#2f6d52" stroke-width="3.5" stroke-linecap="round"/>${pinnae}</g>`;
    };
    return `${frond(-62, 84, '#5fb38d')}${frond(62, 84, '#5fb38d')}${frond(-34, 98, '#4fa47e')}${frond(34, 98, '#4fa47e')}${frond(0, 108, '#62bd93')}
      ${pot('#f4efe6', '#e4dccd', 'round')}`;
  })(),
  olive: (() => {
    const leaves = [
      [74, 68, -60], [70, 84, -100], [82, 52, -20], [126, 64, 60], [130, 80, 100], [118, 50, 20], [100, 40, 0], [92, 60, -40], [110, 72, 40], [86, 92, -120], [116, 94, 120],
    ].map(([x, y, a]) => leafPath(x, y, 24, a, 7, '#8fae5a', false)).join('');
    return `<path d="M100 140 C 96 120, 104 110, 98 92 C 94 80, 84 74, 80 64 M98 98 C 110 88, 120 80, 122 70 M100 92 V 50" stroke="#7a5b3a" stroke-width="6" fill="none" stroke-linecap="round"/>
      ${leaves}
      <ellipse cx="84" cy="76" rx="5" ry="6.5" fill="#3d4a2a" stroke="${K}" stroke-width="2"/><ellipse cx="120" cy="84" rx="5" ry="6.5" fill="#566b2a" stroke="${K}" stroke-width="2"/><ellipse cx="106" cy="56" rx="5" ry="6.5" fill="#3d4a2a" stroke="${K}" stroke-width="2"/>
      ${pot('#d9d3c4', '#c6bfae', 'box')}`;
  })(),
  succulent: (() => {
    const ring = (n: number, r: number, len: number, w: number, c: string, rot: number) =>
      Array.from({ length: n }, (_, i) => `<g transform="translate(100 120) rotate(${rot + i * (360 / n)}) translate(0 ${-r})"><path d="M0 0 C ${w} ${-len * 0.4}, ${w * 0.6} ${-len}, 0 ${-len} C ${-w * 0.6} ${-len}, ${-w} ${-len * 0.4}, 0 0z" fill="${c}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/></g>`).join('');
    return `<g transform="translate(0 0) scale(1 0.62) translate(0 73)">${ring(9, 8, 46, 18, '#9fd3b0', 0)}${ring(8, 4, 34, 15, '#b6e0c0', 22)}${ring(6, 0, 22, 12, '#cfeccf', 10)}</g>
      <ellipse cx="100" cy="118" rx="54" ry="5" fill="#ff9aa8" opacity=".0"/>
      <g fill="#ff9aa8" opacity=".8"><circle cx="58" cy="118" r="3"/><circle cx="142" cy="116" r="3"/><circle cx="100" cy="88" r="3"/></g>
      ${pot('#ffc7cf', '#ffb0bc', 'round')}`;
  })(),
  lavender: (() => {
    const spike = (x: number, top: number, lean: number) => {
      const buds = Array.from({ length: 7 }, (_, i) => `<ellipse cx="${x + lean * (1 - i / 7) + (i % 2 ? 4 : -4)}" cy="${top + i * 8}" rx="5" ry="6.5" fill="${i % 2 ? '#9a7be0' : '#b49cf0'}" stroke="${K}" stroke-width="2.4"/>`).join('');
      return `<path d="M100 140 Q ${x} 110 ${x + lean * 0.2} ${top + 50}" stroke="#5f8f5a" stroke-width="4" fill="none" stroke-linecap="round"/>${buds}`;
    };
    return `${spike(70, 52, -4)}${spike(130, 52, 4)}${spike(86, 36, -2)}${spike(114, 36, 2)}${spike(100, 24, 0)}
      ${leafPath(92, 140, 30, -30, 5, '#84b37e', false)}${leafPath(108, 140, 30, 30, 5, '#84b37e', false)}
      ${pot('#f3ead8', '#e6dac2', 'tapered')}`;
  })(),
  ivy: (() => {
    const heart = (x: number, y: number, r: number, c: string) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 10 C -14 0, -14 -12, -6 -14 C -2 -15, 0 -12, 0 -9 C 0 -12, 2 -15, 6 -14 C 14 -12, 14 0, 0 10z" fill="${c}" stroke="${K}" stroke-width="2.8" stroke-linejoin="round" transform="scale(1.3)"/></g>`;
    const vine = (pts: [number, number, number][], c: string) => pts.map(([x, y, r]) => heart(x, y, r, c)).join('');
    return `<path d="M60 146 C 40 160, 36 190, 30 214 M140 146 C 162 160, 166 186, 172 212 M100 140 C 92 110, 70 96, 74 66 M100 140 C 110 112, 132 100, 128 72" stroke="#3c7a4e" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      ${vine([[74, 66, -10], [82, 92, 30], [70, 112, -40], [128, 72, 10], [118, 98, -30], [132, 116, 40], [100, 100, 0]], '#5daa6e')}
      ${pot('#a9cbe8', '#93bbe0', 'round')}
      ${vine([[42, 168, -20], [34, 194, 20], [160, 166, 20], [168, 192, -20]], '#4c9a60')}`;
  })(),
};

export function plant(id: TypeId, opts: { bg?: string; label?: string } = {}): string {
  const blob = opts.bg
    ? `<path d="M100 18c44 0 86 30 86 92s-38 104-86 104S14 172 14 110 56 18 100 18z" fill="${opts.bg}"/>`
    : '';
  const label = opts.label ? `role="img" aria-label="${opts.label}"` : 'aria-hidden="true"';
  return `<svg viewBox="0 0 200 220" xmlns="http://www.w3.org/2000/svg" ${label}>${blob}${PLANTS[id]}</svg>`;
}

/** A sprout used on the intro screen. */
export const sprout = () => `<svg viewBox="0 0 200 220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M100 140 V 92" stroke="#2c6e48" stroke-width="6" stroke-linecap="round"/>
  ${leafPath(100, 100, 52, -58, 20, '#5cc08a')}${leafPath(100, 96, 46, 54, 18, '#4cb07b')}
  ${pot('#f6c6a2', '#eeb48b', 'tapered')}</svg>`;
