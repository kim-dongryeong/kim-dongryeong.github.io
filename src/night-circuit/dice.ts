// "A new song": writes a whole deck from a mood. Every result is ordinary pattern code, so it can be edited.
// The same seed always gives the same song, which is how the song of the day works.

import { parse } from './lang';
import { generate, rollToBody } from './melody';

export type Mood = 'house' | 'techno' | 'lofi' | 'ambient' | 'synth' | 'break';
export const MOODS: Mood[] = ['house', 'techno', 'lofi', 'ambient', 'synth', 'break'];

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
export const todaySeed = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

interface Recipe {
  tempo: [number, number]; scales: string[]; swing: number[]; vinyl?: number[];
  kick: string[]; snare?: string[]; clap?: string[]; hat: string[];
  prog: Record<'minor' | 'major', string[]>; hits: (string | null)[]; every: number[];
  pluck: ('melody' | string)[]; air: number[]; set: string[];
}
const ROOTS = ['c', 'd', 'eb', 'e', 'f', 'g', 'a', 'bb'];
const M = ['i7 VI7 iv7 v7', 'i VI III VII', 'i7 iv7 VII7 III7', 'i iv v i', 'i7 VII7 VI7 VII7'], J = ['I7 vi7 ii7 V7', 'I V vi IV', 'IV7 iii7 vi7 I7', 'I7 iii7 IV7 V7'];

const R: Record<Mood, Recipe> = {
  house: {
    tempo: [118, 126], scales: ['minor', 'dorian', 'minor'], swing: [0.08, 0.12, 0.16],
    kick: ['x . . . x . . . x . . . x . . .', 'x . . . x . . . x . . . x . . x?'],
    clap: ['. . . . x . . . . . . . x . . .', '. . . . x . . x? . . . . x . . .'],
    hat: ['. . o . . . o . . . o . . . o .', 'x? . o . x . o . x? . o . x . o x?', '. x o . . x o . . x o . . x o x?'],
    prog: { minor: M, major: J }, hits: ['. . . x . . x . . . . . . . . .', 'x . . x . . x . . . x . . . . .', '. . x . . . . x . . x . . . . .'], every: [1],
    pluck: ['melody', 'arp updown 8 x2', ''], air: [0.15, 0.3], set: ['pad.cutoff 0.55', 'pad.decay 0.35', 'pad.delay 0.3', 'bass.cutoff 0.3', 'hat.gain 0.26'],
  },
  techno: {
    tempo: [128, 136], scales: ['phrygian', 'minor', 'harmonic'], swing: [0, 0.04],
    kick: ['X . . . x . . . x . . . x . . .', 'X . . . x . . . x . . . x . x? .'],
    clap: ['. . . . x . . . . . . . x . . .', '. . . . . . . . . . . . x . . x?'],
    hat: ['x x o x x x o x x x o x x x o X', '. . o . . . o . . . o x . . o .', 'x . o x . x o . x . o x . x o x?'],
    prog: { minor: ['i', 'i VI', 'i i iv i', 'i7 i7 VII7 i7'], major: J }, hits: [null, '. . . x . . . . . . x . . . . .'], every: [2, 4],
    pluck: ['melody', 'arp random 16', 'arp up 12 x2'], air: [0.1], set: ['hat.gain 0.24', 'bass.cutoff 0.28', 'bass.decay 0.14', 'pluck.wave bell', 'pluck.delay 0.5', 'pluck.gain 0.26', 'pad.cutoff 0.25', 'pad.gain 0.34', 'pad.reverb 0.7', 'hat.fill 8'],
  },
  lofi: {
    tempo: [72, 88], scales: ['major', 'dorian', 'minor'], swing: [0.22, 0.28, 0.34], vinyl: [0.4, 0.6],
    kick: ['x . . . . . . x . . x . . . . .', 'x . . x? . . . . x . x . . . . .', 'x . . . . . x . . . x . . x? . .'],
    snare: ['. . . . x . . . . . . . x . . .', '. . . . x . . x? . . . . x . . x?'],
    hat: ['x . x? . x . x . x . x? . x . x x?', 'x . x . x . x x? x . x . x . x .'],
    prog: { minor: M, major: ['ii7 V7 I7 vi7', 'IV7 iii7 ii7 I7', 'I7 vi7 ii7 V7'] }, hits: [null, 'x . . . . . . x . . . . . . . .'], every: [1],
    pluck: ['melody'], air: [0.1, 0.2], set: ['pad.wave fm', 'pad.cutoff 0.4', 'pad.decay 0.55', 'pad.gain 0.5', 'kick.decay 0.7', 'snare.reverb 0.3', 'hat.gain 0.2', 'hat.cutoff 0.2', 'bass.cutoff 0.2', 'pluck.cutoff 0.35', 'pluck.reverb 0.4'],
  },
  ambient: {
    tempo: [62, 78], scales: ['lydian', 'major', 'dorian', 'pentatonic'], swing: [0],
    kick: [''], hat: ['. . . . . . x? . . . . . . . x? .', ''],
    prog: { minor: ['i7 VI7', 'i VII VI VII'], major: ['I7 II I7 vii7', 'I7 IV7', 'I vi IV I'] }, hits: [null], every: [2],
    pluck: ['melody', 'arp random 6 x2'], air: [0.7, 0.9], set: ['pad.cutoff 0.32', 'pad.decay 0.9', 'pad.reverb 0.85', 'pad.gain 0.5', 'bass.cutoff 0.12', 'bass.gain 0.32', 'pluck.wave bell', 'pluck.delay 0.55', 'pluck.reverb 0.6', 'pluck.gain 0.3', 'hat.gain 0.12', 'hat.reverb 0.5'],
  },
  synth: {
    tempo: [96, 112], scales: ['minor', 'minor', 'dorian'], swing: [0],
    kick: ['x . . . x . . . x . . . x . . .', 'x . . . . . . . x . . . . . . .'], snare: ['. . . . X . . . . . . . X . . .'],
    hat: ['x . x . x . x . x . x . x . x .', 'x x x x x x x x x x x x x x x x'],
    prog: { minor: ['i VI III VII', 'i VII VI VII', 'VI VII i i'], major: ['I V vi IV'] }, hits: [null], every: [1],
    pluck: ['arp up 16 x2', 'arp updown 16 x2', 'arp up 8 x3'], air: [0], set: ['snare.reverb 0.55', 'snare.decay 0.6', 'hat.gain 0.16', 'pad.cutoff 0.5', 'pad.reverb 0.6', 'pluck.cutoff 0.5', 'pluck.delay 0.45', 'bass.cutoff 0.4', 'snare.fill 8'],
  },
  break: {
    tempo: [134, 148], scales: ['minor', 'dorian'], swing: [0.06, 0.12],
    kick: ['x . . . . . . . . . x . . . . .', 'x . x . . . . . . . x . . x? . .'],
    snare: ['. . . . X . . x? . x? . . X . . x?', '. . . . X . . x . . . . X . x? .'],
    hat: ['x . x . x . o . x . x . x . o .', 'x x x? x x . x x x x x? x x . o .'],
    prog: { minor: ['i7 VI7', 'i7 iv7', 'i VII VI VI'], major: J }, hits: [null, 'x . . . . . . . . . . x . . . .'], every: [2],
    pluck: ['melody', 'arp random 12 x2'], air: [0.3], set: ['hat.gain 0.22', 'pad.cutoff 0.4', 'pad.reverb 0.7', 'bass.cutoff 0.22', 'bass.decay 0.6', 'pluck.delay 0.5', 'snare.vary 0.15'],
  },
};
// bass rhythm per mood: where the root note falls
const BASS: Record<Mood, string[]> = {
  house: ['1 ~ . 1 . . 1+ . . 1 . . 5 . 1 .', '. . 1 . . . 1 . . . 1 . . 1+ 1 .', '1 . . 1 . . 1 . . 1 . . 1+ . 5 .'],
  techno: ['. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1', '. . 1 . . . 1 . . . 1 . . . 1 1', '1 . 1 1 . 1 . 1 1 . 1 . . 1 1 .'],
  lofi: ['1 ~ ~ . . . . 1 . . 1 ~ . . . .', '1 ~ . . . . 5 . 1 ~ . . . . 1 .'],
  ambient: ['1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'],
  synth: ['1 . 1 . 1 . 1 . 1 . 1 . 1 . 1 .', '1 1 . 1 1 . 1 1 1 1 . 1 1 . 1+ 1'],
  break: ['1 ~ ~ ~ ~ ~ . . . . 1 ~ ~ . . .', '1 ~ ~ . . . . 1 . . 5 ~ ~ . . .'],
};
const DEG: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7 };

