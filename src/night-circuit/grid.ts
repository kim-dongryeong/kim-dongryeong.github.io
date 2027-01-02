// The light grid: one deck's code drawn as rows of lamps.
// Press a lamp and the instrument plays there. Every edit is written back into the deck's code.

import { type Program, type TrackName, TRACKS, TRACK_KO, WAVES, euclid } from './lang';
import {
  LAMP, STARTER, SCALE_INFO, WAVE_INFO, WOBBLES, ROOTS, rootLabel, isDrum, isSample, asNotes, sampleNotes, readLine, writeLine, setSetting, toBars, fromBars, splitMark, joinMark,
  noteLen, putNote, fixTies, regrid, nextNote, readPad, writePad, chordChoices, chordInfo, parseChord, noteChoices, pitchHeight, degName, type PadLine,
} from './model';
import { openPop, closePop, reanchorPop, popOpen } from './pop';
import { t, tr as T } from './i18n';

export interface GridHost {
  text(): string;
  /** replace the code and apply it; `merge` joins this edit with the previous one in the undo history */
  edit(text: string, merge?: boolean): void;
  /** the program built from every line that can be read, even while another line has an error */
  prog(): Program;
  playing(): boolean;
  hearDrum(tr: TrackName, accent: boolean, open: boolean, ghost?: boolean): void;
  hearNote(tr: TrackName, midi: number): void;
  hearChord(deg: number, seventh: boolean): void;
}

/** how far a sound file is moved from its recorded pitch */
const semis = (n: number) => (n ? (n > 0 ? '+' : '−') + Math.abs(n) : t`그대로`);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const ICON = {
  more: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="4" cy="10" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="16" cy="10" r="1.7"/></svg>',
  plus: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};

/** chord progressions many songs are built on, written as scale steps */
const MINOR_PROGS = ['i VI III VII', 'i iv v i', 'i7 VI7 iv7 v7', 'i VII VI VII', 'i iv VII III', 'i v VI iv'];
const MAJOR_PROGS = ['I V vi IV', 'vi IV I V', 'ii7 V7 I7 vi7', 'I vi IV V', 'IV V iii vi', 'I7 iii7 IV7 V7'];

type Brush = 'x' | 'X' | 'o' | ',';

export class LightGrid {
  view = 0;
  follow = true;
  brush: Brush = 'x';
  chance = false;
  private rows = new Map<TrackName, { el: HTMLElement; html: string; cells: HTMLElement[]; n: number }>();
  private lit: HTMLElement[] = [];
  private bars = 1;
  private paint: { tr: TrackName; tok: string; last: number; merge: boolean } | null = null;
  private body: HTMLElement;
  private head: HTMLElement;
  private foot: HTMLElement;
  private barBtns: HTMLElement;
  private step = -1;

