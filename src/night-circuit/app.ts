import { t as $t } from './i18n';
import { parse, TRACKS, TRACK_KO, TEMPO_MIN, TEMPO_MAX, activeIds, type TrackName, type Program, type ParseResult } from './lang';
import { Engine, type VisEvent } from './engine';
import { PRESETS, BY_FAMILY, FAMILIES, presetCode, presetById, songAt, headsOf, type Preset, type Family } from './presets';
import { PianoRoll } from './roll';
import { TexturePanel } from './texture';
import { saveAuto, loadAuto, clearAuto, listSlots, putSlot, deleteSlot, toLink, fromHash, toFile, fromFile, download, type SetState } from './save';
import { startTour, TOUR } from './tour';
import { Midi } from './midi';
import { renderWav, renderStems, midiFile, roundOf, TAIL_SECONDS, type RenderOpts } from './export';
import { saveSample, loadSamples, decode } from './samples';
import { Live } from './live';
import { LightGrid } from './grid';
import { Palette } from './palette';
import { LOOK, Ring, mountRing } from './ring';
import { Coach, coachSeen } from './coach';
import { rollSong, todaySeed, ROLLABLE, pickGenre } from './dice';
import { makeVideo, videoType, type Shape } from './video';
import { readLine } from './model';
import { closePop } from './pop';
import { mountSettings } from './theme';
import { Helper, withRealSong } from './helper';
import { WavRecorder, canRecordWav, longest, type Bits } from './recorder';
import { lang, setLang, translatePage, tr as T } from './i18n';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- editor
class Editor {
  ta: HTMLTextAreaElement;
  hl: HTMLElement;
  gutter: HTMLElement;
  errs: HTMLElement;
  map = new Map<string, HTMLElement>();
  active: HTMLElement[] = [];
  last: ParseResult | null = null;
  onRender: (() => void) | null = null;

  constructor(public root: HTMLElement, onApply: () => void, onInput: () => void) {
    this.ta = root.querySelector('textarea')!;
    this.hl = root.querySelector('.hl')!;
    this.gutter = root.querySelector('.gutter')!;
    this.errs = root.querySelector('.errs')!;
    let timer = 0;
    this.ta.addEventListener('input', () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => { this.render(); onInput(); }, 90);
    });
    this.ta.addEventListener('scroll', () => this.syncScroll());
    this.ta.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); onApply(); }
    });
    this.errs.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button[data-line]') as HTMLElement | null;
      if (b) this.goto(Number(b.dataset.line), Number(b.dataset.col), Number(b.dataset.len));
    });
  }
  get text() { return this.ta.value; }
  set text(v: string) { this.ta.value = v; this.ta.scrollTop = 0; this.render(); }

  syncScroll() {
    this.hl.scrollTop = this.ta.scrollTop;
    this.hl.scrollLeft = this.ta.scrollLeft;
    this.gutter.scrollTop = this.ta.scrollTop;
  }

  render(): ParseResult {
    const text = this.ta.value;
    const r = parse(text);
    this.last = r;
    const lines = text.split('\n');
    const byLine: ParseResult['tokens'][] = lines.map(() => []);
    for (const t of r.tokens) byLine[t.line]?.push(t);
    let html = '';
    lines.forEach((ln, i) => {
      const ts = byLine[i].sort((a, b) => a.col - b.col);
      let pos = 0;
      for (const t of ts) {
        if (t.col < pos) continue;
        html += esc(ln.slice(pos, t.col));
        html += `<span class="t-${t.cls}"${t.id ? ` data-k="${t.id}"` : ''}>${esc(ln.substr(t.col, t.len))}</span>`;
        pos = t.col + t.len;
      }
      html += esc(ln.slice(pos)) + '\n';
    });
    this.hl.innerHTML = html + ' ';
    this.map.clear();
    this.active = [];
    for (const el of this.hl.querySelectorAll<HTMLElement>('[data-k]')) this.map.set(el.dataset.k!, el);

    const bad = new Map<number, string>();
    for (const e of r.errors) if (!bad.has(e.line)) bad.set(e.line, e.msg);
    this.gutter.innerHTML = lines.map((_, i) => `<div${bad.has(i) ? ` class="bad" title="${esc(bad.get(i)!)}"` : ''}>${i + 1}</div>`).join('') + '<div>&nbsp;</div>';
    this.errs.innerHTML = r.errors
      .slice(0, 6)
      .map((e) => `<li><button type="button" data-line="${e.line}" data-col="${e.col}" data-len="${e.len}">${$t`${e.line + 1}번째 줄`}</button><span>${esc(e.msg)}</span></li>`)
      .join('') + (r.errors.length > 6 ? `<li class="more">${$t`… 오류 ${r.errors.length - 6}개 더`}</li>` : '');
    this.root.classList.toggle('has-err', r.errors.length > 0);
    this.syncScroll();
    this.onRender?.();
    return r;
  }

  flashErrors() {
    this.errs.classList.remove('flash');
    void this.errs.offsetWidth;
    this.errs.classList.add('flash');
  }

  goto(line: number, col: number, len: number) {
    const lines = this.ta.value.split('\n');
    let off = 0;
    for (let i = 0; i < line; i++) off += lines[i].length + 1;
    this.ta.focus();
    this.ta.setSelectionRange(off + col, off + col + Math.max(1, len));
    const lh = parseFloat(getComputedStyle(this.ta).lineHeight) || 20;
    this.ta.scrollTop = Math.max(0, line * lh - this.ta.clientHeight / 3);
  }

  setActive(ids: string[]) {
    for (const el of this.active) el.classList.remove('on');
    this.active = [];
    for (const id of ids) {
      const el = this.map.get(id);
      if (el) { el.classList.add('on'); this.active.push(el); }
    }
  }
}

// ---------------------------------------------------------------- knob
class Knob {
  value = 0;
  constructor(public el: HTMLElement, public onChange: (v: number) => void, public fmt: (v: number) => string) {
    let startY = 0, startV = 0, dragging = false;
    el.addEventListener('pointerdown', (e) => {
      dragging = true; startY = e.clientY; startV = this.value;
      el.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      this.set(startV + (startY - e.clientY) / 140, true);
    });
    const end = () => { dragging = false; };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('dblclick', () => this.set(0, true));
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.set(this.value - e.deltaY / 600, true); }, { passive: false });
    el.addEventListener('keydown', (e) => {
      const k = e.key;
      const step = e.shiftKey ? 0.2 : 0.05;
      if (k === 'ArrowUp' || k === 'ArrowRight') this.set(this.value + step, true);
      else if (k === 'ArrowDown' || k === 'ArrowLeft') this.set(this.value - step, true);
      else if (k === 'Home') this.set(-1, true);
      else if (k === 'End') this.set(1, true);
      else if (k === '0' || k === 'Escape' || k === 'Delete' || k === 'Backspace') this.set(0, true);
      else return;
      e.preventDefault();
    });
    this.set(0, false);
  }
  set(v: number, fire: boolean) {
    v = Math.max(-1, Math.min(1, v));
    if (Math.abs(v) < 0.025) v = 0;
    this.value = v;
    const deg = v * 135;
    this.el.style.setProperty('--rot', `${deg}deg`);
    this.el.style.setProperty('--arc', `${Math.abs(deg)}deg`);
    this.el.dataset.side = v < 0 ? 'lp' : v > 0 ? 'hp' : 'off';
    this.el.setAttribute('aria-valuenow', v.toFixed(2));
    this.el.setAttribute('aria-valuetext', this.fmt(v));
    if (fire) this.onChange(v);
  }
}

