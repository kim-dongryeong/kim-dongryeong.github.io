// Food & drink illustrations for the table-order demo, drawn as inline SVG (no image files).
import type { Art } from './menu';

const O = '#3a2a20';
const st = (w = 2.6) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return `#${[f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

const hotCup = (color: string, accent: string) => `
  <ellipse cx="60" cy="96" rx="40" ry="9" fill="#fff" ${st()}/>
  <path d="M28 54h58l-5 30a12 12 0 0 1-12 10H45a12 12 0 0 1-12-10z" fill="#fffdf8" ${st()}/>
  <path d="M86 60c12 0 13 18 0 18" fill="none" ${st(3)}/>
  <ellipse cx="57" cy="54" rx="29" ry="8" fill="${color}" ${st()}/>
  <path d="M57 50c-3-4-10-2-8 2s8 4 8 4 7-.4 8-4-5-6-8-2z" fill="${accent}"/>
  <path d="M46 40c-4-6 4-8 0-14M58 38c-4-6 4-8 0-14M70 40c-4-6 4-8 0-14" fill="none" stroke="${O}" stroke-width="2.2" stroke-linecap="round" opacity=".35"/>`;

const icedGlass = (color: string, accent: string, kind: 'coffee' | 'latte' | 'cream' | 'fruit') => {
  const top = kind === 'cream' ? 42 : 36;
  let layers = `<path d="M37 ${top}h46l-5 52a8 8 0 0 1-8 7H50a8 8 0 0 1-8-7z" fill="${color}"/>`;
  if (kind === 'latte') layers = `<path d="M37 36h46l-2 22H39z" fill="#fbf4ea"/><path d="M39 58h42l-3 30a8 8 0 0 1-8 7H50a8 8 0 0 1-8-7z" fill="${color}"/><path d="M39 58c8 4 14-4 22 0s14-4 20 0" fill="none" stroke="${shade(color, 0.12)}" stroke-width="3"/>`;
  if (kind === 'cream') layers += `<path d="M36 32c4-8 44-8 48 0l-1 12H37z" fill="${accent}" ${st(2.2)}/><path d="M44 30c4-4 8 0 12-3s8 2 12-1" fill="none" stroke="${O}" stroke-width="1.6" opacity=".3"/>`;
  const fruit = kind === 'fruit'
    ? `<circle cx="80" cy="30" r="13" fill="${accent}" ${st()}/><circle cx="80" cy="30" r="9" fill="${shade(accent, 0.25)}"/><path d="M80 21v18M71 30h18M74 24l12 12M86 24L74 36" stroke="${shade(accent, 0.4)}" stroke-width="1.4"/>
       <circle cx="52" cy="62" r="3.5" fill="${accent}" opacity=".8"/><circle cx="64" cy="76" r="3" fill="${accent}" opacity=".8"/><circle cx="56" cy="84" r="2.5" fill="#fff" opacity=".8"/><circle cx="68" cy="56" r="2" fill="#fff" opacity=".8"/>`
    : '';
  const ice = kind === 'cream' ? '' : `<rect x="44" y="40" width="14" height="13" rx="3" fill="#fff" opacity=".55" transform="rotate(-12 51 46)"/><rect x="60" y="44" width="13" height="12" rx="3" fill="#fff" opacity=".5" transform="rotate(10 66 50)"/>`;
  return `
  <ellipse cx="60" cy="100" rx="30" ry="5" fill="${O}" opacity=".1"/>
  ${kind === 'cream' ? '' : `<path d="M70 12l-6 40" stroke="#ff7b6b" stroke-width="5" stroke-linecap="round"/><path d="M70 12l-6 40" stroke="${O}" stroke-width="1.4" opacity=".25"/>`}
  ${layers}${ice}
  <path d="M34 30h52l-6 58a10 10 0 0 1-10 9H50a10 10 0 0 1-10-9z" fill="none" ${st()}/>
  <path d="M42 38l4 48" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>
  ${fruit}`;
};

const teaCup = (color: string, accent: string) => `
  <ellipse cx="60" cy="98" rx="38" ry="8" fill="#fff" ${st()}/>
  <path d="M26 56h62c0 22-12 38-31 38S26 78 26 56z" fill="#fff" fill-opacity=".9" ${st()}/>
  <path d="M30 62h54c-2 16-12 27-27 27S32 78 30 62z" fill="${color}" opacity=".85"/>
  <path d="M88 62c12-2 14 16 0 18" fill="none" ${st(3)}/>
  <ellipse cx="57" cy="56" rx="31" ry="6" fill="${shade(color, 0.08)}" ${st()}/>
  <circle cx="66" cy="55" r="7" fill="${accent}" ${st(2)}/><circle cx="66" cy="55" r="4" fill="${shade(accent, 0.2)}"/>
  <path d="M40 46c-3-5 3-7 0-12M54 44c-3-5 3-7 0-12" fill="none" stroke="${O}" stroke-width="2" stroke-linecap="round" opacity=".3"/>
  <path d="M84 30v24" stroke="${O}" stroke-width="1.5"/><rect x="78" y="22" width="12" height="10" rx="2" fill="#ffd56b" ${st(2)}/>`;

const ART: Record<Art['kind'], (a: Art) => string> = {
  latte: (a) => hotCup(a.color!, a.accent!),
  iced: (a) => icedGlass(a.color!, a.accent!, a.glass ?? 'latte'),
  tea: (a) => teaCup(a.color!, a.accent!),
  toast: () => `
    <ellipse cx="60" cy="96" rx="44" ry="10" fill="#fff" ${st()}/>
    <path d="M24 84c-6-30 2-56 22-58 6-8 22-8 28 0 20 2 28 28 22 58z" fill="#e7b273" ${st()}/>
    <path d="M30 80c-4-24 2-46 18-48 6-6 18-6 24 0 16 2 22 24 18 48z" fill="#f6dcae"/>
    <circle cx="46" cy="52" r="9" fill="#fffaf0" ${st(2)}/><circle cx="68" cy="48" r="8" fill="#fffaf0" ${st(2)}/><circle cx="60" cy="68" r="10" fill="#fffaf0" ${st(2)}/>
    <path d="M36 44c10 4 6 14 18 16s8 14 22 10" fill="none" stroke="#f2a72e" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M74 64l5-3 2 5-5 2zM42 70l5-1 1 5-5 1zM78 44l4-2 2 4-4 2z" fill="#a8693a" ${st(1.4)}/>`,
  pancake: () => `
    <ellipse cx="60" cy="98" rx="46" ry="10" fill="#fff" ${st()}/>
    ${[0, 1, 2].map((i) => `<path d="M24 ${86 - i * 16}c0-8 16-12 36-12s36 4 36 12v6c0 6-16 10-36 10s-36-4-36-10z" fill="#f3c27a" ${st()}/><path d="M26 ${88 - i * 16}c6 4 18 6 34 6s28-2 34-6" fill="none" stroke="#d99a4c" stroke-width="2.4"/>`).join('')}
    <ellipse cx="60" cy="42" rx="36" ry="9" fill="#f8d496" ${st()}/>
    <path d="M38 40c6 4 14 4 22 2s16-4 22 0c0 6-4 14-6 12s-2-8-6-6-2 14-6 14-2-10-6-10-4 6-8 6-6-12-12-18z" fill="#b8641f" opacity=".85"/>
    <rect x="52" y="30" width="16" height="10" rx="2" fill="#fff1b8" ${st(2)}/>
    <circle cx="36" cy="34" r="5" fill="#d93a52" ${st(2)}/><circle cx="84" cy="36" r="5" fill="#5a4fbf" ${st(2)}/><circle cx="78" cy="28" r="4" fill="#d93a52" ${st(2)}/>`,
  salad: () => `
    <path d="M16 54h88c0 26-20 44-44 44S16 80 16 54z" fill="#fff" ${st()}/>
    <path d="M20 54c2-14 14-24 26-22 6-10 22-10 28 0 14-2 26 8 26 22z" fill="#7cc36b" ${st()}/>
    <path d="M28 50c4-8 12-10 18-6M60 40c6-4 14-2 18 4" fill="none" stroke="#4f9a44" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M40 50c4-8 16-10 22-4-4 6-14 8-22 4z" fill="#ff9a7a" ${st(2)}/><path d="M44 48l14-2M46 51l12-2" stroke="#fff" stroke-width="1.6" opacity=".8"/>
    <path d="M64 48c4-8 16-8 20-2-4 6-14 8-20 2z" fill="#ff9a7a" ${st(2)}/>
    <ellipse cx="76" cy="38" rx="9" ry="6" fill="#c7e07a" ${st(2)}/><circle cx="76" cy="38" r="3" fill="#8a5a2b"/>
    <circle cx="32" cy="42" r="4.5" fill="#ff5f57" ${st(1.8)}/><circle cx="56" cy="36" r="4" fill="#ffd34d" ${st(1.8)}/>
    <path d="M20 54h80" ${st()}/>`,
  plate: () => `
    <ellipse cx="60" cy="64" rx="50" ry="40" fill="#fff" ${st()}/><ellipse cx="60" cy="64" rx="40" ry="31" fill="#fbf7f0" stroke="#e8dfd2" stroke-width="2"/>
    <path d="M30 56c-2-12 6-18 16-16l-2 26c-8 0-13-4-14-10z" fill="#e7b273" ${st(2.2)}/>
    <ellipse cx="62" cy="48" rx="14" ry="11" fill="#fff" ${st(2.2)}/><circle cx="64" cy="48" r="6" fill="#ffb81c" ${st(2)}/>
    <path d="M44 74c8-6 16 2 24-4s14 2 20-2" fill="none" stroke="#c0503a" stroke-width="7" stroke-linecap="round"/><path d="M44 74c8-6 16 2 24-4s14 2 20-2" fill="none" stroke="#f08a6c" stroke-width="3" stroke-linecap="round"/>
    <rect x="76" y="52" width="20" height="9" rx="4.5" fill="#b4653a" ${st(2)} transform="rotate(-20 86 56)"/>
    <circle cx="86" cy="76" r="8" fill="#ff5f57" ${st(2)}/><path d="M82 76h8M86 72v8" stroke="#ffd2c4" stroke-width="1.5"/>
    <path d="M36 82l4-4M40 86l3-3" stroke="#5aa64a" stroke-width="3" stroke-linecap="round"/>`,
  cheesecake: () => `
    <ellipse cx="60" cy="96" rx="44" ry="9" fill="#fff" ${st()}/>
    <path d="M22 62l60-22 18 14v30l-78 6z" fill="#fbe3a8" ${st()}/>
    <path d="M22 62l60-22 18 14-78 8z" fill="#6b3a1c" ${st()}/>
    <path d="M22 62l78-8" stroke="#a65a26" stroke-width="5"/>
    <path d="M30 74c10 2 20 0 30-2M40 82c12 0 22-2 34-4" stroke="#f2c97a" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M100 54v30" ${st()}/>`,
  scone: () => `
    <ellipse cx="60" cy="96" rx="44" ry="9" fill="#fff" ${st()}/>
    <path d="M20 88c-2-18 6-34 22-34s22 16 20 34z" fill="#e6b06c" ${st()}/><path d="M24 70c8-4 26-4 34 0" stroke="#c88b45" stroke-width="2.5" fill="none"/>
    <path d="M58 88c-2-22 8-40 24-40s24 18 22 40z" fill="#eebd7b" ${st()}/><path d="M62 68c10-4 28-4 38 0" stroke="#c88b45" stroke-width="2.5" fill="none"/>
    <circle cx="36" cy="62" r="1.6" fill="#fff"/><circle cx="78" cy="56" r="1.6" fill="#fff"/><circle cx="90" cy="60" r="1.6" fill="#fff"/><circle cx="44" cy="60" r="1.6" fill="#fff"/>`,
  croissant: () => `
    <ellipse cx="60" cy="94" rx="46" ry="9" fill="#fff" ${st()}/>
    <path d="M14 76c4-18 16-30 26-32l8 36z" fill="#e3a24f" ${st()}/><path d="M106 76c-4-18-16-30-26-32l-8 36z" fill="#e3a24f" ${st()}/>
    <path d="M36 46c4-8 14-12 24-12s20 4 24 12l-8 38H44z" fill="#f0b962" ${st()}/>
    <path d="M48 38l6 46M72 38l-6 46" stroke="#c97f2e" stroke-width="2.4"/>
    <path d="M44 44c10-4 22-4 32 0" stroke="#fff3d6" stroke-width="3" stroke-linecap="round" opacity=".7"/>`,
  tiramisu: () => `
    <ellipse cx="60" cy="98" rx="32" ry="6" fill="${O}" opacity=".1"/>
    <path d="M32 34h56l-6 56a8 8 0 0 1-8 7H46a8 8 0 0 1-8-7z" fill="#fff" fill-opacity=".6" ${st()}/>
    <path d="M37 76h46l-1 12a8 8 0 0 1-8 7H46a8 8 0 0 1-8-7z" fill="#7a4a2b"/>
    <path d="M36 62h48l-1 14H37z" fill="#fff4e0"/><path d="M35 50h50l-1 12H36z" fill="#9b6238"/>
    <path d="M34 40h52l-1 10H35z" fill="#fff4e0"/>
    <ellipse cx="60" cy="38" rx="27" ry="5" fill="#6b3a1c" ${st(2)}/>
    <path d="M60 30l6-8 4 6" fill="none" stroke="#4f8f3a" stroke-width="2.4" stroke-linecap="round"/><circle cx="58" cy="32" r="5" fill="#e0324c" ${st(1.8)}/>`,
};

/** Illustration for a menu item. `iced` swaps a hot drink for its iced version. */
export function foodArt(a: Art, opts: { iced?: boolean; label?: string } = {}): string {
  let body: string;
  if (opts.iced && (a.kind === 'latte' || a.kind === 'tea')) body = icedGlass(a.color!, a.accent!, a.kind === 'tea' ? 'fruit' : 'latte');
  else if (opts.iced === false && a.kind === 'iced' && a.glass !== 'fruit') body = hotCup(a.color!, a.accent!);
  else body = ART[a.kind](a);
  const aria = opts.label ? `role="img" aria-label="${opts.label}"` : 'aria-hidden="true"';
  return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" ${aria}>${body}</svg>`;
}
