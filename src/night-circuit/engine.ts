// Audio engine: every sound is synthesised with the Web Audio API (no samples).
//
// Graph
//   voices → track channel (drive → gain → pump → pan → mute) ─┬─ deck bus ──────────┐
//                                               ├─ deck reverb send ──┼→ convolution reverb (generated IR) ─┐
//                                               └─ deck delay send ───┼→ ping-pong delay (tempo-synced) ────┤
//   deck bus / sends carry the crossfader gain (equal power)          ↓                                    ↓
//   mix → master HP/LP (DJ filter) → drop HP → glue compressor → limiter → soft clipper → analyser → out (+ recorder)
//
// Scheduling: a look-ahead scheduler walks a 16th-note grid on AudioContext time; every event is placed with
// start(time) / setValueAtTime(time), so timing is sample accurate however late the timer callback fires.
import { TRACKS, DRUMS, TEMPO_MIN, TEMPO_MAX, type TrackName, type Program, type Params, type Bar, type Ev, pitchToMidi, chordMidis, arpNotes, trackBase, degToMidi } from './lang';

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export type VisEvent =
  | { time: number; kind: 'step'; step: number }
  | { time: number; kind: 'hit'; deck: number; track: TrackName }
  | { time: number; kind: 'applied'; deck: number }
  | { time: number; kind: 'mix'; xf: number; tempo: number; done: boolean }
  | { time: number; kind: 'drop'; phase: 'cut' | 'slam' };

interface Channel {
  /** voices play into this; `thru` is the clean path, `drive` the distorted one (built on first use) */
  entry: GainNode; thru: GainNode; drive: { pre: GainNode; bite: BiquadFilterNode; post: GainNode } | null;
  input: GainNode; duck: GainNode; pan: StereoPannerNode; mute: GainNode; rev: GainNode; dly: GainNode;
  /** the last dip of the pump: when, how deep, how fast it comes back */
  dip: { t: number; d: number; tau: number };
}

/** a note the sequencer placed. Exports read the notes from here, so a file can never disagree with the sound. */
export interface NoteEvent { deck: number; track: TrackName; time: number; dur: number; vel: number; midi: number; open: boolean; /** glides into the next note */ slide: boolean }