// ---------------------------------------------------------------- app
export function init() {
  const root = document.getElementById('nc')!;
  const q = <E extends Element = HTMLElement>(s: string) => root.querySelector(s) as E;
  translatePage(root);

  let ctx: AudioContext | null = null;
  let engine: Engine | null = null;
  const applied: (Program | null)[] = [null, null];
  const appliedSrc: string[] = ['', ''];
  const failedSrc: (string | null)[] = [null, null];
  const deckPreset: (string | null)[] = [null, null];
  const mutes = new Set<TrackName>(), solos = new Set<TrackName>();
  let filterV = 0;
  let xfUI = 0;
  let tempoUI = 122;
  let lastStep = -1;
  let launchBars = 1;
  // eslint-disable-next-line prefer-const
  let live: Live | null = null;

  const playBtn = q<HTMLButtonElement>('#play');
  const barEl = q('#bar');
  const beats = [...root.querySelectorAll<HTMLElement>('#beats i')];
  const tempoIn = q<HTMLInputElement>('#tempo');
  const tempoOut = q('#tval');
  const xfIn = q<HTMLInputElement>('#xf');
  const mixMsg = q('#mixmsg');
  const dropBtn = q<HTMLButtonElement>('#drop');
  const recBtn = q<HTMLButtonElement>('#rec');
  const dl = q<HTMLAnchorElement>('#dl');
  const filterOut = q('#fval');

  const keyLabel = isMac ? '⌘↵' : 'Ctrl+↵';
  for (const k of root.querySelectorAll('.kbd-apply')) k.textContent = keyLabel;

  // ---------- decks / editors ----------
  const decks = [...root.querySelectorAll<HTMLElement>('.deck')];
  const editors = decks.map((el, d) => new Editor(el, () => apply(d), () => { updateStatus(d); if (d === roll?.deck) roll.sync(); }));
  const EMPTY = parse('').partial;

  // ---------- undo: one history per deck, whoever made the change (lamps, code, roll, pads) ----------
  const history = decks.map(() => ({ list: [] as string[], at: -1, time: 0 }));
  const undoBtns = decks.map((el) => el.querySelector<HTMLButtonElement>('.undo')!), redoBtns = decks.map((el) => el.querySelector<HTMLButtonElement>('.redo')!);
  // the part of an arrangement being played right now; it is not the visitor's work, so it never enters the history
  const passing: (string | null)[] = decks.map(() => null);
  function remember(d: number, merge = false) {
    const h = history[d], text = editors[d].text, now = performance.now();
    if (h.list[h.at] !== text && text !== passing[d]) {
      passing[d] = null;
      if (merge && h.at > 0 && now - h.time < 900) { h.list.length = h.at + 1; h.list[h.at] = text; }
      else { h.list.length = h.at + 1; h.list.push(text); if (h.list.length > 200) h.list.shift(); h.at = h.list.length - 1; }
      h.time = now;
    }
    undoBtns[d].disabled = h.at <= 0; redoBtns[d].disabled = h.at >= h.list.length - 1;
  }
  function travel(d: number, by: number) {
    // while an arrangement plays through, one step back is the song it was made from
    if (helper?.endRun(d) && by < 0) return;
    const h = history[d], to = h.at + by;
    if (to < 0 || to >= h.list.length) return;
    closePop();
    h.at = to; h.time = 0;
    const ta = editors[d].ta, top = ta.scrollTop;
    ta.value = h.list[to]; ta.scrollTop = top;
    apply(d);
  }
  decks.forEach((_, d) => { undoBtns[d].addEventListener('click', () => travel(d, -1)); redoBtns[d].addEventListener('click', () => travel(d, 1)); });
  let lastDeck = 0;
  decks.forEach((el, d) => { for (const ev of ['pointerdown', 'focusin']) el.addEventListener(ev, () => { lastDeck = d; }); });
  document.addEventListener('keydown', (e) => {
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || (e.target as HTMLElement).closest('textarea, input[type=text]')) return;
    e.preventDefault(); travel(lastDeck, e.shiftKey ? 1 : -1);
  });

  // ---------- light grid and code helper ----------
  const coach = new Coach(root, () => (dominant(0) ? 0 : 1));
  const grids = decks.map((el, d) => new LightGrid(el.querySelector('.grid')!, root, {
    text: () => editors[d].text,
    edit: (text, merge) => {
      const padOf = (x: string) => readLine(x, 'pad')?.body ?? '';
      const chord = padOf(text) !== padOf(editors[d].text);
      const ta = editors[d].ta, top = ta.scrollTop;
      remember(d); // letters typed but not applied yet
      ta.value = text; ta.scrollTop = top;
      deckPreset[d] = null;
      apply(d, merge);
      if (dominant(d)) coach.done(chord ? 'chord' : 'lamp');
    },
    prog: () => editors[d].last?.partial ?? EMPTY,
    playing: () => !!engine?.running,
    hearDrum: (k, acc, open, ghost) => { void ensureAudio().then((e) => e.playLive(d, k, ghost ? 0.3 : acc ? 1 : 0.75, 60, 0.25, open)); },
    hearNote: (k, midi) => { void ensureAudio().then((e) => e.previewNote(d, k, midi)); },
    hearChord: (deg, seventh) => { void ensureAudio().then((e) => e.previewChord(d, deg, seventh)); },
  }));
  const palettes = decks.map((el, d) => new Palette(el.querySelector('.palette')!, editors[d].ta, () => editors[d].last?.partial ?? EMPTY));
  editors.forEach((ed, d) => { ed.onRender = () => { grids[d].sync(); palettes[d].sync(); }; });
  const setMode = (d: number, mode: string) => {
    decks[d].dataset.mode = mode;
    for (const b of decks[d].querySelectorAll<HTMLElement>('[data-mode]')) b.setAttribute('aria-checked', String(b.dataset.mode === mode));
    try { localStorage.setItem(`nc-mode-${d}`, mode); } catch { /* private mode */ }
    closePop();
    if (mode === 'code') { editors[d].syncScroll(); palettes[d].sync(); }
  };
  decks.forEach((el, d) => {
    let saved = 'grid';
    try { saved = localStorage.getItem(`nc-mode-${d}`) === 'code' ? 'code' : 'grid'; } catch { /* private mode */ }
    setMode(d, saved);
    el.querySelector('.modes')!.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-mode]'); if (b) setMode(d, b.dataset.mode!); });
  });
  // phones show one deck at a time
  const showSide = (d: number) => {
    root.dataset.side = d ? 'b' : 'a';
    for (const x of root.querySelectorAll<HTMLElement>('.sides [data-side]')) x.setAttribute('aria-checked', String(x.dataset.side === root.dataset.side));
  };
  q('.sides').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-side]'); if (b) showSide(b.dataset.side === 'b' ? 1 : 0); });
  // eslint-disable-next-line prefer-const
  let roll: PianoRoll | null = null;
  // eslint-disable-next-line prefer-const
  let texture: TexturePanel | null = null;
  let helper: Helper | null = null;
  let restoring = true;
  let autoTimer = 0;
  function queueAutosave() {
    if (restoring) return;
    clearTimeout(autoTimer);
    autoTimer = window.setTimeout(() => saveAuto(rawSet()), 400);
  }
  /** the decks exactly as they are now, also in the middle of a try or a play-through; the helper picks those up again after a reload */
  function rawSet(): SetState { return { v: 1, a: editors[0].text, b: editors[1].text, tempo: tempoUI, xf: xfUI, scenes: live?.scenes }; }
  const nameOf = (p: Preset) => (lang === 'en' ? p.en : p.name);
  /** the song's own title; empty while it has none besides its genre */
  const titleOf = (p: Preset) => (lang === 'en' ? p.titleEn : p.title) ?? '';
  const codeOf = (p: Preset) => presetCode(p, lang === 'en');
  /** is this the untouched song, in either language? Work saved before the language was changed keeps its name */
  const isSong = (p: Preset, text: string) => headsOf(p).some((h) => text === p.code.replace(/^\/\/.*/, () => h));
  const FAM: Record<Family, string> = { house: $t`하우스`, techno: $t`테크노`, psy: $t`싸이·트랜스`, hiphop: $t`힙합`, dubstep: $t`덥스텝`, dnb: $t`드럼앤드베이스`, ambient: $t`앰비언트`, more: $t`그 밖에` };
  /** songs in a drop-down, under the name of their family */
  const famGroups = (list: Preset[], label: (p: Preset) => string, first?: (f: Family) => string) => FAMILIES.map((f) => {
    const own = list.filter((p) => p.family === f);
    return own.length ? `<optgroup label="${esc(FAM[f])}">${first?.(f) ?? ''}${own.map((p) => `<option value="${p.id}">${esc(label(p))}</option>`).join('')}</optgroup>` : '';
  }).join('');
  /** the decks to save, share or write to a file: the songs themselves, not something that is only being tried out */
  function currentSet(): SetState { const s = rawSet(); return { ...s, a: helper?.real(0) ?? s.a, b: helper?.real(1) ?? s.b }; }
  const trying = () => (helper && (helper.real(0) ?? helper.real(1)) !== null ? ' ' + $t`지금 잠깐 들어 보던 소리 대신 원래 곡을 담았어요.` : '');
  const selects = decks.map((el) => el.querySelector('select')!);
  const statusEls = decks.map((el) => el.querySelector<HTMLElement>('.dstatus')!);
  /** the closed menu has room for the genre only; the list and the tooltip also give the song's title */
  const setPre = (d: number, id: string) => {
    const p = PRESETS.find((x) => x.id === id), sel = selects[d];
    sel.value = p?.id ?? '';
    sel.parentElement!.querySelector('.dpn')!.textContent = p ? nameOf(p) : $t`곡 불러오기`;
    sel.title = p ? [nameOf(p), titleOf(p)].filter(Boolean).join(' · ') : '';
  };
  selects.forEach((sel, d) => {
    sel.innerHTML = `<option value="">${$t`곡 불러오기`}</option>` + famGroups(PRESETS, (p) => nameOf(p) + (titleOf(p) ? ` · ${titleOf(p)}` : ''));
    setPre(d, '');
    sel.addEventListener('change', () => {
      const p = PRESETS.find((x) => x.id === sel.value);
      if (!p) setPre(d, '');
      if (p) loadPreset(d, p);
    });
  });
  decks.forEach((el, d) => el.querySelector('.apply')!.addEventListener('click', () => apply(d)));

  function dominant(d: number) {
    const x = engine ? engine.xf : xfUI;
    return d === 0 ? x <= 0.5 : x >= 0.5;
  }

  function apply(d: number, merge = false): boolean {
    const r = editors[d].render();
    remember(d, merge);
    if (!r.program) {
      failedSrc[d] = editors[d].text;
      editors[d].flashErrors();
      updateStatus(d);
      return false;
    }
    failedSrc[d] = null;
    applied[d] = r.program;
    appliedSrc[d] = editors[d].text;
    if (engine) engine.setProgram(d, r.program);
    if (roll && d === roll.deck) roll.sync();
    if (texture && d === texture.deck) texture.sync();
    queueAutosave();
    if (r.program.tempo && dominant(d) && !(engine && engine.mixing)) setTempo(r.program.tempo);
    updateStatus(d);
    markPresets();
    helper?.sync();
    return true;
  }

  /** compile and switch right now (used when a recorded loop is written): no waiting for the bar line */
  function applyNow(d: number): Program | null {
    const r = editors[d].render();
    remember(d);
    if (!r.program) { failedSrc[d] = editors[d].text; updateStatus(d); return null; }
    failedSrc[d] = null;
    applied[d] = r.program;
    appliedSrc[d] = editors[d].text;
    engine?.replaceNow(d, r.program);
    if (roll && d === roll.deck) roll.sync();
    if (texture && d === texture.deck) texture.sync();
    queueAutosave();
    updateStatus(d);
    return r.program;
  }

  function updateStatus(d: number) {
    const el = statusEls[d];
    const text = editors[d].text;
    const errs = editors[d].last?.errors.length ?? 0;
    let cls = 'ok', msg = engine?.running ? $t`재생 중` : $t`준비됨`;
    if (failedSrc[d] !== null && failedSrc[d] === text) { cls = 'err'; msg = $t`오류 ${errs}개 · 이전 패턴이 계속 재생됩니다`; }
    else if (engine?.switching(d)) { cls = 'wait'; msg = launchBars > 1 ? $t`다음 ${launchBars}마디 경계 첫 박에 적용…` : $t`다음 마디 첫 박에 적용…`; }
    else if (text !== appliedSrc[d]) { cls = errs ? 'err' : 'dirty'; msg = errs ? $t`오류 ${errs}개 · 고치고 ${keyLabel}` : $t`수정됨 · ${keyLabel} 로 적용`; }
    el.className = `dstatus ${cls}`;
    el.textContent = msg;
  }

  function loadPreset(d: number, p: Preset) {
    editors[d].text = codeOf(p);
    deckPreset[d] = p.id || null;
    setPre(d, p.id);
    apply(d);
  }

  // ---------- piano roll ----------
  roll = new PianoRoll(q('#roll'), {
    getText: (d) => editors[d].text,
    setText: (d, text) => {
      remember(d);
      const ta = editors[d].ta, top = ta.scrollTop;
      ta.value = text;
      ta.scrollTop = top;
      apply(d);
    },
    preview: (d, tr, midi) => { void ensureAudio().then((e) => e.previewNote(d, tr, midi)); },
    audibleDeck: () => ((engine ? engine.xf : xfUI) < 0.5 ? 0 : 1),
  });

  // ---------- sound texture ----------
  // lines like `pad.cutoff 0.3` are sound settings; everything else is the music itself
  const musicOnly = (src: string) => src.split('\n').filter((l) => !/^\s*\w+\.\w+\s/.test(l)).join('\n').trim();
  texture = new TexturePanel(q('#texture'), {
    getText: (d) => editors[d].text,
    setText: (d, text) => {
      const ta = editors[d].ta, top = ta.scrollTop;
      ta.value = text;
      ta.scrollTop = top;
      // if only sound settings changed since the last apply, change them now instead of at the next bar
      const r = editors[d].render();
      if (r.program && engine && !engine.switching(d) && musicOnly(text) === musicOnly(appliedSrc[d])) {
        engine.replaceNow(d, r.program);
        applied[d] = r.program;
        appliedSrc[d] = text;
        failedSrc[d] = null;
        updateStatus(d);
        queueAutosave();
        return;
      }
      apply(d);
    },
  });

  // ---------- save / share ----------
  const smsg = q('#smsg');
  let toastTimer = 0;
  const toast = (text: string) => {
    let el = root.querySelector<HTMLElement>('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); root.append(el); }
    el.textContent = text; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = window.setTimeout(() => el!.classList.remove('show'), 4200);
  };
  const say = (t: string) => { smsg.textContent = t; if (smsg.offsetParent === null) toast(t); };
  function loadSet(st: SetState, note: string) {
    restoring = true;
    editors[0].text = st.a; editors[1].text = st.b;
    deckPreset[0] = deckPreset[1] = null;
    selects.forEach((sel) => { sel.value = ''; });
    apply(0); apply(1);
    const x = Math.max(0, Math.min(1, Number(st.xf) || 0));
    setXf(x); showSide(x > 0.5 ? 1 : 0);
    setTempo(Number(st.tempo) || 120);
    // a song from the list gets its name and its light back
    whichPreset(0); whichPreset(1);
    live?.setScenes(st.scenes);
    restoring = false;
    roll?.sync(true); texture?.sync();
    queueAutosave();
    say(note);
  }
  function renderSlots() {
    const all = listSlots();
    q('#slots').innerHTML = all.length
      ? all.map((st) => `<li><b title="${esc(st.name!)}">${esc(st.name!)}</b><small>${new Date(st.at!).toLocaleDateString(lang === 'en' ? 'en-US' : 'ko-KR', { month: 'numeric', day: 'numeric' })}</small><button type="button" data-load="${esc(st.name!)}">${$t`불러오기`}</button><button type="button" data-del="${esc(st.name!)}" aria-label="${esc($t`${st.name!} 지우기`)}">✕</button></li>`).join('')
      : `<li class=\"empty\">${$t`이름 붙여 저장한 세트가 아직 없어요.`}</li>`;
  }
  /** keep a set without being asked, under a name that is still free */
  const shelve = (st: SetState, name: string, same: (x: SetState) => boolean): string => {
    const all = listSlots(), had = all.find(same);
    if (had) return had.name!;
    let n = name;
    for (let k = 2; all.some((x) => x.name === n); k++) n = `${name} ${k}`;
    const ok = putSlot({ ...st, name: n, at: Date.now() });
    renderSlots();
    return ok ? n : '';
  };
  q('#ssave').addEventListener('click', () => {
    const inp = q<HTMLInputElement>('#sname');
    const name = inp.value.trim() || $t`세트 ${new Date().toLocaleString(lang === 'en' ? 'en-US' : 'ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
    say(putSlot({ ...currentSet(), name, at: Date.now() }) ? $t`'${name}'(으)로 저장했어요.` + trying() : $t`브라우저 저장 공간이 꽉 차서 저장하지 못했어요.`);
    inp.value = '';
    renderSlots();
  });
  q('#slots').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.load) { const st = listSlots().find((x) => x.name === b.dataset.load); if (st) loadSet(st, $t`'${st.name}'을(를) 불러왔어요.`); }
    if (b.dataset.del) { deleteSlot(b.dataset.del); renderSlots(); say($t`'${b.dataset.del}'을(를) 지웠어요.`); }
  });
  q('#sembed').addEventListener('click', async () => {
    const html = `<iframe src="${await toLink(currentSet(), '/night-circuit/embed/')}" width="420" height="480" style="border:0;border-radius:20px" allow="autoplay" title="Night Circuit"></iframe>`;
    try { await navigator.clipboard.writeText(html); say($t`퍼가기 코드를 복사했어요. 블로그나 홈페이지의 HTML 칸에 붙여 넣으면 작은 재생기가 나와요.` + trying()); }
    catch { say($t`클립보드에 복사하지 못했어요. 브라우저에서 복사를 허용한 뒤 다시 눌러 주세요.`); }
  });
  q('#slink').addEventListener('click', async () => {
    const url = await toLink(currentSet());
    try { await navigator.clipboard.writeText(url); say($t`공유 링크를 복사했어요 (${url.length.toLocaleString()}자). 받는 사람이 열면 지금 두 덱이 그대로 열려요.` + trying()); }
    catch { window.history.replaceState(null, '', url); say($t`클립보드에 복사하지 못해서 주소창에 링크를 넣어 두었어요. 주소창의 주소를 복사하세요.`); }
  });
  q('#sexport').addEventListener('click', () => {
    const d = new Date();
    download(`night-circuit-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.txt`, toFile(currentSet()));
    say($t`두 덱의 코드를 텍스트 파일로 내보냈어요. 메모장으로도 열어 볼 수 있어요.` + trying());
  });
  q<HTMLInputElement>('#simport').addEventListener('change', async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    const st = fromFile(await f.text());
    (e.target as HTMLInputElement).value = '';
    if (st) loadSet({ ...st, b: st.b || editors[1].text }, $t`'${f.name}' 파일을 불러왔어요.`); else say($t`이 파일에서 덱 코드를 찾지 못했어요.`);
  });
  q('#sreset').addEventListener('click', () => {
    clearAuto();
    loadPreset(0, presetById('deep')); loadPreset(1, presetById('dawn'));
    setXf(0); setTempo(presetById('deep').tempo);
    roll?.sync(true); texture?.sync();
    say($t`자동 저장을 지우고 처음 상태로 돌렸어요. 이름 붙여 저장한 세트는 남아 있어요.`);
  });
  renderSlots();
  q('#share').addEventListener('click', () => q('#slink').click());

  // ---------- DJ mixer: EQ, kill, channel fader, cue, hold effects ----------
  const mixer2 = { eq: [[0, 0, 0], [0, 0, 0]], kill: [[false, false, false], [false, false, false]], fader: [1, 1], cue: [false, false], split: false, samples: [null, null] as (AudioBuffer | null)[] };
  function applyMixer(e: Engine) {
    for (let d = 0; d < 2; d++) {
      for (let b = 0; b < 3; b++) { e.setEq(d, b, mixer2.eq[d][b]); e.setKill(d, b, mixer2.kill[d][b]); }
      e.setFader(d, mixer2.fader[d]);
      e.setCue(d, mixer2.cue[d]);
    }
    e.setSplitCue(mixer2.split);
    e.samples = [...mixer2.samples];
  }
  const fmtEq = (v: number) => (v === 0 ? '0 dB' : `${v < 0 ? (v * 26).toFixed(0) : '+' + (v * 6).toFixed(1)} dB`);
  const eqKnobs: Knob[][] = [[], []];
  const setKill = (d: number, b: number, on: boolean) => {
    mixer2.kill[d][b] = on;
    q(`#kill-${d}-${b}`).setAttribute('aria-pressed', String(on));
    engine?.setKill(d, b, on);
  };
  const setFaderUI = (d: number, v: number) => {
    mixer2.fader[d] = v;
    q<HTMLInputElement>(`#fader-${d}`).value = String(Math.round(v * 1000));
    engine?.setFader(d, v);
  };
  const setCue = (d: number, on: boolean) => {
    mixer2.cue[d] = on;
    q(`#cue-${d}`).setAttribute('aria-pressed', String(on));
    engine?.setCue(d, on);
  };
  for (let d = 0; d < 2; d++) {
    for (let b = 0; b < 3; b++) {
      eqKnobs[d][b] = new Knob(q(`#eq-${d}-${b}`), (v) => { mixer2.eq[d][b] = v; engine?.setEq(d, b, v); }, fmtEq);
      q(`#kill-${d}-${b}`).addEventListener('click', () => setKill(d, b, !mixer2.kill[d][b]));
    }
    q<HTMLInputElement>(`#fader-${d}`).addEventListener('input', (e) => setFaderUI(d, Number((e.target as HTMLInputElement).value) / 1000));
    q(`#cue-${d}`).addEventListener('click', () => setCue(d, !mixer2.cue[d]));
  }
  q<HTMLInputElement>('#splitcue').addEventListener('change', (e) => { mixer2.split = (e.target as HTMLInputElement).checked; engine?.setSplitCue(mixer2.split); });
  const holdFx = (id: string, fn: (on: boolean) => void) => {
    const el = q(id);
    let on = false;
    const set = (v: boolean) => { if (v === on) return; on = v; el.classList.toggle('on', v); fn(v); };
    el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); void ensureAudio().then(() => set(true)); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => set(false));
    el.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true); } });
    el.addEventListener('keyup', () => set(false));
    return set;
  };
  const echoSet = holdFx('#fx-echo', (v) => engine?.setEcho(v));
  const washSet = holdFx('#fx-wash', (v) => engine?.setWash(v));

  // master level meter (peak, in dBFS) drawn in the frame loop
  const meterBar = q('#meter-bar'), meterHold = q('#meter-hold'), meterDb = q('#meter-db');
  const meterBuf = new Float32Array(2048);
  let holdDb = -60, holdT = 0;
  function drawMeter() {
    if (!engine) return;
    engine.analyser.getFloatTimeDomainData(meterBuf);
    let pk = 0;
    for (let i = 0; i < meterBuf.length; i++) { const a = Math.abs(meterBuf[i]); if (a > pk) pk = a; }
    const db = pk > 0 ? 20 * Math.log10(pk) : -60;
    const pos = (x: number) => Math.max(0, Math.min(1, (x + 48) / 48));
    if (db > holdDb || performance.now() - holdT > 1500) { holdDb = db; holdT = performance.now(); }
    const w = (meterBar.parentElement as HTMLElement).clientWidth;
    meterBar.style.setProperty('--mw', `${w}px`);
    meterBar.style.width = `${pos(db) * 100}%`;
    meterHold.style.left = `${pos(holdDb) * 100}%`;
    meterDb.textContent = db <= -59 ? '-∞ dB' : `${holdDb.toFixed(1)} dB`;
  }

  // ---------- MIDI ----------
  const midiMsg = q('#midi-msg'), midiDev = q('#midi-dev');
  const midi = new Midi({
    status: (t) => { midiMsg.textContent = t; },
    onChange: () => {
      const dv = midi.devices();
      const n = Object.keys(midi.bindings).length;
      midiDev.textContent = midi.access ? $t`입력: ${dv.inputs.join(', ') || $t`없음 (컨트롤러를 꽂으면 바로 잡혀요)`} · 출력: ${dv.outputs.join(', ') || $t`없음`} · 연결된 조작부 ${n}개` : $t`저장된 연결 ${n}개`;
    },
  });
  const reg = (id: string, label: string, kind: 'value' | 'button' | 'hold', el: HTMLElement, set: (v: number | boolean) => void) => midi.register({ id, label, kind, el, set });
  reg('xf', $t`크로스페이더`, 'value', xfIn, (v) => setXf(v as number));
  reg('filter', $t`마스터 필터`, 'value', q('#filter'), (v) => filterKnob.set((v as number) * 2 - 1, true));
  reg('tempo', $t`템포`, 'value', tempoIn, (v) => setTempo(TEMPO_MIN + (v as number) * (TEMPO_MAX - TEMPO_MIN)));
  reg('play', $t`재생 / 정지`, 'button', playBtn, () => playBtn.click());
  reg('drop', 'DROP', 'button', dropBtn, () => dropBtn.click());
  root.querySelectorAll<HTMLButtonElement>('[data-mix]').forEach((b) => reg(`mix${b.dataset.mix}`, b.textContent!.trim(), 'button', b, () => b.click()));
  reg('echo', 'ECHO', 'hold', q('#fx-echo'), (v) => { void ensureAudio().then(() => echoSet(v as boolean)); });
  reg('wash', 'WASH', 'hold', q('#fx-wash'), (v) => { void ensureAudio().then(() => washSet(v as boolean)); });
  for (let d = 0; d < 2; d++) {
    const D = 'AB'[d];
    [$t`저음`, $t`중음`, $t`고음`].forEach((ko, b) => {
      reg(`eq${d}${b}`, $t`덱 ${D} ${ko} EQ`, 'value', q(`#eq-${d}-${b}`), (v) => eqKnobs[d][b].set((v as number) * 2 - 1, true));
      reg(`kill${d}${b}`, $t`덱 ${D} ${ko} 킬`, 'button', q(`#kill-${d}-${b}`), () => setKill(d, b, !mixer2.kill[d][b]));
    });
    reg(`fader${d}`, $t`덱 ${D} 채널 볼륨`, 'value', q(`#fader-${d}`), (v) => setFaderUI(d, v as number));
    reg(`cue${d}`, $t`덱 ${D} CUE`, 'button', q(`#cue-${d}`), () => setCue(d, !mixer2.cue[d]));
  }
  const learnBtn = q<HTMLButtonElement>('#midi-learn');
  q('#midi-connect').addEventListener('click', async () => {
    if (await midi.connect()) {
      learnBtn.disabled = false;
      q<HTMLInputElement>('#midi-clock').disabled = false;
      midi.onChangeNow();
      midiMsg.textContent = Object.keys(midi.bindings).length ? $t`MIDI 연결됨. 저장된 연결이 바로 동작해요. 새로 연결하려면 "학습 시작"을 누르세요.` : $t`MIDI 연결됨. "학습 시작"을 누르고 화면의 조작부를 누른 뒤 컨트롤러를 움직이면 연결돼요.`;
    }
  });
  learnBtn.addEventListener('click', () => {
    const on = !midi.learning;
    midi.setLearning(on);
    learnBtn.textContent = on ? $t`학습 끝` : $t`학습 시작`;
    learnBtn.classList.toggle('on', on);
  });
  q('#midi-forget').addEventListener('click', () => { midi.forget(); midiMsg.textContent = $t`저장된 MIDI 연결을 모두 지웠어요.`; });
  q<HTMLInputElement>('#midi-clock').addEventListener('change', (e) => midi.setClock((e.target as HTMLInputElement).checked));
  midi.onChangeNow();

  // ---------- samples ----------
  const smpMsg = q('#smp-msg');
  async function setSample(i: number, name: string, data: ArrayBuffer, store: boolean) {
    try {
      const buf = await decode(data);
      mixer2.samples[i] = buf;
      if (engine) engine.samples[i] = buf;
      q(`#smp-name-${i}`).textContent = $t`${name} · ${buf.duration.toFixed(2)}초`;
      if (store) await saveSample(i, { name, data });
      return true;
    } catch {
      smpMsg.textContent = $t`'${name}' 은(는) 이 브라우저가 읽을 수 있는 소리 파일이 아니에요 (wav, mp3, ogg, m4a 등).`;
      return false;
    }
  }
  for (let i = 0; i < 2; i++) {
    q<HTMLInputElement>(`#smp-file-${i}`).addEventListener('change', async (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      (e.target as HTMLInputElement).value = '';
      if (f && (await setSample(i, f.name, await f.arrayBuffer(), true))) smpMsg.textContent = $t`s${i + 1}에 '${f.name}'을(를) 넣었어요. 코드에 s${i + 1}: x . . . 처럼 쓰면 울려요.`;
    });
    q(`#smp-play-${i}`).addEventListener('click', async () => {
      const e = await ensureAudio();
      if (!mixer2.samples[i]) { smpMsg.textContent = $t`s${i + 1}이 비어 있어요. 먼저 파일을 고르세요.`; return; }
      const s = e.ctx.createBufferSource(); s.buffer = mixer2.samples[i]; s.connect(e.ctx.destination); s.start();
    });
    q(`#smp-del-${i}`).addEventListener('click', async () => {
      mixer2.samples[i] = null; if (engine) engine.samples[i] = null;
      q(`#smp-name-${i}`).textContent = $t`비어 있음`;
      await saveSample(i, null);
    });
  }
  const smpBox = q('#samples');
  smpBox.addEventListener('dragover', (e) => { e.preventDefault(); smpBox.classList.add('drag'); });
  smpBox.addEventListener('dragleave', () => smpBox.classList.remove('drag'));
  smpBox.addEventListener('drop', async (e) => {
    e.preventDefault(); smpBox.classList.remove('drag');
    const files = [...(e.dataTransfer?.files ?? [])].filter((f) => f.type.startsWith('audio/') || /\.(wav|mp3|ogg|m4a|aif+|flac)$/i.test(f.name));
    const slot = mixer2.samples[0] ? (mixer2.samples[1] ? 0 : 1) : 0;
    for (const [k, f] of files.slice(0, 2).entries()) await setSample(files.length > 1 ? k : slot, f.name, await f.arrayBuffer(), true);
    if (files.length) smpMsg.textContent = $t`${files.length}개 파일을 넣었어요.`;
  });
  void loadSamples().then(async (list) => { for (const [i, st] of list.entries()) if (st) await setSample(i, st.name, st.data, false); });

  // ---------- export ----------
  const exMsg = q('#ex-msg');
  const exBars = () => Number(q<HTMLSelectElement>('#ex-bars').value);
  const stamp = () => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
  const currentPrograms = () => [0, 1].map((d) => editors[d].render().program ?? applied[d] ?? null);
  const offlineSetup = (e: Engine) => { applyMixer(e); e.setSplitCue(false); e.setFilter(filterV); for (const t of mutes) e.setMute(t, true); for (const t of solos) e.setSolo(t, true); };
  const exEnd = q<HTMLSelectElement>('#ex-end');
  // the same seed for every file of this visit: notes that come only sometimes fall in the same places in the WAV, the stems and the MIDI file
  let exSeed = (Math.random() * 2 ** 31) | 0;
  const exOpts = (): RenderOpts => ({ programs: currentPrograms(), heard: [0, 1].map((d) => mixer2.fader[d] > 0 && xfUI !== 1 - d), tempo: tempoUI, xf: xfUI, bars: exBars(), end: exEnd.value as 'loop' | 'tail', seed: exSeed, setup: offlineSetup });
  const exHint = () => {
    q('#ex-hint').textContent = exEnd.value === 'loop'
      ? $t`첫 박이 파일 맨 앞에서 시작하고 길이가 마디 수와 딱 맞아요. 반복해서 틀면 끊기지 않고 이어져요.`
      : $t`마지막 마디가 끝난 뒤에 울림이 사라질 때까지 ${TAIL_SECONDS}초가 더 붙어요. 한 번만 틀 때 좋아요.`;
  };
  exEnd.addEventListener('change', exHint);
  exHint();
  /** a loop shorter than the song's own round jumps back before the song does; say so */
  const exRound = (o: RenderOpts) => { const n = roundOf(o); return o.end !== 'loop' || o.bars % n === 0 ? '' : ' ' + (n > 32 ? $t`이 음악은 길이가 다른 줄들이 어긋나며 돌아서 한 바퀴가 아주 길어요. 반복하면 ${o.bars}마디마다 처음부터 다시 시작해요.` : $t`이 음악은 ${n}마디가 한 바퀴예요. 지금 고른 ${o.bars}마디로 반복하면 도중에 처음으로 돌아가요.`); };
  const exBtns = [...root.querySelectorAll<HTMLButtonElement>('#exportbox button')];
  const exRun = async (fn: () => Promise<void> | void) => {
    exBtns.forEach((b) => { b.disabled = true; });
    try { await fn(); } catch (err) { console.error(err); exMsg.textContent = $t`파일을 만들지 못했어요. 길이를 줄여서 다시 해 보세요.`; }
    exBtns.forEach((b) => { b.disabled = false; });
  };
  q('#ex-seed').addEventListener('click', () => { exSeed = (Math.random() * 2 ** 31) | 0; exMsg.textContent = $t`가끔만 울리는 음과 공기 소리를 새로 뽑았어요. 이제부터 받는 WAV와 MIDI는 모두 새로 뽑은 대로 나와요.`; });
  const saveBlob = (name: string, blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  q('#ex-wav').addEventListener('click', () => exRun(async () => {
    exMsg.textContent = $t`WAV를 계산하는 중…`;
    const o = exOpts(), blob = await renderWav(o, (x) => { exMsg.textContent = $t`WAV를 계산하는 중… ${Math.round(x * 100)}%`; });
    saveBlob(`night-circuit-${stamp()}-${o.bars}bars-${o.end}.wav`, blob);
    exMsg.textContent = $t`WAV (${(blob.size / 1048576).toFixed(1)}MB, ${o.bars}마디)를 내보냈어요.` + exRound(o);
  }));
  q('#ex-stems').addEventListener('click', () => exRun(async () => {
    const o = exOpts(), label = (n: string) => (n === 'vinyl' ? $t`레코드 잡음` : TRACK_KO[n as TrackName]);
    const { files, silent } = await renderStems(o, (k, n) => { exMsg.textContent = $t`악기별 WAV를 계산하는 중… ${k} / ${n}`; });
    for (const [k, f] of files.entries()) {
      saveBlob(`night-circuit-${stamp()}-${String(k).padStart(2, '0')}-${f.name === 'all' ? 'all-before-master' : f.name}.wav`, f.blob);
      // browsers drop files that are handed over all at once
      await new Promise((r) => setTimeout(r, 120));
    }
    exMsg.textContent = $t`소리 ${files.length - 1}개와 전체를 합친 파일 1개를 내보냈어요. 마지막에 전체 음량을 고르게 눌러 주는 처리(마스터)는 하지 않은 소리라, 나란히 놓고 틀면 합친 파일과 똑같아요. 브라우저가 "여러 파일 다운로드"를 물으면 허용해 주세요.`
      + (silent.length ? ' ' + $t`지금 들리지 않는 소리는 뺐어요: ${silent.map(label).join(', ')}.` : '') + exRound(o);
  }));
  for (let d = 0; d < 2; d++) {
    q(`#ex-mid-${d}`).addEventListener('click', () => exRun(() => {
      const o = exOpts();
      if (!o.programs[d]) { exMsg.textContent = $t`덱 ${'AB'[d]} 코드에 오류가 있어서 MIDI 파일을 만들 수 없어요.`; return; }
      saveBlob(`night-circuit-${stamp()}-deck${'AB'[d]}.mid`, new Blob([midiFile(o, d) as BlobPart], { type: 'audio/midi' }));
      exMsg.textContent = $t`덱 ${'AB'[d]}의 음표를 MIDI 파일로 내보냈어요. 스윙과 가끔만 울리는 음까지 WAV와 똑같이 들어 있어요. 악기마다 트랙이 나뉘고, 드럼은 10번 채널이에요.`;
    }));
  }

  // ---------- live performance: pad recorder, audio looper, scenes, launch timing ----------
  live = new Live({
    root,
    ensureAudio,
    engine: () => engine,
    startPlay: (from?: number) => { if (engine && !engine.running) startPlay(from ?? 0); },
    text: (d) => editors[d].text,
    setText: (d, t) => { editors[d].text = t; },
    applyNow,
    apply,
    dominant: () => (dominant(0) ? 0 : 1),
    changed: queueAutosave,
  });
  live.onScenes = () => { queueAutosave(); helper?.sync(); };
  const write = (d: number, text: string) => { const ta = editors[d].ta, top = ta.scrollTop; ta.value = text; ta.scrollTop = top; };
  // going back to an untouched song lights its button up again
  const title = (code: string) => code.split('\n', 1)[0];
  // the menu keeps the name of the song a change was made to, and goes blank for a song that is not in it, as after a dice roll
  const whichPreset = (d: number) => {
    const text = editors[d].text;
    deckPreset[d] = PRESETS.find((p) => isSong(p, text))?.id ?? null;
    setPre(d, songAt(title(text))?.id ?? '');
    markPresets();
  };
  // applying code sets the tempo written in it; a tempo chosen by hand should survive the helper's changes
  const atTempo = (d: number, fn: () => void) => { const was = applied[d]?.tempo, now = tempoUI; fn(); if (applied[d]?.tempo === was && tempoUI !== now) setTempo(now); };
  helper = new Helper(q('#helper'), {
    text: (d) => editors[d].text,
    edit: (d, text) => atTempo(d, () => { remember(d); write(d, text); apply(d); whichPreset(d); }),
    preview: (d, text) => { remember(d); passing[d] = text; history[d].time = 0; atTempo(d, () => { write(d, text); apply(d); }); whichPreset(d); },
    prog: (d) => editors[d].last?.partial ?? EMPTY,
    heard: () => (dominant(0) ? 0 : 1),
    listen: (d) => { setXf(d); showSide(d); },
    playing: () => !!engine?.running,
    play: async () => { await ensureAudio(); if (engine && !engine.running) startPlay(0); },
    bar: () => (engine?.running && ctx ? Math.floor(Math.max(0, engine.stepAt(ctx.currentTime)) / 16) : -1),
    undo: (d) => atTempo(d, () => { travel(d, -1); whichPreset(d); }),
    redo: (d) => atTempo(d, () => { travel(d, 1); whichPreset(d); }),
    hearChord: (d, deg, seventh) => { void ensureAudio().then((e) => e.previewChord(d, deg, seventh)); },
    scenes: () => live!.scenes.map((s) => s?.name ?? null),
    inScene: (d, text) => live!.scenes.some((s) => s && (d ? s.b : s.a) === text),
    saveScene: (name, a, b) => {
      const i = live!.scenes.findIndex((s) => !s);
      if (i < 0) return false;
      live!.setScenes(live!.scenes.map((s, k) => (k === i ? { name, a, b } : s)));
      queueAutosave();
      return true;
    },
    shelve: (d, text, name) => shelve({ ...rawSet(), [d ? 'b' : 'a']: text }, name, (x) => (d ? x.b : x.a) === text),
    openTab: (id) => showTab(id),
  });
  translatePage(root);
  midi.onNote = (n, v, on) => live!.midiNote(n, v, on);
  const launchSel = q<HTMLSelectElement>('#launch');
  launchSel.addEventListener('change', () => {
    launchBars = Number(launchSel.value);
    if (engine) engine.launchBars = launchBars;
    updateStatus(0); updateStatus(1);
  });
  q<HTMLInputElement>('#metro').addEventListener('change', (e) => { if (engine) engine.metronome = (e.target as HTMLInputElement).checked; });
  for (let i = 0; i < 8; i++) reg(`scene${i}`, $t`장면 ${i + 1}`, 'button', q(`#scene-${i}`), () => live!.launchScene(i));
  for (let i = 0; i < 4; i++) {
    reg(`loopRec${i}`, $t`루프 ${i + 1} 녹음`, 'button', q(`#al-rec-${i}`), () => live!.slotRecord(i));
    reg(`loopPlay${i}`, $t`루프 ${i + 1} 재생 / 멈춤`, 'button', q(`#al-play-${i}`), () => live!.slotPlay(i));
    reg(`loopVol${i}`, $t`루프 ${i + 1} 음량`, 'value', q(`#al-vol-${i}`), (v) => live!.slotVolume(i, v as number));
  }
  reg('padRec', $t`패드 녹음`, 'button', q('#lr-rec'), () => live!.padRecord());

  // ---------- tour ----------
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('.tabs [role=tab]')];
  const showTab = (id: string, focus = false) => {
    const tab = tabs.find((t) => t.id === `tab-${id}`) ?? tabs[0];
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      q(`#${t.getAttribute('aria-controls')}`).hidden = !on;
    }
    if (focus) tab.focus();
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (tab.id === 'tab-roll') roll?.sync(true);
    if (tab.id === 'tab-texture') texture?.sync();
    try { localStorage.setItem('nc-tab', tab.id.slice(4)); } catch { /* private mode */ }
  };
  q('.tabs').addEventListener('click', (e) => { const t = (e.target as HTMLElement).closest<HTMLElement>('[role=tab]'); if (t) showTab(t.id.slice(4)); });
  q('.tabs').addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[(e as KeyboardEvent).key];
    if (!d) return;
    e.preventDefault();
    const i = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
    showTab(tabs[(i + d + tabs.length) % tabs.length].id.slice(4), true);
  });
  try { showTab(localStorage.getItem('nc-tab') || 'live'); } catch { showTab('live'); }
  scrollTo(0, 0);
  const helpBtn = q('#help'), helpMenu = q('#helpmenu');
  const setHelp = (on: boolean) => { helpMenu.hidden = !on; helpBtn.setAttribute('aria-expanded', String(on)); };
  helpBtn.addEventListener('click', () => setHelp(helpMenu.hidden));
  document.addEventListener('pointerdown', (e) => { if (!(e.target as HTMLElement).closest('.helpwrap')) setHelp(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setHelp(false); });
  helpMenu.addEventListener('click', () => setHelp(false));
  q('#tour-btn').addEventListener('click', () => { coach.stop(); startTour(root, TOUR, showTab); });
  q('#coach-btn').addEventListener('click', () => { const d = dominant(0) ? 0 : 1; setMode(d, 'grid'); showSide(d); coach.start(!!engine?.running); });
  mountSettings(root, { changed: () => { roll?.sync(true); grids.forEach((g) => g.sync()); } });
  const langBtn = q('#langbtn');
  langBtn.textContent = lang === 'en' ? '한국어' : 'English';
  langBtn.lang = lang === 'en' ? 'ko' : 'en';
  langBtn.addEventListener('click', () => { saveAuto(rawSet()); setLang(lang === 'en' ? 'ko' : 'en'); location.search = ''; if (!location.search) location.reload(); });
  for (const id of ['#home', '#intro-link']) q<HTMLAnchorElement>(id).href = lang === 'en' ? '/night-circuit/' : '/night-circuit/ko/';
  if (lang === 'en') q('#guide-link').textContent = 'Manual (Korean)';

  // ---------- video ----------
  const flashFns = new Set<(k: TrackName) => void>();
  const vdMsg = q('#vd-msg'), vdGo = q<HTMLButtonElement>('#vd-go');
  if (!videoType()) { vdGo.disabled = true; vdMsg.textContent = $t`이 브라우저는 영상 녹화를 지원하지 않아요. Chrome이나 Safari 최신 버전에서 열어 주세요.`; }
  vdGo.addEventListener('click', async () => {
    const e = await ensureAudio();
    if (!e.running) startPlay();
    vdGo.disabled = true;
    vdMsg.textContent = $t`녹화하는 중이에요. 끝날 때까지 이 탭을 열어 두세요. 녹화하는 동안 바꾸는 것도 영상에 담겨요.`;
    try {
      const v = await makeVideo({
        engine: e, bars: Number(q<HTMLSelectElement>('#vd-bars').value), shape: q<HTMLSelectElement>('#vd-shape').value as Shape, title: q<HTMLInputElement>('#vd-title').value.trim(),
        prog: () => e.decks[e.xf < 0.5 ? 0 : 1].prog, onProgress: (v) => { q('#vd-prog').style.width = `${v * 100}%`; },
        flashes: (fn) => { flashFns.add(fn); return () => flashFns.delete(fn); },
      });
      saveBlob(`night-circuit-${stamp()}.${v.ext}`, v.blob);
      vdMsg.textContent = $t`영상을 받았어요 (${v.ext}, ${(v.blob.size / 1048576).toFixed(1)}MB).`;
    } catch (err) { vdMsg.textContent = (err as Error).message; }
    q('#vd-prog').style.width = '0%';
    vdGo.disabled = false;
  });

  // ---------- presets grid ----------
  const pgrid = q('#pgrid'), fams = q('#fams'), prow = document.createElement('div');
  const card = (p: Preset) => {
    const own = titleOf(p), full = [nameOf(p), own, `${p.tempo} BPM`].filter(Boolean).join(', ');
    return `<button type="button" class="pcard" data-id="${p.id}" aria-label="${esc(full)}" title="${esc([nameOf(p), own, T(p.desc)].filter(Boolean).join(' · '))}"><b>${esc(nameOf(p))}</b><small>${own ? `<span>${esc(own)}</span>` : ''}<i>${p.tempo}</i></small><span class="pdeck" aria-hidden="true"></span></button>`;
  };
  const shelves = FAMILIES.filter((f) => BY_FAMILY[f].length);
  fams.innerHTML = shelves.map((f) => `<button type="button" role="tab" id="fam-${f}" data-fam="${f}" aria-controls="pgrid" aria-selected="false" tabindex="-1">${esc(FAM[f])}<span class="fmark" aria-hidden="true"></span></button>`).join('');
  prow.className = 'prow1';
  const pageBtn = (k: number, label: string) => { const b = document.createElement('button'); b.type = 'button'; b.className = `pmore ${k < 0 ? 'pl' : 'pr'}`; b.tabIndex = -1; b.title = label; b.setAttribute('aria-label', label); b.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7.500 4.500 5.500 5.500-5.500 5.500"/></svg>'; b.addEventListener('click', () => prow.scrollBy({ left: k * prow.clientWidth * 0.8, behavior: reduceMotion ? 'auto' : 'smooth' })); return b; };
  pgrid.append(prow, pageBtn(-1, $t`앞쪽 곡 보기`), pageBtn(1, $t`뒤쪽 곡 더 보기`));
  const edges = () => { pgrid.classList.toggle('before', prow.scrollLeft > 4); pgrid.classList.toggle('after', prow.scrollLeft + prow.clientWidth < prow.scrollWidth - 4); };
  prow.addEventListener('scroll', edges, { passive: true });
  new ResizeObserver(edges).observe(prow);
  /** move a sideways list so that one of its buttons is in view; never moves the page */
  const reveal = (box: HTMLElement, el: HTMLElement) => { const a = box.getBoundingClientRect(), r = el.getBoundingClientRect(); if (r.left < a.left + 30 || r.right > a.right - 30) box.scrollLeft += r.left - a.left - (a.width - r.width) / 2; };
  let fam: Family | null = null, famChosen = false;
  function showFam(f: Family) {
    if (f === fam || !shelves.includes(f)) return;
    fam = f;
    for (const b of fams.querySelectorAll<HTMLElement>('[data-fam]')) { const on = b.dataset.fam === f; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on) reveal(fams, b); }
    pgrid.setAttribute('aria-labelledby', `fam-${f}`);
    prow.innerHTML = BY_FAMILY[f].map(card).join('');
    prow.scrollLeft = 0;
    markPresets();
    const lit = prow.querySelector<HTMLElement>('.pcard:not([data-deck=""])'); if (lit) reveal(prow, lit);
    edges();
  }
  /** until the visitor opens a family, show the one of the deck that is heard */
  let followed = -1;
  function followFam() { const p = PRESETS.find((x) => x.id === selects[dominant(0) ? 0 : 1].value); if (!famChosen && p) showFam(p.family); }
  fams.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-fam]'); if (b) { famChosen = true; showFam(b.dataset.fam as Family); } });
  fams.addEventListener('keydown', (e) => {
    const n = shelves.length, at = shelves.indexOf(fam!), to = ({ ArrowLeft: (at - 1 + n) % n, ArrowRight: (at + 1) % n, Home: 0, End: n - 1 } as Record<string, number>)[e.key];
    if (to === undefined || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault(); famChosen = true; showFam(shelves[to]);
    fams.querySelector<HTMLElement>(`[data-fam="${shelves[to]}"]`)!.focus({ preventScroll: true });
  });
  pgrid.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('.pcard') as HTMLElement | null;
    if (!b) return;
    const p = PRESETS.find((x) => x.id === b.dataset.id)!;
    famChosen = true;
    void mixIn(p);
  });
  function markPresets() {
    const on = [0, 1].map((d) => { const p = PRESETS.find((x) => x.id === deckPreset[d]); return p && isSong(p, appliedSrc[d]) ? p : null; });
    const decksOf = (hit: (p: Preset) => boolean) => [0, 1].filter((d) => on[d] && hit(on[d]!)).map((d) => 'AB'[d]).join('');
    for (const b of pgrid.querySelectorAll<HTMLElement>('.pcard')) {
      b.dataset.deck = decksOf((p) => p.id === b.dataset.id);
      b.querySelector('.pdeck')!.textContent = b.dataset.deck;
    }
    for (const b of fams.querySelectorAll<HTMLElement>('[data-fam]')) {
      const held = decksOf((p) => p.family === b.dataset.fam);
      b.querySelector('.fmark')!.innerHTML = [...held].map((x) => `<i class="f${x.toLowerCase()}">${x}</i>`).join('');
      b.title = held.length > 1 ? $t`덱 A와 B에 이 종류의 곡이 있어요` : held ? $t`덱 ${held}에 이 종류의 곡이 있어요` : '';
    }
    followFam();
  }
  async function mixIn(p: Preset) {
    const e = await ensureAudio();
    if (!e.running) {
      loadPreset(0, p);
      showSide(0);
      setXf(0);
      setTempo(p.tempo);
      startPlay();
      return;
    }
    const target = e.xf < 0.5 ? 1 : 0;
    loadPreset(target, p);
    showSide(target);
    mixTo(target);
  }

  // ---------- a new song: dice and the song of the day ----------
  const moodSel = q<HTMLSelectElement>('#dice-mood');
  const ANY: Record<Family, string> = { house: $t`아무 하우스나`, techno: $t`아무 테크노나`, psy: $t`아무 싸이·트랜스나`, hiphop: $t`아무 힙합이나`, dubstep: $t`아무 덥스텝이나`, dnb: $t`아무 드럼앤드베이스나`, ambient: $t`아무 앰비언트나`, more: $t`그 밖의 아무거나` };
  moodSel.innerHTML = `<option value="">${$t`아무거나`}</option>` + famGroups(ROLLABLE, nameOf, (f) => `<option value="any:${f}">${esc(ANY[f])}</option>`);
  const playSong = (code: string, tempo: number) => mixIn({ family: 'more', id: '', name: '', en: '', desc: '', tempo, code });
  q('#dice').addEventListener('click', () => {
    const seed = Math.floor(Math.random() * 1e9), v = moodSel.value;
    const p = ROLLABLE.find((x) => x.id === v) ?? pickGenre(seed, v.startsWith('any:') ? (v.slice(4) as Family) : undefined);
    if (!p) return;
    const s = rollSong(p.id, seed, $t`굴린 곡 ${seed % 10000} · ${nameOf(p)}`);
    void playSong(s.code, s.tempo);
  });
  q('#today').addEventListener('click', () => {
    const day = new Date(), seed = todaySeed(day), p = pickGenre(seed);
    if (!p) return;
    const date = day.toLocaleDateString(lang === 'en' ? 'en-US' : 'ko-KR', { month: 'long', day: 'numeric' });
    const s = rollSong(p.id, seed, $t`${date} 오늘의 곡 · ${nameOf(p)}`);
    void playSong(s.code, s.tempo);
    toast($t`오늘 여기 온 모두에게 똑같은 곡이에요. 바꿔서 공유해 보세요.`);
  });

  // ---------- transport ----------
  async function ensureAudio(): Promise<Engine> {
    if (engine && ctx) {
      if (ctx.state !== 'running') await ctx.resume();
      return engine;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC({ latencyHint: 'interactive' });
    engine = new Engine(ctx);
    for (let d = 0; d < 2; d++) if (applied[d]) engine.setProgram(d, applied[d]!);
    engine.setTempo(tempoUI);
    engine.setXf(xfUI);
    engine.setFilter(filterV);
    applyMixer(engine);
    engine.onClock = (st, t, sd) => midi.clockStep(st, t + engine!.masterDelay, sd, ctx!);
    engine.onStep = (st, t) => live?.onStep(st, t);
    engine.launchBars = launchBars;
    engine.metronome = q<HTMLInputElement>('#metro').checked;
    for (const t of mutes) engine.setMute(t, true);
    for (const t of solos) engine.setSolo(t, true);
    engine.lookahead = ahead();
    startTimer();
    if (ctx.state !== 'running') await ctx.resume();
    const viz = (root.querySelector('#viz') as HTMLElement);
    viz.classList.add('live');
    return engine;
  }

  function startTimer() {
    const tick = () => {
      if (!engine || !ctx || !engine.running) return;
      engine.schedule(ctx.currentTime + engine.lookahead);
      if (engine.events.length > 1500) { const now = ctx.currentTime; engine.events = engine.events.filter((e) => e.time > now - 0.05 || e.kind === 'applied'); }
    };
    // a worker timer keeps ticking in background tabs, where main-thread timers are throttled to 1 Hz
    try {
      const src = 'let id=null;onmessage=e=>{if(e.data==="go"){if(id===null)id=setInterval(()=>postMessage(0),25)}else{clearInterval(id);id=null}}';
      const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      w.onmessage = tick;
      w.postMessage('go');
    } catch {
      setInterval(tick, 25);
    }
  }
  // how far ahead the music is planned. Stage mode plans almost a second, which a frozen page does not use up.
  let stage = false;
  const ahead = () => (document.hidden ? 1.5 : stage ? 0.8 : 0.12);
  document.addEventListener('visibilitychange', () => { if (engine) engine.lookahead = ahead(); });
  const stageIn = q<HTMLInputElement>('#stage');
  const setStage = (on: boolean) => {
    stage = on; stageIn.checked = on;
    root.classList.toggle('stage', on);
    if (engine) engine.lookahead = ahead();
    try { localStorage.setItem('nc-stage', on ? '1' : '0'); } catch { /* private mode */ }
  };
  try { setStage(localStorage.getItem('nc-stage') === '1'); } catch { /* private mode */ }
  stageIn.addEventListener('change', () => setStage(stageIn.checked));
  addEventListener('beforeunload', (e) => { if ((stage && engine?.running) || take || recBusy) { e.preventDefault(); e.returnValue = ''; } });

  function startPlay(fromStep = 0) {
    if (!engine) return;
    const d = (engine.xf <= 0.5 ? 0 : 1);
    const t = applied[d]?.tempo;
    if (t) setTempo(t);
    engine.start();
    engine.step = fromStep;
    live?.onTransportStart();
    engine.schedule(engine.ctx.currentTime + engine.lookahead);
    playBtn.classList.add('on');
    playBtn.setAttribute('aria-label', $t`정지`);
    playBtn.querySelector('.pl')!.textContent = $t`정지`;
    root.classList.add('playing');
    coach.done('play');
    updateStatus(0); updateStatus(1);
  }
  function stopPlay() {
    roll?.setStep(-1);
    midi.clockStop();
    engine?.stop();
    live?.onTransportStop();
    playBtn.classList.remove('on');
    playBtn.setAttribute('aria-label', $t`재생`);
    playBtn.querySelector('.pl')!.textContent = $t`재생`;
    root.classList.remove('playing');
    editors.forEach((e) => e.setActive([]));
    grids.forEach((g) => g.setStep(-1));
    circuit.pos = -1;
    beats.forEach((b) => b.classList.remove('on'));
    dropBtn.className = 'drop';
    mixMsg.textContent = '';
    void stopRec();
    updateStatus(0); updateStatus(1);
  }
  playBtn.addEventListener('click', async () => {
    const e = await ensureAudio();
    if (e.running) stopPlay(); else startPlay();
  });
  document.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if (e.key !== ' ' || (!t.closest('.grid .cell') && t.closest('textarea, input, select, button, a, [role="slider"]'))) return;
    e.preventDefault();
    playBtn.click();
  });

  // ---------- tempo ----------
  function setTempo(bpm: number) {
    if (!Number.isFinite(bpm)) return;
    tempoUI = Math.round(Math.max(TEMPO_MIN, Math.min(TEMPO_MAX, bpm)) * 10) / 10;
    engine?.setTempo(tempoUI);
    tempoIn.value = String(tempoUI);
    tempoOut.textContent = (tempoUI * (1 + bend * BEND)).toFixed(1);
    live?.onTempo();
    queueAutosave();
  }
  tempoIn.addEventListener('input', () => setTempo(Number(tempoIn.value)));
  root.querySelectorAll<HTMLButtonElement>('[data-nudge]').forEach((b) =>
    b.addEventListener('click', (e) => setTempo(tempoUI + Number(b.dataset.nudge) * (e.shiftKey ? 0.1 : 1))),
  );

  // tap tempo: the average distance between the last taps
  let beatsTapped: number[] = [];
  const tapTempo = (at: number) => {
    if (beatsTapped.length && at - beatsTapped[beatsTapped.length - 1] > 2000) beatsTapped = [];
    beatsTapped = [...beatsTapped.slice(-8), at];
    for (const b of root.querySelectorAll<HTMLElement>('[data-tap]')) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }
    if (beatsTapped.length < 3) return;
    let bpm = (60000 * (beatsTapped.length - 1)) / (at - beatsTapped[0]);
    while (bpm > TEMPO_MAX) bpm /= 2;
    while (bpm < TEMPO_MIN) bpm *= 2;
    setTempo(bpm);
  };
  root.querySelectorAll<HTMLElement>('[data-tap]').forEach((b) => {
    b.addEventListener('pointerdown', (e) => tapTempo(e.timeStamp));
    b.addEventListener('click', (e) => { if (!e.detail) tapTempo(e.timeStamp); }); // from the keyboard
  });
  // nudge: a little slower or faster while held, to slide the beat under another player's
  const BEND = 0.03;
  let bend = 0;
  const setBend = (dir: number) => {
    if (dir === bend) return;
    bend = dir;
    engine?.setBend(1 + dir * BEND);
    if (dir) live?.onBend(); else live?.onTempo();
    tempoOut.textContent = (tempoUI * (1 + dir * BEND)).toFixed(1);
    root.classList.toggle('bending', !!dir);
    for (const b of root.querySelectorAll<HTMLElement>('[data-bend]')) b.classList.toggle('on', Number(b.dataset.bend) === dir);
  };
  root.querySelectorAll<HTMLElement>('[data-bend]').forEach((b) => {
    const dir = Number(b.dataset.bend);
    b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); setBend(dir); });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'keyup', 'blur']) b.addEventListener(ev, () => { if (bend === dir) setBend(0); });
    b.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setBend(dir); } });
  });
  addEventListener('blur', () => setBend(0));
  const BEND_KEYS: Record<string, number> = { BracketLeft: -1, BracketRight: 1 };
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('textarea, select, input:not([type=range]):not([type=checkbox]):not([type=radio])')) return;
    if (e.code !== 'KeyT' && !BEND_KEYS[e.code]) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'KeyT') tapTempo(e.timeStamp); else setBend(BEND_KEYS[e.code]);
  });
  document.addEventListener('keyup', (e) => { if (BEND_KEYS[e.code] && BEND_KEYS[e.code] === bend) setBend(0); });
  reg('tap', $t`박자 두드리기 (탭)`, 'button', q('#tap'), () => tapTempo(performance.now()));
  reg('bendDown', $t`누르는 동안만 조금 느리게`, 'hold', q('#bend-dn'), (v) => setBend(v ? -1 : 0));
  reg('bendUp', $t`누르는 동안만 조금 빠르게`, 'hold', q('#bend-up'), (v) => setBend(v ? 1 : 0));

  // ---------- crossfader / auto-mix ----------
  function setXf(x: number) {
    xfUI = x;
    xfIn.value = String(Math.round(x * 1000));
    engine?.setXf(x);
    root.style.setProperty('--xf', String(x));
    mixMsg.textContent = '';
    queueAutosave();
  }
  xfIn.addEventListener('input', () => setXf(Number(xfIn.value) / 1000));
  function mixTo(d: number) {
    if (!engine || !engine.running) { setXf(d); return; }
    engine.autoMix(d, 8);
    mixMsg.textContent = $t`다음 마디부터 8마디 동안 덱 ${d ? 'B' : 'A'}(으)로 넘어갑니다`;
  }
  root.querySelectorAll<HTMLButtonElement>('[data-mix]').forEach((b) => b.addEventListener('click', () => mixTo(Number(b.dataset.mix))));

  // ---------- filter / drop ----------
  const fmtF = (v: number) => {
    if (v === 0) return $t`열림 · OPEN`;
    if (v < 0) { const f = 20000 * Math.pow(160 / 20000, -v); return `LP ${f >= 1000 ? (f / 1000).toFixed(1) + 'k' : Math.round(f)}Hz`; }
    const f = 20 * Math.pow(5000 / 20, v);
    return `HP ${f >= 1000 ? (f / 1000).toFixed(1) + 'k' : Math.round(f)}Hz`;
  };
  const filterKnob = new Knob(q('#filter'), (v) => { filterV = v; engine?.setFilter(v); filterOut.textContent = fmtF(v); }, fmtF);
  filterOut.textContent = fmtF(0);
  dropBtn.addEventListener('click', async () => {
    const e = await ensureAudio();
    if (!e.running) startPlay();
    if (e.drop()) { dropBtn.className = 'drop armed'; dropBtn.querySelector('small')!.textContent = $t`다음 마디에 저음 컷`; }
  });

  // ---------- mixer ----------
  const mixer = q('#strips');
  const msq = q<HTMLInputElement>('#msq');
  mixer.innerHTML = TRACKS.map(
    (t) => `<div class="strip" data-t="${t}">
      <div class="leds" aria-hidden="true"><i class="la"></i><i class="lb"></i></div>
      <b>${T(TRACK_KO[t])}</b>
      <div class="ms"><button type="button" class="m" aria-pressed="false" aria-label="${$t`${T(TRACK_KO[t])} 끄기`}" title="${$t`끄기`}">M</button><button type="button" class="s" aria-pressed="false" aria-label="${$t`${T(TRACK_KO[t])}만 듣기`}" title="${$t`이것만 듣기`}">S</button></div>
    </div>`,
  ).join('');
  const leds = new Map<string, HTMLElement>();
  const levels = new Map<string, number>();
  for (const s of mixer.querySelectorAll<HTMLElement>('.strip')) {
    const t = s.dataset.t as TrackName;
    leds.set(`0${t}`, s.querySelector('.la')!);
    leds.set(`1${t}`, s.querySelector('.lb')!);
    const m = s.querySelector<HTMLButtonElement>('.m')!, so = s.querySelector<HTMLButtonElement>('.s')!;
    m.addEventListener('click', () => {
      const on = !mutes.has(t);
      if (on) mutes.add(t); else mutes.delete(t);
      m.setAttribute('aria-pressed', String(on));
      if (msq.checked && engine?.running) engine.onNextBar((at) => engine!.setMute(t, on, at));
      else engine?.setMute(t, on);
      s.classList.toggle('muted', on);
    });
    so.addEventListener('click', () => {
      const on = !solos.has(t);
      if (on) solos.add(t); else solos.delete(t);
      so.setAttribute('aria-pressed', String(on));
      if (msq.checked && engine?.running) engine.onNextBar((at) => engine!.setSolo(t, on, at));
      else engine?.setSolo(t, on);
      mixer.classList.toggle('soloing', solos.size > 0);
      s.classList.toggle('soloed', on);
    });
  }

  // ---------- recording ----------
  // WAV of the finished sound, sample by sample (recorder.ts); the browser's own small format where that is not possible
  interface Take { ext: string; kind: string; seconds(): number; stop(): Promise<Blob> }
  let take: Take | null = null, recBusy = false, recUrl = '';
  const clock = (sec: number) => { const s = Math.floor(sec + 0.02), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`; };
  const canSmall = typeof MediaRecorder !== 'undefined', canWav = typeof AudioWorkletNode !== 'undefined';
  if (!canSmall && !canWav) { recBtn.disabled = true; recBtn.title = $t`이 브라우저는 소리를 녹음할 수 없어요`; }
  const fmtSel = q<HTMLSelectElement>('#recfmt');
  const fmtNote = () => {
    const bits = Number(fmtSel.value) as Bits, rate = ctx?.sampleRate ?? 48000;
    q('#recfmt-note').textContent = bits ? $t`음질이 그대로예요. 한 번에 약 ${Math.floor(longest(rate, bits) / 3600)}시간까지, 1분에 약 ${Math.round((rate * bits * 2 * 60) / 8e6)}MB예요.` : $t`소리를 줄여 담아요(WebM 등). 1분에 약 1MB예요.`;
  };
  try { const f = localStorage.getItem('nc-recfmt'); if (f && [...fmtSel.options].some((o) => o.value === f)) fmtSel.value = f; } catch { /* private mode */ }
  fmtSel.addEventListener('change', () => { fmtNote(); try { localStorage.setItem('nc-recfmt', fmtSel.value); } catch { /* private mode */ } });
  fmtNote();
  async function wavTake(e: Engine, bits: Bits): Promise<Take> {
    const r = await WavRecorder.start(e.ctx as AudioContext, e.masterTap, bits, () => { void stopRec().then(() => toast($t`WAV 파일 하나에 담을 수 있는 길이가 다 차서 녹음을 마쳤어요. 계속하려면 REC를 다시 누르세요.`)); });
    return { ext: 'wav', kind: bits === 24 ? $t`WAV 24비트` : $t`WAV 16비트`, seconds: () => r.seconds, stop: () => r.stop() };
  }
  function smallTake(e: Engine): Take {
    const mime = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/webm', 'audio/mp4'].find((m) => MediaRecorder.isTypeSupported?.(m));
    const r = new MediaRecorder(e.recDest!.stream, mime ? { mimeType: mime } : undefined), parts: Blob[] = [], t0 = performance.now();
    const type = r.mimeType || mime || 'audio/webm', ext = type.includes('ogg') ? 'ogg' : type.includes('mp4') ? 'm4a' : 'webm';
    r.ondataavailable = (ev) => { if (ev.data.size) parts.push(ev.data); };
    r.start(1000);
    return { ext, kind: ext, seconds: () => (performance.now() - t0) / 1000, stop: () => new Promise((done) => { r.onstop = () => done(new Blob(parts, { type })); r.stop(); }) };
  }
  async function startRec() {
    if (recBusy || take) return;
    recBusy = true;
    try {
      const e = await ensureAudio(), bits = Number(fmtSel.value) as Bits;
      if (bits && canRecordWav(e.ctx)) try { take = await wavTake(e, bits); } catch (err) { console.warn(err); }
      if (!take) { if (bits) toast($t`WAV로 녹음할 수 없어서 작은 파일로 녹음해요.`); take = smallTake(e); }
      recBtn.classList.add('on');
      // the recorder is already listening when the first beat comes
      if (!e.running) startPlay();
    } catch { toast($t`녹음하지 못했어요. 다시 눌러 보세요.`); }
    recBusy = false;
  }
  async function stopRec() {
    const x = take;
    if (!x) return;
    take = null; recBusy = true;
    recBtn.classList.remove('on');
    recBtn.querySelector('.rl')!.textContent = 'REC';
    try {
      const blob = await x.stop(), len = clock(x.seconds()), d = new Date();
      if (recUrl) URL.revokeObjectURL(recUrl);
      recUrl = URL.createObjectURL(blob);
      dl.href = recUrl;
      dl.download = `night-circuit-${stamp()}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}.${x.ext}`;
      dl.title = $t`마지막 녹음 다시 받기 · ${len} · ${x.kind}`;
      dl.removeAttribute('aria-disabled');
      // handed over at once, so a closed tab cannot lose it
      dl.click();
      toast($t`녹음을 저장했어요. 길이 ${len}, ${x.kind}, ${(blob.size / 1048576).toFixed(1)}MB예요. REC 옆의 화살표를 누르면 다시 받을 수 있어요.`);
    } catch { toast($t`녹음하지 못했어요. 다시 눌러 보세요.`); }
    recBusy = false;
  }
  recBtn.addEventListener('click', () => { void (take ? stopRec() : startRec()); });

  // ---------- visualiser ----------
  const cv = q<HTMLCanvasElement>('#viz');
  const g = cv.getContext('2d')!;
  let W = 0, H = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = cv.getBoundingClientRect();
    W = r.width; H = r.height;
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
  };
  new ResizeObserver(resize).observe(cv);
  resize();
  let freq = new Uint8Array(0);
  let smooth = new Float32Array(0);
  let pulse = 0;

  // ---------- the circuit in the middle: the deck you can hear, as a loop road ----------
  const circuit = new Ring();
  circuit.muted = (k) => mutes.has(k) || (solos.size > 0 && !solos.has(k));
  const circuitView = mountRing(q<HTMLCanvasElement>('#ring'), circuit, (k, i) => { const d = dominant(0) ? 0 : 1; grids[d].press(k, i, Math.max(0, Math.floor(circuit.pos / 16))); });

  // the glowing sound wave of the first version, kept for the neon theme
  let wave = new Float32Array(0);
  function drawWave(hue: number) {
    const mid = H * 0.5, amp = H * 0.42, live = !!engine?.running;
    if (live) { const an = engine!.analyser; if (wave.length !== an.fftSize) wave = new Float32Array(an.fftSize); an.getFloatTimeDomainData(wave); }
    let s0 = 0;
    // start on a rising zero crossing so the trace holds still
    if (live) for (let i = 1; i < wave.length / 2; i++) if (wave[i - 1] < 0 && wave[i] >= 0) { s0 = i; break; }
    const span = Math.min(wave.length - s0, 1400), n = Math.max(2, Math.floor(W));
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const y = live ? wave[s0 + Math.floor((i / n) * span)] * amp : Math.sin(i / 20) * 2.5 * Math.sin((i / n) * Math.PI);
      g.lineTo(i, mid - y);
    }
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(240,244,255,0.85)'; g.shadowColor = `hsla(${hue},90%,70%,0.8)`; g.shadowBlur = 8 * dpr;
    g.stroke(); g.shadowBlur = 0;
  }

  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const x = engine ? engine.xf : xfUI;
    const [hueA, hueB] = LOOK.hue;
    const hue = hueA + (hueB - hueA) * x;

    pulse *= 0.9;

    const N = Math.max(24, Math.min(140, Math.floor(W / 7)));
    if (smooth.length !== N) smooth = new Float32Array(N);
    if (engine) {
      const an = engine.analyser;
      if (freq.length !== an.frequencyBinCount) freq = new Uint8Array(an.frequencyBinCount);
      an.getByteFrequencyData(freq);
    }
    const sr = ctx?.sampleRate ?? 48000;
    const binHz = sr / 2 / Math.max(1, freq.length);
    const bw = W / N;
    for (let i = 0; i < N; i++) {
      let v = 0;
      if (freq.length) {
        const f0 = 28 * Math.pow(16000 / 28, i / N), f1 = 28 * Math.pow(16000 / 28, (i + 1) / N);
        const b0 = Math.floor(f0 / binHz), b1 = Math.max(b0 + 1, Math.ceil(f1 / binHz));
        for (let b = b0; b < b1 && b < freq.length; b++) v = Math.max(v, freq[b]);
        v /= 255;
      }
      v = Math.pow(v, 1.7);
      smooth[i] = Math.max(v, smooth[i] * 0.9);
      const h = smooth[i] * H * 0.82;
      if (h < 1) continue;
      const hh = hue + (i / N - 0.5) * 50;
      const grad = g.createLinearGradient(0, H, 0, H - h);
      grad.addColorStop(0, `hsla(${hh},85%,62%,0.08)`);
      grad.addColorStop(1, `hsla(${hh},90%,70%,${0.35 + smooth[i] * 0.5})`);
      g.fillStyle = grad;
      const bx = i * bw + 1;
      g.beginPath();
      g.roundRect(bx, H - h, Math.max(1, bw - 2.5), h, [3, 3, 0, 0]);
      g.fill();
    }
    if (LOOK.wave) drawWave(hue);

  }

  // ---------- frame loop: visual events + LEDs ----------
  function handle(ev: VisEvent) {
    switch (ev.kind) {
      case 'step': {
        lastStep = ev.step;
        const s = ev.step % 16, bar = Math.floor(ev.step / 16);
        if (s % 4 === 0) pulse = s === 0 ? 1 : 0.55;
        live?.onVisualStep(ev.step);
        barEl.textContent = `BAR ${String(bar + 1).padStart(3, '0')}`;
        beats.forEach((b, i) => b.classList.toggle('on', i === Math.floor(s / 4)));
        if (roll) roll.setStep(engine!.running ? ev.step : -1);
        for (let d = 0; d < 2; d++) {
          const p = engine!.heard(d, ev.time + 0.001);
          editors[d].setActive(p && p.source === editors[d].text ? activeIds(p, bar, s) : []);
          grids[d].setStep(engine!.running ? ev.step : -1);
        }
        break;
      }
      case 'hit':
        levels.set(`${ev.deck}${ev.track}`, 1);
        grids[ev.deck].flash(ev.track);
        if (ev.deck === (dominant(0) ? 0 : 1)) { circuit.flash(ev.track); flashFns.forEach((fn) => fn(ev.track)); }
        break;
      case 'applied':
        updateStatus(ev.deck);
        decks[ev.deck].classList.remove('swap');
        void decks[ev.deck].offsetWidth;
        decks[ev.deck].classList.add('swap');
        break;
      case 'mix':
        xfUI = ev.xf;
        xfIn.value = String(Math.round(ev.xf * 1000));
        root.style.setProperty('--xf', String(ev.xf));
        tempoUI = Math.round(ev.tempo * 10) / 10;
        tempoIn.value = String(tempoUI);
        tempoOut.textContent = tempoUI.toFixed(1);
        mixMsg.textContent = ev.done ? $t`믹스 완료` : $t`자동 믹스 중 · ${Math.round((ev.xf) * 100)}% B`;
        if (ev.done) setTimeout(() => { if (mixMsg.textContent === $t`믹스 완료`) mixMsg.textContent = ''; }, 2500);
        break;
      case 'drop':
        if (ev.phase === 'cut') { dropBtn.className = 'drop cut'; dropBtn.querySelector('small')!.textContent = $t`…빌드업`; }
        else {
          dropBtn.className = 'drop slam';
          dropBtn.querySelector('small')!.textContent = $t`한 마디 저음 컷 → 쾅`;
          root.classList.remove('slam'); void root.offsetWidth; root.classList.add('slam');
          pulse = 1.6;
        }
        break;
    }
  }

  let lastFrame = 0;
  function frame(time: number) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (time - lastFrame) / 1000);
    lastFrame = time;
    if (engine && ctx) {
      const now = ctx.currentTime - ((ctx as AudioContext & { outputLatency?: number }).outputLatency || 0);
      const evs = engine.events;
      if (evs.length) {
        engine.events = evs.filter((ev) => ev.time > now);
        for (const ev of evs) if (ev.time <= now) handle(ev);
      }
      if (recBtn.classList.contains('on')) {
        recBtn.querySelector('.rl')!.textContent = clock(take?.seconds() ?? 0);
      }
    }
    const decay = Math.pow(0.0015, dt);
    for (const [k, el] of leds) {
      const v = (levels.get(k) ?? 0) * decay;
      levels.set(k, v);
      el.style.opacity = String(0.12 + v * 0.88);
    }
    draw();
    const heard = dominant(0) ? 0 : 1;
    if (heard !== followed) { followed = heard; followFam(); }
    const heardNow = (ctx?.currentTime ?? 0) - ((ctx as (AudioContext & { outputLatency?: number }) | null)?.outputLatency || 0);
    circuit.prog = engine?.running ? engine.heard(heard, heardNow) : editors[heard].last?.partial ?? null;
    circuit.accent = LOOK.accent[heard];
    if (engine?.running && ctx) circuit.pos = Math.max(0, engine.stepAt(heardNow));
    circuitView.draw(time);
    drawMeter();
  }
  requestAnimationFrame(frame);
  void lastStep;

  // ---------- initial content: shared link, then last autosave, then the first two presets ----------
  loadPreset(0, presetById('deep'));
  loadPreset(1, presetById('dawn'));
  setXf(0);
  setTempo(presetById('deep').tempo);
  roll.sync(true);
  texture.sync();
  void (async () => {
    const shared = await fromHash(location.hash);
    if (shared) {
      // opening a link must not throw away what this visitor was working on
      const auto = loadAuto(), mine = auto && withRealSong(auto);
      if (mine && (mine.a !== shared.a || mine.b !== shared.b)) shelve(mine, $t`링크를 열기 전 작업`, (x) => x.a === mine.a && x.b === mine.b);
      loadSet(shared, shared.from === 'intro' ? $t`소개 페이지에서 듣던 것을 이어서 열었어요.` : $t`공유 링크로 받은 세트를 열었어요.`);
      if (!coachSeen()) setTimeout(() => coach.start(!!engine?.running), 700);
      window.history.replaceState(null, '', location.pathname);
      return;
    }
    const auto = loadAuto();
    if (auto) { loadSet(auto, $t`지난번에 하던 작업을 불러왔어요.`); q('#sauto').textContent = $t`지난번 작업을 이어서 열었어요. 바꾸는 내용은 계속 자동 저장돼요.`; return; }
    restoring = false;
    if (!coachSeen()) setTimeout(() => coach.start(!!engine?.running), 700);
  })();
}
