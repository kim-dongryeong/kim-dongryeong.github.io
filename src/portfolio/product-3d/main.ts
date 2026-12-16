// Product configurator: scene, controls, option state and UI wiring.
import {
  BackSide, BufferAttribute, Color, DirectionalLight, SphereGeometry, MathUtils, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, Vector3, WebGLRenderer, type Texture,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildSpeaker } from './model';
import { contactShadowTexture } from './textures';

import { BASE_PRICE, COLORS, FINISHES, STRAPS } from './options';

const FINISH_PARAMS = {
  fabric: { roughness: 0.92, metalness: 0, sheen: 0.6, bumpScale: 1.2, clearcoat: 0.01 },
  metal: { roughness: 0.34, metalness: 0.82, sheen: 0.01, bumpScale: 1.4, clearcoat: 0.35 },
};
const STRAP_PARAMS = {
  silicone: { roughness: 0.62, bumpScale: 0.002, sheen: 0.3 },
  leather: { roughness: 0.5, bumpScale: 0.9, sheen: 0.05 },
};

const WHITE = new Color('#ffffff');

/** A photo-studio light setup baked into the environment map: soft gradient dome, a large key softbox,
 *  a rim strip and a dim overhead panel (a bright overhead light would blow out the top cap). */
function studioEnvironment() {
  const env = new Scene();
  const dome = new SphereGeometry(20, 32, 16);
  const pos = dome.getAttribute('position');
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / 20; // -1 bottom … 1 top
    const v = t > 0 ? 0.42 + t * 0.12 : 0.42 + t * 0.3;
    cols[i * 3] = v * 1.03; cols[i * 3 + 1] = v; cols[i * 3 + 2] = v * 0.95;
  }
  dome.setAttribute('color', new BufferAttribute(cols, 3));
  env.add(new Mesh(dome, new MeshBasicMaterial({ vertexColors: true, side: BackSide })));
  const box = (w: number, h: number, p: [number, number, number], intensity: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color().setScalar(intensity) }));
    m.position.set(...p);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  box(9, 7, [-9, 5, 8], 4.2); // key, front-left
  box(3, 12, [11, 2, -3], 3.4); // rim strip, right-back
  box(6, 6, [0, 15, 0], 1.1); // dim overhead
  box(10, 4, [4, 1, 12], 1.2); // soft front fill
  return env;
}
const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const won = (n: number) => '₩' + Math.round(n).toLocaleString('ko-KR');
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function initConfigurator() {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = $('#stage');
  const canvas = $<HTMLCanvasElement>('#viewport');

  // ---------------- renderer / scene ----------------
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studioEnvironment(), 0.02).texture;
  scene.environmentIntensity = 1;

  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  const HOME = new Vector3(3.4, 2.5, 5.2);
  camera.position.copy(HOME);

  const key = new DirectionalLight('#fff6ea', 2.0);
  key.position.set(2.5, 6, 3.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = key.shadow.camera.bottom = -3;
  key.shadow.camera.right = key.shadow.camera.top = 3;
  key.shadow.camera.near = 1; key.shadow.camera.far = 14;
  key.shadow.radius = 7;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new DirectionalLight('#dfe8ff', 1.1);
  rim.position.set(-4, 3, -4);
  scene.add(rim);

  const ground = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const blobMat = new MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, depthWrite: false, opacity: 0.6 });
  const blob = new Mesh(new PlaneGeometry(1.9, 1.9), blobMat);
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.002;
  scene.add(blob);

  const speaker = buildSpeaker();
  scene.add(speaker.root);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 3.2;
  controls.maxDistance = 13;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.target.set(0, 1.0, 0);
  controls.autoRotate = !reduceMotion;
  controls.autoRotateSpeed = 1.3;
  controls.update();

  // ---------------- option state ----------------
  const state = { color: COLORS[0], finish: FINISHES[0], strap: STRAPS[0], qty: 1, exploded: false };
  const target = {
    body: new Color(state.color.body), cap: new Color(state.color.cap), strap: new Color(state.strap.color),
    finish: { ...FINISH_PARAMS.fabric }, strapP: { ...STRAP_PARAMS.silicone },
  };
  let finishSwap: { map: Texture; bump: Texture; at: number } | null = null;
  let finishSwapStart = 0;

  function price() {
    return (BASE_PRICE + state.color.extra + state.finish.extra + state.strap.extra) * state.qty;
  }

  // price counter animates from the shown value to the new one
  const priceEl = $('#price');
  let shownPrice = price();
  let priceAnim: number | null = null;
  function updatePrice() {
    const from = shownPrice, to = price();
    if (priceAnim) cancelAnimationFrame(priceAnim);
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / 450);
      shownPrice = from + (to - from) * easeInOut(t);
      priceEl.textContent = won(shownPrice);
      if (t < 1) priceAnim = requestAnimationFrame(step); else priceAnim = null;
    };
    priceAnim = requestAnimationFrame(step);
    $('#price-note').textContent = state.qty > 1 ? `${state.qty}개 · 개당 ${won(price() / state.qty)}` : '무료 배송 · 오늘 주문하면 내일 출발';
  }

  function updateSummary() {
    $('#sel-color').textContent = state.color.name + (state.color.extra ? ` (+${state.color.extra.toLocaleString('ko-KR')}원)` : '');
    $('#sel-finish').textContent = state.finish.name;
    $('#sel-strap').textContent = state.strap.name;
    $('#spec-weight').textContent = `${state.finish.weight}g (스트랩 포함)`;
    $('#spec-finish').textContent = state.finish.id === 'fabric' ? '재활용 폴리에스터 니트 · 발수 코팅' : '아노다이즈드 알루미늄 · 레이저 타공';
  }

  function selectColor(id: string) {
    state.color = COLORS.find((c) => c.id === id)!;
    target.body.set(state.color.body);
    target.cap.set(state.color.cap);
    afterChange();
  }
  function selectFinish(id: string) {
    if (state.finish.id === id) return;
    state.finish = FINISHES.find((f) => f.id === id)!;
    Object.assign(target.finish, FINISH_PARAMS[id as keyof typeof FINISH_PARAMS]);
    const tex = id === 'fabric' ? speaker.textures.fabric : speaker.textures.metal;
    finishSwap = { map: tex.map, bump: tex.bump, at: 0 };
    finishSwapStart = performance.now();
    afterChange();
  }
  function selectStrap(id: string) {
    state.strap = STRAPS.find((s) => s.id === id)!;
    target.strap.set(state.strap.color);
    Object.assign(target.strapP, STRAP_PARAMS[id as keyof typeof STRAP_PARAMS]);
    afterChange();
  }
  function afterChange() {
    syncButtons();
    updatePrice();
    updateSummary();
  }

  function syncButtons() {
    document.querySelectorAll<HTMLButtonElement>('[data-color]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.color === state.color.id)));
    document.querySelectorAll<HTMLButtonElement>('[data-finish]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.finish === state.finish.id)));
    document.querySelectorAll<HTMLButtonElement>('[data-strap]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.strap === state.strap.id)));
  }

  document.querySelectorAll<HTMLButtonElement>('[data-color]').forEach((b) => b.addEventListener('click', () => selectColor(b.dataset.color!)));
  document.querySelectorAll<HTMLButtonElement>('[data-finish]').forEach((b) => b.addEventListener('click', () => selectFinish(b.dataset.finish!)));
  document.querySelectorAll<HTMLButtonElement>('[data-strap]').forEach((b) => b.addEventListener('click', () => selectStrap(b.dataset.strap!)));
  // arrow keys move within each radio group
  document.querySelectorAll<HTMLElement>('[role=radiogroup]').forEach((group) => {
    group.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
      const items = [...group.querySelectorAll<HTMLButtonElement>('[role=radio]')];
      const i = items.indexOf(document.activeElement as HTMLButtonElement);
      if (i < 0) return;
      e.preventDefault();
      const next = items[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length];
      next.focus(); next.click();
    });
  });

  $('#qty-minus').addEventListener('click', () => { state.qty = Math.max(1, state.qty - 1); $('#qty').textContent = String(state.qty); updatePrice(); });
  $('#qty-plus').addEventListener('click', () => { state.qty = Math.min(9, state.qty + 1); $('#qty').textContent = String(state.qty); updatePrice(); });

  // ---------------- toast / cart ----------------
  const toast = $('#toast');
  let toastTimer = 0;
  let cartCount = 0;
  function showToast(html: string) {
    toast.innerHTML = html;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 3600);
  }
  $('#add-to-cart').addEventListener('click', () => {
    cartCount += state.qty;
    const badge = $('#cart-count');
    badge.textContent = String(cartCount);
    badge.hidden = false;
    badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump');
    showToast(`<b>장바구니에 담았어요</b><span>듄 원 · ${state.color.name} / ${state.finish.name} / ${state.strap.name} × ${state.qty}</span><small>데모 페이지라 실제 주문은 되지 않습니다.</small>`);
  });

  // ---------------- toolbar ----------------
  const autoBtn = $<HTMLButtonElement>('#btn-rotate');
  const setAuto = (on: boolean) => { controls.autoRotate = on; autoBtn.setAttribute('aria-pressed', String(on)); };
  setAuto(controls.autoRotate);
  autoBtn.addEventListener('click', () => setAuto(!controls.autoRotate));

  const hint = $('#hint');
  controls.addEventListener('start', () => {
    setAuto(false);
    hint.classList.add('gone');
    camTween = null;
  });

  // camera tween (explode / reset)
  let camTween: { t0: number; dur: number; fromPos: Vector3; toPos: Vector3; fromT: Vector3; toT: Vector3 } | null = null;
  function fitDistance(exploded: boolean) {
    const h = exploded ? 4.9 : 3.3; // visible height (camera looks slightly down, so leave room)
    const w = exploded ? 3.9 : 2.0; // visible width
    const vf = MathUtils.degToRad(camera.fov) / 2;
    const hf = Math.atan(Math.tan(vf) * camera.aspect);
    return Math.max(h / 2 / Math.tan(vf), w / 2 / Math.tan(hf)) * 1.12;
  }
  function flyTo(exploded: boolean, home = false) {
    const toT = new Vector3(0, exploded ? 1.95 : 1.05, 0);
    const dir = home ? HOME.clone().sub(new Vector3(0, 1, 0)).normalize() : camera.position.clone().sub(controls.target).normalize();
    const toPos = toT.clone().add(dir.multiplyScalar(fitDistance(exploded)));
    camTween = { t0: performance.now(), dur: reduceMotion ? 1 : 1200, fromPos: camera.position.clone(), toPos, fromT: controls.target.clone(), toT };
  }

  const explodeBtn = $<HTMLButtonElement>('#btn-explode');
  let explodeT = 0, explodeFrom = 0, explodeTo = 0, explodeStart = 0;
  explodeBtn.addEventListener('click', () => {
    state.exploded = !state.exploded;
    explodeBtn.setAttribute('aria-pressed', String(state.exploded));
    explodeBtn.querySelector('span')!.textContent = state.exploded ? '조립 보기' : '분해도';
    explodeFrom = explodeT; explodeTo = state.exploded ? 1 : 0; explodeStart = performance.now();
    flyTo(state.exploded);
    $('#explode-legend').classList.toggle('show', state.exploded);
  });
  $('#btn-reset').addEventListener('click', () => flyTo(state.exploded, true));

  // ---------------- screenshot ----------------
  $('#btn-shot').addEventListener('click', () => {
    renderer.render(scene, camera);
    const src = renderer.domElement;
    const out = document.createElement('canvas');
    out.width = src.width; out.height = src.height;
    const g = out.getContext('2d')!;
    const grd = g.createRadialGradient(out.width * 0.5, out.height * 0.45, 0, out.width * 0.5, out.height * 0.5, Math.max(out.width, out.height) * 0.75);
    grd.addColorStop(0, '#f6f3ee'); grd.addColorStop(1, '#ddd6cc');
    g.fillStyle = grd; g.fillRect(0, 0, out.width, out.height);
    g.drawImage(src, 0, 0);
    const s = out.width / 900;
    g.fillStyle = 'rgba(28,30,34,0.9)';
    g.font = `700 ${Math.round(22 * s)}px -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
    g.fillText('MORAE 듄 원', 28 * s, out.height - 52 * s);
    g.font = `500 ${Math.round(14 * s)}px -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
    g.fillStyle = 'rgba(28,30,34,0.6)';
    g.fillText(`${state.color.name} · ${state.finish.name} · ${state.strap.name}  —  ${won(price() / state.qty)}`, 28 * s, out.height - 28 * s);
    const a = document.createElement('a');
    a.download = `dune-one-${state.color.id}-${state.finish.id}.png`;
    a.href = out.toDataURL('image/png');
    a.click();
    showToast('<b>이미지를 저장했어요</b><span>지금 보이는 구성 그대로 PNG 파일로 내려받았습니다.</span>');
  });

  // ---------------- hotspots ----------------
  const layer = $('#hotspots');
  const card = $('#hotspot-card');
  let openId: string | null = null;
  const hsEls = speaker.hotspots.map((h, i) => {
    const b = document.createElement('button');
    b.className = 'hotspot';
    b.type = 'button';
    b.setAttribute('aria-label', `${h.title} 설명 보기`);
    b.innerHTML = `<span>${i + 1}</span>`;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      openHotspot(openId === h.id ? null : h.id);
    });
    layer.appendChild(b);
    return b;
  });
  function openHotspot(id: string | null) {
    openId = id;
    hsEls.forEach((el, i) => el.classList.toggle('active', speaker.hotspots[i].id === id));
    if (!id) { card.classList.remove('show'); return; }
    const h = speaker.hotspots.find((x) => x.id === id)!;
    card.innerHTML = `<button class="card-close" type="button" aria-label="닫기">×</button><small>${h.stat}</small><h3>${h.title}</h3><p>${h.body}</p>`;
    card.querySelector('.card-close')!.addEventListener('click', () => openHotspot(null));
    card.classList.add('show');
    setAuto(false);
  }
  stage.addEventListener('pointerdown', (e) => { if (!(e.target as HTMLElement).closest('.hotspot, #hotspot-card')) openHotspot(null); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') openHotspot(null); });

  const tmp = new Vector3(), toCam = new Vector3();
  function placeHotspots(w: number, h: number) {
    speaker.hotspots.forEach((hs, i) => {
      hs.anchor.getWorldPosition(tmp);
      toCam.copy(camera.position).sub(tmp).normalize();
      const facing = hs.normal.dot(toCam);
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * w, y = (-tmp.y * 0.5 + 0.5) * h;
      const el = hsEls[i];
      el.style.transform = `translate(${x}px, ${y}px)`;
      const visible = facing > 0.05 || hs.id === openId;
      el.classList.toggle('hidden', !visible);
      if (hs.id === openId) {
        const cw = card.offsetWidth, ch = card.offsetHeight;
        let cx = x + 22, cy = y - ch / 2;
        if (w < 600) {
          // narrow screens: dock the card above the toolbar so it never covers the model's centre
          cx = 12; cy = h - ch - 72;
        } else {
          if (cx + cw > w - 12) cx = x - cw - 22;
          cx = MathUtils.clamp(cx, 12, Math.max(12, w - cw - 12));
          cy = MathUtils.clamp(cy, 12, Math.max(12, h - ch - 70));
        }
        card.style.transform = `translate(${cx}px, ${cy}px)`;
      }
    });
  }

  // ---------------- resize ----------------
  let W = 1, H = 1;
  const resize = () => {
    W = stage.clientWidth; H = stage.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stage);
  resize();
  // start a little further out on narrow screens
  camera.position.copy(controls.target).add(HOME.clone().sub(controls.target).normalize().multiplyScalar(fitDistance(false)));

  // ---------------- loop ----------------
  let lastNow = performance.now();
  let first = true;
  const { shell, cap, strap, led } = speaker.mats;

  function frame(now: number) {
    const dt = MathUtils.clamp((now - lastNow) / 1000, 0, 0.05);
    lastNow = now;
    const k = 1 - Math.exp(-dt * (reduceMotion ? 40 : 7));

    // colour & finish transitions
    shell.color.lerp(target.body, k);
    shell.sheenColor.copy(shell.color).lerp(WHITE, 0.45);
    cap.color.lerp(target.cap, k);
    strap.color.lerp(target.strap, k);
    shell.roughness += (target.finish.roughness - shell.roughness) * k;
    shell.metalness += (target.finish.metalness - shell.metalness) * k;
    shell.sheen += (target.finish.sheen - shell.sheen) * k;
    shell.bumpScale += (target.finish.bumpScale - shell.bumpScale) * k;
    shell.clearcoat += (target.finish.clearcoat - shell.clearcoat) * k;
    strap.roughness += (target.strapP.roughness - strap.roughness) * k;
    strap.bumpScale += (target.strapP.bumpScale - strap.bumpScale) * k;
    strap.sheen += (target.strapP.sheen - strap.sheen) * k;
    if (finishSwap && now - finishSwapStart > (reduceMotion ? 0 : 180)) {
      shell.map = finishSwap.map; shell.bumpMap = finishSwap.bump;
      finishSwap = null;
    }
    // the status LED breathes slowly
    led.emissiveIntensity = 1.2 + Math.sin(now / 900) * 0.5;

    // explode animation with a per-part stagger
    const et = Math.min(1, (now - explodeStart) / (reduceMotion ? 1 : 1400));
    explodeT = explodeFrom + (explodeTo - explodeFrom) * easeInOut(et);
    for (const p of Object.values(speaker.parts)) {
      // collapsing reverses naturally: the part with the largest delay (the cap) moves first
      const s = easeInOut(MathUtils.clamp((explodeT - p.delay) / 0.5, 0, 1));
      p.obj.position.copy(p.rest).addScaledVector(p.explode, s);
    }
    blobMat.opacity = 0.6 - explodeT * 0.25;

    if (camTween) {
      const t = Math.min(1, (now - camTween.t0) / camTween.dur);
      const e = easeInOut(t);
      camera.position.lerpVectors(camTween.fromPos, camTween.toPos, e);
      controls.target.lerpVectors(camTween.fromT, camTween.toT, e);
      if (t >= 1) camTween = null;
    }
    controls.update(dt);
    renderer.render(scene, camera);
    placeHotspots(W, H);
    if (first) { first = false; stage.classList.add('ready'); }
    requestAnimationFrame(frame);
  }
  afterChange();
  requestAnimationFrame(frame);
}
