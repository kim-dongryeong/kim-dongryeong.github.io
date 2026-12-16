// Scroll-driven story: one pinned SVG whose scenes cross-fade as text steps pass,
// each scene scrubbed by how far its step has scrolled (0..1).
const NS = 'http://www.w3.org/2000/svg';
const C = 299_792_458; // m/s, exact
const AU = 149_597_870_700; // m, exact (IAU 2012)
const E = 0.0167086; // Earth's orbital eccentricity
const YEAR = 365.256; // anomalistic year, days
const PERI_DAY = 3; // perihelion, early January (varies 2–5 Jan)
const TAU = Math.PI * 2;

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

type Attrs = Record<string, string | number>;
function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs = {}, parent?: Element, text?: string): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  if (text !== undefined) e.textContent = text;
  parent?.appendChild(e);
  return e;
}
const set = (e: Element, attrs: Attrs) => { for (const k in attrs) e.setAttribute(k, String(attrs[k])); };

function fmtMS(s: number) {
  const t = Math.round(s);
  const m = Math.floor(t / 60);
  const ss = t % 60;
  return `${m}분 ${String(ss).padStart(2, '0')}초`;
}
function fmtLong(s: number) {
  if (s < 3600) return fmtMS(s);
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  return `${h}시간 ${m}분`;
}
const fmtKm = (km: number) => {
  const man = km / 10_000; // 만 km
  const eok = Math.floor(man / 10_000);
  const rest = Math.round(man - eok * 10_000);
  return `${eok}억 ${rest.toLocaleString('ko-KR')}만 km`;
};

function mulberry(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Scene { g: SVGGElement; update: (p: number) => void }

function sun(parent: Element, x: number, y: number, r: number) {
  const g = el('g', {}, parent);
  el('circle', { cx: x, cy: y, r: r * 2.6, fill: 'url(#sunGlow)' }, g);
  el('circle', { cx: x, cy: y, r, fill: 'url(#sunDisk)' }, g);
  return g;
}
function earth(parent: Element, x: number, y: number, r: number) {
  const g = el('g', {}, parent);
  const glow = el('circle', { cx: x, cy: y, r: r * 1.9, fill: '#4ea3ff', opacity: 0.18 }, g);
  const body = el('circle', { cx: x, cy: y, r, fill: 'url(#earthLit)' }, g);
  return { g, glow, body };
}

// ---------- 1. the journey ----------
function sceneJourney(root: SVGGElement): Scene {
  const g = el('g', { class: 'scene' }, root);
  sun(g, 110, 380, 62);
  earth(g, 690, 380, 15);
  el('line', { x1: 190, y1: 380, x2: 668, y2: 380, stroke: 'rgba(255,255,255,0.22)', 'stroke-dasharray': '2 7', 'stroke-linecap': 'round' }, g);
  el('text', { x: 110, y: 492, 'text-anchor': 'middle', class: 't-lab t-sun' }, g, '태양');
  el('text', { x: 690, y: 425, 'text-anchor': 'middle', class: 't-lab' }, g, '지구');
  el('text', { x: 429, y: 350, 'text-anchor': 'middle', class: 't-sm' }, g, '평균 1억 4,960만 km');
  const trail = el('rect', { x: 190, y: 378, width: 0, height: 4, rx: 2, fill: 'url(#trail)' }, g);
  const photon = el('circle', { cx: 190, cy: 380, r: 6, fill: '#fff6d8', filter: 'url(#glow)' }, g);
  const timer = el('text', { x: 400, y: 590, 'text-anchor': 'middle', class: 't-big' }, g, '0분 00초');
  el('text', { x: 400, y: 628, 'text-anchor': 'middle', class: 't-sm' }, g, '빛이 태양을 떠난 뒤 흐른 시간');
  return {
    g,
    update(p) {
      const t = clamp(p / 0.85);
      const x = lerp(190, 674, t);
      set(photon, { cx: x });
      const tx = Math.max(190, x - 160);
      set(trail, { x: tx, width: x - tx });
      timer.textContent = fmtMS(499 * t);
    },
  };
}

// ---------- 2. seven and a half laps ----------
function sceneLaps(root: SVGGElement): Scene {
  const g = el('g', { class: 'scene' }, root);
  const cx = 400, cy = 370, R = 140, rx = 250, ry = 66, tilt = (-14 * Math.PI) / 180;
  const pt = (t: number) => {
    const x = rx * Math.cos(t), y = ry * Math.sin(t);
    return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)] as const;
  };
  const arc = (a0: number, a1: number) => {
    let d = '';
    for (let i = 0; i <= 60; i++) { const [x, y] = pt(lerp(a0, a1, i / 60)); d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }
    return d;
  };
  el('path', { d: arc(Math.PI, TAU), fill: 'none', stroke: 'rgba(255,220,150,0.25)', 'stroke-width': 2 }, g);
  el('circle', { cx, cy, r: R * 1.25, fill: '#4ea3ff', opacity: 0.08 }, g);
  el('circle', { cx, cy, r: R, fill: 'url(#earthGrad)' }, g);
  for (const k of [-0.6, -0.3, 0, 0.3, 0.6]) el('ellipse', { cx, cy: cy + k * R, rx: R * Math.sqrt(1 - k * k), ry: R * 0.08 * Math.sqrt(1 - k * k), fill: 'none', stroke: 'rgba(255,255,255,0.12)' }, g);
  for (const k of [0.35, 0.75]) el('ellipse', { cx, cy, rx: R * k, ry: R, fill: 'none', stroke: 'rgba(255,255,255,0.1)' }, g);
  el('path', { d: arc(0, Math.PI), fill: 'none', stroke: 'rgba(255,220,150,0.35)', 'stroke-width': 2 }, g);
  const tail = el('path', { fill: 'none', stroke: '#fff1c2', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.85 }, g);
  const photon = el('circle', { r: 7, fill: '#fff6d8', filter: 'url(#glow)' }, g);
  const t1 = el('text', { x: 300, y: 600, 'text-anchor': 'middle', class: 't-big' }, g, '0.00');
  el('text', { x: 300, y: 636, 'text-anchor': 'middle', class: 't-sm' }, g, '초');
  const t2 = el('text', { x: 520, y: 600, 'text-anchor': 'middle', class: 't-big t-sun' }, g, '0.0');
  el('text', { x: 520, y: 636, 'text-anchor': 'middle', class: 't-sm' }, g, '바퀴');
  return {
    g,
    update(p) {
      const t = clamp(p / 0.85);
      const laps = 7.48 * t;
      const a = Math.PI / 2 + laps * TAU; // start at the front
      const [x, y] = pt(a);
      const behind = Math.sin(a) < 0 && Math.hypot(x - cx, y - cy) < R;
      set(photon, { cx: x, cy: y, opacity: behind ? 0.12 : 1 });
      // tail: only the visible part of the last ~0.9 rad
      let d = '';
      let pen = false;
      for (let i = 0; i <= 24; i++) {
        const ta = a - 0.9 * (1 - i / 24);
        const [tx, ty] = pt(ta);
        const hid = Math.sin(ta) < 0 && Math.hypot(tx - cx, ty - cy) < R;
        if (hid || t === 0) { pen = false; continue; }
        d += `${pen ? 'L' : 'M'}${tx.toFixed(1)} ${ty.toFixed(1)}`;
        pen = true;
      }
      set(tail, { d: d || 'M0 0' });
      t1.textContent = t.toFixed(2);
      t2.textContent = laps.toFixed(1);
    },
  };
}