  constructor(private root: HTMLElement, private app: HTMLElement, private host: GridHost) {
    root.innerHTML = '<div class="ghead"></div><div class="gtools"></div><div class="gbody"></div><div class="gfoot"></div>';
    this.head = root.querySelector('.ghead')!;
    const tools = root.querySelector<HTMLElement>('.gtools')!;
    this.body = root.querySelector('.gbody')!;
    this.foot = root.querySelector('.gfoot')!;
    tools.innerHTML = `<div class="brushes" role="radiogroup" aria-label="${t`누르면 켜지는 불빛 종류`}">
        <button type="button" role="radio" data-brush="x"><i class="lamp"></i>${t`보통`}</button>
        <button type="button" role="radio" data-brush="X"><i class="lamp acc"></i>${t`세게`}</button>
        <button type="button" role="radio" data-brush="o"><i class="lamp open"></i>${t`길게`}</button>
        <button type="button" role="radio" data-brush="," title="${t`들릴 듯 말 듯 아주 여리게 쳐요. 큰 소리 사이에 넣으면 사람이 치는 것 같아져요`}"><i class="lamp" style="width:7px;height:7px;opacity:.6"></i>${t`여리게`}</button>
        <button type="button" class="chance" aria-pressed="false" title="${t`켜 두면 누른 칸이 두 번에 한 번꼴로만 울려서, 반복해도 조금씩 달라져요`}"><i class="lamp half"></i>${t`가끔만`}</button>
      </div><div class="gbars" aria-label="${t`보이는 마디`}"></div>`;
    this.barBtns = tools.querySelector('.gbars')!;
    tools.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (!b) return;
      if (b.dataset.brush) this.brush = b.dataset.brush as Brush;
      else if (b.classList.contains('chance')) this.chance = !this.chance;
      else if (b.dataset.bar) { this.view = Number(b.dataset.bar); this.follow = false; }
      else if (b.dataset.follow) this.follow = !this.follow;
      this.markTools(); this.render();
    });
    this.body.addEventListener('pointerdown', (e) => this.down(e));
    this.body.addEventListener('pointermove', (e) => this.move(e));
    for (const k of ['pointerup', 'pointercancel']) this.body.addEventListener(k, () => { this.paint = null; });
    this.body.addEventListener('click', (e) => this.click(e));
    this.body.addEventListener('keydown', (e) => this.key(e));
    this.body.addEventListener('change', (e) => this.change(e));
    this.body.addEventListener('input', (e) => this.slide(e));
    this.foot.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-add]');
      if (b) { const k = b.dataset.add as TrackName; this.host.edit(writeLine(this.host.text(), k, STARTER[k])); }
    });
    this.head.addEventListener('change', (e) => this.setKey(e.target as HTMLSelectElement));
    this.head.addEventListener('input', (e) => {
      const el = e.target as HTMLInputElement;
      if (el.type !== 'range') return;
      const v = Number(el.value);
      this.host.edit(setSetting(this.host.text(), el.name, v ? String(v) : null), true);
    });
    this.markTools();
  }

  // ------------------------------------------------------------------ drawing
  private markTools() {
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-brush]')) b.setAttribute('aria-checked', String(b.dataset.brush === this.brush));
    this.root.querySelector('.chance')!.setAttribute('aria-pressed', String(this.chance));
  }

  sync() {
    const src = this.host.text(), p = this.host.prog();
    // key, swing and vinyl
    const [, scale = 'minor'] = p.scaleName.split(' ');
    const alias: Record<string, string> = { aeolian: 'minor', ionian: 'major' };
    const sc = alias[scale] ?? scale;
    const rootIdx = p.root;
    const headKey = `${rootIdx}|${sc}|${p.scaleName}`;
    if (this.head.dataset.key !== headKey) {
      this.head.dataset.key = headKey;
      this.head.innerHTML = `<label class="gkey"><span>${t`조`}</span><select name="root" aria-label="${t`으뜸음`}">${ROOTS.map((r, i) => `<option value="${r}"${i === rootIdx ? ' selected' : ''}>${rootLabel(r)}</option>`).join('')}</select>
        <select name="scale" aria-label="${t`음계`}">${SCALE_INFO.map((s) => `<option value="${s.id}"${s.id === sc ? ' selected' : ''}>${s.name()} · ${s.mood()}</option>`).join('')}</select></label>
        <label class="gsl" title="${t`짝수 번째 칸을 살짝 늦춰서 통통 튀게 만들어요`}"><span>${t`스윙`}</span><input type="range" name="swing" min="0" max="0.6" step="0.02" /></label>
        <label class="gsl" title="${t`오래된 레코드의 지직거리는 잡음`}"><span>${t`바이닐`}</span><input type="range" name="vinyl" min="0" max="1" step="0.05" /></label>`;
    }
    for (const [n, v] of [['swing', p.swing], ['vinyl', p.vinyl]] as const) {
      const el = this.head.querySelector<HTMLInputElement>(`[name=${n}]`)!;
      if (document.activeElement !== el) el.value = String(v);
    }
    // how many bars the longest line has
    let bars = 1;
    for (const k of TRACKS) {
      const l = readLine(src, k);
      if (!l) continue;
      if (k === 'pad') { const pad = readPad(l.body); if (pad.hits) bars = Math.max(bars, pad.hits.length); }
      else if (k !== 'air' && !/^arp\b/.test(l.body)) bars = Math.max(bars, toBars(l.body).length);
    }
    this.bars = bars;
    if (this.view >= bars) this.view = 0;
    const bk = `${bars}|${this.view}|${this.follow}`;
    if (this.barBtns.dataset.key !== bk) {
      this.barBtns.dataset.key = bk;
      this.barBtns.innerHTML = bars === 1 ? '' : `<span>${t`마디`}</span>${Array.from({ length: bars }, (_, i) => `<button type="button" data-bar="${i}" aria-pressed="${i === this.view}">${i + 1}</button>`).join('')}<button type="button" data-follow="1" aria-pressed="${this.follow}" title="${t`재생 중인 마디를 자동으로 보여 줘요`}">${t`따라가기`}</button>`;
    }
    this.render();
    const missing = TRACKS.filter((k) => !readLine(src, k));
    const fk = missing.join();
    if (this.foot.dataset.key !== fk) {
      this.foot.dataset.key = fk;
      this.foot.innerHTML = missing.length ? `<span>${t`악기 더하기`}</span>` + missing.map((k) => `<button type="button" data-add="${k}" style="--lamp:${LAMP[k]}">${ICON.plus}${T(TRACK_KO[k])}</button>`).join('') : '';
    }
  }

  private render() {
    const src = this.host.text(), p = this.host.prog();
    const seen = new Set<TrackName>();
    let prev: HTMLElement | null = null;
    for (const k of TRACKS) {
      const l = readLine(src, k);
      if (!l) continue;
      seen.add(k);
      let row = this.rows.get(k);
      if (!row) {
        const el = document.createElement('div');
        el.className = `grow ${isDrum(k) ? 'drum' : k}`;
        el.dataset.t = k;
        el.style.setProperty('--lamp', LAMP[k]);
        row = { el, html: '', cells: [], n: 16 };
        this.rows.set(k, row);
      }
      if (row.el.parentElement !== this.body || row.el.previousElementSibling !== prev) { if (prev) prev.after(row.el); else this.body.prepend(row.el); }
      prev = row.el;
      const html = this.rowHtml(k, l.body, p);
      if (row.html !== html) {
        const act = document.activeElement as HTMLElement | null;
        const fi = act && row.el.contains(act) ? act.dataset.i ?? act.dataset.c : undefined;
        const fsel = act?.dataset.i !== undefined ? 'data-i' : 'data-c';
        const pick = row.el.querySelector<HTMLElement>('.picking');
        const pickSel = pick ? (pick.dataset.i !== undefined ? `[data-i="${pick.dataset.i}"]` : pick.dataset.c !== undefined ? `[data-c="${pick.dataset.c}"]` : '.gmore') : '';
        row.html = html;
        row.el.innerHTML = html;
        row.cells = [...row.el.querySelectorAll<HTMLElement>('.cells > [data-i]')];
        row.n = row.cells.length || 16;
        if (fi !== undefined) row.el.querySelector<HTMLElement>(`[${fsel}="${fi}"]`)?.focus({ preventScroll: true });
        if (pickSel && popOpen()) reanchorPop(row.el.querySelector(pickSel));
      }
    }
    for (const [k, row] of this.rows) if (!seen.has(k)) { row.el.remove(); this.rows.delete(k); }
    this.setStep(this.step);
  }

  private rowHtml(k: TrackName, body: string, p: Program): string {
    const name = T(TRACK_KO[k]);
    const label = `<span class="gname"><i class="gled"></i>${name}</span>`;
    const more = `<button type="button" class="gmore" aria-label="${t`${name} 더 보기`}">${ICON.more}</button>`;
    if (k === 'air') {
      const on = p.tracks.air?.type === 'air' ? p.tracks.air.density : 0;
      return `${label}<label class="gair"><span>${t`드문드문`}</span><input type="range" min="0" max="1" step="0.05" value="${on}" aria-label="${t`공기 소리가 얼마나 자주 나는지`}" /><span>${t`가득`}</span></label>${more}`;
    }
    if (k === 'pad') {
      const pad = readPad(body);
      const chips = pad.chords.map((tok, i) => {
        const c = parseChord(tok);
        const inf = c ? chordInfo(p, c.deg, c.seventh) : null;
        return `<button type="button" class="chip ${inf ? inf.role : 'rest'}" data-c="${i}"><b>${inf ? inf.name : t`쉼`}</b><small>${inf ? inf.roman : '.'}</small></button>`;
      }).join('');
      const hits = pad.hits ? `<div class="cells hits" data-beat="${this.pick(pad.hits).length / 4}" style="--n:${this.pick(pad.hits).length}">${this.pick(pad.hits).map((tok, i) => this.drumCell(tok, i, k)).join('')}</div>` : '';
      return `${label}<div class="gpad"><div class="chips">${chips}<button type="button" class="addchip" data-c="new" aria-label="${t`화음 더하기`}">${ICON.plus}</button></div>${hits}
        <div class="popts"><label>${t`화음 하나를`} <select data-every>${[1, 2, 3, 4, 8, 16].concat([1, 2, 3, 4, 8, 16].includes(pad.every) ? [] : [pad.every]).map((n) => `<option value="${n}"${n === pad.every ? ' selected' : ''}>${t`${n}마디씩`}</option>`).join('')}</select></label>
        <label><select data-hits><option value="0"${pad.hits ? '' : ' selected'}>${t`길게 깔기`}</option><option value="1"${pad.hits ? ' selected' : ''}>${t`리듬으로 치기`}</option></select></label></div></div>${more}`;
    }
    if (/^arp\b/.test(body)) {
      const a = p.tracks.pluck?.type === 'arp' ? p.tracks.pluck : { mode: 'up', rate: 16, octaves: 1 };
      const opt = (v: string | number, l: string, cur: string | number) => `<option value="${v}"${v === cur ? ' selected' : ''}>${l}</option>`;
      return `${label}<div class="garp"><span class="arpnote">${t`화음을 따라 자동으로`}</span>
        <select data-arp="mode" aria-label="${t`방향`}">${opt('up', t`위로`, a.mode)}${opt('down', t`아래로`, a.mode)}${opt('updown', t`오르내리기`, a.mode)}${opt('random', t`무작위`, a.mode)}</select>
        <select data-arp="rate" aria-label="${t`빠르기`}">${[4, 6, 8, 12, 16, 24, 32].concat([4, 6, 8, 12, 16, 24, 32].includes(a.rate) ? [] : [a.rate]).map((n) => opt(n, t`한 마디에 ${n}번`, a.rate)).join('')}</select>
        <select data-arp="oct" aria-label="${t`옥타브`}">${[1, 2, 3, 4].map((n) => opt(n, t`${n}옥타브`, a.octaves)).join('')}</select>
        <button type="button" class="tonotes">${t`직접 찍기`}</button></div>${more}`;
    }
    const bars = toBars(body), bar = this.pick(bars);
    const rep = bars.length < this.bars ? `<small class="rep" title="${t`이 줄은 ${bars.length}마디짜리라서 계속 반복돼요`}">×${Math.round((this.bars / bars.length) * 10) / 10}</small>` : '';
    const cells = !asNotes(k, body) ? bar.map((tok, i) => this.drumCell(tok, i, k)).join('') : this.noteCells(bars, k, p);
    return `<span class="gname"><i class="gled"></i>${name}${rep}</span><div class="cells" data-beat="${bar.length / 4}" style="--n:${bar.length}">${cells}</div>${more}`;
  }
  private pick<X>(bars: X[]): X { return bars[this.view % bars.length]; }

  private drumCell(tok: string, i: number, k: TrackName): string {
    const m = splitMark(tok);
    const ghost = m.core === ',', on = ghost || /^[xo]$/i.test(m.core);
    const acc = m.accent || m.core === 'X' || m.core === 'O', open = m.core.toLowerCase() === 'o';
    const what = on ? [acc ? t`세게` : ghost ? t`여리게` : t`보통`, open ? t`길게` : '', m.chance ? t`가끔만` : ''].filter(Boolean).join(', ') : t`꺼짐`;
    return `<button type="button" data-i="${i}" tabindex="${i ? -1 : 0}" class="cell${on ? ' on' : ''}${acc ? ' acc' : ''}${open ? ' open' : ''}${m.chance ? ' half' : ''}" aria-label="${t`${T(TRACK_KO[k])} ${i + 1}번째 칸: ${what}`}"><i${ghost ? ' style="width:min(10px,60%);opacity:.6"' : ''}></i></button>`;
  }
  private noteCells(bars: string[][], k: TrackName, p: Program): string {
    const bar = this.pick(bars), at = this.view % bars.length;
    let out = '', cur = '', from = 0;
    bar.forEach((tok, i) => {
      const rest = tok === '.', tie = tok === '~' || tok === '_';
      if (rest) cur = ''; else if (!tie) { cur = tok; from = i; }
      const end = !rest && bar[i + 1] !== '~' && bar[i + 1] !== '_';
      const m = splitMark(tie ? cur : tok);
      const h = cur ? pitchHeight(p, k, cur) : 0;
      const dn = /^(\d{1,2})/.exec(m.core);
      const name = cur ? isSample(k) ? (m.core.toLowerCase() === 'x' ? '1' : m.core === ',' ? '·' : m.core) : (m.core.toLowerCase() === 'x' ? degName(p, 0) : dn ? degName(p, Number(dn[1]) - 1) : m.core) : '';
      // the glide mark sits where the note ends, pointing at the note it runs into
      const slide = end && m.slide && i >= from && !!nextNote(bars, at, i);
      const cls = rest ? 'cell note' : `cell note on${tie ? ' tie' : ''}${end ? ' end' : ''}${slide ? ' slide' : ''}${m.accent ? ' acc' : ''}${m.chance ? ' half' : ''}`;
      out += `<button type="button" data-i="${i}" tabindex="${i ? -1 : 0}" class="${cls}" aria-label="${t`${T(TRACK_KO[k])} ${i + 1}번째 칸: ${(name || t`쉼`) + (slide ? ', ' + t`다음 음으로 미끄러짐` : '')}`}"${cur ? ` style="--h:${h.toFixed(3)}"` : ''}><i>${!tie && !rest ? name : ''}</i></button>`;
    });
    return out;
  }

  // ------------------------------------------------------------------ playhead
  setStep(step: number) {
    this.step = step;
    for (const el of this.lit) el.classList.remove('now');
    this.lit = [];
    if (step < 0) return;
    const bar = Math.floor(step / 16), s = step % 16;
    if (this.follow && this.bars > 1 && !popOpen() && !this.paint && !this.held) {
      const v = bar % this.bars;
      if (v !== this.view) { this.view = v; this.sync(); return; }
    }
    for (const [k, row] of this.rows) {
      const el = row.cells[Math.floor((s * row.n) / 16)];
      if (el) { el.classList.add('now'); this.lit.push(el); }
      if (k === 'pad') {
        const pad = this.host.prog().tracks.pad;
        if (pad?.type === 'chords' && pad.chords.length) {
          const c = row.el.querySelector<HTMLElement>(`[data-c="${Math.floor(bar / pad.every) % pad.chords.length}"]`);
          if (c) { c.classList.add('now'); this.lit.push(c); }
        }
      }
    }
  }
  /** flash the name lamp of an instrument when it sounds */
  flash(k: TrackName) {
    const led = this.rows.get(k)?.el.querySelector<HTMLElement>('.gled');
    led?.animate?.([{ opacity: 1, transform: 'scale(1.5)' }, { opacity: 0.35, transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' });
  }

  // ------------------------------------------------------------------ editing
  private trackOf(el: Element): TrackName | null { return (el.closest<HTMLElement>('.grow')?.dataset.t as TrackName) ?? null; }

  private setDrum(k: TrackName, i: number, tok: string, merge: boolean) {
    const src = this.host.text(), l = readLine(src, k);
    if (!l) return;
    if (k === 'pad') {
      const pad = readPad(l.body);
      if (!pad.hits) return;
      pad.hits[this.view % pad.hits.length][i] = tok;
      this.host.edit(writeLine(src, k, writePad(pad)), merge);
    } else {
      const bars = toBars(l.body), b = this.view % bars.length;
      bars[b] = putNote(bars[b], i, tok);
      this.host.edit(writeLine(src, k, fromBars(fixTies(bars))), merge);
    }
    if (tok !== '.' && !this.host.playing()) {
      if (k === 'pad') { const c = parseChord(readPad(l.body).chords[0] ?? ''); if (c) this.host.hearChord(c.deg, c.seventh); }
      else this.host.hearDrum(k, tok[0] === 'X' || tok[0] === 'O' || tok.includes('!'), tok[0].toLowerCase() === 'o', tok[0] === ',');
    }
  }
  private brushTok(k: TrackName): string {
    // only the hi-hat has an open sound; for the others the long brush is an ordinary hit
    const b = this.brush === 'o' && k !== 'hat' ? 'x' : this.brush;
    return b + (this.chance ? '?' : '');
  }
  private curTok(k: TrackName, i: number): string {
    const l = readLine(this.host.text(), k);
    if (!l) return '.';
    const bars = k === 'pad' ? readPad(l.body).hits : toBars(l.body);
    return bars ? bars[this.view % bars.length][i] ?? '.' : '.';
  }
  /** while a finger is down the view must not turn to the next bar, or the press lands on a redrawn cell and is lost */
  private held = false;
  private down(e: PointerEvent) {
    this.held = true;
    const free = () => setTimeout(() => { this.held = false; });
    addEventListener('pointerup', free, { once: true }); addEventListener('pointercancel', free, { once: true });
    const cell = (e.target as HTMLElement).closest<HTMLElement>('.cell:not(.note)');
    if (!cell || e.button > 0) return;
    const k = this.trackOf(cell)!, i = Number(cell.dataset.i);
    e.preventDefault();
    cell.focus({ preventScroll: true });
    const want = this.brushTok(k), tok = this.curTok(k, i) === want ? '.' : want;
    this.paint = { tr: k, tok, last: i, merge: true };
    try { this.body.setPointerCapture(e.pointerId); } catch { /* synthetic event */ }
    this.setDrum(k, i, tok, false);
  }
  private move(e: PointerEvent) {
    const pt = this.paint;
    if (!pt) return;
    const row = this.rows.get(pt.tr);
    const first = row?.cells[0], last = row?.cells[row.cells.length - 1];
    if (!row || !first || !last) return;
    const x0 = first.getBoundingClientRect().left, x1 = last.getBoundingClientRect().right;
    const i = Math.max(0, Math.min(row.n - 1, Math.floor(((e.clientX - x0) / (x1 - x0)) * row.n)));
    if (i === pt.last) return;
    const dir = Math.sign(i - pt.last);
    for (let j = pt.last + dir; ; j += dir) { if (this.curTok(pt.tr, j) !== pt.tok) this.setDrum(pt.tr, j, pt.tok, true); if (j === i) break; }
    pt.last = i;
  }
  private key(e: KeyboardEvent) {
    const cell = (e.target as HTMLElement).closest<HTMLElement>('.cell');
    if (!cell) return;
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d) {
      e.preventDefault();
      ((d < 0 ? cell.previousElementSibling : cell.nextElementSibling) as HTMLElement | null)?.focus();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const all = [...this.rows.values()].filter((r) => r.cells.length).sort((a, b) => (a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1));
      const at = all.findIndex((r) => r.el.contains(cell));
      const to = all[at + (e.key === 'ArrowUp' ? -1 : 1)];
      if (to) to.cells[Math.min(to.n - 1, Math.floor((Number(cell.dataset.i) / all[at].n) * to.n))].focus();
    } else if (e.key === 'Enter' && !cell.classList.contains('note')) {
      e.preventDefault();
      const k = this.trackOf(cell)!, i = Number(cell.dataset.i), want = this.brushTok(k);
      this.setDrum(k, i, this.curTok(k, i) === want ? '.' : want, false);
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      const k = this.trackOf(cell)!;
      if (cell.classList.contains('note')) this.setNote(k, Number(cell.dataset.i), '.', 1); else this.setDrum(k, Number(cell.dataset.i), '.', false);
    }
  }
  private click(e: MouseEvent) {
    const el = e.target as HTMLElement;
    const k = this.trackOf(el);
    if (!k) return;
    const note = el.closest<HTMLElement>('.cell.note');
    if (note) { this.openNote(k, Number(note.dataset.i), note); return; }
    const chip = el.closest<HTMLElement>('[data-c]');
    if (chip) { this.openChord(chip.dataset.c === 'new' ? -1 : Number(chip.dataset.c), chip); return; }
    const more = el.closest<HTMLElement>('.gmore');
    if (more) { this.openMore(k, more); return; }
    if (el.closest('.tonotes')) this.host.edit(writeLine(this.host.text(), 'pluck', '5 . . 3 . . 1 . . . 2 . 3 . . .'));
  }
  private change(e: Event) {
    const el = e.target as HTMLSelectElement;
    const src = this.host.text();
    if (el.dataset.every !== undefined || el.dataset.hits !== undefined) {
      const pad = readPad(readLine(src, 'pad')!.body);
      if (el.dataset.every !== undefined) pad.every = Number(el.value);
      else pad.hits = el.value === '1' ? toBars('. . . x . . x . . . . x . . . .') : null;
      this.host.edit(writeLine(src, 'pad', writePad(pad)));
    } else if (el.dataset.arp) {
      const r = el.closest('.garp')!;
      const v = (n: string) => r.querySelector<HTMLSelectElement>(`[data-arp=${n}]`)!.value;
      this.host.edit(writeLine(src, 'pluck', `arp ${v('mode')} ${v('rate')}${v('oct') === '1' ? '' : ` x${v('oct')}`}`));
    }
  }
  private slide(e: Event) {
    const el = e.target as HTMLInputElement;
    if (el.closest('.gair')) this.host.edit(writeLine(this.host.text(), 'air', el.value), true);
  }
  private setKey(el: HTMLSelectElement) {
    if (el.name !== 'root' && el.name !== 'scale') return;
    const v = (n: string) => this.head.querySelector<HTMLSelectElement>(`[name=${n}]`)!.value;
    this.host.edit(setSetting(this.host.text(), 'scale', `${v('root')} ${v('scale')}`));
  }

  /** a lamp pressed on the ring: the same edit as pressing it here, on the bar the ring is showing */
  press(k: TrackName, i: number, bar: number) {
    const l = readLine(this.host.text(), k);
    if (!l || /^arp\b/.test(l.body)) return;
    const keep = this.view;
    this.view = bar % this.bars;
    if (k === 'pad' || !asNotes(k, l.body)) { const want = this.brushTok(k); this.setDrum(k, i, this.curTok(k, i) === '.' ? want : '.', false); }
    else {
      const on = this.curTok(k, i) !== '.', p = this.host.prog(), c = noteChoices(p, k, this.view)[1].find((x) => x.inChord)!;
      this.setNote(k, i, on ? '.' : c.token, 1);
      if (!on && !this.host.playing()) this.host.hearNote(k, c.midi);
    }
    if (!this.follow) this.view = keep;
    this.sync();
  }

  // ------------------------------------------------------------------ pickers
  private setNote(k: TrackName, i: number, tok: string, len: number, merge = false) {
    const src = this.host.text(), bars = toBars(readLine(src, k)!.body), b = this.view % bars.length;
    bars[b] = putNote(bars[b], i, tok, len);
    this.host.edit(writeLine(src, k, fromBars(fixTies(bars))), merge);
  }
  private openNote(k: TrackName, at: number, cell: HTMLElement) {
    const read = () => { const b = toBars(readLine(this.host.text(), k)!.body); return b[this.view % b.length]; };
    let i = at;
    const first = read();
    // pressing the held part of a note opens that note
    while (i > 0 && (first[i] === '~' || first[i] === '_')) i--;
    const anchor = this.rows.get(k)!.cells[i] ?? cell;
    const p = this.host.prog();
    const choices = noteChoices(p, k, this.view);
    const html = `<header><b>${t`${T(TRACK_KO[k])} ${i + 1}번째 칸`}</b><span>${isSample(k) ? t`1은 파일을 녹음한 그대로, 나머지는 그보다 높거나 낮게 틀어요` : t`밝은 음이 지금 화음과 잘 어울려요`}</span></header>
      <div class="notes" style="--cols:${p.scale.length}">${choices.map((row, r) => `<em>${[t`높게`, t`보통`, t`낮게`][r]}</em>` + row.map((c) => `<button type="button" data-tok="${c.token}" data-midi="${c.midi}" class="${c.inChord ? 'fit' : ''}"><b>${isSample(k) ? c.token : c.name}</b><small>${isSample(k) ? semis(c.midi - 60) : c.token}</small></button>`).join('')).join('')}</div>
      <div class="prow2"><span>${t`길이`}</span><button type="button" data-len="-1" aria-label="${t`짧게`}">−</button><output></output><button type="button" data-len="1" aria-label="${t`길게`}">+</button>
      <button type="button" data-flag="accent" aria-pressed="false">${t`세게`}</button><button type="button" data-flag="chance" aria-pressed="false">${t`가끔만`}</button><button type="button" data-del>${t`지우기`}</button></div>
      ${isSample(k) ? '' : `<div class="prow2 slrow"><button type="button" data-flag="slide" aria-pressed="false">${t`다음 음으로 미끄러지기`}</button><small class="slhint"></small></div>`}`;
    const hint = (s: string) => { const el = box.querySelector('.slhint'); if (el) el.textContent = s; };
    const box = openPop(this.app, anchor, t`음 고르기`, html);
    box.style.setProperty('--lamp', LAMP[k]);
    const mark = () => {
      const bar = read(), tok = bar[i], m = splitMark(tok), rest = tok === '.';
      const core = m.core.toLowerCase() === 'x' ? '1' : m.core;
      for (const b of box.querySelectorAll<HTMLElement>('[data-tok]')) b.setAttribute('aria-pressed', String(!rest && b.dataset.tok === core));
      box.querySelector('output')!.textContent = rest ? '–' : t`${noteLen(bar, i)}칸`;
      for (const f of ['accent', 'chance', 'slide'] as const) box.querySelector(`[data-flag=${f}]`)?.setAttribute('aria-pressed', String(!rest && m[f]));
      for (const b of box.querySelectorAll<HTMLButtonElement>('.prow2 button')) b.disabled = rest;
      const all = toBars(readLine(this.host.text(), k)!.body);
      hint(rest ? '' : nextNote(all, this.view % all.length, i) ? t`끊지 않고 높이만 스르륵 옮겨 가요` : t`바로 뒤 칸이 비어 있어요. 길이를 늘려 다음 음에 붙이면 미끄러져요`);
    };
    mark();
    box.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (!b) return;
      const bar = read(), tok = bar[i], m = splitMark(tok), len = tok === '.' ? 1 : noteLen(bar, i);
      if (b.dataset.tok) {
        this.setNote(k, i, joinMark({ core: b.dataset.tok, accent: tok !== '.' && m.accent, chance: tok !== '.' && m.chance, slide: tok !== '.' && m.slide }), len);
        if (!this.host.playing()) this.host.hearNote(k, Number(b.dataset.midi));
      } else if (b.dataset.len) this.setNote(k, i, tok, Math.max(1, Math.min(bar.length - i, len + Number(b.dataset.len))));
      else if (b.dataset.flag) { const f = b.dataset.flag as 'accent' | 'chance' | 'slide'; this.setNote(k, i, joinMark({ ...m, core: m.core === 'X' ? 'x' : m.core, [f]: !m[f] }), len); }
      else if (b.dataset.del !== undefined) { this.setNote(k, i, '.', 1); closePop(true); return; }
      mark();
    });
  }

  private openChord(at: number, chip: HTMLElement) {
    const read = (): PadLine => readPad(readLine(this.host.text(), 'pad')!.body);
    let i = at;
    const p = this.host.prog();
    const all = chordChoices(p), distinct = all.filter((c) => !c.sameAs).length;
    const scaleName = `${rootLabel(p.scaleName.split(' ')[0])} ${SCALE_INFO.find((s) => s.id === ({ aeolian: 'minor', ionian: 'major' }[p.scaleName.split(' ')[1]] ?? p.scaleName.split(' ')[1]))?.name() ?? ''}`;
    const btn = (c: (typeof all)[number]) => `<button type="button" data-tok="${c.token}" class="${c.role}${c.sameAs ? ' same' : ''}" title="${c.notes}${c.sameAs ? ' · ' + t`${c.sameAs}와 같은 소리` : ''}"><b>${c.name}</b><small>${c.roman}</small></button>`;
    const third = p.scale[2 % p.scale.length];
    const progs = (third === 4 || p.scale.includes(4) && !p.scale.includes(3) ? MAJOR_PROGS : MINOR_PROGS);
    const label = (s: string) => s.split(' ').map((x) => { const c = parseChord(x)!; return chordInfo(p, c.deg, c.seventh).name; }).join(' → ');
    const html = `<header><b>${at < 0 ? t`화음 더하기` : t`${at + 1}번째 화음`}</b><span>${t`한 칸에 들어갈 수 있는 값은 아래 15가지가 전부예요`}</span></header>
      <div class="chords">${all.map(btn).join('')}<button type="button" data-tok="." class="rest"><b>${t`쉼`}</b><small>.</small></button></div>
      <p class="roles">${p.scale.length === 7 ? `<i class="home"></i>${t`편안함`}<i class="away"></i>${t`떠남`}<i class="pull"></i>${t`당김`}` : ''}<span class="count"></span></p>
      <div class="progs"><span>${t`많이 쓰는 진행으로 통째로 바꾸기`}</span>${progs.map((s) => `<button type="button" data-prog="${s}">${label(s)}</button>`).join('')}</div>
      <div class="prow2"><button type="button" data-del>${t`이 화음 빼기`}</button></div>`;
    const box = openPop(this.app, chip, t`화음 고르기`, html);
    box.style.setProperty('--lamp', LAMP.pad);
    const mark = () => {
      const pad = read(), cur = i >= 0 ? parseChord(pad.chords[i] ?? '') : null, rest = pad.chords[i] === '.';
      for (const b of box.querySelectorAll<HTMLElement>('[data-tok]')) {
        const c = parseChord(b.dataset.tok!);
        b.setAttribute('aria-pressed', String(c ? !!cur && c.deg === cur.deg && c.seventh === cur.seventh : rest));
      }
      const n = pad.chords.length;
      box.querySelector('.count')!.textContent = (distinct < 14 ? t`${scaleName}에서 소리가 다른 화음은 ${distinct}가지 · ` : '') + t`${n}칸 진행은 ${(15 ** n).toLocaleString()}가지`;
      box.querySelector<HTMLButtonElement>('[data-del]')!.disabled = i < 0 || n < 2;
    };
    mark();
    box.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (!b) return;
      const src = this.host.text(), pad = read();
      if (b.dataset.tok) {
        if (i < 0) { i = pad.chords.length; pad.chords.push(b.dataset.tok); } else pad.chords[i] = b.dataset.tok;
        this.host.edit(writeLine(src, 'pad', writePad(pad)));
        reanchorPop(this.rows.get('pad')!.el.querySelector(`[data-c="${i}"]`));
        const c = parseChord(b.dataset.tok);
        if (c && !this.host.playing()) this.host.hearChord(c.deg, c.seventh);
      } else if (b.dataset.prog) {
        pad.chords = b.dataset.prog.split(' ').map((x) => { const c = parseChord(x)!; return chordInfo(p, c.deg, c.seventh).token; });
        this.host.edit(writeLine(src, 'pad', writePad(pad)));
        i = Math.max(0, Math.min(i, pad.chords.length - 1));
      } else if (b.dataset.del !== undefined) {
        pad.chords.splice(i, 1);
        this.host.edit(writeLine(src, 'pad', writePad(pad)));
        closePop(); return;
      }
      mark();
    });
  }

  private openMore(k: TrackName, anchor: HTMLElement) {
    const src = this.host.text(), l = readLine(src, k)!, p = this.host.prog(), P = p.params[k];
    const steps = p.tracks[k]?.type === 'steps', drum = isDrum(k), notes = steps && asNotes(k, l.body);
    const bars = steps ? toBars(l.body) : [];
    const n = bars[0]?.length ?? 16;
    const opts = (name: string, list: [number | string, string][], cur: number) => `<div class="seg2" data-set="${name}">${list.map(([v, lab]) => `<button type="button" data-v="${v}" aria-pressed="${Number(v) === cur}">${lab}</button>`).join('')}</div>`;
    const every: [number, string][] = [[0, t`안 함`], [2, t`2마디마다`], [4, t`4마디마다`], [8, t`8마디마다`]];
    const amount: [number, string][] = [[0, t`안 함`], [0.15, t`조금`], [0.35, t`보통`], [0.6, t`많이`]];
    const waves = WAVES[k], wob = P.wobble.join(' '), now = wob.replace(/^0( 0)*$/, '');
    const pickWave = waves ? `<div class="mrow"><span>${t`소리 종류`}</span><select data-wave aria-label="${t`소리 종류`}">${waves.map((w) => `<option value="${w}"${w === P.wave ? ' selected' : ''}>${WAVE_INFO[k]![w].name()}: ${WAVE_INFO[k]![w].like()}</option>`).join('')}</select></div>` : '';
    const pickWob = k === 'bass' ? `<div class="mrow"><span title="${t`박자에 딱 맞춰 소리가 와우와우 열리고 닫혀요`}">${t`와우와우 (워블)`}</span><select data-wobble aria-label="${t`와우와우 (워블)`}"><option value="">${t`안 함`}</option>${WOBBLES.map(([v, l]) => `<option value="${v}"${v === now ? ' selected' : ''}>${l()} · ${v}</option>`).join('')}${now && !WOBBLES.some(([v]) => v === now) ? `<option value="${now}" selected>${t`직접 쓴 값`} · ${now}</option>` : ''}</select></div>` : '';
    const html = `<header><b>${T(TRACK_KO[k])}</b></header>
      ${pickWave}${pickWob}
      ${steps ? `<div class="mrow"><span>${t`한 마디를 나누는 칸`}</span><div class="seg2" data-cells>${[...new Set([8, 16, 24, 32, 48, n])].sort((a, b) => a - b).map((v) => `<button type="button" data-v="${v}" aria-pressed="${v === n}"${regrid(bars, v, notes) ? '' : ' disabled'}>${v}</button>`).join('')}</div></div>
      <div class="mrow"><span>${t`길이: 지금 ${bars.length}마디`}</span><div class="seg2"><button type="button" data-half${bars.length > 1 ? '' : ' disabled'}>${t`절반으로`}</button><button type="button" data-double${bars.length < 16 ? '' : ' disabled'}>${t`두 배로 (복사)`}</button></div></div>` : ''}
      ${steps && isSample(k) ? `<div class="mrow"><span>${t`이 소리를 치는 방법`}</span><div class="seg2" data-pitch><button type="button" data-v="0" aria-pressed="${!notes}">${t`그대로 치기`}</button><button type="button" data-v="1" aria-pressed="${notes}">${t`음 높이 바꾸며 치기`}</button></div></div>` : ''}
      ${steps && drum ? `<div class="mrow"><span>${t`이 마디에 고르게 뿌리기`}</span><div class="seg2" data-even>${[2, 3, 4, 5, 6, 7, 9, 11].map((v) => `<button type="button" data-v="${v}"${v > n ? ' disabled' : ''}>${v}</button>`).join('')}</div></div>` : ''}
      ${steps ? `<h4>${t`반복하되 똑같지 않게`}</h4>
      ${drum ? `<div class="mrow"><span>${t`마디 끝을 두드려 채우기`}</span>${opts('fill', every, P.fill)}</div>` : ''}
      <div class="mrow"><span>${t`거꾸로 치기`}</span>${opts('rev', every, P.rev)}</div>
      <div class="mrow"><span>${t`군데군데 빼기`}</span>${opts('thin', amount, P.thin)}</div>
      <div class="mrow"><span>${drum ? t`약한 소리 끼워 넣기` : t`음 바꿔 치기`}</span>${opts('vary', amount, P.vary)}</div>
      <div class="mrow"><span>${t`마디와 어긋나게 돌기`}</span>${opts('poly', [[0, t`끔`], [1, t`켬`]], P.poly)}</div>` : ''}
      <div class="prow2">${steps ? `<button type="button" data-clear>${t`모두 끄기`}</button>` : ''}${k === 'pluck' && steps ? `<button type="button" data-toarp>${t`자동 아르페지오로`}</button>` : ''}<button type="button" data-remove>${t`악기 빼기`}</button></div>`;
    const box = openPop(this.app, anchor, t`${T(TRACK_KO[k])} 설정`, html);
    box.style.setProperty('--lamp', LAMP[k]);
    box.addEventListener('change', (e) => {
      const el = e.target as HTMLSelectElement, name = el.dataset.wave !== undefined ? 'wave' : el.dataset.wobble !== undefined ? 'wobble' : null;
      if (!name) return;
      this.host.edit(setSetting(this.host.text(), `${k}.${name}`, name === 'wave' && el.value === waves![0] || !el.value ? null : el.value));
      if (name === 'wave' && !this.host.playing()) {
        // let the new sound be heard: the first note of the line, a plain hit, or the first chord
        if (drum) this.host.hearDrum(k, false, false);
        else if (k === 'pad') { const c = readPad(readLine(this.host.text(), k)!.body).chords.map(parseChord).find(Boolean); if (c) this.host.hearChord(c.deg, c.seventh); }
        else this.host.hearNote(k, noteChoices(this.host.prog(), k, this.view)[1][0].midi);
      }
    });
    box.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (!b) return;
      const s = this.host.text(), cur = readLine(s, k);
      if (!cur) { closePop(); return; }
      const bs = steps ? toBars(cur.body) : [];
      const set = b.closest<HTMLElement>('[data-set]')?.dataset.set;
      const reopen = () => { const a = this.rows.get(k)?.el.querySelector<HTMLElement>('.gmore'); if (a) this.openMore(k, a); };
      if (set) { this.host.edit(setSetting(s, `${k}.${set}`, b.dataset.v === '0' ? null : set === 'poly' ? 'on' : b.dataset.v!)); reopen(); }
      else if (b.closest('[data-cells]')) { const g = regrid(bs, Number(b.dataset.v), notes); if (g) { this.host.edit(writeLine(s, k, fromBars(g))); reopen(); } }
      else if (b.closest('[data-pitch]')) { const on = b.dataset.v === '1'; if (on !== notes) { this.host.edit(writeLine(s, k, fromBars(fixTies(sampleNotes(bs, on))))); reopen(); } }
      else if (b.closest('[data-even]')) {
        const at = this.view % bs.length, len = bs[at].length;
        bs[at] = euclid(Number(b.dataset.v), len).map((h) => (h ? (notes ? '1' : 'x') : '.'));
        this.host.edit(writeLine(s, k, fromBars(bs)));
      } else if (b.dataset.double !== undefined) { this.host.edit(writeLine(s, k, fromBars([...bs, ...bs]))); reopen(); }
      else if (b.dataset.half !== undefined) { this.host.edit(writeLine(s, k, fromBars(fixTies(bs.slice(0, Math.ceil(bs.length / 2)))))); reopen(); }
      else if (b.dataset.clear !== undefined) this.host.edit(writeLine(s, k, fromBars(bs.map((x) => x.map(() => '.')))));
      else if (b.dataset.toarp !== undefined) { this.host.edit(writeLine(s, k, 'arp updown 16 x2')); closePop(); }
      else if (b.dataset.remove !== undefined) { closePop(); this.host.edit(writeLine(s, k, null)); }
    });
  }
}
