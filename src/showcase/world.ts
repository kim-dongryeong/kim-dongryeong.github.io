// Block showcase: a small voxel world where each project stands in its own pavilion.
// Walk up to a pavilion and press E to open the project page. Blocks can be broken and placed.
// Only three.js core classes are used; controls, collision and block ray casting are written here.
import * as THREE from 'three';

export interface ShowcaseProject {
  id: string;
  name: string;
  tagline: string;
  href: string;
  /** 'service' = a kind of work I take on; stands as a tower on the outer ring. Default: a project pavilion. */
  kind?: 'project' | 'service';
}

// ---------- World size and block types ----------
const W = 112; // blocks along x and z
const H = 48; // blocks along y
const CH = 16; // chunk width (x and z)
const CENTER = W / 2;
const PLAZA_Y = 14; // the plaza surface is at this height (top of blocks at y = PLAZA_Y - 1)
const WATER_Y = 11;
const PLAZA_R = 44; // flat plaza radius
const INNER_R = 22; // project pavilions
const OUTER_R = 37; // service towers

const enum B {
  Air = 0, Moss, Soil, Stone, Sand, Timber, Leaf, Water, Brick, Chalk, Cobalt, Slate, Amber, Coral, Mint,
}

// Original palette: soft, slightly desaturated colours. [top, side] in hex.
const COLORS: Record<number, [number, number]> = {
  [B.Moss]: [0x86b36f, 0xa0805e],
  [B.Soil]: [0xa0805e, 0xa0805e],
  [B.Stone]: [0x8e959e, 0x8e959e],
  [B.Sand]: [0xe4d2a2, 0xe4d2a2],
  [B.Timber]: [0xc29265, 0xb5835a],
  [B.Leaf]: [0x5d9c6c, 0x5d9c6c],
  [B.Water]: [0x4d9fd6, 0x4d9fd6],
  [B.Brick]: [0xc8553d, 0xc8553d],
  [B.Chalk]: [0xf1eee8, 0xf1eee8],
  [B.Cobalt]: [0x3d6fd8, 0x3d6fd8],
  [B.Slate]: [0x454b58, 0x454b58],
  [B.Amber]: [0xf2c14e, 0xf2c14e],
  [B.Coral]: [0xee7b6a, 0xee7b6a],
  [B.Mint]: [0x6fcfb5, 0x6fcfb5],
};
const ROOF_COLORS = [B.Cobalt, B.Coral, B.Amber, B.Mint, B.Brick, B.Chalk];

/** Blocks the player can choose with the number keys 1 to 8. */
export const HOTBAR: { block: number; label: string }[] = [
  { block: B.Moss, label: 'Moss' },
  { block: B.Stone, label: 'Stone' },
  { block: B.Timber, label: 'Timber' },
  { block: B.Brick, label: 'Brick' },
  { block: B.Chalk, label: 'Chalk' },
  { block: B.Cobalt, label: 'Cobalt' },
  { block: B.Amber, label: 'Amber' },
  { block: B.Leaf, label: 'Leaf' },
];
export const blockColor = (b: number) => '#' + COLORS[b][0].toString(16).padStart(6, '0');

const isSolid = (b: number) => b !== B.Air && b !== B.Water;
const isOpaque = (b: number) => b !== B.Air && b !== B.Water;

