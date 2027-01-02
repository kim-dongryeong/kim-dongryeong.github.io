// Piano roll for the bass and pluck lines of either deck, with a melody generator.
// The roll never keeps its own copy of the music: it reads the deck's code, and every edit is written
// back into that code as pattern text and applied, so the code panel and the roll always agree.

import { t as $t } from './i18n';
import { LOOK } from './ring';
import { parse, type Program } from './lang';
import { splitMark, joinMark } from './model';
import { findLine, isArp, lineToRoll, rollToBody, midiToToken, setTrackLine, chordAtBar, isChordTone, generate, type MelodyTrack, type Note, type RollData, type Density } from './melody';

export interface RollHost {
  getText(deck: number): string;
  /** replace a deck's code and apply it */
  setText(deck: number, text: string): void;
  /** play one note now (creates the audio engine on first use) */
  preview(deck: number, tr: MelodyTrack, midi: number): void;
  /** which deck the crossfader currently lets you hear */
  audibleDeck(): number;
}

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const KEY_W = 64;
const ROW_H = 18;
const HEAD_H = 22;

export class PianoRoll {
  deck = 0;
  track: MelodyTrack = 'pluck';
  chromatic = false;
  density: Density = 1;
  bars = 4;
  data: RollData = { bars: 4, notes: [] };
  prog: Program | null = null;
  rows: number[] = []; // midi, top row first
  playStep = -1;
  undo: string[] = [];
  private lastSrc = '';
  private cv: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private msg: HTMLElement;
  private barsSel: HTMLSelectElement;
  private cellW = 16;
  private drag: { note: Note; origin: number } | null = null;
  private pressedNote: Note | null = null;
  private moved = false;
  /** pressing a note makes it slide instead of removing it */
  private slideTool = false;
  private hover: { row: number; step: number } | null = null;

  constructor(private root: HTMLElement, private host: RollHost) {
    this.cv = root.querySelector('canvas')!;
    this.g = this.cv.getContext('2d')!;
    this.msg = root.querySelector('.rmsg')!;
    this.barsSel = root.querySelector<HTMLSelectElement>('[name="rbars"]')!;

    root.querySelectorAll<HTMLInputElement>('input[name="rdeck"]').forEach((el) => el.addEventListener('change', () => { this.deck = Number(el.value); this.sync(true); }));
    root.querySelectorAll<HTMLInputElement>('input[name="rtrack"]').forEach((el) => el.addEventListener('change', () => { this.track = el.value as MelodyTrack; this.sync(true); }));
    root.querySelector<HTMLInputElement>('[name="rchroma"]')!.addEventListener('change', (e) => { this.chromatic = (e.target as HTMLInputElement).checked; this.layout(); });
    root.querySelector<HTMLSelectElement>('[name="rdensity"]')!.addEventListener('change', (e) => { this.density = Number((e.target as HTMLSelectElement).value) as Density; });
    this.barsSel.addEventListener('change', () => {
      this.bars = Number(this.barsSel.value);
      this.data = { bars: this.bars, notes: this.data.notes.filter((n) => n.step < this.bars * 16) };
      this.commit($t`마디 수를 바꿨어요`);
    });
    root.querySelector('.rgen')!.addEventListener('click', () => this.generate());
    root.querySelector('.rclear')!.addEventListener('click', () => { this.data = { bars: this.bars, notes: [] }; this.commit($t`모두 지웠어요`); });
    root.querySelector('.rundo')!.addEventListener('click', () => this.undoLast());

    root.querySelector('.rslide')!.addEventListener('click', (e) => {
      this.slideTool = !this.slideTool;
      (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(this.slideTool));
      if (this.prog) { if (this.slideTool) this.say($t`음을 누르면 다음 음까지 이어져서 미끄러져요. 다시 누르면 풀려요. (이 단추 없이 Shift를 누른 채 음을 눌러도 돼요)`); else this.sync(true); }
    });
    this.cv.addEventListener('pointerdown', (e) => this.down(e));
    this.cv.addEventListener('pointermove', (e) => this.move(e));
    this.cv.addEventListener('pointerup', () => this.up());
    this.cv.addEventListener('pointercancel', () => this.up());
    this.cv.addEventListener('pointerleave', () => { this.hover = null; this.draw(); });
    this.cv.addEventListener('contextmenu', (e) => e.preventDefault());
    new ResizeObserver(() => this.layout()).observe(root.querySelector('.rscroll')!);
  }

