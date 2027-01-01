// The intro page is a small instrument: the same engine, parser and ring as the studio.
import { Engine } from './engine';
import { parse, type Program, type TrackName } from './lang';
import { Ring, mountRing } from './ring';
import { PRESETS } from './presets';
import { rollSong, MOODS } from './dice';
import { toLink } from './save';
import { LAMP, readLine, writeLine, toBars, fromBars, fixTies, putNote, readPad, writePad, chordChoices, chordInfo, parseChord, noteChoices, isDrum } from './model';

const root = document.getElementById('nl')!;
const ko = root.dataset.lang === 'ko';
const q = <E extends HTMLElement>(s: string) => root.querySelector<E>(s)!;
const all = <E extends HTMLElement>(s: string) => [...root.querySelectorAll<E>(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const DEMO = `tempo 116
scale a minor
swing 0.1

kick:  x . . . x . . . x . . . x . . .
clap:  . . . . x . . . . . . . x . . .
hat:   . . x . . . x . . . x . . . x .
bass:  1 . . 1 . . 1 . . . 5 . . 1 . . | 6- . . 6- . . 6- . . . 3 . . 6- . . | 4 . . 4 . . 4 . . . 8 . . 4 . . | 7- . . 7- . . 7- . . . 4 . . 7- . .
pad:   chords i7 VI7 iv7 VII hits . . . x . . x . . . . x . . . .
air:   0.15

pad.cutoff 0.5
pad.decay 0.4
pad.delay 0.3
bass.cutoff 0.32
hat.gain 0.24
`;

let src = DEMO, prog: Program = parse(DEMO).program!;
let songB = PRESETS.find((p) => p.id === 'techno')!, srcB = songB.code, nameB = ko ? songB.name : songB.en, progB: Program = parse(srcB).program!;
let edited = false, touched = false;
const off = new Set<TrackName>();
/** lines that have lit up so far in the silent opening */
const shown = new Set<TrackName>();

// ------------------------------------------------------------------ sound
let ctx: AudioContext | null = null, engine: Engine | null = null, xf = 0;
async function audio(): Promise<Engine> {
  if (!engine || !ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive' });
    engine = new Engine(ctx);
    engine.setProgram(0, prog); engine.setProgram(1, progB);
    engine.setTempo(prog.tempo ?? 116); engine.setXf(xf);
    for (const k of off) engine.setMute(k, true);
    setInterval(() => { if (engine!.running) engine!.schedule(ctx!.currentTime + (document.hidden ? 1.5 : 0.12)); }, 25);
  }
  if (ctx.state !== 'running') await ctx.resume();
  return engine;
}
async function play() {
  const e = await audio();
  revealAll(); touched = true;
  if (e.running) return e;
  e.start(); e.schedule(ctx!.currentTime + 0.12);
  paintPlay();
  return e;
}
function paintPlay() {
  const on = !!engine?.running;
  root.classList.toggle('playing', on);
  for (const b of all('[data-play]')) { b.classList.toggle('on', on); const s = b.querySelector<HTMLElement>('[data-on]'); if (s) s.textContent = on ? s.dataset.on! : s.dataset.off!; else b.setAttribute('aria-label', on ? (ko ? '멈추기' : 'Stop') : ko ? '재생' : 'Play'); }
  q('#nudge').classList.toggle('gone', edited);
  paintNow();
}
for (const b of all('[data-play]')) b.addEventListener('click', async () => { if (engine?.running) { engine.stop(); for (const r of rings) r.ring.pos = -1; silent0 = performance.now(); paintPlay(); } else await play(); });

// ------------------------------------------------------------------ the visitor's beat
function setSrc(next: string, from: 'light' | 'code' = 'light') {
  const r = parse(next);
  if (!r.program) return r.errors[0]?.line ?? 0;
  src = next; prog = r.program; edited = true;
  if (engine) { if (engine.running) engine.replaceNow(0, prog); else engine.setProgram(0, prog); }
  if (from === 'light') paintCode();
  paintSteps(); paintChords(); q('#nudge').classList.add('gone');
  for (const a of all<HTMLAnchorElement>('[data-carry]')) a.textContent = a.dataset.carry!;
  return -1;
}
/** hear your own beat while changing it, even if another song was playing */
function toMine() { if (xf > 0.5) setXf(0); else if (engine) setXf(xf); if (engine) engine.setTempo(prog.tempo ?? 116); }
async function press(k: TrackName, i: number, bar: number) {
  const l = readLine(src, k);
  if (!l) return;
  if (k === 'pad') {
    const pad = readPad(l.body);
    if (!pad.hits) return;
    const h = pad.hits[bar % pad.hits.length]; h[i] = h[i] === '.' ? 'x' : '.';
    setSrc(writeLine(src, k, writePad(pad)));
  } else {
    const bars = toBars(l.body), b = bar % bars.length, on = bars[b][i] !== '.';
    const tok = on ? '.' : isDrum(k) ? 'x' : noteChoices(prog, k, bar)[1].find((c) => c.inChord)!.token;
    bars[b] = putNote(bars[b], i, tok);
    setSrc(writeLine(src, k, fromBars(fixTies(bars))));
  }
  if (off.has(k)) toggleInst(k);
  toMine();
  await play();
}

// ------------------------------------------------------------------ rings
const rings: { ring: Ring; view: ReturnType<typeof mountRing>; cv: HTMLCanvasElement; seen: boolean; live: () => boolean }[] = [];
const io = new IntersectionObserver((es) => { for (const e of es) { const r = rings.find((x) => x.cv === e.target); if (r) r.seen = e.isIntersecting; } }, { rootMargin: '80px' });
function addRing(cv: HTMLCanvasElement, accent: string, live: () => boolean, onPress?: (t: TrackName, i: number) => void) {
  const ring = new Ring(); ring.accent = accent;
  const view = mountRing(cv, ring, onPress);
  const r = { ring, view, cv, seen: true, live };
  rings.push(r); io.observe(cv);
  return r;
}
const main = addRing(q<HTMLCanvasElement>('#ring'), '#ffb347', () => true, (k, i) => void press(k, i, Math.max(0, Math.floor(main.ring.pos / 16))));
const rA = addRing(q<HTMLCanvasElement>('#ringA'), '#ffb347', () => true);
const rB = addRing(q<HTMLCanvasElement>('#ringB'), '#62b6ff', () => true);
main.ring.muted = rA.ring.muted = (k) => off.has(k);

/** only the lines that have lit up so far */
const visible = (): Program => shown.size >= 5 ? prog : { ...prog, tracks: Object.fromEntries(Object.entries(prog.tracks).filter(([k]) => k === 'air' || shown.has(k as TrackName))) as Program['tracks'] };
function revealAll() { for (const k of ['kick', 'clap', 'hat', 'bass', 'pad'] as TrackName[]) shown.add(k); paintInst(); paintSteps(); }

let silent0 = performance.now(), lastStep = -1;
const order: TrackName[] = ['kick', 'clap', 'hat', 'bass', 'pad'];
if (calm) revealAll();
function frame(time: number) {
  requestAnimationFrame(frame);
  let pos: number, mine = true;
  if (engine?.running && ctx) {
    const now = ctx.currentTime - (ctx.outputLatency || 0);
    pos = Math.max(0, engine.stepAt(now));
    const keep: typeof engine.events = [];
    for (const ev of engine.events) { if (ev.time > now) { keep.push(ev); continue; } const e = ev as { kind: string; deck?: number; track?: TrackName }; if (e.kind === 'hit' && e.track) { const d = e.deck ?? 0; for (const r of rings) if (r !== main || d === 0) if ((r === rB) === (d === 1) || d === 1 && r.cv.closest('[data-song].on')) r.ring.flash(e.track); } }
    engine.events = keep;
    if (Math.abs(engine.xf - xf) > 0.001) { xf = engine.xf; q<HTMLInputElement>('#xf').value = String(xf * 1000); paintXf(); }
  } else {
    // the silent opening: drive round and light one instrument per half lap
    const t = (time - silent0) / 1000;
    pos = calm ? -1 : (t * 116 / 60) * 4;
    mine = false;
    if (!calm && !touched) { const n = Math.min(5, 1 + Math.floor(t / 1.3)); if (shown.size < n) { shown.add(order[shown.size]); paintInst(); paintSteps(); } if (!hinted && t > 7) { hinted = true; const n = q('#nudge'), at = main.view.spot('kick', 2); main.ring.hint = { tr: 'kick', i: 2 }; if (at) { const w = q('.stage').clientWidth, x = main.cv.offsetLeft + at.x; n.style.left = `${Math.min(x - 30, w - n.offsetWidth)}px`; n.style.top = `${main.cv.offsetTop + at.y - n.offsetHeight - 24}px`; } n.classList.add('show'); } }
    const s = Math.floor(pos);
    if (s !== lastStep && s >= 0) for (const k of shown) { const tp = prog.tracks[k]; const b = tp?.type === 'steps' ? tp.bars[Math.floor(s / 16) % tp.bars.length] : tp?.type === 'chords' && tp.hits ? tp.hits[0] : null; if (b?.events.some((e) => e.i === s % 16)) { main.ring.pos = pos; main.ring.flash(k); } }
  }
  if (Math.floor(pos) !== lastStep) { lastStep = Math.floor(pos); nowCells(lastStep); }
  main.ring.prog = visible(); main.ring.pos = pos;
  if (edited) main.ring.hint = null;
  rA.ring.prog = prog; rB.ring.prog = progB; rA.ring.pos = rB.ring.pos = mine ? pos : -1;
  for (const r of rings) if (r.seen && r.live()) r.view.draw(time);
}
let hinted = false;

// ------------------------------------------------------------------ instruments under the ring
function toggleInst(k: TrackName) { if (off.has(k)) off.delete(k); else off.add(k); engine?.setMute(k, off.has(k)); paintInst(); }
function paintInst() { for (const b of all('[data-inst]')) { const k = b.dataset.inst as TrackName; b.style.setProperty('--c', LAMP[k]); b.setAttribute('aria-pressed', String(shown.has(k) && !off.has(k))); } }
for (const b of all('[data-inst]')) b.addEventListener('click', () => { revealAll(); toggleInst(b.dataset.inst as TrackName); toMine(); void play(); });

// ------------------------------------------------------------------ lights ↔ letters
const ROWS: TrackName[] = ['kick', 'clap', 'hat'];
const NAME: Record<string, string> = ko ? { kick: '킥', clap: '클랩', hat: '하이햇' } : { kick: 'Kick', clap: 'Clap', hat: 'Hi-hat' };
const stepsEl = q('#steps'), codeEl = q<HTMLTextAreaElement>('#code');
stepsEl.innerHTML = ROWS.map((k) => `<div class="row" style="--c:${LAMP[k]}"><b>${NAME[k]}</b><div>${Array.from({ length: 16 }, (_, i) => `<button type="button" data-k="${k}" data-i="${i}"><i></i></button>`).join('')}</div></div>`).join('');
const cellEls = all<HTMLButtonElement>('#steps button');
stepsEl.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (b) void press(b.dataset.k as TrackName, Number(b.dataset.i), 0); });
function paintSteps() {
  for (const k of ROWS) {
    const bar = toBars(readLine(src, k)?.body ?? '')[0] ?? [];
    for (const c of cellEls) if (c.dataset.k === k) { const i = Number(c.dataset.i), on = bar.length === 16 && bar[i] !== '.'; c.classList.toggle('on', on && shown.has(k)); c.setAttribute('aria-pressed', String(on)); c.setAttribute('aria-label', `${NAME[k]} ${i + 1}`); }
  }
}
function nowCells(step: number) { for (const c of cellEls) c.classList.toggle('now', step >= 0 && Number(c.dataset.i) === step % 16); }
function paintCode() { codeEl.value = ROWS.map((k) => `${(k + ':').padEnd(6)}${readLine(src, k)?.body ?? ''}`).join('\n'); q('#codemsg').textContent = ''; codeEl.classList.remove('bad'); }
codeEl.addEventListener('input', () => {
  let next = src;
  for (const k of ROWS) { const m = new RegExp(`^\\s*${k}\\s*:?\\s*(.*)$`, 'im').exec(codeEl.value); next = writeLine(next, k, m && m[1].trim() ? m[1].trim() : '. . . . . . . . . . . . . . . .'); }
  const bad = setSrc(next, 'code') >= 0;
  codeEl.classList.toggle('bad', bad);
  q('#codemsg').textContent = bad ? (ko ? '아직 읽을 수 없는 글자가 있어요. x 와 . 만 써 보세요.' : 'There is a letter I can\'t read yet. Use only x and .') : '';
  if (!bad && !engine?.running) void play();
});

