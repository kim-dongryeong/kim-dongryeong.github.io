// 바람 팽이 (Breeze Top) — small three.js game.
// A spinning top rolls across floating grass islands at sunset. Its spin is both its life and its clock:
// collect every seed to open the gate, hop gaps, bounce off mushrooms, dodge windmill arms.
// All physics (rolling, hop, collisions with bumpers and rotating arms) is hand-written below.

import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color,
  ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Fog, Group, HemisphereLight, IcosahedronGeometry,
  InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Object3D,
  OctahedronGeometry, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Points, RepeatWrapping, Scene,
  ShaderMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3, WebGLRenderer, ACESFilmicToneMapping,
} from 'three';
import { Synth, penta } from './audio';
import { LEVELS, makeEndless, type LevelDef } from './levels';

const BEST_KEY = 'kdr-demo-breezetop-best';
const T = 2; // tile size
const TOP_R = 0.45;
const STEP = 1 / 120;
const G = 30;

type State = 'title' | 'howto' | 'play' | 'paused' | 'clear' | 'topple' | 'over';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;

interface Tile { c: number; r: number; ch: string; x: number; z: number; crumble?: Crumble }
interface Crumble { state: 0 | 1 | 2 | 3; t: number; mesh: Group; x: number; z: number }
interface Bumper { x: number; z: number; r: number; squash: number; mesh: Group }
interface Rotor { x: number; z: number; ang: number; w: number; len: number; mesh: Group }
interface Pickup { x: number; z: number; mesh: Object3D; taken: boolean; kind: 'seed' | 'crystal'; t: number }
interface Boost { x: number; z: number; dx: number; dz: number }

