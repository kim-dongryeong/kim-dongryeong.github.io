// What the song needs next, worked out with plain music-theory rules (no AI, no network). No page code here.
//
// Every rule looks at a song and may offer one new version of its code. A rule's offer only counts when the new
// code can be read, really changes the music, and makes the same rule fall silent, so no idea can repeat itself.

import { parse, parsePitch, pitchToMidi, chordMidis, trackBase, TRACK_KO, type Program, type TrackName, type Params } from './lang';
import { readLine, writeLine, setSetting, toBars, fromBars, splitMark, joinMark, noteLen, fixTies, regrid, readPad, writePad, chordInfo, degName, setSlides, isUneasy, halfAbove, DRUM_TRACKS, type PadLine, type Role } from './model';
import { generate, rollToBody, midiToToken, type Note } from './melody';
import { PRESETS, songAt, type Preset } from './presets';
import { t, tr as say } from './i18n';

export type Group = 'rhythm' | 'bass' | 'harmony' | 'melody' | 'sound' | 'song';
export type Style = 'house' | 'techno' | 'lofi' | 'ambient' | 'synth' | 'break' | 'psy' | 'trance' | 'hiphop' | 'trap' | 'dubstep' | 'dnb' | 'garage' | 'free';
/** kicks that step around the beat: an even kick would turn these into something else */
const BROKEN: Style[] = ['hiphop', 'trap', 'dubstep', 'dnb', 'garage'];
/** one bass note and one chord held for a long time is the point here, not something to repair */
const STILL: Style[] = ['techno', 'ambient', 'psy', 'dubstep', 'dnb', 'trap'];
export interface Idea { id: string; group: Group; score: number; title: string; why: string; code: string; tracks: TrackName[]; special?: 'arrange' }
type Offer = { score: number; title: string; why: string; code: string; tracks: TrackName[]; special?: 'arrange' } | null;
interface Rule { id: string; group: Group; run(s: Song): Offer }

const mod = (a: number, n: number) => ((a % n) + n) % n;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const isRest = (tok: string) => tok === '.' || tok === '~' || tok === '_';
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

// ------------------------------------------------------------------ reading a song
/** a written step or note: cell index, place in the bar counted in 16ths, length in 16ths */
interface Hit { i: number; pos: number; len: number; cells: number; tok: string; midi: number }
interface ChordAt { deg: number; seventh: boolean }

/** the styles of the songs in the list; the first twelve songs are read from their sound alone, like anything written by hand */
const STYLE_OF: Record<string, Style> = { deep: 'free', dawn: 'free', lofi: 'free', techno: 'free', dub: 'free', acid: 'free', minimal: 'free', melodic: 'free', hardtechno: 'free', industrial: 'free', garage: 'garage', futuregarage: 'garage', amapiano: 'garage', uplifting: 'trance', boombap: 'hiphop', gfunk: 'hiphop', triphop: 'hiphop' };
const styleOf = (p: Preset): Style => STYLE_OF[p.id] ?? ({ house: 'house', techno: 'techno', psy: 'psy', hiphop: 'trap', dubstep: 'dubstep', dnb: 'dnb', ambient: 'ambient', more: 'free' } as const)[p.family];
/** the listed song this one grew from: its first line is still that song's, or it was rolled from that genre. A very different tempo means it has become something else. */
function rootOf(src: string, tempo: number): Preset | null {
  const line = src.split('\n', 1)[0].trim(); if (!line.startsWith('//')) return null;
  const p = songAt(line) ?? PRESETS.find((x) => line.endsWith(` · ${x.name}`) || line.endsWith(` · ${x.en}`));
  return p && Math.abs(tempo / p.tempo - 1) <= 0.2 ? p : null;
}

const OWN = new Map<string, Song>();
export class Song {
  src: string; p: Program; ok: boolean; style: Style; tempo: number;
  /** instruments the genre's own song does without: never the first thing to add */
  spare: (tr: TrackName) => boolean = () => false;
  /** the genre's own song, when this one is known to come from it: what it does on purpose is not a fault */
  own: Song | null = null;
  private cache = new Map<string, string[][] | null>();
  constructor(src: string, alone = false) {
    this.src = src;
    const r = parse(src);
    this.p = r.partial; this.ok = !!r.program;
    this.tempo = this.p.tempo ?? 120;
    const root = rootOf(src, this.tempo), known = root && styleOf(root);
    this.style = known && known !== 'free' ? known : this.guess();
    if (root && known !== 'free') { const own = parse(root.code).partial.tracks; this.spare = (tr) => !own[tr]; if (!alone) { if (!OWN.has(root.id)) OWN.set(root.id, new Song(root.code, true)); this.own = OWN.get(root.id)!; } }
  }
  /** written bars of a step track; null when it is missing or plays by itself (an arpeggio) */
  bars(tr: TrackName): string[][] | null {
    if (!this.cache.has(tr)) {
      const tp = this.p.tracks[tr], l = tp?.type === 'steps' ? readLine(this.src, tr) : null;
      this.cache.set(tr, l ? toBars(l.body) : null);
    }
    return this.cache.get(tr)!;
  }
  hits(tr: TrackName, bar: string[]): Hit[] {
    const out: Hit[] = [], k = 16 / bar.length;
    bar.forEach((tok, i) => {
      if (isRest(tok)) return;
      const cells = noteLen(bar, i), core = splitMark(tok).core, pitch = isMelodic(tr) ? parsePitch(core) : null;
      out.push({ i, pos: i * k, len: cells * k, cells, tok, midi: pitch ? pitchToMidi(this.p, tr, pitch) : 0 });
    });
    return out;
  }
  all(tr: TrackName): Hit[][] { return (this.bars(tr) ?? []).map((b) => this.hits(tr, b)); }
  /** does this instrument make any sound? */
  has(tr: TrackName): boolean {
    const tp = this.p.tracks[tr];
    if (!tp || this.p.params[tr].gain <= 0.01) return false;
    if (tp.type === 'steps') return tp.bars.some((b) => b.events.length);
    if (tp.type === 'chords') return tp.chords.some((c) => !c.rest) && (!tp.hits || tp.hits.some((b) => b.events.length));
    return tp.type === 'arp' || tp.density > 0;
  }
  par(tr: TrackName): Params { return this.p.params[tr]; }
  /** lines that run over the bar line cannot be judged by their place in the bar */
  fixed(tr: TrackName) { return this.par(tr).poly === 0; }
  pad(): PadLine | null { const l = readLine(this.src, 'pad'); return l && this.p.tracks.pad?.type === 'chords' ? readPad(l.body) : null; }
  /** the chord of every bar of the loop, shortened to its smallest repeating part */
  chordBars(): (ChordAt | null)[] {
    const pad = this.p.tracks.pad;
    if (pad?.type !== 'chords' || !pad.chords.length) return [];
    const all = pad.chords.flatMap((c) => new Array<ChordAt | null>(pad.every).fill(c.rest ? null : { deg: c.deg, seventh: c.seventh }));
    return shortest(all, (a, b) => a?.deg === b?.deg && a?.seventh === b?.seventh);
  }
  chordName(c: ChordAt) { return chordInfo(this.p, c.deg, c.seventh).name; }
  noteName(midi: number) { const d = this.p.scale.indexOf(mod(midi - this.p.root, 12)); return d >= 0 ? degName(this.p, d) : ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][mod(midi, 12)]; }
  get drums() { return (['kick', 'snare', 'clap'] as TrackName[]).some((x) => this.has(x)); }
  get minorish() { return mod(this.p.scale[2 % this.p.scale.length] - this.p.scale[0], 12) === 3 || this.p.scale[1] === 3; }
  get four() { const k = this.all('kick')[0]; return !!k && this.fixed('kick') && [0, 4, 8, 12].every((x) => k.some((h) => h.pos === x)); }
  /** the clap or snare answers once, in the middle of the bar: everything feels half as fast */
  get half() {
    const b = (['snare', 'clap', 's2'] as TrackName[]).filter((x) => this.has(x) && this.fixed(x)).flatMap((x) => this.all(x)).flat().filter((h) => !/[,?]/.test(h.tok));
    return b.some((h) => h.pos === 8) && !b.some((h) => h.pos === 4 || h.pos === 12);
  }
  /** a snare or clap on the second and the fourth beat */
  get backbeat() { return (['snare', 'clap', 's2'] as TrackName[]).some((x) => this.has(x) && this.fixed(x) && this.all(x).some((b) => [4, 12].every((at) => b.some((h) => h.pos === at)))); }
  /** a bass that fills nearly every 16th (or every 12th) around the kick */
  get running() { const a = this.all('bass'); return a.length > 0 && this.has('bass') && this.fixed('bass') && a.reduce((n, b) => n + b.filter((h) => h.len <= 1.5).length / (this.bars('bass')![a.indexOf(b)].length % 3 ? 1 : 0.75), 0) / a.length >= 10; }
  private guess(): Style {
    const bpm = this.tempo, phr = this.p.scaleName.endsWith('phrygian'), pad0 = this.p.tracks.pad, slow = pad0?.type === 'chords' && pad0.every >= 4, held = this.has('pad') && slow && this.par('pad').reverb >= 0.7;
    const bw = this.has('bass') ? this.par('bass').wave : '', wob = bw === 'growl' || (this.has('bass') && this.par('bass').wobble.some((x) => x > 0));
    // a line of steady notes without drums, under a chord that hardly moves: a sequencer piece, not a dance tune waiting for its kick
    if (!this.drums && bpm < 132 && slow && ((this.has('bass') && count(this, 'bass') >= 8) || (this.has('pluck') && this.bars('pluck') && count(this, 'pluck') >= 8)) && !this.has('hat')) return 'ambient';
    if (this.drums && bpm <= 110 && this.has('air') && !this.four && (held || (this.running && this.has('pad') && this.par('pad').reverb >= 0.8))) return 'ambient';
    if (bw === 'log' && !this.four) return 'garage';
    if (this.drums && !this.four && bpm >= 155 && bpm <= 190) return bw === '808' && !this.backbeat ? 'trap' : 'dnb';
    if (this.drums && !this.four && (bw === '808' || this.half)) {
      if (wob || (bw === 'reese' && this.half)) return 'dubstep';
      if (bw === '808' && this.half) return 'trap';
      if (bw === '808') return bpm <= 110 || bpm >= 125 ? (bpm <= 84 || bpm >= 125 ? 'trap' : 'hiphop') : 'free';
      // half-time without a tell-tale bass: busy hats mean trap, open space means dubstep
      if (bpm >= 125) return count(this, 'hat') >= 7.5 && !wob ? 'trap' : 'dubstep';
    }
    if (this.four && this.running && bpm >= 138 && this.par('kick').drive < 0.3 && this.par('kick').rumble === 0 && bw !== 'reese' && bw !== 'acid') return 'psy';
    if (this.four && bpm >= 130 && bpm <= 145 && this.par('kick').drive < 0.3 && this.par('kick').rumble === 0 && new Set(this.chordBars().map((c) => c?.deg)).size >= 3 && ((this.p.tracks.pluck?.type === 'arp' && this.p.tracks.pluck.rate >= 12) || (!!this.bars('pluck') && count(this, 'pluck') >= 8))) return 'trance';
    if (this.four && bw === 'saw' && this.par('kick').rumble === 0 && bpm >= 134) return new Set(this.chordBars().map((c) => c?.deg)).size >= 4 ? 'trance' : 'psy';
    if (!this.drums) return bpm < 96 && (this.has('pad') || this.has('air')) ? 'ambient' : bpm < 96 ? 'lofi' : bpm < 112 ? 'synth' : bpm <= 126 ? 'house' : 'techno';
    const k = this.par('kick'), w = this.par('bass').wave, hard = k.rumble > 0 || k.drive > 0.1 || ((w === 'acid' || w === 'reese') && this.has('bass')) || (this.has('perc') && this.par('perc').poly > 0);
    if (hard && bpm >= 118) return 'techno';
    // soft chord stabs with long echoes over an even kick: dub techno, slow for techno but not house
    if (this.four && bpm >= 112 && this.p.tracks.pad?.type === 'chords' && this.p.tracks.pad.hits && this.has('pad') && this.par('pad').delay >= 0.6) return 'techno';
    if (this.four) return bpm >= 127 || (phr && bpm >= 112) ? 'techno' : bpm >= 112 ? 'house' : bpm >= 92 ? 'synth' : 'free';
    if (!this.has('kick')) return bpm < 96 ? 'lofi' : bpm < 112 ? 'synth' : bpm <= 126 ? 'house' : 'techno';
    // chopped chords or none at all, and no crackle: hip-hop rather than lo-fi
    const chopped = !this.has('pad') || (pad0?.type === 'chords' && !!pad0.hits), beat = this.has('snare') || this.has('clap');
    if (beat && bpm >= 78 && (bpm <= 95 ? chopped && this.p.vinyl === 0 && this.has('bass') : bpm <= 104 && this.all('kick').some((b) => b.some((h) => h.pos % 4 !== 0)))) return 'hiphop';
    return bpm <= 95 ? 'lofi' : bpm >= 120 && (this.has('snare') || this.has('clap')) ? 'break' : 'free';
  }
}
const isMelodic = (tr: TrackName) => tr === 'bass' || tr === 'pluck';
function shortest<T>(a: T[], eq: (x: T, y: T) => boolean): T[] {
  for (let n = 1; n < a.length; n++) if (a.length % n === 0 && a.every((x, i) => eq(x, a[i % n]))) return a.slice(0, n);
  return a;
}
const pcsOf = (p: Program, c: ChordAt) => new Set(chordMidis(p, c).notes.map((m) => mod(m, 12)));
/** A note one piano key above a chord note, without belonging to the chord, rubs against it. One key below is a
 *  sweet tension in a melody (the 9th over a minor chord), but down in the bass it turns to mud as well. */