// ---------- Deterministic noise ----------
function hash(x: number, y: number, z = 0) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function valueNoise(x: number, z: number) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const fx = x - xi, fz = z - zi;
  const s = (t: number) => t * t * (3 - 2 * t);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  const u = s(fx), v = s(fz);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, z: number) {
  let sum = 0, amp = 1, freq = 1 / 32, norm = 0;
  for (let o = 0; o < 4; o++) {
    sum += valueNoise(x * freq, z * freq) * amp;
    norm += amp; amp *= 0.5; freq *= 2;
  }
  return sum / norm;
}
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ---------- Voxel storage ----------
class Voxels {
  data = new Uint8Array(W * H * W);
  locked = new Uint8Array(W * H * W); // 1 = part of a pavilion or the bottom layer; cannot be broken
  inside(x: number, y: number, z: number) {
    return x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < W;
  }
  idx(x: number, y: number, z: number) { return x + z * W + y * W * W; }
  get(x: number, y: number, z: number) {
    return this.inside(x, y, z) ? this.data[this.idx(x, y, z)] : B.Air;
  }
  set(x: number, y: number, z: number, b: number, lock = false) {
    if (!this.inside(x, y, z)) return;
    const i = this.idx(x, y, z);
    this.data[i] = b;
    if (lock) this.locked[i] = 1;
  }
}

function generate(v: Voxels) {
  for (let x = 0; x < W; x++) {
    for (let z = 0; z < W; z++) {
      const dist = Math.hypot(x + 0.5 - CENTER, z + 0.5 - CENTER);
      const wild = 8 + fbm(x, z) * 22;
      const t = smoothstep(PLAZA_R, PLAZA_R + 10, dist);
      const h = Math.round(PLAZA_Y * (1 - t) + wild * t);
      for (let y = 0; y < H; y++) {
        let b: number = B.Air;
        if (y === 0) b = B.Slate;
        else if (y < h - 3) b = B.Stone;
        else if (y < h - 1) b = B.Soil;
        else if (y === h - 1) b = h <= WATER_Y + 1 ? B.Sand : B.Moss;
        else if (y < WATER_Y) b = B.Water;
        v.set(x, y, z, b, y === 0);
      }
      // Plaza paving: a stone ring path and chalk tiles in the middle.
      if (dist < PLAZA_R) {
        const ring = Math.abs(dist - INNER_R) < 1.2 || dist < 5;
        const outer = Math.abs(dist - OUTER_R) < 1.2;
        v.set(x, PLAZA_Y - 1, z, ring ? B.Chalk : outer ? B.Sand : dist < 28 ? B.Stone : B.Moss);
      }
      // Trees outside the plaza.
      if (dist > PLAZA_R + 6 && h > WATER_Y + 2 && hash(x, z, 7) > 0.985 && x > 3 && z > 3 && x < W - 4 && z < W - 4) {
        const th = 4 + Math.floor(hash(x, z, 9) * 3);
        for (let y = h; y < h + th; y++) v.set(x, y, z, B.Timber);
        for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = -1; dy <= 1; dy++) {
          if (Math.abs(dx) + Math.abs(dz) + Math.abs(dy) > 3) continue;
          if (v.get(x + dx, h + th + dy, z + dz) === B.Air) v.set(x + dx, h + th + dy, z + dz, B.Leaf);
        }
      }
    }
  }
}

interface Pavilion { project: ShowcaseProject; x: number; z: number; roof: number; labelY: number }

