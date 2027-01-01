import { PALETTES, READABLE, VIVID, shades } from './engine';

export { PALETTES };
/** How many colors a palette has. */
export const COLORS = PALETTES[0].light.length;

const slots = Array.from({ length: COLORS }, (_, i) => `.s${i + 1}{--c:var(--c${i + 1});--t:var(--t${i + 1})}`).join('');
const all = `:is(${Array.from({ length: COLORS }, (_, i) => `.s${i + 1}`).join(',')})`;
const palette = (theme: 'light' | 'dark') => PALETTES.map((p, i) => {
  const list = p[theme].map((c, n) => `--c${n + 1}:${c};--t${n + 1}:${p.text?.[n] ?? 'currentcolor'}`).join(';');
  return `${i ? '' : `html[data-theme="${theme}"],`}[data-theme="${theme}"] [data-palette="${p.id}"],[data-theme="${theme}"][data-palette="${p.id}"]{${list};--strong:${p.text ? 1 : 0}}`;
}).join('');
const lines = (theme: 'light' | 'dark') => {
  const { ink, band } = shades(theme, 'var(--strong)');
  return `[data-theme="${theme}"] ${all}{--deep:oklch(from var(--c) ${ink});--band:oklch(from var(--c) ${band})}`;
};
/** The palettes of the plugin, and the same stronger versions of each color that it uses for lines and for the current word. */
export const COLOR_CSS = `${palette('light')}${palette('dark')}${slots}${all}{--deep:var(--c);--band:var(--c);--now:var(--c);--now-text:var(--t)}`
  + `@supports (color: oklch(from red l c h)){${lines('light')}${lines('dark')}${all}{--now:oklch(from var(--c) ${VIVID});--now-text:oklch(from var(--now) ${READABLE})}}`;