  /** re-read the deck's code; `force` also resets the bar count from the code */
  sync(force = false) {
    const src = this.host.getText(this.deck);
    if (!force && src === this.lastSrc) return;
    this.lastSrc = src;
    const r = parse(src);
    const found = findLine(src, this.track);
    // only errors on this track's own line or on the scale line (which sets the pitches) stop the roll;
    // a mistake on another line (say the pad) leaves this track readable
    const badLines = new Set(r.errors.map((e) => e.line));
    const scaleLine = src.split('\n').findIndex((l) => /^\s*scale\b/i.test(l));
    const name = this.track === 'bass' ? $t`베이스` : $t`플럭`;
    if (found && badLines.has(found.index)) { this.prog = null; this.say($t`${name} 줄(${found.index + 1}번째 줄)에 오류가 있어서 피아노 롤을 그릴 수 없어요. 편집기에서 그 줄의 빨간 부분을 먼저 고쳐 주세요.`, 'err'); this.draw(); return; }
    if (scaleLine >= 0 && badLines.has(scaleLine)) { this.prog = null; this.say($t`scale 줄(${scaleLine + 1}번째 줄)에 오류가 있어서 음 높이를 정할 수 없어요. 그 줄을 먼저 고쳐 주세요.`, 'err'); this.draw(); return; }
    this.prog = r.program ?? r.partial;
    const otherErr = r.program ? '' : $t` 다만 다른 줄(${[...badLines].map((l) => l + 1).join(', ')}번째 줄)에 오류가 있어서, 그 줄을 고치기 전까지는 덱 ${'AB'[this.deck]}가 마지막으로 문제없던 코드로 계속 연주해요. 여기서 바꾼 것도 그때부터 들려요.`;
    if (!found) {
      this.data = { bars: this.bars, notes: [] };
      this.say($t`덱 ${'AB'[this.deck]}에는 아직 ${this.track === 'bass' ? $t`베이스` : $t`플럭`} 줄이 없어요. 칸을 누르거나 "멜로디 만들기"를 누르면 새 줄이 생겨요.`);
    } else if (this.track === 'pluck' && isArp(found.line)) {
      this.data = { bars: this.bars, notes: [] };
      this.say($t`지금 플럭은 화음을 자동으로 펼치는 아르페지오(arp)예요. 여기서 음을 찍거나 멜로디를 만들면, 직접 쓴 멜로디로 바뀌어요.`);
    } else {
      this.data = lineToRoll(this.prog, this.track, found.line);
      if (force || this.data.bars !== this.bars) this.bars = this.data.bars;
      this.data.bars = this.bars;
      this.say((this.deck === this.host.audibleDeck() ? $t`칸을 누르면 음이 생기고, 오른쪽으로 끌면 길어져요. 음을 다시 누르면 지워져요.` : $t`덱 ${'AB'[this.deck]}는 지금 크로스페이더 때문에 안 들려요. 편집은 되지만, 들으려면 크로스페이더를 ${'AB'[this.deck]} 쪽으로 옮기세요.`) + otherErr, otherErr ? 'err' : '');
    }
    if (![...this.barsSel.options].some((o) => o.value === String(this.bars))) this.barsSel.add(new Option($t`${this.bars}마디`, String(this.bars)));
    this.barsSel.value = String(this.bars);
    this.layout();
  }

  setStep(step: number) {
    this.playStep = step;
    this.draw();
  }

  private say(text: string, kind = '') {
    this.msg.textContent = text;
    this.msg.className = `rmsg ${kind}`;
  }

  // ---------- rows and size ----------
  private layout() {
    if (!this.prog) return;
    const base = this.trackRoot();
    const lo = base - (this.track === 'bass' ? 5 : 3);
    const hi = base + (this.track === 'bass' ? 19 : 27);
    let min = lo, max = hi;
    for (const n of this.data.notes) { min = Math.min(min, n.midi); max = Math.max(max, n.midi); }
    const rows: number[] = [];
    for (let m = max; m >= min; m--) if (this.chromatic || this.inScale(m)) rows.push(m);
    // keep notes outside the scale visible even in scale-only mode
    for (const n of this.data.notes) if (!rows.includes(n.midi)) rows.push(n.midi);
    this.rows = rows.sort((a, b) => b - a);
    const wrap = this.root.querySelector<HTMLElement>('.rscroll')!;
    const cols = this.bars * 16;
    this.cellW = Math.max(14, (wrap.clientWidth - 2 - KEY_W) / cols);
    const w = Math.floor(KEY_W + cols * this.cellW), h = HEAD_H + this.rows.length * ROW_H;
    const dpr = window.devicePixelRatio || 1;
    this.cv.width = w * dpr; this.cv.height = h * dpr;
    this.cv.style.width = `${w}px`; this.cv.style.height = `${h}px`;
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  }