const rubs = (pcs: Set<number>, midi: number, bass: boolean) => { const pc = mod(midi, 12); return !pcs.has(pc) && (pcs.has(mod(pc - 1, 12)) || (bass && pcs.has(mod(pc + 1, 12)))); };
const rootPc = (p: Program, c: ChordAt) => mod(p.root + p.scale[mod(c.deg, p.scale.length)], 12);
/** the chord of every bar over one full round; null where the rhythm of the chords leaves the whole bar silent */
function soundingChords(p: Program): { slot: number; c: ChordAt | null }[] {
  const pad = p.tracks.pad; if (pad?.type !== 'chords' || !pad.chords.length) return [];
  const loop = pad.chords.length * pad.every, arp = p.tracks.pluck?.type === 'arp', round = pad.hits && !arp ? Math.min(64, lcm(loop, pad.hits.length)) : loop;
  return Array.from({ length: round }, (_, b) => {
    const slot = Math.floor(b / pad.every) % pad.chords.length, c = pad.chords[slot];
    return { slot, c: c.rest || (pad.hits && !arp && !pad.hits[b % pad.hits.length].events.length) ? null : { deg: c.deg, seventh: c.seventh } };
  });
}
/** slots of the chord line that are heard at least once */
const heardSlots = (p: Program) => new Set(soundingChords(p).filter((x) => x.c).map((x) => x.slot));
/** the chords as they are heard, so that a change nobody can hear does not count as one */
const tracksHeard = (p: Program) => { const pad = p.tracks.pad; return pad?.type === 'chords' ? { ...p.tracks, pad: [soundingChords(p).map((x) => x.c), pad.hits] } : p.tracks; };
const sig = (p: Program) => JSON.stringify([p.tempo, p.swing, p.root, p.scale, p.vinyl, p.params, tracksHeard(p)], (k, v) => (k === 'line' || k === 'id' || k === 'ids' ? undefined : v));

/** name of the most common feel, used inside sentences */
export const styleName = (s: Style) => ({ house: t`하우스`, techno: t`테크노`, lofi: t`로파이`, ambient: t`앰비언트`, synth: t`신스웨이브`, break: t`브레이크비트`, psy: t`싸이트랜스`, trance: t`트랜스`, hiphop: t`힙합`, trap: t`트랩`, dubstep: t`덥스텝`, dnb: t`드럼앤드베이스`, garage: t`개러지`, free: '' })[s];

// ------------------------------------------------------------------ writing
const put = (s: Song, tr: TrackName, bars: string[][]) => writeLine(s.src, tr, fromBars(shortest(fixTies(bars), same)));
/** cells fine enough to reach every listed place of the bar, or null when this line's grid cannot (12 steps, for instance) */
function fine(bars: string[][], places: number[], melodic = false): string[][] | null {
  const fits = (b: string[]) => places.every((x) => Number.isInteger((x * b.length) / 16));
  if (bars.every(fits)) return bars.map((b) => [...b]);
  return bars.every((b) => 16 % b.length === 0) ? regrid(bars, 16, melodic)?.map((b) => [...b]) ?? null : null;
}
const cell = (bar: string[], pos: number) => (pos * bar.length) / 16;
/** change the pitch of a written note and keep its accent and its chance mark */
function repitch(p: Program, tr: 'bass' | 'pluck', tok: string, midi: number): string {
  const m = splitMark(tok);
  return joinMark({ ...m, accent: m.accent || m.core === 'X', core: midiToToken(p, tr, midi) });
}
/** scale notes of a track from low to high */
function ladder(p: Program, tr: TrackName, lo: number, hi: number): number[] {
  const base = trackBase(p.root, tr), out: number[] = [];
  for (let o = -3; o <= 4; o++) for (const x of p.scale) { const m = base + x + 12 * o; if (m >= lo && m <= hi) out.push(m); }
  return out;
}
/** nearest note of a set of pitch classes; ties go down for bass, up for melodies */
function nearest(midi: number, pcs: Set<number>, down: boolean): number {
  for (let k = 0; k < 12; k++) for (const d of down ? [-k, k] : [k, -k]) if (pcs.has(mod(midi + d, 12))) return midi + d;
  return midi;
}
/** keep a bass note where speakers can play it and it still sounds low */
const low = (m: number) => { while (m < 26) m += 12; while (m > 50) m -= 12; return m; };

/** Write a new chord line, and bring the bass and melody along: a bar that belonged to a chord moves with it. */
export function rechord(src: string, next: PadLine): string {
  const s = new Song(src), old = s.pad();
  const out = writeLine(src, 'pad', writePad(next));
  if (!old || !old.chords.length || !next.chords.length) return out;
  const p = s.p, q = parse(out).partial, oldPad = p.tracks.pad, newPad = q.tracks.pad;
  if (oldPad?.type !== 'chords' || newPad?.type !== 'chords') return out;
  const oldLen = oldPad.chords.length * oldPad.every, newLen = newPad.chords.length * newPad.every;
  let res = out;
  // a lead that plays the bass line in another octave is part of the bass: it has to go where the bass goes
  const doubles = (b: number) => { const x = s.all('bass'), y = s.all('pluck'); if (!x.length || !y.length) return false; const u = x[b % x.length], v = y[b % y.length]; return u.length > 0 && u.length === v.length && u.every((h, i) => h.pos === v[i].pos && mod(h.midi - v[i].midi, 12) === 0); };
  for (const tr of ['bass', 'pluck'] as const) {
    const bars = s.bars(tr);
    if (!bars || !s.fixed(tr)) continue;
    // over a single chord every bar of a riff keeps its place: only its pitch goes along with the new chords
    const inPlace = oldPad.chords.every((c) => !c.rest && c.deg === oldPad.chords[0].deg) && (bars.length % newLen === 0 || newLen % bars.length === 0);
    const loops = Math.max(1, Math.ceil(bars.length / (inPlace ? newLen : oldLen))), total = newLen * loops;
    if (total > 16) continue;
    const made: string[][] = [];
    for (let b = 0; b < total; b++) {
      const k = Math.floor((b % newLen) / newPad.every), o = b % newPad.every, was = k % oldPad.chords.length;
      const from = Math.floor(b / newLen) * oldLen + was * oldPad.every + Math.min(o, oldPad.every - 1);
      // a bar that already sounded over this chord stays where it is, so a long melody keeps its variety
      const here = b % (oldLen * loops), stays = Math.floor((here % oldLen) / oldPad.every) === was || (oldPad.chords[Math.floor((here % oldLen) / oldPad.every)].deg === oldPad.chords[was].deg);
      const src0 = inPlace ? b : stays && newLen === oldLen ? here : from, bar = bars[src0 % bars.length], a = oldPad.chords[was], c = newPad.chords[k];
      if (a.rest || c.rest || (a.deg === c.deg && a.seventh === c.seventh)) { made.push([...bar]); continue; }
      const hits = s.hits(tr, bar), pcs = pcsOf(q, c), copy = [...bar];
      const follows = (tr === 'bass' || doubles(src0)) && hits.length > 0 && mod(hits[0].midi, 12) === rootPc(p, a);
      if (follows) {
        const n = p.scale.length, step = mod(c.deg - a.deg + Math.floor(n / 2), n) - Math.floor(n / 2), all = ladder(p, tr, 0, 110);
        const moved = hits.map((h) => { const at = all.indexOf(h.midi); return at < 0 ? h.midi : all[at + step]; });
        const lift = tr === 'bass' && Math.min(...moved) < 26 ? 12 : 0;
        hits.forEach((h, j) => { copy[h.i] = repitch(p, tr, h.tok, moved[j] + lift); });
      } else for (const h of hits) if ((h.pos % 4 === 0 || h.len >= 2) && rubs(pcs, h.midi, tr === 'bass')) copy[h.i] = repitch(p, tr, h.tok, nearest(h.midi, pcs, tr === 'bass'));
      made.push(copy);
    }
    const body = fromBars(shortest(fixTies(made), same));
    if (body !== fromBars(shortest(bars, same))) res = writeLine(res, tr, body);
  }
  return res;
}

/** bass line for the song's chords. R root, F the chord's fifth, O root an octave up, ~ hold */
export function bassBody(src: string, pattern: string): string {
  const s = new Song(src), all = s.chordBars(), loop = all.length && all.length <= 16 ? all : [{ deg: 0, seventh: false }];
  let last: ChordAt = { deg: 0, seventh: false };
  const lad = ladder(s.p, 'bass', 0, 110), base = trackBase(s.p.root, 'bass'), n = s.p.scale.length;
  return fromBars(shortest(loop.map((c) => {
    last = c ?? last;
    const d = mod(last.deg, n), deep = lad.indexOf(base) + (d > n / 2 ? d - n : d), root = lad[deep] < 26 ? deep + n : deep;
    return pattern.split(' ').map((x) => {
      const m = splitMark(x);
      const at = m.core === 'R' ? root : m.core === 'F' ? root + 4 : m.core === 'O' ? root + n : -1;
      return at < 0 ? x : joinMark({ ...m, core: midiToToken(s.p, 'bass', lad[at]) });
    });
  }), same));
}
const BASS: Record<Style, string> = {
  house: 'R ~ . R . . O . . R . . F . R .', techno: '. . R . . . R . . . R . . . R R', lofi: 'R ~ ~ . . . . R . . R ~ . . . .', ambient: 'R ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  synth: 'R . R . R . R . R . R . R . O .', break: 'R ~ ~ ~ ~ ~ . . . . R ~ ~ . . .',
  psy: '. R R R . R R R . R R R . R R R', trance: '. . R . . . R . . . R . . . R .', hiphop: 'R ~ . . . . . R . . F ~ . . . .', trap: 'R ~ ~ ~ ~ ~ . . . . R ~ ~ . . .', dubstep: 'R ~ ~ ~ . . R ~ . . R ~ ~ . . .', dnb: 'R ~ ~ ~ . . . . . . R ~ ~ . . .', garage: 'R . . R . . . . R . . F . . . .', free: 'R . . R . . R . . . R . F . . .',
};

// ------------------------------------------------------------------ chords: which one next
/** chords that close a loop by pulling back to the first one, in this scale. Empty when a five-note scale has none. */
function closers(p: Program): number[] {
  if (p.scale.length !== 7) return [];
  const q = (d: number) => [2, 4].map((k) => mod(p.scale[mod(d + k, 7)] - p.scale[d], 12)).join();
  // the fifth step pulls hardest when its chord is major; where it is not, the chord one step below home does the job
  return q(4) === '4,7' ? [4] : q(6) === '3,6' ? [4] : [6, ...(q(4) === '3,7' ? [4] : [])];
}
export interface NextChord { deg: number; score: number; shared: number }
/** every other chord ranked as a follow-up to `from`: how the root moves, notes in common, and where it leads */
export function nextChords(p: Program, from: number, to?: number): NextChord[] {
  const n = p.scale.length, a = pcsOf(p, { deg: from, seventh: false });
  const MOVE: Record<number, number> = { 3: 3, 5: 2.2, 1: 2, 4: 1.6, 6: 1.4, 2: 0.6 };
  const step = (x: number, y: number) => MOVE[n === 7 ? mod(y - x, 7) : [0, 1, 3, 4, 6][mod(y - x, 5)]] ?? 0;
  const out: NextChord[] = [];
  for (let deg = 0; deg < n; deg++) {
    if (deg === mod(from, n) || (to !== undefined && deg === mod(to, n))) continue;
    const b = pcsOf(p, { deg, seventh: false }), shared = [...b].filter((x) => a.has(x)).length, info = chordInfo(p, deg, false);
    let score = step(from, deg) + shared * 0.4 + (to === undefined ? 0 : step(deg, to) * 0.6);
    if (/dim|aug/.test(info.name)) score -= 4;
    if (chordInfo(p, mod(from, n), false).role === 'away' && info.role === 'pull') score += 0.8;
    out.push({ deg, score, shared });
  }
  return out.sort((x, y) => y.score - x.score || x.deg - y.deg);
}
const token = (p: Program, deg: number, seventh: boolean) => chordInfo(p, deg, seventh).token;
/** a four-chord loop that suits each scale, as scale steps from 0 */
const PROG: Record<string, number[]> = {
  major: [0, 4, 5, 3], minor: [0, 5, 2, 6], dorian: [0, 3, 0, 6], phrygian: [0, 1, 0, 6], lydian: [0, 1, 0, 4],
  mixolydian: [0, 6, 3, 0], locrian: [0, 1, 5, 6], harmonic: [0, 5, 3, 4], pentatonic: [0, 2, 1, 3], minpent: [0, 2, 1, 3],
};
const scaleId = (p: Program) => ({ ionian: 'major', aeolian: 'minor' } as Record<string, string>)[p.scaleName.split(' ')[1]] ?? p.scaleName.split(' ')[1] ?? 'minor';
const progOf = (p: Program) => PROG[scaleId(p)] ?? PROG.minor;

