// Melody tools for the piano roll: read a bass / pluck line into notes, write notes back as pattern text,
// and generate a melody that fits the deck's scale and chord progression.
//
// A line is read on a grid of 16 steps per bar. Each note has a start step, a length in steps and a midi pitch.
// When written back, a pitch inside the scale becomes a scale-degree token (1–7, with + / - for octaves),
// and a pitch outside the scale becomes a note name (c#3, eb2 …), so the text stays readable.

import { parsePitch, pitchToMidi, trackBase, degToMidi, TRACKS, type Program } from './lang';
import { toBars, splitMark, joinMark } from './model';

export type MelodyTrack = 'bass' | 'pluck';
export interface Note { step: number; len: number; midi: number; text?: string }
export interface RollData { bars: number; notes: Note[] }

const TRACK_LINE = new RegExp(`^\\s*(${TRACKS.join('|')})\\s*:`);
const NAMES = ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b'];
const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii'];

/** index and text of the line that defines a track, or null */
export function findLine(src: string, tr: string): { index: number; line: string } | null {
  const lines = src.split('\n');
  const re = new RegExp(`^\\s*${tr}(?![\\w.])`, 'i');
  const index = lines.findIndex((l) => re.test(l));
  return index < 0 ? null : { index, line: lines[index] };
}

/** true when the pluck line is an automatic arpeggio rather than written notes */
export function isArp(line: string): boolean {
  return /^\s*pluck\s*:?\s*arp\b/i.test(line);
}

/** read a bass / pluck line into notes on a 16-steps-per-bar grid */
export function lineToRoll(prog: Program, tr: MelodyTrack, line: string): RollData {
  const body = line.replace(/\/\/.*$/, '').replace(/^\s*\w+\s*:?/, '');
  const bars = body.trim() ? toBars(body) : [];
  const notes: Note[] = [];
  let last: Note | null = null;
  bars.forEach((toks, b) => {
    const n = toks.length;
    toks.forEach((tok, i) => {
      const s0 = b * 16 + Math.round((i * 16) / n);
      const s1 = b * 16 + Math.round(((i + 1) * 16) / n);
      if (tok === '~' || tok === '_') {
        if (last && last.step + last.len === s0) last.len = s1 - last.step;
        return;
      }
      if (tok === '.') { last = null; return; }
      const { core } = splitMark(tok);
      const pitch = parsePitch(core) ?? parsePitch(core.toLowerCase());
      if (!pitch) { last = null; return; }
      last = { step: s0, len: Math.max(1, s1 - s0), midi: pitchToMidi(prog, tr, pitch), text: tok };
      notes.push(last);
    });
  });
  return { bars: Math.max(1, bars.length), notes };
}