// ---------- 3. the division ----------
function sceneEquation(root: SVGGElement): Scene {
  const g = el('g', { class: 'scene' }, root);
  const rows: [string, string, number, string][] = [
    ['149,597,870,700 m', '태양–지구 평균 거리 (1 AU)', 250, 't-mid'],
    ['÷ 299,792,458 m/s', '빛의 속력', 360, 't-mid'],
    ['= 499.0 초', '', 480, 't-big'],
    ['= 8분 19초', '', 580, 't-big t-sun'],
  ];
  el('line', { x1: 170, y1: 400, x2: 630, y2: 400, stroke: 'rgba(255,255,255,0.25)' }, g);
  const items = rows.map(([v, lab, y, cls]) => {
    const gg = el('g', { opacity: 0 }, g);
    el('text', { x: 400, y, 'text-anchor': 'middle', class: cls }, gg, v);
    if (lab) el('text', { x: 400, y: y + 30, 'text-anchor': 'middle', class: 't-sm' }, gg, lab);
    return gg;
  });
  return {
    g,
    update(p) {
      items.forEach((it, i) => {
        const o = clamp((p - i * 0.17) / 0.14);
        set(it, { opacity: o, transform: `translate(0 ${(1 - ease(o)) * 14})` });
      });
    },
  };
}