// ------------------------------------------------------------------ rules
const KICK: Record<Style, string> = {
  house: 'x . . . x . . . x . . . x . . .', techno: 'X . . . x . . . x . . . x . . .', lofi: 'x . . . . . . x . . x . . . . .', ambient: 'x . . . . . . . . . . . . . . .',
  synth: 'x . . . x . . . x . . . x . . .', break: 'x . . . . . . . . . x . . . . .', free: 'x . . . . . . . x . x . . . . .',
  psy: 'x . . . x . . . x . . . x . . .', trance: 'x . . . x . . . x . . . x . . .', hiphop: 'x . . . . . . x . . x . . . . .', trap: 'x . . . . . x . . . x . . . . .', dubstep: 'x . . . . . x . . . . . . . . .', dnb: 'x . . . . . . . . . x . . . . .', garage: 'x . . . . . . . . . x . . . . .',
};
const HAT: Record<Style, string> = {
  house: '. . o . . . o . . . o . . . o .', techno: '. . o . . . o . . . o . . . o .', lofi: 'x . x? . x . x . x . x? . x . x x?', ambient: '. . . . . . x? . . . . . . . x? .',
  synth: 'x . X . x . X . x . X . x . X .', break: 'x . X . x . o . x . X . x . o .', free: 'x . x . x . x . x . x . x . o .',
  psy: '. . o . . . o . . . o . . . o .', trance: '. . o . . . o . . . o . . . o .', hiphop: 'x . x . x . x . x . x . x . x .', trap: 'x . x . x . x . x . x . x . x .', dubstep: 'x . . x . . x . . . x . . . x .', dnb: 'x . x . x . o . x . x . x . o .', garage: '. . x . . . x . . . x . . . x x?',
};
const ACCENT = { X: 'X', O: 'O' } as Record<string, string>;
const count = (s: Song, tr: TrackName) => { const a = s.all(tr); return a.length ? a.reduce((n, b) => n + b.length, 0) / a.length : 0; };
/** drum hits in a bar; a very quiet one (,) fills a third as much room */
const busy = (s: Song) => DRUM_TRACKS.reduce((n, x) => n + (s.has(x) ? count(s, x) - (s.bars(x) ? s.all(x).flat().filter((h) => h.tok.startsWith(',')).length / s.all(x).length : 0) * (2 / 3) : 0), 0);
const fastGrid = (s: Song) => s.style === 'house' || s.style === 'techno';
const trancy = (s: Song) => s.style === 'psy' || s.style === 'trance';
const broken = (s: Song) => BROKEN.includes(s.style);
const still = (s: Song) => STILL.includes(s.style);
/** still styles that were not read as techno or ambient before */
const held = (s: Song) => still(s) && s.style !== 'techno' && s.style !== 'ambient';
const beatTrack = (s: Song): TrackName | null => (['snare', 'clap', 'hat'] as TrackName[]).find((x) => s.bars(x) && s.has(x)) ?? null;
/** is there anything on the in-between 16ths? Swing only moves those */
const offSixteenths = (s: Song) => [...DRUM_TRACKS, 'bass' as const, 'pluck' as const].some((x) => s.has(x) && s.all(x).some((b) => b.some((h) => Math.floor(h.pos) % 2 === 1)))
  || (s.p.tracks.pluck?.type === 'arp' && s.p.tracks.pluck.rate >= 12);
const offer = (score: number, tracks: TrackName[], title: string, why: string, code: string): Offer => ({ score, tracks, title, why, code });
const level = (s: Song, tr: TrackName, name: string, v: number | string) => setSetting(s.src, `${tr}.${name}`, String(v));

