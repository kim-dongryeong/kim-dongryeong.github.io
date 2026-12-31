// The landscape on /joule/: one upright slice of paper per day, as tall as the battery was full at each hour.
import { AmbientLight, BufferGeometry, Color, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PCFSoftShadowMap, PerspectiveCamera, Plane, PlaneGeometry, Raycaster, Scene, ShadowMaterial, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer } from 'three';
import data from './month.json';

export type Point = [number, number, number, number];           // percent, 0 rest · 1 battery · 2 charging, watts, app
const FROM = 6;                                                   // the picture starts at 6 in the morning: nights are flat
export const DAYS = (data.days as Point[][]).map(d => d.slice(FROM * 4)), APPS = data.apps;
export const ONE = 9, BAD = 17;                                  // the day of the first scene, and the day it vanished
const W = 30, H = 7.4, GAP = 1.45, THICK = 0.5, BAND = 0.36;
const PAPER = new Color('#FCFFF0'), SIDE = new Color('#E3EBC4'), COL = [new Color('#9DB38C'), new Color('#FF4B22'), new Color('#0A9F5B')];
const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 4);
const X = (k: number) => (k - 0.5) * W;                          // 0 is the left edge, 1 the right

function slice(day: Point[]) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], n = day.length, z = THICK / 2;
  const quad = (a: number[], b: number[], c: number[], d: number[], nn: number[], ca: Color, cb = ca) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) nor.push(...nn); for (const k of [ca, cb, cb, ca, cb, ca]) col.push(k.r, k.g, k.b); };
  for (let i = 0; i < n - 1; i++) {
    const x0 = X(i / (n - 1)), x1 = X((i + 1) / (n - 1)), y0 = Math.max(0.12, day[i][0] / 100 * H), y1 = Math.max(0.12, day[i + 1][0] / 100 * H), c = COL[day[i + 1][1]];
    const b0 = Math.max(0, y0 - BAND), b1 = Math.max(0, y1 - BAND), len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
    for (const s of [1, -1]) {
      quad([x0, 0, s * z], [x1, 0, s * z], [x1, b1, s * z], [x0, b0, s * z], [0, 0, s], PAPER);
      quad([x0, b0, s * z], [x1, b1, s * z], [x1, y1, s * z], [x0, y0, s * z], [0, 0, s], c);
    }
    quad([x0, y0, z], [x1, y1, z], [x1, y1, -z], [x0, y0, -z], [nx, ny, 0], c);
  }
  for (const [i, x] of [[0, X(0)], [n - 1, X(1)]] as const) { const y = Math.max(0.12, day[i][0] / 100 * H); quad([x, 0, z], [x, y, z], [x, y, -z], [x, 0, -z], [i ? 1 : -1, 0, 0], SIDE); }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3));
  return g;
}

export interface Mark { x: number; y: number; tall: number; left: boolean; id: string; show: boolean }
export interface Hooks { marks(m: Mark[]): void; chip(p: Point): void; hover(day: number | null, x: number, y: number): void; scene(i: number): void; ready(): void }

