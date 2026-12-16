// Procedural model of the fictional "MORAE Dune One" portable speaker.
// Everything is built from lathe profiles, tubes and primitives — no external assets.
import {
  BoxGeometry, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, Group, LatheGeometry,
  Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Shape, ShapeGeometry,
  SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { batteryLabelTexture, fabricTextures, grainTexture, pcbTexture, perforatedTextures } from './textures';

export const R = 0.62; // outer radius of the body
const BASE_TOP = 0.16;
const SHELL_TOP = 1.72;
export const CAP_TOP = 1.86;

export interface Part {
  obj: Object3D;
  /** offset applied at full explosion */
  explode: Vector3;
  /** 0..1 – when this part starts moving within the explode animation */
  delay: number;
  rest: Vector3;
}

export interface HotspotDef {
  id: string;
  anchor: Object3D;
  normal: Vector3;
  title: string;
  body: string;
  stat: string;
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number, n: number) {
  const pts: Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push(new Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
  }
  return pts;
}

function shadowed<T extends Object3D>(o: T): T {
  o.traverse((c) => { if ((c as Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  return o;
}

export function buildSpeaker() {
  const fabric = fabricTextures();
  const metal = perforatedTextures();
  const grain = grainTexture();

  // ---------- materials ----------
  const shellMat = new MeshPhysicalMaterial({
    color: new Color('#9aab96'), roughness: 0.92, metalness: 0, map: fabric.map, bumpMap: fabric.bump, bumpScale: 1.2,
    sheen: 0.6, sheenRoughness: 0.6, sheenColor: new Color('#ffffff'), clearcoat: 0.01, clearcoatRoughness: 0.3,
    side: DoubleSide,
  });
  const capMat = new MeshPhysicalMaterial({ color: new Color('#77886f'), roughness: 0.5, metalness: 0.2, clearcoat: 0.12, clearcoatRoughness: 0.4 });
  const baseMat = new MeshStandardMaterial({ color: '#1d1f22', roughness: 0.72, metalness: 0.05 });
  const chromeMat = new MeshStandardMaterial({ color: '#d9dcdf', roughness: 0.18, metalness: 1 });
  const strapMat = new MeshPhysicalMaterial({ color: new Color('#45484d'), roughness: 0.62, metalness: 0, bumpMap: grain, bumpScale: 0.01, sheen: 0.3, sheenRoughness: 0.8 });
  const rubberMat = new MeshStandardMaterial({ color: '#151618', roughness: 0.85 });
  const coneMat = new MeshStandardMaterial({ color: '#2a2b2e', roughness: 0.6, metalness: 0.1, side: DoubleSide });
  const ledMat = new MeshStandardMaterial({ color: '#ffffff', emissive: new Color('#ffe9c7'), emissiveIntensity: 1.6, roughness: 0.4 });
  const buttonMat = new MeshStandardMaterial({ color: '#f4f4f2', roughness: 0.5 });

  const root = new Group();
  const parts: Record<string, Part> = {};
  const add = (name: string, obj: Object3D, explode: [number, number, number], delay: number) => {
    shadowed(obj);
    root.add(obj);
    parts[name] = { obj, explode: new Vector3(...explode), delay, rest: obj.position.clone() };
    return obj;
  };

  // ---------- base: graphite foot with a chrome accent ring ----------
  const base = new Group();
  const baseProfile = [new Vector2(0, 0), new Vector2(0.5, 0), ...arc(0.5, 0.07, 0.07, -Math.PI / 2, 0, 8).slice(1), new Vector2(0.57 + 0.045, BASE_TOP), new Vector2(0, BASE_TOP)];
  const baseMesh = new Mesh(new LatheGeometry(baseProfile.map((p) => new Vector2(Math.min(p.x, R - 0.005), p.y)), 96), baseMat);
  base.add(baseMesh);
  const ring = new Mesh(new TorusGeometry(R - 0.004, 0.012, 12, 128), chromeMat);
  ring.rotation.x = Math.PI / 2; ring.position.y = BASE_TOP;
  base.add(ring);
  add('base', base, [0, 0, 0], 0);

  // ---------- body shell: two lathe halves so it can split open ----------
  const N = 48;
  const outer: Vector2[] = [], inner: Vector2[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const y = BASE_TOP + t * (SHELL_TOP - BASE_TOP);
    const r = R + 0.018 * Math.sin(Math.PI * t);
    outer.push(new Vector2(r, y));
    inner.unshift(new Vector2(r - 0.028, y));
  }
  const shellProfile = [...outer, ...inner, outer[0].clone()];
  const crossSection = new Shape(shellProfile.map((p) => p.clone()));
  const makeHalf = (phiStart: number) => {
    const g = new Group();
    g.add(new Mesh(new LatheGeometry(shellProfile, 72, phiStart, Math.PI), shellMat));
    // close the cut faces so the wall thickness reads correctly when the shell opens
    for (const a of [phiStart, phiStart + Math.PI]) {
      const cap = new ShapeGeometry(crossSection);
      cap.rotateY(a - Math.PI / 2);
      g.add(new Mesh(cap, shellMat));
    }
    return g;
  };
  const shellR = makeHalf(0); // x > 0
  const shellL = makeHalf(Math.PI); // x < 0
  add('shellR', shellR, [1.05, 0.25, 0], 0.05);
  add('shellL', shellL, [-1.05, 0.25, 0], 0.05);

  // ---------- passive radiator (bottom, faces down) ----------
  const radiator = new Group();
  const rim = new Mesh(new TorusGeometry(0.47, 0.03, 12, 96), rubberMat); rim.rotation.x = Math.PI / 2;
  const membrane = new Mesh(new CylinderGeometry(0.46, 0.46, 0.02, 72), coneMat);
  const plate = new Mesh(new CylinderGeometry(0.24, 0.24, 0.035, 72), chromeMat);
  plate.position.y = -0.01;
  radiator.add(rim, membrane, plate);
  radiator.position.y = 0.28;
  add('radiator', radiator, [0, 0.3, 0], 0.12);

  // ---------- battery pack ----------
  const battery = new Group();
  const cell = new Mesh(new RoundedBoxGeometry(0.78, 0.3, 0.44, 4, 0.05), new MeshStandardMaterial({ color: '#2b3442', roughness: 0.45, metalness: 0.3 }));
  const label = new Mesh(new PlaneGeometry(0.62, 0.2), new MeshStandardMaterial({ map: batteryLabelTexture(), roughness: 0.6 }));
  label.position.set(0, 0, 0.221);
  battery.add(cell, label);
  battery.position.y = 0.62;
  add('battery', battery, [0, 0.62, 0], 0.2);

  // ---------- main board ----------
  const pcb = new Group();
  const board = new Mesh(new BoxGeometry(0.86, 0.03, 0.66), new MeshStandardMaterial({ map: pcbTexture(), roughness: 0.55 }));
  pcb.add(board);
  const chipMat = new MeshStandardMaterial({ color: '#16181b', roughness: 0.5 });
  const chips: [number, number, number, number][] = [[-0.12, 0.05, 0.2, 0.2], [0.2, -0.1, 0.14, 0.1], [0.22, 0.16, 0.1, 0.1], [-0.3, -0.18, 0.12, 0.08]];
  for (const [x, z, w, d] of chips) {
    const chip = new Mesh(new BoxGeometry(w, 0.03, d), chipMat);
    chip.position.set(x, 0.03, z);
    pcb.add(chip);
  }
  for (let i = 0; i < 5; i++) {
    const cap = new Mesh(new CylinderGeometry(0.03, 0.03, 0.08, 16), new MeshStandardMaterial({ color: i % 2 ? '#c7ccd1' : '#2c4a7a', roughness: 0.35, metalness: 0.6 }));
    cap.position.set(-0.32 + i * 0.07, 0.055, 0.24);
    pcb.add(cap);
  }
  const usb = new Mesh(new RoundedBoxGeometry(0.12, 0.05, 0.1, 2, 0.015), chromeMat);
  usb.position.set(0, 0.04, -0.3);
  pcb.add(usb);
  pcb.position.y = 0.95;
  add('pcb', pcb, [0, 0.9, 0], 0.28);

  // ---------- up-firing woofer ----------
  const woofer = new Group();
  const magnet = new Mesh(new CylinderGeometry(0.2, 0.22, 0.14, 48), new MeshStandardMaterial({ color: '#3b3e42', roughness: 0.3, metalness: 0.9 }));
  magnet.position.y = -0.04;
  const coneProfile = [new Vector2(0.1, 0.03), new Vector2(0.2, 0.07), new Vector2(0.33, 0.13), new Vector2(0.44, 0.18), new Vector2(0.44, 0.175), new Vector2(0.1, 0.025)];
  const cone = new Mesh(new LatheGeometry(coneProfile, 72), coneMat);
  const surround = new Mesh(new TorusGeometry(0.47, 0.032, 12, 96), rubberMat);
  surround.rotation.x = Math.PI / 2; surround.position.y = 0.18;
  const basket = new Mesh(new TorusGeometry(0.52, 0.025, 8, 96), new MeshStandardMaterial({ color: '#4a4d52', roughness: 0.4, metalness: 0.8 }));
  basket.rotation.x = Math.PI / 2; basket.position.y = 0.17;
  const dust = new Mesh(new SphereGeometry(0.11, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new MeshStandardMaterial({ color: '#1a1b1d', roughness: 0.35 }));
  dust.scale.y = 0.45; dust.position.y = 0.03;
  woofer.add(magnet, cone, surround, basket, dust);
  woofer.position.y = 1.3;
  add('woofer', woofer, [0, 1.2, 0], 0.36);

  // ---------- 360° acoustic diffuser (hangs under the cap) ----------
  const diffuser = new Group();
  const diffProfile = [new Vector2(0.001, 0.0), new Vector2(0.06, 0.02), new Vector2(0.2, 0.09), new Vector2(0.4, 0.13), new Vector2(0.5, 0.14), new Vector2(0.5, 0.155), new Vector2(0.001, 0.155)];
  const diff = new Mesh(new LatheGeometry(diffProfile, 72), new MeshStandardMaterial({ color: '#cfd3d7', roughness: 0.22, metalness: 1, side: DoubleSide }));
  diffuser.add(diff);
  diffuser.position.y = 1.55;
  add('diffuser', diffuser, [0, 1.5, 0], 0.44);

  // ---------- top cap with controls and the carry strap ----------
  const cap = new Group();
  const capProfile = [new Vector2(0, SHELL_TOP - 0.02), new Vector2(R - 0.03, SHELL_TOP - 0.02), new Vector2(R + 0.004, SHELL_TOP), ...arc(R + 0.004 - 0.075, CAP_TOP - 0.075, 0.075, 0, Math.PI / 2, 12), new Vector2(0, CAP_TOP)];
  cap.add(new Mesh(new LatheGeometry(capProfile, 128), capMat));
  const led = new Mesh(new TorusGeometry(0.3, 0.009, 10, 128), ledMat);
  led.rotation.x = Math.PI / 2; led.position.y = CAP_TOP + 0.002;
  cap.add(led);
  const play = new Mesh(new CylinderGeometry(0.085, 0.09, 0.016, 48), buttonMat);
  play.position.y = CAP_TOP + 0.006;
  cap.add(play);
  const glyphMat = new MeshStandardMaterial({ color: '#2b2d31', roughness: 0.6 });
  const plusA = new Mesh(new BoxGeometry(0.075, 0.008, 0.016), glyphMat);
  const plusB = plusA.clone(); plusB.rotation.y = Math.PI / 2;
  const plus = new Group(); plus.add(plusA, plusB); plus.position.set(0.19, CAP_TOP + 0.004, 0);
  const minus = new Mesh(new BoxGeometry(0.075, 0.008, 0.016), glyphMat); minus.position.set(-0.19, CAP_TOP + 0.004, 0);
  const tri = new Mesh(new CylinderGeometry(0.028, 0.028, 0.006, 3), glyphMat);
  tri.position.y = CAP_TOP + 0.016; tri.rotation.y = Math.PI / 2;
  cap.add(plus, minus, tri);
  const power = new Mesh(new CapsuleGeometry(0.014, 0.05, 4, 12), ledMat.clone());
  (power.material as MeshStandardMaterial).emissive.set('#7be0a5');
  power.rotation.x = Math.PI / 2; power.position.set(0, CAP_TOP + 0.003, 0.45);
  cap.add(power);

  const strap = new Group();
  const curve = new CatmullRomCurve3([
    new Vector3(-0.32, CAP_TOP - 0.01, 0), new Vector3(-0.35, CAP_TOP + 0.12, 0), new Vector3(-0.24, CAP_TOP + 0.3, 0),
    new Vector3(0, CAP_TOP + 0.37, 0), new Vector3(0.24, CAP_TOP + 0.3, 0), new Vector3(0.35, CAP_TOP + 0.12, 0), new Vector3(0.32, CAP_TOP - 0.01, 0),
  ]);
  const band = new Mesh(new TubeGeometry(curve, 96, 0.026, 16, false), strapMat);
  band.scale.z = 2.3;
  strap.add(band);
  for (const x of [-0.32, 0.32]) {
    const lug = new Mesh(new CylinderGeometry(0.05, 0.06, 0.05, 32), chromeMat);
    lug.position.set(x, CAP_TOP + 0.01, 0);
    strap.add(lug);
  }
  cap.add(strap);
  add('cap', cap, [0, 1.75, 0], 0.5);

  // ---------- hotspots (anchors move with their part) ----------
  const anchor = (parent: Object3D, p: [number, number, number]) => {
    const o = new Object3D(); o.position.set(...p); parent.add(o); return o;
  };
  const a30 = Math.PI / 6;
  const hotspots: HotspotDef[] = [
    {
      id: 'sound', anchor: anchor(shellR, [Math.sin(a30) * (R + 0.02), 1.32, Math.cos(a30) * (R + 0.02)]), normal: new Vector3(Math.sin(a30), 0, Math.cos(a30)),
      title: '360° 사운드', stat: '30W · 52Hz–20kHz',
      body: '위를 향한 우퍼와 알루미늄 음향 디퓨저가 소리를 사방으로 고르게 퍼뜨립니다. 어느 자리에 앉아도 같은 소리를 듣습니다.',
    },
    {
      id: 'touch', anchor: anchor(cap, [0.19, CAP_TOP + 0.02, 0.05]), normal: new Vector3(0, 1, 0.25).normalize(),
      title: '터치 컨트롤', stat: '볼륨 · 재생 · 통화',
      body: '상판을 가볍게 눌러 볼륨과 재생을 조절합니다. 가운데를 길게 누르면 두 번째 기기와 바로 연결이 바뀝니다.',
    },
    {
      id: 'battery', anchor: anchor(battery, [0.22, 0.05, 0.23]), normal: new Vector3(0, 0, 1),
      title: '24시간 배터리', stat: '7,800mAh · USB-C 고속 충전',
      body: '한 번 충전으로 최대 24시간 재생합니다. 20분만 충전해도 3시간을 들을 수 있습니다.',
    },
    {
      id: 'water', anchor: anchor(base, [-Math.sin(0.7) * (R + 0.01), 0.09, Math.cos(0.7) * (R + 0.01)]), normal: new Vector3(-Math.sin(0.7), 0, Math.cos(0.7)),
      title: 'IP67 방수·방진', stat: '수심 1m · 30분',
      body: '모래사장이나 수영장 옆에서도 걱정 없습니다. 물에 빠뜨려도 건져서 헹구면 그대로 쓸 수 있습니다.',
    },
    {
      id: 'strap', anchor: anchor(strap, [0, CAP_TOP + 0.39, 0]), normal: new Vector3(0, 0.6, 1).normalize(),
      title: '분리형 스트랩', stat: '하중 테스트 15kg',
      body: '손목에 걸거나 가방 고리에 매달 수 있습니다. 두 가지 소재 중에서 고르고, 나중에 따로 바꿀 수도 있습니다.',
    },
  ];

  return {
    root, parts, hotspots,
    mats: { shell: shellMat, cap: capMat, strap: strapMat, led: ledMat },
    textures: { fabric, metal, grain },
  };
}