// ------------------------------------------------------------------ chords
let slot = 0;
function paintChords() {
  const pad = readPad(readLine(src, 'pad')!.body);
  q('#slots4').innerHTML = pad.chords.slice(0, 4).map((c, i) => { const p = parseChord(c), inf = p ? chordInfo(prog, p.deg, p.seventh) : null; return `<button type="button" data-slot="${i}" class="${inf?.role ?? 'rest'}" aria-pressed="${i === slot}"><b>${inf?.name ?? (ko ? '쉼' : 'Rest')}</b></button>`; }).join('');
  const cur = parseChord(pad.chords[slot] ?? '');
  q('#all15').innerHTML = chordChoices(prog).map((c) => `<button type="button" data-tok="${c.token}" class="${c.role}" aria-pressed="${!!cur && cur.deg === c.deg && cur.seventh === c.seventh}"><b>${c.name}</b></button>`).join('') + `<button type="button" data-tok="." class="rest" aria-pressed="${pad.chords[slot] === '.'}"><b>${ko ? '쉼' : 'Rest'}</b></button>`;
}
q('#slots4').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-slot]');
  if (!b) return;
  slot = Number(b.dataset.slot); paintChords();
  q<HTMLElement>(`[data-slot="${slot}"]`).focus({ preventScroll: true });
  void hear(readPad(readLine(src, 'pad')!.body).chords[slot]);
});
q('#all15').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-tok]');
  if (!b) return;
  const tok = b.dataset.tok!, pad = readPad(readLine(src, 'pad')!.body);
  pad.chords[slot] = tok; setSrc(writeLine(src, 'pad', writePad(pad)));
  void hear(tok);
  const was = slot; slot = (slot + 1) % 4; paintChords();
  q(`[data-slot="${was}"]`).animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 350, easing: 'cubic-bezier(.16,1,.3,1)' });
  q<HTMLElement>(`[data-tok="${CSS.escape(tok)}"]`)?.focus({ preventScroll: true });
});
async function hear(tok: string) { const e = await audio(), c = parseChord(tok); toMine(); if (c) { if (!e.decks[0].prog) e.replaceNow(0, prog); e.previewChord(0, c.deg, c.seventh); } }