const RULES: Rule[] = [
  // ---- rhythm
  { id: 'r.kick', group: 'rhythm', run: (s) => {
    if (s.has('kick') || s.par('kick').gain <= 0.01) return null;
    const calm = s.style === 'ambient';
    return offer(calm ? 24 : s.spare('kick') ? 22 : 96, ['kick'], t`킥으로 걸음 만들기`, calm ? t`마디가 시작될 때마다 낮은 쿵 소리가 한 번 나서, 떠다니던 소리에 천천히 숨 쉬는 박자가 생겨요.`
      : s.style === 'lofi' || s.style === 'break' || s.style === 'free' || broken(s) ? t`쿵 소리가 조금 비껴 떨어져서, 어깨가 먼저 움직이는 박자가 생겨요.` : t`쿵 소리가 네 박을 고르게 짚어서, 발이 저절로 따라가는 바닥이 생겨요.`, writeLine(s.src, 'kick', KICK[s.style]));
  } },
  { id: 'r.down', group: 'rhythm', run: (s) => {
    const b = s.bars('kick');
    if (!b || !s.has('kick') || !s.fixed('kick') || s.hits('kick', b[0]).some((h) => h.pos === 0)) return null;
    const c = b.map((x) => [...x]); c[0][0] = 'x';
    return offer(78, ['kick'], t`첫 박에 킥 놓기`, t`지금은 마디의 맨 처음이 비어 있어요. 거기서 쿵 하고 울리면 어디가 시작인지 귀로 바로 알 수 있어요.`, put(s, 'kick', c));
  } },
  { id: 'r.back', group: 'rhythm', run: (s) => {
    if (!s.has('kick') || s.style === 'ambient') return null;
    const back = (['snare', 'clap', 's2'] as TrackName[]).some((x) => s.has(x) && (!s.fixed(x) || s.all(x).some((b) => b.some((h) => h.pos === 4 || h.pos === 12))));
    if (back || s.half) return null;
    // this genre answers the kick somewhere else, or not with a clap at all
    if (s.own && !s.own.backbeat && !s.own.half && (['snare', 'clap', 's2'] as TrackName[]).some((x) => s.own!.has(x))) return null;
    const spare = s.spare('snare') && s.spare('clap');
    if (s.style === 'trap' || s.style === 'dubstep') {
      const tr: TrackName = s.style === 'trap' ? 'clap' : 'snare', b = s.bars(tr), c = b && fine(b, [8]); if (b && !c) return null;
      for (const x of c ?? []) x[cell(x, 8)] = 'x';
      return offer(92, [tr], tr === 'clap' ? t`마디 한가운데에 클랩 넣기` : t`마디 한가운데에 스네어 넣기`, t`한 마디에 한 번만 짝 하고 울려요. 드럼은 빠른데 몸은 절반 빠르기로 천천히 흔들려요.`, c ? put(s, tr, c) : writeLine(s.src, tr, '. . . . . . . . x . . . . . . .'));
    }
    const order: TrackName[] = fastGrid(s) || trancy(s) || s.style === 'garage' ? ['clap', 'snare'] : ['snare', 'clap'];
    const tr = order.find((x) => !s.bars(x)) ?? order[0], b = s.bars(tr);
    let code: string;
    if (!b) code = writeLine(s.src, tr, '. . . . x . . . . . . . x . . .');
    else { const c = fine(b, [4, 12]); if (!c) return null; for (const x of c) for (const at of [4, 12]) x[cell(x, at)] = 'x'; code = put(s, tr, c); }
    return offer(spare ? 21 : s.style === 'psy' ? 45 : s.has('hat') && s.has('bass') && s.has('pad') ? 58 : 92, [tr], tr === 'clap' ? t`2박과 4박에 클랩 넣기` : t`2박과 4박에 스네어 넣기`, t`쿵 다음에 짝 소리가 대답해서, 손뼉을 치고 싶은 자리가 생겨요.`, code);
  } },
  { id: 'r.hat', group: 'rhythm', run: (s) => (s.has('hat') || s.has('ride') || s.par('hat').gain <= 0.01 ? null
    : offer(s.style === 'ambient' ? 26 : s.spare('hat') ? 23 : 86, ['hat'], t`하이햇으로 사이 채우기`, t`쿵과 쿵 사이에 작은 칙 소리가 들어가서, 같은 빠르기인데도 앞으로 나아가는 느낌이 나요.`, writeLine(s.src, 'hat', HAT[s.style]))) },
  { id: 'r.hatoff', group: 'rhythm', run: (s) => {
    const b = s.bars('hat');
    if (!(fastGrid(s) || trancy(s)) || !s.four || !b || !s.has('hat') || !s.fixed('hat') || (['hat', 'ride'] as TrackName[]).some((k) => s.all(k).some((x) => x.some((h) => h.pos % 4 === 2)))) return null;
    const c = fine(b, [2, 6, 10, 14]); if (!c) return null;
    for (const x of c) for (const at of [2, 6, 10, 14]) if (x[cell(x, at)] === '.') x[cell(x, at)] = 'o';
    return offer(63, ['hat'], t`박과 박 사이에 긴 하이햇 열기`, t`쿵 치이 쿵 치이 하고 번갈아 들려요. ${styleName(s.style)}가 몸을 튕기게 만드는 소리가 바로 이거예요.`, put(s, 'hat', c));
  } },
  { id: 'r.crowd', group: 'rhythm', run: (s) => {
    const b = s.bars('hat'), total = DRUM_TRACKS.reduce((n, x) => n + (s.has(x) ? count(s, x) : 0), 0);
    if (!b || trancy(s) || broken(s) || !s.fixed('hat') || (s.own && busy(s) <= busy(s.own) * 1.1) || busy(s) < (s.style === 'techno' ? 30 : 26) || count(s, 'hat') < 11) return null;
    const c = b.map((x) => x.map((tok, i) => (((i * 16) / x.length) % 2 === 1 ? '.' : tok)));
    return offer(61, ['hat'], t`하이햇 절반 비우기`, t`한 마디에 드럼이 ${Math.round(total)}번이나 울려요. 사이사이를 비우면 남은 소리가 더 또렷하고 세게 들려요.`, put(s, 'hat', c));
  } },
  { id: 'r.kickcrowd', group: 'rhythm', run: (s) => {
    const b = s.bars('kick');
    if (!b || broken(s) || s.style === 'psy' || !s.fixed('kick') || !s.all('kick').some((x) => x.length > 8)) return null;
    const c = b.map((x) => x.map((tok, i) => (((i * 16) / x.length) % 4 === 0 ? tok : '.')));
    return offer(67, ['kick'], t`킥을 네 박만 남기기`, t`쿵 소리가 너무 촘촘하면 한 덩어리로 웅웅거려요. 네 번만 남기면 한 방 한 방이 묵직해져요.`, put(s, 'kick', c));
  } },
  { id: 'r.hatflat', group: 'rhythm', run: (s) => {
    const b = s.bars('hat'), a = s.all('hat');
    if (!b || !s.fixed('hat') || count(s, 'hat') < 8 || a.some((x) => x.some((h) => /[XOo?!,]/.test(h.tok)))) return null;
    if (!a.every((x) => x.some((h) => h.pos % 4 === 2))) return null;
    const c = b.map((x) => x.map((tok, i) => (!isRest(tok) && ((i * 16) / x.length) % 4 === 2 ? ACCENT[tok.toUpperCase()] ?? tok : tok)));
    return offer(44, ['hat'], t`하이햇에 세고 여림 주기`, t`지금은 모두 같은 세기라 기계처럼 들려요. 하나 걸러 하나를 세게 치면 사람이 흔드는 것 같은 물결이 생겨요.`, put(s, 'hat', c));
  } },
  { id: 'r.ghost', group: 'rhythm', run: (s) => {
    // the empty space of a half-time beat is the beat; a psytrance drum is a machine on purpose
    if (s.style === 'ambient' || s.style === 'psy' || s.half || s.style === 'trap' || s.style === 'dubstep') return null;
    const tr = (['snare', 'clap'] as TrackName[]).find((x) => s.has(x) && s.bars(x));
    if (!tr || !s.fixed(tr) || count(s, tr) > 3 || s.all(tr).some((x) => x.some((h) => /[?,]/.test(h.tok)))) return null;
    const at = s.style === 'lofi' || s.style === 'break' || broken(s) ? [7] : [15], c = fine(s.bars(tr)!, at);
    if (!c || c[c.length - 1][cell(c[c.length - 1], at[0])] !== '.') return null;
    c[c.length - 1][cell(c[c.length - 1], at[0])] = 'x?';
    return offer(36, [tr], tr === 'clap' ? t`클랩 하나를 가끔만 넣기` : t`스네어 하나를 가끔만 넣기`, t`두 번에 한 번꼴로 작은 대답이 끼어들어서, 같은 마디가 반복돼도 매번 조금 다르게 들려요.`, put(s, tr, c));
  } },
  { id: 'r.fill', group: 'rhythm', run: (s) => {
    const tr = beatTrack(s);
    if (!tr || !s.has('kick') || s.style === 'ambient' || s.half || DRUM_TRACKS.some((x) => s.par(x).fill > 0)) return null;
    return offer(39, [tr], t`8마디마다 드럼으로 채우기`, t`여덟 마디가 끝날 때 마지막 한 박이 두르르 굴러서, 곧 새 단락이 시작된다고 귀띔해 줘요.`, level(s, tr, 'fill', 8));
  } },
  { id: 'r.swing', group: 'rhythm', run: (s) => {
    if (!['lofi', 'house', 'hiphop', 'garage'].includes(s.style) || s.p.swing > 0 || !offSixteenths(s)) return null;
    return offer(s.style === 'lofi' ? 64 : 45, [], t`박자를 살짝 출렁이게 하기`, s.style === 'lofi' ? t`사이 소리들이 조금 늦게 나와서, 힘을 빼고 걷는 듯한 로파이 특유의 느긋함이 생겨요.` : t`사이 소리들이 아주 조금 늦게 나와서, 딱딱하던 박자가 둥글게 출렁여요.`, setSetting(s.src, 'swing', s.style === 'lofi' ? '0.24' : s.style === 'hiphop' ? '0.16' : s.style === 'garage' ? '0.18' : '0.12'));
  } },
  { id: 'r.overswing', group: 'rhythm', run: (s) => (s.p.swing > (s.style === 'garage' ? 0.4 : 0.25) && s.tempo >= 118 && (s.four || !s.has('kick')) && offSixteenths(s)
    ? offer(53, [], t`출렁임 줄이기`, t`이 빠르기에서는 늦게 나오는 소리가 다음 박에 걸려 넘어지듯 들려요. 줄이면 다시 매끄럽게 달려요.`, setSetting(s.src, 'swing', '0.1')) : null) },
  { id: 'r.sync', group: 'rhythm', run: (s) => {
    const b = s.bars('kick'), a = s.all('kick');
    if (!b || !s.fixed('kick') || s.style === 'ambient' || s.style === 'techno' || s.style === 'house' || trancy(s) || s.half || s.style === 'trap' || s.style === 'dubstep' || !a.every((x) => x.length > 0 && x.length <= 3 && x.every((h) => h.pos % 8 === 0))) return null;
    const c = fine(b, [10]); if (!c) return null;
    for (const x of c) x[cell(x, 10)] = 'x';
    return offer(43, ['kick'], t`킥 하나를 박자 사이에 더하기`, t`예상보다 조금 늦은 자리에서 쿵이 한 번 더 나서, 똑바로 걷던 박자가 춤추듯 걸어요.`, put(s, 'kick', c));
  } },

  // ---- bass
  { id: 'b.none', group: 'bass', run: (s) => (s.has('bass') || s.par('bass').gain <= 0.01 ? null
    : offer(s.par('kick').rumble > 0.3 && s.has('kick') ? 28 : s.has('pad') || s.has('kick') ? 89 : 70, ['bass'], t`베이스 깔기`, s.chordBars().length > 1 ? t`화음이 바뀔 때마다 그 화음의 가장 중요한 음을 낮게 눌러 줘서, 곡의 바닥이 꽉 차요.` : t`배로 느껴지는 낮은 소리가 생겨서, 드럼과 멜로디가 한 곡으로 묶여요.`, writeLine(s.src, 'bass', bassBody(s.src, BASS[s.style])))) },
  { id: 'b.follow', group: 'bass', run: (s) => {
    const b = s.bars('bass'), loop = s.chordBars(), a = s.all('bass');
    if (!b || !s.has('bass') || !s.fixed('bass') || loop.length < 2 || loop.length > 16 || b.length >= loop.length || loop.length % b.length) return null;
    const first = loop.find((c) => c);
    if (!first || mod((a[0][0] ?? { midi: -1 }).midi, 12) !== rootPc(s.p, first) || !a.every((x) => same(x.map((h) => h.tok), a[0].map((h) => h.tok)))) return null;
    const lad = ladder(s.p, 'bass', 0, 110), n = s.p.scale.length;
    let last = first;
    const c = loop.map((ch, i) => {
      last = ch ?? last;
      const d = mod(last.deg - first.deg + Math.floor(n / 2), n) - Math.floor(n / 2), bar = [...b[i % b.length]], hs = a[i % b.length];
      const to = hs.map((h) => { const k = lad.indexOf(h.midi); return k < 0 ? h.midi : lad[k + d]; }), lift = Math.min(...to) < 26 ? 12 : 0;
      hs.forEach((h, j) => { bar[h.i] = repitch(s.p, 'bass', h.tok, to[j] + lift); });
      return bar;
    });
    return offer(still(s) ? 30 : 76, ['bass'], t`베이스가 화음을 따라가게 하기`, t`지금 베이스는 화음이 바뀌어도 제자리예요. 리듬은 그대로 두고 음만 화음을 따라 옮기면, 한 걸음씩 걸어가는 이야기가 들려요.`, put(s, 'bass', c));
  } },
  { id: 'b.clash', group: 'bass', run: (s) => {
    const fix = pedal(s) ? null : clashBass(s);
    return fix && offer(s.style === 'techno' || held(s) ? 35 : 81, ['bass'], t`부딪히는 베이스 음 옮기기`, t`${fix.bar}번째 마디의 베이스 ${fix.from}, 화음 ${fix.chord} 안의 음과 바로 옆이라 탁하게 울려요. 그 마디의 베이스를 화음에 맞춰 옮기면 맑아져요.`, put(s, 'bass', fix.bars));
  } },
  { id: 'b.root', group: 'bass', run: (s) => {
    const b = s.bars('bass'), loop = s.chordBars(), a = s.all('bass');
    if (!b || !s.has('bass') || !s.fixed('bass') || loop.length < 2 || pedal(s)) return null;
    const total = lcm(b.length, loop.length);
    if (total > 16 || new Set(a.flat().map((h) => mod(h.midi, 12))).size < 2) return null;
    let bad = 0, far = 0;
    const c = Array.from({ length: total }, (_, i) => {
      const bar = [...b[i % b.length]], ch = loop[i % loop.length], prev = loop[mod(i - 1, loop.length)], h = a[i % b.length][0];
      if (!ch || !h || h.pos > 3 || (prev && prev.deg === ch.deg) || mod(h.midi, 12) === rootPc(s.p, ch)) return bar;
      bad++; if (!pcsOf(s.p, ch).has(mod(h.midi, 12))) far++;
      return shiftBar(s, bar, a[i % b.length], h.midi, rootPc(s.p, ch));
    });
    return bad ? offer(far && !(s.style === 'techno' || held(s)) ? 58 : 33, ['bass'], t`화음이 바뀌는 순간에 베이스도 도착하기`, t`화음이 바뀌는 첫 순간에 베이스가 그 화음의 이름이 되는 음을 짚으면, 바뀌는 느낌이 훨씬 분명하게 들려요.`, put(s, 'bass', c)) : null;
  } },
  { id: 'b.kick', group: 'bass', run: (s) => {
    const b = s.bars('bass'), a = s.all('bass');
    if (!fastGrid(s) || !s.four || !b || !s.fixed('bass') || !a.every((x) => [4, 8, 12].every((at) => x.some((h) => h.pos === at)))) return null;
    // an acid line runs on through the kick, and a glide needs its neighbour: there the kick gets room from b.pump instead
    if (s.par('bass').wave === 'acid' || b.some((x) => x.some((tok) => tok.includes('>')))) return null;
    const c = fine(b, [2, 4, 6, 8, 10, 12, 14], true); if (!c) return null;
    let full = false;
    for (const x of c) for (const at of [4, 8, 12]) {
      const i = cell(x, at), j = cell(x, at + 2), tok = x[i], n = noteLen(x, i);
      for (let k = 0; k < n; k++) x[i + k] = '.';
      if (x[j] === '.') x[j] = tok; else full = true;
    }
    // only when every note really finds a new place
    if (full) return null;
    return offer(54, ['bass'], t`베이스를 킥 사이로 옮기기`, t`쿵과 베이스가 같은 순간에 울려 서로를 가려요. 베이스를 그 사이로 옮기면 둘 다 또렷해지고 바닥이 출렁여요.`, put(s, 'bass', c));
  } },
  { id: 'b.oct', group: 'bass', run: (s) => {
    const b = s.bars('bass'), a = s.all('bass');
    if (!b || !s.fixed('bass') || (s.style !== 'house' && s.style !== 'synth' && s.style !== 'free') || !a.every((x) => x.length >= 4 && x.every((h) => h.midi === x[0].midi && h.midi < 42))) return null;
    const c = b.map((x, i) => { const y = [...x], h = [...a[i]].reverse().find((k) => k.pos % 4 !== 0) ?? a[i][a[i].length - 1]; y[h.i] = repitch(s.p, 'bass', h.tok, h.midi + 12); return y; });
    return offer(42, ['bass'], t`베이스 끝 음을 한 옥타브 올리기`, t`같은 음인데 높이만 훌쩍 뛰어서, 단조롭던 베이스가 통통 튀어요. 같은 음이라 틀리게 들릴 일이 없어요.`, put(s, 'bass', c));
  } },
  { id: 'b.space', group: 'bass', run: (s) => {
    const b = s.bars('bass');
    // a bass that never rests is what psytrance, trance and sequencer music are made of
    if (!b || trancy(s) || s.style === 'ambient' || !s.fixed('bass') || s.par('bass').wave === 'acid' || b.some((x) => x.some((tok) => tok.includes('>'))) || !s.all('bass').some((x) => x.length >= 14)) return null;
    const gap = s.four ? 0 : 3, c = b.map((x) => x.map((tok, i) => (((i * 16) / x.length) % 4 === gap ? '.' : tok)));
    return offer(51, ['bass'], t`베이스에 숨 쉴 틈 주기`, s.four ? t`쿵이 울리는 자리의 베이스 음을 빼면, 남은 음들이 말이 달리는 것처럼 굴러가요.` : t`쉬지 않고 이어지는 베이스에 작은 빈칸을 두면, 그 빈칸이 리듬으로 들려요.`, put(s, 'bass', c));
  } },
  { id: 'b.high', group: 'bass', run: (s) => {
    const b = s.bars('bass'), a = s.all('bass'), f = a.flat();
    if (!b || !f.length || f.reduce((n, h) => n + h.midi, 0) / f.length <= 51) return null;
    // the whole line moves by octaves, so that its own jumps stay
    const mean = f.reduce((n, h) => n + h.midi, 0) / f.length, down = 12 * Math.ceil((mean - 51) / 12);
    if (Math.min(...f.map((h) => h.midi)) - down < 24) return null;
    const c = b.map((x, i) => { const y = [...x]; for (const h of a[i]) y[h.i] = repitch(s.p, 'bass', h.tok, h.midi - down); return y; });
    return offer(55, ['bass'], t`베이스를 아래로 내리기`, s.has('pluck') ? t`베이스가 멜로디와 같은 높이에 있어서 바닥이 비어 들려요. 같은 음을 낮게 치면 배에서 울려요.` : t`베이스가 높은 곳에 있어서 바닥이 비어 들려요. 같은 음을 낮게 치면 배에서 울려요.`, put(s, 'bass', c));
  } },

  // ---- harmony
  { id: 'h.none', group: 'harmony', run: (s) => {
    if (s.has('pad') || s.par('pad').gain <= 0.01) return null;
    const a = s.all('bass'), bass = s.has('bass') && s.fixed('bass') && a.length <= 8, p = s.p, n = p.scale.length;
    let degs = s.style === 'techno' || s.style === 'psy' || s.style === 'dubstep' ? [0] : progOf(p), every = s.style === 'techno' || s.style === 'psy' || s.style === 'dubstep' ? 4 : s.style === 'ambient' || held(s) || s.style === 'trance' ? 2 : 1;
    if (bass) {
      // the bass is already telling us where the song goes: put the chord that belongs to its first note on top
      every = 1;
      let last = 0;
      degs = a.map((x) => { const d = x.length ? p.scale.indexOf(mod(x[0].midi - p.root, 12)) : -1; if (d >= 0) last = /dim|aug/.test(chordInfo(p, d, false).name) ? mod(d - 2, n) : d; return last; });
      const short = shortest(degs, (x, y) => x === y);
      if (short.length === 1) { degs = short; every = 4; } else degs = short;
    }
    const line: PadLine = { chords: degs.map((d) => token(p, d, ['house', 'lofi', 'hiphop', 'garage'].includes(s.style))), every, hits: null };
    return offer(s.spare('pad') ? 30 : (s.style === 'techno' || s.style === 'psy' || s.style === 'dubstep') && s.has('bass') ? 38 : s.has('kick') || s.has('bass') ? 85 : 90, ['pad'], t`화음 깔기`, bass ? t`베이스가 짚는 음마다 어울리는 소리를 겹쳐 쌓아요. 낮은 선 하나가 색이 있는 배경으로 바뀌어요.` : t`여러 음이 함께 울리면서, 곡이 밝은지 어두운지 기분이 정해져요.`, writeLine(s.src, 'pad', writePad(line)));
  } },
  { id: 'h.one', group: 'harmony', run: (s) => {
    const pad = s.pad(), loop = s.chordBars();
    if (!pad || loop.length !== 1 || !loop[0] || !s.has('pad')) return null;
    const c = loop[0], drone = still(s) || s.own?.chordBars().length === 1, n = s.p.scale.length;
    const a = nextChords(s.p, c.deg)[0].deg, back = closers(s.p).find((d) => d !== a && d !== mod(c.deg, n)) ?? nextChords(s.p, a, c.deg)[0].deg;
    const degs = drone ? [c.deg, c.deg, c.deg, a] : [c.deg, a, c.deg, back];
    const code = rechord(s.src, { ...pad, chords: degs.map((d) => token(s.p, d, c.seventh)), every: Math.min(pad.every, drone ? 2 : 1) });
    return offer(drone ? 31 : 66, touched(s, ['pad', 'bass', 'pluck'], code), t`화음이 움직이게 하기`, t`지금은 ${s.chordName(c)} 하나가 계속 머물러요. ${s.chordName({ deg: a, seventh: c.seventh })} 쪽으로 떠났다가 돌아오면 이야기가 생겨요.`, code);
  } },
  { id: 'h.end', group: 'harmony', run: (s) => {
    const pad = s.pad(), list = chordsOf(s), cl = closers(s.p);
    if (!pad || !list || !cl.length || list.length < 3 || list.some((c) => !c) || !heardSlots(s.p).has(list.length - 1)) return null;
    const role = (c: ChordAt | null) => chordInfo(s.p, c!.deg, false).role, last = list[list.length - 1]!, prev = list[list.length - 2]!;
    if (list[0]!.deg !== 0 || role(last) === 'pull' || role(prev) === 'pull') return null;
    const d = cl.find((x) => x !== prev.deg); if (d === undefined) return null;
    const chords = [...pad.chords]; chords[chords.length - 1] = token(s.p, d, last.seventh);
    const code = rechord(s.src, { ...pad, chords });
    return offer(s.style === 'techno' || held(s) ? 32 : 57, touched(s, ['pad', 'bass', 'pluck'], code), t`마지막 화음을 처음으로 끌어당기게 바꾸기`, t`${s.chordName({ deg: d, seventh: last.seventh })}, 이 화음은 끝나지 않은 말처럼 들려요. 그래서 처음의 ${s.chordName(list[0]!)}에 돌아올 때 시원하게 풀려요.`, code);
  } },
  { id: 'h.repeat', group: 'harmony', run: (s) => {
    const pad = s.pad(), list = chordsOf(s), n = s.p.scale.length;
    if (!pad || !list || list.length < 3 || list.some((c) => !c) || s.chordBars().length < 2) return null;
    const chords = [...pad.chords], degs = list.map((c) => c!.deg), heard = heardSlots(s.p); let hit = -1, was = 0;
    for (let i = 1; i < degs.length; i++) if (heard.has(i) && heard.has(i - 1) && mod(degs[i], n) === mod(degs[i - 1], n)) {
      const d = nextChords(s.p, degs[i - 1], degs[(i + 1) % degs.length])[0].deg;
      if (hit < 0) { hit = i; was = degs[i]; }
      degs[i] = d; chords[i] = token(s.p, d, list[i]!.seventh);
    }
    if (hit < 0) return null;
    const a = { deg: was, seventh: list[hit]!.seventh }, b = { deg: degs[hit], seventh: a.seventh }, shared = [...pcsOf(s.p, b)].filter((x) => pcsOf(s.p, a).has(x)).length;
    const code = rechord(s.src, { ...pad, chords });
    return offer(still(s) ? 25 : 41, touched(s, ['pad', 'bass', 'pluck'], code), t`두 번 이어지는 화음 하나 바꾸기`,
      shared >= 2 ? t`${s.chordName(a)}, 이 화음이 두 칸 이어져요. 뒤쪽을 ${s.chordName(b)}로 바꾸면 음이 ${shared}개 겹쳐서, 갑작스럽지 않게 색만 달라져요.` : t`${s.chordName(a)}, 이 화음이 두 칸 이어져요. 뒤쪽을 ${s.chordName(b)}로 바꾸면 발을 한 걸음 내딛는 느낌이 나요.`, code);
  } },
  { id: 'h.more', group: 'harmony', run: (s) => {
    const pad = s.pad(), list = chordsOf(s), n = s.p.scale.length;
    if (!pad || !list || list.length < 2 || list.length > 3 || list.some((c) => !c) || s.chordBars().length < 2 || pad.every * 4 > 8) return null;
    const degs = list.map((c) => mod(c!.deg, n)), sev = list[0]!.seventh;
    while (degs.length < 4) {
      const lastOne = degs.length === 3, cl = closers(s.p).find((d) => d !== degs[degs.length - 1] && d !== degs[0]);
      const rank = nextChords(s.p, degs[degs.length - 1], lastOne ? degs[0] : undefined), fresh = rank.filter((x) => !degs.includes(x.deg));
      degs.push(lastOne && cl !== undefined ? cl : (fresh[0] ?? rank[0]).deg);
    }
    const added = degs.slice(list.length), code = rechord(s.src, { ...pad, chords: [...pad.chords, ...added.map((d) => token(s.p, d, sev))] });
    return offer(held(s) ? 27 : 46, touched(s, ['pad', 'bass', 'pluck'], code), t`화음 칸을 네 개로 늘리기`, t`뒤에 ${added.map((d) => s.chordName({ deg: d, seventh: sev })).join(', ')} 화음을 붙여요. 네 칸이 되면 떠났다가 돌아오는 한 문장처럼 들려요.`, code);
  } },
  { id: 'h.seventh', group: 'harmony', run: (s) => {
    const pad = s.pad(), list = chordsOf(s);
    if (!pad || !list || !s.has('pad') || list.some((c) => c?.seventh) || s.style === 'techno' || s.style === 'psy') return null;
    const chords = list.map((c) => (c ? token(s.p, c.deg, true) : '.')), first = list.find((c) => c)!;
    const code = rechord(s.src, { ...pad, chords });
    return offer(s.style === 'lofi' ? 60 : s.style === 'house' || s.style === 'garage' || s.style === 'hiphop' ? 52 : 27, touched(s, ['pad', 'bass', 'pluck'], code), t`화음마다 음 하나씩 더 얹기`, t`${s.chordName(first)} 대신 ${s.chordName({ ...first, seventh: true })}처럼 네 음을 쌓아요. 또렷하던 색에 살짝 물이 번져서 더 부드럽고 깊게 들려요.`, code);
  } },
  { id: 'h.fast', group: 'harmony', run: (s) => {
    const pad = s.pad(), list = chordsOf(s);
    if (!pad || !list || pad.every !== 1 || list.length < 4 || list.length > 8 || s.tempo < 126 || s.chordBars().length < 3) return null;
    // a chord written several times in a row, or across the loop point, is one long chord
    if (s.own && (s.own.pad()?.every ?? 2) === 1) return null; // this genre's chords are meant to step once a bar
    const runs = stays(s); if (runs.filter((x) => x === 1).length * 2 <= runs.length) return null;
    const code = rechord(s.src, { ...pad, every: 2 });
    return offer(s.style === 'techno' ? 34 : 40, touched(s, ['pad', 'bass', 'pluck'], code), t`화음을 두 마디씩 머물게 하기`, t`이 빠르기에서는 화음이 2초도 안 돼서 바뀌어요. 두 배로 머물면 급하지 않고 넓게 들려요.`, code);
  } },
  { id: 'h.slow', group: 'harmony', run: (s) => {
    const pad = s.pad(), secs = pad ? (pad.every * 240) / s.tempo : 0;
    if (!pad || pad.every % 2 || secs < 11 || s.chordBars().length < 2 || still(s)) return null;
    const code = rechord(s.src, { ...pad, every: pad.every / 2 });
    return offer(41, touched(s, ['pad', 'bass', 'pluck'], code), t`화음을 두 배 빨리 바꾸기`, t`화음 하나가 ${Math.round(secs)}초나 머물러서 멈춰 있는 것처럼 들려요. 절반으로 줄이면 곡이 다시 걸어가요.`, code);
  } },
  { id: 'h.stab', group: 'harmony', run: (s) => {
    const pad = s.pad();
    if (!pad || pad.hits || !fastGrid(s) || !s.has('pad') || !s.has('kick')) return null;
    let code = writeLine(s.src, 'pad', writePad({ ...pad, hits: [(s.style === 'house' ? '. . . x . . x . . . . . . . . .' : '. . . x . . . . . . x . . . . .').split(' ')] }));
    if (s.par('pad').decay > 0.4) code = setSetting(code, 'pad.decay', '0.35');
    return offer(s.style === 'house' ? 48 : 28, ['pad'], t`화음을 짧게 톡톡 치기`, t`길게 깔리던 화음이 박자 사이에서 짧게 튀어나와, 화음이 리듬 악기처럼 들려요.`, code);
  } },

  // ---- melody
  { id: 'm.none', group: 'melody', run: (s) => {
    if (s.has('pluck') || s.par('pluck').gain <= 0.01) return null;
    const body = melodyBody(s.src, still(s) && s.style !== 'psy' ? 0 : 1); if (!body) return null;
    return offer(s.spare('pluck') ? 29 : s.style === 'synth' ? 62 : s.style === 'techno' || held(s) ? 42 : 72, ['pluck'], t`멜로디 한 줄 얹기`, s.has('pad') ? t`화음에 들어 있는 음에서 출발하는 짧은 가락이에요. 따라 흥얼거릴 것이 생겨요.` : t`조에 맞는 음으로만 만든 짧은 가락이에요. 따라 흥얼거릴 것이 생겨요.`, writeLine(s.src, 'pluck', body));
  } },
  { id: 'm.arp', group: 'melody', run: (s) => (s.has('pluck') || s.par('pluck').gain <= 0.01 || !s.has('pad') ? null
    : offer(s.style === 'synth' || s.style === 'trance' ? 74 : 34, ['pluck'], t`화음을 한 음씩 굴리기`, t`한꺼번에 울리던 화음을 구슬처럼 하나씩 풀어서 쳐요. 화음이 바뀌면 저절로 따라가요.`, writeLine(s.src, 'pluck', s.style === 'ambient' ? 'arp random 6 x2' : s.style === 'lofi' ? 'arp up 8 x2' : 'arp updown 16 x2'))) },
  { id: 'm.clash', group: 'melody', run: (s) => {
    const fix = unclash(s, 'pluck');
    return fix && offer(s.style === 'psy' ? 31 : 59, ['pluck'], t`화음과 부딪히는 멜로디 음 옮기기`, t`${fix.bar}번째 마디의 ${fix.from}, 길게 남는 자리인데 화음 ${fix.chord} 안의 음과 바로 옆이라 불편하게 들려요. ${fix.to}로 옮기면 편해져요.`, put(s, 'pluck', fix.bars));
  } },
  { id: 'm.leap', group: 'melody', run: (s) => {
    // a line this busy is a rolling figure, not a tune to sing
    const b = s.bars('pluck'), a = s.all('pluck'); if (!b || !s.has('pluck') || s.style === 'psy' || count(s, 'pluck') >= 12) return null;
    const flat = a.flatMap((x, i) => x.map((h) => ({ bar: i, h, midi: h.midi }))), lad = ladder(s.p, 'pluck', 36, 96), loop = s.chordBars();
    let bad = 0;
    for (let i = 2; i < flat.length; i++) {
      const jump = flat[i - 1].midi - flat[i - 2].midi, next = flat[i].midi - flat[i - 1].midi;
      if (Math.abs(jump) <= 7 || next === 0 || Math.sign(next) === -Math.sign(jump)) continue;
      // after a big jump, walk back one step; on a strong place pick a step that belongs to the chord
      const at = lad.indexOf(flat[i - 1].midi), dir = -Math.sign(jump), ch = loop.length ? loop[flat[i].bar % loop.length] : null; if (at < 0) continue;
      const opts = [1, 2, 3].map((k) => lad[at + dir * k]).filter((x) => x !== undefined);
      const pcs = ch && pcsOf(s.p, ch), inside = pcs?.has(mod(flat[i].midi, 12)), to = opts.find((x) => !pcs || (inside ? pcs.has(mod(x, 12)) : !rubs(pcs, x, false))); if (to === undefined) continue;
      flat[i].midi = to; bad++;
    }
    // a line that is spread too wide is gathered first (m.range); this rule must not spread it again
    if (!bad || Math.max(...flat.map((f) => f.midi)) - Math.min(...flat.map((f) => f.midi)) > 24) return null;
    const c = b.map((x) => [...x]); for (const f of flat) if (f.midi !== f.h.midi) c[f.bar][f.h.i] = repitch(s.p, 'pluck', f.h.tok, f.midi);
    return offer(38, ['pluck'], t`크게 뛴 다음에는 되돌아오기`, t`멜로디가 크게 뛴 뒤 같은 쪽으로 계속 가서 따라 부르기 어려워요. 뛴 다음 반대쪽으로 한 걸음 돌아오면 노래처럼 들려요.`, put(s, 'pluck', c));
  } },
  { id: 'm.range', group: 'melody', run: (s) => {
    const b = s.bars('pluck'), a = s.all('pluck'), f = a.flat().map((h) => h.midi).sort((x, y) => x - y);
    if (!b || f.length < 3 || f[f.length - 1] - f[0] <= 24) return null;
    const mid = f[Math.floor(f.length / 2)], c = b.map((x, i) => { const y = [...x]; for (const h of a[i]) { let m = h.midi; while (m - mid > 10) m -= 12; while (mid - m > 10) m += 12; if (m !== h.midi) y[h.i] = repitch(s.p, 'pluck', h.tok, m); } return y; });
    return offer(37, ['pluck'], t`멜로디를 부를 수 있는 높이로 모으기`, t`가장 낮은 음과 높은 음이 두 옥타브 넘게 벌어져서 두 사람이 따로 치는 것 같아요. 모으면 한 목소리로 들려요.`, put(s, 'pluck', c));
  } },
  { id: 'm.rest', group: 'melody', run: (s) => {
    const b = s.bars('pluck'), a = s.all('pluck');
    if (!b || trancy(s) || (s.style === 'ambient' && count(s, 'pluck') >= 8) || !s.fixed('pluck') || !a.every((x) => x.length >= 6 && Math.max(x[0].pos, ...x.map((h, i) => (x[i + 1]?.pos ?? 16) - h.pos - h.len)) < 3)) return null;
    const c = b.map((x, i) => (i % 2 === 1 || b.length === 1 ? x.map((tok, k) => ((k * 16) / x.length >= 12 ? '.' : tok)) : [...x]));
    return offer(40, ['pluck'], t`멜로디에 숨 쉴 자리 만들기`, t`쉬지 않고 이어지면 귀가 지쳐요. 마디 끝의 한 박을 비우면, 방금 들은 가락이 머릿속에 남아요.`, put(s, 'pluck', c));
  } },
  { id: 'm.vary', group: 'melody', run: (s) => {
    const b = s.bars('pluck'), a = s.all('pluck');
    if (!b || b.length !== 1 || !s.fixed('pluck') || a[0].length < 2) return null;
    const last = a[0][a[0].length - 1], loop = s.chordBars(), ch = (loop.length ? loop[3 % loop.length] : null) ?? { deg: 0, seventh: false };
    const pcs = pcsOf(s.p, ch), up = ladder(s.p, 'pluck', last.midi + 1, last.midi + 12).find((m) => pcs.has(mod(m, 12))); if (up === undefined) return null;
    const end = [...b[0]]; end[last.i] = repitch(s.p, 'pluck', last.tok, up);
    return offer(41, ['pluck'], t`세 번 반복하고 네 번째에 바꾸기`, t`같은 가락을 세 번 들으면 귀가 다음을 짐작해요. 그때 마지막 음만 올리면 작은 놀라움이 생겨요.`, writeLine(s.src, 'pluck', fromBars([b[0], b[0], b[0], end])));
  } },
  { id: 'm.motif', group: 'melody', run: (s) => {
    const b = s.bars('pluck'), a = s.all('pluck'), loop = s.chordBars();
    if (!b || b.length !== 4 || !s.fixed('pluck') || !a.every((x) => x.length >= 3)) return null;
    const shape = a.map((x) => x.map((h) => h.pos).join()); if (new Set(shape).size < 4) return null;
    const bar = [...b[0]], ch = loop.length ? loop[2 % loop.length] : null;
    if (ch) for (const h of a[0]) if ((h.pos % 4 === 0 || h.len >= 2) && rubs(pcsOf(s.p, ch), h.midi, false)) bar[h.i] = repitch(s.p, 'pluck', h.tok, nearest(h.midi, pcsOf(s.p, ch), false));
    return offer(35, ['pluck'], t`첫 마디의 가락을 셋째 마디에서 다시 하기`, t`네 마디가 모두 달라서 기억에 남는 부분이 없어요. 한 번 되풀이하면 아까 그 가락이라고 알아듣게 돼요.`, put(s, 'pluck', [b[0], b[1], bar, b[3]]));
  } },

  // ---- balance of the sounds
  { id: 's.level', group: 'sound', run: (s) => {
    const loud = (['hat', 'ride', 'perc', 'snare', 'clap', 'kick', 'bass', 'pad', 'pluck', 'air'] as TrackName[]).find((x) => s.has(x) && s.par(x).gain > ({ hat: 0.5, ride: 0.5, perc: 0.8, clap: 0.85, snare: 0.9, pad: 0.8, pluck: 0.75, air: 0.9 } as Record<string, number>)[x]! || (s.has(x) && s.par(x).gain > 1.1));
    if (!loud) return null;
    const v = ({ hat: 0.28, ride: 0.26, perc: 0.4, clap: 0.5, snare: 0.55, pad: 0.42, pluck: 0.38, air: 0.5, kick: 0.95, bass: 0.65 } as Record<string, number>)[loud];
    return offer(56, [loud], t`${say(TRACK_KO[loud])} 소리 줄이기`, t`이 악기가 너무 커서 다른 소리를 덮어요. 줄이면 뒤에 숨어 있던 소리들이 앞으로 나와요.`, level(s, loud, 'gain', v));
  } },
  { id: 's.quiet', group: 'sound', run: (s) => {
    const q = (['kick', 'snare', 'clap', 'hat', 'bass', 'pad', 'pluck'] as TrackName[]).find((x) => s.has(x) && s.par(x).gain < ({ kick: 0.5, bass: 0.25, snare: 0.15, clap: 0.15, pad: 0.15, pluck: 0.1, hat: 0.07 } as Record<string, number>)[x]!);
    if (!q) return null;
    const v = ({ kick: 0.9, bass: 0.55, snare: 0.45, clap: 0.4, pad: 0.38, pluck: 0.3, hat: 0.22 } as Record<string, number>)[q];
    return offer(47, [q], t`${say(TRACK_KO[q])} 소리 키우기`, t`켜져 있지만 거의 들리지 않아요. 조금 키우면 이미 만들어 둔 부분이 제 몫을 해요.`, level(s, q, 'gain', v));
  } },
  { id: 's.bassrev', group: 'sound', run: (s) => (s.has('bass') && s.style !== 'ambient' && (s.par('bass').reverb > 0.15 || s.par('bass').delay > 0.2)
    ? offer(60, ['bass'], t`베이스의 울림 걷어내기`, t`낮은 소리가 방 안에서 번지면 전체가 웅웅거려요. 울림을 걷으면 베이스가 한 음씩 또렷해져요.`, setSetting(level(s, 'bass', 'reverb', 0), 'bass.delay', '0')) : null) },
  { id: 's.mud', group: 'sound', run: (s) => (s.has('kick') && s.has('bass') && s.par('kick').decay >= 0.7 && s.par('bass').decay >= 0.5 && count(s, 'kick') >= 4 && s.style !== 'trap' && s.style !== 'dubstep'
    ? offer(49, ['bass'], t`베이스를 조금 짧게 끊기`, t`킥도 길고 베이스도 길어서 낮은 소리가 한데 뭉쳐요. 베이스를 짧게 끊으면 바닥이 단단해져요.`, level(s, 'bass', 'decay', 0.3)) : null) },
  { id: 's.bright', group: 'sound', run: (s) => (s.has('pad') && s.has('pluck') && s.par('pad').cutoff >= 0.6 && s.par('pluck').cutoff >= 0.55
    ? offer(36, ['pad'], t`화음을 한 겹 어둡게 하기`, t`화음과 멜로디가 둘 다 밝아서 서로 앞에 서려고 해요. 화음을 어둡게 하면 멜로디가 또렷이 떠올라요.`, level(s, 'pad', 'cutoff', 0.4)) : null) },
  { id: 's.dry', group: 'sound', run: (s) => (s.has('pad') && s.par('pad').reverb < 0.15
    ? offer(32, ['pad'], t`화음에 넓은 공간 주기`, t`화음이 귀 바로 앞에서 마르게 들려요. 울림을 더하면 넓은 방에서 치는 것처럼 뒤로 물러나요.`, level(s, 'pad', 'reverb', 0.5)) : null) },
  { id: 's.echo', group: 'sound', run: (s) => (s.has('pluck') && s.bars('pluck') && count(s, 'pluck') <= 5 && s.par('pluck').delay < 0.35
    ? offer(29, ['pluck'], t`멜로디에 메아리 더하기`, t`음이 드문드문 있어서 빈자리가 많아요. 메아리가 그 사이를 채워서, 적은 음으로도 풍성하게 들려요.`, level(s, 'pluck', 'delay', 0.45)) : null) },
  { id: 's.air', group: 'sound', run: (s) => ((s.style === 'ambient' || s.style === 'lofi' || s.style === 'house') && !s.has('air') && s.par('air').gain > 0.01 && s.has('pad')
    ? offer(s.style === 'ambient' ? 58 : 30, ['air'], t`멀리서 반짝이는 소리 깔기`, t`높은 곳에서 작은 소리가 저절로 피어났다 사라져요. 배경에 공기가 도는 것 같아요.`, writeLine(s.src, 'air', s.style === 'ambient' ? '0.6' : '0.2')) : null) },
  // ---- what makes a style sound like itself
  { id: 'g.vinyl', group: 'sound', run: (s) => ((s.style === 'lofi' || s.style === 'hiphop') && s.p.vinyl === 0 && s.has('snare')
    ? offer(s.style === 'lofi' ? 50 : 36, [], t`낡은 레코드 소리 깔기`, t`지직거리는 작은 잡음이 깔려요. 깨끗하던 소리가 오래된 방에서 나오는 것처럼 포근해져요.`, setSetting(s.src, 'vinyl', '0.4')) : null) },
  { id: 'g.piano', group: 'sound', run: (s) => (s.style === 'lofi' && s.has('pad') && s.par('pad').wave === 'saw'
    ? offer(48, ['pad'], t`화음을 전자 피아노 소리로 바꾸기`, t`날카롭게 뻗던 소리가 동그란 종 같은 건반 소리로 바뀌어요. 느린 박자와 잘 어울려요.`, level(s, 'pad', 'wave', 'fm')) : null) },
  { id: 'g.short', group: 'sound', run: (s) => (s.style === 'techno' && s.has('bass') && count(s, 'bass') >= 4 && s.par('bass').decay > 0.3
    ? offer(44, ['bass'], t`베이스를 짧고 단단하게 만들기`, t`테크노의 베이스는 음악보다 기계에 가까워요. 짧게 끊으면 바닥 아래에서 엔진이 도는 것처럼 들려요.`, level(s, 'bass', 'decay', 0.14)) : null) },
  { id: 'g.bigsnare', group: 'sound', run: (s) => (s.style === 'synth' && s.has('snare') && s.par('snare').reverb < 0.4
    ? offer(33, ['snare'], t`스네어를 큰 홀에서 울리기`, t`짝 소리 뒤로 긴 꼬리가 남아요. 80년대 노래와 신스웨이브에서 듣던 커다란 드럼이에요.`, level(s, 'snare', 'reverb', 0.55)) : null) },
  { id: 'n.pump', group: 'sound', run: (s) => ((fastGrid(s) || trancy(s)) && s.four && s.has('pad') && s.par('pad').pump < 0.05
    ? offer(46, ['pad'], t`쿵 할 때마다 화음이 비켜서게 하기`, t`킥이 울리는 순간 화음이 살짝 작아졌다 돌아와요. 곡 전체가 숨을 쉬듯 들썩이고, 쿵 소리는 더 세게 들려요.`, level(s, 'pad', 'pump', 0.6)) : null) },
  // where the bass cannot move out of the way of the kick (b.kick), it can still dip
  { id: 'b.pump', group: 'bass', run: (s) => (s.four && s.has('bass') && s.par('bass').pump < 0.05 && (s.par('bass').wave === 'acid' || fastGrid(s) || trancy(s)) && s.all('bass').some((x) => x.some((h) => h.pos % 4 === 0 && (s.par('bass').wave === 'acid' || x.some((k) => k.pos === h.pos + 2))))
    ? offer(54, ['bass'], t`쿵 할 때마다 베이스가 비켜서게 하기`, t`음은 하나도 빼지 않아요. 킥이 울리는 순간에만 베이스가 살짝 작아져서, 베이스와 쿵 소리가 둘 다 또렷하게 들려요.`, level(s, 'bass', 'pump', 0.35)) : null) },
  { id: 'n.slide', group: 'bass', run: (s) => {
    const b = s.bars('bass');
    if (!b || trancy(s) || s.style === 'ambient' || s.par('bass').wave !== 'acid' || count(s, 'bass') < 4 || b.some((x) => x.some((tok) => tok.includes('>')))) return null;
    return offer(62, ['bass'], t`베이스 음을 미끄러지게 잇기`, t`음과 음 사이를 끊지 않고 쭉 밀어 올리거나 내려요. 애시드 특유의 꿈틀거리는 느낌이 여기서 나와요.`, put(s, 'bass', setSlides(b, 1)));
  } },
  { id: 'n.acid', group: 'bass', run: (s) => {
    if (s.style !== 'techno' || !s.has('bass') || s.par('bass').wave !== 'round' || count(s, 'bass') < 7) return null;
    return offer(40, ['bass'], t`베이스를 찌르는 소리로 바꾸기`, t`둥글던 베이스가 콧소리처럼 앵앵거리는 소리로 바뀌어요. 이 소리 하나로 한 곡을 끌고 가는 것이 애시드 테크노예요.`, setSetting(level(s, 'bass', 'wave', 'acid'), 'bass.reso', '0.7'));
  } },
  { id: 'n.sweep', group: 'sound', run: (s) => {
    const tr = (['bass', 'pluck', 'pad'] as TrackName[]).find((x) => s.has(x) && (x === 'bass' ? s.par(x).wave === 'acid' : x === 'pluck' ? s.par(x).wave === 'saw' : true));
    if ((s.style !== 'techno' && !trancy(s)) || !tr || (['bass', 'pluck', 'pad'] as TrackName[]).some((x) => s.par(x).sweep > 0)) return null;
    return offer(tr === 'bass' ? 49 : 37, [tr], t`16마디에 걸쳐 소리를 천천히 열고 닫기`, t`먹먹하던 소리가 조금씩 밝아졌다가 다시 어두워져요. 음은 그대로인데도 무언가 다가오는 것처럼 들려요.`, level(s, tr, 'sweep', 16));
  } },
  { id: 'n.drive', group: 'sound', run: (s) => (s.style === 'techno' && s.tempo >= 138 && s.has('kick') && s.par('kick').drive < 0.05
    ? offer(52, ['kick'], t`킥을 거칠게 찌그러뜨리기`, t`매끈하던 쿵이 으르렁거리는 쾅으로 바뀌어요. 하드 테크노처럼 빠른 곡은 이 거친 킥이 주인공이에요.`, level(s, 'kick', 'drive', 0.45)) : null) },
  { id: 'n.rumble', group: 'sound', run: (s) => (s.style === 'techno' && s.four && s.par('kick').rumble < 0.05 && (!s.has('bass') || count(s, 'bass') <= 4)
    ? offer(s.has('bass') ? 30 : 64, ['kick'], t`킥 뒤에 구르는 저음 달기`, t`쿵이 끝난 자리에서 낮은 울림이 우르르 굴러가요. 베이스를 따로 그리지 않아도 바닥이 꽉 차요.`, level(s, 'kick', 'rumble', 0.45)) : null) },
  { id: 'n.ride', group: 'rhythm', run: (s) => (s.style === 'techno' && s.four && s.has('hat') && s.has('bass') && !s.has('ride') && s.par('ride').gain > 0.01
    ? offer(33, ['ride'], t`뒤쪽 두 마디에만 라이드 얹기`, t`쟁 하고 퍼지는 심벌이 두 마디 쉬고 두 마디 나와요. 나올 때마다 방이 한 번 더 밝아지는 느낌이에요.`, writeLine(s.src, 'ride', '. . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . x . . . x . . . x . . . x . | . . x . . . x . . . x . . . x .')) : null) },
  { id: 'n.cross', group: 'rhythm', run: (s) => (fastGrid(s) && s.four && s.has('hat') && !s.has('perc') && s.par('perc').gain > 0.01 && DRUM_TRACKS.reduce((n, x) => n + (s.has(x) ? count(s, x) : 0), 0) < 20
    ? offer(34, ['perc'], t`일곱 칸마다 도는 작은 소리 더하기`, t`마디는 열여섯 칸인데 이 소리는 일곱 칸마다 돌아요. 매번 다른 자리에 떨어져서 오래 들어도 질리지 않아요.`, setSetting(writeLine(s.src, 'perc', 'x . . x . . .'), 'perc.poly', 'on')) : null) },
  { id: 'g.break', group: 'rhythm', run: (s) => ((s.style === 'break' || (s.style === 'dnb' && !s.half)) && s.has('snare') && s.par('snare').vary === 0
    ? offer(37, ['snare'], t`스네어가 가끔 저절로 달라지게 하기`, t`빈칸에서 작은 소리가 가끔 튀어나와서, 잘라 붙인 드럼처럼 살아 움직여요.`, level(s, 'snare', 'vary', 0.15)) : null) },
];