/** a repeatable source of chance (mulberry32): the same seed always gives the same numbers */
export function seeded(seed: number): () => number {
  let a = seed | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
/** a new seed for a part of a render (a bar, a string) */
const mixSeed = (seed: number, part: number) => Math.imul(seed ^ Math.imul(part + 1, 0x9e3779b1), 0x85ebca6b);

/** one sounding note of a line that can glide. `next` moves it to another note instead of striking again. */
interface Voice {
  wave: string; t0: number;
  /** a following note may take this voice over until this time; 0 = it does not glide */
  until: number;
  next(t: number, midi: number, vel: number, dur: number, hold: number): void;
  choke?(t: number): void;
  /** bends the filter to the wobble between two times; the planner calls it for every 16th the note still sounds */
  wob?(from: number, to: number, first?: boolean): void;
  /** when it has died away */
  end?: number;
  /** its own way out, when it was planned far ahead and may have to be taken back */
  tap?: GainNode;
}
/** one planned 16th: when it starts, how long it is, and the programs heard during it */
interface Mark { step: number; time: number; sd: number; progs: (Program | null)[] }
/** everything needed to plan again from one 16th on, as if nothing after it had been planned yet */
interface Snap {
  step: number; time: number; tempo: number; xf: number; mix: Mix | null; dropBar: number; atBar: ((t: number) => void)[]; mutes: Set<TrackName>; solos: Set<TrackName>;
  decks: { prog: Program | null; pending: Program | null; sinceKick: number; walk: number; openHat: GainNode | null; voices: [TrackName, Voice, number, number][]; dips: Channel['dip'][] }[];
}
interface Mix { start: number; steps: number; x0: number; x1: number; t0: number; t1: number }
/** something a wobble moves: its value when closed and when fully open */
interface Mover { p: AudioParam; lo: number; hi: number }
/** the rolling low end after a kick: a tuned rumble that runs all the time behind a gate */
interface Rumble { gate: GainNode; freq: (f0: number, t: number) => void }

class Deck {
  bus: GainNode;
  dry: GainNode;
  eqs: Eq[] = [];
  faders: GainNode[] = [];
  cueTap!: GainNode;
  echoSend!: GainNode;
  washSend!: GainNode;
  revBus: GainNode;
  dlyBus: GainNode;
  ch = {} as Record<TrackName, Channel>;
  prog: Program | null = null;
  pending: Program | null = null;
  walk = 4;
  voices: Partial<Record<TrackName, Voice>> = {};
  rumble: Rumble | null = null;
  /** 16th steps since the last kick */
  sinceKick = 99;
  openHat: GainNode | null = null;
  openHatAt = 0;
  /** the step the program was last swapped at without waiting for a bar line */
  swapStep = 0;
  wind: GainNode;
  vinyl: GainNode;

  constructor(e: Engine, public idx: number) {
    const c = e.ctx;
    // channel strip like a DJ mixer: tracks → 3-band EQ → channel fader → crossfader gain (bus) → master.
    // The reverb and echo sends of this deck pass through their own copy of the EQ and fader,
    // so turning the deck down or killing a band also takes its reverb and echo with it.
    this.bus = gain(c, 0); this.bus.connect(e.mixIn);
    this.revBus = gain(c, 0); this.revBus.connect(e.revIn);
    this.dlyBus = gain(c, 0); this.dlyBus.connect(e.dlyIn);
    this.dry = gain(c, 1);
    const revPre = gain(c, 1), dlyPre = gain(c, 1);
    for (const [input, out] of [[this.dry, this.bus], [revPre, this.revBus], [dlyPre, this.dlyBus]] as const) {
      const eq = makeEq(c);
      const fader = gain(c, 1);
      input.connect(eq.input); eq.output.connect(fader).connect(out);
      this.eqs.push(eq); this.faders.push(fader);
      if (input === this.dry) { this.cueTap = gain(c, 0); eq.output.connect(this.cueTap).connect(e.cueSum); }
    }
    // effect sends taken after the crossfader, so an effect only grabs what you can hear
    this.bus.connect(this.echoSend = gain(c, 0)).connect(e.dlyIn);
    this.bus.connect(this.washSend = gain(c, 0)).connect(e.revIn);
    for (const t of TRACKS) {
      const entry = gain(c, 1), thru = gain(c, 1);
      const input = gain(c, 0.5);
      const duck = gain(c, 1);
      const pan = c.createStereoPanner();
      const mute = gain(c, 1);
      const rev = gain(c, 0);
      const dly = gain(c, 0);
      entry.connect(thru).connect(input).connect(duck).connect(pan).connect(mute).connect(this.dry);
      mute.connect(rev).connect(revPre);
      mute.connect(dly).connect(dlyPre);
      this.ch[t] = { entry, thru, drive: null, input, duck, pan, mute, rev, dly, dip: { t: 0, d: 0, tau: 1 } };
    }
    // wind bed for the air layer: looping noise through a slowly wandering band-pass
    const src = c.createBufferSource();
    src.buffer = e.noise; src.loop = true; src.playbackRate.value = 0.7 + idx * 0.13;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 1.6;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.043 + idx * 0.017;
    const lfoAmt = gain(c, 380);
    lfo.connect(lfoAmt).connect(bp.frequency);
    this.wind = gain(c, 0);
    src.connect(bp).connect(this.wind).connect(this.ch.air.entry);
    src.start(0); lfo.start(0);
    // vinyl crackle + hiss
    const vs = c.createBufferSource();
    vs.buffer = e.crackle; vs.loop = true;
    const vlp = c.createBiquadFilter(); vlp.type = 'lowpass'; vlp.frequency.value = 5200;
    this.vinyl = gain(c, 0);
    vs.connect(vlp).connect(this.vinyl).connect(this.dry);
    vs.start(0, idx * 1.3);
  }
}

interface Eq { input: BiquadFilterNode; output: BiquadFilterNode; bands: BiquadFilterNode[] }
/** DJ-style 3-band EQ: low shelf, mid bell, high shelf */
function makeEq(c: BaseAudioContext): Eq {
  const lo = biquad(c, 'lowshelf', 220), mid = biquad(c, 'peaking', 1000, 0.7), hi = biquad(c, 'highshelf', 3200);
  lo.connect(mid).connect(hi);
  return { input: lo, output: hi, bands: [lo, mid, hi] };
}

function gain(c: BaseAudioContext, v: number): GainNode { const g = c.createGain(); g.gain.value = v; return g; }
function biquad(c: BaseAudioContext, type: BiquadFilterType, f: number, q = 0.7): BiquadFilterNode {
  const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b;
}

// shared curves: a wave shaper per note would otherwise build its own
const curves = new Map<number, Float32Array<ArrayBuffer>>();
/** soft clipping that accepts input up to ±k before it runs out of curve */
function tanhCurve(k: number): Float32Array<ArrayBuffer> {
  let c = curves.get(k);
  if (!c) {
    c = new Float32Array(4097);
    for (let i = 0; i < 4097; i++) c[i] = Math.tanh(((i / 2048) - 1) * k);
    curves.set(k, c);
  }
  return c;
}
/** a little lopsided, so the distortion also makes even harmonics and sounds warm before it sounds harsh */
const DRIVE_K = 12;
let dirty: Float32Array<ArrayBuffer> | null = null;
function dirtCurve() {
  if (!dirty) {
    dirty = new Float32Array(8193);
    for (let i = 0; i < 8193; i++) dirty[i] = Math.tanh(((i / 4096) - 1) * DRIVE_K + 0.12) - Math.tanh(0.12);
  }
  return dirty;
}
/** filter offset in cents for a slow opening and closing over n bars, closed at bar 0 */
const sweepCents = (step: number, n: number) => -1500 + 3900 * (0.5 - 0.5 * Math.cos((2 * Math.PI * step) / (16 * n)));

export class Engine {
  readonly ctx: BaseAudioContext;
  readonly analyser: AnalyserNode;
  readonly recDest: MediaStreamAudioDestinationNode | null = null;
  readonly mixIn: GainNode;
  readonly revIn: GainNode;
  readonly dlyIn: GainNode;
  readonly noise: AudioBuffer;
  readonly crackle: AudioBuffer;
  readonly decks: Deck[];
  readonly cueSum: GainNode;
  /** called for every scheduled 16th step with its audio time and length (used for MIDI clock) */
  onStep: ((step: number, time: number, stepDur: number) => void) | null = null;
  /** like onStep, but also for steps that were reached too late to be played, so a clock can count them */
  onClock: ((step: number, time: number, stepDur: number) => void) | null = null;
  samples: (AudioBuffer | null)[] = [null, null];
  /** EQ values per deck and band (-1 … 1) and kills, kept so they can be re-applied */
  eqVal = [[0, 0, 0], [0, 0, 0]];
  kills = [[false, false, false], [false, false, false]];
  /** live-looper bus: recorded audio loops play into the master mix through this node */
  readonly loopIn: GainNode;
  /** the master signal after the limiter, for resampling the whole mix into a loop */
  readonly masterTap: AudioNode;
  /** the two compressors of the master look 6 ms ahead each, so everything is heard this much later than planned (seconds) */
  readonly masterDelay = 0.012;
  /** metronome / count-in clicks go straight to the speakers, never into recordings or loops */
  readonly clickOut: GainNode;
  /** a new program waits for a bar whose number is a multiple of this (1, 2, 4 or 8 bars) */
  launchBars = 1;
  private metro = false;
  get metronome() { return this.metro; }
  set metronome(on: boolean) { this.revise(() => { this.metro = on; }); }
  private atBar: ((t: number) => void)[] = [];
  private outNormal!: GainNode;
  private outSplit!: GainNode;
  private fbs: GainNode[] = [];
  tempo = 120;
  step = 0;
  nextTime = 0;
  running = false;
  lookahead = 0.12;
  xf = 0;
  events: VisEvent[] = [];
  dropBar = -1;
  private dL: DelayNode;
  private dR: DelayNode;
  private lp: BiquadFilterNode;
  private hp: BiquadFilterNode;
  private dropHp: BiquadFilterNode;
  private mutes = new Set<TrackName>();
  private solos = new Set<TrackName>();
  private mix: Mix | null = null;
  /** the tempo is multiplied by this while a nudge button is held */
  private bend = 1;
  private marks: Mark[] = [];
  private snaps: Snap[] = [];
  private taps: { step: number; t: number; node: GainNode }[] = [];
  /** the step being planned right now, -1 outside the planner */
  private planStep = -1;
  private revisedAt = -9;
  private busyHands = false;
  private ks = new Map<string, { buf: AudioBuffer; rate: number }>();
  private driveCurve: Float32Array<ArrayBuffer>;
  private ring: AudioBuffer | null = null;

  /** every chance decision and every noise comes from here. Live it is Math.random; a render with a seed starts
   *  each bar from that seed, so the full mix, every stem and the MIDI file make the same choices. */
  private rnd: () => number;
  /** called for every note the sequencer plays */
  onNote: ((n: NoteEvent) => void) | null = null;
  /** exports only: the bar the piece ends at (0 = never). Held notes stop there. */
  endBar = 0;
  /** exports only: seconds by which the distortion makes a track late (it works at twice the sample rate). Its notes start that much earlier. */
  driveLag = 0;
  /** the sum of everything before the master compressor and limiter */
  readonly preMaster: AudioNode;

  constructor(ctx: BaseAudioContext, readonly seed: number | null = null) {
    this.ctx = ctx;
    this.rnd = seed === null ? Math.random : seeded(seed);
    const c = ctx, sr = c.sampleRate;

    this.noise = c.createBuffer(1, sr * 2, sr);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = this.rnd() * 2 - 1;
    this.crackle = makeCrackle(c, this.rnd);

    this.driveCurve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; this.driveCurve[i] = Math.tanh(x * 1.6) / Math.tanh(1.6); }

    // ---- master chain ----
    this.mixIn = gain(c, 0.8);
    this.hp = biquad(c, 'highpass', 20);
    this.lp = biquad(c, 'lowpass', 20000);
    this.dropHp = biquad(c, 'highpass', 20, 0.9);
    this.preMaster = this.dropHp;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.22;
    const makeup = gain(c, 0.75); // the browser compressors add their own automatic makeup gain
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
    // transparent below 0.7, soft knee above: output can never exceed ~0.93 (never clips)
    const clip = c.createWaveShaper();
    const cc = new Float32Array(2049);
    for (let i = 0; i < cc.length; i++) {
      const x = (i / 2048) * 2 - 1, a = Math.abs(x);
      cc[i] = a < 0.7 ? x : Math.sign(x) * (0.7 + 0.3 * Math.tanh((a - 0.7) / 0.3));
    }
    clip.curve = cc; clip.oversample = '2x';
    this.analyser = c.createAnalyser();
    this.analyser.fftSize = 4096; this.analyser.smoothingTimeConstant = 0.78;
    this.mixIn.connect(this.hp).connect(this.lp).connect(this.dropHp).connect(comp).connect(makeup).connect(lim).connect(clip).connect(this.analyser);
    this.masterTap = clip;
    this.loopIn = gain(c, 1);
    this.loopIn.connect(this.mixIn);
    this.clickOut = gain(c, 0.5);
    this.clickOut.connect(c.destination);
    this.outNormal = gain(c, 1);
    this.analyser.connect(this.outNormal).connect(c.destination);
    // split cue: master in the left ear, the cued deck in the right ear (for one pair of headphones)
    this.cueSum = gain(c, 1);
    const mono = (n: AudioNode) => { const g = gain(c, 1); g.channelCount = 1; g.channelCountMode = 'explicit'; g.channelInterpretation = 'speakers'; n.connect(g); return g; };
    const split = c.createChannelMerger(2);
    mono(this.analyser).connect(split, 0, 0);
    mono(this.cueSum).connect(split, 0, 1);
    this.outSplit = gain(c, 0);
    split.connect(this.outSplit).connect(c.destination);
    if ('createMediaStreamDestination' in c) {
      this.recDest = (c as AudioContext).createMediaStreamDestination();
      clip.connect(this.recDest);
    }

    // ---- reverb: convolution with a generated, darkening stereo impulse response ----
    this.revIn = gain(c, 1);
    const conv = c.createConvolver();
    conv.buffer = makeIR(c, 3.6, this.rnd);
    const revOut = gain(c, 0.5);
    this.revIn.connect(biquad(c, 'highpass', 220)).connect(conv).connect(revOut).connect(this.mixIn);

    // ---- ping-pong delay with filtered feedback ----
    this.dlyIn = gain(c, 1);
    this.dL = c.createDelay(4); this.dR = c.createDelay(4);
    const fbA = gain(c, 0.52), fbB = gain(c, 0.52);
    this.fbs = [fbA, fbB];
    const fbLp = biquad(c, 'lowpass', 2600);
    this.dlyIn.connect(biquad(c, 'highpass', 260)).connect(this.dL);
    this.dL.connect(fbLp).connect(fbA).connect(this.dR);
    this.dR.connect(fbB).connect(this.dL);
    const merger = c.createChannelMerger(2);
    this.dL.connect(merger, 0, 0); this.dR.connect(merger, 0, 1);
    const dOut = gain(c, 0.55);
    merger.connect(dOut).connect(this.mixIn);
    dOut.connect(gain(c, 0.25)).connect(this.revIn);
    this.setDelayTimes(0);

    this.decks = [new Deck(this, 0), new Deck(this, 1)];
    this.setXf(0);
  }

  // ---------------- public controls ----------------
  setProgram(d: number, p: Program) {
    const deck = this.decks[d];
    if (this.running) this.revise(() => { deck.pending = p; });
    else { deck.prog = p; deck.pending = null; this.applyParams(deck, this.ctx.currentTime); }
  }
  /** EQ knob: -1 (cut about 26 dB) … 0 (flat) … 1 (boost 6 dB) */
  setEq(deck: number, band: number, v: number) {
    this.eqVal[deck][band] = Math.max(-1, Math.min(1, v));
    this.updateEq(deck, band);
  }
  /** kill switch: removes one band of a deck almost completely while held / switched on */
  setKill(deck: number, band: number, on: boolean) {
    this.kills[deck][band] = on;
    this.updateEq(deck, band);
  }
  private updateEq(deck: number, band: number) {
    const v = this.eqVal[deck][band];
    const db = this.kills[deck][band] ? -48 : v < 0 ? v * 26 : v * 6;
    const now = this.ctx.currentTime;
    for (const eq of this.decks[deck].eqs) eq.bands[band].gain.setTargetAtTime(db, now, 0.008);
  }
  /** channel fader 0 … 1 */
  setFader(deck: number, v: number) {
    const g = Math.max(0, Math.min(1, v));
    const now = this.ctx.currentTime;
    for (const f of this.decks[deck].faders) f.gain.setTargetAtTime(g * g * 1.0, now, 0.01);
  }
  setCue(deck: number, on: boolean) { this.decks[deck].cueTap.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.01); }
  setSplitCue(on: boolean) {
    const now = this.ctx.currentTime;
    this.outNormal.gain.setTargetAtTime(on ? 0 : 1, now, 0.02);
    this.outSplit.gain.setTargetAtTime(on ? 1 : 0, now, 0.02);
  }
  /** hold effect: throw what you hear into a long echo that keeps repeating */
  setEcho(on: boolean) {
    const now = this.ctx.currentTime;
    for (const d of this.decks) d.echoSend.gain.setTargetAtTime(on ? 0.9 : 0, now, on ? 0.01 : 0.03);
    for (const f of this.fbs) f.gain.setTargetAtTime(on ? 0.78 : 0.52, now, on ? 0.05 : 1.2);
  }
  /** hold effect: wash what you hear in a big reverb */
  setWash(on: boolean) {
    const now = this.ctx.currentTime;
    for (const d of this.decks) d.washSend.gain.setTargetAtTime(on ? 1.4 : 0, now, on ? 0.05 : 0.2);
  }
  /** swap in a program whose notes are unchanged and only its sound settings differ: like turning a knob on a
   *  mixer, volume, pan, reverb and echo move right away and brightness, ring length and waveform apply from the next note */
  replaceNow(d: number, p: Program) {
    const deck = this.decks[d];
    this.revise(() => {
      deck.prog = p;
      deck.pending = null;
      deck.swapStep = this.step;
      this.applyParams(deck, this.ctx.currentTime);
    });
  }
  setTempo(bpm: number) {
    const v = Math.max(TEMPO_MIN, Math.min(TEMPO_MAX, bpm));
    if (v !== this.tempo) this.revise(() => { this.tempo = v; });
    this.setDelayTimes(this.ctx.currentTime);
  }
  /** play a little faster or slower for a moment (1 = the normal tempo). Echo times stay as they are, so nothing warbles. */
  setBend(k: number) { if (k !== this.bend) this.revise(() => { this.bend = k; }); }
  /** the tempo that is really running, nudge included */
  get bpm() { return this.tempo * this.bend; }
  /** length of a 16th in seconds */
  private get sd() { return 15 / (this.tempo * this.bend); }
  /** equal-power crossfade, 0 = deck A, 1 = deck B. A manual move cancels a running auto-mix. */
  setXf(x: number) {
    const set = () => {
      this.mix = null;
      this.xf = Math.max(0, Math.min(1, x));
      const now = this.ctx.currentTime;
      this.decks.forEach((d, i) => {
        const g = xfGain(this.xf, i);
        for (const n of [d.bus, d.revBus, d.dlyBus]) { holdParam(n.gain, now); n.gain.setTargetAtTime(g, now, 0.015); }
      });
    };
    if (this.snaps.some((s) => s.mix)) this.revise(set); else set();
    // moves of the auto-mix that are not shown yet would pull the slider back
    this.events = this.events.filter((e) => e.kind !== 'mix');
  }
  /** crossfade to `to` over `bars` bars starting at the next bar line; tempo glides to the target deck's tempo */
  autoMix(to: number, bars = 8) {
    const target = this.decks[to].pending ?? this.decks[to].prog;
    this.revise(() => {
      const startStep = this.running ? (Math.floor(this.step / 16) + 1) * 16 : 0;
      this.mix = { start: startStep, steps: bars * 16, x0: this.xf, x1: to, t0: this.tempo, t1: target?.tempo ?? this.tempo };
    });
  }
  get mixing() { return this.mix !== null; }
  /** DJ filter: -1 … 0 … 1 = low-pass closed … open … high-pass closed */
  setFilter(v: number) {
    const now = this.ctx.currentTime;
    const lpF = v < 0 ? 20000 * Math.pow(160 / 20000, -v) : 20000;
    const hpF = v > 0 ? 20 * Math.pow(5000 / 20, v) : 20;
    const q = 0.7 + Math.abs(v) * 2.6;
    this.lp.frequency.setTargetAtTime(lpF, now, 0.03);
    this.hp.frequency.setTargetAtTime(hpF, now, 0.03);
    this.lp.Q.setTargetAtTime(v < 0 ? q : 0.7, now, 0.03);
    this.hp.Q.setTargetAtTime(v > 0 ? q : 0.7, now, 0.03);
  }
  /** cut the low end for one bar (with a noise riser), then slam it back on the following downbeat */
  drop() {
    if (!this.running) return false;
    return this.revise(() => {
      if (this.dropBar >= 0) return false;
      this.dropBar = Math.floor(this.step / 16) + 1;
      return true;
    });
  }
  setMute(t: TrackName, on: boolean, at?: number) { this.revise(() => { if (on) this.mutes.add(t); else this.mutes.delete(t); this.updateMutes(at); }); }
  setSolo(t: TrackName, on: boolean, at?: number) { this.revise(() => { if (on) this.solos.add(t); else this.solos.delete(t); this.updateMutes(at); }); }
  /** run `fn(time)` on the next bar line (immediately when stopped) */
  onNextBar(fn: (t: number) => void) {
    if (this.running) this.revise(() => this.atBar.push(fn)); else fn(this.ctx.currentTime);
  }
  /** the planned 16th that is playing at an audio time (the oldest one known for times before it) */
  private markAt(time: number): Mark | null {
    const m = this.marks;
    if (!m.length || time >= this.nextTime) return null;
    let i = m.length - 1;
    while (i > 0 && m[i].time > time) i--;
    return m[i];
  }
  /** audio time of the start of a 16th step: known for planned steps, otherwise assuming the tempo stays where it is */
  stepTime(step: number) {
    const k = Math.floor(step), m = k < this.step ? this.marks.find((x) => x.step === k) : undefined;
    return m ? m.time + (step - k) * m.sd : this.nextTime + (step - this.step) * this.sd;
  }
  /** fractional step position at an audio time */
  stepAt(time: number) {
    const m = this.markAt(time);
    return m ? m.step + (time - m.time) / m.sd : this.step + (time - this.nextTime) / this.sd;
  }
  /** the program a deck is heard playing at an audio time; the planner may already be further on */
  heard(d: number, time: number) { return this.markAt(time)?.progs[d] ?? this.decks[d].prog; }
  /** a new program is waiting for its bar line, which has not been heard yet */
  switching(d: number) { return !!this.decks[d].pending || this.events.some((e) => e.kind === 'applied' && e.deck === d); }
  /** a metronome click: accented on the downbeat */
  click(t: number, accent: boolean) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.value = accent ? 1760 : 1175;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(accent ? 0.9 : 0.5, t + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.05);
    o.connect(g).connect(this.tap(this.clickOut, t));
    o.start(t); o.stop(t + 0.06);
  }
  /** play one sound right now, as if a pad was hit (finger drumming / recording) */
  playLive(deck: number, tr: TrackName, vel: number, midi: number, dur = 0.25, open = false) {
    const d = this.decks[deck];
    if (!d.prog) return;
    this.trigger(d, tr, this.ctx.currentTime + 0.005, vel, dur, midi, open);
  }
  private updateMutes(at?: number) {
    const now = at ?? this.ctx.currentTime;
    for (const d of this.decks) for (const t of TRACKS) {
      const on = !this.mutes.has(t) && (this.solos.size === 0 || this.solos.has(t));
      d.ch[t].mute.gain.setTargetAtTime(on ? 1 : 0, now, 0.012);
    }
  }
  start(at?: number) {
    for (const d of this.decks) if (d.pending) { d.prog = d.pending; d.pending = null; }
    for (const d of this.decks) { d.voices = {}; d.sinceKick = 99; this.applyParams(d, this.ctx.currentTime); }
    this.marks = []; this.snaps = []; this.planStep = -1;
    this.step = 0;
    this.nextTime = at ?? this.ctx.currentTime + 0.08;
    this.dropBar = -1;
    this.atBar = [];
    this.running = true;
  }
  stop() {
    this.recall();
    this.running = false;
    this.snaps = [];
    for (const x of this.taps) if (x.t > this.ctx.currentTime) x.node.disconnect();
    this.taps = [];
    this.mix = null;
    this.dropBar = -1;
    const now = this.ctx.currentTime;
    this.dropHp.frequency.cancelScheduledValues(now);
    this.dropHp.frequency.setTargetAtTime(20, now, 0.02);
    for (const d of this.decks) {
      d.openHat = null; d.voices = {}; d.sinceKick = 99;
      if (this.deep) for (const t of TRACKS) { const g = d.ch[t].duck.gain; holdParam(g, now); g.setTargetAtTime(1, now, 0.05); d.ch[t].dip = { t: 0, d: 0, tau: 1 }; }
      if (d.rumble) { holdParam(d.rumble.gate.gain, now); d.rumble.gate.gain.setTargetAtTime(0, now, 0.03); }
    }
    this.events = [];
  }

  // ---------------- planning far ahead, and taking it back ----------------
  // With a long look-ahead (stage mode, or a tab in the background) almost a second of music is already planned.
  // A frozen page then goes unheard, but a change would come just as late. So before every change the plan is
  // taken back to a moment from now, and after it the music is planned again: changes land as soon as ever.
  private get deep() { return this.lookahead > 0.3; }
  /** a planned sound goes through its own gain node, so it can be unplugged before it starts */
  private tap(out: AudioNode, t: number): AudioNode {
    if (!this.deep) return out;
    const node = gain(this.ctx, 1);
    node.connect(out);
    this.taps.push({ step: this.planStep, t, node });
    return node;
  }
  private snap(): Snap {
    return {
      step: this.step, time: this.nextTime, tempo: this.tempo, xf: this.xf, mix: this.mix, dropBar: this.dropBar, atBar: [...this.atBar], mutes: new Set(this.mutes), solos: new Set(this.solos),
      decks: this.decks.map((d) => ({
        prog: d.prog, pending: d.pending, sinceKick: d.sinceKick, walk: d.walk, openHat: d.openHat,
        voices: (Object.entries(d.voices) as [TrackName, Voice][]).filter(([, v]) => v).map(([k, v]) => [k, v, v.t0, v.until]), dips: TRACKS.map((t) => d.ch[t].dip),
      })),
    };
  }
  /** make a change as if only the next moment had been planned */
  revise<T>(fn: () => T): T {
    const back = this.recall(), r = fn();
    if (back) {
      // while a slider is being dragged there is no point in planning a whole second again for every pixel
      const now = this.ctx.currentTime;
      this.busyHands = now - this.revisedAt < 0.2;
      this.revisedAt = now;
      this.schedule(now + this.lookahead);
    }
    return r;
  }
  /** forget everything planned from the first 16th that is far enough away: the sound system computes a block or two
   *  before they are due, and notes in those can no longer be changed cleanly */
  private recall(): boolean {
    if (!this.running || this.planStep >= 0) return false;
    const from = this.ctx.currentTime + Math.min(0.12, 0.05 + ((this.ctx as AudioContext).outputLatency || 0)), i = this.snaps.findIndex((s) => s.time >= from);
    if (i < 0) return false;
    const s = this.snaps[i], t = s.time - 1e-4, now = this.ctx.currentTime;
    const cancel = (...ps: AudioParam[]) => { for (const p of ps) p.cancelScheduledValues(t); };
    for (const x of this.taps) if (x.step >= s.step) x.node.disconnect();
    this.taps = this.taps.filter((x) => x.step < s.step && x.t > now - 1);
    if (this.events.some((e) => e.kind === 'drop' && e.time >= t)) cancel(this.dropHp.frequency);
    cancel(this.dL.delayTime, this.dR.delayTime);
    this.decks.forEach((d, k) => {
      const o = s.decks[k];
      if (s.mix) cancel(d.bus.gain, d.revBus.gain, d.dlyBus.gain);
      if (d.rumble) cancel(d.rumble.gate.gain);
      TRACKS.forEach((tr, j) => {
        const c = d.ch[tr];
        cancel(c.duck.gain);
        c.dip = o.dips[j];
        // the way back up from a dip that began just before
        if (c.dip.d && c.dip.t >= t) { c.duck.gain.setValueAtTime(1 - c.dip.d, c.dip.t); c.duck.gain.setTargetAtTime(1, c.dip.t, c.dip.tau); }
        if (s.atBar.length) cancel(c.mute.gain);
        if (o.prog !== d.prog) { cancel(c.input.gain, c.pan.pan, c.rev.gain, c.dly.gain, c.thru.gain); if (c.drive) cancel(c.drive.pre.gain, c.drive.bite.gain, c.drive.post.gain); }
      });
      if (o.prog !== d.prog) cancel(d.wind.gain, d.vinyl.gain);
      d.prog = o.prog; d.pending = o.pending; d.sinceKick = o.sinceKick; d.walk = o.walk; d.openHat = o.openHat;
      d.voices = {};
      for (const [tr, v, t0, until] of o.voices) {
        // a note that has already been told to slide on cannot be untold: it ends here and the next one is struck again
        if (v.t0 !== t0) v.tap?.gain.setTargetAtTime(0, s.time, 0.004);
        else { v.until = until; d.voices[tr] = v; }
      }
    });
    this.step = s.step; this.nextTime = s.time; this.tempo = s.tempo; this.dropBar = s.dropBar;
    if (s.mix) { this.mix = s.mix; this.xf = s.xf; }
    this.atBar = s.atBar; this.mutes = s.mutes; this.solos = s.solos;
    this.events = this.events.filter((e) => e.time < t);
    this.marks = this.marks.filter((m) => m.step < s.step);
    this.snaps.length = i;
    return true;
  }

  // ---------------- scheduler ----------------
  /** schedule every 16th step that starts before `horizon` (AudioContext seconds) */
  schedule(horizon: number) {
    const now = this.ctx.currentTime;
    if (this.snaps.length) this.snaps = this.snaps.filter((s) => s.time >= now);
    if (this.taps.length > 200) this.taps = this.taps.filter((x) => x.t > now - 1);
    if (this.marks.length > 200) this.marks = this.marks.filter((m) => m.time > now - 4);
    if (this.deep && this.busyHands) { if (now - this.revisedAt < 0.2) horizon = Math.min(horizon, now + 0.2); else this.busyHands = false; }
    // came back from a long stall (sleep, suspended tab): jump forward by whole bars instead of firing a burst
    if (this.running && now - this.nextTime > 1) {
      const sd = this.sd;
      const skip = Math.ceil((now - this.nextTime) / sd / 16) * 16;
      this.step += skip;
      this.nextTime += skip * sd;
    }
    while (this.running && this.nextTime < horizon) {
      const t = this.nextTime;
      const s = this.step % 16, bar = Math.floor(this.step / 16);
      if (this.deep) this.snaps.push(this.snap());
      this.planStep = this.step;
      if (this.mix) this.mixStep(t);
      const sd = this.sd;
      if (s === 0) this.barStart(bar, t, sd);
      this.marks.push({ step: this.step, time: t, sd, progs: this.decks.map((d) => d.prog) });
      this.onClock?.(this.step, t, sd);
      if (t >= now - 0.02) {
        for (const d of this.decks) this.playDeck(d, bar, s, t, sd);
        if (this.metronome && s % 4 === 0) this.click(t, s === 0);
        this.events.push({ time: t, kind: 'step', step: this.step });
        this.onStep?.(this.step, t, sd);
      }
      this.nextTime += sd;
      this.step++;
      this.planStep = -1;
    }
  }

  private barStart(bar: number, t: number, sd: number) {
    if (this.seed !== null) this.rnd = seeded(mixSeed(this.seed, bar));
    const fns = this.atBar; this.atBar = [];
    for (const fn of fns) fn(t);
    for (const d of this.decks) {
      if (d.pending && bar % this.launchBars === 0) {
        d.prog = d.pending; d.pending = null;
        this.applyParams(d, t);
        this.events.push({ time: t, kind: 'applied', deck: d.idx });
      }
    }
    this.setDelayTimes(t);
    const barDur = sd * 16;
    if (bar === this.dropBar) { this.dropCut(t, barDur); this.events.push({ time: t, kind: 'drop', phase: 'cut' }); }
    else if (this.dropBar >= 0 && bar === this.dropBar + 1) {
      this.dropSlam(t);
      this.dropBar = -1;
      this.events.push({ time: t, kind: 'drop', phase: 'slam' });
    }
  }

  private mixStep(t: number) {
    const m = this.mix!;
    if (this.step < m.start) return;
    const p = Math.min(1, (this.step - m.start) / m.steps);
    const e = p * p * (3 - 2 * p);
    const x = m.x0 + (m.x1 - m.x0) * e;
    this.xf = x;
    this.decks.forEach((d, i) => {
      for (const n of [d.bus, d.revBus, d.dlyBus]) {
        if (this.step === m.start) { holdParam(n.gain, t); n.gain.setValueAtTime(xfGain(m.x0, i), t); }
        else n.gain.linearRampToValueAtTime(xfGain(x, i), t);
      }
    });
    if (m.t1 !== m.t0) this.tempo = m.t0 + (m.t1 - m.t0) * e;
    this.events.push({ time: t, kind: 'mix', xf: x, tempo: this.tempo, done: p >= 1 });
    if (p >= 1) this.mix = null;
  }

  private setDelayTimes(t: number) {
    const beat = 60 / this.tempo;
    this.dL.delayTime.setTargetAtTime(beat * 0.75, t, 0.05);
    this.dR.delayTime.setTargetAtTime(beat * 0.75, t, 0.05);
  }

  private applyParams(d: Deck, t: number) {
    const p = d.prog;
    if (!p) return;
    for (const tr of TRACKS) {
      const pr = p.params[tr], ch = d.ch[tr];
      ch.input.gain.setTargetAtTime(pr.gain, t, 0.04);
      ch.pan.pan.setTargetAtTime(pr.pan, t, 0.04);
      ch.rev.gain.setTargetAtTime(pr.reverb, t, 0.04);
      ch.dly.gain.setTargetAtTime(pr.delay, t, 0.04);
      this.setDrive(ch, pr.drive, t);
    }
    const rum = p.params.kick.rumble;
    if (rum > 0) (d.rumble ??= this.makeRumble(d)).freq(kickTone(p.params.kick), t);
    else if (d.rumble) d.rumble.gate.gain.setTargetAtTime(0, t, 0.02);
    if (p.tracks.ride || (p.tracks.perc && p.params.perc.wave === 'metal')) this.ringBuffer();
    const air = p.tracks.air;
    d.wind.gain.setTargetAtTime(air && air.type === 'air' ? air.density * 0.05 : 0, t, 0.8);
    d.vinyl.gain.setTargetAtTime(p.vinyl * 0.5, t, 0.2);
  }

  /** distortion on a whole track. The wet chain is built the first time it is needed and crossfaded in. */
  private setDrive(ch: Channel, v: number, t: number) {
    if (v <= 0) {
      if (ch.drive) { ch.thru.gain.setTargetAtTime(1, t, 0.01); ch.drive.post.gain.setTargetAtTime(0, t, 0.01); }
      return;
    }
    if (!ch.drive) {
      const c = this.ctx, pre = gain(c, 1 / DRIVE_K), post = gain(c, 0), bite = biquad(c, 'peaking', 1700, 0.5);
      const sh = c.createWaveShaper(); sh.curve = dirtCurve(); sh.oversample = '2x';
      // the offset in the curve leaves a constant voltage, and the top of hard clipping is only fizz
      ch.entry.connect(pre).connect(sh).connect(biquad(c, 'highpass', 24)).connect(bite).connect(biquad(c, 'lowpass', 11000, 0)).connect(post).connect(ch.input);
      ch.drive = { pre, bite, post };
    }
    const push = 1 + 27 * v * v;
    ch.thru.gain.setTargetAtTime(0, t, 0.01);
    ch.drive.pre.gain.setTargetAtTime(push / DRIVE_K, t, 0.01);
    ch.drive.bite.gain.setTargetAtTime(9 * v, t, 0.01);
    // keep the loudness about level: harder clipping is denser, so it is turned down further
    ch.drive.post.gain.setTargetAtTime((0.7 / Math.tanh(0.7 * push)) * (1 - 0.35 * v), t, 0.01);
  }

  /** the kick pushes the other tracks down and lets them come back before the next beat (side-chain) */
  private pump(d: Deck, t: number, vel: number) {
    const beat = 60 / this.tempo;
    for (const tr of TRACKS) {
      const a = tr === 'kick' ? 0 : d.prog!.params[tr].pump;
      if (a <= 0) continue;
      const ch = d.ch[tr], g = ch.duck.gain, dip = ch.dip;
      if (t <= dip.t + 0.006) continue;
      // where the last dip has come back to by now, worked out here because not every browser can hold a param
      g.setValueAtTime(1 - dip.d * Math.exp(-Math.max(0, t - dip.t) / dip.tau), t);
      const depth = a * 0.94 * Math.min(1, vel / 0.7);
      g.linearRampToValueAtTime(1 - depth, t + 0.005);
      const back = t + 0.005 + beat * 0.12;
      g.setValueAtTime(1 - depth, back);
      ch.dip = { t: back, d: depth, tau: beat * 0.22 };
      g.setTargetAtTime(1, back, ch.dip.tau);
    }
  }

  private makeRumble(d: Deck): Rumble {
    const c = this.ctx;
    const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true; n.playbackRate.value = 0.5;
    const o = c.createOscillator();
    const lp = biquad(c, 'lowpass', 80, 7), lp2 = biquad(c, 'lowpass', 160, 0);
    const sh = c.createWaveShaper(); sh.curve = tanhCurve(4);
    const gate = gain(c, 0);
    n.connect(lp).connect(gain(c, 1.1)).connect(sh);
    o.connect(gain(c, 0.14)).connect(sh);
    sh.connect(lp2).connect(biquad(c, 'highpass', 30)).connect(gate).connect(d.ch.kick.entry);
    n.start(0, d.idx * 0.7); o.start(0);
    return { gate, freq: (f0, t) => { lp.frequency.setTargetAtTime(f0 * 1.5, t, 0.02); o.frequency.setTargetAtTime(f0, t, 0.02); lp2.frequency.setTargetAtTime(f0 * 3, t, 0.02); } };
  }
  /** one 16th of rumble: silent under the kick itself, then a swell on each step until the next kick */
  private rollRumble(d: Deck, t: number, sd: number, amount: number) {
    const g = d.rumble!.gate.gain, k = d.sinceKick;
    if (k === 0) { g.setTargetAtTime(0, t, 0.006); return; }
    if (k > 8) return;
    const level = amount * 0.55 * ([0, 0.8, 0.72, 1, 0.6, 0.45, 0.32, 0.2, 0][k]);
    g.setTargetAtTime(level, t, sd * 0.16);
    g.setTargetAtTime(level * 0.3, t + sd * 0.55, sd * 0.2);
  }

  /** play one track's notes for the steps the scheduler has already passed since `from`, using program `p`.
   *  Used when a recorded loop is written just after its first repeat has started: without this the
   *  first downbeat of the new loop would be missing. */
  fillGap(deck: number, tr: TrackName, p: Program, from: number) {
    if (!this.running) return;
    const d = this.decks[deck], sd = this.sd;
    for (let k = Math.max(0, Math.ceil(this.stepAt(from) - 1e-6)); k < Math.min(this.step, d.swapStep); k++) {
      this.playDeck(d, Math.floor(k / 16), k % 16, this.stepTime(k), sd, tr, p);
    }
  }

  private playDeck(d: Deck, bar: number, s: number, t: number, sd: number, only?: TrackName, prog?: Program) {
    const p = prog ?? d.prog;
    if (!p) return;
    const sw = p.swing * sd;
    const at = (pos16: number, n = 16) => {
      const st = Math.floor(pos16 + 1e-6);
      const frac = pos16 - st;
      // triplet rolls written next to swung 16ths: squeeze them into the swung step, so that no hit overtakes the next one
      if (n === 48 && sw > 0) return t + (st % 2 ? sw + frac * (sd - sw) : frac * (sd + sw));
      return t + frac * sd + (frac < 1e-6 && st % 2 === 1 ? sw : 0);
    };
    const each = (b: Bar, fn: (time: number, ev: Ev, dur: number) => void) => {
      for (const ev of b.events) {
        const pos = (ev.i * 16) / b.n;
        if (Math.floor(pos + 1e-6) !== s) continue;
        if (ev.prob < 1 && this.rnd() > ev.prob) continue;
        fn(at(pos, b.n), ev, ((ev.len * 16) / b.n) * sd);
      }
    };
    const chordAt = () => {
      const pad = p.tracks.pad;
      if (pad && pad.type === 'chords') {
        const ch = pad.chords[Math.floor(bar / pad.every) % pad.chords.length];
        if (!ch.rest) return ch;
      }
      return { deg: 0, seventh: false };
    };

    // how long a gliding note waits for the next one, which swing may push back
    const hold = sw + sd * 0.3;
    if (!only) d.sinceKick++;
    for (const tr of TRACKS) {
      if (only && tr !== only) continue;
      // the kick is first in the list, so by now it is known whether one fell on this step
      if (tr === 'snare' && !only && d.rumble && p.params.kick.rumble > 0) this.rollRumble(d, t, sd, p.params.kick.rumble);
      // a held bass note goes on wobbling, one 16th at a time, so it follows every change of tempo
      if (tr === 'bass') { const v = d.voices.bass; if (v?.wob && v.t0 < t && v.end! > t) v.wob(t, t + sd); }
      const tp = p.tracks[tr];
      if (!tp) continue;
      if (tp.type === 'steps') {
        const P = p.params[tr];
        const melodic = !DRUMS.includes(tr);
        const play = (time: number, ev: Ev, dur: number) => {
          if (this.endBar) dur = Math.min(dur, (this.endBar * 16 - bar * 16 - s) * sd + t - time);
          if (P.thin > 0 && this.rnd() < P.thin) return;
          let pitch = ev.pitch ?? { deg: 0 };
          if (melodic && P.vary > 0 && pitch.deg !== undefined && this.rnd() < P.vary) {
            const moves = [-2, -1, 1, 2, p.scale.length];
            pitch = { ...pitch, deg: pitch.deg + moves[Math.floor(this.rnd() * moves.length)] };
          }
          const midi = melodic || ev.pitch ? pitchToMidi(p, tr, pitch) : 60;
          this.trigger(d, tr, time, ev.vel, dur, midi, ev.open, ev.slide ? hold : 0);
        };
        // drum fill: the last beat of every Nth bar becomes a rising 16th roll (32nds on the last two)
        if (!melodic && P.fill > 0 && (bar + 1) % P.fill === 0 && s >= 12) {
          const v = 0.45 + ((s - 12) / 3) * 0.5;
          play(t, { i: 0, len: 1, vel: v, prob: 1, open: false }, sd);
          if (s >= 14) play(t + sd / 2, { i: 0, len: 1, vel: v * 0.8, prob: 1, open: false }, sd / 2);
          continue;
        }
        let b: Bar;
        if (P.poly > 0) {
          // polymeter: every step is one 16th and the line cycles over its own length, ignoring bar lines
          const flat = flatten(tp.bars);
          const pos = (bar * 16 + s) % flat.n;
          for (const ev of flat.events) {
            if (ev.i !== pos) continue;
            if (ev.prob < 1 && this.rnd() > ev.prob) continue;
            play(at(s), ev, ev.len * sd);
          }
          if (P.vary > 0 && !melodic && !flat.events.some((e) => e.i === pos) && this.rnd() < P.vary * 0.25) play(at(s), { i: 0, len: 1, vel: 0.3, prob: 1, open: false }, sd);
          continue;
        }
        b = tp.bars[bar % tp.bars.length];
        if (P.rev > 0 && (bar + 1) % P.rev === 0) b = reversed(b);
        let any = false;
        each(b, (time, ev, dur) => { any = true; play(time, ev, dur); });
        // drum variation: occasional soft ghost notes on empty 16ths
        if (P.vary > 0 && !melodic && !any && this.rnd() < P.vary * 0.25) {
          const pos = (s * b.n) / 16;
          if (!b.events.some((e) => Math.abs(e.i - pos) < 0.5)) play(at(s), { i: 0, len: 1, vel: 0.3, prob: 1, open: false }, sd);
        }
      } else if (tp.type === 'chords') {
        const ch = tp.chords[Math.floor(bar / tp.every) % tp.chords.length];
        if (ch.rest) continue;
        const cm = chordMidis(p, ch);
        if (tp.hits) {
          each(tp.hits[bar % tp.hits.length], (time, ev, dur) => { this.pad(d, time, cm.notes, cm.root, ev.vel, dur, true); this.hit(d, 'pad', time); this.noteChord(d, time, cm, ev.vel, dur); });
        } else if (s === 0 && bar % tp.every === 0) {
          const dur = Math.min(tp.every, this.endBar ? this.endBar - bar : tp.every) * 16 * sd;
          this.pad(d, t, cm.notes, cm.root, 0.8, dur, false);
          this.hit(d, 'pad', t);
          this.noteChord(d, t, cm, 0.66, dur);
        }
      } else if (tp.type === 'arp') {
        const seq = arpNotes(p, chordAt(), tp.mode, tp.octaves);
        for (let k = 0; k < tp.rate; k++) {
          const pos = (k * 16) / tp.rate;
          if (Math.floor(pos + 1e-6) !== s) continue;
          const n = tp.mode === 'random' ? seq[Math.floor(this.rnd() * seq.length)] : seq[(bar * tp.rate + k) % seq.length];
          this.trigger(d, 'pluck', at(pos), k % 4 === 0 ? 0.85 : 0.65, (16 / tp.rate) * sd, n, false, 0);
        }
      } else if (tp.type === 'air') {
        if (s % 4 === 0 && this.rnd() < tp.density * 0.55) this.airNote(d, t + this.rnd() * sd * 2, p);
      }
    }
  }

  /** play one bass or pluck note right now on a deck, for auditioning notes in the piano roll */
  previewNote(deck: number, tr: TrackName, midi: number) {
    const d = this.decks[deck];
    if (!d.prog) return;
    this.trigger(d, tr, this.ctx.currentTime + 0.01, 0.8, 0.3, midi, false);
  }

  /** play one chord right now on a deck, for auditioning chords before choosing one */
  previewChord(deck: number, deg: number, seventh: boolean) {
    const d = this.decks[deck];
    if (!d.prog) return;
    const { notes, root } = chordMidis(d.prog, { deg, seventh });
    this.pad(d, this.ctx.currentTime + 0.01, notes, root, 0.9, 0.9, false);
  }

  private noteChord(d: Deck, time: number, cm: { notes: number[]; root: number }, vel: number, dur: number) {
    if (this.onNote) for (const midi of [cm.root, ...cm.notes]) this.onNote({ deck: d.idx, track: 'pad', time, dur, vel, midi, open: false, slide: false });
  }
  private hit(d: Deck, track: TrackName, time: number) { this.events.push({ time, kind: 'hit', deck: d.idx, track }); }

  /** `hold` is given for notes of the sequencer: 0 for a plain note, more for one that glides into the next */
  private trigger(d: Deck, tr: TrackName, t: number, vel: number, dur: number, midi: number, open: boolean, hold?: number) {
    const entry = d.ch[tr].entry, P = d.prog!.params[tr], due = t;
    if (P.drive > 0) t -= this.driveLag;
    // the MIDI export is made from these calls: every note of every track has to pass here
    if (hold !== undefined) this.onNote?.({ deck: d.idx, track: tr, time: due, dur, vel, midi, open, slide: hold > 0 });
    if (tr === 'bass' || tr === 'pluck') {
      const wave = P.wave, last = hold === undefined ? undefined : d.voices[tr];
      if (last && last.until && last.wave === wave && t > last.t0 + 0.01 && t <= last.until) last.next(t, midi, vel, dur, hold!);
      else {
        if (last?.choke && t > last.t0 + 0.01) last.choke(t);
        const out = this.tap(entry, t);
        const v = tr === 'bass' ? (NEW_BASS.has(wave) ? this.bass2(out, t, midi, vel, dur, P, hold ?? 0) : this.bass(out, t, midi, vel, dur, P, hold ?? 0))
          : wave === 'keys' || wave === 'piano' ? this.keys(out, t, midi, vel, dur, P, hold ?? 0)
          : wave === 'flute' ? this.flute(out, t, midi, vel, dur, P, hold ?? 0)
          : wave === 'stab' ? this.stab(out, t, midi, vel, dur, P, hold ?? 0, triadOver(d.prog!, midi))
          : wave === 'cowbell' ? this.cowbell(out, t, midi, vel, dur, P, hold ?? 0)
          : wave === 'bell' ? this.bell(out, t, midi, vel, dur, P, hold ?? 0)
          : wave === 'saw' ? this.lead(out, t, midi, vel, dur, P, hold ?? 0) : this.pluck(out, t, midi, vel, dur, P, hold ?? 0);
        if (out !== entry) v.tap = out as GainNode;
        if (v.wob) { const p = this.stepAt(due); v.wob(due, hold === undefined ? v.end! : due + (Math.floor(p + 1e-6) + 1 - p) * this.sd, true); }
        if (hold !== undefined) d.voices[tr] = v;
      }
      this.hit(d, tr, due);
      return;
    }
    const out = this.tap(entry, t);
    switch (tr) {
      case 'kick': this.kick(out, t, vel, P); if (this.planStep >= 0 || !this.deep) d.sinceKick = 0; this.pump(d, due, vel); break;
      case 'ride': this.ride(out, t, vel, P); break;
      case 'perc': this.perc(out, t, vel, P); break;
      case 'snare': this.snare(out, t, vel, P); break;
      case 'clap': this.clap(out, t, vel, P); break;
      case 'hat': this.hat(d, out, t, vel, P, open); break;
      case 's1': case 's2': this.sample(out, this.samples[tr === 's1' ? 0 : 1], t, vel, P, midi); break;
    }
    this.hit(d, tr, due);
  }

  // ---------------- voices ----------------
  /** a sound file the visitor loaded; cutoff = low-pass, decay = how long it may ring, a note shifts its pitch */
  private sample(out: AudioNode, buf: AudioBuffer | null, t: number, vel: number, P: Params, midi: number) {
    if (!buf) return;
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = Math.pow(2, (midi - 60) / 12);
    const len = Math.min(buf.duration / s.playbackRate.value, 0.05 + P.decay * P.decay * 8);
    const g = gain(c, 0);
    g.gain.setValueAtTime(vel, t);
    g.gain.setValueAtTime(vel, t + Math.max(0.01, len - 0.03));
    g.gain.linearRampToValueAtTime(0, t + len);
    s.connect(biquad(c, 'lowpass', 300 * Math.pow(2, P.cutoff * 6.2), 0.7)).connect(g).connect(out);
    s.start(t);
    s.stop(t + len + 0.02);
  }
  private env(t: number, peak: number, attack: number, tau: number): GainNode {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setTargetAtTime(0, t + attack, tau);
    return g;
  }
  private noiseAt(t: number, dur: number): AudioBufferSourceNode {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    s.start(t, this.rnd() * 1.5);
    s.stop(t + dur);
    return s;
  }

  private kick(out: AudioNode, t: number, vel: number, P: Params) {
    const c = this.ctx;
    const f0 = kickTone(P);
    if (P.wave !== 'round') { this.kick2(out, t, vel, P, f0); return; }
    const tau = 0.07 + P.decay * 0.2;
    const o = c.createOscillator();
    // a distorted kick starts higher, so there is something in the attack for the distortion to bite into
    o.frequency.setValueAtTime(f0 * (3.8 + P.drive * 9), t);
    o.frequency.exponentialRampToValueAtTime(f0 * 1.3, t + 0.03);
    o.frequency.exponentialRampToValueAtTime(f0, t + 0.14);
    const sh = c.createWaveShaper(); sh.curve = this.driveCurve;
    const g = this.env(t, vel * 0.95, 0.0015, tau);
    o.connect(sh).connect(g).connect(out);
    o.start(t); o.stop(t + tau * 7 + 0.05);
    const n = this.noiseAt(t, 0.04);
    const cg = this.env(t, vel * 0.22, 0.0005, 0.005);
    n.connect(biquad(c, 'highpass', 1800)).connect(cg).connect(out);
  }

  private snare(out: AudioNode, t: number, vel: number, P: Params) {
    const c = this.ctx;
    if (P.wave !== 'classic') { this.snare2(out, t, vel, P); return; }
    const tau = 0.045 + P.decay * 0.12;
    const n = this.noiseAt(t, tau * 7);
    const g = this.env(t, vel * 1.4, 0.001, tau);
    n.connect(biquad(c, 'highpass', 1100)).connect(biquad(c, 'peaking', 4200 + P.cutoff * 3000, 1)).connect(g).connect(out);
    const o = c.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(205, t); o.frequency.exponentialRampToValueAtTime(158, t + 0.06);
    const og = this.env(t, vel * 0.85, 0.001, 0.04);
    o.connect(og).connect(out);
    o.start(t); o.stop(t + 0.3);
  }

  private clap(out: AudioNode, t: number, vel: number, P: Params) {
    const c = this.ctx;
    const tail = 0.06 + P.decay * 0.16;
    const n = this.noiseAt(t, 0.04 + tail * 7);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    for (const k of [0, 0.011, 0.023]) {
      g.gain.setValueAtTime(vel * 2.4, t + k);
      g.gain.setTargetAtTime(0.0001, t + k + 0.001, 0.0045);
    }
    g.gain.setValueAtTime(vel * 2.4, t + 0.034);
    g.gain.setTargetAtTime(0, t + 0.035, tail);
    n.connect(biquad(c, 'bandpass', 1050 + P.cutoff * 800, 1.1)).connect(biquad(c, 'highpass', 500)).connect(g).connect(out);
  }

  private hat(d: Deck, out: AudioNode, t: number, vel: number, P: Params, open: boolean) {
    const c = this.ctx, w = P.wave, tight = w === 'tight', dusty = w === 'dusty';
    const tau = tight ? (open ? 0.05 + P.decay * 0.22 : 0.008 + P.decay * 0.03) : open ? 0.1 + P.decay * 0.35 : 0.014 + P.decay * 0.05;
    const later = d.openHat && d.openHatAt > t; // a pad hit must leave an open hat alone that is planned but not yet heard
    if (d.openHat && !later) { // closing hat chokes a ringing open hat
      holdParam(d.openHat.gain, t);
      d.openHat.gain.setTargetAtTime(0, t, 0.006);
      d.openHat = null;
    }
    const end = t + tau * 7 + 0.02;
    const mix = gain(c, 0.7);
    for (const f of tight ? [522.7, 800] : dusty ? [304.4, 369.6, 540] : [205.3, 304.4, 369.6, 522.7, 540, 800]) { // 808-style metallic square cluster
      const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f * 1.02;
      o.connect(mix); o.start(t); o.stop(end);
    }
    const n = this.noiseAt(t, end - t);
    n.connect(gain(c, 0.9)).connect(mix);
    const g = this.env(t, vel * 1.6 * trim('hat', w), dusty ? 0.002 : 0.001, tau);
    if (tight) mix.connect(biquad(c, 'highpass', 7600 + P.cutoff * 3000, 1.1)).connect(g).connect(out);
    else if (dusty) mix.connect(biquad(c, 'bandpass', 3600 + P.cutoff * 3000, 0.9)).connect(biquad(c, 'highpass', 2600)).connect(biquad(c, 'lowpass', 7000, 0)).connect(g).connect(out);
    else mix.connect(biquad(c, 'bandpass', 8000 + P.cutoff * 4000, 0.8)).connect(biquad(c, 'highpass', 6500)).connect(g).connect(out);
    if (open && !later) { d.openHat = g; d.openHatAt = t; }
  }

  /** struck metal, worked out once: many partials that share no common pitch, the high ones dying first, plus hiss */
  private ringBuffer(): AudioBuffer {
    if (this.ring) return this.ring;
    const sr = this.ctx.sampleRate, len = Math.floor(sr * 1.6), buf = this.ctx.createBuffer(1, len, sr), y = buf.getChannelData(0);
    let pk = 0;
    for (let k = 0; k < 26; k++) {
      const f = 620 * Math.pow(1.118, k) * (1 + 0.043 * Math.sin(k * 12.9898)), a = (k < 5 ? 0.35 : 1) / (1 + Math.abs(k - 15) * 0.07), rate = Math.exp(-1 / (sr * (0.75 - k * 0.018)));
      // a rotating pair of numbers gives a sine without calling Math.sin for every sample
      const w = (2 * Math.PI * f) / sr, cs = 2 * Math.cos(w);
      let s1 = Math.sin(k * 7.7), s0 = Math.sin(k * 7.7 - w), e = a;
      for (let i = 0; i < len; i++) { const s = cs * s1 - s0; s0 = s1; s1 = s; y[i] += s * e; e *= rate; }
    }
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) { y[i] += nd[i] * 2.2 * Math.exp(-i / (sr * 0.3)); pk = Math.max(pk, Math.abs(y[i])); }
    for (let i = 0; i < len; i++) y[i] *= 0.9 / pk;
    return (this.ring = buf);
  }
  /** ride cymbal: cutoff = how bright, decay = how long it washes */
  private ride(out: AudioNode, t: number, vel: number, P: Params) {
    const c = this.ctx, s = c.createBufferSource();
    s.buffer = this.ringBuffer();
    const tau = 0.05 + P.decay * 0.5, g = this.env(t, vel * 1.9, 0.001, tau);
    s.connect(biquad(c, 'highpass', 3600)).connect(biquad(c, 'peaking', 5200 + P.cutoff * 5000, 0.9)).connect(g).connect(out);
    s.start(t); s.stop(t + Math.min(1.55, tau * 7));
    // the ping of the stick
    const p = c.createOscillator(), pg = this.env(t, vel * 0.06, 0.001, 0.05);
    p.type = 'square'; p.frequency.value = 2950; p.connect(biquad(c, 'highpass', 2600)).connect(pg).connect(out);
    p.start(t); p.stop(t + 0.4);
  }
  /** perc.wave: rim (stick on the edge), tom (small tuned drum), cowbell, metal (a struck pipe), shaker, conga (an open hand on a skin), clave (two sticks). cutoff = how high it sounds */
  private perc(out: AudioNode, t: number, vel: number, P: Params) {
    const c = this.ctx, up = Math.pow(2, (P.cutoff - 0.5) * 2);
    const osc = (type: OscillatorType, f: number, end: number) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.start(t); o.stop(end); return o; };
    if (P.wave === 'tom') {
      const f = 105 * up, tau = 0.05 + P.decay * 0.25, o = osc('sine', f, t + tau * 7);
      o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
      const sh = c.createWaveShaper(); sh.curve = this.driveCurve;
      o.connect(sh).connect(this.env(t, vel, 0.0015, tau)).connect(out);
      this.noiseAt(t, 0.06).connect(biquad(c, 'bandpass', 900 * up, 0.8)).connect(this.env(t, vel * 0.5, 0.0005, 0.008)).connect(out);
    } else if (P.wave === 'cowbell') {
      const tau = 0.05 + P.decay * 0.22, end = t + tau * 7, mix = gain(c, 0.5);
      osc('square', 540 * up, end).connect(mix); osc('square', 800 * up, end).connect(mix);
      const g = c.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 1.5, t + 0.001); g.gain.setTargetAtTime(vel * 0.5, t + 0.001, 0.012); g.gain.setTargetAtTime(0, t + 0.04, tau);
      mix.connect(biquad(c, 'bandpass', 900 * up, 1)).connect(g).connect(out);
    } else if (P.wave === 'metal') {
      const f = 410 * up, tau = 0.05 + P.decay * 0.3, end = t + tau * 7;
      const car = osc('sine', f, end), mod = osc('sine', f * 1.483, end), idx = c.createGain();
      idx.gain.setValueAtTime(f * 7, t); idx.gain.setTargetAtTime(f * 1.3, t, tau * 0.4);
      mod.connect(idx).connect(car.frequency);
      car.connect(this.env(t, vel * 0.5, 0.001, tau)).connect(out);
      const s = c.createBufferSource(); s.buffer = this.ringBuffer(); s.playbackRate.value = 0.55 * up;
      s.connect(this.env(t, vel * 0.9, 0.001, tau * 0.7)).connect(out);
      s.start(t); s.stop(t + Math.min(1.5, tau * 6));
    } else if (P.wave === 'shaker') {
      // beads arrive a moment after the hand turns, so the sound swells instead of starting hard
      const tau = 0.012 + P.decay * 0.07, g = c.createGain(), v = vel * trim('perc', 'shaker');
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.45, t + 0.006); g.gain.linearRampToValueAtTime(v, t + 0.022); g.gain.setTargetAtTime(0, t + 0.022, tau);
      this.noiseAt(t, 0.03 + tau * 7).connect(biquad(c, 'bandpass', Math.min(15000, 6800 * up), 1.3)).connect(biquad(c, 'highpass', 3500)).connect(g).connect(out);
    } else if (P.wave === 'conga') {
      const f = 205 * up, tau = 0.03 + P.decay * 0.2, o = osc('sine', f, t + tau * 7), o2 = osc('sine', f * 1.52, t + tau * 3), v = vel * trim('perc', 'conga');
      o.frequency.setValueAtTime(f * 1.28, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
      o.connect(this.env(t, v, 0.0015, tau)).connect(out); o2.connect(this.env(t, v * 0.35, 0.001, tau * 0.35)).connect(out);
      this.noiseAt(t, 0.06).connect(biquad(c, 'bandpass', 1500 * up, 1)).connect(this.env(t, v * 0.7, 0.0005, 0.007)).connect(out);
    } else if (P.wave === 'clave') {
      const f = 2350 * up, tau = 0.012 + P.decay * 0.04, end = t + tau * 8, g = this.env(t, vel * trim('perc', 'clave'), 0.0006, tau);
      osc('sine', f, end).connect(g); osc('sine', f * 1.504, end).connect(gain(c, 0.25)).connect(g); g.connect(out);
    } else {
      const tau = 0.008 + P.decay * 0.03, end = t + tau * 9;
      const g = this.env(t, vel * 1.1, 0.0005, tau);
      osc('triangle', 1720 * up, end).connect(g); osc('sine', 480 * up, end).connect(g);
      g.connect(out);
      this.noiseAt(t, 0.03).connect(biquad(c, 'highpass', 3000)).connect(this.env(t, vel * 0.5, 0.0005, 0.003)).connect(out);
    }
  }

  /** slow opening and closing of a voice's filters, drawn as short straight pieces. The value depends only on the
   *  position in the song, so every note of a line, in every loop and every render, lands on the same curve. */
  private sweep(lps: BiquadFilterNode[], t: number, dur: number, n: number) {
    if (n <= 0) return;
    const s0 = this.stepAt(t), sd = this.sd, k = Math.max(1, Math.ceil(dur / sd / 4));
    for (const lp of lps) {
      lp.detune.cancelScheduledValues(t);
      lp.detune.setValueAtTime(sweepCents(s0, n), t);
      for (let i = 1; i <= k; i++) lp.detune.linearRampToValueAtTime(sweepCents(s0 + i * 4, n), t + i * 4 * sd);
    }
  }

  /** bass.  round: sine plus two soft saws.  acid: one saw through a steep, ringing filter, as on a TB-303.
   *  square: hollow and woody.  reese: saws far enough apart to growl against each other over a steady sine. */
  private bass(out: AudioNode, t: number, midi: number, vel: number, dur: number, P: Params, hold: number): Voice {
    const c = this.ctx, w = P.wave, f = mtof(midi);
    const acid = w === 'acid', R = P.reso;
    const osc = (type: OscillatorType, det: number) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; return o; };
    const sub = acid ? null : osc('sine', 0);
    const tops = acid ? [osc('sawtooth', 0)] : w === 'square' ? [osc('square', 0)] : w === 'reese' ? [osc('sawtooth', 19), osc('sawtooth', -17), osc('sawtooth', 3)] : [osc('sawtooth', 5), osc('sawtooth', -7)];
    const all = sub ? [sub, ...tops] : tops;
    // the steep filter would swallow the note itself if it could close as far as the others
    const base = acid ? 140 * Math.pow(2, P.cutoff * 5) : 70 * Math.pow(2, P.cutoff * 6);
    const lp = biquad(c, 'lowpass', base, acid ? 1 + R * 20 : 3.2 + R * 15);
    const lps = acid ? [biquad(c, 'lowpass', base, -3 + R * 5), lp] : [lp];
    /** an accent opens the filter further, closes it faster and lets it ring more: the quack of the real machine */
    const open = (at: number, v: number, soft: boolean) => {
      const acc = v > 0.9;
      const peak = acid ? Math.min(base * Math.pow(2, P.env * (acc ? 6 : 4.2)), 9000) : Math.min(base * (1 + (1.5 + 5 * v) * 2 * P.env), 14000);
      const tau = acid ? (0.03 + P.decay * 0.4) * (acc ? 0.6 : 1) : 0.03 + P.decay * 0.22;
      for (const b of lps) {
        if (soft) { b.frequency.setTargetAtTime(peak, at, 0.01); b.frequency.setTargetAtTime(base, at + 0.03, tau); }
        else { b.frequency.setValueAtTime(peak, at); b.frequency.setTargetAtTime(base, at, tau); }
      }
      if (acid) lp.Q.setValueAtTime(1 + Math.min(1.1, R * (acc ? 1.14 : 1)) * 20, at);
    };
    const wob = wobbles(P) ? this.wobbler(lps.map((b) => ({ p: b.frequency, lo: base, hi: wobbleTop(base, P) })), P, t, 0.03 + P.decay * 0.22) : undefined;
    if (!wob) open(t, vel, false); else if (acid) lp.Q.setValueAtTime(1 + R * 20, t);
    // a ringing filter is loud, so the level going into the saturator comes down as the resonance goes up
    const wg = gain(c, acid ? 0.3 / (1 + R * 1.1) : (w === 'square' ? 0.24 : w === 'reese' ? 0.3 : 0.2) / (1 + R * 2));
    const sh = c.createWaveShaper(); sh.curve = acid ? tanhCurve(4) : this.driveCurve;
    const amp = c.createGain(), g = amp.gain;
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(vel, t + 0.005);
    g.setTargetAtTime(vel * 0.78, t + 0.005, 0.25);
    if (sub) sub.connect(gain(c, w === 'square' ? 0.5 : w === 'reese' ? 0.5 : 0.68)).connect(sh);
    for (const o of tops) o.connect(lps[0]);
    if (acid) lps[0].connect(lp);
    lp.connect(wg).connect(sh);
    sh.connect(amp).connect(out);
    for (const o of all) o.start(t);
    let cur = f;
    const v: Voice = {
      wave: w, t0: t, until: 0,
      next: (at, m, vl, d2, h) => {
        cur = this.glide(all.map((o) => [o.frequency, 1]), at, cur, mtof(m), d2);
        g.cancelScheduledValues(at); // takes back the release that was planned in case no note followed
        g.setTargetAtTime(vl * 0.82, at, 0.02);
        if (vl > 0.9 && !wob) open(at, vl, true);
        finish(at, d2, h);
      },
      wob,
    };
    const finish = (at: number, d0: number, h: number) => {
      const d1 = Math.max(d0, 0.07), rel = at + d1 - 0.012 + h;
      v.end = rel + 0.16;
      g.setTargetAtTime(0, rel, 0.018);
      for (const o of all) o.stop(rel + 0.162);
      this.sweep(lps, at, d1 + h, P.sweep);
      v.t0 = at; v.until = h ? rel : 0;
    };
    finish(t, dur, hold);
    return v;
  }
  /** moves filters in time with the beat. The position in the bar decides how far they are open, never the note,
   *  so a held note, a repeated note and every loop meet the same movement. Returns a function that draws a stretch of time. */
  private wobbler(ms: Mover[], P: Params, strike: number, tau: number): (from: number, to: number, first?: boolean) => void {
    const W = P.wobble, n = W.length, lag = P.drive > 0 ? this.driveLag : 0;
    return (from, to, first) => {
      // stopped, there is no bar to follow: a note that is tried out starts at the front of one
      const sd = this.sd, p0 = this.running ? Math.round(this.stepAt(from) * 1e6) / 1e6 : 0;
      for (const m of ms) m.p.cancelScheduledValues(from - lag + 1e-5);
      for (let T = from, fresh = !!first; T < to - 1e-5;) {
        const pos = (((p0 + (T - from) / sd + 1e-7) % 16) + 16) % 16;
        // neighbours with the same number are one stretch; each stretch begins closed
        let a = Math.min(n - 1, Math.floor((pos * n) / 16 + 1e-6)), b = a + 1;
        const rate = W[a];
        while (a > 0 && W[a - 1] === rate) a--;
        while (b < n && W[b] === rate) b++;
        const end = Math.min(to, T + Math.max(1e-4, ((b * 16) / n - pos) * sd)), k = Math.max(1, Math.ceil((end - T) / (rate ? Math.min(sd / 2, (16 * sd) / rate / 12) : sd / 2)));
        const open = (x: number) => (rate ? wobbleShape(((pos - (a * 16) / n + (x - T) / sd) * rate) / 16) : Math.exp(-Math.max(0, x - strike) / tau));
        const set = (x: number, at: number, jump = false) => { const o = open(x); for (const m of ms) { const v = m.lo * Math.pow(m.hi / m.lo, o); if (jump) m.p.setValueAtTime(v, at - lag); else m.p.exponentialRampToValueAtTime(v, at - lag); } };
        if (fresh) set(T, T, true); else { const x = T + Math.min(0.004, (end - T) / k / 2); set(x, x); }
        for (let i = 1; i <= k; i++) { const x = T + ((end - T) * i) / k; set(x, x); }
        fresh = false; T = end;
      }
    };
  }

  /** the basses that came with more genres.  808: a long tuned sine with a punch.  growl: a voice-like mouth that opens and closes.
   *  saw: short and tight, for psytrance.  organ: hollow pipes.  log: the knocking, gliding log drum of amapiano. */
  private bass2(out: AudioNode, t: number, midi: number, vel: number, dur: number, P: Params, hold: number): Voice {
    const c = this.ctx, w = P.wave, f = mtof(midi), R = P.reso, D = P.decay, rings = w === '808' || w === 'log', lv = trim('bass', w);
    const all: [OscillatorNode, number][] = [];
    const osc = (type: 'sine' | 'square' | 'sawtooth' | PeriodicWave, ratio: number, to: AudioNode | AudioParam, level = 1, det = 0) => {
      const o = c.createOscillator();
      if (typeof type === 'string') o.type = type as OscillatorType; else o.setPeriodicWave(type);
      o.frequency.value = f * ratio; o.detune.value = det;
      const g = gain(c, level); o.connect(g); if (to instanceof AudioNode) g.connect(to); else g.connect(to);
      o.start(t); all.push([o, ratio]); return o;
    };
    /** pitch falling onto the note: the punch at the front of a struck sound */
    const fall = (list: [OscillatorNode, number][], from: number, mid: number, by: number) => { for (const [o, k] of list) { o.frequency.setValueAtTime(f * k * from, t); o.frequency.exponentialRampToValueAtTime(f * k * mid, t + by * 0.25); o.frequency.exponentialRampToValueAtTime(f * k, t + by); } };
    const sum = gain(c, 1), amp = c.createGain(), g = amp.gain;
    // these have few overtones, so a wobble has to start from lower down to be heard at all
    const base = (wobbles(P) && w !== 'growl' && w !== 'saw' ? 32 : w === 'organ' ? 220 : w === 'saw' ? 95 : 90) * Math.pow(2, P.cutoff * 5.6);
    const lp = biquad(c, 'lowpass', base, (w === 'saw' ? 1.5 : 0.7) + R * 15), lps = [lp];
    const movers: Mover[] = [{ p: lp.frequency, lo: base, hi: wobbles(P) ? wobbleTop(base, P) : Math.min(14000, base * Math.pow(2, P.env * (w === 'saw' ? 4.6 : w === 'growl' ? 5.5 : 3.4))) }];
    let tau = 0.1, ftau = 0.03 + D * 0.22, held = 0.78;
    const shape = (k: number) => { const s = c.createWaveShaper(); s.curve = k ? tanhCurve(k) : this.driveCurve; return s; };
    // while the filter wobbles the note itself goes round it, or the floor would drop away with every closing
    if (wobbles(P) && (rings || w === 'organ')) { sum.gain.value = 0.65; osc('sine', 1, amp, w === 'organ' ? 0.3 : 0.4); }
    if (w === '808') {
      tau = 0.09 + D * 0.95;
      osc('sine', 1, sum, 0.92); fall(all, 2.7, 1.25, 0.055);
      sum.connect(shape(0)).connect(lp).connect(amp);
    } else if (w === 'log') {
      tau = 0.05 + D * 0.5; ftau = 0.02 + D * 0.1;
      const car = osc('sine', 1, sum, 0.9); fall(all, 2.1, 1.3, 0.075);
      // the knock: a second tone that bends the first one hard for a few hundredths of a second
      const idx = gain(c, 0); idx.gain.setValueAtTime(f * 5, t); idx.gain.setTargetAtTime(f * 0.45, t, 0.018);
      osc('sine', 2.41, idx); idx.connect(car.frequency);
      this.noiseAt(t, 0.03).connect(biquad(c, 'bandpass', 720, 2)).connect(this.env(t, 0.5, 0.0006, 0.006)).connect(sum);
      sum.connect(shape(0)).connect(lp).connect(amp);
    } else if (w === 'organ') {
      tau = 0.1 + D * 0.5; held = 0.62; ftau = 0.02 + D * 0.15;
      osc(this.harmonics('organ', [1, 0.22, 0.62, 0.08, 0.3, 0.04, 0.16]), 1, sum, 0.55);
      const tip = this.env(t, 0.35, 0.001, 0.022); osc('sine', 4, tip); tip.connect(sum);
      sum.connect(lp).connect(amp);
    } else if (w === 'saw') {
      tau = 0.045 + D * 0.3; held = 0; ftau = 0.014 + D * 0.11;
      const lp2 = biquad(c, 'lowpass', base, -2); lps.push(lp2); movers.push({ ...movers[0], p: lp2.frequency });
      osc('sawtooth', 1, sum, 0.5); sum.connect(lp2).connect(lp).connect(shape(4)).connect(amp);
    } else { // growl
      const idx = gain(c, f * 0.4), mouth = Math.pow(2, (P.cutoff - 0.35) * 2), deep = Math.min(1, P.env * 1.6);
      movers.push({ p: idx.gain, lo: f * 0.4, hi: f * (0.4 + 7 * deep) });
      const car = osc('sine', 1, sum, 0.6); osc('sine', 2, idx); idx.connect(car.frequency);
      osc('sawtooth', 1, sum, 0.28, 6); osc('square', 1, sum, 0.14, -7);
      const mix = gain(c, 0.8); sum.connect(lp).connect(mix);
      for (const [lo, hi, a] of [[330, 820, 1.1], [840, 2500, 0.9]]) {
        const b = biquad(c, 'bandpass', lo * mouth, 5 + R * 6), lift = gain(c, a);
        movers.push({ p: b.frequency, lo: lo * mouth, hi: Math.min(9000, lo * mouth * Math.pow(hi / lo, deep)) });
        sum.connect(b).connect(lift).connect(mix);
      }
      mix.connect(gain(c, 0.55)).connect(shape(4)).connect(amp);
      osc('sine', 1, amp, 0.42);
    }
    const wob = wobbles(P) ? this.wobbler(movers, P, t, ftau) : undefined;
    const open = (at: number, v: number, soft: boolean) => {
      for (const m of movers) {
        const top = m.lo * Math.pow(m.hi / m.lo, 0.55 + 0.45 * v);
        if (soft) m.p.setTargetAtTime(top, at, 0.01); else m.p.setValueAtTime(top, at);
        m.p.setTargetAtTime(m.lo, soft ? at + 0.03 : at, ftau);
      }
    };
    if (!wob) open(t, vel, false);
    const k = (lv / (1 + R * (w === 'organ' ? 0.9 : 1.4)));
    g.setValueAtTime(0, t); g.linearRampToValueAtTime(vel * k, t + 0.003);
    amp.connect(out);
    let cur = f;
    const v: Voice = {
      wave: w, t0: t, until: 0, wob,
      next: (at, m, vl, d2, h) => {
        cur = this.glide(all.map(([o, r]) => [o.frequency, r]), at, cur, mtof(m), d2, rings ? 0.13 : 0.075);
        g.cancelScheduledValues(at); g.setTargetAtTime(vl * k * (rings || w === 'saw' ? 0.95 : held), at, 0.015);
        if (vl > 0.9 && !wob) open(at, vl, true);
        finish(at, at + 0.05, d2, h);
      },
      // the next strike on a ringing drum replaces the last one
      ...(rings && { choke: (at: number) => { g.cancelScheduledValues(at); g.setTargetAtTime(0, at, 0.007); for (const [o] of all) o.stop(at + 0.07); } }),
    };
    const finish = (at: number, from: number, d0: number, h: number) => {
      g.setTargetAtTime(rings ? 0 : vel * k * held, from, tau);
      let end = from + tau * 7;
      if (!rings) { const rel = Math.max(from + 0.01, at + Math.max(d0, 0.05) - 0.01 + h); g.setTargetAtTime(0, rel, 0.012); end = rel + 0.11; }
      for (const [o] of all) o.stop(end);
      this.sweep(lps, at, end - at, P.sweep);
      v.end = end; v.t0 = at; v.until = h ? at + d0 + h : 0;
    };
    finish(t, t + 0.003, dur, hold);
    return v;
  }
  private tables = new Map<string, PeriodicWave>();
  /** a tone built from its overtones, loudest first number = the note itself */
  private harmonics(name: string, amps: number[]): PeriodicWave {
    let w = this.tables.get(name);
    if (!w) { w = this.ctx.createPeriodicWave(new Float32Array(amps.length + 1), new Float32Array([0, ...amps]), { disableNormalization: true }); this.tables.set(name, w); }
    return w;
  }

  /** kick.wave 808: a long soft boom.  punch: short with a click, leaves room for fast basses.  dusty: a muffled drum off an old record */
  private kick2(out: AudioNode, t: number, vel: number, P: Params, f0: number) {
    const c = this.ctx, w = P.wave, v = vel * trim('kick', w), o = c.createOscillator();
    const f = w === 'punch' ? f0 * 1.14 : w === 'dusty' ? f0 * 1.3 : f0;
    const tau = w === '808' ? 0.14 + P.decay * 0.62 : w === 'punch' ? 0.03 + P.decay * 0.1 : 0.045 + P.decay * 0.13;
    const [top, mid, by] = w === '808' ? [2.6, 1.2, 0.07] : w === 'punch' ? [9, 1.7, 0.06] : [2.6, 1.25, 0.09];
    o.frequency.setValueAtTime(f * (top + P.drive * 6), t);
    o.frequency.exponentialRampToValueAtTime(f * mid, t + by * 0.33);
    o.frequency.exponentialRampToValueAtTime(f, t + by);
    const sh = c.createWaveShaper(); sh.curve = this.driveCurve;
    const body = this.env(t, v, w === 'dusty' ? 0.003 : 0.0015, tau);
    if (w === 'dusty') { const pre = gain(c, 1.5); o.type = 'triangle'; o.connect(pre).connect(sh).connect(biquad(c, 'lowpass', 620, 0.6)).connect(body).connect(out); } else o.connect(sh).connect(body).connect(out);
    o.start(t); o.stop(t + tau * 7 + 0.05);
    const n = this.noiseAt(t, 0.09);
    if (w === 'punch') n.connect(biquad(c, 'bandpass', 4200, 0.6)).connect(this.env(t, v * 0.6, 0.0004, 0.0035)).connect(out);
    else if (w === 'dusty') n.connect(biquad(c, 'bandpass', 380, 0.7)).connect(this.env(t, v * 0.5, 0.001, 0.014)).connect(out);
    else n.connect(biquad(c, 'lowpass', 1400)).connect(this.env(t, v * 0.16, 0.0008, 0.006)).connect(out);
  }
  /** snare.wave crack: bright and short with a knock near 200 Hz.  fat: several layers, big.  808: small and snappy.  dusty: dull, off an old record */
  private snare2(out: AudioNode, t: number, vel: number, P: Params) {
    const c = this.ctx, w = P.wave, v = vel * trim('snare', w), D = P.decay;
    const body = (type: OscillatorType, from: number, to: number, level: number, tau: number) => {
      const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + 0.03);
      o.connect(this.env(t, v * level, 0.0008, tau)).connect(out); o.start(t); o.stop(t + tau * 7);
    };
    const hiss = (at: number, type: BiquadFilterType, f: number, q: number, level: number, tau: number, top = 0) => {
      const n = this.noiseAt(at, tau * 7).connect(biquad(c, type, f, q));
      (top ? n.connect(biquad(c, 'lowpass', top)) : n).connect(this.env(at, v * level, 0.0008, tau)).connect(out);
    };
    if (w === 'crack') {
      body('triangle', 330, 205, 1, 0.022 + D * 0.03);
      hiss(t, 'highpass', 2400 + P.cutoff * 1600, 0.9, 1.1, 0.016 + D * 0.06);
      hiss(t, 'bandpass', 950, 1, 0.9, 0.012);
    } else if (w === 'fat') {
      body('triangle', 300, 182, 1, 0.05 + D * 0.07); body('sine', 190, 118, 0.6, 0.06 + D * 0.05);
      hiss(t, 'bandpass', 1500 + P.cutoff * 1400, 0.5, 1.2, 0.06 + D * 0.16);
      hiss(t, 'highpass', 5200, 0.7, 0.6, 0.05 + D * 0.12);
      hiss(t + 0.011, 'bandpass', 1900, 0.8, 0.9, 0.02); // a second hand, slightly late
    } else if (w === '808') {
      body('sine', 240, 182, 0.7, 0.03 + D * 0.03); body('sine', 420, 335, 0.4, 0.016 + D * 0.02);
      hiss(t, 'highpass', 2600 + P.cutoff * 2600, 0.7, 0.9, 0.016 + D * 0.06);
    } else {
      body('triangle', 235, 168, 0.95, 0.03 + D * 0.05);
      hiss(t, 'bandpass', 1300 + P.cutoff * 1200, 0.5, 1.3, 0.03 + D * 0.11, 3800);
    }
  }

  /** a struck or blown melody voice: slides move its pitch, a slid-to note gets a small push so that it stays audible */
  private melodic(wave: string, t: number, dur: number, hold: number, f: number, tuned: [AudioParam, number][], all: OscillatorNode[], push: (at: number, vel: number, d: number, h: number) => number): Voice {
    let cur = f;
    const v: Voice = {
      wave, t0: t, until: hold ? t + dur + hold : 0,
      next: (at, m, vl, d2, h) => {
        cur = this.glide(tuned, at, cur, mtof(m), d2);
        const end = push(at, vl, d2, h);
        for (const o of all) o.stop(end);
        v.t0 = at; v.until = h ? at + d2 + h : 0;
      },
    };
    return v;
  }
  /** pluck.wave keys: an electric piano (a soft bell inside a round tone).  piano: struck strings that start bright and darken */
  private keys(out: AudioNode, t: number, midi: number, vel: number, dur: number, P: Params, hold: number): Voice {
    const c = this.ctx, f = mtof(midi), piano = P.wave === 'piano', v = vel * trim('pluck', P.wave);
    const all: OscillatorNode[] = [], tuned: [AudioParam, number][] = [];
    const osc = (ratio: number, det = 0, table?: PeriodicWave) => { const o = c.createOscillator(); if (table) o.setPeriodicWave(table); o.frequency.value = f * ratio; o.detune.value = det; o.start(t); all.push(o); tuned.push([o.frequency, ratio]); return o; };
    const amp = c.createGain(), g = amp.gain, far = Math.min(1.6, Math.pow(64 / midi, 1.6)); // low strings ring longer
    const tau = piano ? (0.25 + P.decay * 1.3) * far : 0.16 + P.decay * 1;
    const lp = biquad(c, 'lowpass', 1000, 0.3);
    g.setValueAtTime(0, t); g.linearRampToValueAtTime(v, t + 0.002);
    if (piano) {
      const top = Math.min(15000, (900 + f * 2) * Math.pow(2, P.cutoff * 2.6) * (0.55 + 0.45 * vel));
      lp.frequency.setValueAtTime(top, t); lp.frequency.setTargetAtTime(Math.max(f * 1.6, top * 0.28), t, tau * 0.6);
      // the hammer meets the string an eighth of the way along, which thins out every eighth overtone
      const table = this.harmonics('piano', Array.from({ length: 16 }, (_, i) => (Math.abs(Math.sin(((i + 1) * Math.PI) / 8)) + 0.05) / Math.pow(i + 1, 0.85)));
      for (const det of [-1.6, 1.4]) osc(1, det, table).connect(gain(c, 0.62)).connect(lp);
      this.noiseAt(t, 0.06).connect(biquad(c, 'bandpass', 700 + f, 0.9)).connect(this.env(t, v * 0.22, 0.0006, 0.009)).connect(out);
      g.setTargetAtTime(v * 0.42, t + 0.002, 0.09); g.setTargetAtTime(0, t + 0.16, tau);
    } else {
      lp.frequency.value = Math.min(16000, 1400 * Math.pow(2, P.cutoff * 3.4));
      const car = osc(1), idx = c.createGain();
      idx.gain.setValueAtTime(f * (0.5 + P.cutoff * 1.7) * vel, t); idx.gain.setTargetAtTime(f * 0.12, t, 0.09 + P.decay * 0.35);
      osc(1).connect(idx).connect(car.frequency); car.connect(gain(c, 0.8)).connect(lp);
      if (f * 7 < 15000) { const tine = this.env(t, 0.1 * vel, 0.001, 0.05); osc(7).connect(tine).connect(lp); }
      g.setTargetAtTime(0, t + 0.002, tau);
    }
    lp.connect(amp).connect(out);
    const end = t + tau * 5.5 + 0.2;
    for (const o of all) o.stop(end);
    this.sweep([lp], t, end - t, P.sweep);
    return this.melodic(P.wave, t, dur, hold, f, tuned, all, (at, vl) => { g.cancelScheduledValues(at); g.setTargetAtTime(vl * trim('pluck', P.wave) * 0.7, at, 0.015); g.setTargetAtTime(0, at + 0.05, tau); return at + tau * 5.5 + 0.2; });
  }
  /** pluck.wave flute: a breath, then a plain round tone that lasts as long as the note and begins to tremble */
  private flute(out: AudioNode, t: number, midi: number, vel: number, dur: number, P: Params, hold: number): Voice {
    const c = this.ctx, f = mtof(midi), k = trim('pluck', 'flute'), rel = 0.03 + P.decay * 0.22;
    const all: OscillatorNode[] = [], tuned: [AudioParam, number][] = [], amp = c.createGain(), g = amp.gain, lp = biquad(c, 'lowpass', Math.min(16000, 700 * Math.pow(2, P.cutoff * 4.4)), 0.3);
    const vib = c.createOscillator(), depth = gain(c, 0); vib.frequency.value = 5.1;
    depth.gain.setValueAtTime(0, t + 0.16); depth.gain.linearRampToValueAtTime(14, t + 0.5);
    vib.connect(depth); vib.start(t); all.push(vib);
    for (const [r, a] of [[1, 0.8], [2, 0.1 + P.cutoff * 0.2], [3, 0.03 + P.cutoff * 0.09]]) { const o = c.createOscillator(); o.frequency.value = f * r; depth.connect(o.detune); o.connect(gain(c, a)).connect(lp); o.start(t); all.push(o); tuned.push([o.frequency, r]); }
    const br = this.env(t, 0.5, 0.012, 0.05); br.gain.setTargetAtTime(0.07, t + 0.03, 0.05);
    const breath = this.noiseAt(t, Math.max(dur, 0.1) + hold + rel * 6), bp = biquad(c, 'bandpass', Math.min(12000, f * 2.2), 2.5); breath.connect(bp).connect(br).connect(lp); tuned.push([bp.frequency, 2.2]);
    g.setValueAtTime(0, t);
    lp.connect(amp).connect(out);
    const play = (at: number, vl: number, d: number, h: number) => {
      g.cancelScheduledValues(at); g.setTargetAtTime(vl * k, at, 0.016); g.setTargetAtTime(0, at + Math.max(d, 0.06) - 0.01 + h, rel);
      return at + Math.max(d, 0.06) + h + rel * 7;
    };
    const end = play(t, vel, dur, hold);
    for (const o of all) o.stop(end);
    this.sweep([lp], t, end - t, P.sweep);
    const v = this.melodic('flute', t, dur, hold, f, tuned, all, (at, vl, d, h) => { const e = play(at, vl, d, h); breath.stop(e); return e; });
    v.choke = (at) => { g.cancelScheduledValues(at); g.setTargetAtTime(0, at, 0.015); for (const o of all) o.stop(at + 0.12); breath.stop(at + 0.12); };
    return v;
  }
  /** pluck.wave stab: each note strikes the three-note chord of the key that starts on it */
  private stab(out: AudioNode, t: number, midi: number, vel: number, dur: number, P: Params, hold: number, chord: number[]): Voice {
    const c = this.ctx, f = mtof(midi), R = P.reso, k = trim('pluck', 'stab') / (1 + R * 1.2), tau = 0.035 + P.decay * 0.3, all: OscillatorNode[] = [], tuned: [AudioParam, number][] = [];
    const base = 260 * Math.pow(2, P.cutoff * 4.6), lps = [biquad(c, 'lowpass', base, -3 + R * 4), biquad(c, 'lowpass', base, 1 + R * 15)];
    for (const b of lps) { b.frequency.setValueAtTime(Math.min(15000, base * Math.pow(2, P.env * (2.2 + 1.6 * vel))), t); b.frequency.setTargetAtTime(base, t, 0.02 + P.decay * 0.16); }
    for (const semi of chord) for (const det of [-8, 9]) { const o = c.createOscillator(), r = Math.pow(2, semi / 12); o.type = 'sawtooth'; o.frequency.value = f * r; o.detune.value = det; o.connect(lps[0]); o.start(t); all.push(o); tuned.push([o.frequency, r]); }
    const amp = this.env(t, vel * k, 0.002, tau), end = t + tau * 6;
    lps[0].connect(lps[1]).connect(gain(c, 0.22)).connect(amp).connect(out);
    for (const o of all) o.stop(end);
    this.sweep(lps, t, end - t, P.sweep);
    return this.melodic('stab', t, dur, hold, f, tuned, all, (at, vl) => { amp.gain.cancelScheduledValues(at); amp.gain.setTargetAtTime(vl * k * 0.8, at, 0.012); amp.gain.setTargetAtTime(0, at + 0.04, tau); return at + tau * 7 + 0.05; });
  }

  /** pluck.wave cowbell: the drum machine's cowbell, tuned. Two square tones about a fifth apart through a narrow band, loud for an instant and then short */
  private cowbell(out: AudioNode, t: number, midi: number, vel: number, dur: number, P: Params, hold: number): Voice {
    const c = this.ctx, f = mtof(midi), k = trim('pluck', 'cowbell'), tau = 0.045 + P.decay * 0.3, all: OscillatorNode[] = [], tuned: [AudioParam, number][] = [];
    const centre = 1.25 * Math.pow(2, (P.cutoff - 0.5) * 2.4), bp = biquad(c, 'bandpass', Math.min(12000, f * centre), 1), mix = gain(c, 0.5), end = t + tau * 7;
    for (const r of [1, 1.49]) { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f * r; o.connect(mix); o.start(t); o.stop(end); all.push(o); tuned.push([o.frequency, r]); }
    const amp = c.createGain(), g = amp.gain;
    g.setValueAtTime(0, t); g.linearRampToValueAtTime(vel * k, t + 0.001); g.setTargetAtTime(vel * k * 0.45, t + 0.001, 0.012); g.setTargetAtTime(0, t + 0.04, tau);
    mix.connect(bp).connect(amp).connect(out);
    this.sweep([bp], t, end - t, P.sweep);
    return this.melodic('cowbell', t, dur, hold, f, tuned, all, (at, vl) => { g.cancelScheduledValues(at); g.setTargetAtTime(vl * k * 0.5, at, 0.012); g.setTargetAtTime(0, at + 0.04, tau); return at + tau * 7 + 0.05; });
  }

  /** slide pitches from one note to the next in equal steps of pitch, about as fast as the old bass machines did */
  private glide(ps: [AudioParam, number][], t: number, from: number, to: number, dur: number, time = 0.075): number {
    for (const [p, k] of ps) { p.setValueAtTime(from * k, t); p.exponentialRampToValueAtTime(to * k, t + Math.min(time, dur * 0.6)); }
    return to;
  }

  /** pluck.wave saw: two saws and a quiet octave below through a steep filter, one note at a time */
  private lead(out: AudioNode, t: number, midi: number, vel: number, dur: number, P: Params, hold: number): Voice {
    const c = this.ctx, f = mtof(midi), R = P.reso;
    const o1 = c.createOscillator(), o2 = c.createOscillator(), o3 = c.createOscillator();
    o1.type = o2.type = 'sawtooth'; o3.type = 'square';
    o1.frequency.value = o2.frequency.value = f; o3.frequency.value = f / 2;
    o1.detune.value = 8; o2.detune.value = -7;
    const all = [o1, o2, o3];
    const base = 160 * Math.pow(2, P.cutoff * 5.2), ftau = 0.03 + P.decay * 0.25;
    const lps = [biquad(c, 'lowpass', base, -3 + R * 4), biquad(c, 'lowpass', base, 1.5 + R * 17)];
    const open = (at: number, v: number) => { for (const b of lps) b.frequency.setValueAtTime(Math.min(base * Math.pow(2, P.env * (2.4 + 1.6 * v)), 15000), at); for (const b of lps) b.frequency.setTargetAtTime(base, at, ftau); };
    open(t, vel);
    const amp = c.createGain(), g = amp.gain, tau = 0.07 + P.decay * 0.7;
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(vel, t + 0.004);
    o1.connect(lps[0]); o2.connect(lps[0]); o3.connect(gain(c, 0.3)).connect(lps[0]);
    lps[0].connect(lps[1]).connect(gain(c, 0.42 / (1 + R * 1.2))).connect(amp).connect(out);
    for (const o of all) o.start(t);
    let cur = f;
    const v: Voice = {
      wave: 'saw', t0: t, until: 0,
      next: (at, m, vl, d2, h) => {
        cur = this.glide([[o1.frequency, 1], [o2.frequency, 1], [o3.frequency, 0.5]], at, cur, mtof(m), d2);
        g.cancelScheduledValues(at);
        g.setTargetAtTime(vl * 0.9, at, 0.012);
        finish(at, at + 0.05, d2, h);
      },
      choke: (at) => { g.cancelScheduledValues(at); g.setTargetAtTime(0, at, 0.02); for (const o of all) o.stop(at + 0.2); },
    };
    const finish = (at: number, fall: number, d: number, h: number) => {
      g.setTargetAtTime(0, Math.max(fall, at + d * 0.5), tau);
      const end = at + d + h + tau * 6;
      for (const o of all) o.stop(end);
      this.sweep(lps, at, end - at, P.sweep);
      v.t0 = at; v.until = h ? at + d + h : 0;
    };
    finish(t, t + 0.004, dur, hold);
    return v;
  }

  private pad(d: Deck, t: number, notes: number[], root: number, vel: number, dur: number, stab: boolean) {
    if (d.prog!.params.pad.drive > 0) t -= this.driveLag;
    const c = this.ctx, P = d.prog!.params.pad, out = this.tap(d.ch.pad.entry, t);
    const base = 260 * Math.pow(2, P.cutoff * 5);
    const lp = biquad(c, 'lowpass', base, (stab ? 2 : 0.9) + P.reso * 15);
    const attack = P.wave === 'strings' ? (stab ? 0.045 : Math.min(2, dur * 0.4)) : P.wave === 'choir' ? (stab ? 0.03 : Math.min(1.6, dur * 0.35)) : stab ? 0.006 : Math.min(1.4, dur * 0.3);
    const rel = stab ? 0.07 + P.decay * 0.45 : 0.4 + P.decay * 2.4;
    const end = stab ? t + attack + rel * 7 : t + dur + rel * 5;
    const amp = c.createGain();
    const peak = (vel * (stab ? 1.1 : 0.6)) / (1 + P.reso * 1.1);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(peak, t + attack);
    if (stab) amp.gain.setTargetAtTime(0, t + attack, rel);
    else { amp.gain.setTargetAtTime(peak * 0.8, t + attack, dur * 0.4); amp.gain.setTargetAtTime(0, t + dur, rel); }
    if (stab) {
      lp.frequency.setValueAtTime(Math.min(base * (1 + 4.4 * P.env), 16000), t);
      lp.frequency.setTargetAtTime(base, t, 0.06 + P.decay * 0.2);
    } else {
      const lfo = c.createOscillator(); lfo.frequency.value = 0.09 + this.rnd() * 0.05;
      const la = gain(c, base * 0.9 * P.env);
      lfo.connect(la).connect(lp.frequency);
      lfo.start(t); lfo.stop(end);
    }
    this.sweep([lp], t, end - t, P.sweep);
    lp.connect(amp).connect(out);
    const per = 1 / Math.sqrt(notes.length * 2.2);
    if (P.wave !== 'saw' && P.wave !== 'fm') this.padTone(P.wave, lp, t, end, notes, per * trim('pad', P.wave));
    else notes.forEach((m, i) => {
      const f = mtof(m);
      const pan = c.createStereoPanner();
      pan.pan.value = notes.length > 1 ? ((i / (notes.length - 1)) * 2 - 1) * 0.55 : 0;
      pan.connect(lp);
      if (P.wave === 'fm') {
        const car = c.createOscillator(); car.frequency.value = f;
        const mod = c.createOscillator(); mod.frequency.value = f;
        const idx = c.createGain();
        idx.gain.setValueAtTime(f * 1.6, t);
        idx.gain.setTargetAtTime(f * 0.25, t, stab ? 0.08 : 0.5);
        mod.connect(idx).connect(car.frequency);
        const cg = gain(c, per * 1.1);
        car.connect(cg).connect(pan);
        for (const o of [car, mod]) { o.start(t); o.stop(end); }
      } else {
        for (const det of [-9, 8]) {
          const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det + (this.rnd() - 0.5) * 4;
          o.connect(gain(c, per * 0.95)).connect(pan);
          o.start(t); o.stop(end);
        }
      }
    });
    const r = c.createOscillator(); r.type = 'triangle'; r.frequency.value = mtof(root);
    r.connect(gain(c, 0.3)).connect(lp);
    r.start(t); r.stop(end);
  }

  /** pad.wave organ: pipes with a little chorus.  strings: many bows, slow and wide.  choir: voices singing 'ah'.  super: a wall of saws */
  private padTone(wave: string, lp: BiquadFilterNode, t: number, end: number, notes: number[], per: number) {
    const c = this.ctx;
    const side = (p: number) => { const n = c.createStereoPanner(); n.pan.value = p; n.connect(lp); return n; };
    const spread = wave === 'organ' ? 0.3 : wave === 'choir' ? 0.6 : 0.85, L = side(-spread), C = side(0), Rr = side(spread);
    let to: AudioNode[] = [L, C, Rr];
    if (wave === 'choir') {
      // three resonances of a mouth saying 'ah', on each side
      to = [L, Rr].map((s, k) => { const m = gain(c, 1); for (const [f, q, a] of [[720, 6, 1], [1120, 8, 0.7], [2550, 9, 0.35]]) m.connect(biquad(c, 'bandpass', f * (k ? 1.05 : 0.97), q)).connect(gain(c, a)).connect(s); m.connect(gain(c, 0.1)).connect(s); return m; });
    }
    const dets = wave === 'organ' ? [-3, 4] : wave === 'strings' ? [-13, 2, 12] : wave === 'choir' ? [-8, 7] : [-21, -10, 1, 11, 22];
    let vib: GainNode | null = null;
    if (wave === 'strings' || wave === 'choir') { const o = c.createOscillator(); o.frequency.value = 4.9 + this.rnd() * 0.6; vib = gain(c, 0); vib.gain.setValueAtTime(0, t); vib.gain.linearRampToValueAtTime(wave === 'choir' ? 11 : 7, t + 0.9); o.connect(vib); o.start(t); o.stop(end); }
    for (const [i, m] of notes.entries()) for (const [k, det] of dets.entries()) {
      const o = c.createOscillator();
      if (wave === 'organ') o.setPeriodicWave(this.harmonics('pipes', [1, 0.6, 0.42, 0.3, 0, 0.2, 0, 0.14])); else o.type = 'sawtooth';
      o.frequency.value = mtof(m); o.detune.value = det + (this.rnd() - 0.5) * 4;
      vib?.connect(o.detune);
      o.connect(gain(c, per)).connect(to[(i + k) % to.length]);
      o.start(t); o.stop(end);
    }
  }

  private ksBuffer(midi: number, bright: number, decay: number) {
    const key = `${midi}|${Math.round(bright * 5)}|${Math.round(decay * 5)}`;
    let v = this.ks.get(key);
    if (v) return v;
    const c = this.ctx, sr = c.sampleRate, f = mtof(midi);
    const N = Math.max(2, Math.floor(sr / f - 0.5));
    const t60 = 0.6 + decay * 3;
    const len = Math.floor(sr * Math.min(4, t60 + 0.3));
    const buf = c.createBuffer(1, len, sr);
    const y = buf.getChannelData(0);
    const a = 0.2 + bright * 0.75;
    // a string is made once and kept, so it must not use up numbers that later decisions in this bar rely on
    const rnd = this.seed === null ? this.rnd : seeded(mixSeed(this.seed, midi * 64 + Math.round(bright * 5) * 8 + Math.round(decay * 5)));
    let lpv = 0, mean = 0;
    for (let i = 0; i < N; i++) { lpv += a * (rnd() * 2 - 1 - lpv); y[i] = lpv; mean += lpv; }
    mean /= N;
    for (let i = 0; i < N; i++) y[i] -= mean;
    const g = Math.pow(10, -3 / (t60 * f));
    for (let i = N; i < len; i++) y[i] = g * 0.5 * (y[i - N] + (i - N - 1 >= 0 ? y[i - N - 1] : 0));
    let pk = 0;
    for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(y[i]));
    if (pk > 0) for (let i = 0; i < len; i++) y[i] *= 0.9 / pk;
    v = { buf, rate: f / (sr / (N + 0.5)) };
    this.ks.set(key, v);
    return v;
  }

  /** Karplus–Strong plucked string */
  private pluck(out: AudioNode, t: number, midi: number, vel: number, dur: number, P: Params, hold: number): Voice {
    const c = this.ctx;
    const { buf, rate } = this.ksBuffer(midi, P.cutoff, P.decay);
    const s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
    const g = gain(c, vel * 2.1), lp = biquad(c, 'lowpass', 1200 * Math.pow(2, P.cutoff * 3.5), 0.8);
    this.sweep([lp], t, buf.duration, P.sweep);
    s.connect(lp).connect(g).connect(out);
    s.start(t);
    let cur = mtof(midi);
    const k = rate / cur;
    const v: Voice = {
      wave: P.wave, t0: t, until: hold ? t + dur + hold : 0,
      // the string is already ringing down, so a note reached by sliding gets a small push to stay audible
      next: (at, m, vl, d2, h) => { cur = this.glide([[s.playbackRate, k]], at, cur, mtof(m), d2); g.gain.setTargetAtTime(vl * 3, at, 0.03); v.t0 = at; v.until = h ? at + d2 + h : 0; },
    };
    return v;
  }

  /** two-operator FM bell */
  private bell(out: AudioNode, t: number, midi: number, vel: number, dur: number, P: Params, hold: number): Voice {
    const c = this.ctx, f = mtof(midi);
    const tau = 0.25 + P.decay * 1.3;
    const car = c.createOscillator(); car.frequency.value = f;
    const mod = c.createOscillator(); mod.frequency.value = f * 3.5;
    const idx = c.createGain();
    const bright = P.sweep > 0 ? Math.pow(2, sweepCents(this.stepAt(t), P.sweep) / 1800) : 1;
    idx.gain.setValueAtTime(f * (1 + P.cutoff * 3) * bright, t);
    idx.gain.setTargetAtTime(f * 0.1, t, tau * 0.35);
    mod.connect(idx).connect(car.frequency);
    const g = this.env(t, vel * 0.42, 0.002, tau);
    car.connect(g).connect(out);
    const sh = c.createOscillator(); sh.frequency.value = f * 4.007;
    const sg = this.env(t, vel * 0.07, 0.002, tau * 0.3);
    sh.connect(sg).connect(out);
    const end = t + tau * 7;
    for (const o of [car, mod, sh]) { o.start(t); o.stop(end); }
    let cur = f;
    const v: Voice = {
      wave: 'bell', t0: t, until: hold ? t + dur + hold : 0,
      next: (at, m, vl, d2, h) => {
        cur = this.glide([[car.frequency, 1], [mod.frequency, 3.5], [sh.frequency, 4.007]], at, cur, mtof(m), d2);
        g.gain.setTargetAtTime(vl * 0.34, at, 0.015); g.gain.setTargetAtTime(0, at + 0.05, tau);
        for (const o of [car, mod, sh]) o.stop(at + tau * 7);
        v.t0 = at; v.until = h ? at + d2 + h : 0;
      },
    };
    return v;
  }

  /** generative ambient texture: random walk on the scale, long swelling sines */
  private airNote(d: Deck, t: number, p: Program) {
    const c = this.ctx, P = p.params.air, out = this.tap(d.ch.air.entry, t);
    const len = p.scale.length;
    const stepOpts = [-2, -1, -1, 1, 1, 2, 0, 3, -3];
    d.walk += stepOpts[Math.floor(this.rnd() * stepOpts.length)];
    if (d.walk < 0) d.walk = 1;
    if (d.walk > len * 2 + 1) d.walk = len * 2 - 1;
    const midi = pitchToMidi(p, 'air', { deg: d.walk });
    const f = mtof(midi);
    const attack = 1.2 + this.rnd() * 2;
    const hold = 0.4 + this.rnd() * 1.2;
    const rel = 1.4 + P.decay * 3;
    const end = t + attack + hold + rel * 5;
    const pan = c.createStereoPanner(); pan.pan.value = (this.rnd() * 2 - 1) * 0.75;
    const amp = c.createGain();
    const peak = 0.12 + this.rnd() * 0.05;
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(peak, t + attack);
    amp.gain.setTargetAtTime(0, t + attack + hold, rel);
    const o1 = c.createOscillator(); o1.frequency.value = f;
    const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 2; o2.detune.value = 6;
    const vib = c.createOscillator(); vib.frequency.value = 4 + this.rnd();
    const va = gain(c, 3);
    vib.connect(va).connect(o1.detune);
    o1.connect(amp);
    o2.connect(gain(c, 0.12 + P.cutoff * 0.2)).connect(amp);
    amp.connect(pan).connect(out);
    for (const o of [o1, o2, vib]) { o.start(t); o.stop(end); }
    this.hit(d, 'air', t);
    this.onNote?.({ deck: d.idx, track: 'air', time: t, dur: attack + hold, vel: 0.5, midi, open: false, slide: false });
  }

  private dropCut(t: number, barDur: number) {
    const c = this.ctx, f = this.dropHp.frequency;
    holdParam(f, t);
    f.setValueAtTime(20, t);
    f.exponentialRampToValueAtTime(420, t + 0.12);
    const n = this.noiseAt(t, barDur);
    const bp = biquad(c, 'bandpass', 300, 1.8);
    bp.frequency.setValueAtTime(300, t);
    bp.frequency.exponentialRampToValueAtTime(7000, t + barDur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + barDur * 0.97);
    g.gain.linearRampToValueAtTime(0, t + barDur);
    const out = this.tap(this.mixIn, t), wet = this.tap(this.revIn, t);
    n.connect(bp).connect(g);
    g.connect(out);
    g.connect(gain(c, 0.4)).connect(wet);
  }
  private dropSlam(t: number) {
    const c = this.ctx, f = this.dropHp.frequency;
    holdParam(f, t);
    f.setValueAtTime(20, t);
    const n = this.noiseAt(t, 3);
    const g = this.env(t, 0.22, 0.001, 0.45);
    const out = this.tap(this.mixIn, t), wet = this.tap(this.revIn, t);
    n.connect(biquad(c, 'highpass', 3800)).connect(g);
    g.connect(out);
    g.connect(gain(c, 0.5)).connect(wet);
  }
}