// ---------- 4. inside the Sun ----------
function sceneInterior(root: SVGGElement): Scene {
  const g = el('g', { class: 'scene' }, root);
  const cx = 320, cy = 400, R = 270;
  el('circle', { cx, cy, r: R * 1.18, fill: 'url(#sunGlow)', opacity: 0.6 }, g);
  el('circle', { cx, cy, r: R, fill: 'url(#convGrad)' }, g);
  el('circle', { cx, cy, r: R * 0.7, fill: 'url(#radGrad)' }, g);
  el('circle', { cx, cy, r: R * 0.25, fill: 'url(#coreGrad)' }, g);
  el('circle', { cx, cy, r: R * 0.7, fill: 'none', stroke: 'rgba(120,40,0,0.35)', 'stroke-dasharray': '3 5' }, g);
  // random walk through the radiative zone (deterministic)
  const rnd = mulberry(7);
  let x = cx, y = cy;
  let d = `M${x} ${y}`;
  let len = 0;
  for (let i = 0; i < 4000; i++) {
    const a = rnd() * TAU;
    const s = 7 + rnd() * 6;
    const nx = x + Math.cos(a) * s, ny = y + Math.sin(a) * s;
    // a slight outward drift so the walk escapes in a readable number of steps
    const dx = nx - cx, dy = ny - cy, r = Math.hypot(dx, dy) || 1;
    x = nx + (dx / r) * 1.6; y = ny + (dy / r) * 1.6;
    len += s + 1.6;
    d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
    if (Math.hypot(x - cx, y - cy) > R * 0.7) break;
  }
  const walk = el('path', { d, fill: 'none', stroke: '#7a2a00', 'stroke-width': 1.6, 'stroke-linejoin': 'round', opacity: 0.85, 'stroke-dasharray': `${len} ${len}`, 'stroke-dashoffset': len }, g);
  const walkDot = el('circle', { r: 5, fill: '#fff', filter: 'url(#glow)' }, g);
  // convection cells: rolling loops between 0.7R and R
  const conv = el('g', { opacity: 0 }, g);
  for (let i = 0; i < 9; i++) {
    const a = (-0.25 + i * 0.29) * Math.PI;
    const rr = R * 0.85;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
    el('ellipse', { cx: px, cy: py, rx: R * 0.13, ry: R * 0.09, transform: `rotate(${(a * 180) / Math.PI} ${px} ${py})`, fill: 'none', stroke: 'rgba(110,30,0,0.45)', 'stroke-width': 2, 'stroke-dasharray': '10 6' }, conv);
  }
  const ray = el('line', { stroke: '#fff4c8', 'stroke-width': 4, 'stroke-linecap': 'round', filter: 'url(#glow)', opacity: 0 }, g);
  // labels
  const lab = (x1: number, y1: number, x2: number, y2: number, t1: string, t2: string) => {
    const lg = el('g', { opacity: 0 }, g);
    el('line', { x1, y1, x2, y2, stroke: 'rgba(255,255,255,0.55)' }, lg);
    el('circle', { cx: x1, cy: y1, r: 3, fill: '#fff' }, lg);
    el('text', { x: x2 + 8, y: y2 - 4, class: 't-lab' }, lg, t1);
    el('text', { x: x2 + 8, y: y2 + 18, class: 't-sm' }, lg, t2);
    return lg;
  };
  const L1 = lab(cx + 30, cy - 40, 606, 210, '핵', '약 1,500만 K');
  const L2 = lab(cx + R * 0.5, cy + 60, 606, 420, '복사층', '수만~수십만 년 헤맴');
  const L3 = lab(cx + R * 0.82, cy + R * 0.4, 606, 560, '대류층', '기체가 끓어오름');
  const L4 = lab(cx + R * 0.66, cy - R * 0.75, 606, 100, '광구(표면)', '약 5,772 K');
  return {
    g,
    update(p) {
      const w = clamp(p / 0.55);
      set(walk, { 'stroke-dashoffset': len * (1 - w) });
      const pt = walk.getPointAtLength(len * w);
      set(walkDot, { cx: pt.x, cy: pt.y, opacity: w > 0 && w < 1 ? 1 : 0 });
      set(L1, { opacity: clamp(p / 0.08) });
      set(L2, { opacity: clamp((p - 0.15) / 0.1) });
      const c = clamp((p - 0.5) / 0.15);
      set(conv, { opacity: c, transform: `rotate(${c * 25} ${cx} ${cy})` });
      set(L3, { opacity: c });
      const r = clamp((p - 0.68) / 0.22);
      const a = -0.95;
      const r0 = R * 0.98, r1 = R * 0.98 + r * 210;
      set(ray, { x1: cx + Math.cos(a) * r0, y1: cy + Math.sin(a) * r0, x2: cx + Math.cos(a) * r1, y2: cy + Math.sin(a) * r1, opacity: r > 0 ? 1 : 0 });
      set(L4, { opacity: r });
    },
  };
}