/** the sounding, written chords in order, null for a rest; null when something cannot be read */
function chordsOf(s: Song): (ChordAt | null)[] | null {
  const pad = s.p.tracks.pad;
  return pad?.type === 'chords' && pad.chords.length ? pad.chords.map((c) => (c.rest ? null : { deg: c.deg, seventh: c.seventh })) : null;
}
/** how many bars each chord really lasts, joining equal neighbours and the loop point */
function stays(s: Song): number[] {
  const a = s.chordBars(), eq = (x: ChordAt | null, y: ChordAt | null) => x?.deg === y?.deg && x?.seventh === y?.seventh, out: number[] = [];
  a.forEach((c, i) => { if (i && eq(c, a[i - 1])) out[out.length - 1]++; else out.push(1); });
  if (out.length > 1 && eq(a[0], a[a.length - 1])) out[0] += out.pop()!;
  return out;
}
/** techno often holds one bass note under moving chords on purpose; that is a style, not a mistake */
function pedal(s: Song): boolean {
  if (s.style !== 'techno' && !held(s) && !(s.style === 'ambient' && s.drums)) return false;
  const n = new Map<number, number>(), f = s.all('bass').flat();
  for (const h of f) n.set(mod(h.midi, 12), (n.get(mod(h.midi, 12)) ?? 0) + 1);
  return Math.max(0, ...n.values()) >= f.length * 0.7;
}
/** move a whole bar of the bass by scale steps so that the note `from` lands on `pc`; its shape stays */
function shiftBar(s: Song, bar: string[], hits: Hit[], from: number, pc: number): string[] {
  const all = ladder(s.p, 'bass', 0, 110), a = all.indexOf(from), to = nearest(from, new Set([pc]), true), b = all.indexOf(to), out = [...bar];
  const moved = hits.map((h) => { const at = all.indexOf(h.midi); return a < 0 || b < 0 || at < 0 ? h.midi + to - from : all[at + b - a]; });
  const lift = Math.min(...moved) < 26 ? 12 : 0;
  hits.forEach((h, j) => { out[h.i] = repitch(s.p, 'bass', h.tok, moved[j] + lift); });
  return out;
}
/** bass notes that rub against the chord on a strong place: the whole bar moves with the chord, or, when only a
 *  passing note is at fault, that note everywhere in the bar. Nothing of the clash stays behind next to it. */