const NEW_BASS = new Set(['808', 'growl', 'saw', 'organ', 'log']);
/** brings each newer sound to the loudness of its track's first one (measured with an ear-weighted meter at default settings) */
const TRIM: Record<string, number> = {
  'kick.808': 0.8, 'kick.punch': 1.1, 'kick.dusty': 1.05, 'snare.crack': 1.5, 'snare.fat': 1.15, 'snare.808': 1.7, 'snare.dusty': 1.85,
  'hat.tight': 1.1, 'hat.dusty': 1, 'perc.shaker': 1.2, 'perc.conga': 0.85, 'perc.clave': 0.8,
  'bass.808': 1, 'bass.growl': 1, 'bass.saw': 1.45, 'bass.organ': 1.45, 'bass.log': 1.1,
  'pad.organ': 0.5, 'pad.strings': 0.8, 'pad.choir': 2, 'pad.super': 0.6, 'pluck.keys': 0.7, 'pluck.piano': 0.76, 'pluck.flute': 0.72, 'pluck.stab': 2.3, 'pluck.cowbell': 2.3,
};
const trim = (tr: TrackName, wave: string) => TRIM[`${tr}.${wave}`] ?? 1;
const wobbles = (P: Params) => P.wobble.some((v) => v > 0);
/** where a wobbling filter opens to: cutoff is the floor, env how many octaves above it (up to 6.4) */
const wobbleTop = (base: number, P: Params) => Math.max(base, Math.min(13000, base * Math.pow(2, P.env * 6.4)));
/** one opening, 0–1: up in the first third, so it speaks early like a mouth, then slowly closed again */
const wobbleShape = (x: number) => { const p = x - Math.floor(x); return p < 0.32 ? 0.5 - 0.5 * Math.cos((Math.PI * p) / 0.32) : 0.5 + 0.5 * Math.cos((Math.PI * (p - 0.32)) / 0.68); };
/** semitones from a note to the chord of the key that is built on it; a note outside the key gets its fifth and octave */
function triadOver(p: Program, midi: number): number[] {
  const base = trackBase(p.root, 'pluck'), n = p.scale.length, oct = Math.floor((midi - base) / 12), i = p.scale.indexOf(midi - base - 12 * oct);
  return i < 0 ? [0, 7, 12] : [0, 2, 4].map((k) => degToMidi(p.scale, base, i + oct * n + k) - midi);
}

