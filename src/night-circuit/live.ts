// Live performance tools for 밤의 회로 (Night Circuit).
//
//   1. pad recorder  — play drums or notes on pads (computer keyboard, mouse / touch, MIDI pads or keys) and
//                      record 1–8 bars. The take is written into the deck's code as an ordinary track line, so it
//                      loops at once, stays editable as text, and can be layered (overdub) or undone.
//   2. audio looper  — four loop stations that record whole bars of microphone / line input, or of the mix itself
//                      (resampling), locked to the bar grid. Layers can be overdubbed and undone one by one.
//   3. scenes        — snapshots of both decks that launch together on the next launch boundary (song sections)
//   4. phrase counter — where we are inside the current 8-bar phrase
//
// Timing: every recording starts on a bar line and lasts whole bars. Patterns play bar `n % length` of a line,
// counted from the start of the transport, so a take is rotated into place: what you played on global bar g lands
// on index g % length. With "align to the phrase" (the default) a take starts on a bar that is a multiple of its
// length, so the rotation is zero and the written code reads in the order you played it.
import { t as $t } from './i18n';
import type { Engine } from './engine';
import { parse, pitchToMidi, DRUMS, type Program, type TrackName, type Pitch, type TrackProg } from './lang';
import { wavBlob } from './export';

export interface LiveHost {
  root: HTMLElement;
  ensureAudio(): Promise<Engine>;
  engine(): Engine | null;
  /** start the transport; `fromStep` lets a recording start on a phrase line right after a one-bar count-in */
  startPlay(fromStep?: number): void;
  text(d: number): string;
  setText(d: number, s: string): void;
  /** compile the deck's text and switch to it right now (not on the next bar); null if it has errors */
  applyNow(d: number): Program | null;
  /** compile and queue for the next launch boundary */
  apply(d: number): boolean;
  dominant(): number;
  changed(): void;
}

export interface Scene { name: string; a: string; b: string }

type Target = 'drums' | 'bass' | 'pluck';
interface Hit { tr: TrackName; pos: number; end?: number; vel: number; pitch?: Pitch; open: boolean; key: string }
interface Cell { vel: number; pitch?: Pitch; len: number; open: boolean; prob: number; slide?: boolean; ghost?: boolean }

const DRUM_PADS: { tr: TrackName; key: string; label: string; open?: boolean }[] = [
  { tr: 'kick', key: 'a', label: $t`킥` },
  { tr: 'snare', key: 's', label: $t`스네어` },
  { tr: 'clap', key: 'd', label: $t`클랩` },
  { tr: 'hat', key: 'f', label: $t`하이햇` },
  { tr: 'hat', key: 'g', label: $t`열린 햇`, open: true },
  { tr: 's1', key: 'h', label: $t`샘플 1` },
  { tr: 's2', key: 'j', label: $t`샘플 2` },
  { tr: 'ride', key: 'k', label: $t`라이드` },
  { tr: 'perc', key: 'l', label: $t`퍼커션` },
];
// General MIDI drum notes, so a MIDI drum pad controller works without any setup
const GM: Record<number, { tr: TrackName; open?: boolean }> = {
  35: { tr: 'kick' }, 36: { tr: 'kick' }, 37: { tr: 'snare' }, 38: { tr: 'snare' }, 40: { tr: 'snare' }, 39: { tr: 'clap' },
  42: { tr: 'hat' }, 44: { tr: 'hat' }, 46: { tr: 'hat', open: true }, 49: { tr: 's1' }, 57: { tr: 's2' }, 52: { tr: 's2' }, 51: { tr: 'ride' }, 53: { tr: 'ride' }, 59: { tr: 'ride' },
  41: { tr: 'perc' }, 43: { tr: 'perc' }, 45: { tr: 'perc' }, 47: { tr: 'perc' }, 48: { tr: 'perc' }, 50: { tr: 'perc' }, 56: { tr: 'perc' },
};
const NOTE = ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b'];
const midiName = (m: number) => NOTE[m % 12] + (Math.floor(m / 12) - 1);

function pitchTok(p: Pitch | undefined): string {
  if (!p) return 'x';
  if (p.midi !== undefined) return midiName(p.midi);
  const oct = p.oct ?? 0;
  return String((p.deg ?? 0) + 1) + (oct > 0 ? '+'.repeat(oct) : '-'.repeat(-oct));
}
function cellTok(c: Cell, melodic: boolean): string {
  const acc = c.vel > 0.9;
  let t = melodic || c.pitch ? pitchTok(c.pitch) + (c.slide ? '>' : '') + (acc ? '!' : '') : c.ghost ? ',' : c.open ? (acc ? 'O' : 'o') : acc ? 'X' : 'x';
  if (c.prob < 1) t += '?';
  return t;
}
function lineBody(cells: (Cell | null)[], bars: number, melodic: boolean): string {
  const out: string[] = [];
  let hold = 0; // a tie (~) may continue into the next bar
  for (let b = 0; b < bars; b++) {
    const toks: string[] = [];
    for (let k = 0; k < 16; k++) {
      const c = cells[b * 16 + k];
      if (c) { toks.push(cellTok(c, melodic)); hold = melodic ? c.len - 1 : 0; }
      else if (hold > 0) { toks.push('~'); hold--; }
      else toks.push('.');
    }
    out.push(toks.join(' '));
  }
  return out.join(' | ');
}
/** replace (or add, or with null remove) the `track:` line of a deck's code */
export function setLine(src: string, tr: TrackName, body: string | null): string {
  const lines = src.split('\n');
  const re = new RegExp(`^\\s*${tr}(?![\\w.])`, 'i');
  const i = lines.findIndex((l) => re.test(l));
  if (body === null) { if (i >= 0) lines.splice(i, 1); return lines.join('\n'); }
  const head = `${tr}:`.padEnd(7, ' ');
  if (i >= 0) lines[i] = head + body;
  else {
    let at = -1;
    lines.forEach((l, k) => { if (/^\s*[a-z][a-z0-9]*\s*:/i.test(l)) at = k; });
    lines.splice(at + 1, 0, head + body);
  }
  return lines.join('\n');
}
/** the cells (16 per bar) of an existing step line, `bars` bars long */
function cellsOf(tp: TrackProg | undefined, bars: number): (Cell | null)[] | null {
  if (!tp || tp.type !== 'steps') return null;
  const cells: (Cell | null)[] = new Array(bars * 16).fill(null);
  for (let j = 0; j < bars; j++) {
    const b = tp.bars[j % tp.bars.length];
    for (const ev of b.events) {
      const k = Math.round((ev.i * 16) / b.n);
      if (k > 15) continue;
      cells[j * 16 + k] = { vel: ev.vel, pitch: ev.pitch, len: Math.max(1, Math.round((ev.len * 16) / b.n)), open: ev.open, prob: ev.prob, slide: ev.slide, ghost: ev.ghost };
    }
  }
  return cells;
}
const lcmOk = (a: number, b: number) => (a % b === 0 ? a : b % a === 0 ? b : a);

