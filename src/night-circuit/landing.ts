// The intro page is a small instrument: the same engine, parser and ring as the studio.
import { Engine } from './engine';
import { parse, type Program, type TrackName } from './lang';
import { Ring, mountRing } from './ring';
import { BY_FAMILY, presetById, presetCode, type Family, type Preset } from './presets';
import { rollSong, pickGenre } from './dice';
import { toLink } from './save';
import { LAMP, readLine, writeLine, setSetting, toBars, fromBars, fixTies, putNote, readPad, writePad, chordChoices, chordInfo, parseChord, noteChoices, isDrum } from './model';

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
/** a song's own title, or its genre while it has none */
const titled = (p: Preset) => (ko ? p.title : p.titleEn) ?? (ko ? p.name : p.en);
const songB = presetById('techno');
let srcB = presetCode(songB, !ko), nameB = titled(songB), progB: Program = parse(srcB).program!;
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
async function play(bar = 0) {
  const e = await audio();
  revealAll(); touched = true; endDemo();
  if (e.running) return e;
  e.start(); e.step = bar * 16; e.schedule(ctx!.currentTime + 0.12);
  paintPlay();
  return e;
}
/** hear one bar of the visitor's four-bar loop now: start there, or move there without losing the beat */
async function goBar(bar: number) {
  const was = !!engine?.running, e = await play(bar);
  toMine();
  if (!was || e.dropBar >= 0) return e;
  // near the end of a bar, use what is left of it as the run-up
  const cur = Math.floor(e.step / 16) + (e.step % 16 > 12 ? 1 : 0);
  e.step += ((bar - (cur % 4) + 4) % 4) * 16;
  return e;
}
function halt() { engine?.stop(); endTrial(); for (const r of rings) r.ring.pos = -1; silent0 = performance.now(); paintPlay(); }
function paintPlay() {
  const on = !!engine?.running;
  root.classList.toggle('playing', on);
  for (const b of all('[data-play]')) { b.classList.toggle('on', on); const s = b.querySelector<HTMLElement>('[data-on]'); if (s) s.textContent = on ? s.dataset.on! : s.dataset.off!; else b.setAttribute('aria-label', on ? (ko ? '멈추기' : 'Stop') : ko ? '재생' : 'Play'); }
  q('#nudge').classList.toggle('gone', edited);
  paintNow();
}
for (const b of all('[data-play]')) b.addEventListener('click', async () => { if (engine?.running) halt(); else await play(); });

// ------------------------------------------------------------------ the visitor's beat
function setSrc(next: string, from: 'light' | 'code' = 'light') {
  const r = parse(next);
  if (!r.program) return r.errors[0]?.line ?? 0;
  src = next; prog = r.program; edited = true;
  // taking a kept suggestion back would now take this change along
  before = null; told('');
  trial = null; deckA(prog);
  if (from === 'light') paintCode();
  paintSteps(); paintChords(); paintTip(); q('#nudge').classList.add('gone');
  for (const a of all<HTMLAnchorElement>('[data-carry]')) a.textContent = a.dataset.carry!;
  return -1;
}
function deckA(p: Program) { if (engine?.running) engine.replaceNow(0, p); else engine?.setProgram(0, p); }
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
const rC = addRing(q<HTMLCanvasElement>('#ringC'), '#ffb347', () => true);
main.ring.muted = rA.ring.muted = rC.ring.muted = (k) => off.has(k);

/** only the lines that have lit up so far */
const visible = (): Program => shown.size >= 5 ? prog : { ...prog, tracks: Object.fromEntries(Object.entries(prog.tracks).filter(([k]) => k === 'air' || shown.has(k as TrackName))) as Program['tracks'] };
function revealAll() { for (const k of ['kick', 'clap', 'hat', 'bass', 'pad'] as TrackName[]) shown.add(k); paintInst(); paintSteps(); }