// ------------------------------------------------------------------ two songs
function paintXf() { root.style.setProperty('--xf', xf.toFixed(3)); q('#nameB').textContent = nameB; paintNow(); }
function setXf(v: number) { xf = v; engine?.setXf(v); q<HTMLInputElement>('#xf').value = String(v * 1000); paintXf(); }
q('#xf').addEventListener('input', () => { setXf(Number(q<HTMLInputElement>('#xf').value) / 1000); if (!engine?.running) void play(); });
q('#drop').addEventListener('click', async () => { const e = await play(); if (e.drop()) { const b = q('#drop'); b.classList.add('armed'); setTimeout(() => b.classList.remove('armed'), (60 / e.tempo) * 8000); } });
function paintNow() {
  const other = xf > 0.5;
  q('#now').textContent = !engine?.running ? (ko ? '멈춰 있어요' : 'Stopped') : other ? nameB : ko ? '내 비트' : 'Your beat';
  q('#mine').hidden = !other;
  for (const b of all('[data-song]')) b.classList.toggle('on', other && !!engine?.running && b.dataset.song === current);
}
q('#mine').addEventListener('click', () => { engine?.autoMix(0, 1); if (!engine?.running) setXf(0); });

// ------------------------------------------------------------------ the road of songs
let current = songB.id;
for (const b of all<HTMLButtonElement>('[data-song]')) {
  const p = PRESETS.find((x) => x.id === b.dataset.song), cv = b.querySelector('canvas');
  if (p && cv) { const r = addRing(cv, '#62b6ff', () => { const on = b.classList.contains('on'); r.ring.pos = on ? rB.ring.pos : -1; return true; }); r.ring.prog = parse(p.code).program!; }
  b.addEventListener('click', async () => {
    if (p) { srcB = p.code; nameB = ko ? p.name : p.en; current = p.id; }
    else { const seed = Math.floor(Math.random() * 1e9); srcB = rollSong(MOODS[seed % MOODS.length], seed, ko ? `굴린 곡 ${seed % 10000}` : `Rolled song ${seed % 10000}`).code; nameB = ko ? `굴린 곡 ${seed % 10000}` : `Rolled song ${seed % 10000}`; current = 'roll'; }
    progB = parse(srcB).program!;
    const fresh = !engine?.running, e = await audio();
    if (fresh) { e.replaceNow(1, progB); setXf(1); e.setTempo(progB.tempo ?? 120); await play(); }
    else if (xf > 0.5) { e.setProgram(1, progB); e.onNextBar(() => e.setTempo(progB.tempo ?? 120)); }
    else { e.replaceNow(1, progB); e.autoMix(1, 1); }
    paintXf();
  });
}

