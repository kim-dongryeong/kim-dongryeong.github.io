// Exporting audio and MIDI.
//   WAV mix   — the set is rendered again faster than real time in an OfflineAudioContext (no recording needed)
//   WAV stems — the same render once per track, taken before the master compressor and limiter, so that the
//               files added together are exactly the mix (also written as a file) without those two
//   MIDI file — the notes of one deck as a Standard MIDI File (type 1, one track per instrument)
//
// All three use one engine with one seed, so notes that come "only sometimes" are the same in every file.

import { Engine, type NoteEvent } from './engine';
import { TRACKS, TRACK_KO, type Program, type TrackName } from './lang';

export interface RenderOpts {
  programs: (Program | null)[];
  /** which decks can be heard at all (crossfader, fader); the others still run, because both decks share one source of chance */
  heard?: boolean[];
  tempo: number;
  xf: number;
  bars: number;
  /** loop = exactly as long as the bars, with what still rings at the end folded into the start; tail = rings out at the end */
  end: 'loop' | 'tail';
  seed: number;
  /** copy the live mixer state (EQ, faders, mutes, samples) onto the offline engine */
  setup?: (e: Engine) => void;
}
/** what to listen to: the finished mix, everything before the master, one track, or the record noise */
type Part = 'mix' | 'dry' | TrackName | 'vinyl';

const SR = 44100;
/** time for knobs and faders to settle before the first note; cut off afterwards */
const PRE = SR;
export const TAIL_SECONDS = 6;
/** samples at the end of a loop that are blended into the sound that led up to its start */
const SEAM = 1024;

/** whole samples per loop, and the tempo that fits them exactly (off by less than half a sample per loop) */
export function loopSize(bars: number, tempo: number): { frames: number; tempo: number } {
  const exact = (bars * 240 * SR) / tempo;
  const frames = Math.round(exact);
  return { frames, tempo: (bars * 240 * SR) / frames };
}
/** how long the slowest sound keeps ringing, in seconds: that much has to be played before the loop is recorded */
function ringOut(programs: (Program | null)[], tempo: number): number {
  let s = Math.max(6, 540 / tempo);
  for (const p of programs) {
    if (!p) continue;
    if (p.tracks.air) s = Math.max(s, 24);
    if (p.tracks.pad) s = Math.max(s, 6 + p.params.pad.decay * 14);
    if (p.tracks.pluck) s = Math.max(s, 5 + p.params.pluck.decay * 8);
    if (p.tracks.s1 || p.tracks.s2) s = Math.max(s, 12);
  }
  return s;
}
/** after how many bars the code is back at its beginning */
export function cycleBars(programs: (Program | null)[]): number {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  let n = 1;
  const add = (k: number) => { if (k > 1) n = (n * k) / gcd(n, k); };
  for (const p of programs) for (const tr of TRACKS) {
    const tp = p?.tracks[tr];
    if (!p || !tp) continue;
    const P = p.params[tr];
    add(P.sweep);
    if (tp.type === 'steps') {
      if (P.poly > 0) { const k = tp.bars.reduce((a, b) => a + b.n, 0); add(k / gcd(k, 16)); } else { add(tp.bars.length); add(P.rev); }
      add(P.fill);
    } else if (tp.type === 'chords') { add(tp.chords.length * tp.every); if (tp.hits) add(tp.hits.length); }
  }
  return n;
}

function makeEngine(ctx: BaseAudioContext, o: RenderOpts, tempo: number): Engine {
  const e = new Engine(ctx, o.seed);
  o.programs.forEach((p, d) => { if (p) e.setProgram(d, p); });
  e.setXf(o.xf);
  o.setup?.(e);
  // the tempo was fitted to whole samples and may be a hair outside the range of the slider
  e.setTempo(tempo); e.tempo = tempo;
  e.endBar = o.bars;
  e.start(PRE / SR);
  return e;
}
const audible = (o: RenderOpts) => o.programs.filter((_, d) => o.heard?.[d] !== false);
/** after how many bars this render is back at its beginning */
export const roundOf = (o: RenderOpts) => cycleBars(audible(o));
interface Task { at: number; run: () => void }
/** the piece once, bar by bar, its first step on sample `at` */
function playOnce(e: Engine, at: number, steps: number): Task[] {
  const step = (15 / e.tempo) * SR, out: Task[] = [];
  for (let k = 0; k < steps; k += 16) out.push({
    at: at + k * step,
    run: () => {
      if (k === 0) { e.step = 0; e.nextTime = at / SR; for (const d of e.decks) d.walk = 4; }
      e.schedule((at + (Math.min(steps, k + 16) - 0.5) * step) / SR);
    },
  });
  return out;
}
/** render, planning each bar just before it is due: notes that wait for their turn slow the browser down a lot */
async function perform(ctx: OfflineAudioContext, tasks: Task[], progress?: (part: number) => void): Promise<AudioBuffer> {
  let failed: unknown = null;
  for (const [i, t] of tasks.entries()) {
    const due = t.at / SR - 0.25;
    // not every browser can pause an offline render; there everything is planned at the start
    if (i === 0 || typeof ctx.suspend !== 'function') t.run();
    else void ctx.suspend(due).then(() => { try { t.run(); } catch (err) { failed = err; } void ctx.resume(); progress?.(i / tasks.length); });
  }
  const buf = await ctx.startRendering();
  if (failed) throw failed;
  return buf;
}