export function startGame() {
  const canvas = $<HTMLCanvasElement>('bt-canvas');
  const synth = new Synth('kdr-demo-breezetop-mute');

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    $('bt-nogl').hidden = false;
    $('bt-title').hidden = true;
    return;
  }
  const mobile = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.75 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const SKY_MID = new Color('#f6b7b9');
  scene.fog = new Fog(SKY_MID.clone(), 38, 120);
  const camera = new PerspectiveCamera(55, 1, 0.1, 500);

  // ---------- sky dome (gradient shader) ----------
  const sky = new Mesh(
    new SphereGeometry(300, 32, 16),
    new ShaderMaterial({
      side: BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new Color('#6f7fd0') }, mid: { value: SKY_MID }, bot: { value: new Color('#ffd9a8') }, sun: { value: new Vector3(0.5, 0.18, -1).normalize() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 sun; varying vec3 vP;
        void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.55, h)) : mix(mid, bot, smoothstep(0.0, -0.4, h));
        float s = max(dot(vP, sun), 0.0); c += vec3(1.0, 0.85, 0.6) * (pow(s, 60.0) * 1.2 + pow(s, 6.0) * 0.18);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -1;
  scene.add(sky);

  // ---------- lights ----------
  const hemi = new HemisphereLight('#ffe6f0', '#7a72b8', 1.05);
  scene.add(hemi);
  const sunLight = new DirectionalLight('#ffe9cc', 2.4);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  const sc = sunLight.shadow.camera;
  sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 60;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight, sunLight.target);

  // ---------- shared materials / geometries ----------
  const mat = {
    grass: new MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }),
    soil: new MeshStandardMaterial({ color: '#ffffff', roughness: 1 }),
    rock: new MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true }),
    sand: new MeshStandardMaterial({ color: '#efcf91', roughness: 0.95 }),
    sandSide: new MeshStandardMaterial({ color: '#c79b6b', roughness: 1 }),
    stem: new MeshStandardMaterial({ color: '#fff3dc', roughness: 0.7 }),
    cap: new MeshStandardMaterial({ color: '#ff6f7d', roughness: 0.45 }),
    dots: new MeshStandardMaterial({ color: '#fff7ea', roughness: 0.6 }),
    wood: new MeshStandardMaterial({ color: '#b77d55', roughness: 0.8 }),
    teal: new MeshStandardMaterial({ color: '#3fbfae', roughness: 0.5 }),
    seed: new MeshStandardMaterial({ color: '#ffe9a0', emissive: '#ffb627', emissiveIntensity: 1.4, roughness: 0.3, flatShading: true }),
    crystal: new MeshStandardMaterial({ color: '#b9fff6', emissive: '#29d6d0', emissiveIntensity: 1.2, roughness: 0.15, flatShading: true }),
    gate: new MeshStandardMaterial({ color: '#8d86b8', emissive: '#000000', roughness: 0.4, metalness: 0.3 }),
    tuft: new MeshStandardMaterial({ color: '#ffffff', roughness: 1 }),
    cloud: new MeshLambertMaterial({ color: '#fff4f2', emissive: '#ffcfd4', emissiveIntensity: 0.25 }),
  };
  const geo = {
    top: new BoxGeometry(T * 0.98, 0.35, T * 0.98),
    side: new BoxGeometry(T * 0.94, 1.1, T * 0.94),
    cone: new ConeGeometry(1, 1, 6),
    tuft: new ConeGeometry(0.07, 0.38, 4),
    seed: new IcosahedronGeometry(0.26, 0),
    crystal: new OctahedronGeometry(0.34, 0),
    cloud: new SphereGeometry(1, 12, 8),
  };
  geo.top.translate(0, -0.175, 0);
  geo.side.translate(0, -0.9, 0);
  geo.cone.rotateX(Math.PI);
  geo.cone.translate(0, -0.5, 0);
  geo.tuft.translate(0, 0.19, 0);

  // glow sprite texture used by halos and particles
  const glowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.3, 'rgba(255,255,255,0.5)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  })();
  const haloMat = (color: string, opacity = 0.8) => new MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity, depthWrite: false, blending: AdditiveBlending });
  const haloGeo = new PlaneGeometry(1, 1);

  // boost pad texture: scrolling chevrons
  const boostTex = (() => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffb04a';
    g.fillRect(0, 0, 64, 128);
    g.fillStyle = '#fff4d6';
    for (let i = 0; i < 2; i++) {
      const y = i * 64 + 14;
      g.beginPath(); g.moveTo(8, y + 28); g.lineTo(32, y + 4); g.lineTo(56, y + 28); g.lineTo(56, y + 42); g.lineTo(32, y + 18); g.lineTo(8, y + 42); g.closePath(); g.fill();
    }
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    return t;
  })();
  const boostMat = new MeshStandardMaterial({ map: boostTex, emissive: '#ff8a2a', emissiveMap: boostTex, emissiveIntensity: 0.6, roughness: 0.6 });

  // ---------- the spinning top ----------
  const topTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const g = c.getContext('2d')!;
    const cols = ['#ff6f7d', '#fff1d6', '#3fbfae', '#fff1d6'];
    for (let i = -8; i < 24; i++) {
      g.fillStyle = cols[((i % 4) + 4) % 4];
      g.beginPath();
      g.moveTo(i * 16, 0); g.lineTo(i * 16 + 16, 0); g.lineTo(i * 16 + 16 + 48, 128); g.lineTo(i * 16 + 48, 128);
      g.closePath(); g.fill();
    }
    g.fillStyle = 'rgba(80,40,60,0.35)';
    g.fillRect(0, 60, 256, 6);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  })();
  const topGroup = new Group();       // position in world
  const tiltGroup = new Group();      // wobble and lean
  const spinGroup = new Group();      // spin around its own axis
  topGroup.add(tiltGroup);
  tiltGroup.add(spinGroup);
  {
    const pts = [
      new Vector2(0.0, 0.0), new Vector2(0.06, 0.04), new Vector2(0.2, 0.18), new Vector2(0.42, 0.38),
      new Vector2(0.52, 0.52), new Vector2(0.54, 0.6), new Vector2(0.46, 0.72), new Vector2(0.24, 0.8), new Vector2(0.1, 0.82),
    ];
    const body = new Mesh(new LatheGeometry(pts, 32), new MeshStandardMaterial({ map: topTex, roughness: 0.35, metalness: 0.05 }));
    body.castShadow = true;
    spinGroup.add(body);
    const knob = new Mesh(new CylinderGeometry(0.07, 0.09, 0.34, 12), new MeshStandardMaterial({ color: '#5b3d6b', roughness: 0.4 }));
    knob.position.y = 0.96;
    knob.castShadow = true;
    spinGroup.add(knob);
    const ball = new Mesh(new SphereGeometry(0.1, 12, 8), mat.cap);
    ball.position.y = 1.14;
    spinGroup.add(ball);
  }
  const shadowBlob = new Mesh(new CircleGeometry(0.5, 20), new MeshBasicMaterial({ color: '#3a2850', transparent: true, opacity: 0.0, depthWrite: false }));
  shadowBlob.rotation.x = -Math.PI / 2;
  scene.add(topGroup, shadowBlob);

  // ---------- particles (custom additive point sprites) ----------
  const PN = 700;
  const pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), pSize = new Float32Array(PN), pAlpha = new Float32Array(PN);
  const pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN), pMax = new Float32Array(PN), pGrav = new Float32Array(PN);
  const pGeo = new BufferGeometry();
  pGeo.setAttribute('position', new BufferAttribute(pPos, 3));
  pGeo.setAttribute('pcolor', new BufferAttribute(pCol, 3));
  pGeo.setAttribute('size', new BufferAttribute(pSize, 1));
  pGeo.setAttribute('alpha', new BufferAttribute(pAlpha, 1));
  const pMat = new ShaderMaterial({
    uniforms: { uScale: { value: 400 } },
    vertexShader: `attribute vec3 pcolor; attribute float size; attribute float alpha; uniform float uScale; varying vec3 vC; varying float vA;
      void main(){ vC = pcolor; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard;
      float a = smoothstep(0.5, 0.0, r); gl_FragColor = vec4(vC * (0.6 + a), a * vA);
      #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  const points = new Points(pGeo, pMat);
  points.frustumCulled = false;
  scene.add(points);
  let pHead = 0;
  const tmpC = new Color();
  function emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, color: string, grav = 0) {
    const i = pHead; pHead = (pHead + 1) % PN;
    pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
    pVel[i * 3] = vx; pVel[i * 3 + 1] = vy; pVel[i * 3 + 2] = vz;
    tmpC.set(color);
    pCol[i * 3] = tmpC.r; pCol[i * 3 + 1] = tmpC.g; pCol[i * 3 + 2] = tmpC.b;
    pLife[i] = life; pMax[i] = life; pSize[i] = size; pGrav[i] = grav;
  }
  function burst(x: number, y: number, z: number, n: number, color: string, speed: number, size = 0.25, grav = 6) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, s = speed * (0.4 + Math.random() * 0.6);
      const r = Math.sqrt(1 - u * u);
      emit(x, y, z, Math.cos(a) * r * s, Math.abs(u) * s + 1, Math.sin(a) * r * s, 0.5 + Math.random() * 0.5, size * (0.6 + Math.random() * 0.8), color, grav);
    }
  }
  function updateParticles(dt: number) {
    for (let i = 0; i < PN; i++) {
      if (pLife[i] <= 0) { pAlpha[i] = 0; continue; }
      pLife[i] -= dt;
      pVel[i * 3 + 1] -= pGrav[i] * dt;
      const damp = Math.exp(-1.5 * dt);
      pVel[i * 3] *= damp; pVel[i * 3 + 2] *= damp;
      pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
      pAlpha[i] = Math.max(0, pLife[i] / pMax[i]);
    }
    pGeo.attributes.position.needsUpdate = true;
    pGeo.attributes.pcolor.needsUpdate = true;
    pGeo.attributes.size.needsUpdate = true;
    pGeo.attributes.alpha.needsUpdate = true;
  }

  // ---------- clouds (decor) ----------
  const clouds: { g: Group; speed: number }[] = [];
  for (let i = 0; i < 22; i++) {
    const g = new Group();
    const n = 3 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) {
      const m = new Mesh(geo.cloud, mat.cloud);
      const s = 1.2 + Math.random() * 1.6;
      m.scale.set(s * 1.3, s * 0.8, s);
      m.position.set(k * 1.6 - n * 0.8 + Math.random(), Math.random() * 0.6, Math.random() * 1.2);
      g.add(m);
    }
    const a = Math.random() * Math.PI * 2, d = 18 + Math.random() * 50;
    g.position.set(Math.cos(a) * d, -9 - Math.random() * 14, Math.sin(a) * d - 10);
    scene.add(g);
    clouds.push({ g, speed: 0.3 + Math.random() * 0.5 });
  }

  // ---------- level state ----------
  let levelGroup = new Group();
  scene.add(levelGroup);
  let grid: (Tile | null)[][] = [];
  let GW = 0, GH = 0;
  let bumpers: Bumper[] = [];
  let rotors: Rotor[] = [];
  let pickups: Pickup[] = [];
  let boosts: Boost[] = [];
  let crumbles: Crumble[] = [];
  let boostMeshes: Mesh[] = [];
  let gate = { x: 0, z: 0, open: false, mesh: new Group(), disc: null as Mesh | null, ring: null as Mesh | null };
  let start = { x: 0, z: 0 };
  let seedsLeft = 0, seedsTotal = 0;
  let levelIndex = 0;
  let endlessRnd = mulberry(1);

  function tileX(c: number) { return (c - (GW - 1) / 2) * T; }
  function tileZ(r: number) { return (r - (GH - 1) / 2) * T; }

  function disposeLevel() {
    scene.remove(levelGroup);
    // free per-level GPU resources, but keep the shared geometries and materials
    const keepGeo = new Set<unknown>([...Object.values(geo), haloGeo]);
    const keepMat = new Set<unknown>([...Object.values(mat), boostMat]);
    levelGroup.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      if ((o as InstancedMesh).isInstancedMesh) (o as InstancedMesh).dispose();
      if (!keepGeo.has(m.geometry)) m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const x of mats) if (!keepMat.has(x)) x.dispose();
    });
    levelGroup = new Group();
    scene.add(levelGroup);
  }

  function buildLevel(def: LevelDef) {
    disposeLevel();
    const map = def.map;
    GH = map.length;
    GW = Math.max(...map.map((r) => r.length));
    grid = [];
    bumpers = []; rotors = []; pickups = []; boosts = []; crumbles = []; boostMeshes = [];
    seedsLeft = 0;
    const rnd = mulberry(levelIndex * 97 + 13);
    const plain: Tile[] = [];
    for (let r = 0; r < GH; r++) {
      const row: (Tile | null)[] = [];
      for (let c = 0; c < GW; c++) {
        const ch = map[r][c] ?? '.';
        if (ch === '.' || ch === ' ') { row.push(null); continue; }
        const t: Tile = { c, r, ch, x: tileX(c), z: tileZ(r) };
        row.push(t);
      }
      grid.push(row);
    }
    const tiles = grid.flat().filter(Boolean) as Tile[];
    const solid = tiles.filter((t) => t.ch !== 'c');
    // instanced grass tops, soil sides and rocky undersides
    const tops = new InstancedMesh(geo.top, mat.grass, solid.length);
    const sides = new InstancedMesh(geo.side, mat.soil, solid.length);
    const rocks = new InstancedMesh(geo.cone, mat.rock, tiles.length);
    tops.receiveShadow = true;
    sides.receiveShadow = true;
    const o = new Object3D();
    const col = new Color();
    solid.forEach((t, i) => {
      o.position.set(t.x, 0, t.z); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix();
      tops.setMatrixAt(i, o.matrix);
      sides.setMatrixAt(i, o.matrix);
      const checker = (t.c + t.r) % 2 === 0;
      col.setHSL(0.34 + rnd() * 0.05, 0.62, checker ? 0.5 : 0.46);
      tops.setColorAt(i, col);
      col.setHSL(0.07 + rnd() * 0.03, 0.42, 0.5 + rnd() * 0.06);
      sides.setColorAt(i, col);
      if (t.ch === '#' || t.ch === 'o') plain.push(t);
    });
    tiles.forEach((t, i) => {
      const depth = 1.5 + rnd() * 3.5;
      o.position.set(t.x + (rnd() - 0.5) * 0.4, -1.45, t.z + (rnd() - 0.5) * 0.4);
      o.rotation.set(0, rnd() * 3, 0);
      o.scale.set(0.9 + rnd() * 0.3, depth, 0.9 + rnd() * 0.3);
      o.updateMatrix();
      rocks.setMatrixAt(i, o.matrix);
      col.setHSL(0.78 + rnd() * 0.06, 0.18, 0.42 + rnd() * 0.1);
      rocks.setColorAt(i, col);
    });
    levelGroup.add(tops, sides, rocks);

    // grass tufts and little flowers
    const tuftN = plain.length * 3;
    const tufts = new InstancedMesh(geo.tuft, mat.tuft, tuftN);
    let ti = 0;
    for (const t of plain) {
      for (let k = 0; k < 3; k++) {
        const edge = rnd() < 0.5;
        const ox = edge ? (rnd() < 0.5 ? -0.85 : 0.85) : (rnd() - 0.5) * 1.7;
        const oz = edge ? (rnd() - 0.5) * 1.7 : (rnd() < 0.5 ? -0.85 : 0.85);
        o.position.set(t.x + ox, 0, t.z + oz);
        o.rotation.set((rnd() - 0.5) * 0.4, rnd() * 3, (rnd() - 0.5) * 0.4);
        const s = 0.55 + rnd() * 0.6;
        o.scale.set(s, s, s);
        o.updateMatrix();
        tufts.setMatrixAt(ti, o.matrix);
        const flower = rnd() < 0.25;
        col.set(flower ? ['#ffd1e0', '#fff2a8', '#ffffff', '#c9b8ff'][Math.floor(rnd() * 4)] : '#4fae7d');
        tufts.setColorAt(ti, col);
        ti++;
      }
    }
    tufts.castShadow = false;
    levelGroup.add(tufts);

    for (const t of tiles) {
      switch (t.ch) {
        case 'S': start = { x: t.x, z: t.z }; break;
        case 'G': makeGate(t); break;
        case 'o': makePickup(t, 'seed'); break;
        case '*': makePickup(t, 'crystal'); break;
        case 'B': makeBumper(t); break;
        case 'R': makeRotor(t); break;
        case 'c': makeCrumble(t); break;
        case '^': case 'v': case '<': case '>': makeBoost(t); break;
      }
    }
    seedsTotal = seedsLeft;
    if (seedsTotal === 0) openGate(true);
  }

  function makeGate(t: Tile) {
    const g = new Group();
    g.position.set(t.x, 0, t.z);
    const ring = new Mesh(new TorusGeometry(1.05, 0.13, 12, 40), mat.gate.clone());
    ring.position.y = 1.35;
    ring.castShadow = true;
    g.add(ring);
    for (const sx of [-1, 1]) {
      const post = new Mesh(new CylinderGeometry(0.12, 0.16, 1.0, 8), mat.wood);
      post.position.set(sx * 1.05, 0.5, 0);
      post.castShadow = true;
      g.add(post);
    }
    const disc = new Mesh(new CircleGeometry(0.95, 32), new MeshBasicMaterial({ color: '#ffe3a3', transparent: true, opacity: 0.08, side: DoubleSide, depthWrite: false, blending: AdditiveBlending }));
    disc.position.y = 1.35;
    g.add(disc);
    levelGroup.add(g);
    gate = { x: t.x, z: t.z, open: false, mesh: g, disc, ring };
  }

  function makePickup(t: Tile, kind: 'seed' | 'crystal') {
    const g = new Group();
    const m = new Mesh(kind === 'seed' ? geo.seed : geo.crystal, kind === 'seed' ? mat.seed : mat.crystal);
    m.castShadow = true;
    g.add(m);
    const halo = new Mesh(haloGeo, haloMat(kind === 'seed' ? '#ffc65a' : '#5ff3e6', 0.9));
    halo.scale.setScalar(kind === 'seed' ? 1.6 : 2.0);
    halo.name = 'halo';
    g.add(halo);
    g.position.set(t.x, 0.75, t.z);
    levelGroup.add(g);
    pickups.push({ x: t.x, z: t.z, mesh: g, taken: false, kind, t: Math.random() * 6 });
    if (kind === 'seed') seedsLeft++;
  }

  function makeBumper(t: Tile) {
    const g = new Group();
    const stem = new Mesh(new CylinderGeometry(0.32, 0.42, 0.6, 14), mat.stem);
    stem.position.y = 0.3;
    const cap = new Mesh(new SphereGeometry(0.66, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat.cap);
    cap.position.y = 0.52;
    cap.scale.y = 0.85;
    stem.castShadow = cap.castShadow = true;
    g.add(stem, cap);
    for (let i = 0; i < 5; i++) {
      const d = new Mesh(new SphereGeometry(0.1, 8, 6), mat.dots);
      const a = (i / 5) * Math.PI * 2;
      d.position.set(Math.cos(a) * 0.4, 0.52 + 0.38, Math.sin(a) * 0.4);
      d.scale.y = 0.5;
      g.add(d);
    }
    g.position.set(t.x, 0, t.z);
    levelGroup.add(g);
    bumpers.push({ x: t.x, z: t.z, r: 0.62, squash: 0, mesh: g });
  }

  function makeRotor(t: Tile) {
    const g = new Group();
    const post = new Mesh(new CylinderGeometry(0.28, 0.36, 1.1, 12), mat.wood);
    post.position.y = 0.55;
    post.castShadow = true;
    g.add(post);
    const len = 3.7;
    const arm = new Mesh(new BoxGeometry(len * 2, 0.26, 0.34), mat.wood);
    arm.position.y = 0.55;
    arm.castShadow = true;
    g.add(arm);
    for (const s of [-1, 1]) {
      const tip = new Mesh(new BoxGeometry(0.7, 0.42, 0.5), mat.teal);
      tip.position.set(s * (len - 0.35), 0.55, 0);
      tip.castShadow = true;
      g.add(tip);
    }
    const hub = new Mesh(new SphereGeometry(0.3, 12, 8), mat.cap);
    hub.position.y = 1.15;
    g.add(hub);
    g.position.set(t.x, 0, t.z);
    levelGroup.add(g);
    const dir = (t.c + t.r) % 2 ? 1 : -1;
    rotors.push({ x: t.x, z: t.z, ang: Math.random() * Math.PI, w: dir * Math.min(2.6, 1.5 + levelIndex * 0.12), len, mesh: g });
  }

  function makeCrumble(t: Tile) {
    const g = new Group();
    const top = new Mesh(geo.top, mat.sand);
    const side = new Mesh(geo.side, mat.sandSide);
    side.scale.set(1, 0.5, 1);
    side.position.y = 0.2;
    top.receiveShadow = side.receiveShadow = true;
    top.castShadow = true;
    // cracks: thin dark lines on top
    for (let i = 0; i < 3; i++) {
      const crack = new Mesh(new BoxGeometry(0.05, 0.02, 1.2 + Math.random() * 0.4), new MeshBasicMaterial({ color: '#8a6040' }));
      crack.position.set((Math.random() - 0.5) * 1.1, 0.005, (Math.random() - 0.5) * 0.4);
      crack.rotation.y = (Math.random() - 0.5) * 1.6;
      g.add(crack);
    }
    g.add(top, side);
    g.position.set(t.x, 0, t.z);
    levelGroup.add(g);
    const cr: Crumble = { state: 0, t: 0, mesh: g, x: t.x, z: t.z };
    t.crumble = cr;
    crumbles.push(cr);
  }

  function makeBoost(t: Tile) {
    const d = { '^': [0, -1], 'v': [0, 1], '<': [-1, 0], '>': [1, 0] }[t.ch as '^']!;
    const pad = new Mesh(new PlaneGeometry(1.5, 1.5), boostMat);
    pad.rotation.x = -Math.PI / 2;
    pad.rotation.z = Math.atan2(-d[0], -d[1]);
    pad.position.set(t.x, 0.012, t.z);
    pad.receiveShadow = true;
    levelGroup.add(pad);
    boostMeshes.push(pad);
    boosts.push({ x: t.x, z: t.z, dx: d[0], dz: d[1] });
  }

  function openGate(silent = false) {
    gate.open = true;
    const m = gate.ring!.material as MeshStandardMaterial;
    m.color.set('#ffd36b');
    m.emissive.set('#ff9a3c');
    m.emissiveIntensity = 0.9;
    (gate.disc!.material as MeshBasicMaterial).opacity = 0.55;
    if (!silent) {
      burst(gate.x, 1.4, gate.z, 60, '#ffd36b', 6, 0.35, 2);
      [523, 659, 784, 1046].forEach((f, i) => synth.tone(f, 0.5, { type: 'triangle', vol: 0.1, delay: i * 0.08 }));
      banner('문이 열렸어요!', 'The gate is open', 1.4);
    }
  }

  // ---------- tile queries ----------
  function tileAt(x: number, z: number): Tile | null {
    const c = Math.round(x / T + (GW - 1) / 2), r = Math.round(z / T + (GH - 1) / 2);
    if (r < 0 || r >= GH || c < 0 || c >= GW) return null;
    return grid[r][c];
  }
  function supportNear(x: number, z: number) {
    const r = 0.4;
    return supportAt(x, z) || supportAt(x + r, z) || supportAt(x - r, z) || supportAt(x, z + r) || supportAt(x, z - r);
  }
  function supportAt(x: number, z: number) {
    const t = tileAt(x, z);
    if (!t) return null;
    if (t.crumble && t.crumble.state >= 2) return null;
    return t;
  }

  // ---------- player ----------
  const p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, grounded: true, spin: 100, ang: 0, prec: 0, lean: new Vector2(), hopCd: 0, boostT: 0, invuln: 0, safeX: 0, safeZ: 0, land: 0, hitCd: 0, topple: 0 };

  // ---------- game state ----------
  let state: State = 'title';
  let best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  let score = 0, shownScore = 0, levelTime = 0, totalSeeds = 0, falls = 0, clearT = 0, toppleT = 0, shake = 0, lowBeep = 0, crumbleSnd = 0;
  let bannerT = 0;

  // ---------- DOM ----------
  const hud = $('bt-hud');
  const hudScore = $('bt-score');
  const hudLevel = $('bt-level');
  const hudSeeds = $('bt-seeds');
  const hudSpin = $('bt-spin-fill');
  const hudSpinWrap = $('bt-spin');
  const bannerEl = $('bt-banner');
  const btnMute = $('bt-mute');
  const stickEl = $('bt-stick');
  const knobEl = $('bt-knob');
  const scr = { title: $('bt-title'), howto: $('bt-howto'), pause: $('bt-pause'), over: $('bt-over') };

  function banner(text: string, sub: string, dur = 2) {
    bannerEl.innerHTML = `<b>${text}</b><span>${sub}</span>`;
    bannerEl.classList.remove('show'); void bannerEl.offsetWidth; bannerEl.classList.add('show');
    bannerT = dur;
  }

  function show(which: State) {
    state = which;
    scr.title.hidden = which !== 'title';
    scr.howto.hidden = which !== 'howto';
    scr.pause.hidden = which !== 'paused';
    scr.over.hidden = which !== 'over';
    hud.hidden = !(which === 'play' || which === 'paused' || which === 'clear' || which === 'topple');
    if (which === 'title') $('bt-title-best').textContent = best ? `최고 점수 ${best}` : '';
  }

  // ---------- spin hum (a continuous oscillator that follows spin speed) ----------
  let hum: { o: OscillatorNode; o2: OscillatorNode; g: GainNode; f: BiquadFilterNode } | null = null;
  function startHum() {
    const ctx = synth.ctx;
    if (!ctx || !synth.master || hum) return;
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'triangle'; o2.type = 'sine';
    f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.value = 0;
    o.connect(f); o2.connect(f); f.connect(g).connect(synth.master);
    o.start(); o2.start();
    hum = { o, o2, g, f };
  }
  function stopHum() {
    if (!hum || !synth.ctx) return;
    const h = hum; hum = null;
    h.g.gain.setTargetAtTime(0, synth.ctx.currentTime, 0.05);
    setTimeout(() => { h.o.stop(); h.o2.stop(); h.g.disconnect(); }, 400);
  }
  function updateHum() {
    if (!hum || !synth.ctx) return;
    const t = synth.ctx.currentTime;
    const sp = Math.hypot(p.vx, p.vz);
    const f = 90 + p.spin * 1.4 + sp * 4;
    hum.o.frequency.setTargetAtTime(f, t, 0.05);
    hum.o2.frequency.setTargetAtTime(f * 1.5 + Math.sin(t * 9) * 3, t, 0.05);
    hum.g.gain.setTargetAtTime(p.grounded ? 0.025 + sp * 0.002 : 0.01, t, 0.08);
  }

  // ---------- input ----------
  const keys = new Set<string>();
  const stick = { id: -1, ox: 0, oy: 0, x: 0, y: 0 };
  let hopQueued = false;

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    keys.add(k);
    if (e.repeat) return;
    synth.unlock();
    if (state === 'play') {
      if (k === ' ' || k === 'shift' || k === 'j') hopQueued = true;
      if (k === 'p' || k === 'escape') pause();
    } else if (state === 'paused') {
      if (k === 'p' || k === 'escape' || k === 'enter' || k === ' ') resume();
    } else if (state === 'title' || state === 'howto' || state === 'over') {
      if (k === 'enter' || k === ' ') newGame();
    }
    if (k === 'm') toggleMute();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => { keys.clear(); stick.id = -1; stickEl.hidden = true; });

  canvas.addEventListener('pointerdown', (e) => {
    synth.unlock();
    if (state !== 'play') return;
    if (e.clientX > window.innerWidth * 0.6 && stick.id !== -1) { hopQueued = true; return; }
    if (e.clientX > window.innerWidth * 0.6 && e.pointerType !== 'mouse') { hopQueued = true; return; }
    if (stick.id !== -1) { hopQueued = true; return; }
    stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = 0; stick.y = 0;
    canvas.setPointerCapture(e.pointerId);
    stickEl.hidden = false;
    stickEl.style.transform = `translate(${e.clientX - 60}px, ${e.clientY - 60}px)`;
    knobEl.style.transform = 'translate(0px, 0px)';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stick.id) return;
    let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
    const d = Math.hypot(dx, dy), R = 50;
    if (d > R) {
      // the base follows the finger so the stick never "runs out"
      stick.ox += (dx / d) * (d - R); stick.oy += (dy / d) * (d - R);
      dx = e.clientX - stick.ox; dy = e.clientY - stick.oy;
      stickEl.style.transform = `translate(${stick.ox - 60}px, ${stick.oy - 60}px)`;
    }
    stick.x = dx / R; stick.y = dy / R;
    knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
  });
  const endStick = (e: PointerEvent) => {
    if (e.pointerId !== stick.id) return;
    stick.id = -1; stick.x = 0; stick.y = 0;
    stickEl.hidden = true;
  };
  canvas.addEventListener('pointerup', endStick);
  canvas.addEventListener('pointercancel', endStick);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  $('bt-hop').addEventListener('pointerdown', (e) => { e.preventDefault(); synth.unlock(); hopQueued = true; });

  $('bt-start').addEventListener('click', newGame);
  $('bt-howto-btn').addEventListener('click', () => show('howto'));
  $('bt-howto-start').addEventListener('click', newGame);
  $('bt-retry').addEventListener('click', newGame);
  $('bt-home').addEventListener('click', () => { show('title'); buildLevel(LEVELS[0]); placeTopAtStart(); });
  $('bt-resume').addEventListener('click', resume);
  $('bt-pause-btn').addEventListener('click', () => (state === 'play' ? pause() : state === 'paused' ? resume() : null));
  btnMute.addEventListener('click', toggleMute);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (state === 'play' || state === 'clear') pause(); synth.suspend(); }
    else synth.resume();
  });

  function toggleMute() { synth.unlock(); synth.setMuted(!synth.muted); btnMute.classList.toggle('off', synth.muted); }
  btnMute.classList.toggle('off', synth.muted);

  let pausedFrom: State = 'play';
  function pause() {
    if (state !== 'play' && state !== 'clear') return;
    pausedFrom = state;
    show('paused');
    stopHum();
    stick.id = -1; stickEl.hidden = true;
  }
  function resume() {
    if (state !== 'paused') return;
    synth.unlock();
    show(pausedFrom);
    last = performance.now();
    startHum();
  }

  // ---------- flow ----------
  function placeTopAtStart() {
    Object.assign(p, { x: start.x, z: start.z, y: 0, vx: 0, vy: 0, vz: 0, grounded: true, safeX: start.x, safeZ: start.z, boostT: 0, invuln: 0, topple: 0 });
    camPos.set(p.x, 14, p.z + 16);
  }

  function loadLevel(i: number) {
    levelIndex = i;
    const def = i < LEVELS.length ? LEVELS[i] : makeEndless(i - LEVELS.length, endlessRnd);
    buildLevel(def);
    placeTopAtStart();
    p.y = 4; p.grounded = false; p.vy = 0;
    levelTime = 0;
    hudLevel.textContent = i < LEVELS.length ? `${i + 1} / ${LEVELS.length}` : `∞ ${i - LEVELS.length + 1}`;
    banner(def.name, def.sub + ' · ' + def.tip, 3.2);
  }

  function newGame() {
    synth.unlock();
    score = 0; shownScore = 0; totalSeeds = 0; falls = 0;
    p.spin = 100;
    endlessRnd = mulberry((Math.random() * 1e9) | 0);
    show('play');
    loadLevel(0);
    startHum();
    synth.startDrone([146.8, 220, 293.7], 0.022);
  }

  function levelClear() {
    state = 'clear';
    clearT = 0;
    const bonus = 300 + Math.round(p.spin) * 5 + Math.max(0, Math.round(60 - levelTime)) * 10;
    score += bonus;
    burst(gate.x, 1.4, gate.z, 120, '#ffe08a', 9, 0.4, 3);
    burst(gate.x, 1.4, gate.z, 60, '#ff8fa0', 7, 0.3, 3);
    shake = 0.3;
    [523, 659, 784, 1046, 1318].forEach((f, i) => synth.tone(f, 0.45, { type: 'triangle', vol: 0.12, delay: i * 0.09 }));
    synth.noise(0.8, { freq: 1500, sweepTo: 6000, q: 0.6, vol: 0.12 });
    banner('클리어!', `+${bonus} 보너스 (남은 회전 + 시간)`, 1.8);
  }

  function respawn() {
    falls++;
    p.spin = Math.max(0, p.spin - 15);
    Object.assign(p, { x: p.safeX, z: p.safeZ, y: 5, vx: 0, vz: 0, vy: 0, grounded: false, invuln: 1.2, boostT: 0 });
    synth.tone(880, 0.3, { type: 'sine', vol: 0.08, slide: 0.5 });
    banner('-15 회전', 'Fell off', 1);
    if (p.spin <= 0) startTopple();
  }

  function startTopple() {
    if (state !== 'play') return;
    state = 'topple';
    toppleT = 0;
    stopHum();
    synth.stopDrone();
    [392, 330, 262, 196].forEach((f, i) => synth.tone(f, 0.45, { type: 'triangle', vol: 0.13, delay: i * 0.16 }));
    synth.tone(300, 1.2, { type: 'sawtooth', vol: 0.04, slide: 0.2 });
  }

  function gameOver() {
    const isBest = score > best;
    if (isBest) { best = score; try { localStorage.setItem(BEST_KEY, String(best)); } catch {} }
    $('bt-over-score').textContent = String(score);
    const bl = $('bt-over-best');
    bl.textContent = isBest ? '새 최고 기록!' : `최고 기록 ${best}`;
    bl.classList.toggle('new', isBest);
    const reached = levelIndex < LEVELS.length ? `${levelIndex + 1}단계` : `무한 ${levelIndex - LEVELS.length + 1}`;
    $('bt-over-stats').innerHTML =
      `<li><b>${reached}</b><span>도달한 곳</span></li><li><b>${totalSeeds}</b><span>모은 씨앗</span></li><li><b>${falls}</b><span>떨어진 횟수</span></li>`;
    show('over');
    if (isBest) for (let i = 0; i < 6; i++) synth.tone(penta(523, i * 2), 0.25, { type: 'triangle', vol: 0.1, delay: 0.2 + i * 0.07 });
  }

  // ---------- simulation ----------
  function step(dt: number) {
    levelTime += dt;
    p.hopCd = Math.max(0, p.hopCd - dt);
    p.boostT = Math.max(0, p.boostT - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.hitCd = Math.max(0, p.hitCd - dt);

    // input (screen up = -z because the camera looks along -z)
    let ix = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    let iz = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    if (stick.id !== -1) { ix = stick.x; iz = stick.y; }
    const il = Math.hypot(ix, iz);
    if (il > 1) { ix /= il; iz /= il; }

    // spin drains over time; the top wobbles more as it slows
    const drain = Math.min(3.4, 1.5 + levelIndex * 0.14);
    p.spin -= drain * dt;
    if (p.spin < 25) {
      lowBeep -= dt;
      if (lowBeep <= 0) { lowBeep = 0.35 + (p.spin / 25) * 0.6; synth.tone(440, 0.07, { type: 'square', vol: 0.035 }); }
    }
    if (p.spin <= 0) { p.spin = 0; startTopple(); return; }

    const ACC = 26, MAXS = 9.5;
    if (p.grounded) {
      p.vx += ix * ACC * dt; p.vz += iz * ACC * dt;
      const fr = p.boostT > 0 ? 0.2 : il > 0.1 ? 1.0 : 2.2;
      p.vx *= Math.exp(-fr * dt); p.vz *= Math.exp(-fr * dt);
      const sp = Math.hypot(p.vx, p.vz), cap = p.boostT > 0 ? 22 : MAXS;
      if (sp > cap) { const ns = cap + (sp - cap) * Math.exp(-4 * dt); p.vx *= ns / sp; p.vz *= ns / sp; }
    } else {
      p.vx += ix * ACC * 0.3 * dt; p.vz += iz * ACC * 0.3 * dt;
    }

    // hop: a short jump that also pushes forward
    if (hopQueued) {
      hopQueued = false;
      if ((p.grounded || coyote > 0) && p.hopCd <= 0) {
        coyote = 0;
        p.grounded = false;
        p.vy = 7.5;
        let hx = ix, hz = iz;
        const hl = Math.hypot(hx, hz);
        if (hl < 0.2) {
          const s = Math.hypot(p.vx, p.vz);
          if (s > 0.5) { hx = p.vx / s; hz = p.vz / s; } else { hx = 0; hz = 0; }
        } else { hx /= hl; hz /= hl; }
        // a standing hop still clears one tile; a running hop goes a little farther
        const along = p.vx * hx + p.vz * hz;
        const push = along < 8 ? 8 - along : 1;
        p.vx += hx * push; p.vz += hz * push;
        p.hopCd = 0.25;
        p.spin -= 2;
        burst(p.x, 0.1, p.z, 14, '#ffffff', 3, 0.22, 4);
        synth.noise(0.25, { freq: 600, sweepTo: 2600, q: 1, vol: 0.12 });
        synth.tone(330, 0.2, { type: 'sine', vol: 0.08, slide: 2 });
      } else if (!p.grounded) {
        // allow a tiny grace window: queue stays until landing for 0.12s
        hopBuffer = 0.12;
      }
    }
    hopBuffer = Math.max(0, hopBuffer - dt);

    p.x += p.vx * dt;
    p.z += p.vz * dt;

    if (p.grounded) {
      if (!supportAt(p.x, p.z)) { p.grounded = false; p.vy = 0; coyote = 0.08; }
    } else {
      coyote = Math.max(0, coyote - dt);
      p.vy -= G * dt;
      p.y += p.vy * dt;
      if (p.y <= 0 && p.vy <= 0) {
        const near = p.y > -0.4 ? supportNear(p.x, p.z) : null;
        if (near) {
          // forgiving landing: if only the rim touched a tile, slide the top onto it
          if (!supportAt(p.x, p.z)) {
            p.x = clamp(p.x, near.x - 0.9, near.x + 0.9);
            p.z = clamp(p.z, near.z - 0.9, near.z + 0.9);
          }
          const impact = -p.vy;
          p.y = 0; p.vy = 0; p.grounded = true;
          p.land = Math.min(1, impact / 12);
          if (impact > 4) {
            burst(p.x, 0.05, p.z, Math.round(impact), '#e8ffe0', 2.5, 0.2, 3);
            synth.noise(0.12, { freq: 220, q: 0.8, vol: 0.12 * Math.min(1, impact / 10), type: 'lowpass' });
            shake = Math.max(shake, impact * 0.008);
          }
          if (hopBuffer > 0) { hopBuffer = 0; hopQueued = true; }
        }
      }
      if (p.y < -16) { respawn(); return; }
    }

    if (p.y > -0.6) collide();

    // pickups
    for (const k of pickups) {
      if (k.taken) continue;
      if (Math.hypot(k.x - p.x, k.z - p.z) < 0.95 && p.y < 1.6 && p.y > -0.6) {
        k.taken = true;
        k.t = 0;
        if (k.kind === 'seed') {
          seedsLeft--; totalSeeds++;
          score += 100;
          p.spin = Math.min(100, p.spin + 4);
          const n = seedsTotal - seedsLeft;
          synth.tone(penta(523, n + 1), 0.22, { type: 'triangle', vol: 0.13 });
          synth.tone(penta(523, n + 3), 0.18, { type: 'sine', vol: 0.06, delay: 0.05 });
          burst(k.x, 0.8, k.z, 26, '#ffd36b', 5, 0.3, 4);
          if (seedsLeft === 0) openGate();
        } else {
          score += 50;
          p.spin = Math.min(100, p.spin + 30);
          for (let i = 0; i < 5; i++) synth.tone(penta(784, i * 2), 0.2, { type: 'sine', vol: 0.09, delay: i * 0.05 });
          burst(k.x, 0.8, k.z, 40, '#6ff7ea', 6, 0.32, 3);
          banner('+30 회전', 'Spin refilled', 1);
        }
      }
    }

    if (p.grounded) {
      const t = tileAt(p.x, p.z);
      if (t) {
        if (t.crumble && t.crumble.state === 0) { t.crumble.state = 1; t.crumble.t = 0.42; synth.noise(0.4, { freq: 1800, q: 3, vol: 0.06 }); }
        const b = boosts.find((b) => b.x === t.x && b.z === t.z);
        if (b) {
          const along = p.vx * b.dx + p.vz * b.dz;
          if (along < 18) { p.vx += b.dx * (18 - along); p.vz += b.dz * (18 - along); }
          if (p.boostT <= 0) {
            synth.tone(220, 0.35, { type: 'sawtooth', vol: 0.06, slide: 3 });
            synth.noise(0.35, { freq: 800, sweepTo: 3000, q: 1, vol: 0.08 });
            shake = Math.max(shake, 0.12);
          }
          p.boostT = 0.45;
          for (let i = 0; i < 3; i++) emit(p.x, 0.2, p.z, (Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2, 0.5, 0.3, '#ffb04a', 2);
        }
        if (!t.crumble && !b && t.ch !== 'B' && t.ch !== 'R') {
          // remember the center of the last ordinary tile as the respawn point
          p.safeX = t.x; p.safeZ = t.z;
        }
      }
    }

    // gate
    if (gate.open && Math.hypot(gate.x - p.x, gate.z - p.z) < 1.05 && p.y > -0.5) levelClear();

    // crumbling tiles
    crumbleSnd -= dt;
    for (const c of crumbles) {
      if (c.state === 1) {
        c.t -= dt;
        c.mesh.position.x = c.x + (Math.random() - 0.5) * 0.08;
        c.mesh.position.z = c.z + (Math.random() - 0.5) * 0.08;
        if (c.t <= 0) {
          c.state = 2; c.t = 0;
          if (crumbleSnd <= 0) { synth.noise(0.6, { freq: 300, q: 0.7, vol: 0.12, type: 'lowpass' }); crumbleSnd = 0.15; }
          for (let i = 0; i < 6; i++) emit(c.x + (Math.random() - 0.5) * 2, -0.2, c.z + (Math.random() - 0.5) * 2, 0, -1, 0, 0.8, 0.25, '#e0c08a', 6);
        }
      } else if (c.state === 2) {
        c.t += dt;
        c.mesh.position.set(c.x, -c.t * c.t * 9, c.z);
        c.mesh.rotation.z = c.t * 0.6;
        if (c.t > 3.5) { c.state = 3; c.t = 0; }
      } else if (c.state === 3) {
        c.t += dt;
        const k = Math.min(1, c.t / 0.6);
        c.mesh.position.set(c.x, -6 * (1 - easeOutBack(k)), c.z);
        c.mesh.rotation.z = 0;
        if (k >= 1) { c.state = 0; c.mesh.position.set(c.x, 0, c.z); }
      }
    }

    for (const r of rotors) r.ang += r.w * dt;
  }
  let hopBuffer = 0;
  let coyote = 0;

  function collide() {
    for (const b of bumpers) {
      let nx = p.x - b.x, nz = p.z - b.z;
      const d = Math.hypot(nx, nz), minD = TOP_R + b.r;
      if (d < minD && p.y < 1.2) {
        nx /= d || 1; nz /= d || 1;
        p.x = b.x + nx * minD; p.z = b.z + nz * minD;
        const vn = p.vx * nx + p.vz * nz;
        if (vn < 0) { p.vx -= 2 * vn * nx; p.vz -= 2 * vn * nz; }
        p.vx += nx * 6; p.vz += nz * 6;
        b.squash = 1;
        if (p.hitCd <= 0) {
          p.hitCd = 0.12;
          score += 10;
          p.spin -= 1;
          synth.tone(260, 0.22, { type: 'sine', vol: 0.16, slide: 2.4 });
          synth.tone(520, 0.12, { type: 'triangle', vol: 0.05 });
          burst(p.x - nx * TOP_R, 0.6, p.z - nz * TOP_R, 16, '#ff8fa0', 5, 0.25, 4);
          shake = Math.max(shake, 0.18);
        }
      }
    }
    for (const r of rotors) {
      const ca = Math.cos(r.ang), sa = Math.sin(r.ang);
      const rx = p.x - r.x, rz = p.z - r.z;
      const t = clamp(rx * ca + rz * sa, -r.len, r.len);
      const cx = r.x + ca * t, cz = r.z + sa * t;
      let nx = p.x - cx, nz = p.z - cz;
      const d = Math.hypot(nx, nz), minD = TOP_R + 0.2;
      if (d < minD && p.y < 1.0) {
        if (d < 1e-4) { nx = -sa; nz = ca; } else { nx /= d; nz /= d; }
        p.x = cx + nx * minD; p.z = cz + nz * minD;
        const bvx = -sa * t * r.w, bvz = ca * t * r.w;
        const rvx = p.vx - bvx, rvz = p.vz - bvz;
        const vn = rvx * nx + rvz * nz;
        if (vn < 0) { p.vx -= 1.7 * vn * nx; p.vz -= 1.7 * vn * nz; }
        p.vx += nx * 4; p.vz += nz * 4;
        if (p.hitCd <= 0) {
          p.hitCd = 0.35;
          p.spin -= 4;
          synth.noise(0.2, { freq: 400, q: 1, vol: 0.2, type: 'lowpass' });
          synth.tone(150, 0.25, { type: 'square', vol: 0.07, slide: 0.5 });
          burst(cx, 0.6, cz, 22, '#fff1c0', 6, 0.25, 6);
          shake = Math.max(shake, 0.35);
          navigator.vibrate?.(40);
        }
      }
      // center post
      const pd = Math.hypot(p.x - r.x, p.z - r.z);
      if (pd < TOP_R + 0.36) {
        const nx2 = (p.x - r.x) / (pd || 1), nz2 = (p.z - r.z) / (pd || 1);
        p.x = r.x + nx2 * (TOP_R + 0.36); p.z = r.z + nz2 * (TOP_R + 0.36);
        const vn = p.vx * nx2 + p.vz * nz2;
        if (vn < 0) { p.vx -= 1.5 * vn * nx2; p.vz -= 1.5 * vn * nz2; }
      }
    }
  }

  // ---------- visuals per frame ----------
  const camPos = new Vector3(0, 14, 16);
  const camLook = new Vector3();
  const tmpV = new Vector3();
  let elapsed = 0;

  function visuals(dt: number) {
    elapsed += dt;
    // top
    const sp = Math.hypot(p.vx, p.vz);
    const spinRate = 6 + p.spin * 0.32;
    p.ang += spinRate * dt;
    p.prec += (2.5 + (100 - p.spin) * 0.02) * dt;
    spinGroup.rotation.y = p.ang;
    const wob = 0.04 + Math.pow(1 - p.spin / 100, 2) * 0.4;
    const leanX = clamp(p.vz / 22, -0.35, 0.35), leanZ = clamp(-p.vx / 22, -0.35, 0.35);
    p.lean.x += (leanX - p.lean.x) * Math.min(1, dt * 8);
    p.lean.y += (leanZ - p.lean.y) * Math.min(1, dt * 8);
    tiltGroup.rotation.set(p.lean.x + Math.cos(p.prec) * wob, 0, p.lean.y + Math.sin(p.prec) * wob);
    if (state === 'topple') {
      const k = Math.min(1, toppleT / 1.1);
      tiltGroup.rotation.set(easeOutBounce(k) * 1.35, 0, 0);
    }
    p.land = Math.max(0, p.land - dt * 5);
    const sq = 1 - p.land * 0.25;
    tiltGroup.scale.set(1 + (1 - sq) * 0.6, sq, 1 + (1 - sq) * 0.6);
    topGroup.position.set(p.x, p.y, p.z);
    topGroup.visible = !(p.invuln > 0 && Math.sin(elapsed * 40) > 0.3);

    // blob shadow under the top while in the air helps judge hops
    const sup = supportAt(p.x, p.z);
    shadowBlob.visible = !!sup && p.y > 0.05;
    shadowBlob.position.set(p.x, 0.02, p.z);
    (shadowBlob.material as MeshBasicMaterial).opacity = clamp(0.35 - p.y * 0.05, 0.08, 0.35);

    // trail sparks when moving fast
    if (state === 'play' && p.grounded && sp > 6 && Math.random() < sp * dt * 3) {
      emit(p.x + (Math.random() - 0.5) * 0.3, 0.08, p.z + (Math.random() - 0.5) * 0.3, -p.vx * 0.1 + (Math.random() - 0.5), 0.8, -p.vz * 0.1 + (Math.random() - 0.5), 0.45, 0.18, p.boostT > 0 ? '#ffb04a' : '#fff6e0', 1);
    }

    // world objects
    for (const k of pickups) {
      k.t += dt;
      if (!k.taken) {
        k.mesh.position.y = 0.75 + Math.sin(k.t * 2.5) * 0.12;
        k.mesh.children[0].rotation.set(k.t * 0.7, k.t * 1.6, 0);
      } else if (k.mesh.visible) {
        // fly up toward the top and shrink
        const e = Math.min(1, k.t / 0.35);
        k.mesh.position.set(k.x + (p.x - k.x) * e, 0.75 + e * 1.4, k.z + (p.z - k.z) * e);
        k.mesh.scale.setScalar(1 - e);
        if (e >= 1) k.mesh.visible = false;
      }
      const halo = k.mesh.getObjectByName('halo');
      if (halo) halo.quaternion.copy(camera.quaternion);
    }
    for (const b of bumpers) {
      b.squash = Math.max(0, b.squash - dt * 4);
      const s = 1 + Math.sin(b.squash * Math.PI * 3) * b.squash * 0.25;
      b.mesh.scale.set(s, 2 - s, s);
    }
    for (const r of rotors) r.mesh.rotation.y = -r.ang;
    boostTex.offset.y = (elapsed * 1.6) % 1;
    if (gate.ring) {
      gate.ring.rotation.z = gate.open ? elapsed * 0.6 : 0;
      gate.ring.position.y = 1.35 + (gate.open ? Math.sin(elapsed * 2) * 0.08 : 0);
      if (gate.open && Math.random() < dt * 30) {
        const a = Math.random() * Math.PI * 2;
        emit(gate.x + Math.cos(a) * 1.05, 1.35 + Math.sin(a) * 1.05, gate.z, 0, 0.5, 0, 0.8, 0.22, '#ffd36b', -0.5);
      }
    }
    for (const c of clouds) {
      c.g.position.x += c.speed * dt;
      if (c.g.position.x > 70) c.g.position.x = -70;
    }
    updateParticles(dt);

    // camera follows from behind and above; portrait screens pull back a bit
    const aspect = camera.aspect;
    const back = aspect < 0.8 ? 15 : 11.5, up = aspect < 0.8 ? 14 : 10.5;
    let target = tmpV.set(p.x * 0.85, Math.max(p.y, -2) * 0.5 + up, p.z + back);
    if (state === 'clear') {
      // slow swoop around the gate
      const a = clearT * 0.9;
      target = tmpV.set(gate.x + Math.sin(a) * 6, 5 + clearT * 1.5, gate.z + Math.cos(a) * 6);
    }
    camPos.lerp(target, 1 - Math.exp(-(state === 'clear' ? 2.5 : 4) * dt));
    const lookTarget = state === 'clear' ? new Vector3(gate.x, 1.3, gate.z) : new Vector3(p.x * 0.9, Math.max(p.y, -3) * 0.6, p.z - 2.5);
    camLook.lerp(lookTarget, 1 - Math.exp(-6 * dt));
    camera.position.copy(camPos);
    if (shake > 0) {
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.y += (Math.random() - 0.5) * shake;
      shake = Math.max(0, shake - dt * 1.2);
    }
    camera.lookAt(camLook);
    sky.position.copy(camera.position);

    // the shadow camera follows the top so the shadow map stays sharp
    sunLight.position.set(p.x + 9, 18, p.z + 6);
    sunLight.target.position.set(p.x, 0, p.z - 2);
  }

  // ---------- HUD ----------
  function updateHud(dt: number) {
    shownScore += (score - shownScore) * Math.min(1, dt * 10);
    if (Math.abs(score - shownScore) < 1) shownScore = score;
    const s = String(Math.round(shownScore));
    if (hudScore.textContent !== s) {
      hudScore.textContent = s;
      hudScore.classList.remove('pop'); void hudScore.offsetWidth; hudScore.classList.add('pop');
    }
    const seeds = `${seedsTotal - seedsLeft} / ${seedsTotal}`;
    if (hudSeeds.textContent !== seeds) hudSeeds.textContent = seeds;
    hudSpin.style.transform = `scaleX(${Math.max(0, p.spin) / 100})`;
    hudSpinWrap.classList.toggle('low', p.spin < 25);
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) bannerEl.classList.remove('show'); }
  }

  // ---------- resize ----------
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 62 : 52;
    camera.updateProjectionMatrix();
    pMat.uniforms.uScale.value = h * renderer.getPixelRatio() * 0.5;
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- loop ----------
  let last = performance.now();
  let acc = 0;
  function frame(now: number) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.1) dt = 0.1;
    if (state === 'play') {
      acc += dt;
      while (acc >= STEP) {
        step(STEP);
        acc -= STEP;
        if (state !== 'play') break;
      }
      updateHum();
      updateHud(dt);
      visuals(dt);
    } else if (state === 'clear') {
      clearT += dt;
      p.vx *= 0.9; p.vz *= 0.9;
      updateHud(dt);
      visuals(dt);
      if (clearT > 1.9) {
        show('play');
        p.spin = Math.min(100, p.spin + 25);
        loadLevel(levelIndex + 1);
      }
    } else if (state === 'topple') {
      toppleT += dt;
      updateHud(dt);
      visuals(dt);
      if (toppleT > 1.8) gameOver();
    } else if (state === 'paused') {
      // frozen, keep rendering the still scene
    } else {
      // title / how-to / game over: the top idles and the camera drifts around it
      p.spin = 100;
      p.vx = Math.sin(now / 1500) * 0.5; p.vz = 0;
      visuals(dt);
      const a = now / 6000;
      camera.position.set(p.x + Math.sin(a) * 9, 6, p.z + Math.cos(a) * 9);
      camera.lookAt(p.x, 0.6, p.z);
      sky.position.copy(camera.position);
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  buildLevel(LEVELS[0]);
  placeTopAtStart();
  if (location.search.includes('debug')) (window as any).__bt = () => ({ state, p, score, levelIndex, seedsLeft, gate, pickups: pickups.filter((k) => !k.taken).map((k) => [k.x, k.z]), grid, GW, GH });
  show('title');
  requestAnimationFrame(frame);
}

function clamp(v: number, a: number, b: number) { return v < a ? a : v > b ? b : v; }
function easeOutBack(x: number) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
function easeOutBounce(x: number) {
  const n1 = 7.5625, d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}
function mulberry(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