  private trackRoot() {
    const p = this.prog!;
    const lo = this.track === 'bass' ? 28 : 55;
    return lo + (((p.root - lo) % 12) + 12) % 12;
  }
  private inScale(m: number) {
    const rel = (((m - this.trackRoot()) % 12) + 12) % 12;
    return this.prog!.scale.includes(rel);
  }
  private degOf(m: number): number | null {
    const base = this.trackRoot(), rel = m - base, oct = Math.floor(rel / 12);
    const idx = this.prog!.scale.indexOf(rel - oct * 12);
    return idx < 0 ? null : idx + oct * this.prog!.scale.length;
  }

  // ---------- drawing ----------
  draw() {
    const g = this.g, W = this.cv.clientWidth || 0, cw = this.cellW;
    g.clearRect(0, 0, W, this.cv.height);
    if (!this.prog) return;
    const cols = this.bars * 16;
    const ink = LOOK.roll;
    const accent = LOOK.accent[this.deck];

    // chord names above each bar
    g.font = '600 11px ui-monospace, Menlo, monospace';
    g.textBaseline = 'middle';
    for (let b = 0; b < this.bars; b++) {
      const ch = chordAtBar(this.prog, b);
      g.fillStyle = ink.head;
      g.fillText(ch.name, KEY_W + b * 16 * cw + 6, HEAD_H / 2);
    }

    this.rows.forEach((m, r) => {
      const y = HEAD_H + r * ROW_H;
      const deg = this.degOf(m);
      const isRoot = deg !== null && deg % this.prog!.scale.length === 0;
      // row background: chord tones of each bar glow faintly so it is easy to pick notes that fit
      g.fillStyle = deg === null ? ink.out : isRoot ? ink.root : ink.row;
      g.fillRect(KEY_W, y, cols * cw, ROW_H);
      if (deg !== null) {
        for (let b = 0; b < this.bars; b++) {
          if (isChordTone(this.prog!, chordAtBar(this.prog!, b), deg)) {
            g.fillStyle = accent;
            g.globalAlpha = 0.09;
            g.fillRect(KEY_W + b * 16 * cw, y, 16 * cw, ROW_H);
            g.globalAlpha = 1;
          }
        }
      }
      // key label: scale degree and note name
      g.fillStyle = isRoot ? ink.keyRoot : ink.key;
      g.fillRect(0, y, KEY_W - 2, ROW_H - 1);
      g.fillStyle = deg === null ? ink.labelOut : isRoot ? ink.labelRoot : ink.label;
      const label = deg === null ? '' : String((deg % this.prog!.scale.length + this.prog!.scale.length) % this.prog!.scale.length + 1);
      g.fillText(label, 8, y + ROW_H / 2);
      g.fillStyle = ink.note;
      g.fillText(`${NAMES[m % 12]}${Math.floor(m / 12) - 1}`, 26, y + ROW_H / 2);
      g.fillStyle = ink.rule;
      g.fillRect(KEY_W, y + ROW_H - 1, cols * cw, 1);
    });

    // vertical lines: steps, beats, bars
    for (let c = 0; c <= cols; c++) {
      g.fillStyle = c % 16 === 0 ? ink.bar : c % 4 === 0 ? ink.beat : ink.step;
      g.fillRect(KEY_W + c * cw - (c % 16 === 0 ? 1 : 0), HEAD_H, c % 16 === 0 ? 2 : 1, this.rows.length * ROW_H);
    }

    // hover cell
    if (this.hover && !this.drag) {
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(KEY_W + this.hover.step * cw, HEAD_H + this.hover.row * ROW_H, cw, ROW_H - 1);
    }

    // notes
    for (const n of this.data.notes) {
      const r = this.rows.indexOf(n.midi);
      if (r < 0 || n.step >= cols) continue;
      const x = KEY_W + n.step * cw + 1, y = HEAD_H + r * ROW_H + 2;
      const w = Math.min(n.len, cols - n.step) * cw - 2, h = ROW_H - 5;
      const playing = this.playStep >= 0 && (this.playStep % cols) >= n.step && (this.playStep % cols) < n.step + n.len;
      g.fillStyle = accent;
      g.globalAlpha = playing ? 1 : this.inScale(n.midi) ? 0.82 : 0.5;
      g.beginPath();
      g.roundRect(x, y, w, h, 4);
      g.fill();
      g.globalAlpha = 1;
      if (playing) { g.shadowColor = accent; g.shadowBlur = 10; g.fill(); g.shadowBlur = 0; }
    }

    // slides: a white line from the end of a note to the height of the next one
    g.lineCap = 'round';
    for (const n of this.data.notes) {
      const r = this.rows.indexOf(n.midi), nx = this.slides(n) ? this.after(n) : null;
      if (r < 0 || !nx || n.step >= cols) continue;
      const y0 = HEAD_H + r * ROW_H + ROW_H / 2 - 0.5, y1 = HEAD_H + this.rows.indexOf(nx.note.midi) * ROW_H + ROW_H / 2 - 0.5;
      const xe = KEY_W + (n.step + n.len) * cw, wrap = nx.note.step <= n.step;
      const x0 = xe - Math.min(cw * 0.55, 14), x1 = wrap ? Math.min(xe, KEY_W + cols * cw) - 2 : xe + Math.min(cw * 0.4, 9);
      const path = () => { g.beginPath(); g.moveTo(x0, y0); if (nx.gap > 0) g.lineTo(xe + 4, y0); else if (wrap) g.lineTo(x1, y0 + Math.sign(y1 - y0) * 6); else g.bezierCurveTo(xe + 2, y0, xe - 4, y1, x1, y1); g.stroke(); };
      // with a rest in between nothing slides yet, so the line stays short and faint
      g.globalAlpha = nx.gap > 0 ? 0.45 : 1;
      g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 5; path();
      g.strokeStyle = '#fff'; g.lineWidth = 2.4; path();
      g.globalAlpha = 1;
    }

    // playhead
    if (this.playStep >= 0) {
      const c = this.playStep % cols;
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(KEY_W + c * cw, HEAD_H, 2, this.rows.length * ROW_H);
    }
  }

