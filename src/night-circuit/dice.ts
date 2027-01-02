// "A new song": writes a whole deck from a mood. Every result is ordinary pattern code, so it can be edited.
// The same seed always gives the same song, which is how the song of the day works.

import { parse, parsePitch, pitchToMidi, type Program } from './lang';
import { chordInfo, parseChord, isUneasy } from './model';
import { generate, rollToBody } from './melody';

export type Mood = 'house' | 'techno' | 'lofi' | 'ambient' | 'synth' | 'break' | 'acid' | 'minimal' | 'melodic' | 'hardtechno' | 'industrial';
export const MOODS: Mood[] = ['house', 'techno', 'lofi', 'ambient', 'synth', 'break', 'acid', 'minimal', 'melodic', 'hardtechno', 'industrial'];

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
  ride?: string[]; perc?: string[]; /** settings picked at random, one line of each group */ pick?: string[][];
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
  acid: {
    tempo: [128, 138], scales: ['minor', 'phrygian', 'dorian'], swing: [0, 0.04],
    kick: ['X . . . X . . . X . . . X . . .', 'X . . . X . . . X . . . X . . x?'],
    clap: ['. . . . x . . . . . . . x . . .', '. . . . x . . . . . . . x . . x?'],
    hat: ['. . o . . . o . . . o . . . o .', 'x x o x x x o x x x o x x x o X', 'x . o x . x o . x . o x . x o x?'],
    perc: ['', '. . . x . . x . . . . x . . . .', '. . x . . x . . . . x . . x . .'],
    prog: { minor: ['i'], major: ['I'] }, hits: [null, '. . . x . . . . . . . . . . . .'], every: [4],
    pluck: [''], air: [0],
    set: ['kick.drive 0.25', 'hat.gain 0.2', 'clap.gain 0.36', 'perc.gain 0.28', 'perc.delay 0.35', 'pad.cutoff 0.2', 'pad.gain 0.2', 'pad.pump 0.7', 'pad.delay 0.3', 'bass.wave acid', 'bass.pump 0.3', 'bass.delay 0.15'],
    pick: [['bass.cutoff 0.16', 'bass.cutoff 0.22', 'bass.cutoff 0.28'], ['bass.reso 0.65', 'bass.reso 0.75', 'bass.reso 0.82'], ['bass.env 0.4', 'bass.env 0.5', 'bass.env 0.6'], ['bass.decay 0.2', 'bass.decay 0.35', 'bass.decay 0.5'], ['bass.drive 0.2', 'bass.drive 0.35', 'bass.drive 0.5'], ['bass.sweep 8', 'bass.sweep 16']],
  },
  minimal: {
    tempo: [124, 128], scales: ['minor', 'dorian'], swing: [0.04, 0.08, 0.12],
    kick: ['x . . . x . . . x . . . x . . .'],
    snare: ['. . x? . . . . x . . x? . . . . .', '. . . . . . . x . . . . . x? . .'],
    clap: ['. . . . . . . . . . . . x . . .', '. . . . x . . . . . . . x . . .', ''],
    hat: ['. . x . . . x . . . x . . . x .', '. . x . . . x . . . x . . x x .', 'x? . x . . x? x . . . x . x? . x .'],
    perc: ['x . . x . . .', 'x . x . . x . . . .', '. x . . x', 'x . . . . x . . . x .'],
    prog: { minor: ['i7 i7 iv7 i7', 'i7', 'i7 VII7'], major: J }, hits: ['. . . . . . . . . . x . . . . .', '. . . x . . . . . . . . . . . .', '. . . . . . x . . . . . . . . .'], every: [1, 2],
    pluck: ['', '5 . . . . 8 . . . 7 . . .', '1 . . . 3 . . . .', '8 . . 5 . . . . . . 3'], air: [0, 0.1],
    set: ['perc.poly on', 'pluck.poly on', 'kick.decay 0.3', 'snare.decay 0', 'snare.gain 0.38', 'clap.decay 0.15', 'clap.gain 0.46', 'hat.decay 0.1', 'hat.gain 0.36', 'perc.delay 0.2', 'bass.cutoff 0.3', 'bass.gain 0.72', 'bass.decay 0.15', 'pad.cutoff 0.34', 'pad.decay 0.16', 'pad.delay 0.5', 'pad.gain 0.56', 'pluck.wave bell', 'pluck.decay 0.1', 'pluck.cutoff 0.2', 'pluck.gain 0.24', 'pluck.delay 0.45'],
    pick: [['perc.wave rim', 'perc.wave cowbell', 'perc.wave tom'], ['bass.wave square', 'bass.wave round']],
  },
  melodic: {
    tempo: [120, 126], scales: ['minor', 'minor', 'dorian', 'harmonic'], swing: [0],
    kick: ['x . . . x . . . x . . . x . . .'],
    clap: ['. . . . x . . . . . . . x . . .', ''],
    hat: ['. . o . . . o . . . o . . . o .', '. . o . . . o . . . o . . x o x?'],
    ride: ['', '', '. . x . . . x . . . x . . . x .'], perc: ['', '. . . . . . x . . . . . . x . .', '. . . x . . . . . . x . . . . .'],
    prog: { minor: ['i VI III VII', 'i iv VI v', 'VI VII i i', 'i III VII iv'], major: J }, hits: [null], every: [2],
    pluck: ['arp updown 16 x2', 'arp up 16 x2', 'arp up 12 x3', 'melody'], air: [0.2, 0.3],
    set: ['clap.gain 0.32', 'clap.reverb 0.5', 'hat.gain 0.2', 'ride.gain 0.2', 'perc.wave tom', 'perc.gain 0.26', 'perc.reverb 0.5', 'bass.wave reese', 'bass.cutoff 0.26', 'bass.decay 0.25', 'bass.pump 0.5', 'pad.cutoff 0.42', 'pad.gain 0.6', 'pad.reverb 0.6', 'pluck.wave saw', 'pluck.cutoff 0.3', 'pluck.reso 0.35', 'pluck.pump 0.4', 'pluck.delay 0.45', 'pluck.reverb 0.35', 'pluck.gain 0.42'],
    pick: [['pad.pump 0.7', 'pad.pump 0.85'], ['pluck.sweep 8', 'pluck.sweep 16'], ['pluck.decay 0.25', 'pluck.decay 0.4']],
  },
  hardtechno: {
    tempo: [145, 156], scales: ['phrygian', 'minor'], swing: [0],
    kick: ['X . . . X . . . X . . . X . . .', 'X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . x x'],
    clap: ['. . . . x . . . . . . . x . . .', '. . . . x . . . . . . . x . . x'],
    hat: ['. . O . . . O . . . O . . . O .', 'x . O . x . O . x . O . x . O .'],
    ride: ['x . x . x . x . x . x . x . x .', '. . x . . . x . . . x . . . x .', ''], perc: ['', '. . . x . . . . . . x . . . . .', '. . . . . . . . . . . . . x x x'],
    prog: { minor: ['i i II i', 'i', 'i i VII i'], major: J }, hits: ['x . . x . . . . . . x . . . . .', 'x . . . . . . . . . . . . . . .'], every: [2],
    pluck: ['. . 1 1 . . 1 1 . . 1 1 . . 2> 1', '. . 1 . . . 1 . . . 1 . . 3> 1 .', ''], air: [0],
    set: ['kick.cutoff 0.7', 'clap.drive 0.4', 'clap.gain 0.23', 'hat.gain 0.24', 'hat.drive 0.2', 'ride.gain 0.25', 'perc.wave tom', 'perc.gain 0.34', 'perc.drive 0.3', 'bass.gain 0.3', 'bass.cutoff 0.25', 'bass.pump 0.9', 'pad.cutoff 0.4', 'pad.decay 0.3', 'pad.drive 0.35', 'pad.gain 0.34', 'pad.delay 0.3', 'pad.pump 0.6', 'pluck.wave saw', 'pluck.cutoff 0.3', 'pluck.reso 0.45', 'pluck.decay 0.12', 'pluck.drive 0.45', 'pluck.gain 0.26', 'pluck.pump 0.6', 'pluck.sweep 16'],
    pick: [['kick.drive 0.5', 'kick.drive 0.6', 'kick.drive 0.7'], ['kick.rumble 0.45', 'kick.rumble 0.6']],
  },
  industrial: {
    tempo: [135, 150], scales: ['phrygian', 'locrian'], swing: [0],
    kick: ['X . . . X . . X . . X . X . . .', 'X . . X . . X . . . X . X . . .', 'X . . . X . . . X . . . X . x .'],
    snare: ['. . . . X . . . . . . . X . . .', '. . . . X . . . . . x? . X . . x', '. . . . . . . . . . . . X . . .'],
    hat: ['x x . x x x . x x x . x x x . X', 'x . x x . x x . x . x x . x x .'],
    perc: ['X . . x . . x . . . x . x . . x', 'x(7,16)', 'x(5,16,2)', 'X . . x . . X . . x . . X . x .'],
    prog: { minor: ['i II', 'i II i v', 'i'], major: J }, hits: [null], every: [2],
    pluck: ['', '. . . . . . 5+ . . . . . . . . .', '. . . . . . . . . . . . . . 2+> 1+'], air: [0, 0.1],
    set: ['kick.cutoff 0.65', 'snare.drive 0.5', 'snare.gain 0.36', 'snare.reverb 0.45', 'hat.gain 0.2', 'hat.drive 0.45', 'perc.wave metal', 'perc.gain 0.34', 'perc.drive 0.4', 'perc.reverb 0.35', 'perc.vary 0.2', 'bass.wave reese', 'bass.cutoff 0.34', 'bass.drive 0.55', 'bass.gain 0.4', 'bass.pump 0.4', 'pad.cutoff 0.28', 'pad.reso 0.4', 'pad.drive 0.3', 'pad.gain 0.3', 'pad.pump 0.7', 'pluck.wave bell', 'pluck.drive 0.3', 'pluck.gain 0.18', 'pluck.delay 0.5', 'pluck.reverb 0.6'],
    pick: [['kick.drive 0.6', 'kick.drive 0.75'], ['kick.rumble 0.2', 'kick.rumble 0.4'], ['perc.cutoff 0.35', 'perc.cutoff 0.5', 'perc.cutoff 0.65']],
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
  acid: [], // written note by note, see acidLine
  minimal: ['. . 1 . . . . 1 . . . . 1 . . .', '. . . 1 . . 1 . . . . . . . 1 .', '1 . . . . . 1 . . . . 1 . . . .'],
  melodic: ['. . 1 1 . . 1 1 . . 1 1 . . 1 1', '. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1', '. . 1 . . . 1 . . . 1 . . . 1 1+'],
  hardtechno: ['. . 1 . . . 1 . . . 1 . . . 1 .', '. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1'],
  industrial: ['. . 1 1 . 1 . . 1 1 . . . . 1 1', '. 1 . 1 . . 1 . 1 . . 1 . . 1 1'],
};
/** progressions that stay clear of uneasy chords in the scales where the lists above would run into one */
const SAFE: Record<string, string[]> = {
  dorian: ['i IV', 'i VII IV i', 'i7 IV7', 'i7 v7 IV7 i7'], harmonic: ['i VI iv V', 'i iv V i'], lydian: ['I II', 'I7 II I7 vii7'],
};
const uneasy = (p: Program, prog: string) => prog.split(' ').some((x) => { const c = parseChord(x)!; return isUneasy(chordInfo(p, c.deg, c.seventh).name); });
/** the lowest note ordinary speakers still play (36.7 Hz is midi 26) */
const FLOOR = 26;
/** lift a bass bar that is too low: all of it when its main note is, otherwise only the notes that are */
function audible(p: Program, bar: string): string {
  const toks = bar.split(' '), midi = (x: string) => { const q = parsePitch(x); return q ? pitchToMidi(p, 'bass', q) : 99; };
  const all = midi(toks.find((x) => parsePitch(x)) ?? '.') < FLOOR;
  return toks.map((x) => (parsePitch(x) && (all || midi(x) < FLOOR) ? (x.endsWith('-') ? x.slice(0, -1) : x + '+') : x)).join(' ');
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

export function rollSong(mood: Mood, seed: number, title: string): { code: string; tempo: number } {
  const r = rng(seed), one = <T,>(a: T[]) => a[Math.floor(r() * a.length)], k = R[mood];
  const tempo = Math.round(k.tempo[0] + r() * (k.tempo[1] - k.tempo[0]));
  const scale = one(k.scales), minorish = ['minor', 'dorian', 'phrygian', 'harmonic', 'locrian'].includes(scale);
  let prog = one(k.prog[minorish ? 'minor' : 'major']);
  const every = one(k.every), hits = one(k.hits);
  const L: string[] = [`// ${title}`, `tempo ${tempo}`, `scale ${one(ROOTS)} ${scale}`], key = parse(L[2]).partial;
  // an uneasy chord held for bars belongs to industrial only; elsewhere take one of the scale's own progressions
  if (mood !== 'industrial' && key.scale.length === 7 && uneasy(key, prog)) {
    const seventh = prog.includes('7'), pool = [...k.prog[minorish ? 'minor' : 'major'], ...(SAFE[scale] ?? [])].filter((x) => !uneasy(key, x)), fit = pool.filter((x) => x.includes('7') === seventh), from = fit.length ? fit : pool;
    if (from.length) prog = from[seed % from.length];
  }
  const sw = one(k.swing); if (sw) L.push(`swing ${sw}`);
  if (k.vinyl) L.push(`vinyl ${one(k.vinyl)}`);
  L.push('');
  const add = (n: string, v?: string) => { if (v) L.push(`${n}:`.padEnd(7, ' ') + v); };
  add('kick', one(k.kick)); if (k.snare) add('snare', one(k.snare)); if (k.clap) add('clap', one(k.clap)); add('hat', one(k.hat));
  if (k.ride) add('ride', one(k.ride)); if (k.perc) add('perc', one(k.perc));
  // the bass follows the chords: the same rhythm, moved to each chord's root
  const beat = mood === 'acid' ? '' : one(BASS[mood]), chords = prog.split(' ');
  const bassBars = chords.flatMap((c) => {
    const d = DEG[c.replace('7', '').toLowerCase()], low = d > 4 ? '-' : '';
    const bar = beat.replace(/\b([15])(\+?)/g, (_, n: string, up: string) => { const q = n === '5' ? ((d + 3) % 7) + 1 : d; return `${q}${up && low ? '' : up || low}`; });
    return new Array(every).fill(audible(key, bar)) as string[];
  }).slice(0, 8);
  if (mood === 'acid') add('bass', acidLine(r));
  else add('bass', [...new Set(bassBars)].length === 1 ? bassBars[0] : bassBars.join(' | '));
  add('pad', `chords ${prog}${every > 1 ? ` every ${every}` : ''}${hits ? ` hits ${hits}` : ''}`);
  const air = one(k.air); if (air) add('air', String(air));
  const pl = one(k.pluck);
  // leave out settings for instruments this song does not have
  const has = (s: string) => !/^(ride|perc|snare|clap)\./.test(s) || L.some((l) => l.startsWith(s.split('.')[0] + ':'));
  const wave = [...k.set, ...(k.pick ?? []).map(one)].filter(has).join('\n');
  let code = `${L.join('\n')}\n\n${wave}\n`;
  if (pl) {
    let body = pl;
    if (pl === 'melody') {
      const p = parse(code).partial;
      // as long as the chords take to come round, so that every bar is written for the chord it plays over
      body = rollToBody(p, 'pluck', generate(p, 'pluck', Math.max(4, chords.length * every), mood === 'ambient' ? 0 : one([0, 1]), Math.floor(r() * 1e9)));
    }
    const lines = code.split('\n'), at = lines.findIndex((l) => l.startsWith('pad:'));
    lines.splice(at + 1, 0, 'pluck: ' + body);
    code = lines.join('\n');
  } else code = code.replace(/^pluck\..*\n/gm, '');
  return { code, tempo };
}