// ---------- 5. passing the planets ----------
function scenePlanets(root: SVGGElement): Scene {
  const g = el('g', { class: 'scene' }, root);
  const y = 400, x0 = 72, k = 428; // px per AU
  const X = (a: number) => x0 + a * k;
  sun(g, 28, y, 36);
  el('line', { x1: x0, y1: y, x2: 780, y2: y, stroke: 'rgba(255,255,255,0.18)' }, g);
  for (let a = 0.25; a < 1.65; a += 0.25) el('line', { x1: X(a), y1: y - 5, x2: X(a), y2: y + 5, stroke: 'rgba(255,255,255,0.2)' }, g);
  const planets: [string, number, number, string, number][] = [
    ['수성', 0.387, 193.2, '#b9a99a', 5],
    ['금성', 0.723, 360.9, '#e8c48a', 8],
    ['지구', 1, 499.0, '#4ea3ff', 8.5],
    ['화성', 1.524, 760.3, '#e0703f', 6],
  ];
  const marks = planets.map(([name, a, s, col, r]) => {
    const pg = el('g', { opacity: 0.35 }, g);
    el('circle', { cx: X(a), cy: y, r, fill: col }, pg);
    el('text', { x: X(a), y: y - 26, 'text-anchor': 'middle', class: 't-lab' }, pg, name);
    const tt = el('text', { x: X(a), y: y + 40, 'text-anchor': 'middle', class: 't-lab t-sun', opacity: 0 }, pg, fmtMS(s));
    return { pg, tt, a };
  });
  const trail = el('rect', { x: x0, y: y - 2, height: 4, width: 0, rx: 2, fill: 'url(#trail)' }, g);
  const photon = el('circle', { cx: x0, cy: y, r: 6, fill: '#fff6d8', filter: 'url(#glow)' }, g);
  const timer = el('text', { x: 430, y: 220, 'text-anchor': 'middle', class: 't-big' }, g, '0분 00초');
  el('text', { x: 430, y: 256, 'text-anchor': 'middle', class: 't-sm' }, g, '태양을 떠난 뒤 (거리는 실제 비율)');
  el('text', { x: 780, y: 560, 'text-anchor': 'end', class: 't-sm' }, g, '목성까지 약 43분 · 해왕성까지 약 4시간 10분 →');
  return {
    g,
    update(p) {
      const t = clamp(p / 0.85);
      const a = t * 1.62;
      const x = X(a);
      set(photon, { cx: x });
      const tx = Math.max(x0, x - 150);
      set(trail, { x: tx, width: x - tx });
      timer.textContent = fmtMS((a * AU) / C);
      for (const m of marks) {
        const on = a >= m.a;
        set(m.pg, { opacity: on ? 1 : 0.35 });
        set(m.tt, { opacity: on ? 1 : 0 });
      }
    },
  };
}