  // ---------- editing ----------
  private cellAt(e: PointerEvent): { row: number; step: number } | null {
    const rect = this.cv.getBoundingClientRect();
    const x = e.clientX - rect.left - KEY_W, y = e.clientY - rect.top - HEAD_H;
    if (x < 0 || y < 0) return null;
    const step = Math.floor(x / this.cellW), row = Math.floor(y / ROW_H);
    if (row >= this.rows.length || step >= this.bars * 16) return null;
    return { row, step };
  }

  private down(e: PointerEvent) {
    if (!this.prog) return;
    const c = this.cellAt(e);
    if (!c) return;
    e.preventDefault();
    this.cv.setPointerCapture(e.pointerId);
    this.moved = false;
    const midi = this.rows[c.row];
    const hit = this.data.notes.find((n) => n.midi === midi && c.step >= n.step && c.step < n.step + n.len);
    if (this.slideTool || e.shiftKey) { if (hit) this.toggleSlide(hit); return; }
    if (hit) {
      // pressing a note deletes it on release, or changes its length when dragged
      this.pressedNote = hit;
      this.drag = { note: hit, origin: hit.step };
      return;
    }
    this.pushUndo();
    this.clearSpan(c.step, 1);
    const note: Note = { step: c.step, len: 1, midi };
    this.data.notes.push(note);
    this.pressedNote = null;
    this.drag = { note, origin: c.step };
    this.host.preview(this.deck, this.track, midi);
    this.draw();
  }

