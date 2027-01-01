// Audio engine: every sound is synthesised with the Web Audio API (no samples).
//
// Graph
//   voices → track channel (gain → pan → mute) ─┬─ deck bus ──────────┐
//                                               ├─ deck reverb send ──┼→ convolution reverb (generated IR) ─┐
//                                               └─ deck delay send ───┼→ ping-pong delay (tempo-synced) ────┤
//   deck bus / sends carry the crossfader gain (equal power)          ↓                                    ↓
//   mix → master HP/LP (DJ filter) → drop HP → glue compressor → limiter → soft clipper → analyser → out (+ recorder)
//
// Scheduling: a look-ahead scheduler walks a 16th-note grid on AudioContext time; every event is placed with
// start(time) / setValueAtTime(time), so timing is sample accurate however late the timer callback fires.
import { TRACKS, type TrackName, type Program, type Params, type Bar, type Ev, pitchToMidi, chordMidis, arpNotes } from './lang';

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export type VisEvent =
  | { time: number; kind: 'step'; step: number }
  | { time: number; kind: 'hit'; deck: number; track: TrackName }
  | { time: number; kind: 'applied'; deck: number }
  | { time: number; kind: 'mix'; xf: number; tempo: number; done: boolean }
  | { time: number; kind: 'drop'; phase: 'cut' | 'slam' };