const revCache = new WeakMap<Bar, Bar>();
function reversed(b: Bar): Bar {
  let r = revCache.get(b);
  if (!r) {
    r = { n: b.n, ids: b.ids, events: b.events.map((e) => { const len = Math.min(e.len, b.n - e.i); return { ...e, len, i: b.n - e.i - len }; }) };
    revCache.set(b, r);
  }
  return r;
}
const flatCache = new WeakMap<Bar[], Bar>();
/** all bars of a line glued into one sequence of 16th steps (for polymeter) */
function flatten(bars: Bar[]): Bar {
  let f = flatCache.get(bars);
  if (!f) {
    const events: Ev[] = [];
    let off = 0;
    for (const b of bars) {
      for (const e of b.events) events.push({ ...e, i: off + e.i });
      off += b.n;
    }
    f = { n: Math.max(1, off), events, ids: [] };
    flatCache.set(bars, f);
  }
  return f;
}
/** the low note a kick settles on */
const kickTone = (P: Params) => 44 + (P.cutoff - 0.5) * 24;
function xfGain(x: number, deck: number) { return deck === 0 ? Math.cos((x * Math.PI) / 2) : Math.sin((x * Math.PI) / 2); }
function holdParam(p: AudioParam, t: number) {
  const a = p as AudioParam & { cancelAndHoldAtTime?: (t: number) => AudioParam };
  if (a.cancelAndHoldAtTime) a.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t);
}