  /** the note after this one, going round to the first note of the loop, and how many steps away it starts */
  private after(n: Note): { note: Note; gap: number } | null {
    const list = [...this.data.notes].sort((a, b) => a.step - b.step), i = list.indexOf(n);
    if (list.length < 2) return null;
    const note = list[(i + 1) % list.length];
    return { note, gap: note.step - n.step + (i + 1 === list.length ? this.bars * 16 : 0) - n.len };
  }
  private slides(n: Note) { return !!n.text && !!splitMark(n.text).slide; }
  private toggleSlide(n: Note) {
    const nx = this.after(n);
    if (!nx) { this.say($t`음이 하나뿐이라 미끄러질 다음 음이 없어요. 음을 하나 더 찍어 보세요.`); return; }
    this.pushUndo();
    const on = !this.slides(n);
    n.text = joinMark({ ...splitMark(n.text ?? midiToToken(this.prog!, this.track, n.midi)), slide: on });
    // a slide needs the next note to start where this one ends, so the note is held until then
    if (on) n.len = Math.min(n.len + nx.gap, this.bars * 16 - n.step);
    this.commit(on ? $t`이 음은 다음 음으로 미끄러져요.` : $t`이 음은 이제 미끄러지지 않아요.`);
  }

  private move(e: PointerEvent) {
    const c = this.cellAt(e);
    if (!this.drag) {
      const h = c ? { row: c.row, step: c.step } : null;
      if (h?.row !== this.hover?.row || h?.step !== this.hover?.step) { this.hover = h; this.draw(); }
      return;
    }
    if (!c) return;
    const n = this.drag.note;
    const len = Math.max(1, c.step - n.step + 1);
    if (len !== n.len) {
      if (!this.moved && this.pressedNote) this.pushUndo();
      this.moved = true;
      n.len = len;
      // a longer note swallows the notes it now covers
      this.data.notes = this.data.notes.filter((o) => o === n || o.step + o.len <= n.step || o.step >= n.step + n.len);
      this.draw();
    }
  }

  private up() {
    if (!this.drag) return;
    if (this.pressedNote && !this.moved) {
      this.pushUndo();
      this.data.notes = this.data.notes.filter((n) => n !== this.pressedNote);
    }
    this.drag = null;
    this.pressedNote = null;
    this.commit();
  }

  /** remove or shorten notes so that [step, step+len) is free (one note at a time, like a real bass or lead) */
  private clearSpan(step: number, len: number) {
    const out: Note[] = [];
    for (const n of this.data.notes) {
      const end = n.step + n.len;
      if (end <= step || n.step >= step + len) out.push(n);
      else if (n.step < step) { n.len = step - n.step; out.push(n); }
    }
    this.data.notes = out;
  }

  private pushUndo() {
    this.undo.push(`${this.deck}\u0000${this.host.getText(this.deck)}`);
    if (this.undo.length > 50) this.undo.shift();
  }

  private undoLast() {
    const last = this.undo.pop();
    if (!last) { this.say($t`되돌릴 편집이 없어요.`); return; }
    const [d, text] = last.split('\u0000');
    this.host.setText(Number(d), text);
    this.sync(true);
    this.say($t`한 단계 되돌렸어요.`);
  }

  private commit(note?: string) {
    if (!this.prog) return;
    this.data.bars = this.bars;
    const body = this.data.notes.length ? rollToBody(this.prog, this.track, this.data) : Array.from({ length: this.bars }, () => '. . . . . . . . . . . . . . . .').join(' | ');
    const src = setTrackLine(this.host.getText(this.deck), this.track, body);
    this.lastSrc = src;
    this.host.setText(this.deck, src);
    this.layout();
    if (note) this.say(note);
  }

  private generate() {
    if (!this.prog) return;
    this.pushUndo();
    // bars: follow the chord progression when there is one, otherwise the bar count chosen above
    const pad = this.prog.tracks.pad;
    if (pad && pad.type === 'chords') {
      const span = pad.chords.length * pad.every;
      if ([1, 2, 4, 8].includes(span) && span >= 2) this.bars = span;
    }
    this.data = generate(this.prog, this.track, this.bars, this.density, (Math.random() * 2 ** 32) >>> 0);
    this.commit(this.track === 'bass'
      ? $t`화음의 근음과 5도, 옥타브로 베이스를 만들었어요. 마음에 안 들면 한 번 더 누르세요.`
      : $t`첫 마디에서 짧은 동기를 만들고, 화음이 바뀔 때마다 그 화음의 음으로 옮겨 반복한 뒤 셋째 마디에서 대답하고 넷째 마디에서 길게 끝나는 멜로디예요. 한 번 더 누르면 새로 만들어요.`);
  }
}