let silent0 = performance.now(), lastStep = -1;
const order: TrackName[] = ['kick', 'clap', 'hat', 'bass', 'pad'];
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
  rA.ring.prog = prog; rB.ring.prog = progB; rC.ring.prog = trial?.prog ?? prog; rA.ring.pos = rB.ring.pos = rC.ring.pos = mine ? pos : -1;
  // the mark over the four chords moves only for sound you can hear, or for the one demonstration
  paintMark(mine && xf < 0.99 ? (pos / 16) % 4 : demo ? demo.at(time) : -1);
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
/** how each chord feels, as [three notes, four notes] for the seven steps of the scale */
const FEEL: [string, string][] = ko
  ? [['차분한', '나른한'], ['조마조마한', '아슬아슬한'], ['밝은', '포근한'], ['쓸쓸한', '은은한'], ['아련한', '그리운'], ['따뜻한', '꿈꾸는'], ['시원한', '설레는']]
  : [['calm', 'drowsy'], ['uneasy', 'shaky'], ['bright', 'cosy'], ['lonely', 'hazy'], ['wistful', 'longing'], ['warm', 'dreamy'], ['airy', 'eager']];
const REST = ko ? '쉼' : 'rest';
const look = (tok: string) => { const c = parseChord(tok); if (!c) return { feel: REST, name: '', role: 'rest' }; const inf = chordInfo(prog, c.deg, c.seventh); return { feel: FEEL[c.deg][c.seventh ? 1 : 0], name: inf.name, role: inf.role as string }; };
const padOf = (code: string) => readPad(readLine(code, 'pad')!.body);
const START4 = padOf(DEMO).chords;
/** put a chord in a slot, and move that bar of the bass by the same distance so the two agree */
const bassAt = START4.map((c) => parseChord(c)!.deg);
const low = (deg: number) => (deg > 3 ? deg - 7 : deg);
function withChord(code: string, i: number, tok: string): string {
  const pad = padOf(code), c = parseChord(tok);
  pad.chords[i] = tok;
  let next = writeLine(code, 'pad', writePad(pad));
  const l = readLine(next, 'bass');
  if (c && l) {
    const bars = toBars(l.body), by = low(c.deg) - low(bassAt[i]);
    bars[i] = bars[i].map((t) => { const m = /^(\d+)([+-]*)(.*)$/.exec(t); if (!m) return t; const v = Number(m[1]) - 1 + 7 * [...m[2]].reduce((a, x) => a + (x === '+' ? 1 : -1), 0) + by, o = Math.floor(v / 7); return `${v - o * 7 + 1}${(o > 0 ? '+' : '-').repeat(Math.abs(o))}${m[3]}`; });
    next = writeLine(next, 'bass', fromBars(bars));
  }
  return next;
}
function putChord(i: number, tok: string) { const c = parseChord(tok), next = withChord(src, i, tok); if (c) bassAt[i] = c.deg; setSrc(next); }