function buildPavilions(v: Voxels, all: ShowcaseProject[]): Pavilion[] {
  const out: Pavilion[] = [];
  const projects = all.filter((p) => p.kind !== 'service');
  const services = all.filter((p) => p.kind === 'service');
  const n = projects.length;
  projects.forEach((project, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const cx = Math.round(CENTER + Math.cos(a) * INNER_R);
    const cz = Math.round(CENTER + Math.sin(a) * INNER_R);
    const roof = ROOF_COLORS[i % ROOF_COLORS.length];
    const y0 = PLAZA_Y;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      v.set(cx + dx, y0 - 1, cz + dz, B.Slate, true);
      const corner = Math.abs(dx) === 2 && Math.abs(dz) === 2;
      if (corner) for (let y = y0; y < y0 + 4; y++) v.set(cx + dx, y, cz + dz, B.Timber, true);
    }
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
      v.set(cx + dx, y0 + 4, cz + dz, roof, true);
      if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) v.set(cx + dx, y0 + 5, cz + dz, roof, true);
    }
    v.set(cx, y0 + 6, cz, B.Amber, true);
    v.set(cx, y0, cz, B.Amber, true); // a lamp block in the middle of the floor
    out.push({ project, x: cx + 0.5, z: cz + 0.5, roof, labelY: PLAZA_Y + 8.8 });
  });
  // Service towers: taller and slimmer than pavilions, chalk pillars with a cobalt cap and a mint beacon.
  const m = services.length;
  services.forEach((project, i) => {
    const a = ((i + 0.5) / m) * Math.PI * 2 - Math.PI / 2;
    const cx = Math.round(CENTER + Math.cos(a) * OUTER_R);
    const cz = Math.round(CENTER + Math.sin(a) * OUTER_R);
    const y0 = PLAZA_Y;
    const top = y0 + 8;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      v.set(cx + dx, y0 - 1, cz + dz, B.Slate, true);
      const edge = Math.max(Math.abs(dx), Math.abs(dz)) === 2;
      const pillar = Math.abs(dx) === 2 && Math.abs(dz) === 2;
      if (pillar) for (let y = y0; y < top; y++) v.set(cx + dx, y, cz + dz, B.Chalk, true);
      v.set(cx + dx, top, cz + dz, B.Cobalt, true);
      if (edge && (dx + dz) % 2 === 0) v.set(cx + dx, top + 1, cz + dz, B.Cobalt, true); // battlements
    }
    for (let y = top + 1; y < top + 3; y++) v.set(cx, y, cz, B.Mint, true);
    v.set(cx, y0, cz, B.Mint, true);
    out.push({ project, x: cx + 0.5, z: cz + 0.5, roof: B.Mint, labelY: top + 5.2 });
  });
  // Centre column.
  for (let y = PLAZA_Y; y < PLAZA_Y + 7; y++) v.set(CENTER, y, CENTER, y === PLAZA_Y + 6 ? B.Amber : B.Chalk, true);
  return out;
}

// ---------- Meshing ----------
// Each face: normal, the 4 corner offsets (counter-clockwise seen from outside), and a brightness.
const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], s: 0.82 },
  { n: [-1, 0, 0], c: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]], s: 0.74 },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], s: 1.0 },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], s: 0.55 },
  { n: [0, 0, 1], c: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]], s: 0.88 },
  { n: [0, 0, -1], c: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], s: 0.68 },
] as const;

