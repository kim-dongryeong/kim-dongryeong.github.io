// "A new song": writes a whole deck from a genre's recipe (songs/<family>.ts). Every result is ordinary pattern code, so it can be edited.
// The same seed always gives the same song, which is how the song of the day works.

import { parse, parsePitch, pitchToMidi, type Program } from './lang';
import { chordInfo, parseChord, isUneasy, splitMark, joinMark } from './model';
import { generate, rollToBody } from './melody';
import { PRESETS, type Family, type Preset } from './presets';
import type { Recipe } from './songs/types';
import { RECIPES as house } from './songs/house';
import { RECIPES as techno } from './songs/techno';
import { RECIPES as psy } from './songs/psy';
import { RECIPES as hiphop } from './songs/hiphop';
import { RECIPES as dubstep } from './songs/dubstep';
import { RECIPES as dnb } from './songs/dnb';
import { RECIPES as ambient } from './songs/ambient';
import { RECIPES as more } from './songs/more';

const RECIPES: Record<string, Recipe> = { ...house, ...techno, ...psy, ...hiphop, ...dubstep, ...dnb, ...ambient, ...more };
/** the songs whose genre can be rolled: those with a recipe of the same id */
export const ROLLABLE: Preset[] = PRESETS.filter((p) => RECIPES[p.id]);
/** the genre to roll: one of a family when a family is asked for, otherwise any. Undefined when nothing fits */
export const pickGenre = (seed: number, family?: Family): Preset | undefined => { const a = family ? ROLLABLE.filter((p) => p.family === family) : ROLLABLE; return a[seed % a.length]; };

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
export const todaySeed = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

const ROOTS = ['c', 'd', 'eb', 'e', 'f', 'g', 'a', 'bb'];
/** progressions that stay clear of uneasy chords in the scales where the lists above would run into one */
const SAFE: Record<string, string[]> = {
  dorian: ['i IV', 'i VII IV i', 'i7 IV7', 'i7 v7 IV7 i7'], harmonic: ['i VI iv V', 'i iv V i'], lydian: ['I II', 'I7 II I7 vii7'],
};
const uneasy = (p: Program, prog: string) => prog.split(' ').some((x) => { const c = parseChord(x)!; return isUneasy(chordInfo(p, c.deg, c.seventh).name); });
/** the lowest note ordinary speakers still play (36.7 Hz is midi 26) */
const FLOOR = 26;
/** lift a bass bar that is too low: all of it when its main note is, otherwise only the notes that are */
function audible(p: Program, bar: string): string {
  const toks = bar.split(' '), midi = (x: string) => { const q = parsePitch(splitMark(x).core); return q ? pitchToMidi(p, 'bass', q) : 99; };
  const all = midi(toks.find((x) => midi(x) < 99) ?? '.') < FLOOR;
  return toks.map((x) => { const m = splitMark(x), c = m.core; return midi(x) < 99 && (all || midi(x) < FLOOR) ? joinMark({ ...m, core: c.endsWith('-') ? c.slice(0, -1) : c + '+' }) : x; }).join(' ');
}
const DEG: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7 };

/** two bars for a bass machine: mostly the home note, jumps of an octave, accents and glides thrown in, and an answer at the end */
function acidLine(r: () => number): string {
  const pool = ['1+', '1+', '1+', '1+', '1', '1++', '3+', '7', '5', '4+', '2+'];
  const bar = Array.from({ length: 16 }, (_, i) => (i > 0 && r() < 0.24 ? '.' : i === 0 ? '1+' : pool[Math.floor(r() * pool.length)]));
  const answer = bar.map((n, i) => (i >= 10 && n !== '.' ? pool[Math.floor(r() * pool.length)] : n));
  return [bar, answer].map((b, k, all) => b.map((n, i) => {
    if (n === '.') return n;
    const next = i < 15 ? b[i + 1] : all[1 - k][0];
    return n + (next !== '.' && next !== n && r() < 0.42 ? '>' : '') + (r() < 0.26 ? '!' : '');
  }).join(' ')).join(' | ');
}