interface Channel { input: GainNode; pan: StereoPannerNode; mute: GainNode; rev: GainNode; dly: GainNode }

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
  openHat: GainNode | null = null;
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
      const input = gain(c, 0.5);
      const pan = c.createStereoPanner();
      const mute = gain(c, 1);
      const rev = gain(c, 0);
      const dly = gain(c, 0);
      input.connect(pan).connect(mute).connect(this.dry);
      mute.connect(rev).connect(revPre);
      mute.connect(dly).connect(dlyPre);
      this.ch[t] = { input, pan, mute, rev, dly };
    }
    // wind bed for the air layer: looping noise through a slowly wandering band-pass
    const src = c.createBufferSource();
    src.buffer = e.noise; src.loop = true; src.playbackRate.value = 0.7 + idx * 0.13;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 1.6;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.043 + idx * 0.017;
    const lfoAmt = gain(c, 380);
    lfo.connect(lfoAmt).connect(bp.frequency);
    this.wind = gain(c, 0);
    src.connect(bp).connect(this.wind).connect(this.ch.air.input);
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
  samples: (AudioBuffer | null)[] = [null, null];
  /** EQ values per deck and band (-1 … 1) and kills, kept so they can be re-applied */
  eqVal = [[0, 0, 0], [0, 0, 0]];
  kills = [[false, false, false], [false, false, false]];
  /** live-looper bus: recorded audio loops play into the master mix through this node */
  readonly loopIn: GainNode;
  /** the master signal after the limiter, for resampling the whole mix into a loop */
  readonly masterTap: AudioNode;
  /** metronome / count-in clicks go straight to the speakers, never into recordings or loops */
  readonly clickOut: GainNode;
  /** a new program waits for a bar whose number is a multiple of this (1, 2, 4 or 8 bars) */
  launchBars = 1;
  metronome = false;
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
  private mix: { start: number; steps: number; x0: number; x1: number; t0: number; t1: number } | null = null;
  private ks = new Map<string, { buf: AudioBuffer; rate: number }>();
  private driveCurve: Float32Array<ArrayBuffer>;

  constructor(ctx: BaseAudioContext) {
    this.ctx = ctx;
    const c = ctx, sr = c.sampleRate;

    this.noise = c.createBuffer(1, sr * 2, sr);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.crackle = makeCrackle(c);

    this.driveCurve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; this.driveCurve[i] = Math.tanh(x * 1.6) / Math.tanh(1.6); }

    // ---- master chain ----
    this.mixIn = gain(c, 0.8);
    this.hp = biquad(c, 'highpass', 20);
    this.lp = biquad(c, 'lowpass', 20000);
    this.dropHp = biquad(c, 'highpass', 20, 0.9);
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
    conv.buffer = makeIR(c, 3.6);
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
    if (this.running) deck.pending = p;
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
    deck.prog = p;
    deck.pending = null;
    this.applyParams(deck, this.ctx.currentTime);
  }
  setTempo(bpm: number) {
    this.tempo = Math.max(60, Math.min(160, bpm));
    this.setDelayTimes(this.ctx.currentTime);
  }
  /** equal-power crossfade, 0 = deck A, 1 = deck B. A manual move cancels a running auto-mix. */
  setXf(x: number) {
    this.mix = null;
    this.xf = Math.max(0, Math.min(1, x));
    const now = this.ctx.currentTime;
    this.decks.forEach((d, i) => {
      const g = xfGain(this.xf, i);
      for (const n of [d.bus, d.revBus, d.dlyBus]) { holdParam(n.gain, now); n.gain.setTargetAtTime(g, now, 0.015); }
    });
  }
  /** crossfade to `to` over `bars` bars starting at the next bar line; tempo glides to the target deck's tempo */
  autoMix(to: number, bars = 8) {
    const target = this.decks[to].pending ?? this.decks[to].prog;
    const startStep = this.running ? (Math.floor(this.step / 16) + 1) * 16 : 0;
    this.mix = { start: startStep, steps: bars * 16, x0: this.xf, x1: to, t0: this.tempo, t1: target?.tempo ?? this.tempo };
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
    if (!this.running || this.dropBar >= 0) return false;
    this.dropBar = Math.floor(this.step / 16) + 1;
    return true;
  }
  setMute(t: TrackName, on: boolean, at?: number) { if (on) this.mutes.add(t); else this.mutes.delete(t); this.updateMutes(at); }
  setSolo(t: TrackName, on: boolean, at?: number) { if (on) this.solos.add(t); else this.solos.delete(t); this.updateMutes(at); }
  /** run `fn(time)` on the next bar line (immediately when stopped) */
  onNextBar(fn: (t: number) => void) {
    if (this.running) this.atBar.push(fn); else fn(this.ctx.currentTime);
  }
  /** audio time of the start of a future 16th step, assuming the tempo stays where it is */
  stepTime(step: number) { return this.nextTime + (step - this.step) * (15 / this.tempo); }
  /** fractional step position at an audio time */
  stepAt(time: number) { return this.step + (time - this.nextTime) / (15 / this.tempo); }
  /** a metronome click: accented on the downbeat */
  click(t: number, accent: boolean) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.value = accent ? 1760 : 1175;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(accent ? 0.9 : 0.5, t + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.05);
    o.connect(g).connect(this.clickOut);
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
    for (const d of this.decks) this.applyParams(d, this.ctx.currentTime);
    this.step = 0;
    this.nextTime = at ?? this.ctx.currentTime + 0.08;
    this.dropBar = -1;
    this.atBar = [];
    this.running = true;
  }
  stop() {
    this.running = false;
    this.mix = null;
    this.dropBar = -1;
    const now = this.ctx.currentTime;
    this.dropHp.frequency.cancelScheduledValues(now);
    this.dropHp.frequency.setTargetAtTime(20, now, 0.02);
    for (const d of this.decks) d.openHat = null;
    this.events = [];
  }

  // ---------------- scheduler ----------------
  /** schedule every 16th step that starts before `horizon` (AudioContext seconds) */
  schedule(horizon: number) {
    const now = this.ctx.currentTime;
    // came back from a long stall (sleep, suspended tab): jump forward by whole bars instead of firing a burst
    if (this.running && now - this.nextTime > 1) {
      const sd = 15 / this.tempo;
      const skip = Math.ceil((now - this.nextTime) / sd / 16) * 16;
      this.step += skip;
      this.nextTime += skip * sd;
    }
    while (this.running && this.nextTime < horizon) {
      const t = this.nextTime;
      const s = this.step % 16, bar = Math.floor(this.step / 16);
      if (this.mix) this.mixStep(t);
      const sd = 15 / this.tempo;
      if (s === 0) this.barStart(bar, t, sd);
      if (t >= now - 0.02) {
        for (const d of this.decks) this.playDeck(d, bar, s, t, sd);
        if (this.metronome && s % 4 === 0) this.click(t, s === 0);
        this.events.push({ time: t, kind: 'step', step: this.step });
        this.onStep?.(this.step, t, sd);
      }
      this.nextTime += sd;
      this.step++;
    }
  }

  private barStart(bar: number, t: number, sd: number) {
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
    }
    const air = p.tracks.air;
    d.wind.gain.setTargetAtTime(air && air.type === 'air' ? air.density * 0.05 : 0, t, 0.8);
    d.vinyl.gain.setTargetAtTime(p.vinyl * 0.5, t, 0.2);
  }

  /** play one track's notes for the steps the scheduler has already passed since `from`, using program `p`.
   *  Used when a recorded loop is written just after its first repeat has started: without this the
   *  first downbeat of the new loop would be missing. */
  fillGap(deck: number, tr: TrackName, p: Program, from: number) {
    if (!this.running) return;
    const d = this.decks[deck], sd = 15 / this.tempo;
    for (let k = Math.max(0, Math.ceil(this.stepAt(from) - 1e-6)); k < this.step; k++) {
      this.playDeck(d, Math.floor(k / 16), k % 16, this.stepTime(k), sd, tr, p);
    }
  }

  private playDeck(d: Deck, bar: number, s: number, t: number, sd: number, only?: TrackName, prog?: Program) {
    const p = prog ?? d.prog;
    if (!p) return;
    const sw = p.swing * sd;
    const at = (pos16: number) => {
      const st = Math.floor(pos16 + 1e-6);
      const frac = pos16 - st;
      return t + frac * sd + (frac < 1e-6 && st % 2 === 1 ? sw : 0);
    };
    const each = (b: Bar, fn: (time: number, ev: Ev, dur: number) => void) => {
      for (const ev of b.events) {
        const pos = (ev.i * 16) / b.n;
        if (Math.floor(pos + 1e-6) !== s) continue;
        if (ev.prob < 1 && Math.random() > ev.prob) continue;
        fn(at(pos), ev, ((ev.len * 16) / b.n) * sd);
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

    for (const tr of TRACKS) {
      if (only && tr !== only) continue;
      const tp = p.tracks[tr];
      if (!tp) continue;
      if (tp.type === 'steps') {
        const P = p.params[tr];
        const melodic = tr === 'bass' || tr === 'pluck';
        const play = (time: number, ev: Ev, dur: number) => {
          if (P.thin > 0 && Math.random() < P.thin) return;
          let pitch = ev.pitch ?? { deg: 0 };
          if (melodic && P.vary > 0 && pitch.deg !== undefined && Math.random() < P.vary) {
            const moves = [-2, -1, 1, 2, p.scale.length];
            pitch = { ...pitch, deg: pitch.deg + moves[Math.floor(Math.random() * moves.length)] };
          }
          const midi = melodic ? pitchToMidi(p, tr, pitch) : 60;
          this.trigger(d, tr, time, ev.vel, dur, midi, ev.open);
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
            if (ev.prob < 1 && Math.random() > ev.prob) continue;
            play(at(s), ev, ev.len * sd);
          }
          if (P.vary > 0 && !melodic && !flat.events.some((e) => e.i === pos) && Math.random() < P.vary * 0.25) play(at(s), { i: 0, len: 1, vel: 0.3, prob: 1, open: false }, sd);
          continue;
        }
        b = tp.bars[bar % tp.bars.length];
        if (P.rev > 0 && (bar + 1) % P.rev === 0) b = reversed(b);
        let any = false;
        each(b, (time, ev, dur) => { any = true; play(time, ev, dur); });
        // drum variation: occasional soft ghost notes on empty 16ths
        if (P.vary > 0 && !melodic && !any && Math.random() < P.vary * 0.25) {
          const pos = (s * b.n) / 16;
          if (!b.events.some((e) => Math.abs(e.i - pos) < 0.5)) play(at(s), { i: 0, len: 1, vel: 0.3, prob: 1, open: false }, sd);
        }
      } else if (tp.type === 'chords') {
        const ch = tp.chords[Math.floor(bar / tp.every) % tp.chords.length];
        if (ch.rest) continue;
        const cm = chordMidis(p, ch);
        if (tp.hits) {
          each(tp.hits[bar % tp.hits.length], (time, ev, dur) => { this.pad(d, time, cm.notes, cm.root, ev.vel, dur, true); this.hit(d, 'pad', time); });
        } else if (s === 0 && bar % tp.every === 0) {
          this.pad(d, t, cm.notes, cm.root, 0.8, tp.every * 16 * sd, false);
          this.hit(d, 'pad', t);
        }
      } else if (tp.type === 'arp') {
        const seq = arpNotes(p, chordAt(), tp.mode, tp.octaves);
        for (let k = 0; k < tp.rate; k++) {
          const pos = (k * 16) / tp.rate;
          if (Math.floor(pos + 1e-6) !== s) continue;
          const n = tp.mode === 'random' ? seq[Math.floor(Math.random() * seq.length)] : seq[(bar * tp.rate + k) % seq.length];
          this.trigger(d, 'pluck', at(pos), k % 4 === 0 ? 0.85 : 0.65, (16 / tp.rate) * sd, n, false);
        }
      } else if (tp.type === 'air') {
        if (s % 4 === 0 && Math.random() < tp.density * 0.55) this.airNote(d, t + Math.random() * sd * 2, p);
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

  private hit(d: Deck, track: TrackName, time: number) { this.events.push({ time, kind: 'hit', deck: d.idx, track }); }

  private trigger(d: Deck, tr: TrackName, t: number, vel: number, dur: number, midi: number, open: boolean) {
    const out = d.ch[tr].input, P = d.prog!.params[tr];
    switch (tr) {
      case 'kick': this.kick(out, t, vel, P); break;
      case 'snare': this.snare(out, t, vel, P); break;
      case 'clap': this.clap(out, t, vel, P); break;
      case 'hat': this.hat(d, out, t, vel, P, open); break;
      case 'bass': this.bass(out, t, midi, vel, dur, P); break;
      case 'pluck': if (P.wave === 'bell') this.bell(out, t, midi, vel, P); else this.pluck(out, t, midi, vel, P); break;
      case 's1': case 's2': this.sample(out, this.samples[tr === 's1' ? 0 : 1], t, vel, P, midi); break;
    }
    this.hit(d, tr, t);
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
    s.start(t, Math.random() * 1.5);
    s.stop(t + dur);
    return s;
  }

  private kick(out: AudioNode, t: number, vel: number, P: Params) {
    const c = this.ctx;
    const f0 = 44 + (P.cutoff - 0.5) * 24;
    const tau = 0.07 + P.decay * 0.2;
    const o = c.createOscillator();
    o.frequency.setValueAtTime(f0 * 3.8, t);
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
    const c = this.ctx;
    const tau = open ? 0.1 + P.decay * 0.35 : 0.014 + P.decay * 0.05;
    if (d.openHat) { // closing hat chokes a ringing open hat
      holdParam(d.openHat.gain, t);
      d.openHat.gain.setTargetAtTime(0, t, 0.006);
      d.openHat = null;
    }
    const end = t + tau * 7 + 0.02;
    const mix = gain(c, 0.7);
    for (const f of [205.3, 304.4, 369.6, 522.7, 540, 800]) { // 808-style metallic square cluster
      const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f * 1.02;
      o.connect(mix); o.start(t); o.stop(end);
    }
    const n = this.noiseAt(t, end - t);
    n.connect(gain(c, 0.9)).connect(mix);
    const g = this.env(t, vel * 1.6, 0.001, tau);
    mix.connect(biquad(c, 'bandpass', 8000 + P.cutoff * 4000, 0.8)).connect(biquad(c, 'highpass', 6500)).connect(g).connect(out);
    if (open) d.openHat = g;
  }

  private bass(out: AudioNode, t: number, midi: number, vel: number, dur: number, P: Params) {
    const c = this.ctx;
    const f = mtof(midi);
    dur = Math.max(dur, 0.07);
    const sub = c.createOscillator(); sub.frequency.value = f;
    const saw = c.createOscillator(); saw.type = 'sawtooth'; saw.frequency.value = f; saw.detune.value = 5;
    const saw2 = c.createOscillator(); saw2.type = 'sawtooth'; saw2.frequency.value = f; saw2.detune.value = -7;
    const base = 70 * Math.pow(2, P.cutoff * 6);
    const lp = biquad(c, 'lowpass', base, 3.2);
    lp.frequency.setValueAtTime(Math.min(base * (2.5 + 5 * vel), 14000), t);
    lp.frequency.setTargetAtTime(base, t, 0.03 + P.decay * 0.22);
    const sg = gain(c, 0.68), wg = gain(c, 0.2);
    const sh = c.createWaveShaper(); sh.curve = this.driveCurve;
    const amp = c.createGain();
    const end = t + dur;
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(vel, t + 0.005);
    amp.gain.setTargetAtTime(vel * 0.78, t + 0.005, 0.25);
    amp.gain.setTargetAtTime(0, end - 0.012, 0.018);
    sub.connect(sg).connect(sh);
    saw.connect(lp); saw2.connect(lp); lp.connect(wg).connect(sh);
    sh.connect(amp).connect(out);
    for (const o of [sub, saw, saw2]) { o.start(t); o.stop(end + 0.15); }
  }

  private pad(d: Deck, t: number, notes: number[], root: number, vel: number, dur: number, stab: boolean) {
    const c = this.ctx, P = d.prog!.params.pad, out = d.ch.pad.input;
    const base = 260 * Math.pow(2, P.cutoff * 5);
    const lp = biquad(c, 'lowpass', base, stab ? 2 : 0.9);
    const attack = stab ? 0.006 : Math.min(1.4, dur * 0.3);
    const rel = stab ? 0.07 + P.decay * 0.45 : 0.4 + P.decay * 2.4;
    const end = stab ? t + attack + rel * 7 : t + dur + rel * 5;
    const amp = c.createGain();
    const peak = vel * (stab ? 1.1 : 0.6);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(peak, t + attack);
    if (stab) amp.gain.setTargetAtTime(0, t + attack, rel);
    else { amp.gain.setTargetAtTime(peak * 0.8, t + attack, dur * 0.4); amp.gain.setTargetAtTime(0, t + dur, rel); }
    if (stab) {
      lp.frequency.setValueAtTime(Math.min(base * 3.2, 16000), t);
      lp.frequency.setTargetAtTime(base, t, 0.06 + P.decay * 0.2);
    } else {
      const lfo = c.createOscillator(); lfo.frequency.value = 0.09 + Math.random() * 0.05;
      const la = gain(c, base * 0.45);
      lfo.connect(la).connect(lp.frequency);
      lfo.start(t); lfo.stop(end);
    }
    lp.connect(amp).connect(out);
    const per = 1 / Math.sqrt(notes.length * 2.2);
    notes.forEach((m, i) => {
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
          const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det + (Math.random() - 0.5) * 4;
          o.connect(gain(c, per * 0.95)).connect(pan);
          o.start(t); o.stop(end);
        }
      }
    });
    const r = c.createOscillator(); r.type = 'triangle'; r.frequency.value = mtof(root);
    r.connect(gain(c, 0.3)).connect(lp);
    r.start(t); r.stop(end);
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
    let lpv = 0, mean = 0;
    for (let i = 0; i < N; i++) { lpv += a * (Math.random() * 2 - 1 - lpv); y[i] = lpv; mean += lpv; }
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
  private pluck(out: AudioNode, t: number, midi: number, vel: number, P: Params) {
    const c = this.ctx;
    const { buf, rate } = this.ksBuffer(midi, P.cutoff, P.decay);
    const s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
    const g = gain(c, vel * 2.1);
    s.connect(biquad(c, 'lowpass', 1200 * Math.pow(2, P.cutoff * 3.5), 0.8)).connect(g).connect(out);
    s.start(t);
  }

  /** two-operator FM bell */
  private bell(out: AudioNode, t: number, midi: number, vel: number, P: Params) {
    const c = this.ctx, f = mtof(midi);
    const tau = 0.25 + P.decay * 1.3;
    const car = c.createOscillator(); car.frequency.value = f;
    const mod = c.createOscillator(); mod.frequency.value = f * 3.5;
    const idx = c.createGain();
    idx.gain.setValueAtTime(f * (1 + P.cutoff * 3), t);
    idx.gain.setTargetAtTime(f * 0.1, t, tau * 0.35);
    mod.connect(idx).connect(car.frequency);
    const g = this.env(t, vel * 0.42, 0.002, tau);
    car.connect(g).connect(out);
    const sh = c.createOscillator(); sh.frequency.value = f * 4.007;
    const sg = this.env(t, vel * 0.07, 0.002, tau * 0.3);
    sh.connect(sg).connect(out);
    const end = t + tau * 7;
    for (const o of [car, mod, sh]) { o.start(t); o.stop(end); }
  }

  /** generative ambient texture: random walk on the scale, long swelling sines */
  private airNote(d: Deck, t: number, p: Program) {
    const c = this.ctx, P = p.params.air, out = d.ch.air.input;
    const len = p.scale.length;
    const stepOpts = [-2, -1, -1, 1, 1, 2, 0, 3, -3];
    d.walk += stepOpts[Math.floor(Math.random() * stepOpts.length)];
    if (d.walk < 0) d.walk = 1;
    if (d.walk > len * 2 + 1) d.walk = len * 2 - 1;
    const midi = pitchToMidi(p, 'air', { deg: d.walk });
    const f = mtof(midi);
    const attack = 1.2 + Math.random() * 2;
    const hold = 0.4 + Math.random() * 1.2;
    const rel = 1.4 + P.decay * 3;
    const end = t + attack + hold + rel * 5;
    const pan = c.createStereoPanner(); pan.pan.value = (Math.random() * 2 - 1) * 0.75;
    const amp = c.createGain();
    const peak = 0.12 + Math.random() * 0.05;
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(peak, t + attack);
    amp.gain.setTargetAtTime(0, t + attack + hold, rel);
    const o1 = c.createOscillator(); o1.frequency.value = f;
    const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 2; o2.detune.value = 6;
    const vib = c.createOscillator(); vib.frequency.value = 4 + Math.random();
    const va = gain(c, 3);
    vib.connect(va).connect(o1.detune);
    o1.connect(amp);
    o2.connect(gain(c, 0.12 + P.cutoff * 0.2)).connect(amp);
    amp.connect(pan).connect(out);
    for (const o of [o1, o2, vib]) { o.start(t); o.stop(end); }
    this.hit(d, 'air', t);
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
    n.connect(bp).connect(g);
    g.connect(this.mixIn);
    g.connect(gain(c, 0.4)).connect(this.revIn);
  }
  private dropSlam(t: number) {
    const c = this.ctx, f = this.dropHp.frequency;
    holdParam(f, t);
    f.setValueAtTime(20, t);
    const n = this.noiseAt(t, 3);
    const g = this.env(t, 0.22, 0.001, 0.45);
    n.connect(biquad(c, 'highpass', 3800)).connect(g);
    g.connect(this.mixIn);
    g.connect(gain(c, 0.5)).connect(this.revIn);
  }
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
function xfGain(x: number, deck: number) { return deck === 0 ? Math.cos((x * Math.PI) / 2) : Math.sin((x * Math.PI) / 2); }
function holdParam(p: AudioParam, t: number) {
  const a = p as AudioParam & { cancelAndHoldAtTime?: (t: number) => AudioParam };
  if (a.cancelAndHoldAtTime) a.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t);
}

function makeIR(c: BaseAudioContext, dur: number): AudioBuffer {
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
      lpv += a * (Math.random() * 2 - 1 - lpv);
      d[i] = lpv * env;
    }
    for (let k = 0; k < 14; k++) { // sparse early reflections
      const i = pre + Math.floor(Math.random() * sr * 0.08);
      d[i] += (Math.random() * 2 - 1) * 0.6 * (1 - k / 14);
    }
  }
  return buf;
}

function makeCrackle(c: BaseAudioContext): AudioBuffer {
  const sr = c.sampleRate, len = sr * 4;
  const buf = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lpv = 0;
    for (let i = 0; i < len; i++) { lpv += 0.08 * (Math.random() * 2 - 1 - lpv); d[i] = lpv * 0.05; }
    const pops = 40 + Math.floor(Math.random() * 20);
    for (let k = 0; k < pops; k++) {
      const at = Math.floor(Math.random() * (len - 200));
      const amp = Math.pow(Math.random(), 2.5) * 0.7 + 0.04;
      const sign = Math.random() < 0.5 ? -1 : 1;
      for (let j = 0; j < 60; j++) d[at + j] += sign * amp * Math.exp(-j / 6) * (j % 2 ? -0.6 : 1);
    }
  }
  return buf;
}
