import { parse, TRACKS, TRACK_KO, activeIds, type TrackName, type Program, type ParseResult } from './lang';
import { Engine, type VisEvent } from './engine';
import { PRESETS, type Preset } from './presets';
import { PianoRoll } from './roll';
import { TexturePanel } from './texture';
import { saveAuto, loadAuto, clearAuto, listSlots, putSlot, deleteSlot, toLink, fromHash, toFile, fromFile, download, type SetState } from './save';
import { startTour, TOUR } from './tour';
import { Midi } from './midi';
import { renderWav, usedTracks, midiFile } from './export';
import { saveSample, loadSamples, decode } from './samples';
import { Live } from './live';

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
      .map((e) => `<li><button type="button" data-line="${e.line}" data-col="${e.col}" data-len="${e.len}">${e.line + 1}번째 줄</button><span>${esc(e.msg)}</span></li>`)
      .join('') + (r.errors.length > 6 ? `<li class="more">… 오류 ${r.errors.length - 6}개 더</li>` : '');
    this.root.classList.toggle('has-err', r.errors.length > 0);
    this.syncScroll();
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
  const q = <T extends Element = HTMLElement>(s: string) => root.querySelector(s) as T;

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
  const hint = q('#hint');
  const filterOut = q('#fval');

  const keyLabel = isMac ? '⌘↵' : 'Ctrl+↵';
  for (const k of root.querySelectorAll('.kbd-apply')) k.textContent = keyLabel;

  // ---------- decks / editors ----------
  const decks = [...root.querySelectorAll<HTMLElement>('.deck')];
  const editors = decks.map((el, d) => new Editor(el, () => apply(d), () => { updateStatus(d); if (d === roll?.deck) roll.sync(); }));
  // eslint-disable-next-line prefer-const
  let roll: PianoRoll | null = null;
  // eslint-disable-next-line prefer-const
  let texture: TexturePanel | null = null;
  let restoring = true;
  let autoTimer = 0;
  function queueAutosave() {
    if (restoring) return;
    clearTimeout(autoTimer);
    autoTimer = window.setTimeout(() => saveAuto(currentSet()), 400);
  }
  function currentSet(): SetState { return { v: 1, a: editors[0].text, b: editors[1].text, tempo: tempoUI, xf: xfUI, scenes: live?.scenes }; }
  const selects = decks.map((el) => el.querySelector('select')!);
  const statusEls = decks.map((el) => el.querySelector<HTMLElement>('.dstatus')!);
  selects.forEach((sel, d) => {
    sel.innerHTML = '<option value="">프리셋 불러오기…</option>' + PRESETS.map((p) => `<option value="${p.id}">${esc(p.name)} · ${esc(p.en)}</option>`).join('');
    sel.addEventListener('change', () => {
      const p = PRESETS.find((x) => x.id === sel.value);
      if (p) loadPreset(d, p);
    });
  });
  decks.forEach((el, d) => el.querySelector('.apply')!.addEventListener('click', () => apply(d)));

  function dominant(d: number) {
    const x = engine ? engine.xf : xfUI;
    return d === 0 ? x <= 0.5 : x >= 0.5;
  }

  function apply(d: number): boolean {
    const r = editors[d].render();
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
    return true;
  }

  /** compile and switch right now (used when a recorded loop is written): no waiting for the bar line */
  function applyNow(d: number): Program | null {
    const r = editors[d].render();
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
    let cls = 'ok', msg = engine?.running ? '재생 중' : '준비됨';
    if (failedSrc[d] !== null && failedSrc[d] === text) { cls = 'err'; msg = `오류 ${errs}개 · 이전 패턴이 계속 재생됩니다`; }
    else if (engine?.decks[d].pending) { cls = 'wait'; msg = launchBars > 1 ? `다음 ${launchBars}마디 경계 첫 박에 적용…` : '다음 마디 첫 박에 적용…'; }
    else if (text !== appliedSrc[d]) { cls = errs ? 'err' : 'dirty'; msg = errs ? `오류 ${errs}개 · 고치고 ${keyLabel}` : `수정됨 · ${keyLabel} 로 적용`; }
    el.className = `dstatus ${cls}`;
    el.textContent = msg;
  }

  function loadPreset(d: number, p: Preset) {
    editors[d].text = p.code;
    deckPreset[d] = p.id;
    selects[d].value = p.id;
    apply(d);
  }

  // ---------- piano roll ----------
  roll = new PianoRoll(q('#roll'), {
    getText: (d) => editors[d].text,
    setText: (d, text) => {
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
      if (r.program && engine && !engine.decks[d].pending && musicOnly(text) === musicOnly(appliedSrc[d])) {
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
  const say = (t: string) => { smsg.textContent = t; };
  function loadSet(st: SetState, note: string) {
    restoring = true;
    editors[0].text = st.a; editors[1].text = st.b;
    deckPreset[0] = deckPreset[1] = null;
    selects.forEach((sel) => { sel.value = ''; });
    apply(0); apply(1);
    setXf(st.xf ?? 0);
    setTempo(st.tempo || 120);
    live?.setScenes(st.scenes);
    restoring = false;
    roll?.sync(true); texture?.sync();
    queueAutosave();
    say(note);
  }
  function renderSlots() {
    const all = listSlots();
    q('#slots').innerHTML = all.length
      ? all.map((st) => `<li><b title="${esc(st.name!)}">${esc(st.name!)}</b><small>${new Date(st.at!).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })}</small><button type="button" data-load="${esc(st.name!)}">불러오기</button><button type="button" data-del="${esc(st.name!)}" aria-label="${esc(st.name!)} 지우기">✕</button></li>`).join('')
      : '<li class="empty">이름 붙여 저장한 세트가 아직 없어요.</li>';
  }
  q('#ssave').addEventListener('click', () => {
    const inp = q<HTMLInputElement>('#sname');
    const name = inp.value.trim() || `세트 ${new Date().toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
    say(putSlot({ ...currentSet(), name, at: Date.now() }) ? `'${name}'(으)로 저장했어요.` : '브라우저 저장 공간이 꽉 차서 저장하지 못했어요.');
    inp.value = '';
    renderSlots();
  });
  q('#slots').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.load) { const st = listSlots().find((x) => x.name === b.dataset.load); if (st) loadSet(st, `'${st.name}'을(를) 불러왔어요.`); }
    if (b.dataset.del) { deleteSlot(b.dataset.del); renderSlots(); say(`'${b.dataset.del}'을(를) 지웠어요.`); }
  });
  q('#slink').addEventListener('click', async () => {
    const url = await toLink(currentSet());
    try { await navigator.clipboard.writeText(url); say(`공유 링크를 복사했어요 (${url.length.toLocaleString()}자). 받는 사람이 열면 지금 두 덱이 그대로 열려요.`); }
    catch { history.replaceState(null, '', url); say('클립보드에 복사하지 못해서 주소창에 링크를 넣어 두었어요. 주소창의 주소를 복사하세요.'); }
  });
  q('#sexport').addEventListener('click', () => {
    const d = new Date();
    download(`night-circuit-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.txt`, toFile(currentSet()));
    say('두 덱의 코드를 텍스트 파일로 내보냈어요. 메모장으로도 열어 볼 수 있어요.');
  });
  q<HTMLInputElement>('#simport').addEventListener('change', async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    const st = fromFile(await f.text());
    (e.target as HTMLInputElement).value = '';
    if (st) loadSet({ ...st, b: st.b || editors[1].text }, `'${f.name}' 파일을 불러왔어요.`); else say('이 파일에서 덱 코드를 찾지 못했어요.');
  });
  q('#sreset').addEventListener('click', () => {
    clearAuto();
    loadPreset(0, PRESETS[0]); loadPreset(1, PRESETS[1]);
    setXf(0); setTempo(PRESETS[0].tempo);
    roll?.sync(true); texture?.sync();
    say('자동 저장을 지우고 처음 상태로 돌렸어요. 이름 붙여 저장한 세트는 남아 있어요.');
  });
  renderSlots();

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
      midiDev.textContent = midi.access ? `입력: ${dv.inputs.join(', ') || '없음 (컨트롤러를 꽂으면 바로 잡혀요)'} · 출력: ${dv.outputs.join(', ') || '없음'} · 연결된 조작부 ${n}개` : `저장된 연결 ${n}개`;
    },
  });
  const reg = (id: string, label: string, kind: 'value' | 'button' | 'hold', el: HTMLElement, set: (v: number | boolean) => void) => midi.register({ id, label, kind, el, set });
  reg('xf', '크로스페이더', 'value', xfIn, (v) => setXf(v as number));
  reg('filter', '마스터 필터', 'value', q('#filter'), (v) => filterKnob.set((v as number) * 2 - 1, true));
  reg('tempo', '템포', 'value', tempoIn, (v) => setTempo(60 + (v as number) * 100));
  reg('play', '재생 / 정지', 'button', playBtn, () => playBtn.click());
  reg('drop', 'DROP', 'button', dropBtn, () => dropBtn.click());
  root.querySelectorAll<HTMLButtonElement>('[data-mix]').forEach((b) => reg(`mix${b.dataset.mix}`, b.textContent!.trim(), 'button', b, () => b.click()));
  reg('echo', 'ECHO', 'hold', q('#fx-echo'), (v) => { void ensureAudio().then(() => echoSet(v as boolean)); });
  reg('wash', 'WASH', 'hold', q('#fx-wash'), (v) => { void ensureAudio().then(() => washSet(v as boolean)); });
  for (let d = 0; d < 2; d++) {
    const D = 'AB'[d];
    ['저음', '중음', '고음'].forEach((ko, b) => {
      reg(`eq${d}${b}`, `덱 ${D} ${ko} EQ`, 'value', q(`#eq-${d}-${b}`), (v) => eqKnobs[d][b].set((v as number) * 2 - 1, true));
      reg(`kill${d}${b}`, `덱 ${D} ${ko} 킬`, 'button', q(`#kill-${d}-${b}`), () => setKill(d, b, !mixer2.kill[d][b]));
    });
    reg(`fader${d}`, `덱 ${D} 채널 볼륨`, 'value', q(`#fader-${d}`), (v) => setFaderUI(d, v as number));
    reg(`cue${d}`, `덱 ${D} CUE`, 'button', q(`#cue-${d}`), () => setCue(d, !mixer2.cue[d]));
  }
  const learnBtn = q<HTMLButtonElement>('#midi-learn');
  q('#midi-connect').addEventListener('click', async () => {
    if (await midi.connect()) {
      learnBtn.disabled = false;
      q<HTMLInputElement>('#midi-clock').disabled = false;
      midi.onChangeNow();
      midiMsg.textContent = Object.keys(midi.bindings).length ? 'MIDI 연결됨. 저장된 연결이 바로 동작해요. 새로 연결하려면 "학습 시작"을 누르세요.' : 'MIDI 연결됨. "학습 시작"을 누르고 화면의 조작부를 누른 뒤 컨트롤러를 움직이면 연결돼요.';
    }
  });
  learnBtn.addEventListener('click', () => {
    const on = !midi.learning;
    midi.setLearning(on);
    learnBtn.textContent = on ? '학습 끝' : '학습 시작';
    learnBtn.classList.toggle('on', on);
  });
  q('#midi-forget').addEventListener('click', () => { midi.forget(); midiMsg.textContent = '저장된 MIDI 연결을 모두 지웠어요.'; });
  q<HTMLInputElement>('#midi-clock').addEventListener('change', (e) => { midi.clockOut = (e.target as HTMLInputElement).checked; if (!midi.clockOut) midi.clockStop(); });
  midi.onChangeNow();

  // ---------- samples ----------
  const smpMsg = q('#smp-msg');
  async function setSample(i: number, name: string, data: ArrayBuffer, store: boolean) {
    try {
      const buf = await decode(data);
      mixer2.samples[i] = buf;
      if (engine) engine.samples[i] = buf;
      q(`#smp-name-${i}`).textContent = `${name} · ${buf.duration.toFixed(2)}초`;
      if (store) await saveSample(i, { name, data });
      return true;
    } catch {
      smpMsg.textContent = `'${name}' 은(는) 이 브라우저가 읽을 수 있는 소리 파일이 아니에요 (wav, mp3, ogg, m4a 등).`;
      return false;
    }
  }
  for (let i = 0; i < 2; i++) {
    q<HTMLInputElement>(`#smp-file-${i}`).addEventListener('change', async (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      (e.target as HTMLInputElement).value = '';
      if (f && (await setSample(i, f.name, await f.arrayBuffer(), true))) smpMsg.textContent = `s${i + 1}에 '${f.name}'을(를) 넣었어요. 코드에 s${i + 1}: x . . . 처럼 쓰면 울려요.`;
    });
    q(`#smp-play-${i}`).addEventListener('click', async () => {
      const e = await ensureAudio();
      if (!mixer2.samples[i]) { smpMsg.textContent = `s${i + 1}이 비어 있어요. 먼저 파일을 고르세요.`; return; }
      const s = e.ctx.createBufferSource(); s.buffer = mixer2.samples[i]; s.connect(e.ctx.destination); s.start();
    });
    q(`#smp-del-${i}`).addEventListener('click', async () => {
      mixer2.samples[i] = null; if (engine) engine.samples[i] = null;
      q(`#smp-name-${i}`).textContent = '비어 있음';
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
    if (files.length) smpMsg.textContent = `${files.length}개 파일을 넣었어요.`;
  });
  void loadSamples().then(async (list) => { for (const [i, st] of list.entries()) if (st) await setSample(i, st.name, st.data, false); });

  // ---------- export ----------
  const exMsg = q('#ex-msg');
  const exBars = () => Number(q<HTMLSelectElement>('#ex-bars').value);
  const stamp = () => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
  const currentPrograms = () => [0, 1].map((d) => editors[d].render().program ?? applied[d] ?? null);
  const offlineSetup = (e: Engine) => { applyMixer(e); e.setSplitCue(false); e.setFilter(filterV); };
  const saveBlob = (name: string, blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  q('#ex-wav').addEventListener('click', async () => {
    exMsg.textContent = 'WAV를 계산하는 중…';
    const blob = await renderWav({ programs: currentPrograms(), tempo: tempoUI, xf: xfUI, bars: exBars(), setup: offlineSetup });
    saveBlob(`night-circuit-${stamp()}.wav`, blob);
    exMsg.textContent = `WAV (${(blob.size / 1048576).toFixed(1)}MB, ${exBars()}마디)를 내보냈어요.`;
  });
  q('#ex-stems').addEventListener('click', async () => {
    const progs = currentPrograms();
    const list = usedTracks(progs);
    for (const [k, tr] of list.entries()) {
      exMsg.textContent = `트랙별 WAV 계산 중… ${k + 1} / ${list.length} (${TRACK_KO[tr]})`;
      const blob = await renderWav({ programs: progs, tempo: tempoUI, xf: xfUI, bars: exBars(), solo: tr, setup: offlineSetup });
      saveBlob(`night-circuit-${stamp()}-${String(k + 1).padStart(2, '0')}-${tr}.wav`, blob);
    }
    exMsg.textContent = `트랙 ${list.length}개를 각각 WAV로 내보냈어요. 브라우저가 "여러 파일 다운로드"를 물으면 허용해 주세요. 모든 파일은 같은 길이라 작곡 프로그램에 0초 위치로 나란히 놓으면 맞아요.`;
  });
  for (let d = 0; d < 2; d++) {
    q(`#ex-mid-${d}`).addEventListener('click', () => {
      const p = currentPrograms()[d];
      if (!p) { exMsg.textContent = `덱 ${'AB'[d]} 코드에 오류가 있어서 MIDI 파일을 만들 수 없어요.`; return; }
      const bytes = midiFile(p, exBars(), p.tempo ?? tempoUI);
      saveBlob(`night-circuit-${stamp()}-deck${'AB'[d]}.mid`, new Blob([bytes], { type: 'audio/midi' }));
      exMsg.textContent = `덱 ${'AB'[d]}의 음표를 MIDI 파일로 내보냈어요. 악기마다 트랙이 나뉘어 있고, 드럼은 10번 채널이에요. air는 매번 무작위라 빠졌어요.`;
    });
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
  live.onScenes = queueAutosave;
  midi.onNote = (n, v, on) => live!.midiNote(n, v, on);
  const launchSel = q<HTMLSelectElement>('#launch');
  launchSel.addEventListener('change', () => {
    launchBars = Number(launchSel.value);
    if (engine) engine.launchBars = launchBars;
    updateStatus(0); updateStatus(1);
  });
  q<HTMLInputElement>('#metro').addEventListener('change', (e) => { if (engine) engine.metronome = (e.target as HTMLInputElement).checked; });
  for (let i = 0; i < 8; i++) reg(`scene${i}`, `장면 ${i + 1}`, 'button', q(`#scene-${i}`), () => live!.launchScene(i));
  for (let i = 0; i < 4; i++) {
    reg(`loopRec${i}`, `루프 ${i + 1} 녹음`, 'button', q(`#al-rec-${i}`), () => live!.slotRecord(i));
    reg(`loopPlay${i}`, `루프 ${i + 1} 재생 / 멈춤`, 'button', q(`#al-play-${i}`), () => live!.slotPlay(i));
    reg(`loopVol${i}`, `루프 ${i + 1} 음량`, 'value', q(`#al-vol-${i}`), (v) => live!.slotVolume(i, v as number));
  }
  reg('padRec', '패드 녹음', 'button', q('#lr-rec'), () => live!.padRecord());

  // ---------- tour ----------
  q('#tour-btn').addEventListener('click', () => startTour(root, TOUR));

  // ---------- presets grid ----------
  const pgrid = q('#pgrid');
  pgrid.innerHTML = PRESETS.map(
    (p, i) => `<button type="button" class="pcard" data-id="${p.id}" style="--i:${i}">
      <span class="pdeck" aria-hidden="true"></span>
      <b>${esc(p.name)}</b><small>${esc(p.en)} · ${p.tempo} BPM</small><span class="pdesc">${esc(p.desc)}</span></button>`,
  ).join('');
  pgrid.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('.pcard') as HTMLElement | null;
    if (!b) return;
    const p = PRESETS.find((x) => x.id === b.dataset.id)!;
    void mixIn(p);
  });
  function markPresets() {
    for (const b of pgrid.querySelectorAll<HTMLElement>('.pcard')) {
      const id = b.dataset.id;
      const onA = deckPreset[0] === id && appliedSrc[0] === PRESETS.find((p) => p.id === id)!.code;
      const onB = deckPreset[1] === id && appliedSrc[1] === PRESETS.find((p) => p.id === id)!.code;
      b.dataset.deck = onA && onB ? 'AB' : onA ? 'A' : onB ? 'B' : '';
      b.querySelector('.pdeck')!.textContent = b.dataset.deck ?? '';
    }
  }
  async function mixIn(p: Preset) {
    const e = await ensureAudio();
    if (!e.running) {
      loadPreset(0, p);
      setXf(0);
      setTempo(p.tempo);
      startPlay();
      return;
    }
    const target = e.xf < 0.5 ? 1 : 0;
    loadPreset(target, p);
    mixTo(target);
  }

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
    engine.onStep = (st, t, sd) => { midi.clockStep(st, t, sd, ctx!); live?.onStep(st, t); };
    engine.launchBars = launchBars;
    engine.metronome = q<HTMLInputElement>('#metro').checked;
    for (const t of mutes) engine.setMute(t, true);
    for (const t of solos) engine.setSolo(t, true);
    engine.lookahead = document.hidden ? 1.5 : 0.12;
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
  document.addEventListener('visibilitychange', () => {
    if (engine) engine.lookahead = document.hidden ? 1.5 : 0.12;
  });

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
    playBtn.setAttribute('aria-label', '정지');
    playBtn.querySelector('.pl')!.textContent = '정지';
    hint.classList.add('gone');
    root.classList.add('playing');
    updateStatus(0); updateStatus(1);
  }
  function stopPlay() {
    roll?.setStep(-1);
    midi.clockStop();
    engine?.stop();
    live?.onTransportStop();
    playBtn.classList.remove('on');
    playBtn.setAttribute('aria-label', '재생');
    playBtn.querySelector('.pl')!.textContent = '재생';
    root.classList.remove('playing');
    editors.forEach((e) => e.setActive([]));
    beats.forEach((b) => b.classList.remove('on'));
    dropBtn.className = 'drop';
    mixMsg.textContent = '';
    if (rec) stopRec();
    updateStatus(0); updateStatus(1);
  }
  playBtn.addEventListener('click', async () => {
    const e = await ensureAudio();
    if (e.running) stopPlay(); else startPlay();
  });
  document.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if (e.key !== ' ' || t.closest('textarea, input, select, button, a, [role="slider"]')) return;
    e.preventDefault();
    playBtn.click();
  });

  // ---------- tempo ----------
  function setTempo(bpm: number) {
    tempoUI = Math.round(Math.max(60, Math.min(160, bpm)) * 10) / 10;
    engine?.setTempo(tempoUI);
    tempoIn.value = String(tempoUI);
    tempoOut.textContent = tempoUI.toFixed(1);
    live?.onTempo();
    queueAutosave();
  }
  tempoIn.addEventListener('input', () => setTempo(Number(tempoIn.value)));
  root.querySelectorAll<HTMLButtonElement>('[data-nudge]').forEach((b) =>
    b.addEventListener('click', (e) => setTempo(tempoUI + Number(b.dataset.nudge) * (e.shiftKey ? 0.1 : 1))),
  );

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
    mixMsg.textContent = `다음 마디부터 8마디 동안 덱 ${d ? 'B' : 'A'}(으)로 넘어갑니다`;
  }
  root.querySelectorAll<HTMLButtonElement>('[data-mix]').forEach((b) => b.addEventListener('click', () => mixTo(Number(b.dataset.mix))));

  // ---------- filter / drop ----------
  const fmtF = (v: number) => {
    if (v === 0) return '열림 · OPEN';
    if (v < 0) { const f = 20000 * Math.pow(160 / 20000, -v); return `LP ${f >= 1000 ? (f / 1000).toFixed(1) + 'k' : Math.round(f)}Hz`; }
    const f = 20 * Math.pow(5000 / 20, v);
    return `HP ${f >= 1000 ? (f / 1000).toFixed(1) + 'k' : Math.round(f)}Hz`;
  };
  const filterKnob = new Knob(q('#filter'), (v) => { filterV = v; engine?.setFilter(v); filterOut.textContent = fmtF(v); }, fmtF);
  filterOut.textContent = fmtF(0);
  dropBtn.addEventListener('click', async () => {
    const e = await ensureAudio();
    if (!e.running) startPlay();
    if (e.drop()) { dropBtn.className = 'drop armed'; dropBtn.querySelector('small')!.textContent = '다음 마디에 저음 컷'; }
  });

  // ---------- mixer ----------
  const mixer = q('#strips');
  const msq = q<HTMLInputElement>('#msq');
  mixer.innerHTML = TRACKS.map(
    (t) => `<div class="strip" data-t="${t}">
      <div class="leds" aria-hidden="true"><i class="la"></i><i class="lb"></i></div>
      <b>${t.toUpperCase()}</b><small>${TRACK_KO[t]}</small>
      <div class="ms"><button type="button" class="m" aria-pressed="false" aria-label="${TRACK_KO[t]} 음소거">M</button><button type="button" class="s" aria-pressed="false" aria-label="${TRACK_KO[t]} 솔로">S</button></div>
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
  let rec: MediaRecorder | null = null;
  let recChunks: Blob[] = [];
  let recT0 = 0;
  let recUrl = '';
  const pickMime = () => {
    for (const m of ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/webm', 'audio/mp4']) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(m)) return m;
    }
    return '';
  };
  if (typeof MediaRecorder === 'undefined') { recBtn.disabled = true; recBtn.title = '이 브라우저는 녹음(MediaRecorder)을 지원하지 않습니다'; }
  function stopRec() {
    if (rec && rec.state !== 'inactive') rec.stop();
  }
  recBtn.addEventListener('click', async () => {
    if (rec) { stopRec(); return; }
    const e = await ensureAudio();
    if (!e.recDest) return;
    if (!e.running) startPlay();
    const mime = pickMime();
    rec = new MediaRecorder(e.recDest.stream, mime ? { mimeType: mime } : undefined);
    recChunks = [];
    rec.ondataavailable = (ev) => { if (ev.data.size) recChunks.push(ev.data); };
    rec.onstop = () => {
      const type = rec?.mimeType || mime || 'audio/webm';
      const blob = new Blob(recChunks, { type });
      const ext = type.includes('ogg') ? 'ogg' : type.includes('mp4') ? 'm4a' : 'webm';
      const secs = Math.round((performance.now() - recT0) / 1000);
      if (recUrl) URL.revokeObjectURL(recUrl);
      recUrl = URL.createObjectURL(blob);
      const d = new Date();
      const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
      dl.href = recUrl;
      dl.download = `night-circuit-${stamp}.${ext}`;
      dl.textContent = `⬇ 녹음 받기 · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} · ${ext}`;
      dl.hidden = false;
      rec = null;
      recBtn.classList.remove('on');
      recBtn.querySelector('.rl')!.textContent = 'REC';
    };
    rec.start(1000);
    recT0 = performance.now();
    recBtn.classList.add('on');
  });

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
  let wave = new Float32Array(0);
  let smooth = new Float32Array(0);
  let pulse = 0;

  function draw(time: number) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const playing = !!engine?.running;
    const x = engine ? engine.xf : xfUI;
    const hueA = 166, hueB = 268;
    const hue = hueA + (hueB - hueA) * x;

    // horizon line + grid
    g.strokeStyle = 'rgba(255,255,255,0.05)';
    g.lineWidth = 1;
    for (let i = 1; i < 4; i++) { const y = Math.round((H * i) / 4) + 0.5; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }

    if (pulse > 0.01 && !reduceMotion) {
      const rg = g.createRadialGradient(W / 2, H * 0.55, 0, W / 2, H * 0.55, W * 0.5);
      rg.addColorStop(0, `hsla(${hue},90%,65%,${0.1 * pulse})`);
      rg.addColorStop(1, 'hsla(0,0%,0%,0)');
      g.fillStyle = rg; g.fillRect(0, 0, W, H);
    }
    pulse *= 0.9;

    const N = Math.max(40, Math.min(140, Math.floor(W / 8)));
    if (smooth.length !== N) smooth = new Float32Array(N);
    if (engine) {
      const an = engine.analyser;
      if (freq.length !== an.frequencyBinCount) freq = new Uint8Array(an.frequencyBinCount);
      if (wave.length !== an.fftSize) wave = new Float32Array(an.fftSize);
      an.getByteFrequencyData(freq);
      an.getFloatTimeDomainData(wave);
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

    // waveform
    g.lineWidth = 1.6;
    g.strokeStyle = 'rgba(240,244,255,0.85)';
    g.shadowColor = `hsla(${hue},90%,70%,0.8)`;
    g.shadowBlur = 10;
    g.beginPath();
    const mid = H * 0.46, amp = H * 0.34;
    if (wave.length && playing) {
      // start on a rising zero crossing for a steady trace
      let s0 = 0;
      for (let i = 1; i < wave.length / 2; i++) if (wave[i - 1] < 0 && wave[i] >= 0) { s0 = i; break; }
      const span = Math.min(wave.length - s0, 1400);
      for (let i = 0; i < span; i++) {
        const px = (i / (span - 1)) * W, py = mid - wave[s0 + i] * amp;
        if (i) g.lineTo(px, py); else g.moveTo(px, py);
      }
    } else {
      const tt = reduceMotion ? 0 : time / 1000;
      for (let i = 0; i <= 120; i++) {
        const px = (i / 120) * W;
        const py = mid + Math.sin(i / 9 + tt * 1.3) * 6 * Math.sin(i / 120 * Math.PI) + Math.sin(i / 3.3 - tt * 2) * 1.5;
        if (i) g.lineTo(px, py); else g.moveTo(px, py);
      }
    }
    g.stroke();
    g.shadowBlur = 0;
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
          const p = engine!.decks[d].prog;
          editors[d].setActive(p && p.source === editors[d].text ? activeIds(p, bar, s) : []);
        }
        break;
      }
      case 'hit':
        levels.set(`${ev.deck}${ev.track}`, 1);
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
        mixMsg.textContent = ev.done ? '믹스 완료' : `자동 믹스 중 · ${Math.round((ev.xf) * 100)}% B`;
        if (ev.done) setTimeout(() => { if (mixMsg.textContent === '믹스 완료') mixMsg.textContent = ''; }, 2500);
        break;
      case 'drop':
        if (ev.phase === 'cut') { dropBtn.className = 'drop cut'; dropBtn.querySelector('small')!.textContent = '…빌드업'; }
        else {
          dropBtn.className = 'drop slam';
          dropBtn.querySelector('small')!.textContent = '한 마디 저음 컷 → 쾅';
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
        const keep: VisEvent[] = [];
        for (const ev of evs) { if (ev.time <= now) handle(ev); else keep.push(ev); }
        engine.events = keep;
      }
      if (recBtn.classList.contains('on')) {
        const s = Math.floor((performance.now() - recT0) / 1000);
        recBtn.querySelector('.rl')!.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      }
    }
    const decay = Math.pow(0.0015, dt);
    for (const [k, el] of leds) {
      const v = (levels.get(k) ?? 0) * decay;
      levels.set(k, v);
      el.style.opacity = String(0.12 + v * 0.88);
    }
    draw(time);
    drawMeter();
  }
  requestAnimationFrame(frame);
  void lastStep;

  // ---------- initial content: shared link, then last autosave, then the first two presets ----------
  loadPreset(0, PRESETS[0]);
  loadPreset(1, PRESETS[1]);
  setXf(0);
  setTempo(PRESETS[0].tempo);
  roll.sync(true);
  texture.sync();
  void (async () => {
    const shared = await fromHash(location.hash);
    if (shared) {
      loadSet(shared, '공유 링크로 받은 세트를 열었어요.');
      history.replaceState(null, '', location.pathname);
      return;
    }
    const auto = loadAuto();
    if (auto) { loadSet(auto, '지난번에 하던 작업을 불러왔어요.'); q('#sauto').textContent = '지난번 작업을 이어서 열었어요. 바꾸는 내용은 계속 자동 저장돼요.'; return; }
    restoring = false;
  })();
}