let slot = 0;
/** what a slot shows while a chord is still flying to it, or during the demonstration */
const shownTok = new Map<number, string>();
const slotEls = START4.map((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.slot = String(i); b.innerHTML = `<span>${i + 1}</span><b></b><small></small>`; q('#slots4').append(b); return b; });
for (const c of [...chordChoices(prog).map((x) => x.token), '.']) {
  const l = look(c), b = document.createElement('button');
  b.type = 'button'; b.dataset.tok = c; b.className = l.role; b.innerHTML = `<b>${c === '.' ? (ko ? '조용히' : 'silence') : l.feel}</b><small>${l.name}</small>`;
  q(`[data-role="${l.role}"]`).append(b);
}
const chipEls = all<HTMLButtonElement>('[data-tok]');
const say = (s: string) => { q('#ask').textContent = s; };
const askText = () => (ko ? `${slot + 1}번 칸에 넣을 느낌을 눌러 보세요` : `Press a feeling to put in slot ${slot + 1}`);
function paintChords() {
  const pad = padOf(src);
  slotEls.forEach((b, i) => {
    const l = look(shownTok.get(i) ?? pad.chords[i]);
    b.classList.remove('home', 'away', 'pull', 'rest'); b.classList.add(l.role);
    b.querySelector('b')!.textContent = l.feel; b.querySelector('small')!.textContent = l.name;
    b.setAttribute('aria-pressed', String(i === slot));
    b.setAttribute('aria-label', ko ? `${i + 1}번 칸, ${l.feel}${l.name ? ` 화음 ${l.name}` : ''}` : `Slot ${i + 1}, ${l.feel} ${l.name}`);
  });
  const cur = parseChord(shownTok.get(slot) ?? pad.chords[slot]);
  for (const b of chipEls) { const c = parseChord(b.dataset.tok!); b.setAttribute('aria-pressed', String(c ? !!cur && c.deg === cur.deg && c.seventh === cur.seventh : !cur)); }
  q('#tray').style.setProperty('--slot', String(slot));
  q<HTMLButtonElement>('#back4').disabled = pad.chords.every((c, i) => c === START4[i]);
}
let soundingSlot = -2;
function paintMark(at: number) {
  const n = at < 0 ? -1 : Math.floor(at);
  if (at >= 0) q('#lane4').style.setProperty('--at', (at / 4).toFixed(4));
  if (n === soundingSlot) return;
  soundingSlot = n;
  q('#lane4').classList.toggle('go', n >= 0); q('#slots4').classList.toggle('go', n >= 0);
  slotEls.forEach((b, i) => b.classList.toggle('now', i === n));
}
/** the pressed chord travels into the slot, so it is plain where it went */
let flight: Animation | null = null;
function fly(tok: string, i: number, from: string, done?: () => void) {
  flight?.finish();
  const chip = chipEls.find((b) => b.dataset.tok === tok)!, to = slotEls[i];
  const land = () => { shownTok.delete(i); done?.(); paintChords(); };
  if (calm) { land(); return; }
  shownTok.set(i, from); paintChords();
  const a = chip.getBoundingClientRect(), z = to.getBoundingClientRect(), g = chip.cloneNode(true) as HTMLElement;
  g.removeAttribute('data-tok'); g.setAttribute('aria-hidden', 'true'); g.tabIndex = -1; g.classList.add('ghost');
  // placed in the section, not the window, so scrolling during the flight does not leave it behind
  const box = q('.four').getBoundingClientRect();
  g.style.cssText = `left:${a.left - box.left}px;top:${a.top - box.top}px;width:${a.width}px;height:${a.height}px`;
  q('.four').append(g);
  flight = g.animate([{ transform: 'none' }, { transform: `translate(${z.left + z.width / 2 - a.left - a.width / 2}px,${z.top + z.height / 2 - a.top - a.height / 2}px) scale(${Math.min(1.5, z.width / a.width)})` }], { duration: 380, easing: 'cubic-bezier(.5,0,.2,1)' });
  const mine = flight;
  flight.onfinish = () => { g.remove(); if (flight === mine) flight = null; land(); to.animate([{ transform: 'scale(1.07)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' }); };
}
q('#slots4').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-slot]');
  if (!b) return;
  slot = Number(b.dataset.slot); paintChords(); say(askText());
  if (!engine?.running) void hear(padOf(src).chords[slot]);
});
q('#feels').addEventListener('click', async (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-tok]');
  if (!b) return;
  endDemo();
  const tok = b.dataset.tok!, i = slot, from = padOf(src).chords[i], l = look(tok);
  putChord(i, tok); fly(tok, i, from);
  say(tok === '.' ? (ko ? `${i + 1}번 칸에서는 화음이 쉬어요` : `Slot ${i + 1} is now a rest`) : ko ? `${i + 1}번 칸에 ‘${l.feel}’ 화음을 넣었어요` : `Slot ${i + 1} is now “${l.feel}”`);
  if (off.has('pad')) toggleInst('pad');
  const c = parseChord(tok), en = await goBar(i);
  if (c) en.previewChord(0, c.deg, c.seventh);
});
q('#back4').addEventListener('click', () => {
  let next = src;
  START4.forEach((c, i) => { next = withChord(next, i, c); bassAt[i] = parseChord(c)!.deg; });
  setSrc(next); say(askText()); slotEls[slot].focus({ preventScroll: true });
});
const fourOn = () => !!engine?.running && xf <= 0.5;
q('#four').addEventListener('click', async () => { if (fourOn()) halt(); else { if (off.has('pad')) toggleInst('pad'); await goBar(0); paintPlay(); } });
async function hear(tok: string) { const e = await audio(), c = parseChord(tok); toMine(); if (c) { if (!e.decks[0].prog) e.replaceNow(0, prog); e.previewChord(0, c.deg, c.seventh); } }