/** pattern token for a midi pitch: scale degree when it is in the scale, otherwise a note name */
export function midiToToken(prog: Program, tr: MelodyTrack, midi: number): string {
  const base = trackBase(prog.root, tr);
  const rel = midi - base;
  const oct = Math.floor(rel / 12);
  const idx = prog.scale.indexOf(rel - oct * 12);
  if (idx >= 0) return `${idx + 1}${(oct > 0 ? '+' : '-').repeat(Math.abs(oct))}`;
  return `${NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}

/** write notes back as the body of a pattern line (without the "bass:" prefix) */
export function rollToBody(prog: Program, tr: MelodyTrack, data: RollData): string {
  const total = data.bars * 16;
  const toks: string[] = new Array(total).fill('.');
  for (const nt of [...data.notes].sort((a, b) => a.step - b.step)) {
    if (nt.step >= total) continue;
    // keep the original token when the pitch did not change, and its accent, chance and glide marks in any case
    const m = nt.text ? splitMark(nt.text) : null, p = m && (parsePitch(m.core) ?? parsePitch(m.core.toLowerCase()));
    toks[nt.step] = p && pitchToMidi(prog, tr, p) === nt.midi ? nt.text! : joinMark({ accent: false, chance: false, ...m, core: midiToToken(prog, tr, nt.midi) });
    for (let k = 1; k < nt.len && nt.step + k < total; k++) toks[nt.step + k] = '~';
  }
  const out: string[] = [];
  for (let b = 0; b < data.bars; b++) out.push(toks.slice(b * 16, b * 16 + 16).join(' '));
  return out.join(' | ');
}

/** replace (or add) the line of a track in the source code */
export function setTrackLine(src: string, tr: MelodyTrack, body: string): string {
  const lines = src.split('\n');
  const found = findLine(src, tr);
  if (found) {
    const prefix = /^(\s*\w+\s*:?\s*)/.exec(found.line)![1];
    lines[found.index] = prefix + body;
  } else {
    let at = -1;
    lines.forEach((l, i) => { if (TRACK_LINE.test(l)) at = i; });
    const pad = tr === 'bass' ? 'bass:  ' : 'pluck: ';
    lines.splice(at + 1, 0, pad + body);
  }
  return lines.join('\n');
}

// ---------------------------------------------------------------- chords
export interface ChordInfo { deg: number; seventh: boolean; name: string }

/** the pad chord that plays in a given bar (the first chord when there is no pad line) */
export function chordAtBar(prog: Program, bar: number): ChordInfo {
  const pad = prog.tracks.pad;
  let deg = 0, seventh = false;
  if (pad && pad.type === 'chords') {
    const list = pad.chords;
    let k = Math.floor(bar / pad.every) % list.length;
    // a rest keeps the chord before it
    for (let n = 0; n < list.length && list[k].rest; n++) k = (k - 1 + list.length) % list.length;
    if (!list[k].rest) { deg = list[k].deg; seventh = list[k].seventh; }
  }
  return { deg, seventh, name: chordName(prog, deg, seventh) };
}

function chordName(prog: Program, deg: number, seventh: boolean): string {
  const sc = prog.scale;
  const third = (degToMidi(sc, 0, deg + 2) - degToMidi(sc, 0, deg) + 12) % 12;
  const r = ROMAN[deg % 7] ?? String(deg + 1);
  return (third === 4 ? r.toUpperCase() : r) + (seventh ? '7' : '');
}

/** scale degrees (counted from the track's root, any octave) that belong to a chord */
export function isChordTone(prog: Program, chord: ChordInfo, absDeg: number): boolean {
  const len = prog.scale.length;
  const rel = (((absDeg - chord.deg) % len) + len) % len;
  return rel === 0 || rel === 2 || rel === 4 || (chord.seventh && rel === 6);
}

// ---------------------------------------------------------------- generator
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Density = 0 | 1 | 2;

const RHYTHMS: Record<Density, number[][]> = {
  0: [[0, 6, 10], [0, 3, 8, 14], [0, 8, 11], [2, 6, 12], [0, 6, 12]],
  1: [[0, 3, 6, 10, 12], [0, 2, 4, 8, 11, 14], [0, 3, 6, 8, 12, 14], [2, 4, 7, 10, 12], [0, 4, 6, 10, 13]],
  2: [[0, 2, 3, 6, 8, 10, 11, 14], [0, 1, 4, 6, 8, 9, 12, 14], [0, 2, 4, 6, 8, 10, 12, 14], [0, 3, 4, 6, 8, 11, 12, 15]],
};

// bass patterns: R = chord root, F = fifth, O = octave, A = approach note to the next chord, ~ = hold, . = rest
const BASS: Record<Density, string[]> = {
  0: ['R ~ ~ ~ ~ ~ . . R ~ ~ ~ F ~ . .', 'R ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ . . A .', 'R ~ ~ . . . R ~ ~ . . . F ~ . .'],
  1: ['R ~ . R . . O . . R . . F . R .', 'R . . R . . R . F . . F . O . A', 'R ~ . . R ~ . . R ~ . . F ~ O .'],
  2: ['. . R . . . R . . . R . . . R .', 'R R . R O . R . R R . R F . O A', 'R . O . R . O . R . O . F . O .'],
};

/** a melody (pluck) or bass line that follows the deck's scale and chords */
export function generate(prog: Program, tr: MelodyTrack, bars: number, density: Density, seed: number): RollData {
  return tr === 'bass' ? genBass(prog, bars, density, seed) : genMelody(prog, bars, density, seed);
}

function genBass(prog: Program, bars: number, density: Density, seed: number): RollData {
  const r = rng(seed), len = prog.scale.length, base = trackBase(prog.root, 'bass');
  const pats = BASS[density];
  const main = pats[Math.floor(r() * pats.length)];
  const alt = pats[Math.floor(r() * pats.length)];
  const notes: Note[] = [];
  for (let b = 0; b < bars; b++) {
    const ch = chordAtBar(prog, b), next = chordAtBar(prog, b + 1);
    const pat = (b % 4 === 3 ? alt : main).split(' ');
    const root = ch.deg > len / 2 + 1 ? ch.deg - len : ch.deg; // keep the bass low
    const nextRoot = next.deg > len / 2 + 1 ? next.deg - len : next.deg;
    let last: Note | null = null;
    pat.forEach((t, s) => {
      if (t === '~') { if (last) last.len++; return; }
      if (t === '.') { last = null; return; }
      const d = t === 'R' ? root : t === 'F' ? root + 4 : t === 'O' ? root + len : nextRoot + (nextRoot > root ? -1 : 1);
      last = { step: b * 16 + s, len: 1, midi: degToMidi(prog.scale, base, d) };
      notes.push(last);
    });
  }
  return { bars, notes };
}

function genMelody(prog: Program, bars: number, density: Density, seed: number): RollData {
  const r = rng(seed), len = prog.scale.length, base = trackBase(prog.root, 'pluck');
  const lo = 0, hi = len * 2; // about two octaves above the pluck register's root
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const rA = pick(RHYTHMS[density]);
  let rB = pick(RHYTHMS[density]);
  for (let n = 0; n < 4 && rB === rA; n++) rB = pick(RHYTHMS[density]);

  // nearest scale degree to `d` that is a tone of the chord
  const snap = (d: number, ch: ChordInfo) => {
    for (let k = 0; k <= len; k++) {
      if (isChordTone(prog, ch, d + k) && d + k <= hi) return d + k;
      if (isChordTone(prog, ch, d - k) && d - k >= lo) return d - k;
    }
    return d;
  };
  const clamp = (d: number) => (d < lo ? lo + (lo - d) : d > hi ? hi - (d - hi) : d);

  // the motif: one bar of steps (as movements in scale degrees), reused on every chord
  const motif = rA.map((_, i) => (i === 0 ? 0 : pick([-2, -1, -1, 1, 1, 2, 0, 3, -3])));
  const answer = rB.map((_, i) => (i === 0 ? 0 : pick([-2, -1, 1, 2, -1, 1, 4, -4])));

  const notes: Note[] = [];
  let cur = snap(len + Math.floor(r() * 3), chordAtBar(prog, 0));
  for (let b = 0; b < bars; b++) {
    const ch = chordAtBar(prog, b);
    const phrasePos = b % 4;
    const last = b === bars - 1;
    // phrase shape: question (motif), repeat, answer (other rhythm), cadence
    let rhythm = phrasePos === 2 ? rB : rA;
    let moves = phrasePos === 2 ? answer : motif;
    // the cadence bar plays the first half of the motif, then holds a long note from beat 3
    if (phrasePos === 3 || last) { rhythm = rA.filter((s) => s < 8).concat([8]); moves = motif; }
    // the first note of the bar lands on a chord tone close to where the line is
    cur = snap(clamp(cur + (phrasePos === 1 ? pick([-1, 1, 2]) : 0)), ch);
    rhythm.forEach((s, i) => {
      let d = i === 0 ? cur : clamp(cur + (moves[i] ?? pick([-1, 1])));
      // strong steps (on the beat) and held notes use chord tones; the rest may pass between them
      if (s % 4 === 0 || (rhythm[i + 1] ?? 16) - s >= 4) d = snap(d, ch);
      const ending = (phrasePos === 3 || last) && i === rhythm.length - 1;
      if (ending) d = snap(last ? (d >= len ? len : 0) + ch.deg : d, ch);
      const nextS = rhythm[i + 1] ?? 16;
      const gap = nextS - s;
      const noteLen = ending ? 16 - s : Math.max(1, Math.min(gap, density === 0 ? gap : Math.max(1, gap - (r() < 0.4 ? 1 : 0))));
      notes.push({ step: b * 16 + s, len: noteLen, midi: degToMidi(prog.scale, base, d) });
      cur = d;
    });
  }
  return { bars, notes };
}
