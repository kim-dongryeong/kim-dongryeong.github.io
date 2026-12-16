// 반딧불 목동 (Firefly Shepherd) — Canvas 2D arcade game, no libraries.
// The player carries a paper lantern through a night meadow, gathers fireflies into a
// trailing flock, and brings them to a glass jar before the lantern oil runs out.
// Shadow moths try to snatch the flock; wind gusts scatter it.

import { Synth, penta } from './audio';

const BEST_KEY = 'kdr-demo-firefly-best';
const STEP = 1 / 120;

type State = 'title' | 'howto' | 'play' | 'paused' | 'dying' | 'over';

interface Fly {
  x: number; y: number; vx: number; vy: number;
  state: 0 | 1 | 2 | 3; // 0 free, 1 following, 2 flying into jar, 3 stolen
  phase: number; heading: number; age: number;
  tx: number; ty: number; delay: number; fade: number;
}
interface Wisp {
  x: number; y: number; vx: number; vy: number; r: number;
  flee: number; age: number; dying: number; blink: number;
}
interface Particle {
  kind: 'spark' | 'smoke' | 'ring' | 'text' | 'streak';
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; size: number; color: string; text?: string; grow?: number;
}
interface PowerUp { kind: 'moon' | 'dew' | 'star'; x: number; y: number; life: number; age: number }

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export function startGame() {
  const canvas = $<HTMLCanvasElement>('ff-canvas');
  const ctx = canvas.getContext('2d')!;
  const synth = new Synth('kdr-demo-firefly-mute');

  // ---------- DOM ----------
  const scr = {
    title: $('ff-title'), howto: $('ff-howto'), over: $('ff-over'), pause: $('ff-pause'),
  };
  const hud = $('ff-hud');
  const hudScore = $('ff-score');
  const hudBest = $('ff-best');
  const hudOil = $('ff-oil-fill');
  const hudOilWrap = $('ff-oil');
  const hudFlock = $('ff-flock');
  const hudBuff = $('ff-buff');
  const btnMute = $('ff-mute');
  const btnFlare = $('ff-flare');

  // ---------- sizing ----------
  let W = 0, H = 0, U = 1, DPR = 1;
  let bg: HTMLCanvasElement | null = null;
  const grass: { x: number; h: number; ph: number; c: string }[] = [];

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    U = Math.max(0.72, Math.min(1.35, Math.min(W, H) / 640));
    buildBackground();
    if (player) {
      player.x = clamp(player.x, 20, W - 20);
      player.y = clamp(player.y, 20, H - 20);
      player.tx = clamp(player.tx, 20, W - 20);
      player.ty = clamp(player.ty, 20, H - 20);
    }
    if (jar) { jar.x = clamp(jar.x, 60 * U, W - 60 * U); jar.y = clamp(jar.y, 90 * U, H - 60 * U); }
  }

  function buildBackground() {
    bg = document.createElement('canvas');
    bg.width = canvas.width;
    bg.height = canvas.height;
    const b = bg.getContext('2d')!;
    b.scale(DPR, DPR);
    const g = b.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#070a1f');
    g.addColorStop(0.55, '#141a46');
    g.addColorStop(1, '#1d3550');
    b.fillStyle = g;
    b.fillRect(0, 0, W, H);
    // moon haze
    const mx = W * 0.78, my = H * 0.16;
    const mg = b.createRadialGradient(mx, my, 0, mx, my, 160 * U);
    mg.addColorStop(0, 'rgba(255,240,210,0.28)');
    mg.addColorStop(1, 'rgba(255,240,210,0)');
    b.fillStyle = mg;
    b.fillRect(0, 0, W, H);
    // crescent moon: a disc with a second disc cut out of it on a scratch canvas
    const mc = document.createElement('canvas');
    const ms = Math.ceil(70 * U * DPR);
    mc.width = mc.height = ms;
    const m = mc.getContext('2d')!;
    m.scale(DPR, DPR);
    const c = 35 * U;
    m.fillStyle = '#fff3d6';
    m.beginPath(); m.arc(c, c, 26 * U, 0, Math.PI * 2); m.fill();
    m.globalCompositeOperation = 'destination-out';
    m.beginPath(); m.arc(c + 11 * U, c - 6 * U, 23 * U, 0, Math.PI * 2); m.fill();
    b.drawImage(mc, mx - c, my - c, 70 * U, 70 * U);
    // stars
    const rnd = mulberry(7);
    for (let i = 0; i < (W * H) / 2600; i++) {
      const x = rnd() * W, y = rnd() * H * 0.75;
      const s = rnd() * 1.4 + 0.3;
      b.fillStyle = `rgba(220,230,255,${0.25 + rnd() * 0.6})`;
      b.fillRect(x, y, s, s);
    }
    // layered hills
    const hills: [string, number, number][] = [
      ['#18284a', 0.7, 0.9],
      ['#122038', 0.78, 1.4],
      ['#0c1729', 0.86, 2.1],
    ];
    hills.forEach(([col, base, freq], li) => {
      b.fillStyle = col;
      b.beginPath();
      b.moveTo(0, H);
      for (let x = 0; x <= W + 10; x += 10) {
        const y = H * base + Math.sin(x / W * Math.PI * freq + li * 2) * 30 * U + Math.sin(x / 47 + li) * 6 * U;
        b.lineTo(x, y);
      }
      b.lineTo(W, H);
      b.fill();
    });
    // grass blades for the animated foreground
    grass.length = 0;
    const n = Math.floor(W / (7 * U));
    for (let i = 0; i < n; i++) {
      grass.push({ x: (i + rnd()) * 7 * U, h: (14 + rnd() * 26) * U, ph: rnd() * 6.28, c: rnd() < 0.5 ? '#13243a' : '#1a3049' });
    }
  }

  // ---------- glow sprites ----------
  function glowSprite(rgb: string) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, `rgba(${rgb},1)`);
    gr.addColorStop(0.18, `rgba(${rgb},0.55)`);
    gr.addColorStop(0.5, `rgba(${rgb},0.12)`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return c;
  }
  const SPR = {
    amber: glowSprite('255,196,92'),
    warm: glowSprite('255,150,70'),
    cyan: glowSprite('120,230,255'),
    pink: glowSprite('255,140,200'),
    violet: glowSprite('150,110,255'),
    white: glowSprite('255,250,235'),
  };
  function glow(spr: HTMLCanvasElement, x: number, y: number, r: number, a = 1) {
    ctx.globalAlpha = a;
    ctx.drawImage(spr, x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }

  // ---------- game state ----------
  let state: State = 'title';
  let best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  let score = 0, shownScore = 0, time = 0, oil = 100, delivered = 0, deliveries = 0, wispsBurst = 0, biggest = 0;
  let shake = 0, hitStop = 0, dyingT = 0, flareCd = 0, magnetT = 0, shieldT = 0, lowBeep = 0;
  let player: { x: number; y: number; vx: number; vy: number; tx: number; ty: number; invuln: number; tilt: number; flare: number };
  let jar: { x: number; y: number; spawn: number; glow: number; wob: number; leaveT: number };
  let flies: Fly[] = [];
  let followers: Fly[] = [];
  let wisps: Wisp[] = [];
  let parts: Particle[] = [];
  let powerups: PowerUp[] = [];
  let trail: { x: number; y: number }[] = [];
  let wispTimer = 0, powerTimer = 0;
  const gust = { state: 0 as 0 | 1 | 2, t: 8, ang: 0, str: 0 };

  player = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, invuln: 0, tilt: 0, flare: 0 };
  jar = { x: 0, y: 0, spawn: 1, glow: 0, wob: 0, leaveT: 0 };
  resize();
  window.addEventListener('resize', resize);

  function reset() {
    score = 0; shownScore = 0; time = 0; oil = 100; delivered = 0; deliveries = 0; wispsBurst = 0; biggest = 0;
    shake = 0; hitStop = 0; flareCd = 0; magnetT = 0; shieldT = 0;
    player = { x: W * 0.5, y: H * 0.6, vx: 0, vy: 0, tx: W * 0.5, ty: H * 0.6, invuln: 1, tilt: 0, flare: 0 };
    flies = []; followers = []; wisps = []; parts = []; powerups = []; trail = [];
    wispTimer = 4; powerTimer = 9;
    gust.state = 0; gust.t = 9;
    placeJar();
    for (let i = 0; i < 14; i++) spawnFly(true);
  }

  function placeJar() {
    let x = 0, y = 0;
    for (let i = 0; i < 30; i++) {
      x = rand(70 * U, W - 70 * U);
      y = rand(100 * U, H - 70 * U);
      if (Math.hypot(x - player.x, y - player.y) > Math.min(W, H) * 0.45) break;
    }
    jar.x = x; jar.y = y; jar.spawn = 0; jar.leaveT = 0;
  }

  function spawnFly(initial = false) {
    let x = 0, y = 0;
    for (let i = 0; i < 20; i++) {
      x = rand(30, W - 30);
      y = rand(70 * U, H - 40);
      if (Math.hypot(x - player.x, y - player.y) > 120 * U) break;
    }
    flies.push({ x, y, vx: 0, vy: 0, state: 0, phase: Math.random() * 6.28, heading: Math.random() * 6.28, age: initial ? 1 : 0, tx: 0, ty: 0, delay: 0, fade: 1 });
  }

  function spawnWisp() {
    const side = Math.floor(Math.random() * 4);
    const m = 30 * U;
    const x = side === 0 ? -m : side === 1 ? W + m : rand(0, W);
    const y = side === 2 ? -m : side === 3 ? H + m : rand(0, H);
    wisps.push({ x, y, vx: 0, vy: 0, r: 15 * U, flee: 0, age: 0, dying: 0, blink: rand(1, 4) });
  }

  // ---------- particles ----------
  function addP(p: Partial<Particle> & { kind: Particle['kind'] }) {
    if (parts.length > 900) parts.shift();
    parts.push({ x: 0, y: 0, vx: 0, vy: 0, life: 1, max: 1, size: 3, color: '#ffd27a', ...p } as Particle);
  }
  function burst(x: number, y: number, n: number, color: string, speed: number, size = 3) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.7) * U;
      const life = 0.4 + Math.random() * 0.5;
      addP({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, size: size * U * (0.6 + Math.random() * 0.8), color });
    }
  }
  function floatText(x: number, y: number, text: string, color: string, size = 20) {
    addP({ kind: 'text', x, y, vy: -40 * U, life: 1.1, max: 1.1, size: size * U, color, text });
  }
  function ring(x: number, y: number, r: number, color: string, life = 0.5) {
    addP({ kind: 'ring', x, y, life, max: life, size: 4, grow: r, color });
  }

  // ---------- input ----------
  const keys = new Set<string>();
  let mouseMode = false;
  let dragId: number | null = null;
  let lastX = 0, lastY = 0, lastTap = 0;

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) { keys.add(k); return; }
    keys.add(k);
    synth.unlock();
    if (state === 'play') {
      if (k === ' ' || k === 'shift' || k === 'x') flare();
      if (k === 'p' || k === 'escape') pause();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) mouseMode = false;
    } else if (state === 'paused') {
      if (k === 'p' || k === 'escape' || k === 'enter' || k === ' ') resume();
    } else if (state === 'title' || state === 'howto' || state === 'over') {
      if (k === 'enter' || k === ' ') begin();
    }
    if (k === 'm') toggleMute();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (e) => {
    synth.unlock();
    if (state !== 'play') return;
    if (e.pointerType === 'mouse') {
      mouseMode = true;
      player.tx = e.clientX; player.ty = e.clientY;
      if (e.button === 2 || e.button === 0 && e.detail >= 2) flare();
      return;
    }
    const now = performance.now();
    if (dragId !== null) { flare(); return; } // second finger = flare
    if (now - lastTap < 280) flare();
    lastTap = now;
    dragId = e.pointerId;
    lastX = e.clientX; lastY = e.clientY;
    mouseMode = false;
    player.tx = player.x; player.ty = player.y;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      if (state === 'play') { mouseMode = true; player.tx = e.clientX; player.ty = e.clientY; }
      return;
    }
    if (e.pointerId !== dragId) return;
    const sens = 1.6;
    player.tx = clamp(player.tx + (e.clientX - lastX) * sens, 16, W - 16);
    player.ty = clamp(player.ty + (e.clientY - lastY) * sens, 16, H - 16);
    lastX = e.clientX; lastY = e.clientY;
  });
  const endDrag = (e: PointerEvent) => { if (e.pointerId === dragId) dragId = null; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  btnFlare.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); synth.unlock(); flare(); });
  $('ff-pause-btn').addEventListener('click', () => (state === 'play' ? pause() : state === 'paused' ? resume() : null));
  btnMute.addEventListener('click', toggleMute);
  $('ff-start').addEventListener('click', begin);
  $('ff-howto-btn').addEventListener('click', () => show('howto'));
  $('ff-howto-start').addEventListener('click', begin);
  $('ff-retry').addEventListener('click', begin);
  $('ff-home').addEventListener('click', () => show('title'));
  $('ff-resume').addEventListener('click', resume);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (state === 'play') pause();
      synth.suspend();
    } else synth.resume();
  });

  function toggleMute() {
    synth.unlock();
    synth.setMuted(!synth.muted);
    syncMute();
  }
  function syncMute() {
    btnMute.textContent = '♪';
    btnMute.classList.toggle('off', synth.muted);
    btnMute.setAttribute('aria-label', synth.muted ? '소리 켜기' : '소리 끄기');
  }
  syncMute();

  function show(which: State) {
    state = which;
    scr.title.hidden = which !== 'title';
    scr.howto.hidden = which !== 'howto';
    scr.over.hidden = which !== 'over';
    scr.pause.hidden = which !== 'paused';
    hud.hidden = !(which === 'play' || which === 'paused' || which === 'dying');
    if (which === 'title') {
      hudBest.textContent = String(best);
      $('ff-title-best').textContent = best ? `최고 점수 ${best}` : '';
    }
  }

  function begin() {
    synth.unlock();
    reset();
    show('play');
    synth.startDrone([110, 164.8, 220], 0.03);
    synth.tone(523, 0.15, { type: 'triangle', vol: 0.15 });
    synth.tone(784, 0.25, { type: 'triangle', vol: 0.15, delay: 0.1 });
    floatText(W / 2, H * 0.42, '반딧불을 모아 병으로!', '#ffe7a8', 24);
  }
  function pause() {
    if (state !== 'play') return;
    show('paused');
    synth.stopDrone();
  }
  function resume() {
    if (state !== 'paused') return;
    synth.unlock();
    show('play');
    last = performance.now();
    synth.startDrone([110, 164.8, 220], 0.03);
  }

  // ---------- actions ----------
  function flare() {
    if (state !== 'play' || flareCd > 0 || oil < 6) {
      if (state === 'play' && flareCd <= 0) synth.tone(180, 0.1, { type: 'square', vol: 0.05 });
      return;
    }
    flareCd = 1.6;
    oil -= 8;
    player.flare = 1;
    shake = Math.max(shake, 6);
    ring(player.x, player.y, 240 * U, '#ffe2a0', 0.55);
    ring(player.x, player.y, 150 * U, '#fff6d8', 0.35);
    burst(player.x, player.y, 36, '#ffd27a', 380, 3.5);
    synth.noise(0.5, { freq: 900, sweepTo: 4000, q: 0.7, vol: 0.25, type: 'bandpass' });
    synth.tone(220, 0.5, { type: 'sawtooth', vol: 0.08, slide: 3 });
    for (const w of wisps) {
      if (w.dying) continue;
      const dx = w.x - player.x, dy = w.y - player.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 140 * U) killWisp(w);
      else if (d < 260 * U) {
        w.vx += (dx / d) * 520 * U; w.vy += (dy / d) * 520 * U; w.flee = 2;
      }
    }
  }

  function killWisp(w: Wisp) {
    w.dying = 0.001;
    wispsBurst++;
    score += 25;
    floatText(w.x, w.y - 10, '+25', '#c7b6ff', 16);
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * 6.28, s = rand(30, 140) * U;
      addP({ kind: 'smoke', x: w.x, y: w.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.7, max: 0.7, size: rand(6, 12) * U, color: '#2a1d4a' });
    }
    burst(w.x, w.y, 12, '#b9a2ff', 220, 2.5);
    synth.tone(660, 0.18, { type: 'triangle', vol: 0.12, slide: 0.5 });
    synth.noise(0.25, { freq: 2400, q: 2, vol: 0.12 });
  }

  function scatter(from: number, strength: number) {
    // followers from index `from` onward break off and fly away freely
    const lost = followers.splice(from);
    for (const f of lost) {
      f.state = 0;
      const a = Math.random() * 6.28;
      f.vx = Math.cos(a) * strength * U; f.vy = Math.sin(a) * strength * U;
      f.heading = a;
    }
    return lost.length;
  }

  function deliver() {
    const n = followers.length;
    const pts = Math.round(10 * n * (1 + 0.18 * (n - 1)));
    score += pts;
    delivered += n;
    deliveries++;
    biggest = Math.max(biggest, n);
    const gain = 5 + n * 3.6;
    oil = Math.min(100, oil + gain);
    followers.forEach((f, i) => { f.state = 2; f.tx = jar.x; f.ty = jar.y - 6 * U; f.delay = i * 0.045; });
    followers = [];
    const big = n >= 8;
    floatText(jar.x, jar.y - 50 * U, `+${pts}`, big ? '#ffe17a' : '#fff1c9', big ? 34 : 24);
    if (n >= 5) floatText(jar.x, jar.y - 82 * U, n >= 12 ? '대단해요!' : n >= 8 ? '멋져요!' : '좋아요!', '#ffb3d9', 18);
    ring(jar.x, jar.y, 120 * U, '#ffd98a', 0.6);
    shake = Math.max(shake, big ? 10 : 4);
    jar.glow = 1;
    const notes = Math.min(8, 2 + Math.floor(n / 2));
    for (let i = 0; i < notes; i++) synth.tone(penta(523.25, i + 2), 0.28, { type: 'triangle', vol: 0.12, delay: i * 0.06 });
    // the jar moves somewhere new; flying fireflies still head to the old spot
    const oldX = jar.x, oldY = jar.y;
    burst(oldX, oldY, 24, '#ffe7a8', 240, 3);
    jar.leaveT = 0.65; // the jar shrinks away, then reappears elsewhere
  }

  function playerHit(w: Wisp) {
    player.invuln = 1.6;
    oil = Math.max(0, oil - 12);
    shake = 16;
    hitStop = 0.09;
    const n = followers.length;
    const lost = scatter(Math.floor(n / 2), 260);
    if (lost) floatText(player.x, player.y - 40 * U, `-${lost} 마리`, '#ff8fb0', 18);
    w.flee = 2.2;
    const dx = w.x - player.x, dy = w.y - player.y, d = Math.hypot(dx, dy) || 1;
    w.vx = (dx / d) * 400 * U; w.vy = (dy / d) * 400 * U;
    player.vx -= (dx / d) * 300 * U; player.vy -= (dy / d) * 300 * U;
    burst(player.x, player.y, 18, '#ff9db8', 260, 3);
    synth.tone(160, 0.4, { type: 'sawtooth', vol: 0.18, slide: 0.4 });
    synth.noise(0.3, { freq: 300, q: 0.8, vol: 0.2, type: 'lowpass' });
    navigator.vibrate?.(60);
  }

  function pickPower(p: PowerUp) {
    synth.unlock();
    for (let i = 0; i < 5; i++) synth.tone(penta(784, i * 2), 0.2, { type: 'sine', vol: 0.1, delay: i * 0.05 });
    ring(p.x, p.y, 90 * U, p.kind === 'moon' ? '#bfe9ff' : p.kind === 'dew' ? '#7ff0e0' : '#ffb0dc', 0.5);
    if (p.kind === 'moon') { magnetT = 8; floatText(p.x, p.y - 30 * U, '달맞이꽃 · 끌어당김', '#c9efff', 18); }
    if (p.kind === 'dew') { oil = Math.min(100, oil + 30); floatText(p.x, p.y - 30 * U, '이슬 · 기름 +30', '#8ff6e6', 18); }
    if (p.kind === 'star') { shieldT = 7; floatText(p.x, p.y - 30 * U, '별가루 · 보호막', '#ffc2e4', 18); }
    burst(p.x, p.y, 22, '#ffffff', 200, 2.5);
  }

  // ---------- update ----------
  function update(dt: number) {
    time += dt;
    flareCd = Math.max(0, flareCd - dt);
    magnetT = Math.max(0, magnetT - dt);
    shieldT = Math.max(0, shieldT - dt);
    player.invuln = Math.max(0, player.invuln - dt);
    player.flare = Math.max(0, player.flare - dt * 2.5);
    jar.glow = Math.max(0, jar.glow - dt * 0.8);
    jar.wob += dt;
    if (jar.leaveT > 0) {
      jar.leaveT -= dt;
      jar.spawn = Math.max(0, jar.leaveT / 0.65);
      if (jar.leaveT <= 0) { placeJar(); synth.tone(392, 0.2, { type: 'sine', vol: 0.08, slide: 1.5 }); }
    } else if (jar.spawn < 1) jar.spawn = Math.min(1, jar.spawn + dt * 2.2);

    // oil drain grows slowly with time
    const drain = Math.min(6.5, 2.4 + time * 0.02);
    oil -= drain * dt;
    if (oil < 25) {
      lowBeep -= dt;
      if (lowBeep <= 0) { lowBeep = 0.4 + oil / 25 * 0.7; synth.tone(330, 0.08, { type: 'square', vol: 0.04 }); }
    }
    if (oil <= 0) { oil = 0; die(); return; }

    // wind gust: 0 calm, 1 warning, 2 blowing
    gust.t -= dt;
    let wind = { x: 0, y: 0 };
    if (gust.state === 0 && gust.t <= 0) {
      gust.state = 1; gust.t = 1.3; gust.ang = Math.random() * Math.PI * 2;
      gust.str = Math.min(1.6, 0.8 + time / 150);
      synth.noise(1.3, { freq: 300, sweepTo: 900, q: 0.6, vol: 0.12, type: 'bandpass', attack: 1 });
    } else if (gust.state === 1) {
      if (Math.random() < dt * 25) spawnStreak(0.4);
      if (gust.t <= 0) { gust.state = 2; gust.t = 2.6; synth.noise(2.6, { freq: 700, sweepTo: 250, q: 0.5, vol: 0.18, attack: 0.15 }); }
    } else if (gust.state === 2) {
      const k = Math.sin(Math.min(1, (2.6 - gust.t) / 2.6) * Math.PI) * gust.str * 150 * U;
      wind = { x: Math.cos(gust.ang) * k, y: Math.sin(gust.ang) * k };
      if (Math.random() < dt * 60) spawnStreak(1);
      if (gust.t <= 0) { gust.state = 0; gust.t = Math.max(5, 12 - time / 25) + Math.random() * 4; }
    }

    // player
    let ax = 0, ay = 0;
    const kx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    const ky = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    const maxV = 340 * U;
    if (kx || ky) {
      const l = Math.hypot(kx, ky);
      ax = (kx / l) * 1900 * U; ay = (ky / l) * 1900 * U;
      player.tx = player.x; player.ty = player.y;
      player.vx += ax * dt; player.vy += ay * dt;
      player.vx *= Math.exp(-4 * dt); player.vy *= Math.exp(-4 * dt);
    } else {
      // spring toward pointer target
      const dx = player.tx - player.x, dy = player.ty - player.y;
      player.vx += (dx * 40 - player.vx * 11) * dt;
      player.vy += (dy * 40 - player.vy * 11) * dt;
      if (!mouseMode && dragId === null) { player.vx *= Math.exp(-3 * dt); player.vy *= Math.exp(-3 * dt); }
    }
    player.vx += wind.x * 0.5 * dt * 4; player.vy += wind.y * 0.5 * dt * 4;
    const sp = Math.hypot(player.vx, player.vy);
    if (sp > maxV) { player.vx *= maxV / sp; player.vy *= maxV / sp; }
    player.x = clamp(player.x + player.vx * dt, 14, W - 14);
    player.y = clamp(player.y + player.vy * dt, 14, H - 14);
    if (kx || ky) { player.tx = player.x; player.ty = player.y; }
    player.tilt += (clamp(player.vx / maxV, -1, 1) * 0.45 - player.tilt) * Math.min(1, dt * 8);

    // trail used by followers
    const lt = trail[trail.length - 1];
    if (!lt || Math.hypot(lt.x - player.x, lt.y - player.y) > 3 * U) {
      trail.push({ x: player.x, y: player.y });
      if (trail.length > 900) trail.shift();
    }

    // fireflies
    const captureR = (magnetT > 0 ? 120 : 52) * U;
    const freeCount = flies.filter((f) => f.state === 0).length;
    const wantFree = Math.min(22, 12 + Math.floor(time / 20));
    if (freeCount < wantFree && Math.random() < dt * 1.2) spawnFly();

    for (const f of flies) {
      f.age += dt;
      f.phase += dt * (f.state === 1 ? 6 : 3);
      if (f.state === 0) {
        f.heading += (Math.sin(f.phase * 0.7 + f.x * 0.01) * 1.6) * dt;
        let tvx = Math.cos(f.heading) * 26 * U, tvy = Math.sin(f.heading) * 26 * U;
        // stay inside the meadow
        if (f.x < 30) tvx += 60 * U; if (f.x > W - 30) tvx -= 60 * U;
        if (f.y < 70 * U) tvy += 60 * U; if (f.y > H - 30) tvy -= 60 * U;
        const dx = player.x - f.x, dy = player.y - f.y, d = Math.hypot(dx, dy);
        if (magnetT > 0 && d < 300 * U) { tvx += (dx / d) * 160 * U; tvy += (dy / d) * 160 * U; }
        f.vx += (tvx - f.vx) * Math.min(1, dt * 2.5) + wind.x * dt * 1.2;
        f.vy += (tvy - f.vy) * Math.min(1, dt * 2.5) + wind.y * dt * 1.2;
        f.x += f.vx * dt; f.y += f.vy * dt;
        if (f.x < -40 || f.x > W + 40 || f.y < -40 || f.y > H + 40) f.fade = -1; // blown away
        if (d < captureR && f.age > 0.5 && state === 'play') {
          f.state = 1;
          followers.push(f);
          const n = followers.length;
          synth.tone(penta(392, Math.min(n, 14)), 0.16, { type: 'sine', vol: 0.11 });
          synth.tone(penta(392, Math.min(n, 14)) * 2, 0.1, { type: 'triangle', vol: 0.03, delay: 0.02 });
          burst(f.x, f.y, 6, '#ffe39a', 90, 2);
          if (n % 5 === 0) floatText(player.x, player.y - 36 * U, `${n}마리`, '#ffe7a8', 16);
        }
      } else if (f.state === 1) {
        const i = followers.indexOf(f);
        const idx = Math.max(0, trail.length - 1 - (i + 1) * 4);
        const t = trail[idx] || player;
        const wig = Math.sin(f.phase + i) * 5 * U;
        const dx = t.x + wig - f.x, dy = t.y + Math.cos(f.phase * 1.3 + i) * 5 * U - f.y;
        f.vx += (dx * 14 - f.vx) * Math.min(1, dt * 9) + wind.x * dt * 0.7;
        f.vy += (dy * 14 - f.vy) * Math.min(1, dt * 9) + wind.y * dt * 0.7;
        f.x += f.vx * dt; f.y += f.vy * dt;
        // strong wind can tear the tail fireflies away
        if (Math.hypot(dx, dy) > 140 * U) {
          scatter(i, 60);
        }
      } else if (f.state === 2) {
        f.delay -= dt;
        if (f.delay <= 0) {
          const dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy);
          const s = Math.min(d, 700 * U * dt + d * 6 * dt);
          f.x += (dx / (d || 1)) * s; f.y += (dy / (d || 1)) * s;
          if (d < 6 * U) {
            f.fade = -1;
            burst(f.tx, f.ty, 3, '#ffe9a8', 80, 2);
            synth.tone(penta(1046, Math.floor(Math.random() * 6)), 0.06, { type: 'sine', vol: 0.04 });
          }
        }
      } else if (f.state === 3) {
        f.fade -= dt * 0.8;
        f.vy -= 40 * U * dt;
        f.x += f.vx * dt; f.y += f.vy * dt;
      }
    }
    flies = flies.filter((f) => f.fade > 0);

    // delivery
    if (followers.length > 0 && jar.leaveT <= 0 && jar.spawn >= 1 && Math.hypot(player.x - jar.x, player.y - jar.y) < 46 * U) deliver();

    // shadow moths
    const wantW = Math.min(10, 1 + Math.floor(time / 18) + Math.floor(deliveries / 4));
    const aliveW = wisps.filter((w) => !w.dying).length;
    wispTimer -= dt;
    if (aliveW < wantW && wispTimer <= 0 && time > 3) { spawnWisp(); wispTimer = Math.max(1.5, 4 - time / 60); }
    const wSpeed = (70 + Math.min(time, 240) * 0.38) * U;
    for (const w of wisps) {
      w.age += dt;
      w.blink -= dt; if (w.blink < -0.12) w.blink = rand(1.5, 4);
      if (w.dying) { w.dying += dt * 3; continue; }
      w.flee = Math.max(0, w.flee - dt);
      const tail = followers[followers.length - 1];
      const tgt = tail ?? player;
      let dx = tgt.x - w.x, dy = tgt.y - w.y;
      const d = Math.hypot(dx, dy) || 1;
      let tvx = (dx / d) * wSpeed, tvy = (dy / d) * wSpeed;
      if (w.flee > 0) { tvx = -tvx * 1.2; tvy = -tvy * 1.2; }
      // circle a little instead of straight lines
      const sw = Math.sin(w.age * 2 + w.r) * 0.6;
      const rx = tvx * Math.cos(sw) - tvy * Math.sin(sw), ry = tvx * Math.sin(sw) + tvy * Math.cos(sw);
      w.vx += (rx - w.vx) * Math.min(1, dt * 1.8) + wind.x * dt * 0.4;
      w.vy += (ry - w.vy) * Math.min(1, dt * 1.8) + wind.y * dt * 0.4;
      w.x += w.vx * dt; w.y += w.vy * dt;
      if (w.flee <= 0) { w.x = clamp(w.x, -60, W + 60); w.y = clamp(w.y, -60, H + 60); }
      if (Math.random() < dt * 14) addP({ kind: 'smoke', x: w.x + rand(-6, 6), y: w.y + rand(-6, 6), vx: rand(-10, 10), vy: rand(-20, 0), life: 0.6, max: 0.6, size: rand(5, 9) * U, color: '#1c1433' });

      // steal a follower
      if (w.flee <= 0) {
        for (let i = 0; i < followers.length; i++) {
          const f = followers[i];
          if (Math.hypot(f.x - w.x, f.y - w.y) < w.r + 6 * U) {
            if (shieldT > 0) { killWisp(w); break; }
            followers.splice(i, 1);
            f.state = 3; f.vx = w.vx * 0.3; f.vy = -60 * U;
            const lost = scatter(i, 140);
            w.flee = 2; w.r = Math.min(24 * U, w.r + 1.5 * U);
            floatText(w.x, w.y - 24 * U, lost ? `-${lost + 1}` : '-1', '#ff9bbb', 16);
            synth.tone(300, 0.25, { type: 'triangle', vol: 0.12, slide: 0.5 });
            shake = Math.max(shake, 5);
            break;
          }
        }
      }
      if (!w.dying && Math.hypot(player.x - w.x, player.y - w.y) < w.r + 14 * U) {
        if (shieldT > 0 || player.flare > 0.5) killWisp(w);
        else if (player.invuln <= 0) playerHit(w);
      }
    }
    wisps = wisps.filter((w) => w.dying < 1 && !(w.flee > 0 && (w.x < -120 || w.x > W + 120 || w.y < -120 || w.y > H + 120)));

    // power-ups
    powerTimer -= dt;
    if (powerTimer <= 0 && powerups.length === 0) {
      powerTimer = rand(11, 17);
      const kinds: PowerUp['kind'][] = oil < 45 ? ['dew', 'dew', 'moon', 'star'] : ['moon', 'star', 'dew'];
      powerups.push({ kind: kinds[Math.floor(Math.random() * kinds.length)], x: rand(60, W - 60), y: rand(110 * U, H - 60), life: 11, age: 0 });
    }
    for (const p of powerups) {
      p.life -= dt; p.age += dt;
      if (Math.hypot(player.x - p.x, player.y - p.y) < 30 * U) { pickPower(p); p.life = -1; }
    }
    powerups = powerups.filter((p) => p.life > 0);

    updateParticles(dt);
  }

  function spawnStreak(alpha: number) {
    const a = gust.ang;
    const cx = rand(-W * 0.2, W * 1.2), cy = rand(-H * 0.2, H * 1.2);
    const s = rand(500, 800) * U;
    addP({ kind: 'streak', x: cx - Math.cos(a) * W * 0.5, y: cy - Math.sin(a) * H * 0.5, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.9, max: 0.9, size: rand(40, 110) * U, color: `rgba(190,215,255,${0.25 * alpha})` });
  }

  function updateParticles(dt: number) {
    for (const p of parts) {
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'spark') { p.vx *= Math.exp(-3 * dt); p.vy *= Math.exp(-3 * dt); }
      if (p.kind === 'smoke') { p.vx *= Math.exp(-2 * dt); p.vy *= Math.exp(-2 * dt); }
    }
    parts = parts.filter((p) => p.life > 0);
  }

  function die() {
    state = 'dying';
    dyingT = 0;
    synth.stopDrone();
    [523, 392, 330, 262].forEach((f, i) => synth.tone(f, 0.5, { type: 'triangle', vol: 0.13, delay: i * 0.18 }));
    shake = 8;
    scatter(0, 120);
  }

  function finish() {
    const isBest = score > best;
    if (isBest) { best = score; try { localStorage.setItem(BEST_KEY, String(best)); } catch {} }
    $('ff-over-score').textContent = String(score);
    $('ff-over-best').textContent = isBest ? '새 최고 기록!' : `최고 기록 ${best}`;
    $('ff-over-best').classList.toggle('new', isBest);
    $('ff-over-stats').innerHTML =
      `<li><b>${delivered}</b><span>배달한 반딧불</span></li>` +
      `<li><b>${biggest}</b><span>한 번에 최다</span></li>` +
      `<li><b>${wispsBurst}</b><span>쫓아낸 그림자 나방</span></li>` +
      `<li><b>${Math.floor(time)}초</b><span>버틴 시간</span></li>`;
    show('over');
    if (isBest) for (let i = 0; i < 6; i++) synth.tone(penta(523, i * 2), 0.25, { type: 'triangle', vol: 0.1, delay: 0.3 + i * 0.07 });
  }

  // ---------- render ----------
  function render(t: number) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (bg) ctx.drawImage(bg, 0, 0, W, H);
    const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    const sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    ctx.save();
    ctx.translate(sx, sy);

    const inGame = state === 'play' || state === 'paused' || state === 'dying';

    // swaying grass silhouette (wind leans it)
    const lean = gust.state === 2 ? Math.cos(gust.ang) * 10 * U : 0;
    ctx.lineCap = 'round';
    for (const g of grass) {
      const s = Math.sin(t * 1.4 + g.ph) * 4 * U + lean;
      ctx.strokeStyle = g.c;
      ctx.lineWidth = 3 * U;
      ctx.beginPath();
      ctx.moveTo(g.x, H + 2);
      ctx.quadraticCurveTo(g.x + s * 0.3, H - g.h * 0.5, g.x + s, H - g.h);
      ctx.stroke();
    }

    if (!inGame) {
      // attract mode: free fireflies drifting on the title screen
      ctx.globalCompositeOperation = 'lighter';
      for (const f of flies) glow(SPR.amber, f.x, f.y, 16 * U * (0.7 + 0.3 * Math.sin(f.phase * 2)), 0.9);
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
      return;
    }

    // jar (drawn under darkness, its own glow comes later)
    drawJar(t);

    // power-up bodies
    for (const p of powerups) drawPower(p, t);

    // darkness that closes in as the oil runs low
    const dyingK = state === 'dying' ? Math.min(1, dyingT / 1.4) : 0;
    const lightR = (95 + oil * 1.7) * U * (1 + player.flare * 0.8) * (1 - dyingK * 0.9) * (0.97 + Math.sin(t * 9) * 0.015 + (oil < 20 ? Math.random() * 0.06 : 0));
    const dg = ctx.createRadialGradient(player.x, player.y, lightR * 0.25, player.x, player.y, lightR);
    dg.addColorStop(0, 'rgba(3,4,16,0)');
    dg.addColorStop(1, `rgba(3,4,16,${0.72 + dyingK * 0.25})`);
    ctx.fillStyle = dg;
    ctx.fillRect(-20, -20, W + 40, H + 40);

    // additive light layer
    ctx.globalCompositeOperation = 'lighter';
    glow(SPR.warm, player.x, player.y, lightR * 0.9, 0.22 * (1 - dyingK));
    glow(SPR.amber, jar.x, jar.y, (70 + jar.glow * 90) * U * easeOutBack(jar.spawn), 0.35 + jar.glow * 0.6);
    for (const f of flies) {
      const pulse = 0.6 + 0.4 * Math.sin(f.phase * 2);
      const a = Math.min(1, f.age * 2) * Math.min(1, f.fade) * (f.state === 3 ? 0.4 : 1);
      const r = (f.state === 1 ? 20 : 15) * U * pulse;
      glow(f.state === 3 ? SPR.violet : SPR.amber, f.x, f.y, r, a);
      glow(SPR.white, f.x, f.y, 3.5 * U, a);
    }
    for (const p of powerups) {
      const spr = p.kind === 'moon' ? SPR.cyan : p.kind === 'dew' ? SPR.cyan : SPR.pink;
      const blink = p.life < 3 ? (Math.sin(p.age * 20) > 0 ? 1 : 0.3) : 1;
      glow(spr, p.x, p.y, 40 * U * (1 + 0.15 * Math.sin(p.age * 4)), 0.6 * blink);
    }
    if (shieldT > 0) glow(SPR.pink, player.x, player.y, 60 * U, 0.4 + 0.2 * Math.sin(t * 10));
    if (magnetT > 0) glow(SPR.cyan, player.x, player.y, 120 * U, 0.18);
    for (const p of parts) {
      if (p.kind !== 'spark') continue;
      const k = p.life / p.max;
      glow(p.color === '#ffffff' ? SPR.white : p.color.startsWith('#b') || p.color.startsWith('#c') ? SPR.violet : p.color.startsWith('#ff9') ? SPR.pink : SPR.amber, p.x, p.y, p.size * 3 * k + 1, k);
    }
    ctx.globalCompositeOperation = 'source-over';

    // smoke
    for (const p of parts) {
      if (p.kind !== 'smoke') continue;
      const k = p.life / p.max;
      ctx.globalAlpha = k * 0.7;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.4 - k * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const w of wisps) drawWisp(w, t);
    drawLantern(t, dyingK);

    // magnet / shield rings
    if (magnetT > 0) {
      ctx.strokeStyle = `rgba(170,230,255,${0.25 + 0.15 * Math.sin(t * 6)})`;
      ctx.setLineDash([6 * U, 8 * U]);
      ctx.lineDashOffset = -t * 30;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(player.x, player.y, 120 * U, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (shieldT > 0) {
      ctx.strokeStyle = `rgba(255,170,220,${shieldT < 2 && Math.sin(t * 25) > 0 ? 0.2 : 0.7})`;
      ctx.lineWidth = 2.5 * U;
      ctx.beginPath(); ctx.arc(player.x, player.y, 30 * U, 0, Math.PI * 2); ctx.stroke();
    }

    // rings, streaks, text
    for (const p of parts) {
      const k = p.life / p.max;
      if (p.kind === 'ring') {
        const e = 1 - k;
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = k;
        ctx.lineWidth = 3 * U * k + 0.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, (p.grow || 50) * easeOutCubic(e), 0, Math.PI * 2); ctx.stroke();
      } else if (p.kind === 'streak') {
        const len = p.size;
        const a = Math.atan2(p.vy, p.vx);
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = Math.sin(k * Math.PI);
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - Math.cos(a) * len, p.y - Math.sin(a) * len); ctx.stroke();
      } else if (p.kind === 'text') {
        const e = 1 - k;
        const sc = e < 0.15 ? easeOutBack(e / 0.15) : 1;
        ctx.globalAlpha = Math.min(1, k * 2.5);
        ctx.font = `800 ${p.size * sc}px "Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(10,10,30,0.7)';
        ctx.strokeText(p.text!, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text!, p.x, p.y);
      }
    }
    ctx.globalAlpha = 1;

    // gust warning arrows on the edge the wind comes from
    if (gust.state === 1) {
      const a = gust.ang;
      const blink = Math.sin(t * 18) > 0 ? 0.9 : 0.4;
      const ex = W / 2 - Math.cos(a) * W * 0.42, ey = H / 2 - Math.sin(a) * H * 0.38;
      ctx.save();
      ctx.translate(ex, ey); ctx.rotate(a);
      ctx.globalAlpha = blink;
      ctx.fillStyle = '#cfe3ff';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 16 * U, -10 * U); ctx.lineTo(i * 16 * U + 12 * U, 0); ctx.lineTo(i * 16 * U, 10 * U);
        ctx.lineTo(i * 16 * U + 4 * U, 0); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.font = `700 ${15 * U}px "Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(207,227,255,${blink})`;
      ctx.fillText('돌풍이 와요!', W / 2, 92 * U);
    }
    ctx.restore();
  }

  function drawJar(t: number) {
    const s = easeOutBack(jar.spawn) * U;
    if (s <= 0.01) return;
    const x = jar.x, y = jar.y + Math.sin(jar.wob * 2) * 2 * U;
    // pulsing target ring
    ctx.strokeStyle = `rgba(255,215,140,${0.35 + 0.2 * Math.sin(t * 4)})`;
    ctx.setLineDash([5 * U, 7 * U]);
    ctx.lineDashOffset = t * 20;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, (46 + Math.sin(t * 4) * 3) * s / U * U, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.rotate(Math.sin(jar.wob * 3) * 0.04 + jar.glow * Math.sin(t * 30) * 0.05);
    // glass body
    ctx.fillStyle = 'rgba(160,200,255,0.10)';
    ctx.strokeStyle = 'rgba(200,230,255,0.75)';
    ctx.lineWidth = 2;
    roundRect(-17, -18, 34, 40, 9);
    ctx.fill(); ctx.stroke();
    // glowing contents
    const lv = 0.4 + jar.glow * 0.6;
    ctx.fillStyle = `rgba(255,205,110,${lv * 0.55})`;
    roundRect(-13, -2, 26, 20, 6);
    ctx.fill();
    // highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(-10, 10); ctx.stroke();
    // lid and string
    ctx.fillStyle = '#c98b4f';
    roundRect(-15, -26, 30, 9, 3);
    ctx.fill();
    ctx.strokeStyle = '#7a4e2c';
    ctx.beginPath(); ctx.moveTo(-15, -20); ctx.lineTo(15, -20); ctx.stroke();
    ctx.restore();
  }

  function drawPower(p: PowerUp, t: number) {
    const sc = easeOutBack(Math.min(1, p.age * 2.5)) * U;
    if (p.life < 3 && Math.sin(p.age * 20) < 0) return;
    ctx.save();
    ctx.translate(p.x, p.y + Math.sin(p.age * 3) * 4 * U);
    ctx.scale(sc, sc);
    if (p.kind === 'moon') {
      ctx.rotate(t * 0.8);
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.fillStyle = i % 2 ? '#e6f6ff' : '#bfe4ff';
        ctx.beginPath(); ctx.ellipse(0, -10, 5, 10, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'dew') {
      const g = ctx.createLinearGradient(0, -16, 0, 14);
      g.addColorStop(0, '#d9fff8'); g.addColorStop(1, '#3cc7c0');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.bezierCurveTo(10, -4, 13, 2, 13, 6);
      ctx.arc(0, 6, 13, 0, Math.PI);
      ctx.bezierCurveTo(-13, 2, -10, -4, 0, -17);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.ellipse(-5, 3, 2.5, 5, 0.3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.rotate(-t * 1.2);
      ctx.fillStyle = '#ffc6e6';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 6 : 15;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawWisp(w: Wisp, t: number) {
    const k = w.dying ? 1 - w.dying : Math.min(1, w.age * 1.5);
    const r = w.r * (w.dying ? 1 + w.dying : 1);
    ctx.save();
    ctx.globalAlpha = k;
    ctx.translate(w.x, w.y);
    // violet rim so the dark body reads on a dark night
    ctx.globalCompositeOperation = 'lighter';
    glow(SPR.violet, 0, 0, r * 2.6, 0.35 * k);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = k;
    // fluttering wings
    const flap = Math.sin(t * 22 + w.r) * 0.5 + 0.5;
    ctx.fillStyle = '#2b1f4d';
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sgn * r * 0.9, -r * 0.1, r * (0.55 + flap * 0.35), r * 0.85, sgn * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#120c24';
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const rr = r * (0.82 + 0.12 * Math.sin(t * 7 + i * 2.1 + w.age));
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    // eyes look toward the motion direction
    const ang = Math.atan2(w.vy, w.vx);
    const ex = Math.cos(ang) * r * 0.25, ey = Math.sin(ang) * r * 0.25;
    if (w.blink > 0) {
      ctx.fillStyle = w.flee > 0 ? '#9fe0ff' : '#ff6f9d';
      for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(ex + sgn * r * 0.32, ey - r * 0.1, r * 0.16, r * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawLantern(t: number, dyingK: number) {
    const blink = player.invuln > 0 && Math.sin(t * 30) > 0 ? 0.45 : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(player.x, player.y);
    ctx.rotate(player.tilt + Math.sin(t * 3) * 0.05);
    // handle
    ctx.strokeStyle = '#3a2a4a';
    ctx.lineWidth = 2.2 * U;
    ctx.beginPath(); ctx.arc(0, -16 * U, 7 * U, Math.PI, 0); ctx.stroke();
    // paper body
    const lit = 1 - dyingK;
    const g = ctx.createRadialGradient(0, 0, 2 * U, 0, 0, 16 * U);
    g.addColorStop(0, `rgb(${255},${Math.round(236 * lit + 90 * (1 - lit))},${Math.round(170 * lit + 70 * (1 - lit))})`);
    g.addColorStop(1, lit > 0.2 ? '#f08a3c' : '#5a3a40');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, 13 * U, 15 * U, 0, 0, Math.PI * 2); ctx.fill();
    // ribs
    ctx.strokeStyle = 'rgba(150,60,30,0.45)';
    ctx.lineWidth = 1.2 * U;
    for (const rx of [-7, 0, 7]) {
      ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(rx) * U + 0.5, 15 * U, 0, -Math.PI / 2, Math.PI / 2, rx < 0); ctx.stroke();
    }
    // caps
    ctx.fillStyle = '#3a2a4a';
    roundRect(-8 * U, -17 * U, 16 * U, 5 * U, 2 * U); ctx.fill();
    roundRect(-8 * U, 12 * U, 16 * U, 5 * U, 2 * U); ctx.fill();
    // tassel
    ctx.strokeStyle = '#ff7a90';
    ctx.lineWidth = 2 * U;
    ctx.beginPath(); ctx.moveTo(0, 17 * U); ctx.lineTo(Math.sin(t * 4) * 2 * U, 25 * U); ctx.stroke();
    ctx.restore();
  }

  function roundRect(x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---------- HUD ----------
  let hudCache = '';
  function updateHud(dt: number) {
    shownScore += (score - shownScore) * Math.min(1, dt * 10);
    if (Math.abs(score - shownScore) < 1) shownScore = score;
    const s = String(Math.round(shownScore));
    if (hudScore.textContent !== s) {
      hudScore.textContent = s;
      hudScore.classList.remove('pop'); void hudScore.offsetWidth; hudScore.classList.add('pop');
    }
    hudOil.style.transform = `scaleX(${Math.max(0, oil) / 100})`;
    hudOilWrap.classList.toggle('low', oil < 25);
    const flock = String(followers.length);
    if (hudFlock.textContent !== flock) hudFlock.textContent = flock;
    const buff = (magnetT > 0 ? `<span class="b moon">끌어당김 ${Math.ceil(magnetT)}</span>` : '') + (shieldT > 0 ? `<span class="b star">보호막 ${Math.ceil(shieldT)}</span>` : '') + (flareCd > 0 ? '' : '');
    if (buff !== hudCache) { hudBuff.innerHTML = buff; hudCache = buff; }
    btnFlare.classList.toggle('cool', flareCd > 0 || oil < 6);
    btnFlare.style.setProperty('--cd', String(flareCd / 1.6));
  }

  // ---------- title-screen ambience ----------
  function idle(dt: number) {
    if (flies.length < 24) spawnFly(true);
    for (const f of flies) {
      f.phase += dt * 3;
      f.heading += Math.sin(f.phase * 0.7 + f.x * 0.01) * 1.6 * dt;
      f.x += Math.cos(f.heading) * 22 * U * dt;
      f.y += Math.sin(f.heading) * 22 * U * dt;
      if (f.x < 0) f.x += W; if (f.x > W) f.x -= W;
      if (f.y < 0) f.y += H; if (f.y > H) f.y -= H;
    }
  }

  // ---------- loop ----------
  let last = performance.now();
  let acc = 0;
  function frame(now: number) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    if (state === 'play') {
      if (hitStop > 0) { hitStop -= dt; dt = 0; }
      acc += dt;
      while (acc >= STEP) {
        update(STEP);
        acc -= STEP;
        if (state !== 'play') break;
      }
      updateHud(dt);
    } else if (state === 'dying') {
      dyingT += dt;
      updateParticles(dt);
      for (const f of flies) if (f.state === 0) { f.x += f.vx * dt; f.y += f.vy * dt; f.phase += dt * 3; }
      if (dyingT > 1.8) finish();
    } else if (state === 'title' || state === 'howto' || state === 'over') {
      idle(dt);
    }
    shake = Math.max(0, shake - dt * 40);
    render(now / 1000);
    requestAnimationFrame(frame);
  }

  player.x = W / 2; player.y = H / 2;
  if (location.search.includes('debug')) {
    (window as any).__ff = () => ({ state, player, jar, flies, followers, wisps, score, oil, time, powerups });
  }
  show('title');
  requestAnimationFrame(frame);
}

// ---------- helpers ----------
function clamp(v: number, a: number, b: number) { return v < a ? a : v > b ? b : v; }
function rand(a: number, b: number) { return a + Math.random() * (b - a); }
function easeOutBack(x: number) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
function easeOutCubic(x: number) { return 1 - Math.pow(1 - x, 3); }
function mulberry(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