export class Live {
  scenes: (Scene | null)[] = new Array(8).fill(null);
  onScenes: (() => void) | null = null;
  private q: <T extends Element = HTMLElement>(s: string) => T;
  // pad recorder
  private rec: { phase: 'wait' | 'rec'; deck: number; target: Target; bars: number; mode: 'new' | 'add'; start: number; hits: Hit[]; before: string; silenced: boolean; fromStart: boolean } | null = null;
  private undoText: { deck: number; text: string } | null = null;
  private oct = 0;
  private held = new Map<string, Hit>();
  private timer = 0;
  // audio looper
  private cap: AudioWorkletNode | null = null;
  private capReady: Promise<void> | null = null;
  private chunks: { f: number; l: Float32Array; r: Float32Array }[] = [];
  private mic: MediaStreamAudioSourceNode | null = null;
  private micMon: GainNode | null = null;
  private slots: Slot[] = [];
  private activeScene = -1;
  private queuedScene = -1;
  private phraseDots: HTMLElement[] = [];
  private wake: WakeLockSentinel | null = null;

  constructor(private host: LiveHost) {
    const root = host.root;
    this.q = <T extends Element = HTMLElement>(s: string) => root.querySelector(s) as T;
    this.buildPads();
    this.buildSlots();
    this.buildScenes();
    this.phraseDots = [...root.querySelectorAll<HTMLElement>('#phrase i')];
    this.q('#lr-rec').addEventListener('click', () => void this.togglePadRec());
    this.q('#lr-undo').addEventListener('click', () => this.undoPad());
    this.q('#lr-od').addEventListener('click', () => this.setOct(this.oct - 1));
    this.q('#lr-ou').addEventListener('click', () => this.setOct(this.oct + 1));
    this.q('#lr-target').addEventListener('change', () => this.markPads());
    this.q('#al-mic').addEventListener('click', () => void this.connectMic());
    this.q<HTMLInputElement>('#al-mon').addEventListener('change', (e) => { if (this.micMon) this.micMon.gain.value = (e.target as HTMLInputElement).checked ? 1 : 0; });
    this.q('#al-src').addEventListener('change', () => void this.routeSource());
    document.addEventListener('keydown', (e) => this.key(e, true));
    document.addEventListener('keyup', (e) => this.key(e, false));
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.e?.running) void this.keepAwake(true); });
    this.timer = window.setInterval(() => this.tick(), 25);
    this.markPads();
  }

  // ------------------------------------------------------------------ helpers
  private get e() { return this.host.engine(); }
  private deckSel(): number {
    const v = this.q<HTMLSelectElement>('#lr-deck').value;
    return v === 'auto' ? this.host.dominant() : Number(v);
  }
  private target(): Target { return this.q<HTMLSelectElement>('#lr-target').value as Target; }
  private alignPhrase() { return this.q<HTMLSelectElement>('#lv-align').value === 'phrase'; }
  private clickOn() { return this.q<HTMLInputElement>('#lv-click').checked; }
  /** what the player hears is late by the output latency, so their hits are late by the same amount */
  private padLatency(e: Engine) {
    const c = e.ctx as AudioContext;
    return (c.outputLatency || 0) + (c.baseLatency || 0);
  }
  private say(id: string, t: string) { this.q(id).textContent = t; }

  /** choose the global bar a recording of `bars` bars starts on (and start the transport if it is stopped) */
  private planStart(e: Engine, bars: number, arm: (start: number) => void) { e.revise(() => this.armAt(e, bars, arm)); }
  private armAt(e: Engine, bars: number, arm: (start: number) => void) {
    const align = this.alignPhrase();
    const count = this.clickOn();
    if (!e.running) {
      // start so that the take begins on a phrase line, after one bar of count-in when clicks are on
      const takeBar = align ? bars : count ? 1 : 0;
      // armed first: starting already plans the first steps, and the count-in clicks among them
      arm(takeBar * 16);
      this.host.startPlay(Math.max(0, takeBar - (count ? 1 : 0)) * 16);
      return;
    }
    const pos = e.stepAt(e.ctx.currentTime);
    let bar = Math.floor(pos / 16) + 1;
    if (bar * 16 - 1 < e.step) bar++; // the last step before it is already scheduled
    if (align) while (bar % bars) bar++;
    arm(bar * 16);
  }

  // ------------------------------------------------------------------ pads
  private buildPads() {
    const box = this.q('#lr-pads');
    const drum = DRUM_PADS.map((p) => `<button type="button" class="pad drum" data-tr="${p.tr}" data-key="${p.key}"${p.open ? ' data-open="1"' : ''}><b>${p.label}</b><kbd>${p.key.toUpperCase()}</kbd></button>`).join('');
    const mel = Array.from({ length: 8 }, (_, i) => `<button type="button" class="pad mel" data-deg="${i}" data-key="${i + 1}"><b>${i + 1}</b><kbd>${i + 1}</kbd></button>`).join('');
    box.innerHTML = `<div class="prow drums">${drum}</div><div class="prow mels">${mel}</div>`;
    for (const b of box.querySelectorAll<HTMLButtonElement>('.pad')) {
      b.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        b.setPointerCapture(ev.pointerId);
        void this.padDown(b.dataset.key!, 0.8);
      });
      const up = () => this.padUp(b.dataset.key!);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
    }
  }
  private markPads() {
    const t = this.target();
    this.q('#lr-pads').classList.toggle('mel-on', t !== 'drums');
    this.q('#lr-pads').dataset.target = t;
  }
  private setOct(o: number) {
    this.oct = Math.max(-2, Math.min(2, o));
    this.q('#lr-oct').textContent = this.oct > 0 ? `+${this.oct}` : String(this.oct);
  }
  private key(e: KeyboardEvent, down: boolean) {
    const t = e.target as HTMLElement;
    if (e.metaKey || e.ctrlKey || e.altKey || t.closest('textarea, input, select, [contenteditable="true"]')) return;
    // with a Korean keyboard layout the A key types ㅁ, so the place of the key counts
    const k = /[ㄱ-ㅎㅏ-ㅣ]/.test(e.key) && e.code.startsWith('Key') ? e.code.slice(3).toLowerCase() : e.key.toLowerCase();
    if (down && e.repeat) { if (this.q(`.pad[data-key="${CSS.escape(k)}"]`)) e.preventDefault(); return; }
    if (down && (k === 'z' || k === 'x')) { this.setOct(this.oct + (k === 'x' ? 1 : -1)); e.preventDefault(); return; }
    const code = e.code.startsWith('Digit') ? e.code.slice(5) : k;
    if (!this.q(`.pad[data-key="${CSS.escape(code)}"]`)) return;
    e.preventDefault();
    if (down) void this.padDown(code, e.shiftKey ? 1 : 0.8);
    else this.padUp(code);
  }
  /** MIDI note from a controller: GM drum notes play the drum pads, other notes play the melodic target */
  midiNote(n: number, vel: number, on: boolean) {
    const key = `m${n}`;
    if (!on) { this.padUp(key); return; }
    const t = this.target();
    if (t === 'drums') {
      const g = GM[n];
      if (g) void this.play(key, g.tr, vel, undefined, !!g.open);
    } else void this.play(key, t, vel, { midi: n }, false);
  }
  private async padDown(key: string, vel: number) {
    const pad = this.q<HTMLElement>(`.pad[data-key="${CSS.escape(key)}"]`);
    if (!pad) return;
    if (pad.classList.contains('drum')) await this.play(key, pad.dataset.tr as TrackName, vel, undefined, pad.dataset.open === '1');
    else {
      const t = this.target();
      const tr: TrackName = t === 'drums' ? 'pluck' : t;
      await this.play(key, tr, vel, { deg: Number(pad.dataset.deg), oct: this.oct }, false);
    }
    pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit');
  }
  private padUp(key: string) {
    const h = this.held.get(key);
    this.held.delete(key);
    const e = this.e;
    if (h && e && this.rec) h.end = e.stepAt(e.ctx.currentTime - this.padLatency(e)) - this.rec.start;
  }
  private async play(key: string, tr: TrackName, vel: number, pitch: Pitch | undefined, open: boolean) {
    const e = this.e ?? (await this.host.ensureAudio());
    const deck = this.deckSel();
    const prog = e.decks[deck].prog;
    if (!prog) return;
    const melodic = tr === 'bass' || tr === 'pluck';
    const midi = melodic ? pitchToMidi(prog, tr, pitch ?? { deg: 0 }) : 60;
    e.playLive(deck, tr, vel, midi, melodic ? 0.45 : 0.25, open);
    const r = this.rec;
    if (!r || deck !== r.deck) return;
    const wanted = r.target === 'drums' ? DRUMS.includes(tr) : tr === r.target;
    if (!wanted) return;
    const pos = e.stepAt(e.ctx.currentTime - this.padLatency(e)) - r.start;
    const total = r.bars * 16;
    if (pos < -0.5 || pos >= total + 0.5) return;
    const h: Hit = { tr, pos, vel, pitch, open, key };
    r.hits.push(h);
    if (melodic) this.held.set(key, h);
  }

  // ------------------------------------------------------------------ pad recording
  private async togglePadRec() {
    if (this.rec) { this.cancelPad($t`녹음을 취소했어요.`); return; }
    const e = await this.host.ensureAudio();
    const deck = this.deckSel();
    if (!e.decks[deck].prog && !this.host.applyNow(deck)) { this.say('#lr-msg', $t`이 덱의 코드에 오류가 있어서 녹음할 수 없어요. 먼저 오류를 고쳐 주세요.`); return; }
    const bars = Number(this.q<HTMLSelectElement>('#lr-bars').value);
    const wasRunning = e.running;
    const target = this.target(), mode = this.q<HTMLSelectElement>('#lr-mode').value as 'new' | 'add';
    const before = this.host.text(deck);
    let silenced = false;
    if (!wasRunning && mode === 'new' && target !== 'drums') {
      // starting from silence: take the old line out right away so it does not play over the new take
      this.host.setText(deck, setLine(before, target, '.'));
      this.host.applyNow(deck);
      silenced = true;
    }
    this.planStart(e, bars, (start) => { this.rec = { phase: 'wait', deck, target, bars, mode, start, hits: [], before, silenced, fromStart: silenced }; });
    this.q('#lr-rec').classList.add('armed');
    this.q('#lr-rec').textContent = $t`■ 취소`;
  }
  private cancelPad(msg: string) {
    const r = this.rec;
    if (r && r.silenced) { this.host.setText(r.deck, r.before); this.host.applyNow(r.deck); }
    this.rec = null;
    this.held.clear();
    const b = this.q('#lr-rec');
    b.classList.remove('armed', 'rolling');
    b.textContent = $t`● 녹음`;
    this.q('#lr-prog').style.width = '0%';
    this.say('#lr-msg', msg);
  }
  private undoPad() {
    if (!this.undoText) { this.say('#lr-msg', $t`되돌릴 녹음이 없어요.`); return; }
    this.host.setText(this.undoText.deck, this.undoText.text);
    this.host.applyNow(this.undoText.deck);
    this.undoText = null;
    this.say('#lr-msg', $t`마지막 녹음 전으로 되돌렸어요.`);
  }
  private finishPad(e: Engine) {
    const r = this.rec!;
    const total = r.bars * 16;
    const startBar = r.start / 16;
    const melodic = r.target !== 'drums';
    const byTrack = new Map<TrackName, Hit[]>();
    for (const h of r.hits) { const a = byTrack.get(h.tr) ?? []; a.push(h); byTrack.set(h.tr, a); }
    const baseText = r.silenced ? r.before : this.host.text(r.deck);
    if (!byTrack.size) {
      this.cancelPad($t`아무것도 치지 않아서 코드를 그대로 두었어요.`);
      return;
    }
    let text = this.host.text(r.deck);
    const existing = parse(text).program;
    let gapText = text;
    const written: TrackName[] = [];
    for (const [tr, hits] of byTrack) {
      // quantize to 16ths; a hit up to half a step after the end belongs to the first step
      const fresh: (Cell | null)[] = new Array(total).fill(null);
      for (const h of hits) {
        let k = Math.round(h.pos);
        if (k >= total) k -= total;
        if (k < 0) k = 0;
        const len = melodic && h.end !== undefined ? Math.max(1, Math.min(16 - (k % 16), Math.round(h.end) - Math.round(h.pos))) : 1;
        const prev = fresh[k];
        if (!prev || prev.vel < h.vel) fresh[k] = { vel: h.vel, pitch: h.pitch, len, open: h.open, prob: 1, ghost: !melodic && !h.open && h.vel < 0.4 };
      }
      const old = r.mode === 'add' ? existing?.tracks[tr] : undefined;
      const oldBars = old && old.type === 'steps' ? old.bars.length : 0;
      const len = oldBars ? lcmOk(Math.max(r.bars, oldBars), Math.min(r.bars, oldBars)) : r.bars;
      const merged = (oldBars && cellsOf(old, len)) || new Array(len * 16).fill(null);
      const freshRot: (Cell | null)[] = new Array(len * 16).fill(null);
      for (let j = 0; j < len; j++) {
        // bar index j (as the engine sees it) is heard on global bars g with g % len === j; within the take
        // that is the take bar (j - startBar) mod bars
        const src = (((j - startBar) % r.bars) + r.bars) % r.bars;
        for (let k = 0; k < 16; k++) {
          const c = fresh[src * 16 + k];
          if (c) { merged[j * 16 + k] = c; freshRot[j * 16 + k] = c; }
        }
      }
      const isMel = tr === 'bass' || tr === 'pluck';
      text = setLine(text, tr, lineBody(merged, len, isMel));
      gapText = setLine(gapText, tr, lineBody(freshRot, len, isMel));
      written.push(tr);
    }
    this.undoText = { deck: r.deck, text: baseText };
    this.host.setText(r.deck, text);
    const p = this.host.applyNow(r.deck);
    // the scheduler already planned the first steps of the next repeat with the old code: play the new notes there
    const gp = parse(gapText).program;
    if (p && gp) for (const tr of written) e.fillGap(r.deck, tr, gp, e.ctx.currentTime + 0.003);
    this.rec = null;
    this.held.clear();
    const b = this.q('#lr-rec');
    b.classList.remove('armed', 'rolling');
    b.textContent = $t`● 녹음`;
    this.q('#lr-prog').style.width = '0%';
    const names = written.join(', ');
    this.say('#lr-msg', p
      ? $t`${r.bars}마디를 녹음해서 덱 ${'AB'[r.deck]} 코드의 ${names} 줄에 썼어요. 지금부터 반복돼요. 마음에 안 들면 "되돌리기", 더 얹으려면 방식을 "덧입히기"로 두고 다시 녹음하세요.`
      : $t`녹음은 코드에 썼지만 코드에 다른 오류가 있어서 적용하지 못했어요.`);
  }

  // ------------------------------------------------------------------ engine hooks
  /** called by the scheduler for every 16th step it plans (ahead of time) */
  onStep(step: number, t: number) {
    const e = this.e;
    if (!e) return;
    const r = this.rec;
    if (r) {
      const end = r.start + r.bars * 16;
      // count-in and recording clicks (unless the metronome already clicks)
      if (this.clickOn() && !e.metronome && step % 4 === 0 && step >= r.start - 16 && step < end) e.click(t, step % 16 === 0);
      // a new melodic take replaces its line: silence the old line from the first step of the take
      if (r.mode === 'new' && r.target !== 'drums' && !r.fromStart && step === r.start - 1) {
        r.silenced = true;
        this.host.setText(r.deck, setLine(this.host.text(r.deck), r.target, '.'));
        this.host.applyNow(r.deck);
      }
    }
    for (const s of this.slots) {
      if (s.phase !== 'idle' && this.clickOn() && !e.metronome && step % 4 === 0 && step >= s.start - 16 && step < s.start + s.len() * 16 && !this.rec) e.click(t, step % 16 === 0);
    }
  }
  onVisualStep(step: number) {
    const bar = Math.floor(step / 16);
    const k = bar % 8;
    this.phraseDots.forEach((d, i) => { d.classList.toggle('on', i <= k); d.classList.toggle('now', i === k); });
  }
  onTransportStart() {
    for (const s of this.slots) if (s.playing) this.startSlot(s);
    void this.keepAwake(true);
  }
  onTransportStop() {
    if (this.rec) this.cancelPad($t`재생을 멈춰서 녹음을 취소했어요.`);
    for (const s of this.slots) { if (s.phase !== 'idle') s.phase = 'idle'; this.stopSlotSources(s); this.renderSlot(s); }
    void this.keepAwake(false);
  }
  private tempoTimer = 0;
  onTempo() {
    clearTimeout(this.tempoTimer);
    this.tempoTimer = window.setTimeout(() => { if (this.e?.running) for (const s of this.slots) if (s.playing) this.startSlot(s); }, 120);
  }
  /** loops follow a nudge at once, by turning faster or slower */
  onBend() {
    const e = this.e;
    if (e) for (const s of this.slots) for (const L of s.layers) if (L.src) L.src.playbackRate.value = e.bpm / L.recTempo;
  }
  /** keep the screen on while playing: a dark laptop in the middle of a set is the worst kind of silence */
  private async keepAwake(on: boolean) {
    try {
      const wl = (navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<WakeLockSentinel> } }).wakeLock;
      if (on && wl && !this.wake) {
        const w = await wl.request('screen');
        this.wake = w;
        // the browser lets go of the screen when the tab is hidden, so it is asked again on return
        w.addEventListener?.('release', () => { if (this.wake === w) this.wake = null; });
        if (!this.e?.running) { await w.release(); this.wake = null; }
      }
      if (!on && this.wake) { await this.wake.release(); this.wake = null; }
    } catch { /* not allowed or not supported */ }
  }

  private tick() {
    const e = this.e;
    if (!e) return;
    // pad recorder progress
    const r = this.rec;
    if (r) {
      if (!e.running) { this.cancelPad($t`재생이 멈춰서 녹음을 취소했어요.`); return; }
      const lat = this.padLatency(e);
      const pos = e.stepAt(e.ctx.currentTime - lat) - r.start;
      const total = r.bars * 16;
      const b = this.q('#lr-rec');
      if (pos < 0) {
        const barsLeft = Math.ceil(-pos / 16);
        this.say('#lr-msg', $t`녹음 대기 중 · ${barsLeft}마디 뒤 첫 박부터 ${r.bars}마디를 녹음해요${this.clickOn() ? $t` (마지막 한 마디는 박자 소리로 세어 줘요)` : ''}.`);
      } else if (pos < total) {
        if (r.phase !== 'rec') { r.phase = 'rec'; b.classList.add('rolling'); }
        this.q('#lr-prog').style.width = `${(pos / total) * 100}%`;
        this.say('#lr-msg', $t`● 녹음 중 · ${Math.floor(pos / 16) + 1} / ${r.bars}마디`);
      } else if (pos >= total + 0.6) this.finishPad(e);
    }
    // audio looper
    for (const s of this.slots) this.tickSlot(e, s);
    // scenes: the queued one becomes active once both decks have switched
    if (this.queuedScene >= 0 && !e.switching(0) && !e.switching(1)) {
      this.activeScene = this.queuedScene;
      this.queuedScene = -1;
      this.renderScenes();
    }
  }

  // ------------------------------------------------------------------ audio looper
  private buildSlots() {
    const box = this.q('#al-slots');
    box.innerHTML = Array.from({ length: 4 }, (_, i) => `<div class="lslot" data-i="${i}">
      <div class="lhead"><b>L${i + 1}</b>
        <select class="lbars" aria-label="루프 ${i + 1} 길이"><option value="1">1마디</option><option value="2">2마디</option><option value="4" selected>4마디</option><option value="8">8마디</option></select>
        <span class="lstate">비어 있음</span></div>
      <div class="lprog"><i></i></div>
      <div class="lbtns">
        <button type="button" class="lrec" id="al-rec-${i}">● 녹음</button>
        <button type="button" class="lplay" id="al-play-${i}" disabled>▶ 재생</button>
        <button type="button" class="lundo" disabled title="마지막으로 덧입힌 층 하나 지우기">↶</button>
        <button type="button" class="lclr" disabled title="이 루프 지우기">✕</button>
        <button type="button" class="lsave" disabled title="이 루프를 WAV 파일로 받기">WAV</button>
      </div>
      <label class="lvol"><span>음량</span><input type="range" min="0" max="1000" value="900" id="al-vol-${i}" aria-label="루프 ${i + 1} 음량" /></label>
    </div>`).join('');
    this.slots = [...box.querySelectorAll<HTMLElement>('.lslot')].map((el, i) => new Slot(i, el));
    for (const s of this.slots) {
      s.el.querySelector('.lrec')!.addEventListener('click', () => void this.armSlot(s));
      s.el.querySelector('.lplay')!.addEventListener('click', () => this.togglePlaySlot(s));
      s.el.querySelector('.lundo')!.addEventListener('click', () => { const l = s.layers.pop(); l?.src?.stop(); this.renderSlot(s); });
      s.el.querySelector('.lclr')!.addEventListener('click', () => { this.stopSlotSources(s); s.layers = []; s.playing = false; this.renderSlot(s); });
      s.el.querySelector('.lsave')!.addEventListener('click', () => this.saveSlot(s));
      s.el.querySelector<HTMLInputElement>('input[type=range]')!.addEventListener('input', (ev) => {
        s.vol = Number((ev.target as HTMLInputElement).value) / 1000;
        s.out?.gain.setTargetAtTime(s.vol * s.vol, s.out.context.currentTime, 0.02);
      });
    }
  }
  /** set a loop slot's volume 0–1 (for MIDI) */
  slotVolume(i: number, v: number) {
    const s = this.slots[i];
    const inp = s.el.querySelector<HTMLInputElement>('input[type=range]')!;
    inp.value = String(Math.round(v * 1000));
    inp.dispatchEvent(new Event('input'));
  }
  slotRecord(i: number) { void this.armSlot(this.slots[i]); }
  slotPlay(i: number) { this.togglePlaySlot(this.slots[i]); }
  padRecord() { void this.togglePadRec(); }

  private async ensureCapture(e: Engine) {
    if (this.capReady) return this.capReady;
    this.capReady = (async () => {
      const ctx = e.ctx as AudioContext;
      const src = `class C extends AudioWorkletProcessor{constructor(){super();this.n=0;this.f0=0;this.l=new Float32Array(2048);this.r=new Float32Array(2048)}
process(ins){const i=ins[0];if(i&&i.length){const a=i[0],b=i[1]||i[0];if(this.n===0)this.f0=currentFrame;this.l.set(a,this.n);this.r.set(b,this.n);this.n+=a.length;if(this.n>=2048){this.port.postMessage({f:this.f0,l:this.l,r:this.r},[this.l.buffer,this.r.buffer]);this.l=new Float32Array(2048);this.r=new Float32Array(2048);this.n=0}}else{this.n=0}return true}}
registerProcessor('nc-cap',C)`;
      const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      await ctx.audioWorklet.addModule(url);
      this.cap = new AudioWorkletNode(ctx, 'nc-cap', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 2, channelCountMode: 'explicit' });
      const silent = ctx.createGain(); silent.gain.value = 0;
      this.cap.connect(silent).connect(ctx.destination);
      this.cap.port.onmessage = (m) => {
        this.chunks.push(m.data);
        const keep = ctx.sampleRate * 48; // 48 s: longer than 8 bars at 60 BPM
        while (this.chunks.length && this.chunks[this.chunks.length - 1].f - this.chunks[0].f > keep) this.chunks.shift();
      };
      await this.routeSource();
    })();
    return this.capReady;
  }
  private async routeSource() {
    const e = this.e;
    if (!e || !this.cap) return;
    try { e.masterTap.disconnect(this.cap); } catch { /* not connected */ }
    try { this.mic?.disconnect(this.cap); } catch { /* not connected */ }
    const src = this.q<HTMLSelectElement>('#al-src').value;
    if (src === 'mic') { if (this.mic) this.mic.connect(this.cap); }
    else e.masterTap.connect(this.cap);
    this.chunks = [];
  }
  private async connectMic() {
    const e = await this.host.ensureAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const ctx = e.ctx as AudioContext;
      this.mic = ctx.createMediaStreamSource(stream);
      this.micMon = ctx.createGain();
      this.micMon.gain.value = this.q<HTMLInputElement>('#al-mon').checked ? 1 : 0;
      this.mic.connect(this.micMon).connect(e.loopIn);
      this.q<HTMLSelectElement>('#al-src').value = 'mic';
      const lat = this.q<HTMLInputElement>('#al-lat');
      if (lat.value === '0') lat.value = String(Math.round((this.padLatency(e) + 0.012) * 1000));
      await this.ensureCapture(e);
      await this.routeSource();
      const label = stream.getAudioTracks()[0]?.label || $t`입력 장치`;
      this.say('#al-msg', $t`'${label}'을(를) 연결했어요. 루프 칸의 "녹음"을 누르면 다음 ${this.alignPhrase() ? $t`프레이즈` : $t`마디`} 첫 박부터 녹음해요. 스피커 대신 헤드폰을 쓰면 스피커 소리가 다시 녹음되지 않아요.`);
      this.q('#al-mic').textContent = $t`마이크 연결됨`;
    } catch {
      this.say('#al-msg', $t`마이크를 쓸 수 없어요. 주소창 왼쪽의 사이트 설정에서 마이크를 허용했는지, 다른 프로그램이 쓰고 있지 않은지 확인해 주세요.`);
    }
  }
  private latency(): number {
    return this.q<HTMLSelectElement>('#al-src').value === 'mic' ? Number(this.q<HTMLInputElement>('#al-lat').value || 0) / 1000 : 0;
  }
  private async armSlot(s: Slot) {
    if (s.phase !== 'idle') { s.phase = 'idle'; this.renderSlot(s); return; }
    const e = await this.host.ensureAudio();
    const src = this.q<HTMLSelectElement>('#al-src').value;
    if (src === 'mic' && !this.mic) { this.say('#al-msg', $t`먼저 "마이크 연결"을 눌러 입력 장치를 연결하세요. 마이크 없이 해 보려면 소리를 "들리는 소리 전체"로 두면 지금 나오는 소리를 녹음해요.`); return; }
    await this.ensureCapture(e);
    const bars = s.len();
    this.planStart(e, bars, (start) => { s.start = start; s.phase = 'wait'; });
    s.source = src as 'mix' | 'mic';
    this.renderSlot(s);
  }
  private tickSlot(e: Engine, s: Slot) {
    if (s.phase === 'idle') {
      if (s.playing && s.layers.length && e.running) {
        const L = s.layers[0];
        const p = (((e.stepAt(e.ctx.currentTime) - L.startStep) % L.steps) + L.steps) % L.steps;
        (s.el.querySelector('.lprog i') as HTMLElement).style.width = `${(p / L.steps) * 100}%`;
      }
      return;
    }
    if (!e.running) { s.phase = 'idle'; this.renderSlot(s); return; }
    const bars = s.len();
    const pos = e.stepAt(e.ctx.currentTime) - s.start;
    const total = bars * 16;
    const st = s.el.querySelector('.lstate')!;
    if (pos < 0) { st.textContent = $t`대기 · ${Math.ceil(-pos / 16)}마디 뒤`; return; }
    if (s.phase === 'wait') {
      s.phase = 'rec';
      s.t0 = e.stepTime(s.start);
      s.t1 = e.stepTime(s.start + total);
      s.recTempo = e.tempo;
      this.renderSlot(s);
    }
    if (pos < total) {
      st.textContent = $t`● 녹음 ${Math.floor(pos / 16) + 1}/${bars}`;
      (s.el.querySelector('.lprog i') as HTMLElement).style.width = `${(pos / total) * 100}%`;
      return;
    }
    const lat = this.latency();
    if (e.ctx.currentTime < s.t1 + lat + 0.08) return;
    const sr = e.ctx.sampleRate;
    const f0 = Math.round((s.t0 + lat) * sr), len = Math.round((s.t1 - s.t0) * sr);
    const buf = this.extract(e.ctx, f0, len);
    if (!buf) {
      if (e.ctx.currentTime > s.t1 + lat + 1) { s.phase = 'idle'; this.renderSlot(s); this.say('#al-msg', $t`소리 데이터를 받지 못해서 녹음에 실패했어요. 다시 해 주세요.`); }
      return;
    }
    // resampling the whole mix already contains what this loop played, so it replaces the loop (a "bounce")
    if (s.source === 'mix' && s.layers.length) { this.stopSlotSources(s); s.layers = []; }
    const layer: Layer = { buf, startStep: s.start, steps: total, recTempo: s.recTempo };
    s.layers.push(layer);
    s.phase = 'idle';
    s.playing = true;
    this.startLayer(e, s, layer, e.ctx.currentTime + 0.02);
    this.renderSlot(s);
    this.say('#al-msg', $t`L${s.i + 1}에 ${bars}마디를 녹음했어요. 지금부터 반복돼요. 다시 "녹음"을 누르면 ${s.source === 'mix' ? $t`들리는 소리 전체를 새로 녹음해 이 칸을 바꿔요(리샘플)` : $t`그 위에 한 층을 덧입혀요`}.`);
  }
  private extract(ctx: BaseAudioContext, f0: number, len: number): AudioBuffer | null {
    const last = this.chunks[this.chunks.length - 1];
    if (!last || last.f + last.l.length < f0 + len) return null;
    if (!this.chunks.length || this.chunks[0].f > f0) return null;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    const L = buf.getChannelData(0), R = buf.getChannelData(1);
    for (const c of this.chunks) {
      const a = Math.max(f0, c.f), b = Math.min(f0 + len, c.f + c.l.length);
      if (b <= a) continue;
      L.set(c.l.subarray(a - c.f, b - c.f), a - f0);
      R.set(c.r.subarray(a - c.f, b - c.f), a - f0);
    }
    // 4 ms fades at the seam so the loop point never clicks
    const fade = Math.min(len >> 2, Math.round(ctx.sampleRate * 0.004));
    for (let i = 0; i < fade; i++) {
      const g = i / fade;
      L[i] *= g; R[i] *= g; L[len - 1 - i] *= g; R[len - 1 - i] *= g;
    }
    return buf;
  }
  private slotOut(e: Engine, s: Slot) {
    if (!s.out || s.out.context !== e.ctx) {
      s.out = e.ctx.createGain();
      s.out.gain.value = s.vol * s.vol;
      s.out.connect(e.loopIn);
    }
    return s.out;
  }
  private startLayer(e: Engine, s: Slot, L: Layer, at: number) {
    L.src?.stop();
    const src = e.ctx.createBufferSource();
    src.buffer = L.buf;
    src.loop = true;
    // at another tempo the loop is played faster or slower (and so higher or lower), like a record
    src.playbackRate.value = e.bpm / L.recTempo;
    const pos = e.stepAt(at) - L.startStep;
    const frac = (((pos % L.steps) + L.steps) % L.steps) / L.steps;
    src.connect(this.slotOut(e, s));
    src.start(at, frac * L.buf.duration);
    L.src = src;
  }
  private startSlot(s: Slot) {
    const e = this.e;
    if (!e || !e.running) return;
    const at = e.ctx.currentTime + 0.03;
    for (const L of s.layers) this.startLayer(e, s, L, at);
  }
  private stopSlotSources(s: Slot) { for (const L of s.layers) { try { L.src?.stop(); } catch { /* already stopped */ } L.src = undefined; } }
  private togglePlaySlot(s: Slot) {
    if (!s.layers.length) return;
    s.playing = !s.playing;
    if (s.playing) this.startSlot(s); else this.stopSlotSources(s);
    this.renderSlot(s);
  }
  private renderSlot(s: Slot) {
    const st = s.el.querySelector('.lstate')!;
    const rec = s.el.querySelector<HTMLButtonElement>('.lrec')!;
    const has = s.layers.length > 0;
    s.el.classList.toggle('has', has);
    s.el.classList.toggle('playing', s.playing && has);
    s.el.classList.toggle('armed', s.phase !== 'idle');
    s.el.querySelector<HTMLSelectElement>('.lbars')!.disabled = has;
    for (const c of ['.lplay', '.lundo', '.lclr', '.lsave']) s.el.querySelector<HTMLButtonElement>(c)!.disabled = !has;
    s.el.querySelector('.lplay')!.textContent = s.playing && has ? $t`■ 멈춤` : $t`▶ 재생`;
    rec.textContent = s.phase !== 'idle' ? $t`■ 취소` : has ? $t`● 덧입히기` : $t`● 녹음`;
    if (s.phase === 'idle') {
      st.textContent = has ? $t`${s.len()}마디 · ${s.layers.length}층${s.playing ? '' : $t` · 멈춤`}` : $t`비어 있음`;
      if (!s.playing || !has) (s.el.querySelector('.lprog i') as HTMLElement).style.width = '0%';
    }
  }
  private saveSlot(s: Slot) {
    if (!s.layers.length) return;
    const first = s.layers[0].buf;
    const sum = new AudioBuffer({ numberOfChannels: 2, length: first.length, sampleRate: first.sampleRate });
    for (const L of s.layers) for (let ch = 0; ch < 2; ch++) {
      const a = sum.getChannelData(ch), b = L.buf.getChannelData(ch);
      for (let i = 0; i < a.length && i < b.length; i++) a[i] += b[i];
    }
    const url = URL.createObjectURL(wavBlob(sum));
    const a = document.createElement('a');
    a.href = url; a.download = `night-circuit-loop${s.i + 1}.wav`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  // ------------------------------------------------------------------ scenes
  private buildScenes() {
    const box = this.q('#scenes');
    box.innerHTML = this.scenes.map((_, i) => `<div class="scene" data-i="${i}">
      <button type="button" class="sgo" id="scene-${i}"><span class="sn">${i + 1}</span><b class="sname">빈 장면</b></button>
      <button type="button" class="ssave" title="지금 두 덱의 코드를 이 장면에 저장">저장</button>
      <button type="button" class="sren" title="장면 이름 바꾸기" aria-label="장면 ${i + 1} 이름 바꾸기">✎</button>
    </div>`).join('');
    box.querySelectorAll<HTMLElement>('.scene').forEach((el, i) => {
      el.querySelector('.sgo')!.addEventListener('click', () => this.launchScene(i));
      el.querySelector('.ssave')!.addEventListener('click', () => this.saveScene(i));
      el.querySelector('.sren')!.addEventListener('click', () => {
        const sc = this.scenes[i];
        if (!sc) return;
        const name = prompt($t`장면 이름 (예: 인트로, 빌드업, 드롭, 브레이크)`, sc.name);
        if (name && name.trim()) { sc.name = name.trim().slice(0, 24); this.renderScenes(); this.onScenes?.(); }
      });
    });
    this.renderScenes();
  }
  setScenes(list: (Scene | null)[] | undefined) {
    this.scenes = Array.from({ length: 8 }, (_, i) => list?.[i] ?? null);
    this.activeScene = -1;
    this.renderScenes();
  }
  private saveScene(i: number) {
    const old = this.scenes[i];
    this.scenes[i] = { name: old?.name ?? $t`장면 ${i + 1}`, a: this.host.text(0), b: this.host.text(1) };
    this.activeScene = i;
    this.renderScenes();
    this.onScenes?.();
    this.say('#scene-msg', $t`지금 두 덱의 코드를 장면 ${i + 1}에 저장했어요. 공연 중에 이 장면을 누르면 두 덱이 함께 이 상태로 바뀌어요.`);
  }
  launchScene(i: number) {
    const sc = this.scenes[i];
    if (!sc) { this.saveScene(i); return; }
    this.host.setText(0, sc.a);
    this.host.setText(1, sc.b);
    const ok = this.host.apply(0) && this.host.apply(1);
    this.queuedScene = this.e?.running ? i : -1;
    if (!this.e?.running) this.activeScene = i;
    this.renderScenes();
    this.say('#scene-msg', ok ? $t`'${sc.name}' 장면으로 ${this.e?.running ? $t`적용 시점(정해 둔 마디 경계)에 바뀌어요` : $t`바꿨어요`}.` : $t`'${sc.name}' 장면의 코드에 오류가 있어요.`);
  }
  private renderScenes() {
    this.q('#scenes').querySelectorAll<HTMLElement>('.scene').forEach((el, i) => {
      const sc = this.scenes[i];
      el.classList.toggle('filled', !!sc);
      el.classList.toggle('active', i === this.activeScene);
      el.classList.toggle('queued', i === this.queuedScene);
      el.querySelector('.sname')!.textContent = sc ? sc.name : $t`빈 장면 · 눌러서 저장`;
    });
  }
}

interface Layer { buf: AudioBuffer; startStep: number; steps: number; recTempo: number; src?: AudioBufferSourceNode }
class Slot {
  layers: Layer[] = [];
  playing = false;
  phase: 'idle' | 'wait' | 'rec' = 'idle';
  start = 0;
  t0 = 0;
  t1 = 0;
  recTempo = 120;
  vol = 0.9;
  source: 'mix' | 'mic' = 'mix';
  out: GainNode | null = null;
  constructor(public i: number, public el: HTMLElement) {}
  len() { return this.layers.length ? this.layers[0].steps / 16 : Number(this.el.querySelector<HTMLSelectElement>('.lbars')!.value); }
}