// ---------- 6. the elliptical orbit (interactive) ----------
function solveKepler(M: number) {
  let Ea = M;
  for (let i = 0; i < 8; i++) Ea -= (Ea - E * Math.sin(Ea) - M) / (1 - E * Math.cos(Ea));
  return Ea;
}
const MONTH_START = [1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
function dayLabel(day: number) {
  let m = 11;
  while (m > 0 && MONTH_START[m] > day) m--;
  return `${m + 1}월 ${day - MONTH_START[m] + 1}일`;
}
function orbitAt(day: number) {
  const M = (TAU * (day - PERI_DAY)) / YEAR;
  const Ea = solveKepler(((M % TAU) + TAU) % TAU);
  const r = 1 - E * Math.cos(Ea); // AU
  const nu = 2 * Math.atan2(Math.sqrt(1 + E) * Math.sin(Ea / 2), Math.sqrt(1 - E) * Math.cos(Ea / 2));
  return { r, nu };
}
function dayFromNu(nu: number) {
  const Ea = 2 * Math.atan(Math.sqrt((1 - E) / (1 + E)) * Math.tan(nu / 2));
  let M = Ea - E * Math.sin(Ea);
  M = ((M % TAU) + TAU) % TAU;
  let day = Math.round(PERI_DAY + (M / TAU) * YEAR);
  if (day > 365) day -= 365;
  if (day < 1) day += 365;
  return day;
}

function sceneOrbit(root: SVGGElement, svg: SVGSVGElement, onDay: (d: number) => void): Scene & { setDay: (d: number) => void } {
  const g = el('g', { class: 'scene' }, root);
  const A = 270; // px for 1 AU
  const cx = 400, cy = 390;
  const sx = cx - A * E, sy = cy; // the Sun sits at a focus; perihelion is on the left
  el('ellipse', { cx, cy, rx: A, ry: A * Math.sqrt(1 - E * E), fill: 'none', stroke: 'rgba(255,255,255,0.28)', 'stroke-width': 1.5 }, g);
  const pos = (r: number, nu: number) => [sx - A * r * Math.cos(nu), sy + A * r * Math.sin(nu)] as const;
  for (let m = 0; m < 12; m++) {
    const { r, nu } = orbitAt(MONTH_START[m]);
    const [x, y] = pos(r, nu);
    const ux = (x - sx) / (A * r), uy = (y - sy) / (A * r);
    el('line', { x1: x - ux * 5, y1: y - uy * 5, x2: x + ux * 5, y2: y + uy * 5, stroke: 'rgba(255,255,255,0.4)' }, g);
    el('text', { x: x + ux * 26, y: y + uy * 26 + 5, 'text-anchor': 'middle', class: 't-sm' }, g, `${m + 1}월`);
  }
  const [px, py] = pos(1 - E, 0);
  const [ax, ay] = pos(1 + E, Math.PI);
  el('text', { x: px + 14, y: py - 12, class: 't-sm t-sun' }, g, '근일점');
  el('text', { x: ax - 14, y: ay - 12, 'text-anchor': 'end', class: 't-sm t-sun' }, g, '원일점');
  const link = el('line', { stroke: 'url(#beam)', 'stroke-width': 3 }, g);
  sun(g, sx, sy, 34);
  const e = earth(g, 0, 0, 14);
  e.g.classList.add('drag');
  const hit = el('circle', { r: 34, fill: 'transparent', class: 'drag' }, e.g);
  const big = el('text', { x: cx, y: cy + 92, 'text-anchor': 'middle', class: 't-mid' }, g, '');
  const small = el('text', { x: cx, y: cy + 120, 'text-anchor': 'middle', class: 't-sm' }, g, '');
  el('text', { x: cx, y: 760, 'text-anchor': 'middle', class: 't-sm' }, g, '지구를 끌어 보세요 · 궤도는 실제 비율(거의 원처럼 보입니다)');

  function setDay(day: number) {
    const { r, nu } = orbitAt(day);
    const [x, y] = pos(r, nu);
    set(e.body, { cx: x, cy: y });
    set(e.glow, { cx: x, cy: y });
    set(hit, { cx: x, cy: y });
    set(link, { x1: sx, y1: sy, x2: x, y2: y });
    const s = (r * AU) / C;
    big.textContent = fmtMS(s);
    small.textContent = `${dayLabel(day)} · ${fmtKm((r * AU) / 1000)}`;
  }
  // dragging Earth around its orbit
  let dragging = false;
  const toSvg = (ev: PointerEvent) => {
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    return pt.matrixTransform(svg.getScreenCTM()!.inverse());
  };
  e.g.addEventListener('pointerdown', (ev) => { dragging = true; (ev.target as Element).setPointerCapture?.(ev.pointerId); ev.preventDefault(); });
  e.g.addEventListener('pointermove', (ev) => {
    if (!dragging) return;
    const q = toSvg(ev);
    const nu = Math.atan2(q.y - sy, -(q.x - sx));
    onDay(dayFromNu(nu));
  });
  const end = () => { dragging = false; };
  e.g.addEventListener('pointerup', end);
  e.g.addEventListener('pointercancel', end);
  return { g, update() {}, setDay };
}

// ---------- 7. the atmosphere ----------
function sceneSky(root: SVGGElement): Scene {
  const g = el('g', { class: 'scene' }, root);
  const sky = el('rect', { x: -400, y: -200, width: 1600, height: 1200, fill: 'url(#sky)', opacity: 0 }, g);
  const ER = 1400, ecx = 400, ecy = 620 + ER;
  el('circle', { cx: ecx, cy: ecy, r: ER + 110, fill: '#5aa7ff', opacity: 0.16 }, g);
  el('circle', { cx: ecx, cy: ecy, r: ER + 55, fill: '#5aa7ff', opacity: 0.12 }, g);
  el('circle', { cx: ecx, cy: ecy, r: ER, fill: '#0f2a1f' }, g);
  el('circle', { cx: ecx, cy: ecy, r: ER, fill: 'none', stroke: '#3c8a5a', 'stroke-width': 3 }, g);
  el('line', { x1: 40, y1: 510, x2: 760, y2: 510, stroke: 'rgba(255,255,255,0.3)', 'stroke-dasharray': '4 6' }, g);
  el('text', { x: 760, y: 500, 'text-anchor': 'end', class: 't-sm' }, g, '고도 100 km (카르만 선)');
  // incoming ray: space part (white) then atmosphere part (warm)
  const sx0 = 150, sy0 = 60, ex = 470, ey = 622;
  const hitT = (510 - sy0) / (ey - sy0);
  const hx = lerp(sx0, ex, hitT);
  const rayA = el('line', { x1: sx0, y1: sy0, x2: sx0, y2: sy0, stroke: '#fff6d8', 'stroke-width': 4, 'stroke-linecap': 'round', filter: 'url(#glow)' }, g);
  const rayB = el('line', { x1: hx, y1: 510, x2: hx, y2: 510, stroke: '#ffcf70', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, g);
  // scattered blue
  const rnd = mulberry(11);
  const scat = Array.from({ length: 26 }, (_, i) => {
    const t = (i + 0.5) / 26;
    const x = lerp(hx, ex, t), y = lerp(510, ey, t);
    const a = rnd() * TAU, l = 26 + rnd() * 40;
    return { t, line: el('line', { x1: x, y1: y, x2: x + Math.cos(a) * l, y2: y + Math.sin(a) * l, stroke: '#7cc0ff', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0 }, g) };
  });
  const timer = el('text', { x: 560, y: 420, 'text-anchor': 'middle', class: 't-mid' }, g, '');
  // λ⁻⁴ bars
  const bars = el('g', { opacity: 0 }, g);
  el('text', { x: 440, y: 92, class: 't-lab' }, bars, '흩어지는 정도 (레일리 산란)');
  el('rect', { x: 440, y: 110, width: 5.86 * 50, height: 16, rx: 3, fill: '#5aa7ff' }, bars);
  el('text', { x: 440, y: 148, class: 't-sm' }, bars, '파란빛 450 nm · 약 5.9배');
  el('rect', { x: 440, y: 166, width: 50, height: 16, rx: 3, fill: '#ff6a4a' }, bars);
  el('text', { x: 440, y: 204, class: 't-sm' }, bars, '빨간빛 700 nm · 1');
  return {
    g,
    update(p) {
      const a = clamp(p / 0.3);
      set(rayA, { x2: lerp(sx0, hx, a), y2: lerp(sy0, 510, a) });
      const b = clamp((p - 0.3) / 0.3);
      set(rayB, { x2: lerp(hx, ex, b), y2: lerp(510, ey, b), opacity: b > 0 ? 1 : 0 });
      for (const s of scat) set(s.line, { opacity: b >= s.t ? 0.9 : 0 });
      timer.textContent = b > 0 ? `${(0.000334 * b).toFixed(4)}초` : '';
      set(sky, { opacity: 0.55 * clamp((p - 0.45) / 0.3) });
      set(bars, { opacity: clamp((p - 0.62) / 0.15) });
    },
  };
}

// ---------- 8. the eye ----------
function sceneEye(root: SVGGElement): Scene {
  const g = el('g', { class: 'scene' }, root);
  const cx = 450, cy = 400, R = 190;
  el('circle', { cx, cy, r: R, fill: '#121a33', stroke: '#c9d3ea', 'stroke-width': 3 }, g);
  el('path', { d: `M${cx + R * Math.cos(-1.05)} ${cy + R * Math.sin(-1.05)} A${R} ${R} 0 0 1 ${cx + R * Math.cos(1.05)} ${cy + R * Math.sin(1.05)}`, fill: 'none', stroke: '#e0506b', 'stroke-width': 8, 'stroke-linecap': 'round' }, g);
  el('path', { d: `M${cx - R * 0.82} ${cy - R * 0.57} A ${R * 0.62} ${R * 0.62} 0 0 0 ${cx - R * 0.82} ${cy + R * 0.57}`, fill: 'rgba(160,210,255,0.12)', stroke: '#c9d3ea', 'stroke-width': 3 }, g);
  el('path', { d: `M${cx + R * 0.97} ${cy + 18} L ${cx + R + 140} ${cy + 60}`, stroke: '#e0a35c', 'stroke-width': 18, 'stroke-linecap': 'round', opacity: 0.7 }, g);
  const pupil = 26;
  el('line', { x1: cx - R * 0.78, y1: cy - R * 0.55, x2: cx - R * 0.78, y2: cy - pupil, stroke: '#6b8f5e', 'stroke-width': 9, 'stroke-linecap': 'round' }, g);
  el('line', { x1: cx - R * 0.78, y1: cy + pupil, x2: cx - R * 0.78, y2: cy + R * 0.55, stroke: '#6b8f5e', 'stroke-width': 9, 'stroke-linecap': 'round' }, g);
  el('ellipse', { cx: cx - R * 0.6, cy, rx: 22, ry: 62, fill: 'rgba(220,235,255,0.35)', stroke: '#dbe6ff', 'stroke-width': 2 }, g);
  const focusX = cx + R - 4, focusY = cy;
  const lensX = cx - R * 0.6;
  const rays = [-20, 0, 20].map((dy) => {
    const pts = [[0, cy + dy], [lensX, cy + dy], [focusX, focusY]];
    const len = Math.hypot(pts[1][0] - pts[0][0], 0) + Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]);
    const path = el('path', { d: `M${pts[0][0]} ${pts[0][1]} L${pts[1][0]} ${pts[1][1]} L${pts[2][0]} ${pts[2][1]}`, fill: 'none', stroke: '#fff2c4', 'stroke-width': 2.5, 'stroke-dasharray': `${len} ${len}`, 'stroke-dashoffset': len, opacity: 0.9 }, g);
    return { path, len };
  });
  const spot = el('circle', { cx: focusX, cy: focusY, r: 9, fill: '#fff6d8', filter: 'url(#glow)', opacity: 0 }, g);
  const signal = el('path', { d: `M${cx + R * 0.97} ${cy + 18} L ${cx + R + 140} ${cy + 60}`, stroke: '#fff2c4', 'stroke-width': 3, 'stroke-dasharray': '6 10', fill: 'none', opacity: 0 }, g);
  const lab = (x: number, y: number, t1: string, t2 = '', anchor = 'start') => {
    const lg = el('g', { opacity: 0 }, g);
    el('text', { x, y, class: 't-lab', 'text-anchor': anchor }, lg, t1);
    if (t2) el('text', { x, y: y + 20, class: 't-sm', 'text-anchor': anchor }, lg, t2);
    return lg;
  };
  const labels = [
    { g: lab(cx - R * 1.12, cy - R * 0.5, '각막', '', 'end'), at: 0.08 },
    { g: lab(cx - R * 0.78, cy + R * 0.55 + 44, '동공', '지름 약 2~8 mm', 'middle'), at: 0.18 },
    { g: lab(lensX + 6, cy - 76, '수정체', '', 'start'), at: 0.3 },
    { g: lab(cx + R * 0.45, cy - R - 64, '망막', '막대세포 약 1억 2천만 개'), at: 0.62 },
    { g: lab(cx + R * 0.45, cy - R - 24, '', '원뿔세포 약 600만 개'), at: 0.62 },
    { g: lab(cx + R + 80, cy + 112, '시신경 → 뇌', '', 'middle'), at: 0.82 },
  ];
  const ruler = el('g', { opacity: 0 }, g);
  el('line', { x1: cx - R * 0.95, y1: cy + R + 30, x2: cx + R, y2: cy + R + 30, stroke: 'rgba(255,255,255,0.5)' }, ruler);
  el('text', { x: cx, y: cy + R + 56, 'text-anchor': 'middle', class: 't-lab t-sun' }, ruler, '앞뒤 약 24 mm · 빛으로 약 0.1나노초');
  return {
    g,
    update(p) {
      const r = clamp((p - 0.05) / 0.55);
      for (const ry of rays) set(ry.path, { 'stroke-dashoffset': ry.len * (1 - r) });
      set(spot, { opacity: r >= 1 ? 1 : 0 });
      set(signal, { opacity: clamp((p - 0.78) / 0.1), 'stroke-dashoffset': -p * 120 });
      for (const l of labels) set(l.g, { opacity: clamp((p - l.at) / 0.1) });
      set(ruler, { opacity: clamp((p - 0.45) / 0.12) });
    },
  };
}