function clashBass(s: Song): { bars: string[][]; bar: number; from: string; chord: string } | null {
  const found = unclash(s, 'bass'); if (!found) return null;
  const b = s.bars('bass')!, loop = s.chordBars();
  const bars = found.bars.map((fixed, i) => {
    const bar = [...b[i % b.length]], ch = loop[i % loop.length];
    if (!ch || same(fixed, bar)) return bar;
    const pcs = pcsOf(s.p, ch), strong = (h: Hit) => h.pos % 8 === 0 || (h.pos % 4 === 0 && h.len >= 2) || h.len >= 4;
    const hits = s.hits('bass', bar), times = (h: Hit) => hits.filter((x) => mod(x.midi, 12) === mod(h.midi, 12)).length;
    const main = hits.reduce((x, h) => (times(h) > times(x) ? h : x)), bad = (x: string[]) => s.hits('bass', x).filter((h) => strong(h) && rubs(pcs, h.midi, true));
    let out = rubs(pcs, main.midi, true) ? shiftBar(s, bar, hits, main.midi, rootPc(s.p, ch)) : bar;
    for (const w of new Set(bad(out).map((h) => h.midi))) { out = [...out]; for (const h of s.hits('bass', out)) if (h.midi === w) out[h.i] = repitch(s.p, 'bass', h.tok, nearest(w, pcs, true)); }
    return out;
  });
  return { bars, bar: found.bar, from: found.from, chord: found.chord };
}
/** which of these lines did a change really alter? */
const touched = (s: Song, list: TrackName[], code: string) => list.filter((x) => readLine(s.src, x)?.body !== readLine(code, x)?.body);