/** how many samples later a click comes out of a chain of nodes */
async function lateBy(build: (ctx: OfflineAudioContext) => AudioNode): Promise<number> {
  const ctx = new OfflineAudioContext(1, SR, SR), at = SR / 2;
  const b = ctx.createBuffer(1, 1, SR), s = ctx.createBufferSource();
  b.getChannelData(0)[0] = 0.02;
  s.buffer = b; s.connect(build(ctx)); s.start(at / SR);
  const y = (await ctx.startRendering()).getChannelData(0);
  let k = at;
  for (let i = at; i < y.length; i++) if (Math.abs(y[i]) > Math.abs(y[k])) k = i;
  return k - at;
}
let lag: Promise<{ master: number; drive: number }> | null = null;
/** the master compressor and limiter look a little ahead, and distortion needs a moment too. Both make the sound late by an amount that depends on the browser, so it is measured. */
export function delays() {
  return (lag ??= Promise.all([
    lateBy((ctx) => new Engine(ctx, 1).mixIn),
    lateBy((ctx) => { const w = ctx.createWaveShaper(); w.curve = new Float32Array([-1, 0, 1]); w.oversample = '2x'; w.connect(ctx.destination); return w; }),
  ]).then(([master, drive]) => ({ master, drive })));
}

async function render(o: RenderOpts, part: Part, progress?: (part: number) => void): Promise<Float32Array[]> {
  const { frames, tempo } = loopSize(o.bars, o.tempo), loop = o.end === 'loop';
  const warm = loop ? Math.ceil((ringOut(audible(o), tempo) * SR) / frames) : 0;
  const late = await delays();
  const from = PRE + warm * frames + (part === 'mix' ? late.master : 0);
  const len = loop ? frames : frames + TAIL_SECONDS * SR;
  const ctx = new OfflineAudioContext(2, from + len, SR);
  const e = makeEngine(ctx, o, tempo);
  e.driveLag = late.drive / SR;
  if (part !== 'mix') {
    (e.preMaster as AudioNode).disconnect();
    e.preMaster.connect(ctx.destination);
    // tracks are unplugged after the pump, so a silent kick still pushes the other tracks down
    if (part !== 'dry') for (const d of e.decks) {
      for (const t of TRACKS) if (t !== part) d.ch[t].mute.disconnect();
      if (part !== 'vinyl') d.vinyl.disconnect();
    }
  }
  // a deck nobody hears still makes its choices, because both decks share one source of chance, but its sound need not be worked out
  e.decks.forEach((d, i) => { if (o.heard?.[i] === false) { for (const t of TRACKS) d.ch[t].mute.disconnect(); d.vinyl.disconnect(); } });
  const tasks: Task[] = [];
  for (let k = 0; k <= warm; k++) tasks.push(...playOnce(e, PRE + k * frames, o.bars * 16));
  // the limiter hears the next first beat coming, so it has to be there
  if (loop) tasks.push(...playOnce(e, PRE + (warm + 1) * frames, 1).map((t) => ({ ...t, at: t.at - SR / 20 })));
  const buf = await perform(ctx, tasks, progress);
  e.running = false;
  return [0, 1].map((c) => {
    const all = buf.getChannelData(c), y = all.slice(from, from + len);
    if (loop) {
      // repeated notes are identical on both sides of the seam; only noise that never stops (wind, record crackle) needs the blend
      for (let i = 0; i < SEAM; i++) { const w = (i + 1) / SEAM, k = frames - SEAM + i; y[k] = y[k] * (1 - w) + all[from - SEAM + i] * w; }
    } else for (let i = 0; i < SR; i++) y[len - 1 - i] *= i / SR;
    return y;
  });
}
const peakOf = (chans: Float32Array[]) => { let p = 0; for (const c of chans) for (let i = 0; i < c.length; i++) { const a = Math.abs(c[i]); if (a > p) p = a; } return p; };