// ---------- 9. if the Sun vanished ----------
function sceneVanish(root: SVGGElement): Scene {
  const g = el('g', { class: 'scene' }, root);
  const sxp = 110, syp = 380, ex = 690;
  const beam = el('rect', { x: sxp, y: syp - 40, width: ex - sxp, height: 80, fill: 'url(#beam)' }, g);
  const s = sun(g, sxp, syp, 62);
  const ghost = el('circle', { cx: sxp, cy: syp, r: 62, fill: 'none', stroke: 'rgba(255,255,255,0.35)', 'stroke-dasharray': '4 6', opacity: 0 }, g);
  const front = el('line', { x1: sxp, y1: syp - 70, x2: sxp, y2: syp + 70, stroke: '#fff', 'stroke-width': 2, opacity: 0 }, g);
  const e = earth(g, ex, syp, 15);
  const timer = el('text', { x: 400, y: 590, 'text-anchor': 'middle', class: 't-big' }, g, '');
  const cap = el('text', { x: 400, y: 628, 'text-anchor': 'middle', class: 't-sm' }, g, '');
  return {
    g,
    update(p) {
      const gone = p > 0.12;
      set(s, { opacity: gone ? 0 : 1, style: reduceMotion ? '' : 'transition: opacity .5s' });
      set(ghost, { opacity: gone ? 1 : 0 });
      const t = clamp((p - 0.15) / 0.7);
      const fx = lerp(sxp, ex, t);
      set(beam, { x: gone ? fx : sxp, width: Math.max(0, ex - (gone ? fx : sxp)) });
      set(front, { x1: fx, x2: fx, opacity: gone && t < 1 ? 0.6 : 0 });
      const dark = t >= 1;
      set(e.body, { fill: dark ? '#0b1530' : 'url(#earthLit)' });
      set(e.glow, { opacity: dark ? 0 : 0.18 });
      if (!gone) { timer.textContent = '지금'; cap.textContent = '태양이 아직 빛나고 있습니다'; }
      else if (!dark) { timer.textContent = fmtMS(499 * t); cap.textContent = '태양이 사라진 뒤 — 지구에는 아직 햇빛이 옵니다'; }
      else { timer.textContent = '8분 19초'; cap.textContent = '마지막 햇빛이 지나갔습니다. 이제야 어두워집니다'; }
    },
  };
}