/** notes that stay on a strong or long place while rubbing against the chord, moved to the nearest chord note */
function unclash(s: Song, tr: 'bass' | 'pluck'): { bars: string[][]; bar: number; from: string; to: string; chord: string } | null {
  const b = s.bars(tr), loop = s.chordBars(), a = s.all(tr);
  if (!b || !s.has(tr) || !s.fixed(tr) || !loop.length) return null;
  const total = lcm(b.length, loop.length); if (total > 16) return null;
  let first: { bar: number; from: string; to: string; chord: string } | null = null;
  const bars = Array.from({ length: total }, (_, i) => {
    const bar = [...b[i % b.length]], ch = loop[i % loop.length]; if (!ch) return bar;
    const pcs = pcsOf(s.p, ch);
    for (const h of a[i % b.length]) {
      if (!(h.pos % 8 === 0 || (h.pos % 4 === 0 && h.len >= 2) || h.len >= 4) || !rubs(pcs, h.midi, tr === 'bass')) continue;
      const to = nearest(h.midi, pcs, tr === 'bass');
      bar[h.i] = repitch(s.p, tr, h.tok, to);
      first ??= { bar: i + 1, from: s.noteName(h.midi), to: s.noteName(to), chord: s.chordName(ch) };
    }
    return bar;
  });
  return first && { ...(first as { bar: number; from: string; to: string; chord: string }), bars };
}

/** a melody for the song's chords: the best of several drafts, judged by how singable it is */
export function melodyBody(src: string, density: 0 | 1 | 2): string | null {
  const s = new Song(src), loop = s.chordBars().length || 1;
  const bars = loop <= 4 ? (4 % loop ? loop : 4) : loop; if (bars > 8) return null;
  const seed = hash(s.p.scaleName + JSON.stringify(s.chordBars()) + density);
  let best: Note[] = [], top = -Infinity;
  for (let k = 0; k < 14; k++) {
    const notes = generate(s.p, 'pluck', bars, density, seed + k * 7919).notes, m = notes.map((n) => n.midi);
    let v = -Math.max(0, Math.max(...m) - Math.min(...m) - 14);
    for (let i = 1; i < m.length; i++) { const d = Math.abs(m[i] - m[i - 1]); v += d === 0 ? -0.4 : d <= 4 ? 0.3 : d > 7 ? -2 : 0; }
    for (let i = 2; i < m.length; i++) if (Math.abs(m[i - 1] - m[i - 2]) > 7 && Math.sign(m[i] - m[i - 1]) !== -Math.sign(m[i - 1] - m[i - 2])) v -= 4;
    if (v > top) { top = v; best = notes; }
  }
  const body = rollToBody(s.p, 'pluck', { bars, notes: best }), fix = unclash(new Song(writeLine(src, 'pluck', body)), 'pluck');
  return fix ? fromBars(shortest(fixTies(fix.bars), same)) : body;
}

const complete = (s: Song) => s.drums && s.has('bass') && (s.has('pad') || s.has('pluck'));
/** every idea for this song, best first. Equal scores keep the order of the rules, so the list never flickers. */
export function ideas(src: string, o: { skip?: Set<string>; hasScenes?: boolean } = {}): Idea[] {
  const s = new Song(src);
  if (!s.ok) return [];
  const now = sig(s.p), out: Idea[] = [];
  for (const r of RULES) {
    if (o.skip?.has(r.id)) continue;
    const x = r.run(s);
    if (!x) continue;
    const after = new Song(x.code);
    if (!after.ok || sig(after.p) === now || r.run(after)) continue;
    out.push({ id: r.id, group: r.group, ...x });
  }
  if (!o.hasScenes && !o.skip?.has('a.song') && complete(s) && arrange(src).length) {
    out.push({ id: 'a.song', group: 'song', score: 50, tracks: [], code: src, special: 'arrange', title: t`곡으로 펼치기`, why: t`지금은 같은 부분이 계속 돌아요. 악기를 빼고 더해 시작, 고조, 절정, 쉼, 마무리를 만들면 처음과 끝이 있는 곡이 돼요.` });
  }
  // what a genre does without on purpose (drums in music without drums) comes after everything else, whatever its group
  const drum = ['r.kick', 'r.back', 'r.hat'], late = (x: Idea) => drum.includes(x.id) && x.score < 30, sorted = out.map((x, i) => ({ x, i })).sort((a, b) => b.x.score - a.x.score || a.i - b.i).map((a) => a.x);
  return [...mix(sorted.filter((x) => !late(x))), ...sorted.filter(late)];
}
/** a hand of three should not be three ideas about the same thing, unless something basic is missing */
function mix(list: Idea[]): Idea[] {
  const rest = [...list], out: Idea[] = [];
  while (rest.length) {
    const hand = out.slice(out.length - (out.length % 3));
    const k = rest.findIndex((x) => x.score >= 80 || !hand.some((h) => h.group === x.group));
    out.push(...rest.splice(k < 0 ? 0 : k, 1));
  }
  return out;
}
export const RULE_IDS = RULES.map((r) => r.id);

// ------------------------------------------------------------------ one loop becomes a song
export interface Part { id: string; name: string; why: string; code: string }
/** quieten instruments by turning their line into a comment: the pattern stays in the text and can be brought back */
function without(src: string, off: TrackName[]): string {
  const lines = src.split('\n');
  for (const x of off) { const l = readLine(src, x); if (l) lines[l.index] = `// ${lines[l.index]}`; }
  return lines.join('\n');
}
export function arrange(src: string): Part[] {
  const s = new Song(src);
  if (!s.ok) return [];
  const on = (Object.keys(s.p.tracks) as TrackName[]).filter((x) => s.has(x)), low2: TrackName[] = ['kick', 'bass'];
  if (on.length < 3) return [];
  const keep = (list: TrackName[]) => on.filter((x) => !list.includes(x)), drums = on.filter((x) => DRUM_TRACKS.includes(x)), tune = on.filter((x) => !DRUM_TRACKS.includes(x));
  const fits = (list: TrackName[], min = 1) => list.filter((x) => on.includes(x)).length >= min;
  const part = (id: string, name: string, why: string, list: TrackName[], edit = (c: string) => c): Part => ({ id, name, why, code: edit(without(src, keep(list))) });
  const beat = s.has('kick');
  const intro: TrackName[] = beat && drums.length > 1 ? [...drums.filter((x) => x === 'kick' || x === 'hat'), 'air'] : ['pad', 'air'];
  const introOk = fits(intro) ? intro : on.slice(0, 1);
  const out: Part[] = [
    part('intro', t`시작`, t`적은 소리로 문을 열어요.`, introOk),
    part('build', t`고조`, t`낮은 소리를 빼서 곧 터질 것처럼 기다리게 해요.`, on.filter((x) => !low2.includes(x)), (c) => {
      const roll = drums.find((x) => x === 'snare' || x === 'clap' || x === 'hat');
      return roll ? setSetting(c, `${roll}.fill`, '2') : c;
    }),
    part('drop', t`절정`, t`모든 소리가 한꺼번에 돌아와요.`, on),
    part('break', t`쉼`, t`드럼을 멈추고 화음과 멜로디만 남겨요.`, tune.filter((x) => x !== 'bass').length ? tune.filter((x) => x !== 'bass') : tune),
    part('outro', t`마무리`, t`멜로디를 거두고 천천히 문을 닫아요.`, beat ? ['kick', 'bass', 'air'] : tune.filter((x) => x !== 'pluck')),
  ];
  const seen = new Set<string>();
  return out.filter((x) => { const p = new Song(x.code), k = sig(p.p); if (!p.ok || seen.has(k) || !Object.keys(p.p.tracks).length) return false; seen.add(k); return true; });
}

