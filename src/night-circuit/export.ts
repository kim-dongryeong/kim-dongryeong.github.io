// Exporting audio and MIDI.
//   WAV mix   — the set is rendered again faster than real time in an OfflineAudioContext (no recording needed)
//   WAV stems — the same render once per track with that track soloed, so a producer can finish it in another program
//   MIDI file — the notes of one deck as a Standard MIDI File (type 1, one track per instrument)

import { Engine } from './engine';
import { TRACKS, TRACK_KO, pitchToMidi, chordMidis, arpNotes, type Program, type TrackName } from './lang';

export interface RenderOpts {
  programs: (Program | null)[];
  tempo: number;
  xf: number;
  bars: number;
  solo?: TrackName;
  /** copy the live mixer state (EQ, faders, samples) onto the offline engine */
  setup?: (e: Engine) => void;
}

export async function renderWav(o: RenderOpts): Promise<Blob> {
  const sr = 44100;
  const dur = (o.bars * 16 * 15) / o.tempo + 3; // + 3 s for reverb and echo tails
  const ctx = new OfflineAudioContext(2, Math.ceil(dur * sr), sr);
  const e = new Engine(ctx);
  o.programs.forEach((p, d) => { if (p) e.setProgram(d, p); });
  e.setTempo(o.tempo);
  e.setXf(o.xf);
  o.setup?.(e);
  if (o.solo) e.setSolo(o.solo, true);
  e.start(0.05);
  const end = (o.bars * 16 * 15) / o.tempo + 0.05;
  // schedule only the requested bars; the tail rings out after
  e.schedule(end - 0.001);
  e.running = false;
  const buf = await ctx.startRendering();
  return wavBlob(buf);
}

export function wavBlob(buf: AudioBuffer): Blob {
  const ch = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate;
  const data = new DataView(new ArrayBuffer(44 + len * ch * 2));
  const str = (off: number, t: string) => { for (let i = 0; i < t.length; i++) data.setUint8(off + i, t.charCodeAt(i)); };
  str(0, 'RIFF'); data.setUint32(4, 36 + len * ch * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, ch, true);
  data.setUint32(24, sr, true); data.setUint32(28, sr * ch * 2, true); data.setUint16(32, ch * 2, true); data.setUint16(34, 16, true);
  str(36, 'data'); data.setUint32(40, len * ch * 2, true);
  const chans = Array.from({ length: ch }, (_, i) => buf.getChannelData(i));
  let off = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) {
    const v = Math.max(-1, Math.min(1, chans[c][i]));
    data.setInt16(off, v < 0 ? v * 0x8000 : v * 0x7fff, true);
    off += 2;
  }
  return new Blob([data.buffer], { type: 'audio/wav' });
}

/** tracks that actually have a line in either program */
export function usedTracks(programs: (Program | null)[]): TrackName[] {
  return TRACKS.filter((t) => programs.some((p) => p && p.tracks[t]));
}

// ---------------------------------------------------------------- MIDI file
const DRUM_NOTE: Partial<Record<TrackName, number>> = { kick: 36, snare: 38, clap: 39, hat: 42, s1: 60, s2: 62 };
const PPQ = 96; // ticks per quarter note; a 16th = 24 ticks

interface MNote { tick: number; len: number; note: number; vel: number }