// ---------- starfield ----------
function stars(canvas: HTMLCanvasElement) {
  const draw = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);
    const rnd = mulberry(42);
    const n = Math.round((w * h) / 2600);
    for (let i = 0; i < n; i++) {
      const r = rnd() < 0.92 ? 0.6 + rnd() * 0.6 : 1.2 + rnd() * 0.8;
      ctx.globalAlpha = 0.25 + rnd() * 0.6;
      ctx.fillStyle = rnd() < 0.15 ? '#ffe3b0' : '#dfe8ff';
      ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, r, 0, TAU); ctx.fill();
    }
  };
  draw();
  let tm = 0;
  addEventListener('resize', () => { clearTimeout(tm); tm = window.setTimeout(draw, 150); });
}

export function init() {
  // live departure time in the hero
  const dep = document.getElementById('depart')!;
  const tick = () => {
    const d = new Date(Date.now() - 499_000);
    dep.textContent = d.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
    dep.setAttribute('datetime', d.toISOString());
  };
  tick();
  setInterval(tick, 1000);

  stars(document.getElementById('stars') as HTMLCanvasElement);
  const svg = document.getElementById('g') as unknown as SVGSVGElement;
  const root = el('g', {}, svg);

  const daySlider = document.getElementById('day') as HTMLInputElement;
  const oDate = document.getElementById('o-date')!, oDist = document.getElementById('o-dist')!, oTime = document.getElementById('o-time')!;
  let orbit: ReturnType<typeof sceneOrbit>;
  const setDay = (day: number) => {
    daySlider.value = String(day);
    const { r } = orbitAt(day);
    const s = (r * AU) / C;
    oDate.textContent = dayLabel(day);
    oDist.textContent = fmtKm((r * AU) / 1000);
    oTime.textContent = fmtMS(s);
    daySlider.setAttribute('aria-valuetext', `${dayLabel(day)}, 빛이 걸리는 시간 ${fmtMS(s)}`);
    orbit.setDay(day);
  };
  orbit = sceneOrbit(root, svg, setDay);

  const scenes: Scene[] = [sceneJourney(root), sceneLaps(root), sceneEquation(root), sceneInterior(root), scenePlanets(root)];
  scenes.push(orbit, sceneSky(root), sceneEye(root), sceneVanish(root));
  // keep the orbit group in story order (it was created first so its drag handler exists before setDay runs)
  root.appendChild(orbit.g);

  // today's date as the orbit's starting point
  const now = new Date();
  const doy = Math.min(365, Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / 86400000));
  setDay(doy);
  daySlider.addEventListener('input', () => setDay(Number(daySlider.value)));

  // planet chips
  const out = document.getElementById('planet-out')!;
  const chips = [...document.querySelectorAll<HTMLButtonElement>('.chips button')];
  for (const b of chips) {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      for (const o of chips) o.setAttribute('aria-pressed', String(o === b));
      const t = Number(b.dataset.t);
      out.innerHTML = `태양에서 ${b.dataset.n}까지(평균 ${b.dataset.a} AU) 빛으로 <b>${fmtLong(t)}</b>. 지구까지의 ${(t / 499).toFixed(1)}배입니다.`;
    });
  }

  // ---------- scroll driver ----------
  const steps = [...document.querySelectorAll<HTMLElement>('.step')];
  let active = -1;
  const show = (i: number) => {
    if (i === active) return;
    scenes.forEach((s, k) => s.g.classList.toggle('on', k === i));
    active = i;
  };
  const wide = matchMedia('(min-width: 960px)');
  let queued = false;
  const frame = () => {
    queued = false;
    const vh = innerHeight;
    const line = vh * (wide.matches ? 0.5 : 0.7);
    let cur = 0;
    steps.forEach((st, i) => {
      const r = st.getBoundingClientRect();
      if (r.top <= line) cur = i;
      const p = clamp((line - r.top) / r.height);
      const sceneIdx = Number(st.dataset.scene);
      scenes[sceneIdx].update(reduceMotion ? 1 : p);
    });
    show(Number(steps[cur].dataset.scene));
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  scenes.forEach((s) => s.update(reduceMotion ? 1 : 0));
  frame();
}