function makeIR(c: BaseAudioContext, dur: number, rnd: () => number): AudioBuffer {
  const sr = c.sampleRate, len = Math.floor(sr * dur);
  const buf = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lpv = 0;
    const pre = Math.floor(sr * 0.014);
    for (let i = pre; i < len; i++) {
      const x = (i - pre) / (len - pre);
      const env = Math.pow(1 - x, 1.6) * Math.exp(-x * 4.2);
      const a = 0.85 - 0.72 * x; // darker as the tail decays
      lpv += a * (rnd() * 2 - 1 - lpv);
      d[i] = lpv * env;
    }
    for (let k = 0; k < 14; k++) { // sparse early reflections
      const i = pre + Math.floor(rnd() * sr * 0.08);
      d[i] += (rnd() * 2 - 1) * 0.6 * (1 - k / 14);
    }
  }
  return buf;
}

function makeCrackle(c: BaseAudioContext, rnd: () => number): AudioBuffer {
  const sr = c.sampleRate, len = sr * 4;
  const buf = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lpv = 0;
    for (let i = 0; i < len; i++) { lpv += 0.08 * (rnd() * 2 - 1 - lpv); d[i] = lpv * 0.05; }
    const pops = 40 + Math.floor(rnd() * 20);
    for (let k = 0; k < pops; k++) {
      const at = Math.floor(rnd() * (len - 200));
      const amp = Math.pow(rnd(), 2.5) * 0.7 + 0.04;
      const sign = rnd() < 0.5 ? -1 : 1;
      for (let j = 0; j < 60; j++) d[at + j] += sign * amp * Math.exp(-j / 6) * (j % 2 ? -0.6 : 1);
    }
  }
  return buf;
}