function notesOf(p: Program, tr: TrackName, bars: number): MNote[] {
  const tp = p.tracks[tr];
  const out: MNote[] = [];
  if (!tp) return out;
  const T16 = PPQ / 4;
  for (let bar = 0; bar < bars; bar++) {
    const base = bar * 16 * T16;
    if (tp.type === 'steps') {
      const b = tp.bars[bar % tp.bars.length];
      for (const ev of b.events) {
        const tick = base + Math.round((ev.i * 16 * T16) / b.n);
        const len = Math.max(1, Math.round((ev.len * 16 * T16) / b.n) - 2);
        const note = tr === 'bass' || tr === 'pluck' ? pitchToMidi(p, tr, ev.pitch ?? { deg: 0 }) : tr === 'hat' && ev.open ? 46 : DRUM_NOTE[tr] ?? 60;
        out.push({ tick, len, note, vel: Math.round(ev.vel * 110 * (ev.prob < 1 ? 0.8 : 1)) });
      }
    } else if (tp.type === 'chords') {
      const ch = tp.chords[Math.floor(bar / tp.every) % tp.chords.length];
      if (ch.rest) continue;
      const cm = chordMidis(p, ch);
      const notes = [cm.root, ...cm.notes];
      if (tp.hits) {
        const b = tp.hits[bar % tp.hits.length];
        for (const ev of b.events) {
          const tick = base + Math.round((ev.i * 16 * T16) / b.n);
          for (const n of notes) out.push({ tick, len: Math.round((ev.len * 16 * T16) / b.n), note: n, vel: 80 });
        }
      } else if (bar % tp.every === 0) {
        for (const n of notes) out.push({ tick: base, len: tp.every * 16 * T16 - 4, note: n, vel: 72 });
      }
    } else if (tp.type === 'arp') {
      const pad = p.tracks.pad;
      const ch = pad && pad.type === 'chords' ? pad.chords[Math.floor(bar / pad.every) % pad.chords.length] : { deg: 0, seventh: false, rest: false };
      const seq = arpNotes(p, ch.rest ? { deg: 0, seventh: false } : ch, tp.mode, tp.octaves);
      for (let k = 0; k < tp.rate; k++) {
        const n = tp.mode === 'random' ? seq[Math.floor(Math.random() * seq.length)] : seq[(bar * tp.rate + k) % seq.length];
        out.push({ tick: base + Math.round((k * 16 * T16) / tp.rate), len: Math.max(1, Math.round((16 * T16) / tp.rate) - 2), note: n, vel: k % 4 === 0 ? 96 : 76 });
      }
    }
  }
  return out;
}

const vlq = (n: number) => { const b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; };
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const text = (s: string) => [...new TextEncoder().encode(s)];

/** one deck as a type-1 Standard MIDI File; the air layer is random each time, so it is left out */
export function midiFile(p: Program, bars: number, tempo: number): Uint8Array {
  const tracks: number[][] = [];
  const us = Math.round(60000000 / tempo);
  tracks.push([0, 0xff, 0x51, 3, (us >> 16) & 255, (us >> 8) & 255, us & 255, 0, 0xff, 0x58, 4, 4, 2, 24, 8, 0, 0xff, 0x2f, 0]);
  let chan = 0;
  for (const tr of TRACKS) {
    if (tr === 'air' || !p.tracks[tr]) continue;
    const drum = DRUM_NOTE[tr] !== undefined;
    const c = drum ? 9 : chan++ % 9;
    const evs: { tick: number; bytes: number[] }[] = [];
    for (const n of notesOf(p, tr, bars)) {
      evs.push({ tick: n.tick, bytes: [0x90 | c, n.note, Math.max(1, Math.min(127, n.vel))] });
      evs.push({ tick: n.tick + n.len, bytes: [0x80 | c, n.note, 0] });
    }
    evs.sort((a, b) => a.tick - b.tick || (a.bytes[0] & 0xf0) - (b.bytes[0] & 0xf0));
    const name = text(`${tr} ${TRACK_KO[tr]}`);
    const data: number[] = [0, 0xff, 0x03, ...vlq(name.length), ...name];
    let last = 0;
    for (const e of evs) { data.push(...vlq(e.tick - last), ...e.bytes); last = e.tick; }
    data.push(0, 0xff, 0x2f, 0);
    tracks.push(data);
  }
  const head = [...text('MThd'), ...u32(6), 0, 1, 0, tracks.length, (PPQ >> 8) & 255, PPQ & 255];
  const body = tracks.flatMap((t) => [...text('MTrk'), ...u32(t.length), ...t]);
  return new Uint8Array([...head, ...body]);
}