// ------------------------------------------------------------------ on to the studio
for (const a of all<HTMLAnchorElement>('[data-studio]')) a.addEventListener('click', async (e) => {
  try { localStorage.setItem('nc-lang', ko ? 'ko' : 'en'); } catch { /* private mode */ }
  // carry the beat over only when the visitor made something or picked a song
  if (!(edited || xf > 0.5) || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  location.href = await toLink({ v: 1, a: src, b: srcB, tempo: engine?.tempo ?? prog.tempo ?? 116, xf: Math.round(xf) }, '/night-circuit/studio/');
});
// the small player steps aside where the page has its own big buttons
const own = new Set<Element>();
const aside = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) own.add(e.target); else own.delete(e.target); q('#mini').hidden = own.size > 0; }, { rootMargin: '-35% 0px 0px 0px' });
aside.observe(q('#hero')); aside.observe(q('.dawn'));
const vid = q<HTMLVideoElement>('video');
new IntersectionObserver(([e]) => { if (e.isIntersecting && !calm) { if (!vid.src) vid.src = vid.dataset.src!; void vid.play().catch(() => {}); } else vid.pause(); }, { rootMargin: '200px' }).observe(vid);
if (!ko && /^ko/i.test(navigator.language)) q('#lang').classList.add('suggest');

paintInst(); paintSteps(); paintCode(); paintChords(); paintXf();
requestAnimationFrame((t) => { silent0 = t; frame(t); });