/** the finished mix, as heard */
export async function renderWav(o: RenderOpts, progress?: (part: number) => void): Promise<Blob> { return encode(await render(o, 'mix', progress), SR, 1); }

export interface Stems { files: { name: TrackName | 'vinyl' | 'all'; blob: Blob }[]; /** tracks left out because they make no sound */ silent: string[]; gainDb: number }
/** every track on its own plus the sum of them all, before the master, turned down together so that none of them clips */
export async function renderStems(o: RenderOpts, progress: (done: number, total: number) => void): Promise<Stems> {
  const parts: Part[] = ['dry', ...usedTracks(audible(o))];
  if (audible(o).some((p) => p && p.vinyl > 0)) parts.push('vinyl');
  const kept: (Blob | null)[] = parts.map(() => null), silent: string[] = [];
  let peak = 0, next = 0, done = 0;
  // the browser renders each one on its own thread, so a few at a time finish sooner
  const worker = async () => {
    while (next < parts.length) {
      const k = next++, part = parts[k];
      const y = await render(o, part), p = peakOf(y);
      progress(++done, parts.length);
      if (part !== 'dry' && p < 1e-5) { silent.push(part); continue; }
      peak = Math.max(peak, p);
      // the common level is known only at the end; until then the browser may keep the samples on disk
      kept[k] = new Blob(y as BlobPart[]);
    }
  };
  progress(0, parts.length);
  await Promise.all(Array.from({ length: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 2)) }, worker));
  const gain = Math.min(1, 0.944 / Math.max(peak, 1e-9)); // half a decibel below full scale
  const files: Stems['files'] = [];
  for (const [k, raw] of kept.entries()) {
    if (!raw) continue;
    const part = parts[k], a = new Float32Array(await raw.arrayBuffer()), n = a.length / 2;
    files.push({ name: part === 'dry' ? 'all' : (part as TrackName | 'vinyl'), blob: encode([a.subarray(0, n), a.subarray(n)], SR, gain) });
  }
  return { files, silent, gainDb: 20 * Math.log10(gain) };
}

/** 24-bit PCM WAV */
function encode(chans: Float32Array[], sr: number, gain: number): Blob {
  const ch = chans.length, len = chans[0].length, size = len * ch * 3, pad = size % 2;
  const out = new Uint8Array(44 + size + pad), head = new DataView(out.buffer);
  const str = (off: number, t: string) => { for (let i = 0; i < t.length; i++) out[off + i] = t.charCodeAt(i); };
  str(0, 'RIFF'); head.setUint32(4, 36 + size + pad, true); str(8, 'WAVE');
  str(12, 'fmt '); head.setUint32(16, 16, true); head.setUint16(20, 1, true); head.setUint16(22, ch, true);
  head.setUint32(24, sr, true); head.setUint32(28, sr * ch * 3, true); head.setUint16(32, ch * 3, true); head.setUint16(34, 24, true);
  str(36, 'data'); head.setUint32(40, size, true);
  let off = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) {
    const v = Math.max(-0x800000, Math.min(0x7fffff, Math.round(chans[c][i] * gain * 0x800000)));
    out[off++] = v & 255; out[off++] = (v >> 8) & 255; out[off++] = (v >> 16) & 255;
  }
  return new Blob([out], { type: 'audio/wav' });
}
export const wavBlob = (buf: AudioBuffer): Blob => encode(Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i)), buf.sampleRate, 1);

/** tracks that actually have a line in either program */
export function usedTracks(programs: (Program | null)[]): TrackName[] {
  return TRACKS.filter((t) => programs.some((p) => p && p.tracks[t]));
}

// ---------------------------------------------------------------- MIDI file
const DRUM_NOTE: Partial<Record<TrackName, number>> = { kick: 36, snare: 38, clap: 39, hat: 42, ride: 51, perc: 37 };
const PERC_NOTE: Record<string, number> = { rim: 37, tom: 45, cowbell: 56, metal: 53, shaker: 70, conga: 63, clave: 75 };
const PPQ = 480, T16 = PPQ / 4; // ticks per quarter note and per 16th: fine enough for swing