// shown once, silently, when the section comes into view: the four play, one is changed, and it goes back
let demo: { at: (t: number) => number } | null = null, demoTimers: number[] = [];
function endDemo() {
  q('#feels').classList.remove('invite');
  if (!demo) return;
  for (const t of demoTimers) clearTimeout(t);
  demo = null; flight?.finish(); shownTok.clear(); paintChords(); say(askText());
}
function startDemo() {
  const t0 = performance.now(), i = slot, old = padOf(src).chords[i], after = (ms: number, f: () => void) => demoTimers.push(window.setTimeout(f, ms));
  const tok = parseChord(old)?.deg === 3 ? 'i7' : 'iv';
  demo = { at: (t) => (Math.max(0, t - t0) / 750) % 4 };
  say(ko ? '왼쪽부터 차례로 울려요' : 'They sound from left to right');
  after(3000, () => { say(ko ? '아래에서 고른 느낌이 이 칸에 들어가요' : 'The feeling you press goes into this slot'); fly(tok, i, old, () => shownTok.set(i, tok)); });
  after(6000, () => { endDemo(); q('#feels').classList.add('invite'); });
}
for (const t of ['pointerdown', 'keydown', 'focusin']) q('.four').addEventListener(t, endDemo);
const chIo = new IntersectionObserver(([e]) => {
  if (!e.isIntersecting) return;
  chIo.disconnect();
  if (calm || engine?.running || edited) { if (!edited) q('#feels').classList.add('invite'); } else startDemo();
}, { threshold: 0.55 });
chIo.observe(q('#tray'));