// ------------------------------------------------------------------ why it sounds like this
export interface Fact { id: string; title: string; text: string; tracks: TrackName[] }
export interface ChordFact { deg: number; seventh: boolean; rest: boolean; name: string; role: Role; word: string; from: number; bars: number }
/** the chord boxes of the song with one word each about what they do */
export function chordFacts(src: string): ChordFact[] {
  const s = new Song(src), pad = s.p.tracks.pad;
  if (pad?.type !== 'chords') return [];
  const word: Record<Role, string> = { home: t`편안함`, away: t`떠남`, pull: t`당김`, plain: '' };
  return pad.chords.map((c, i) => { const f = chordInfo(s.p, c.deg, c.seventh); return { deg: c.deg, seventh: c.seventh, rest: c.rest, name: c.rest ? t`쉼` : f.name, role: f.role, word: c.rest ? '' : c.deg === 0 && isUneasy(f.name) ? t`불안함` : word[f.role], from: i * pad.every, bars: pad.every }; });
}
export function explain(src: string): Fact[] {
  const s = new Song(src), out: Fact[] = [];
  // chords whose bars stay silent are not part of what you hear
  const heard = heardSlots(s.p), ch = chordFacts(src).filter((c, i) => !c.rest && heard.has(i));
  if (ch.length && s.has('pad')) {
    const last = ch[ch.length - 1], first = ch[0], one = ch.every((c) => c.name === first.name), at = (r: Role) => ch.findIndex((c) => c.role === r);
    const away = ch[at('away')], pull = ch[at('pull')], half = ch.find((c) => halfAbove(s.p, c.deg)), uneasyHome = ch.find((c) => c.deg === 0 && isUneasy(c.name));
    const text = uneasyHome ? t`${uneasyHome.name}, 이 화음은 제자리인데도 불안하게 울려요. 돌아와도 편히 쉴 곳이 없어서 긴장이 풀리지 않아요.`
      : one ? t`화음이 ${first.name} 하나예요. 어디로도 떠나지 않아서, 최면에 걸린 듯 한곳에 머무는 느낌이 나요.`
      : s.p.scale.length !== 7 ? t`다섯 음만 쓰는 조라서 어느 화음도 세게 부딪히거나 당기지 않아요. 그래서 둥실둥실 떠다니는 느낌이 나요.`
      : half ? t`${half.name}, 이 화음은 제자리보다 피아노 건반 한 칸 위에 있어서 제자리로 세게 끌려가요. 그래서 어둡고 긴장돼요.`
      : last.role === 'pull' && first.role === 'home' ? t`마지막 ${last.name}에서 아직 끝나지 않은 느낌이 나고, 처음의 ${first.name}에 돌아오면 풀려요. 그래서 계속 돌아도 지루하지 않아요.`
      : away && pull && at('away') < at('pull') ? t`${away.name}에서 멀어지고 ${pull.name}에서 다시 끌어당겨요. 이 밀고 당김이 곡을 앞으로 움직여요.`
      : away && pull ? t`${pull.name}에서 긴장이 생겼다가, ${away.name}에서 부드럽게 누그러져요. 이 밀고 당김이 곡을 앞으로 움직여요.`
      : away ? t`${away.name}에서 멀어졌다가 돌아와요. 세게 당기는 화음이 없어서 화음의 움직임은 부드러워요.`
      : pull ? t`${pull.name}에서 긴장이 생기고, 편안한 화음에 닿으면 풀려요.` : t`편안한 화음끼리만 이어져서, 화음의 움직임은 잔잔해요.`;
    out.push({ id: 'chords', title: t`화음`, text, tracks: ['pad'] });
  }
  if (s.drums) {
    const back = (['snare', 'clap'] as TrackName[]).find((x) => s.has(x) && s.all(x).some((b) => b.some((h) => h.pos === 4 || h.pos === 12)));
    const k = s.has('kick') ? (s.half ? t`드럼은 빠른데 짝 소리는 마디 한가운데에서 한 번만 나요. 그래서 절반 빠르기로 묵직하게 흔들려요.` : s.four ? t`킥이 네 박을 모두 짚어요. 그래서 멈추지 않고 걷는 것처럼 들려요.` : t`킥이 네 박을 다 짚지 않고 비껴가요. 그래서 걷기보다 흔들거리는 느낌이 나요.`) : t`킥이 없어서 바닥에 닿지 않고 떠 있는 느낌이 나요.`;
    out.push({ id: 'beat', title: t`박자`, text: k + (back ? ' ' + (back === 'clap' ? t`2박과 4박의 클랩이 손뼉 치는 자리를 알려 줘요.` : t`2박과 4박의 스네어가 손뼉 치는 자리를 알려 줘요.`) : ''), tracks: ['kick', ...(back ? [back] : [])] });
  } else if (src.trim() && Object.keys(s.p.tracks).length) out.push({ id: 'beat', title: t`박자`, text: t`드럼이 없어서 시간이 느리게 흐르는 것처럼 들려요.`, tracks: [] });
  if (s.has('bass') && s.bars('bass')) {
    const a = s.all('bass'), b = a.flat(), moves = new Set(b.map((h) => mod(h.midi, 12))).size > 1, off = s.four && !a.some((x) => x.some((h) => h.pos % 4 === 0));
    const long = b.length && b.reduce((n, h) => n + h.len, 0) / b.length >= 4;
    out.push({ id: 'bass', title: t`베이스`, tracks: ['bass'], text: off ? t`베이스가 쿵과 쿵 사이에서만 울려요. 둘이 번갈아 밀어 줘서 바닥이 출렁여요.` : long ? t`베이스가 길게 눌려 있어요. 서두르지 않는 넓은 바닥이 깔려요.`
      : moves ? t`베이스가 음을 옮겨 다녀서, 낮은 곳에서도 작은 멜로디가 들려요.` : t`베이스가 한 음만 되풀이해요. 그래서 곡이 단단하고 고집스럽게 들려요.` });
  }
  if (s.p.swing > 0.05 && offSixteenths(s)) out.push({ id: 'swing', title: t`출렁임`, text: t`사이 소리들이 조금씩 늦게 나와요. 그래서 기계가 아니라 사람이 치는 것 같아요.`, tracks: [] });
  else if (s.has('pluck')) out.push({ id: 'melody', title: t`멜로디`, tracks: ['pluck'], text: s.p.tracks.pluck?.type === 'arp' ? t`멜로디가 화음을 한 음씩 풀어 쳐요. 그래서 바쁘게 움직여도 어긋나는 음이 없어요.` : count(s, 'pluck') <= 4 ? t`멜로디에 빈자리가 많아요. 그래서 한 음 한 음이 더 눈에 띄어요.` : t`멜로디가 촘촘히 움직여서 귀가 가장 먼저 따라가요.` });
  return out.slice(0, 4);
}

// ------------------------------------------------------------------ from nothing to a song, step by step
export type StepId = 'feel' | 'beat' | 'bass' | 'chords' | 'melody' | 'song';
export const STEPS: StepId[] = ['feel', 'beat', 'bass', 'chords', 'melody', 'song'];
export interface Choice { id: string; title: string; why: string; apply(src: string): string }
interface Feel { id: Style; tempo: number; scale: string; swing?: string; vinyl?: string; set: [string, string][] }
const FEELS: Feel[] = [
  { id: 'house', tempo: 122, scale: 'a minor', swing: '0.1', set: [['pad.cutoff', '0.5'], ['pad.delay', '0.25'], ['pad.pump', '0.4'], ['bass.cutoff', '0.3'], ['hat.gain', '0.26']] },
  { id: 'techno', tempo: 132, scale: 'f phrygian', set: [['pad.cutoff', '0.28'], ['pad.reverb', '0.7'], ['pad.pump', '0.6'], ['kick.drive', '0.2'], ['bass.cutoff', '0.28'], ['bass.decay', '0.16'], ['hat.gain', '0.24'], ['pluck.wave', 'bell'], ['pluck.gain', '0.26']] },
  { id: 'lofi', tempo: 82, scale: 'eb major', swing: '0.26', vinyl: '0.4', set: [['pad.wave', 'fm'], ['pad.cutoff', '0.4'], ['pad.gain', '0.5'], ['hat.gain', '0.2'], ['bass.cutoff', '0.22'], ['pluck.cutoff', '0.4']] },
  { id: 'ambient', tempo: 72, scale: 'f lydian', set: [['pad.cutoff', '0.34'], ['pad.decay', '0.9'], ['pad.reverb', '0.8'], ['bass.cutoff', '0.14'], ['bass.gain', '0.4'], ['hat.gain', '0.14'], ['pluck.wave', 'bell'], ['pluck.delay', '0.5'], ['pluck.gain', '0.3']] },
];
const feelOf = (src: string) => { const s = new Song(src), p = s.p; return FEELS.find((f) => f.tempo === p.tempo && f.scale === p.scaleName)?.id ?? s.style; };
const beatOf = (lines: Partial<Record<'kick' | 'snare' | 'clap' | 'hat', string>>) => (src: string) => {
  let c = src;
  for (const x of ['ride', 'perc'] as const) c = dropLine(c, x);
  for (const x of ['kick', 'snare', 'clap', 'hat'] as const) c = lines[x] ? writeLine(c, x, lines[x]!) : readLine(c, x) ? dropLine(c, x) : c;
  return c;
};
/** remove only the pattern line: the sound settings that came with the feeling stay */
const dropLine = (src: string, tr: TrackName) => { const l = readLine(src, tr); return l ? src.split('\n').filter((_, i) => i !== l.index).join('\n') : src; };
const BACK = '. . . . x . . . . . . . x . . .', FOUR = 'x . . . x . . . x . . . x . . .', OFF = '. . o . . . o . . . o . . . o .';

/** what can be chosen at a step. Every choice fits every other one, so nothing picked here can sound wrong. */
export function choices(step: StepId, src: string): Choice[] {
  const feel = feelOf(src), slow = feel === 'lofi' || feel === 'ambient';
  const C = (id: string, title: string, why: string, apply: (s: string) => string): Choice => ({ id, title, why, apply });
  if (step === 'feel') return FEELS.map((f) => C(f.id, { house: t`들썩이게`, techno: t`어둡고 세게`, lofi: t`느긋하게`, ambient: t`고요하게` }[f.id as 'house']!, { house: t`걷다가 춤추게 되는 빠르기예요.`, techno: t`빠르고 차가워요. 밤늦은 클럽 같아요.`, lofi: t`느리고 포근해요. 비 오는 날 방 안 같아요.`, ambient: t`아주 느려요. 새벽 공기처럼 떠 있어요.` }[f.id as 'house']!, (src0) => {
    let c = src0;
    for (const k of ['swing', 'vinyl']) c = setSetting(c, k, null);
    for (const g of FEELS) for (const [k] of g.set) c = setSetting(c, k, null);
    c = setSetting(c, 'tempo', String(f.tempo)); c = setSetting(c, 'scale', f.scale);
    if (f.swing) c = setSetting(c, 'swing', f.swing);
    if (f.vinyl) c = setSetting(c, 'vinyl', f.vinyl);
    // one resting chord, so the feeling can be heard before anything else exists
    if (!readLine(c, 'pad')) c = writeLine(c, 'pad', `chords ${token(parse(c).partial, 0, f.id === 'house' || f.id === 'lofi')} every 2`);
    for (const [k, v] of f.set) c = setSetting(c, k, v);
    return c;
  }));
  if (step === 'beat') return slow ? [
    C('sway', t`비틀비틀`, t`쿵이 조금 비껴 떨어져서 고개를 끄덕이게 돼요.`, beatOf({ kick: 'x . . . . . . x . . x . . . . .', snare: BACK, hat: 'x . x . x . x . x . x . x . x x?' })),
    C('heart', t`심장처럼`, t`둥둥, 하고 쉬어요. 나머지는 비워 둬요.`, beatOf({ kick: 'x . x . . . . . x . x . . . . .' })),
    C('drops', t`물방울처럼`, t`쿵 없이 작은 소리만 가끔 떨어져요.`, beatOf({ hat: '. . . . . . x? . . . . x? . . x .' })),
  ] : [
    C('walk', t`쿵쿵쿵쿵`, t`네 번을 고르게 짚어요. 가장 따라가기 쉬워요.`, beatOf({ kick: FOUR, clap: BACK, hat: OFF })),
    C('run', t`달리는 기차`, t`쿵 사이를 잘게 채워서 더 빨라진 것 같아요.`, beatOf({ kick: 'X . . . x . . . x . . . x . . .', clap: BACK, hat: 'x x o x x x o x x x o x x x o x' })),
    C('broken', t`부서진 걸음`, t`쿵이 예상과 다른 곳에 떨어져서 튕겨요.`, beatOf({ kick: 'x . . . . . x . . . x . . . . .', snare: BACK, hat: 'x . x . x . o . x . x . x . o .' })),
  ];
  // the bass answers the kick that was really chosen, whatever its rhythm
  const song = new Song(src), kicks = song.has('kick') ? (song.all('kick')[0] ?? []).map((h) => Math.round(h.pos)) : [];
  const write = (at: number[], hold: (i: number) => number) => { const out = new Array<string>(16).fill('.'); at.forEach((x, i) => { out[x] = 'R'; for (let k = 1; k < hold(i) && x + k < 16; k++) out[x + k] = '~'; }); return out.join(' '); };
  const steps = kicks.length ? write(kicks, (i) => { const room = (kicks[i + 1] ?? 16) - kicks[i]; return room >= 6 ? 3 : room >= 4 ? 2 : 1; }) : 'R ~ ~ . . . . R . . R ~ . . . .';
  const free: number[] = [];
  for (const x of [2, 6, 10, 14]) { const y = [x, x + 2, x - 2].find((k) => k > 0 && k < 16 && !kicks.includes(k) && !free.includes(k)); if (y !== undefined) free.push(y); }
  const gap = write(free.sort((x, y) => x - y), () => 1);
  const bass = (pat: string) => (c: string) => writeLine(c, 'bass', bassBody(c, pat));
  if (step === 'bass') return [
    C('long', t`길게 누르기`, t`바닥에 넓은 담요를 깔아요.`, bass('R ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ . .')),
    slow ? C('steps', t`띄엄띄엄 걷기`, kicks.length ? t`쿵과 함께 짚고 나머지는 쉬어요.` : t`몇 번만 짚고 나머지는 쉬어요.`, bass(steps)) : C('gap', kicks.length ? t`쿵 사이로 들어가기` : t`박과 박 사이로 들어가기`, kicks.length ? t`쿵이 쉴 때만 울려서 바닥이 출렁여요.` : t`박이 비는 자리에서만 울려서 바닥이 출렁여요.`, bass(gap)),
    C('hop', t`높이 뛰기`, t`같은 음을 낮게, 높게 오가며 통통 튀어요.`, bass(slow ? 'R ~ . . . . O . R ~ . . . . O .' : 'R . . R . . O . R . . R . . O .')),
  ];
  if (step === 'chords') {
    const p = parse(src).partial, sev = feel === 'house' || feel === 'lofi', every = feel === 'ambient' ? 2 : 1;
    const prog = (degs: number[], ev = every) => (c: string) => {
      const q = parse(c).partial, pad = q.tracks.pad, line: PadLine = { chords: degs.map((d) => token(q, d, sev)), every: ev, hits: null };
      return pad?.type === 'chords' && readLine(c, 'bass') ? rechord(c, line) : writeLine(c, 'pad', writePad(line));
    };
    const n = p.scale.length, safe = (d: number) => (/dim|aug/.test(chordInfo(p, d, false).name) ? mod(d - 2, n) : d);
    const warm = [0, 5, 3, closers(p)[0] ?? 3].map(safe), list = [progOf(p), warm], two = safe(feel === 'techno' ? 1 : 3);
    return [
      C('story', t`떠났다가 돌아오기`, t`네 번 바뀌면서 이야기처럼 흘러요.`, prog(list[0])),
      C('warm', t`천천히 물들기`, t`비슷한 화음으로 이어져서 부드러워요.`, prog(same(list[1].map(String), list[0].map(String)) ? [0, 2, 5, 3].map(safe) : list[1])),
      C('two', t`두 색만 오가기`, halfAbove(p, two) ? t`바로 옆 화음과 오가서 어둡고 긴장돼요.` : t`둘 사이를 오가서 편안하고 단순해요.`, prog([0, two], 2)),
    ];
  }
  if (step === 'melody') {
    const mel = (d: 0 | 1) => (c: string) => writeLine(c, 'pluck', melodyBody(dropLine(c, 'pluck'), d) ?? 'arp up 8 x2');
    return [
      C('few', t`드문드문 노래하기`, t`몇 음만 길게 남겨서 여백이 들려요.`, mel(0)),
      C('sing', t`흥얼거리기`, t`짧은 가락이 되풀이돼서 기억에 남아요.`, mel(1)),
      C('roll', t`구슬 굴리기`, t`화음을 한 음씩 빠르게 풀어요.`, (c) => writeLine(c, 'pluck', slow ? 'arp up 8 x2' : 'arp updown 16 x2')),
    ];
  }
  return [];
}
/** the empty page the guided path starts from */
export const blank = (title: string) => `// ${title}\n`;