export function rollSong(mood: Mood, seed: number, title: string): { code: string; tempo: number } {
  const r = rng(seed), one = <T,>(a: T[]) => a[Math.floor(r() * a.length)], k = R[mood];
  const tempo = Math.round(k.tempo[0] + r() * (k.tempo[1] - k.tempo[0]));
  const scale = one(k.scales), minorish = ['minor', 'dorian', 'phrygian', 'harmonic'].includes(scale);
  const prog = one(k.prog[minorish ? 'minor' : 'major']), every = one(k.every), hits = one(k.hits);
  const L: string[] = [`// ${title}`, `tempo ${tempo}`, `scale ${one(ROOTS)} ${scale}`];
  const sw = one(k.swing); if (sw) L.push(`swing ${sw}`);
  if (k.vinyl) L.push(`vinyl ${one(k.vinyl)}`);
  L.push('');
  const add = (n: string, v?: string) => { if (v) L.push(`${n}:`.padEnd(7, ' ') + v); };
  add('kick', one(k.kick)); if (k.snare) add('snare', one(k.snare)); if (k.clap) add('clap', one(k.clap)); add('hat', one(k.hat));
  // the bass follows the chords: the same rhythm, moved to each chord's root
  const beat = one(BASS[mood]), chords = prog.split(' ');
  const bassBars = chords.flatMap((c) => {
    const d = DEG[c.replace('7', '').toLowerCase()], low = d > 4 ? '-' : '';
    const bar = beat.replace(/\b([15])(\+?)/g, (_, n: string, up: string) => { const q = n === '5' ? ((d + 3) % 7) + 1 : d; return `${q}${up && low ? '' : up || low}`; });
    return new Array(every).fill(bar) as string[];
  }).slice(0, 8);
  add('bass', [...new Set(bassBars)].length === 1 ? bassBars[0] : bassBars.join(' | '));
  add('pad', `chords ${prog}${every > 1 ? ` every ${every}` : ''}${hits ? ` hits ${hits}` : ''}`);
  const air = one(k.air); if (air) add('air', String(air));
  const pl = one(k.pluck);
  const wave = k.set.join('\n');
  let code = `${L.join('\n')}\n\n${wave}\n`;
  if (pl) {
    let body = pl;
    if (pl === 'melody') {
      const p = parse(code).partial;
      body = rollToBody(p, 'pluck', generate(p, 'pluck', 4, mood === 'ambient' ? 0 : one([0, 1]), Math.floor(r() * 1e9)));
    }
    const lines = code.split('\n'), at = lines.findIndex((l) => l.startsWith('pad:'));
    lines.splice(at + 1, 0, 'pluck: ' + body);
    code = lines.join('\n');
  } else code = code.replace(/^pluck\..*\n/gm, '');
  return { code, tempo };
}