// ------------------------------------------------------------------ one suggestion at a time
// A few plain rules read the visitor's beat. The full helper lives in the studio.
interface Tip { id: string; name: string; why: string; code: string; bar: number; tr: TrackName; keep?: () => void }
const skipped = new Set<string>();
function findTips(): Tip[] {
  const out: Tip[] = [], bar = (k: TrackName) => toBars(readLine(src, k)?.body ?? '')[0];
  const lit = (k: TrackName, at: number[]) => { const l = readLine(src, k), b = l ? toBars(l.body) : [new Array(16).fill('.')]; b[0] = b[0].map((t, i) => (at.includes(i) && t === '.' ? 'x' : t)); return writeLine(src, k, fromBars(b)); };
  const add = (id: string, tr: TrackName, at: number, code: string, k: [string, string], e: [string, string], keep?: () => void) => { if (!skipped.has(id) && code !== src && parse(code).program) out.push({ id, tr, bar: at, code, name: (ko ? k : e)[0], why: (ko ? k : e)[1], keep }); };
  const has = (k: TrackName, at: number[]) => { const b = bar(k); return b.length !== 16 || at.every((i) => b[i] !== '.'); };
  if (!has('kick', [0, 4, 8, 12])) add('kick', 'kick', 0, lit('kick', [0, 4, 8, 12]), ['킥을 네 박자에 고르게 놓기', '발을 구르기 좋은 자리 네 곳 가운데 빈 곳이 있어요. 거기를 채우면 몸이 박자를 바로 찾아요.'], ['Put the kick on all four beats', 'One of the four places where a foot would tap is empty. Fill it and the body finds the beat at once.']);
  if (!has('clap', [4, 12])) add('clap', 'clap', 0, lit('clap', [4, 12]), ['둘째와 넷째 박자에 클랩 넣기', '킥만 이어지면 평평하게 들려요. 사이사이 박수가 대답하면 앞뒤로 흔들리는 느낌이 생겨요.'], ['Clap on beats two and four', 'Kicks alone sound flat. A clap that answers them makes the beat rock back and forth.']);
  if (!readLine(src, 'pluck')) add('pluck', 'pluck', 0, setSetting(setSetting(setSetting(writeLine(src, 'pluck', 'arp updown 8 x2'), 'pluck.gain', '0.34'), 'pluck.delay', '0.35'), 'pluck.wave', 'bell'), ['위쪽에 종소리 얹기', '낮은 소리와 가운데 화음은 있는데 높은 자리가 비어 있어요. 화음에 든 음만 차례로 치니까 잘 어울려요.'], ['Add bells on top', 'There is a low bass and chords in the middle, but the high end is empty. The bells only use notes of your chords, so they fit.']);
  const last = parseChord(padOf(src).chords[3]);
  if (!last || chordInfo(prog, last.deg, last.seventh).role !== 'pull') add('turn', 'pad', 3, withChord(src, 3, 'VII'), ['마지막을 당기는 화음으로 바꾸기', '네 번째 화음이 처음으로 돌아가고 싶어 하지 않아요. 분홍 화음으로 끝내면 한 바퀴가 자연스럽게 이어져요.'], ['End on a chord that pulls back', 'The fourth chord does not lean toward the start. End on a pink one and the loop comes round naturally.'], () => { bassAt[3] = 6; });
  const h = readLine(src, 'hat'), hb = h && toBars(h.body);
  if (h && hb && hb[0].length === 16 && !hb.flat().some((t) => /^o/i.test(t))) add('open', 'hat', 0, writeLine(src, 'hat', fromBars(hb.map((b) => b.map((t, i) => (i === 14 ? 'o' : t))))), ['마디 끝 하이햇을 길게 열기', '지금은 하이햇이 모두 짧게 끊겨요. 마지막 하나가 길게 울리면 다음 마디가 온다는 신호처럼 들려요.'], ['Let the last hi-hat ring', 'Every hi-hat is cut short. Let the last one ring and it sounds like a sign that the next bar is coming.']);
  if (!prog.params.clap.fill && readLine(src, 'clap')) add('fill', 'clap', 3, setSetting(src, 'clap.fill', '4'), ['네 마디마다 드럼 굴리기', '드럼이 네 마디 내내 똑같아요. 네 마디째 끝만 잘게 치면 한 바퀴가 끝나고 다시 시작하는 게 들려요.'], ['A drum roll every fourth bar', 'The drums never change. A quick roll at the end of bar four lets you hear the loop end and begin again.']);
  return out;
}
let tip: Tip | null = null, trial: { prog: Program } | null = null, before: { code: string; bass: number[] } | null = null;
function endTrial() { if (!trial) return; trial = null; deckA(prog); paintTip(); }
function paintTip() {
  if (!trial) tip = findTips()[0] ?? null;
  q('#tipname').textContent = tip?.name ?? (ko ? '지금 비트는 이대로 좋아요' : 'This beat is good as it is');
  q('#tipwhy').textContent = tip?.why ?? (ko ? '이 페이지에서 찾을 수 있는 제안은 여기까지예요. 스튜디오에서 이어서 만들어 보세요.' : 'That is everything this page can suggest. Keep building in the studio.');
  for (const s of ['#tiphear', '#tipkeep', '#tipskip']) q(s).hidden = !tip;
  const b = q('#tiphear'); b.setAttribute('aria-pressed', String(!!trial)); b.textContent = trial ? (ko ? '빼고 듣기' : 'Hear it without') : ko ? '넣어서 들어 보기' : 'Hear it with this';
  q('#tip').classList.toggle('trying', !!trial);
  if (trial) q('#tipsaid').textContent = ko ? '지금 넣은 소리가 나고 있어요. 아직 저장한 건 아니에요.' : 'You are hearing it now. Nothing is kept yet.';
  else if (!q('#tipsaid').dataset.hold) q('#tipsaid').textContent = tip && engine?.running && xf > 0.5 ? (ko ? '지금은 다른 곡이 나오고 있어요. 들어 보기를 누르면 내 비트로 돌아가서 들려줘요.' : 'Another song is playing now. Press Hear it and you go back to your own beat to listen.') : '';
  q('#tipundo').hidden = !!trial || !before || !q('#tipsaid').dataset.hold;
}
const told = (s: string) => { const e = q('#tipsaid'); if (s) e.dataset.hold = '1'; else delete e.dataset.hold; e.textContent = s; };
q('#tiphear').addEventListener('click', async () => {
  if (!tip) return;
  told('');
  if (trial) { const at = tip.bar; endTrial(); await goBar(at); return; }
  const t = tip, p = parse(t.code).program!;
  await audio();
  trial = { prog: p }; deckA(p);
  if (off.has(t.tr)) toggleInst(t.tr);
  paintTip(); await goBar(t.bar);
});
q('#tipkeep').addEventListener('click', () => {
  if (!tip) return;
  const t = tip, old = { code: src, bass: [...bassAt] };
  t.keep?.(); setSrc(t.code);
  before = old; told(ko ? '내 비트에 넣었어요. 다음 제안은 위에 있어요.' : 'Kept in your beat. The next idea is above.'); paintTip();
  if (!tip) q('#tipundo').focus({ preventScroll: true });
});
q('#tipskip').addEventListener('click', () => { if (!tip) return; skipped.add(tip.id); endTrial(); told(''); if (!findTips().length) skipped.clear(); paintTip(); });
q('#tipundo').addEventListener('click', () => { if (!before) return; const b = before; before = null; bassAt.splice(0, 4, ...b.bass); told(''); setSrc(b.code); q('#tiphear').focus({ preventScroll: true }); });