export function start(stage: HTMLElement, canvas: HTMLCanvasElement, hooks: Hooks, still: boolean) {
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.outputColorSpace = SRGBColorSpace; gl.shadowMap.enabled = true; gl.shadowMap.type = PCFSoftShadowMap; gl.localClippingEnabled = true;
  const scene = new Scene(), cam = new PerspectiveCamera(28, 1, 1, 220), world = new Group();
  scene.add(world);
  scene.add(new AmbientLight('#F4FFD8', 2.0));
  const sun = new DirectionalLight('#FFFFFF', 1.55); sun.position.set(-16, 26, 18); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.16;
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 34, bottom: -34, near: 1, far: 110 }); world.add(sun, sun.target); sun.target.position.set(0, 0, -19);
  const floor = new Mesh(new PlaneGeometry(200, 200), new ShadowMaterial({ color: '#2C5A12', opacity: 0.3 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; world.add(floor);

  const zOf = (d: number) => (d - (DAYS.length - 1)) * GAP;      // newest day in front
  const clip = new Plane(new Vector3(-1, 0, 0), 100);
  const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), cut = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, clippingPlanes: [clip], clipShadows: true });
  const days = DAYS.map((d, i) => { const m = new Mesh(slice(d), i === ONE ? cut : mat); m.position.z = zOf(i); m.castShadow = m.receiveShadow = true; m.userData = { i, tall: 0, want: 0, lift: 0 }; world.add(m); return m; });
  const dot = new Mesh(new SphereGeometry(0.3, 24, 16), new MeshBasicMaterial({ color: '#10291D' })); world.add(dot);

  // Where the camera stands in each scene: distance, turn, tilt, and what it looks at.
  let narrow = false, wide = 1;
  const views = () => {
    // Far enough to fit the width of a slice and the height of its labels, whichever needs more.
    const fit = (w: number, h: number) => Math.max(w / wide, h) / (2 * Math.tan(14 * Math.PI / 180));
    return [
      { r: fit(33, 12.6), yaw: 0, tilt: 0.12, x: 0, y: 4.1, z: zOf(ONE) },
      { r: fit(narrow ? 47 : 60, narrow ? 32 : 28), yaw: -0.5, tilt: 0.4, x: narrow ? 1.5 : 2, y: narrow ? 0.5 : -1, z: -18 },
      { r: fit(33, 13.2), yaw: 0.13, tilt: 0.14, x: 0, y: 4.3, z: zOf(BAD) },
    ];
  };
  let view = 0, at = { ...views()[0] }, from = { ...at }, moved = 1, sceneT = 0, playing = !still, dragYaw = 0, dragTilt = 0, wantYaw = 0, wantTilt = 0, spin = 0, hover: number | null = null, visible = true, lost = false, last = 0, raf = 0, held = false;
  const LEN = [6, 7, 7];

  function go(i: number, jump = false) {
    view = i; sceneT = 0; from = { ...at }; moved = jump ? 1 : 0; wantYaw = wantTilt = spin = 0; setHover(null, 0, 0);
    if (jump) { at = { ...views()[i] }; if (i === 0) sceneT = 5; if (i) sceneT = 4; for (const m of days) { target(m); m.userData.tall = m.userData.want; } }
    hooks.scene(i); wake();
  }
  function target(m: Mesh) {
    const u = m.userData;
    if (view === 0) u.want = u.i === ONE ? 1 : 0;
    else if (view === 1) u.want = sceneT > 0.35 + Math.abs(u.i - ONE) * 0.055 ? 1 : u.i === ONE ? 1 : 0;
    else u.want = u.i === BAD ? 1 : 0;
  }
  function setHover(d: number | null, x: number, y: number) { hover = d; hooks.hover(d, x, y); }

  const v = new Vector3();
  const place = (x: number, y: number, z: number) => { v.set(x, y, z).applyMatrix4(world.matrixWorld).project(cam); return [(v.x + 1) / 2 * stage.clientWidth, (1 - v.y) / 2 * stage.clientHeight]; };
  const reveal = () => (view === 0 ? Math.min(1, Math.max(0, (sceneT - 0.5) / 4.2)) : 1);
  const oneDay = DAYS[ONE], first = (f: (p: Point, i: number) => boolean, a = 0) => oneDay.findIndex((p, i) => i >= a && f(p, i));
  const out = first(p => p[1] === 1), call = first(p => APPS[p[3]] === 'zoom.us'), plug = first(p => p[1] === 2, out);
  const bad = DAYS[BAD], b0 = bad.findIndex(p => APPS[p[3]] === 'Final Cut Pro'), b1 = bad.findIndex((p, i) => i > b0 && p[1] === 2);

  function frame(now: number) {
    cancelAnimationFrame(raf); raf = 0; const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    if (!visible || lost) return;
    let busy = false;
    if (playing && !held && hover === null) { sceneT += dt; busy = true; if (sceneT > LEN[view]) { go((view + 1) % 3); } } else if (sceneT < LEN[view] - 0.5 && !still) { sceneT += dt; busy = true; }
    if (moved < 1) { moved = Math.min(1, moved + dt / 1.7); busy = true; }
    const to = views()[view], e = moved < 0.5 ? 4 * moved ** 3 : 1 - Math.pow(-2 * moved + 2, 3) / 2;
    for (const k of ['r', 'yaw', 'tilt', 'x', 'y', 'z'] as const) at[k] = from[k] + (to[k] - from[k]) * e;
    if (view === 1 && playing && !held && hover === null) spin += dt * 0.05;
    dragYaw += (wantYaw + spin - dragYaw) * (1 - Math.exp(-dt * 9)); dragTilt += (wantTilt - dragTilt) * (1 - Math.exp(-dt * 9));
    if (Math.abs(wantYaw + spin - dragYaw) + Math.abs(wantTilt - dragTilt) > 1e-3) busy = true;
    for (const m of days) {
      const u = m.userData; target(m);
      u.tall += (u.want - u.tall) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(u.want - u.tall) > 1e-3) busy = true; else u.tall = u.want;
      const up = hover === u.i ? 1 : 0; u.lift += (up - u.lift) * (1 - Math.exp(-dt * 14)); if (Math.abs(up - u.lift) > 1e-3) busy = true;
      m.visible = u.tall > 0.004; m.scale.y = Math.max(0.001, u.tall); m.position.y = u.lift * 1.1;
    }
    const rv = reveal(); clip.constant = rv >= 1 ? 100 : X(rv) + 0.001;
    const i = Math.min(oneDay.length - 1, rv * (oneDay.length - 1)), a = oneDay[Math.floor(i)], b = oneDay[Math.min(oneDay.length - 1, Math.floor(i) + 1)], pct = a[0] + (b[0] - a[0]) * (i % 1);
    dot.visible = view === 0 && rv > 0 && rv < 1; dot.position.set(X(rv), Math.max(0.12, pct / 100 * H), zOf(ONE) + THICK / 2);
    if (view === 0) hooks.chip([pct, b[1], b[2], b[3]]); else if (view === 2) { const k = Math.min(1, Math.max(0, (sceneT - 1.4) / 2.4)), p = bad[Math.round(b0 + (b1 - b0) * k)]; hooks.chip(p); }
    const yaw = at.yaw + dragYaw, tilt = Math.min(1.35, Math.max(0.05, at.tilt + dragTilt));
    cam.position.set(at.x + Math.sin(yaw) * Math.cos(tilt) * at.r, at.y + Math.sin(tilt) * at.r, at.z + Math.cos(yaw) * Math.cos(tilt) * at.r); cam.lookAt(at.x, at.y, at.z); cam.updateMatrixWorld();
    gl.render(scene, cam);

    const marks: Mark[] = [], still0 = Math.abs(dragYaw) < 0.5, zf = (d: number) => zOf(d) + THICK / 2, add = (id: string, day: number, idx: number, show: boolean, level = 0, left = false) => {
      const wx = X(idx / (oneDay.length - 1)), [x, y] = place(wx, DAYS[day][idx][0] / 100 * H, zf(day)), top = place(wx, H, zf(day))[1] - 34 - level * 24; marks.push({ id, x, y: top, tall: Math.max(20, y - top - 5), left, show });
    };
    const s0 = view === 0 && moved > 0.8, hit = (k: number) => s0 && still0 && rv * (oneDay.length - 1) >= k;
    add('d0', ONE, out, hit(out), narrow ? 2 : 0); add('d1', ONE, call + 2, hit(call + 2), narrow ? 1 : 0); add('d2', ONE, plug - 1, hit(plug));
    const s2 = view === 2 && moved > 0.75 && Math.abs(dragYaw) < 0.6; add('b0', BAD, b0, s2, narrow ? 1 : 0, !narrow); add('b1', BAD, b1, s2 && sceneT > 2.4);
    for (let h = 0; h < 4; h++) { const d = view === 2 ? BAD : ONE, [x, y] = place(X(h / 3), 0, zf(d) + 0.5); marks.push({ id: `h${h}`, x, y, tall: 0, left: false, show: (view === 0 && moved > 0.7) || s2 }); }
    hooks.marks(marks);
    if (busy) wake();
  }
  const wake = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };

  function size() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    narrow = w < 700; wide = w / h; gl.setPixelRatio(Math.min(devicePixelRatio || 1, narrow ? 2 : 1.75)); gl.setSize(w, h, false); cam.aspect = wide; cam.updateProjectionMatrix();
    if (moved >= 1) { at = { ...views()[view] }; from = { ...at }; } wake();
  }
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(([x]) => { visible = x.isIntersecting; last = performance.now(); wake(); }).observe(stage);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; stage.classList.remove('live'); stage.classList.add('none'); });

  // Turn it by hand; point at a day to lift it.
  const ray = new Raycaster(), ptr = new Vector2(); let px = 0, py = 0, travel = 0;
  function pick(e: PointerEvent) {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; ptr.set(x / b.width * 2 - 1, 1 - y / b.height * 2); ray.setFromCamera(ptr, cam);
    const hit = ray.intersectObjects(days.filter(m => m.visible && m.userData.tall > 0.6))[0]; const d = view === 1 && hit ? hit.object.userData.i as number : null;
    if (d !== hover || d !== null) { setHover(d, x, y); wake(); }
  }
  canvas.addEventListener('pointerdown', e => { held = true; px = e.clientX; py = e.clientY; travel = 0; canvas.setPointerCapture(e.pointerId); stage.classList.add('held'); });
  canvas.addEventListener('pointermove', e => {
    if (held) { const dx = e.clientX - px, dy = e.clientY - py; travel += Math.abs(dx) + Math.abs(dy); px = e.clientX; py = e.clientY; if (travel > 4) { setHover(null, 0, 0); wantYaw -= dx * 0.006; if (e.pointerType === 'mouse') wantTilt = Math.min(0.9, Math.max(-0.4, wantTilt + dy * 0.004)); } wake(); }
    else if (e.pointerType === 'mouse') pick(e);
  });
  const up = (e: PointerEvent) => { if (!held) return; held = false; stage.classList.remove('held'); if (travel <= 4 && e.type === 'pointerup') pick(e); wake(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { if (!held) { setHover(null, 0, 0); wake(); } });

  size(); go(still ? 1 : 0, still); last = performance.now(); frame(last); hooks.ready();
  return { go, play(on: boolean) { playing = on; last = performance.now(); wake(); }, get playing() { return playing; } };
}