function meshChunk(v: Voxels, cx: number, cz: number, water: boolean) {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const tmp = new THREE.Color();
  for (let y = 0; y < H; y++) for (let z = cz; z < cz + CH; z++) for (let x = cx; x < cx + CH; x++) {
    const b = v.get(x, y, z);
    if (b === B.Air || (b === B.Water) !== water) continue;
    for (const f of FACES) {
      const nb = v.get(x + f.n[0], y + f.n[1], z + f.n[2]);
      if (water ? nb !== B.Air || f.n[1] !== 1 : isOpaque(nb)) continue; // water: only its top surface
      const base = f.n[1] === 1 ? COLORS[b][0] : COLORS[b][1];
      const grain = 0.94 + hash(x, y, z) * 0.1;
      tmp.setHex(base).multiplyScalar(f.s * grain);
      const start = pos.length / 3;
      for (const c of f.c) {
        pos.push(x + c[0], y + c[1] - (water ? 0.12 : 0), z + c[2]);
        col.push(tmp.r, tmp.g, tmp.b);
      }
      idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

// ---------- Labels ----------
function makeLabel(title: string, sub: string, accent: string) {
  const scale = 2;
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d')!;
  const font = `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif`;
  ctx.font = `700 ${30 * scale}px ${font}`;
  const tw = ctx.measureText(title).width;
  ctx.font = `400 ${18 * scale}px ${font}`;
  const subText = sub.length > 46 ? sub.slice(0, 45) + '…' : sub;
  const sw = ctx.measureText(subText).width;
  const w = Math.ceil(Math.max(tw, sw) + 48 * scale), h = (sub ? 96 : 64) * scale;
  cv.width = w; cv.height = h;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath(); ctx.roundRect(0, 0, w, h, 18 * scale); ctx.fill();
  ctx.fillStyle = accent; ctx.fillRect(0, 0, 10 * scale, h);
  ctx.fillStyle = '#1d1f24'; ctx.textBaseline = 'top';
  ctx.font = `700 ${30 * scale}px ${font}`; ctx.fillText(title, 26 * scale, 14 * scale);
  if (sub) { ctx.fillStyle = '#5b606b'; ctx.font = `400 ${18 * scale}px ${font}`; ctx.fillText(subText, 26 * scale, 58 * scale); }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  const worldH = sub ? 2.1 : 1.4;
  sp.scale.set((worldH * w) / h, worldH, 1);
  return sp;
}

// ---------- Ray cast through the grid (Amanatides and Woo) ----------
function castRay(v: Voxels, o: THREE.Vector3, d: THREE.Vector3, max: number) {
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
  const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z);
  const tdx = Math.abs(1 / d.x), tdy = Math.abs(1 / d.y), tdz = Math.abs(1 / d.z);
  let tx = (sx > 0 ? x + 1 - o.x : o.x - x) * tdx;
  let ty = (sy > 0 ? y + 1 - o.y : o.y - y) * tdy;
  let tz = (sz > 0 ? z + 1 - o.z : o.z - z) * tdz;
  let px = x, py = y, pz = z, t = 0;
  while (t <= max) {
    if (isSolid(v.get(x, y, z))) return { hit: [x, y, z], before: [px, py, pz] };
    px = x; py = y; pz = z;
    if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; }
    else if (ty < tz) { y += sy; t = ty; ty += tdy; }
    else { z += sz; t = tz; tz += tdz; }
  }
  return null;
}

// ---------- The app ----------
export interface ShowcaseUI {
  onLockChange(locked: boolean): void;
  onSelect(index: number): void;
  onNear(project: ShowcaseProject | null): void;
  onFly(fly: boolean): void;
}

export function startShowcase(stage: HTMLElement, canvas: HTMLCanvasElement, projects: ShowcaseProject[], ui: ShowcaseUI) {
  const v = new Voxels();
  generate(v);
  const pavilions = buildPavilions(v, projects);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const sky = new THREE.Color(0xbfdcf2);
  scene.background = sky;
  scene.fog = new THREE.Fog(sky, 40, 95);
  const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 200);

  const solidMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const waterMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false });
  const chunks = new Map<string, { solid: THREE.Mesh; water: THREE.Mesh }>();
  const rebuild = (cx: number, cz: number) => {
    const key = `${cx},${cz}`;
    const old = chunks.get(key);
    if (old) { scene.remove(old.solid, old.water); old.solid.geometry.dispose(); old.water.geometry.dispose(); }
    const solid = new THREE.Mesh(meshChunk(v, cx, cz, false), solidMat);
    const water = new THREE.Mesh(meshChunk(v, cx, cz, true), waterMat);
    water.renderOrder = 1;
    scene.add(solid, water);
    chunks.set(key, { solid, water });
  };
  for (let cx = 0; cx < W; cx += CH) for (let cz = 0; cz < W; cz += CH) rebuild(cx, cz);
  const touch = (x: number, z: number) => {
    const cx = Math.floor(x / CH) * CH, cz = Math.floor(z / CH) * CH;
    rebuild(cx, cz);
    if (x % CH === 0 && cx > 0) rebuild(cx - CH, cz);
    if (x % CH === CH - 1 && cx + CH < W) rebuild(cx + CH, cz);
    if (z % CH === 0 && cz > 0) rebuild(cx, cz - CH);
    if (z % CH === CH - 1 && cz + CH < W) rebuild(cx, cz + CH);
  };

  for (const p of pavilions) {
    const label = makeLabel(p.project.name, p.project.tagline, blockColor(p.roof));
    label.position.set(p.x, p.labelY, p.z);
    scene.add(label);
  }
  const title = makeLabel('Kim Dongryeong', 'Inner ring: projects · Towers: work with me', '#3d6fd8');
  title.position.set(CENTER + 0.5, PLAZA_Y + 9, CENTER + 0.5);
  scene.add(title);

  // Outline of the block the player is looking at.
  const outline = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)),
    new THREE.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.6 }),
  );
  outline.visible = false;
  scene.add(outline);

  // ---- Player state ----
  const pos = new THREE.Vector3(CENTER + 0.5, PLAZA_Y + 0.01, CENTER + 13.5);
  const vel = new THREE.Vector3();
  let yaw = 0, pitch = -0.08, onGround = false, fly = false, selected = 0;
  const keys = new Set<string>();
  const HALF = 0.3, HEIGHT = 1.8, EYE = 1.62;
  let near: ShowcaseProject | null = null;

  const collides = (p: THREE.Vector3) => {
    for (let x = Math.floor(p.x - HALF); x <= Math.floor(p.x + HALF); x++)
      for (let y = Math.floor(p.y); y <= Math.floor(p.y + HEIGHT - 0.001); y++)
        for (let z = Math.floor(p.z - HALF); z <= Math.floor(p.z + HALF); z++)
          if (isSolid(v.get(x, y, z)) || !v.inside(x, 0, z)) return true;
    return false;
  };
  const moveAxis = (axis: 'x' | 'y' | 'z', amount: number) => {
    if (!amount) return false;
    const step = Math.sign(amount) * Math.min(Math.abs(amount), 0.25);
    let left = amount;
    while (Math.abs(left) > 1e-6) {
      const s = Math.abs(left) < Math.abs(step) ? left : step;
      pos[axis] += s;
      if (collides(pos)) { pos[axis] -= s; return true; }
      left -= s;
    }
    return false;
  };

  // "Playing" starts with a click. Pointer lock (mouse hidden, unlimited turning) is tried first;
  // when the browser refuses it, the world still works: drag to look, a short click breaks a block.
  let playing = false;
  const hasLock = () => document.pointerLockElement === canvas;
  const locked = () => playing;
  const setPlaying = (on: boolean) => {
    if (on === playing) return;
    playing = on;
    keys.clear();
    ui.onLockChange(on);
  };
  const enter = () => {
    setPlaying(true);
    try {
      const r = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      r?.catch?.(() => {});
    } catch { /* fall back to drag-to-look */ }
  };
  let hadLock = false;
  document.addEventListener('pointerlockchange', () => {
    if (hasLock()) hadLock = true;
    else if (hadLock) { hadLock = false; setPlaying(false); }
  });
  canvas.addEventListener('click', () => { if (!playing) enter(); });
  let drag: { x: number; y: number; moved: number; button: number } | null = null;
  document.addEventListener('mousemove', (e) => {
    if (!playing) return;
    if (!hasLock() && !(drag && drag.button === 0)) return;
    if (drag) drag.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
    yaw -= e.movementX * (hasLock() ? 0.0024 : 0.005);
    pitch = Math.max(-1.55, Math.min(1.55, pitch - e.movementY * (hasLock() ? 0.0024 : 0.005)));
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  const dir = new THREE.Vector3();
  const act = (button: number) => {
    camera.getWorldDirection(dir);
    const r = castRay(v, camera.position, dir, 6);
    if (!r) return;
    if (button === 0) {
      const [x, y, z] = r.hit;
      if (v.locked[v.idx(x, y, z)]) return;
      v.set(x, y, z, y < WATER_Y && neighboursWater(x, y, z) ? B.Water : B.Air);
      touch(x, z);
    } else if (button === 2) {
      const [x, y, z] = r.before;
      if (!v.inside(x, y, z) || isSolid(v.get(x, y, z))) return;
      v.set(x, y, z, HOTBAR[selected].block);
      if (collides(pos)) { v.set(x, y, z, B.Air); return; } // do not place a block inside the player
      touch(x, z);
    }
  };
  canvas.addEventListener('mousedown', (e) => {
    if (!playing) return;
    if (hasLock()) act(e.button);
    else drag = { x: e.clientX, y: e.clientY, moved: 0, button: e.button };
  });
  window.addEventListener('mouseup', (e) => {
    if (!drag) return;
    if (drag.moved < 6) act(drag.button);
    drag = null;
  });
  const neighboursWater = (x: number, y: number, z: number) =>
    [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => v.get(x + a, y + b, z + c) === B.Water);

  window.addEventListener('keydown', (e) => {
    if (!locked()) return;
    if (e.code === 'Escape' && !hasLock()) { setPlaying(false); return; }
    keys.add(e.code);
    if (e.code === 'Space') e.preventDefault();
    const n = Number(e.key);
    if (n >= 1 && n <= HOTBAR.length) { selected = n - 1; ui.onSelect(selected); }
    if (e.code === 'KeyF') { fly = !fly; vel.y = 0; ui.onFly(fly); }
    if (e.code === 'KeyE' && near) { if (hasLock()) document.exitPointerLock(); location.href = near.href; }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('wheel', (e) => {
    if (!locked()) return;
    e.preventDefault();
    selected = (selected + (e.deltaY > 0 ? 1 : HOTBAR.length - 1)) % HOTBAR.length;
    ui.onSelect(selected);
  }, { passive: false });

  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  let last = performance.now();
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), wish = new THREE.Vector3();
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (locked()) {
      fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      right.set(Math.cos(yaw), 0, -Math.sin(yaw));
      wish.set(0, 0, 0);
      if (keys.has('KeyW') || keys.has('ArrowUp')) wish.add(fwd);
      if (keys.has('KeyS') || keys.has('ArrowDown')) wish.sub(fwd);
      if (keys.has('KeyD') || keys.has('ArrowRight')) wish.add(right);
      if (keys.has('KeyA') || keys.has('ArrowLeft')) wish.sub(right);
      if (wish.lengthSq()) wish.normalize();
      const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 7.5 : 4.5) * (fly ? 1.8 : 1);
      vel.x = wish.x * speed;
      vel.z = wish.z * speed;
      if (fly) {
        vel.y = (keys.has('Space') ? 6 : 0) - (keys.has('KeyC') || keys.has('ControlLeft') ? 6 : 0);
      } else {
        vel.y -= 24 * dt;
        if (keys.has('Space') && onGround) vel.y = 8.2;
      }
      const inWater = v.get(Math.floor(pos.x), Math.floor(pos.y + 0.5), Math.floor(pos.z)) === B.Water;
      if (inWater && !fly) { vel.multiplyScalar(0.6); if (keys.has('Space')) vel.y = 3; }
      moveAxis('x', vel.x * dt);
      moveAxis('z', vel.z * dt);
      const hitY = moveAxis('y', vel.y * dt);
      onGround = hitY && vel.y < 0;
      if (hitY) vel.y = 0;
      if (pos.y < -10) { pos.set(CENTER + 0.5, PLAZA_Y + 0.01, CENTER + 13.5); vel.set(0, 0, 0); }
    }
    camera.position.set(pos.x, pos.y + EYE, pos.z);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');

    camera.getWorldDirection(dir);
    const r = locked() ? castRay(v, camera.position, dir, 6) : null;
    outline.visible = !!r;
    if (r) outline.position.set(r.hit[0] + 0.5, r.hit[1] + 0.5, r.hit[2] + 0.5);

    let best: ShowcaseProject | null = null, bestD = 4.2;
    for (const p of pavilions) {
      const d = Math.hypot(p.x - pos.x, p.z - pos.z);
      if (d < bestD && pos.y < PLAZA_Y + 4) { best = p.project; bestD = d; }
    }
    if (best !== near) { near = best; ui.onNear(near); }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return { enter };
}