// ------------------------------------------------------------------ two songs
function paintXf() { root.style.setProperty('--xf', xf.toFixed(3)); q('#nameB').textContent = nameB; paintNow(); }
function setXf(v: number) { xf = v; engine?.setXf(v); q<HTMLInputElement>('#xf').value = String(v * 1000); paintXf(); }
q('#xf').addEventListener('input', () => { setXf(Number(q<HTMLInputElement>('#xf').value) / 1000); if (!engine?.running) void play(); });
q('#drop').addEventListener('click', async () => { const e = await play(); if (e.drop()) { const b = q('#drop'); b.classList.add('armed'); setTimeout(() => b.classList.remove('armed'), (60 / e.tempo) * 8000); } });
let heardKey = '';
function paintNow() {
  const other = xf > 0.5;
  const key = `${other}${!!engine?.running}`; if (key !== heardKey) { heardKey = key; paintTip(); }
  q('#now').textContent = !engine?.running ? (ko ? '멈춰 있어요' : 'Stopped') : other ? nameB : ko ? '내 비트' : 'Your beat';
  q('#mine').hidden = !other;
  const f = q('#four'), fs = f.querySelector<HTMLElement>('[data-on]')!; f.classList.toggle('on', fourOn()); fs.textContent = fourOn() ? fs.dataset.on! : fs.dataset.off!;
  const live = other && !!engine?.running;
  for (const b of all('[data-song], [data-roll]')) b.classList.toggle('on', live && (b.dataset.song ?? `roll-${b.dataset.roll}`) === current);
  for (const b of all('[data-way]')) b.classList.toggle('on', live && !!q(`#list-${b.dataset.way}`).querySelector('.on'));
}
q('#mine').addEventListener('click', () => { engine?.autoMix(0, 1); if (!engine?.running) setXf(0); });