/** A bass rhythm is steps with 1 and 5 for the root and fifth of the chord, one or more bars; 'acid' writes an acid line instead. */
export function rollSong(genre: string, seed: number, title: string): { code: string; tempo: number } {
  const r = rng(seed), one = <T,>(a: T[]) => a[Math.floor(r() * a.length)], k = RECIPES[genre] ?? RECIPES.deep;
  const tempo = Math.round(k.tempo[0] + r() * (k.tempo[1] - k.tempo[0]));
  const scale = one(k.scales), steps = parse(`scale c ${scale}`).partial.scale, minorish = steps.includes(3) && !steps.includes(4);
  let prog = one(k.prog[minorish ? 'minor' : 'major']) ?? (minorish ? 'i' : 'I');
  const every = one(k.every) ?? 1, hits = one(k.hits);
  const L: string[] = [`// ${title}`, `tempo ${tempo}`, `scale ${one(ROOTS)} ${scale}`], key = parse(L[2]).partial;
  // an uneasy chord held for bars belongs to the dark genres; elsewhere take one of the scale's own progressions
  if (!k.uneasy && key.scale.length === 7 && uneasy(key, prog)) {
    const seventh = prog.includes('7'), pool = [...k.prog[minorish ? 'minor' : 'major'], ...(SAFE[scale] ?? [])].filter((x) => !uneasy(key, x)), fit = pool.filter((x) => x.includes('7') === seventh), from = fit.length ? fit : pool;
    if (from.length) prog = from[seed % from.length];
  }
  const sw = one(k.swing); if (sw) L.push(`swing ${sw}`);
  if (k.vinyl?.length) L.push(`vinyl ${one(k.vinyl)}`);
  L.push('');
  const add = (n: string, v?: string) => { if (v) L.push(`${n}:`.padEnd(7, ' ') + v); };
  add('kick', one(k.kick)); if (k.snare) add('snare', one(k.snare)); if (k.clap) add('clap', one(k.clap)); add('hat', one(k.hat));
  if (k.ride) add('ride', one(k.ride)); if (k.perc) add('perc', one(k.perc));
  // the bass follows the chords: the same rhythm, moved to each chord's root
  const chords = prog.split(' '), beat = !k.bass?.length ? '' : k.bass.length === 1 && k.bass[0] === 'acid' ? 'acid' : one(k.bass);
  const rhythm = beat.split('|').map((x) => x.trim()), len = chords.length * every, full = Array.from({ length: rhythm.length }, (_, i) => len * (i + 1)).find((n) => n % rhythm.length === 0)!;
  const bassBars = Array.from({ length: Math.min(8, full) }, (_, b) => {
    const c = chords[Math.floor(b / every) % chords.length];
    const d = DEG[c.replace('7', '').toLowerCase()] ?? 1, low = d > 4 ? '-' : '';
    const bar = rhythm[b % rhythm.length].replace(/\b([15])(\+?)/g, (_, n: string, up: string) => { const q = n === '5' ? ((d + 3) % 7) + 1 : d; return `${q}${up && low ? '' : up || low}`; });
    return audible(key, bar);
  });
  if (beat === 'acid') add('bass', acidLine(r));
  else if (beat) add('bass', [...new Set(bassBars)].length === 1 ? bassBars[0] : bassBars.join(' | '));
  add('pad', `chords ${prog}${every > 1 ? ` every ${every}` : ''}${hits ? ` hits ${hits}` : ''}`);
  const air = one(k.air); if (air) add('air', String(air));
  const pl = one(k.pluck);
  // leave out settings for instruments this song does not have
  const has = (s: string) => !/^(ride|perc|snare|clap|kick|bass)\./.test(s) || L.some((l) => l.startsWith(s.split('.')[0] + ':'));
  const wave = [...k.set, ...(k.pick ?? []).map(one)].filter(has).join('\n');
  let code = `${L.join('\n')}\n\n${wave}\n`;
  if (pl) {
    let body = pl;
    if (pl === 'melody') {
      const p = parse(code).partial;
      // as long as the chords take to come round, so that every bar is written for the chord it plays over
      body = rollToBody(p, 'pluck', generate(p, 'pluck', Math.max(4, chords.length * every), !k.kick.some((x) => x) ? 0 : one([0, 1]), Math.floor(r() * 1e9)));
    }
    const lines = code.split('\n'), at = lines.findIndex((l) => l.startsWith('pad:'));
    lines.splice(at + 1, 0, 'pluck: ' + body);
    code = lines.join('\n');
  } else code = code.replace(/^pluck\..*\n/gm, '');
  return { code, tempo };
}