interface MNote { tick: number; len: number; note: number; vel: number; slide?: boolean }

/** every note the engine plays in the piece, without making any sound */
export function playedNotes(o: RenderOpts): (NoteEvent & { pos: number })[] {
  const { tempo } = loopSize(o.bars, o.tempo), e = makeEngine(new OfflineAudioContext(2, 128, SR), o, tempo);
  const out: (NoteEvent & { pos: number })[] = [];
  e.onNote = (n) => out.push({ ...n, pos: (n.time - PRE / SR) / (15 / tempo) });
  for (const t of playOnce(e, PRE, o.bars * 16)) t.run();
  e.running = false;
  return out;
}
/** a small gap before the next note, so that the same pitch twice in a row is two notes */
const GAP = 8;
/** other programs read overlapping notes on a mono synth as a glide, so a gliding note reaches a little into the next one */
function joinSlides(list: MNote[]): MNote[] {
  if (!list.some((n) => n.slide)) return list;
  const out: MNote[] = [];
  for (const n of [...list].sort((a, b) => a.tick - b.tick)) {
    const last = out[out.length - 1], touch = last?.slide && Math.abs(last.tick + last.len + GAP - n.tick) <= 2;
    // the same pitch again is one longer note: two overlapping copies would cut each other off
    if (touch && last.note === n.note) { last.len = n.tick + n.len - last.tick; last.slide = n.slide; continue; }
    if (touch) last.len += GAP + PPQ / 16;
    out.push(n);
  }
  return out;
}

const vlq = (n: number) => { const b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; };
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const text = (s: string) => [...new TextEncoder().encode(s)];

/** one deck as a type-1 Standard MIDI File. The notes are the ones the engine plays for the same options, so swing,
 *  fills, reversed bars and chance notes match the WAV. */
export function midiFile(o: RenderOpts, deck: number): Uint8Array {
  const p = o.programs[deck]!, { tempo } = loopSize(o.bars, o.tempo), played = playedNotes(o).filter((n) => n.deck === deck);
  const tracks: number[][] = [], end = o.bars * 16 * T16;
  const us = Math.round(60000000 / tempo);
  tracks.push([0, 0xff, 0x51, 3, (us >> 16) & 255, (us >> 8) & 255, us & 255, 0, 0xff, 0x58, 4, 4, 2, 24, 8, ...vlq(end), 0xff, 0x2f, 0]);
  let chan = 0;
  for (const tr of TRACKS) {
    if (!p.tracks[tr]) continue;
    const drum = DRUM_NOTE[tr] !== undefined;
    const c = drum ? 9 : chan++ % 9;
    const list = joinSlides(played.filter((n) => n.track === tr).map((n) => {
      const tick = Math.max(0, Math.round(n.pos * T16)), full = Math.round((n.dur / (15 / tempo)) * T16);
      const note = !drum ? n.midi : tr === 'hat' && n.open ? 46 : tr === 'perc' ? PERC_NOTE[p.params.perc.wave] : DRUM_NOTE[tr]!;
      return { tick, len: Math.max(1, full - GAP), note, vel: Math.round(n.vel * 110), slide: n.slide };
    }));
    const evs: { tick: number; bytes: number[] }[] = [];
    for (const n of list) {
      const note = Math.max(0, Math.min(127, n.note));
      evs.push({ tick: n.tick, bytes: [0x90 | c, note, Math.max(1, Math.min(127, n.vel))] });
      evs.push({ tick: Math.max(n.tick + 1, Math.min(end, n.tick + n.len)), bytes: [0x80 | c, note, 0] });
    }
    evs.sort((a, b) => a.tick - b.tick || (a.bytes[0] & 0xf0) - (b.bytes[0] & 0xf0));
    const name = text(`${tr} ${TRACK_KO[tr]}`);
    const data: number[] = [0, 0xff, 0x03, ...vlq(name.length), ...name];
    let last = 0;
    for (const e of evs) { data.push(...vlq(e.tick - last), ...e.bytes); last = e.tick; }
    data.push(...vlq(Math.max(0, end - last)), 0xff, 0x2f, 0);
    tracks.push(data);
  }
  const head = [...text('MThd'), ...u32(6), 0, 1, 0, tracks.length, (PPQ >> 8) & 255, PPQ & 255];
  const body = tracks.flatMap((t) => [...text('MTrk'), ...u32(t.length), ...t]);
  return new Uint8Array([...head, ...body]);
}
