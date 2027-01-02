// MIDI controllers through the Web MIDI API (Chrome, Edge, Opera; Firefox asks for an add-on; Safari has none).
//
// MIDI learn: press "학습", click a control on the page, then move a knob or press a pad on the controller.
// The pair is remembered in localStorage. Knobs and faders (Control Change messages) set continuous values;
// pads and keys (Note On / Off) press buttons, and "hold" targets stay on only while the pad is held.
// MIDI clock out: 24 ticks per beat, scheduled for the moment each step is heard.

import { t as $t } from './i18n';

export type TargetKind = 'value' | 'button' | 'hold';
export interface Target {
  id: string;
  label: string;
  kind: TargetKind;
  /** value: 0 … 1 from the controller; button: called on press; hold: true on press, false on release */
  set(v: number | boolean): void;
  /** the element that shows this control on the page (clicked to choose it while learning) */
  el: HTMLElement;
}
interface Binding { input: string; type: 'cc' | 'note'; ch: number; num: number }

const KEY = 'nc-midi-map-v1';

export class Midi {
  access: MIDIAccess | null = null;
  learning = false;
  private chosen: Target | null = null;
  private map: Record<string, Binding> = {};
  private targets = new Map<string, Target>();
  clockOut = false;

  constructor(private ui: { status: (t: string) => void; onChange: () => void }) {
    try { this.map = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { this.map = {}; }
    // while learning, a press on a control chooses it instead of operating it
    const pick = (e: Event) => {
      if (!this.learning) return;
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-midi]');
      if (!el) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.type === 'pointerdown') this.choose(this.targets.get(el.dataset.midi!)!);
    };
    for (const type of ['pointerdown', 'click', 'input', 'change']) document.addEventListener(type, pick, true);
  }

  onChangeNow() { this.ui.onChange(); }
  get supported() { return typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator; }
  get bindings() { return this.map; }

  register(t: Target) {
    this.targets.set(t.id, t);
    t.el.dataset.midi = t.id;
  }

  async connect(): Promise<boolean> {
    if (!this.supported) { this.ui.status($t`이 브라우저는 MIDI를 지원하지 않아요. Chrome이나 Edge에서 열어 주세요.`); return false; }
    try {
      this.access = await navigator.requestMIDIAccess({ sysex: false });
    } catch {
      this.ui.status($t`MIDI 사용을 허락하지 않았거나 쓸 수 없는 상태예요. 주소창 왼쪽의 사이트 설정에서 MIDI를 허용해 주세요.`);
      return false;
    }
    const hook = () => {
      for (const input of this.access!.inputs.values()) input.onmidimessage = (m) => this.onMessage(input, m);
      this.ui.onChange();
    };
    this.access.onstatechange = hook;
    hook();
    return true;
  }

  devices(): { inputs: string[]; outputs: string[] } {
    if (!this.access) return { inputs: [], outputs: [] };
    return {
      inputs: [...this.access.inputs.values()].map((i) => i.name ?? $t`이름 없는 입력`),
      outputs: [...this.access.outputs.values()].map((o) => o.name ?? $t`이름 없는 출력`),
    };
  }

  setLearning(on: boolean) {
    this.learning = on;
    this.chosen = null;
    document.documentElement.classList.toggle('midi-learn', on);
    for (const t of this.targets.values()) t.el.classList.toggle('midi-bound', !!this.map[t.id]);
    this.ui.status(on ? $t`학습 모드: 연결할 조작부(노브, 버튼, 페이더)를 화면에서 누른 뒤, 컨트롤러의 손잡이를 돌리거나 패드를 누르세요. 끝나면 "학습 끝"을 누르세요.` : $t`학습 모드를 껐어요.`);
  }

  private choose(t: Target) {
    for (const x of this.targets.values()) x.el.classList.remove('midi-chosen');
    this.chosen = t;
    t.el.classList.add('midi-chosen');
    this.ui.status($t`'${t.label}' 선택됨 — 이제 컨트롤러에서 ${t.kind === 'value' ? $t`노브나 페이더를 움직이세요` : $t`패드나 건반을 누르세요`}.`);
  }

  forget(id?: string) {
    if (id) delete this.map[id]; else this.map = {};
    try { localStorage.setItem(KEY, JSON.stringify(this.map)); } catch { /* private mode */ }
    for (const t of this.targets.values()) t.el.classList.toggle('midi-bound', !!this.map[t.id]);
    this.ui.onChange();
  }

  private onMessage(input: MIDIInput, m: MIDIMessageEvent) {
    const d = m.data;
    if (!d || d.length < 2) return;
    const st = d[0] & 0xf0, ch = d[0] & 0x0f, num = d[1], val = d[2] ?? 0;
    let type: 'cc' | 'note' | null = null, on = false, v = 0;
    if (st === 0xb0) { type = 'cc'; v = val / 127; on = val >= 64; }
    else if (st === 0x90) { type = 'note'; on = val > 0; v = val / 127; }
    else if (st === 0x80) { type = 'note'; on = false; }
    if (!type) return;
    const name = input.name ?? '';

    if (this.learning && this.chosen && (type === 'cc' || on)) {
      const t = this.chosen;
      // one controller input belongs to one target
      for (const [id, b] of Object.entries(this.map)) if (b.input === name && b.type === type && b.ch === ch && b.num === num) delete this.map[id];
      this.map[t.id] = { input: name, type, ch, num };
      localStorage.setItem(KEY, JSON.stringify(this.map));
      t.el.classList.remove('midi-chosen');
      t.el.classList.add('midi-bound');
      this.chosen = null;
      this.ui.status($t`'${t.label}' ← ${type === 'cc' ? `CC ${num}` : $t`노트 ${num}`} (채널 ${ch + 1}) 연결했어요. 다른 조작부를 누르면 계속 연결할 수 있어요.`);
      this.ui.onChange();
      return;
    }

    let bound = false;
    for (const [id, b] of Object.entries(this.map)) {
      if (b.input !== name || b.type !== type || b.ch !== ch || b.num !== num) continue;
      bound = true;
      const t = this.targets.get(id);
      if (!t) continue;
      if (t.kind === 'value') t.set(type === 'cc' ? v : on ? 1 : 0);
      else if (t.kind === 'hold') t.set(on);
      else if (on) t.set(true);
    }
    // notes that are not bound to a control play the live pads / keyboard (finger drumming, loop recording)
    if (!bound && type === 'note' && !this.learning) this.onNote?.(num, v, on);
  }
  onNote: ((note: number, vel: number, on: boolean) => void) | null = null;

  // ---------- clock out ----------
  private send(bytes: number[], at?: number) {
    if (!this.access || !this.clockOut) return;
    for (const o of this.access.outputs.values()) o.send(bytes, at);
  }
  setClock(on: boolean) {
    if (!on) this.clockStop();
    this.clockOut = on;
  }
  // performance time minus audio time in ms. Single readings wobble by a few ms, so the middle one of the last 31 is used.
  private offsets: number[] = [];
  /** when a moment of audio time is heard from the speakers, on the clock that MIDI messages are sent by */
  private heardAt(audioTime: number, ctx: AudioContext) {
    const now = performance.now(), ts = ctx.getOutputTimestamp?.();
    const o = ts?.performanceTime && ts.contextTime ? ts.performanceTime - ts.contextTime * 1000 : now - (ctx.currentTime - (ctx.outputLatency || 0)) * 1000;
    const mid = this.offsets[this.offsets.length >> 1];
    if (this.offsets.length && Math.abs(o - mid) > 60) this.offsets = []; // the sound device stopped or changed
    this.readings = this.offsets.length ? [...this.readings.slice(-30), o] : [o];
    this.offsets = [...this.readings].sort((a, b) => a - b);
    return audioTime * 1000 + this.offsets[this.offsets.length >> 1];
  }
  private readings: number[] = [];
  /** the step the other gear was started on, -1 while it is stopped */
  private base = -1;
  /** ticks sent since then; the gear counts them, so none may be lost or sent twice */
  private count = 0;
  private sent: number[] = [];
  /** called from the engine for each 16th step: six clock ticks per 16th (24 per beat). Steps may come again after a change of plan. */
  clockStep(step: number, audioTime: number, stepDur: number, ctx: AudioContext) {
    if (!this.access || !this.clockOut) return;
    const at0 = this.heardAt(audioTime, ctx), now = performance.now();
    if (this.base < 0) {
      if (step % 16) return; // the gear starts at the top of a bar, so its bars line up with ours
      this.send([0xfa], Math.max(now, at0));
      this.base = step;
      // ticks of the last run that are still on their way will be counted by the gear as part of this one
      this.count = this.sent.filter((t) => t >= at0 - 1).length;
    }
    const first = (step - this.base) * 6;
    if (first - this.count >= 96) {
      // more than a bar was lost (the computer slept): tell the gear where we are instead of racing through it
      const at = Math.max(now, at0 - 2), pos = step - this.base;
      this.send([0xfc], now);
      this.send([0xf2, pos & 0x7f, (pos >> 7) & 0x7f], at - 1);
      this.send([0xfb], at);
      this.count = first;
    }
    while (this.count < first + 6) {
      // ticks missed while the page was frozen follow each other quickly until the gear has caught up
      const at = Math.max(now, (this.sent[this.sent.length - 1] ?? 0) + 2, at0 + ((this.count - first) * stepDur * 1000) / 6);
      this.send([0xf8], at);
      this.sent.push(at);
      this.count++;
    }
    if (this.sent.length > 400) this.sent = this.sent.slice(-200);
  }
  clockStop() {
    if (this.base < 0) return;
    for (const o of this.access?.outputs.values() ?? []) { const c = (o as MIDIOutput & { clear?: () => void }).clear; if (c) { c.call(o); this.sent = []; } }
    this.send([0xfc]);
    this.base = -1;
  }
}