// ------------------------------------------------------------------ the road of songs
let current = songB.id, way: Family = songB.family;
/** the song each road plays when its sign is pressed: the last one heard there */
const last = new Map<Family, { code: string; name: string; id: string }>();
const songOf = (p: Preset) => ({ code: presetCode(p, !ko), name: titled(p), id: p.id });
const signs = new Map<Family, ReturnType<typeof addRing>>();
for (const b of all<HTMLButtonElement>('[data-way]')) {
  const f = b.dataset.way as Family; let still = 0;
  const r = addRing(b.querySelector('canvas')!, '#62b6ff', () => {
    const on = b.classList.contains('on'); r.ring.pos = on ? rB.ring.pos : -1;
    // still rings need no redraw every frame; now and then is enough for late fonts and resizing
    if (!on && performance.now() < still) return false;
    still = performance.now() + 400; return true;
  });
  last.set(f, songOf(f === songB.family ? songB : BY_FAMILY[f][0]));
  r.ring.prog = parse(last.get(f)!.code).program ?? null; signs.set(f, r);
  b.addEventListener('click', () => { openWay(f); void drive(last.get(f)!, f); });
  b.addEventListener('keydown', (e) => {
    const list = all<HTMLButtonElement>('[data-way]'), at = list.indexOf(b), n = list.length, to = ({ ArrowLeft: (at - 1 + n) % n, ArrowRight: (at + 1) % n, Home: 0, End: n - 1 } as Record<string, number>)[e.key];
    if (to === undefined || e.metaKey || e.ctrlKey || e.altKey) return;
    // the arrow keys only look at another road; Enter drives there
    e.preventDefault(); openWay(list[to].dataset.way as Family); list[to].focus();
  });
}
function openWay(f: Family) {
  way = f;
  for (const b of all<HTMLElement>('[data-way]')) { const on = b.dataset.way === f; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; q(`#list-${b.dataset.way}`).hidden = !on; }
}
async function drive(s: { code: string; name: string; id: string }, f: Family) {
  endTrial();
  srcB = s.code; nameB = s.name; current = s.id; progB = parse(srcB).program!;
  last.set(f, s); signs.get(f)!.ring.prog = progB;
  const fresh = !engine?.running, e = await audio();
  if (fresh) { e.replaceNow(1, progB); setXf(1); e.setTempo(progB.tempo ?? 120); await play(); }
  else if (xf > 0.5) { e.setProgram(1, progB); e.onNextBar(() => e.setTempo(progB.tempo ?? 120)); }
  else { e.replaceNow(1, progB); e.autoMix(1, 1); }
  paintXf();
}
for (const b of all<HTMLButtonElement>('[data-song]')) b.addEventListener('click', () => { const p = presetById(b.dataset.song!); void drive(songOf(p), p.family); });
for (const b of all<HTMLButtonElement>('[data-roll]')) b.addEventListener('click', () => {
  const f = b.dataset.roll as Family, seed = Math.floor(Math.random() * 1e9), p = pickGenre(seed, f); if (!p) return;
  const name = ko ? `굴린 곡 ${seed % 10000} · ${p.name}` : `Rolled song ${seed % 10000} · ${p.en}`;
  void drive({ code: rollSong(p.id, seed, name).code, name, id: `roll-${f}` }, f);
});
openWay(way);

// ------------------------------------------------------------------ on to the studio
for (const a of all<HTMLAnchorElement>('[data-studio]')) a.addEventListener('click', async (e) => {
  try { localStorage.setItem('nc-lang', ko ? 'ko' : 'en'); } catch { /* private mode */ }
  // carry the beat over only when the visitor made something or picked a song
  if (!(edited || xf > 0.5) || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  location.href = await toLink({ v: 1, a: src, b: srcB, tempo: engine?.tempo ?? prog.tempo ?? 116, xf: Math.round(xf), from: 'intro' }, '/night-circuit/studio/');
});
// the small player steps aside where the page has its own big buttons
const own = new Set<Element>();
const aside = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) own.add(e.target); else own.delete(e.target); q('#mini').hidden = own.size > 0; }, { rootMargin: '-35% 0px 0px 0px' });
aside.observe(q('#hero')); aside.observe(q('.four')); aside.observe(q('.dawn'));
// on a phone it would lie over the answer of the suggestion card, which has its own button to listen
if (matchMedia('(max-width: 900px)').matches) aside.observe(q('#tip'));
const vid = q<HTMLVideoElement>('video');
new IntersectionObserver(([e]) => { if (e.isIntersecting && !calm) { if (!vid.src) vid.src = vid.dataset.src!; void vid.play().catch(() => {}); } else vid.pause(); }, { rootMargin: '200px' }).observe(vid);
if (!ko && /^ko/i.test(navigator.language)) q('#lang').classList.add('suggest');

if (calm) revealAll();
paintInst(); paintSteps(); paintCode(); paintChords(); say(askText()); paintTip(); paintXf();
requestAnimationFrame((t) => { silent0 = t; frame(t); });
