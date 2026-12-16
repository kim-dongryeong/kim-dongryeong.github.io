// 3D model of the same plan: extruded walls with openings, per-room floors, furniture blocks,
// an orbit "dollhouse" camera, a first-person walk mode and a guided camera tour.
import {
  BoxGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight, IcosahedronGeometry,
  MathUtils, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, Object3D, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster, Scene, ShadowMaterial, Vector2, Vector3,
  WebGLRenderer, type Material, type Texture,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PLAN, TOUR, WALL_H, type Furniture } from './plan';
import { blockingSegments, distToSegment, doorFrame, span, wallFrame, wallPieces, DOOR_HEAD, SLIDE_HEAD } from './geom';
import { floorTextures, TILE_M } from './textures';

const CX = PLAN.width / 2, CZ = PLAN.depth / 2;
/** plan (x, y) → world (x, z) */
const wx = (x: number) => x - CX;
const wz = (y: number) => y - CZ;
const EYE = 1.55;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export type Mode = 'orbit' | 'walk' | 'tour';

export interface Plan3DCallbacks {
  onHover(id: string | null): void;
  onSelect(id: string | null): void;
  onTourStep(i: number, text: string, room: string): void;
  onTourEnd(): void;
  onPose(x: number, y: number, yaw: number): void;
}

export function createPlan3D(container: HTMLElement, canvas: HTMLCanvasElement, labelsEl: HTMLElement, cb: Plan3DCallbacks) {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor('#e9edf0');

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;

  const camera = new PerspectiveCamera(40, 1, 0.05, 200);
  camera.rotation.order = 'YXZ';

  const hemi = new HemisphereLight('#ffffff', '#cbbfae', 1.35);
  scene.add(hemi);
  const sun = new DirectionalLight('#fff3e0', 2.1);
  sun.position.set(-6, 12, 9); // from the south-west, like an afternoon sun
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const ground = new Mesh(new PlaneGeometry(80, 80), new ShadowMaterial({ opacity: 0.14 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.16;
  ground.receiveShadow = true;
  scene.add(ground);

  // ------------------------------------------------------------------ floors
  const tex = floorTextures();
  const floorGroup = new Group();
  scene.add(floorGroup);
  interface FloorRec { id: string; mesh: Mesh; finish: MeshStandardMaterial; zone: MeshStandardMaterial; fixed: string | null; w: number; d: number }
  const floors: FloorRec[] = [];
  const texCache = new Map<string, Texture>();
  const texFor = (key: string, w: number, d: number) => {
    const ck = `${key}:${w}x${d}`;
    if (texCache.has(ck)) return texCache.get(ck)!;
    const t = tex[key].clone();
    texCache.set(ck, t);
    t.repeat.set(w / TILE_M, d / TILE_M);
    t.needsUpdate = true;
    return t;
  };
  for (const r of PLAN.rooms) {
    const level = r.id === 'entry' ? -0.06 : r.id === 'balcony' ? -0.05 : 0;
    const geo = new BoxGeometry(r.w, 0.14, r.d);
    const fixed = r.floor === 'main' ? null : r.floor === 'tile' ? 'wet' : 'stone';
    const finish = new MeshStandardMaterial({ map: texFor(fixed ?? 'oak', r.w, r.d), roughness: fixed ? 0.45 : 0.6, metalness: 0 });
    const zone = new MeshStandardMaterial({ color: new Color(r.color), roughness: 0.85 });
    const side = new MeshStandardMaterial({ color: '#cfc8bd', roughness: 0.9 });
    // BoxGeometry face order: +x, -x, +y (top), -y, +z, -z
    const mesh = new Mesh(geo, [side, side, finish, side, side, side]);
    mesh.position.set(wx(r.x + r.w / 2), level - 0.07, wz(r.y + r.d / 2));
    mesh.receiveShadow = true;
    mesh.userData.room = r.id;
    floorGroup.add(mesh);
    floors.push({ id: r.id, mesh, finish, zone, fixed, w: r.w, d: r.d });
  }

  // ------------------------------------------------------------------ walls
  const wallGroup = new Group();
  scene.add(wallGroup);
  const wallMat = new MeshStandardMaterial({ color: '#f4f2ee', roughness: 0.92 });
  const capMat = new MeshStandardMaterial({ color: '#3a3d42', roughness: 0.8 });
  const wallMats = [wallMat, wallMat, capMat, wallMat, wallMat, wallMat];
  const frameMat = new MeshStandardMaterial({ color: '#43464c', roughness: 0.5, metalness: 0.4 });
  const glassMat = new MeshPhysicalMaterial({ color: '#cfe3ee', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, side: DoubleSide, depthWrite: false });
  const doorMat = new MeshStandardMaterial({ color: '#e8e2d8', roughness: 0.6 });
  const handleMat = new MeshStandardMaterial({ color: '#b9bcc0', roughness: 0.25, metalness: 1 });

  /** A box aligned to a wall: along-wall range [a, b], heights [y0, y1], thickness t, centred on the wall line. */
  const wallBox = (wall: (typeof PLAN.walls)[number], a: number, b: number, y0: number, y1: number, t: number, mat: Material | Material[], off = 0) => {
    const f = wallFrame(wall);
    const len = b - a;
    const m = new Mesh(new BoxGeometry(len, y1 - y0, t), mat);
    const mid = (a + b) / 2;
    m.position.set(wx(wall.x1 + f.ux * mid + f.nx * off), (y0 + y1) / 2, wz(wall.y1 + f.uy * mid + f.ny * off));
    m.rotation.y = -Math.atan2(f.uy, f.ux);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  for (const w of PLAN.walls) {
    for (const p of wallPieces(w)) {
      const a = p.a - (p.ext0 ? w.t / 2 : 0), b = p.b + (p.ext1 ? w.t / 2 : 0);
      wallGroup.add(wallBox(w, a, b, p.y0, p.y1, w.t, wallMats));
    }
    for (const o of w.openings ?? []) {
      const [a, b] = span(o);
      if (o.type === 'window' || o.type === 'slide') {
        const y0 = o.type === 'window' ? o.sill ?? 0 : 0;
        const y1 = o.type === 'window' ? o.head ?? 2.1 : SLIDE_HEAD;
        const fr = 0.05;
        wallGroup.add(wallBox(w, a, b, y0, y0 + fr, w.t * 0.6, frameMat));
        wallGroup.add(wallBox(w, a, b, y1 - fr, y1, w.t * 0.6, frameMat));
        wallGroup.add(wallBox(w, a, a + fr, y0, y1, w.t * 0.6, frameMat));
        wallGroup.add(wallBox(w, b - fr, b, y0, y1, w.t * 0.6, frameMat));
        const panes = Math.max(2, Math.round((b - a) / 1.3));
        for (let i = 1; i < panes; i++) {
          const m = a + ((b - a) * i) / panes;
          wallGroup.add(wallBox(w, m - 0.025, m + 0.025, y0, y1, w.t * 0.5, frameMat));
        }
        const g = wallBox(w, a + fr, b - fr, y0 + fr, y1 - fr, 0.012, glassMat);
        g.castShadow = false;
        wallGroup.add(g);
      } else if (o.type === 'door') {
        const d = doorFrame(w, o);
        const pivot = new Object3D();
        pivot.position.set(wx(d.hx), 0, wz(d.hy));
        // open the leaf 72° from the closed direction toward the swing side
        const closed = Math.atan2(d.cy, d.cx), open = Math.atan2(d.sy, d.sx);
        let diff = open - closed;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const ang = closed + diff * (o.open ?? 0.8);
        pivot.rotation.y = -ang;
        const leafW = o.width - 0.04;
        const leaf = new Mesh(new BoxGeometry(leafW, DOOR_HEAD - 0.02, 0.04), doorMat);
        leaf.position.set(leafW / 2 + 0.02, (DOOR_HEAD - 0.02) / 2, 0);
        leaf.castShadow = true;
        const knob = new Mesh(new CylinderGeometry(0.025, 0.025, 0.12, 12), handleMat);
        knob.rotation.x = Math.PI / 2;
        knob.position.set(leafW - 0.06, 1.0, 0);
        pivot.add(leaf, knob);
        wallGroup.add(pivot);
      }
    }
  }

  // ------------------------------------------------------------------ ceilings (walk mode only)
  const ceilGroup = new Group();
  const ceilMat = new MeshStandardMaterial({ color: '#fbfaf8', roughness: 0.95, side: DoubleSide });
  for (const r of PLAN.rooms) {
    const c = new Mesh(new PlaneGeometry(r.w, r.d), ceilMat);
    c.rotation.x = Math.PI / 2;
    c.position.set(wx(r.x + r.w / 2), WALL_H, wz(r.y + r.d / 2));
    ceilGroup.add(c);
  }
  ceilGroup.visible = false;
  scene.add(ceilGroup);

  // ------------------------------------------------------------------ furniture
  const furnGroup = new Group();
  scene.add(furnGroup);
  const matCache = new Map<string, MeshStandardMaterial>();
  const mat = (c: string, rough = 0.75) => {
    const k = c + rough;
    if (!matCache.has(k)) matCache.set(k, new MeshStandardMaterial({ color: c, roughness: rough }));
    return matCache.get(k)!;
  };
  const box = (parent: Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: Material) => {
    const b = new Mesh(new BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    b.castShadow = true; b.receiveShadow = true;
    parent.add(b);
    return b;
  };
  const shade = (hex: string, k: number) => '#' + new Color(hex).multiplyScalar(k).getHexString();

  function buildFurniture(f: Furniture) {
    const g = new Group();
    // local frame: width along x, depth along z, front facing +z; rotated afterwards by facing
    const turn = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 }[f.facing ?? 's'];
    const swap = f.facing === 'e' || f.facing === 'w';
    const W = swap ? f.d : f.w, Dp = swap ? f.w : f.d;
    const m = mat(f.color);
    switch (f.kind) {
      case 'bed': {
        box(g, W, 0.28, Dp, 0, 0.14, 0, mat('#8f7158', 0.7));
        box(g, W - 0.06, 0.2, Dp - 0.1, 0, 0.38, 0.03, mat('#fbfaf7', 0.9));
        box(g, W + 0.02, 0.07, Dp * 0.62, 0, 0.5, Dp * 0.19 + 0.01, mat(f.color, 0.95));
        const pillows = W > 1.2 ? 2 : 1;
        for (let i = 0; i < pillows; i++) box(g, W / pillows - 0.16, 0.12, 0.34, -W / 2 + (W / pillows) * (i + 0.5), 0.53, -Dp / 2 + 0.26, mat('#ffffff', 0.95));
        box(g, W, 0.95, 0.07, 0, 0.475, -Dp / 2 - 0.0, mat('#7a5f49', 0.6));
        break;
      }
      case 'sofa': {
        box(g, W, 0.42, Dp, 0, 0.21, 0, m);
        box(g, W, 0.42, 0.22, 0, 0.63, -Dp / 2 + 0.11, m);
        box(g, 0.2, 0.24, Dp, -W / 2 + 0.1, 0.54, 0, m);
        box(g, 0.2, 0.24, Dp, W / 2 - 0.1, 0.54, 0, m);
        const n = Math.max(2, Math.round(W / 0.8));
        for (let i = 0; i < n; i++) box(g, (W - 0.44) / n - 0.03, 0.1, Dp - 0.28, -W / 2 + 0.22 + ((W - 0.44) / n) * (i + 0.5), 0.47, 0.1, mat(shade(f.color, 1.08), 0.9));
        break;
      }
      case 'table': {
        box(g, W, 0.04, Dp, 0, f.h - 0.02, 0, mat(f.color, 0.55));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.05, f.h - 0.04, 0.05, sx * (W / 2 - 0.06), (f.h - 0.04) / 2, sz * (Dp / 2 - 0.06), mat('#3c3a38', 0.5));
        break;
      }
      case 'chair': {
        box(g, W, 0.04, Dp, 0, f.h, 0, m);
        box(g, W, 0.42, 0.04, 0, f.h + 0.21, -Dp / 2 + 0.02, m);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.03, f.h, 0.03, sx * (W / 2 - 0.04), f.h / 2, sz * (Dp / 2 - 0.04), mat('#2e2f31', 0.5));
        break;
      }
      case 'counter': {
        box(g, W, f.h - 0.1, Dp - 0.04, 0, (f.h - 0.1) / 2 + 0.1, 0.0, m);
        box(g, W - 0.04, 0.1, Dp - 0.1, 0, 0.05, -0.03, mat('#5a5651', 0.8));
        box(g, W + 0.02, 0.03, Dp + 0.02, 0, f.h + 0.015, 0, mat('#c9c4bd', 0.35));
        break;
      }
      case 'wardrobe': {
        box(g, W, f.h, Dp, 0, f.h / 2, 0, m);
        const n = Math.max(1, Math.round(W / 0.5));
        for (let i = 1; i < n; i++) box(g, 0.01, f.h - 0.1, 0.01, -W / 2 + (W / n) * i, f.h / 2, Dp / 2 + 0.002, mat(shade(f.color, 0.75)));
        break;
      }
      case 'tv': {
        box(g, W, 0.4, Dp, 0, 0.2, 0, mat('#ece6dc', 0.6));
        box(g, W * 0.85, 0.75, 0.04, 0, 0.88, -Dp / 2 + 0.12, mat('#151618', 0.3));
        break;
      }
      case 'rug':
        box(g, W, 0.012, Dp, 0, 0.006, 0, mat(f.color, 1));
        break;
      case 'plant': {
        const pot = new Mesh(new CylinderGeometry(W * 0.36, W * 0.28, f.h * 0.3, 20), mat('#d8cfc4', 0.7));
        pot.position.y = f.h * 0.15; pot.castShadow = true; g.add(pot);
        const leaves = new Mesh(new IcosahedronGeometry(W * 0.55, 0), mat(f.color, 0.8));
        leaves.position.y = f.h * 0.6; leaves.scale.y = (f.h * 0.75) / (W * 1.1); leaves.castShadow = true;
        g.add(leaves);
        break;
      }
      case 'toilet': {
        box(g, W * 0.9, 0.42, Dp * 0.62, 0, 0.21, 0.08, m);
        box(g, W, 0.36, 0.18, 0, 0.6, -Dp / 2 + 0.09, m);
        break;
      }
      case 'sink': {
        box(g, W, f.h - 0.05, Dp, 0, (f.h - 0.05) / 2, 0, mat('#bda88f', 0.6));
        box(g, W, 0.05, Dp, 0, f.h - 0.025, 0, m);
        box(g, W * 0.9, 0.7, 0.02, 0, f.h + 0.55, -Dp / 2 + 0.01, mat('#dfe9ee', 0.1));
        break;
      }
      case 'tub': {
        box(g, W, f.h, Dp, 0, f.h / 2, 0, m);
        box(g, W - 0.14, 0.02, Dp - 0.14, 0, f.h - 0.03, 0, mat('#cfe3ea', 0.2));
        break;
      }
      default:
        box(g, W, f.h, Dp, 0, f.h / 2, 0, m);
    }
    g.rotation.y = turn;
    g.position.set(wx(f.x + f.w / 2), 0, wz(f.y + f.d / 2));
    return g;
  }
  for (const f of PLAN.furniture) furnGroup.add(buildFurniture(f));

  // ------------------------------------------------------------------ labels
  const labelEls = PLAN.rooms.map((r) => {
    const d = document.createElement('div');
    d.className = 'label3d';
    d.dataset.id = r.id;
    d.innerHTML = `<b>${r.name}</b><span>${(r.w * r.d).toFixed(1)}㎡</span>`;
    labelsEl.appendChild(d);
    return { el: d, pos: new Vector3(wx(r.x + r.w / 2), 0.15, wz(r.y + r.d / 2)) };
  });

  // ------------------------------------------------------------------ controls
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 5;
  controls.maxDistance = 30;
  controls.maxPolarAngle = MathUtils.degToRad(78);
  controls.target.set(0, 0, 0.3);
  controls.screenSpacePanning = false;
  const ORBIT_HOME = new Vector3(-6.5, 12.5, 11.5);
  camera.position.copy(ORBIT_HOME);
  controls.update();

  let mode: Mode = 'orbit';
  let wallScale = 1, wallScaleTarget = 1, cutaway = false;
  let yaw = 0, pitch = 0;
  const pos = new Vector3();
  let glide: { from: Vector3; to: Vector3; fromYaw: number; toYaw: number; fromPitch: number; toPitch: number; t0: number; dur: number; done?: () => void } | null = null;
  let tourIndex = -1, tourTimer = 0, tourPaused = false, resumeAt = 0;
  const blockers = blockingSegments(PLAN.walls);

  function lookAngles(from: Vector3, to: Vector3) {
    const dx = to.x - from.x, dz = to.z - from.z, dy = to.y - from.y;
    return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
  }
  function shortestYaw(from: number, to: number) {
    let d = to - from;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return from + d;
  }
  function glideTo(to: Vector3, toYaw: number, toPitch: number, dur: number, done?: () => void) {
    glide = { from: pos.clone(), to, fromYaw: yaw, toYaw: shortestYaw(yaw, toYaw), fromPitch: pitch, toPitch, t0: performance.now(), dur: reduceMotion ? 1 : dur, done };
  }

  function setMode(m: Mode) {
    const prev = mode;
    mode = m;
    controls.enabled = m === 'orbit';
    ceilGroup.visible = m !== 'orbit';
    labelsEl.classList.toggle('hidden', m !== 'orbit');
    wallScaleTarget = m === 'orbit' && cutaway ? 0.42 : 1;
    if (m === 'orbit') {
      clearTimeout(tourTimer);
      tourIndex = -1;
      glide = null;
      camera.position.copy(ORBIT_HOME);
      controls.target.set(0, 0, 0.3);
      camera.fov = 40; camera.updateProjectionMatrix();
      controls.update();
    } else {
      camera.fov = 68; camera.updateProjectionMatrix();
      if (prev === 'orbit') {
        const s = TOUR[0];
        resumeAt = 0;
        pos.set(wx(s.from[0]), EYE, wz(s.from[1]));
        const a = lookAngles(pos, new Vector3(wx(s.look[0]), 1.3, wz(s.look[1])));
        yaw = a.yaw; pitch = a.pitch;
      }
      if (m === 'tour') startTour(); else { clearTimeout(tourTimer); tourIndex = -1; }
    }
  }

  function startTour() {
    tourPaused = false;
    goTourStep(resumeAt);
  }
  function stepTour(delta: number) {
    resumeAt = MathUtils.clamp((tourIndex >= 0 ? tourIndex : resumeAt) + delta, 0, TOUR.length - 1);
    if (mode === 'tour') goTourStep(resumeAt); else setMode('tour');
  }
  function goTourStep(i: number) {
    clearTimeout(tourTimer);
    if (i >= TOUR.length) { resumeAt = 0; cb.onTourEnd(); return; }
    tourIndex = i;
    resumeAt = i;
    const s = TOUR[i];
    const to = new Vector3(wx(s.from[0]), EYE, wz(s.from[1]));
    const a = lookAngles(to, new Vector3(wx(s.look[0]), 1.25, wz(s.look[1])));
    cb.onTourStep(i, s.text, s.room);
    const dist = pos.distanceTo(to);
    glideTo(to, a.yaw, a.pitch, Math.max(1600, dist * 700), () => {
      if (mode === 'tour' && !tourPaused) tourTimer = window.setTimeout(() => goTourStep(i + 1), 3200);
    });
  }

  // walk-mode input: drag to look, tap the floor to move there, WASD / arrow keys to walk
  const ray = new Raycaster();
  const ndc = new Vector2();
  let drag: { x: number; y: number; t: number; moved: boolean; id: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (mode === 'orbit') return;
    drag = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (mode === 'orbit') { hoverAt(e); return; }
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 5) {
      drag.moved = true;
      if (mode === 'tour') pauseTour();
    }
    if (drag.moved) {
      yaw += dx * 0.0042; pitch = MathUtils.clamp(pitch + dy * 0.0035, -0.9, 0.7);
      drag.x = e.clientX; drag.y = e.clientY;
      glide = null;
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (mode === 'orbit') { clickAt(e); return; }
    if (!drag) return;
    const tap = !drag.moved && performance.now() - drag.t < 500;
    drag = null;
    if (!tap) return;
    const hit = pick(e);
    if (hit) {
      if (mode === 'tour') pauseTour();
      const r = PLAN.rooms.find((x) => x.id === hit.room)!;
      const tx = MathUtils.clamp(hit.point.x, wx(r.x + 0.3), wx(r.x + r.w - 0.3));
      const tz = MathUtils.clamp(hit.point.z, wz(r.y + 0.3), wz(r.y + r.d - 0.3));
      const to = new Vector3(tx, EYE, tz);
      const a = lookAngles(pos, to);
      const d = pos.distanceTo(to);
      glideTo(to, d > 0.6 ? a.yaw : yaw, pitch * 0.5, Math.min(2200, 450 + d * 380));
      cb.onSelect(hit.room);
    }
  });
  canvas.addEventListener('pointerleave', () => { if (mode === 'orbit') { hovered = null; cb.onHover(null); } });

  const keys = new Set<string>();
  addEventListener('keydown', (e) => {
    if (mode === 'orbit' || (e.target as HTMLElement)?.closest?.('input, textarea')) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      keys.add(e.code);
      e.preventDefault();
      if (mode === 'tour') pauseTour();
      glide = null;
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  function pauseTour() {
    if (mode !== 'tour') return;
    tourPaused = true;
    clearTimeout(tourTimer);
    glide = null;
    setMode('walk');
    cb.onTourEnd();
  }

  function canStand(x: number, z: number) {
    const px = x + CX, py = z + CZ;
    if (px < 0.15 || py < 0.15 || px > PLAN.width - 0.15 || py > PLAN.depth - 0.15) return false;
    for (const s of blockers) if (distToSegment(px, py, s.ax, s.ay, s.bx, s.by) < s.t / 2 + 0.22) return false;
    return true;
  }

  function pick(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects([...floorGroup.children, ...wallGroup.children, ...furnGroup.children], true);
    const h = hits[0];
    if (!h || !h.object.userData.room) return null;
    return { room: h.object.userData.room as string, point: h.point };
  }
  let hovered: string | null = null;
  let downAt: { x: number; y: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
  function hoverAt(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const id = pick(e)?.room ?? null;
    if (id !== hovered) { hovered = id; cb.onHover(id); }
  }
  function clickAt(e: PointerEvent) {
    if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return;
    cb.onSelect(pick(e)?.room ?? null);
  }

  // ------------------------------------------------------------------ public setters
  let zoneMode = false, active: string | null = null, floorId = 'oak';
  function applyFloors() {
    for (const f of floors) {
      if (!f.fixed) {
        const t = texFor(floorId, f.w, f.d);
        if (f.finish.map !== t) { f.finish.map = t; f.finish.needsUpdate = true; }
        f.finish.roughness = floorId === 'tile' ? 0.35 : 0.6;
      }
      const top = zoneMode ? f.zone : f.finish;
      (f.mesh.material as Material[])[2] = top;
      const on = f.id === active;
      for (const m of [f.finish, f.zone]) { m.emissive.set(on ? '#ffb347' : '#000000'); m.emissiveIntensity = on ? 0.28 : 0; }
    }
  }

  function setFloor(id: string) { floorId = id; applyFloors(); }
  function setWallColor(hex: string) { wallColorTarget.set(hex); }
  function setZoneMode(on: boolean) { zoneMode = on; applyFloors(); }
  function setCutaway(on: boolean) { cutaway = on; if (mode === 'orbit') wallScaleTarget = on ? 0.42 : 1; }
  function setActive(id: string | null) {
    active = id;
    applyFloors();
    labelEls.forEach((l) => l.el.classList.toggle('hot', l.el.dataset.id === id));
  }
  function focusRoom(id: string) {
    if (mode !== 'orbit') {
      const r = PLAN.rooms.find((x) => x.id === id)!;
      const to = new Vector3(wx(r.x + r.w / 2), EYE, wz(r.y + r.d / 2));
      if (!canStand(to.x, to.z)) to.x += 0.4;
      glideTo(to, yaw, 0, 1400);
    }
  }
  const wallColorTarget = new Color('#f4f2ee');

  // ------------------------------------------------------------------ loop
  let W = 1, H = 1, running = false, last = performance.now();
  const resize = () => {
    W = container.clientWidth; H = container.clientHeight;
    if (!W || !H) return;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(container);
  resize();

  const tmp = new Vector3();
  function frame(now: number) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const k = 1 - Math.exp(-dt * 6);
    wallScale += (wallScaleTarget - wallScale) * (reduceMotion ? 1 : k);
    wallGroup.scale.y = wallScale;
    wallMat.color.lerp(wallColorTarget, k);

    if (mode === 'orbit') {
      controls.update();
    } else {
      if (glide) {
        const t = Math.min(1, (now - glide.t0) / glide.dur);
        const e = ease(t);
        pos.lerpVectors(glide.from, glide.to, e);
        yaw = glide.fromYaw + (glide.toYaw - glide.fromYaw) * e;
        pitch = glide.fromPitch + (glide.toPitch - glide.fromPitch) * e;
        if (t >= 1) { const d = glide.done; glide = null; d?.(); }
      }
      if (keys.size) {
        const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
        const strafe = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
        const turn = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0);
        yaw += turn * dt * 1.8;
        const sp = 1.7 * dt;
        const dx = (-Math.sin(yaw) * fwd + Math.cos(yaw) * strafe) * sp;
        const dz = (-Math.cos(yaw) * fwd - Math.sin(yaw) * strafe) * sp;
        if (canStand(pos.x + dx, pos.z)) pos.x += dx;
        if (canStand(pos.x, pos.z + dz)) pos.z += dz;
      }
      camera.position.copy(pos);
      camera.rotation.set(pitch, yaw, 0);
      cb.onPose(pos.x + CX, pos.z + CZ, yaw);
    }
    renderer.render(scene, camera);

    if (mode === 'orbit') {
      for (const l of labelEls) {
        tmp.copy(l.pos).project(camera);
        l.el.style.transform = `translate(-50%, -50%) translate(${(tmp.x * 0.5 + 0.5) * W}px, ${(-tmp.y * 0.5 + 0.5) * H}px)`;
      }
    }
    requestAnimationFrame(frame);
  }

  return {
    start() { if (running) return; running = true; last = performance.now(); resize(); requestAnimationFrame(frame); },
    stop() { running = false; },
    setMode, setFloor, setWallColor, setZoneMode, setCutaway, setActive, focusRoom,
    tourNext() { stepTour(1); },
    tourPrev() { stepTour(-1); },
    resetOrbit() {
      camera.position.copy(ORBIT_HOME); controls.target.set(0, 0, 0.3); controls.update();
    },
    get mode() { return mode; },
  };
}
