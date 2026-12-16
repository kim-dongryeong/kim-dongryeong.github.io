// Poster model and the six generative algorithms.
// All geometry lives in "poster units": the sheet is 1000 units wide and 1000·√2 tall (the ISO A-series ratio),
// so one scene renders identically on a 400-pixel preview, an A3 300 dpi PNG, or an SVG.
import { Rng, makeNoise, fbm, type Noise2 } from './rng';
import type { ColorRef, Slot } from './palettes';

export const W = 1000;
export const H = 1000 * Math.SQRT2;

export type Layout = 'caption' | 'bleed' | 'plain';
export type Font = 'sans' | 'serif';

export interface Params {
  algo: string;
  seed: string;
  palette: string;
  density: number; // 0..1
  stroke: number; // 0..1
  grain: number; // 0..1
  title: string;
  subtitle: string;
  layout: Layout;
  font: Font;
}

export interface Rect { x: number; y: number; w: number; h: number }

export type Shape =
  | { k: 'rect'; x: number; y: number; w: number; h: number; fill?: ColorRef; stroke?: ColorRef; sw?: number; a?: number }
  | { k: 'circle'; x: number; y: number; r: number; fill?: ColorRef; stroke?: ColorRef; sw?: number; a?: number }
  | { k: 'path'; pts: number[]; closed?: boolean; fill?: ColorRef; stroke?: ColorRef; sw?: number; a?: number }
  | { k: 'sector'; x: number; y: number; r: number; a0: number; a1: number; fill: ColorRef; a?: number };

/** A per-pixel algorithm: `field` is the expensive part (cached by the preview), `shade` turns a field value into a colour. */
export interface Raster {
  field: (x: number, y: number) => number;
  shade: (v: number, rgb: [number, number, number][], stroke: number, out: Uint8ClampedArray, o: number) => void;
}

export interface Scene {
  art: Rect;
  artBg: ColorRef;
  shapes: Shape[];
  raster?: Raster;
}

export interface Algo {
  id: string;
  name: string;
  en: string;
  blurb: string;
  vector: boolean;
  build: (rng: Rng, noise: Noise2, art: Rect, density: number, stroke: number) => Omit<Scene, 'art'>;
}

const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const ACCENTS: Slot[] = [2, 3, 4, 5, 6];

export function artRect(layout: Layout): Rect {
  if (layout === 'bleed') return { x: 0, y: 0, w: W, h: H };
  if (layout === 'plain') return { x: 90, y: 90, w: W - 180, h: H - 180 };
  return { x: 70, y: 70, w: W - 140, h: H - 70 - 270 };
}

// ---------------------------------------------------------------------------
// 1. Flow field — evenly spaced streamlines through a noise-driven vector field
// ---------------------------------------------------------------------------
const flow: Algo = {
  id: 'flow', name: '흐름', en: 'Flow Field', vector: true,
  blurb: '잡음(노이즈)으로 만든 바람길을 따라 선을 흘려 보내고, 선끼리 너무 가까워지면 멈추게 해 고른 간격의 물결을 만듭니다.',
  build(rng, noise, art, d, s) {
    const sep = lerp(24, 6.5, d);
    const step = 2.4;
    const maxSteps = Math.round(lerp(160, 420, rng.next()));
    const freq = rng.float(0.0011, 0.0028);
    const turns = rng.float(0.55, 1.5);
    const rot = rng.float(0, TAU);
    const swirl = rng.chance(0.45) ? { x: rng.float(art.x, art.x + art.w), y: rng.float(art.y, art.y + art.h * 0.7), k: rng.float(-1.2, 1.2) } : null;
    const colorFreq = rng.float(0.0015, 0.004);
    const baseW = lerp(0.6, Math.min(5, sep * 0.62), s);
    const angle = (x: number, y: number) => {
      let a = rot + fbm(noise, x * freq, y * freq, 3) * TAU * turns;
      if (swirl) {
        const dx = x - swirl.x, dy = y - swirl.y;
        const fall = Math.exp(-(dx * dx + dy * dy) / (2 * 260 * 260));
        a = a * (1 - fall) + (Math.atan2(dy, dx) + Math.PI / 2 * Math.sign(swirl.k || 1)) * fall;
      }
      return a;
    };
    // spatial hash of accepted points
    const cell = sep;
    const cols = Math.ceil(art.w / cell) + 1, rows = Math.ceil(art.h / cell) + 1;
    const grid: number[][] = Array.from({ length: cols * rows }, () => []);
    const near = (x: number, y: number, dmin: number) => {
      const cx = Math.floor((x - art.x) / cell), cy = Math.floor((y - art.y) / cell);
      const d2 = dmin * dmin;
      for (let j = cy - 1; j <= cy + 1; j++) {
        if (j < 0 || j >= rows) continue;
        for (let i = cx - 1; i <= cx + 1; i++) {
          if (i < 0 || i >= cols) continue;
          const g = grid[j * cols + i];
          for (let k = 0; k < g.length; k += 2) {
            const dx = g[k] - x, dy = g[k + 1] - y;
            if (dx * dx + dy * dy < d2) return true;
          }
        }
      }
      return false;
    };
    const pad = 6;
    const inside = (x: number, y: number) => x > art.x + pad && x < art.x + art.w - pad && y > art.y + pad && y < art.y + art.h - pad;
    const trace = (x0: number, y0: number, dir: number) => {
      const out: number[] = [];
      let x = x0, y = y0;
      for (let i = 0; i < maxSteps; i++) {
        const a = angle(x, y);
        x += Math.cos(a) * step * dir;
        y += Math.sin(a) * step * dir;
        if (!inside(x, y) || near(x, y, sep * 0.55)) break;
        out.push(x, y);
      }
      return out;
    };
    // candidate start points on a jittered grid, visited in random order
    const cand: [number, number][] = [];
    const cs = sep * 1.3;
    for (let y = art.y + cs / 2; y < art.y + art.h; y += cs)
      for (let x = art.x + cs / 2; x < art.x + art.w; x += cs) cand.push([x + rng.float(-cs, cs) * 0.4, y + rng.float(-cs, cs) * 0.4]);
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }

    const order = [...ACCENTS];
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const shapes: Shape[] = [];
    for (const [sx, sy] of cand) {
      if (!inside(sx, sy) || near(sx, sy, sep * 0.95)) continue;
      const back = trace(sx, sy, -1);
      const fwd = trace(sx, sy, 1);
      const pts: number[] = [];
      for (let i = back.length - 2; i >= 0; i -= 2) pts.push(back[i], back[i + 1]);
      pts.push(sx, sy, ...fwd);
      if (pts.length < 16) continue;
      for (let i = 0; i < pts.length; i += 2) {
        const gx = Math.floor((pts[i] - art.x) / cell), gy = Math.floor((pts[i + 1] - art.y) / cell);
        grid[gy * cols + gx].push(pts[i], pts[i + 1]);
      }
      const cv = clamp((fbm(noise, sx * colorFreq + 31.7, sy * colorFreq - 12.1, 2) + 0.55) / 1.1, 0, 0.999);
      let slot = order[Math.floor(cv * 4)];
      if (rng.chance(0.06)) slot = order[4];
      shapes.push({ k: 'path', pts, stroke: slot, sw: baseW * rng.float(0.75, 1.2) });
    }
    return { artBg: 0, shapes };
  },
};

// ---------------------------------------------------------------------------
// 2. Circle packing — non-overlapping circles whose size follows a noise map
// ---------------------------------------------------------------------------
const circles: Algo = {
  id: 'circles', name: '원의 정원', en: 'Circle Packing', vector: true,
  blurb: '서로 겹치지 않는 원을 하나씩 빈자리에 채워 넣습니다. 노이즈 지도가 큰 원과 작은 원이 모이는 곳을 정합니다.',
  build(rng, noise, art, d, s) {
    const maxR = lerp(170, 70, d);
    const minR = lerp(7, 2.6, d);
    const gap = lerp(2.5, 5, rng.next());
    const attempts = Math.round(lerp(4000, 26000, d));
    const f = rng.float(0.0015, 0.004);
    const cellSize = maxR * 2 + gap;
    const cols = Math.ceil(art.w / cellSize) + 1, rows = Math.ceil(art.h / cellSize) + 1;
    const grid: number[][] = Array.from({ length: cols * rows }, () => []);
    const cs: { x: number; y: number; r: number }[] = [];
    const pad = 10;
    for (let n = 0; n < attempts; n++) {
      const x = rng.float(art.x + pad + minR, art.x + art.w - pad - minR);
      const y = rng.float(art.y + pad + minR, art.y + art.h - pad - minR);
      const field = clamp((fbm(noise, x * f, y * f, 3) + 0.6) / 1.2, 0, 1);
      const target = minR + (maxR - minR) * Math.pow(rng.next(), 2.2) * (0.15 + 0.85 * field * field);
      let allowed = Math.min(target, x - art.x - pad, art.x + art.w - pad - x, y - art.y - pad, art.y + art.h - pad - y);
      if (allowed < minR) continue;
      const gx = Math.floor((x - art.x) / cellSize), gy = Math.floor((y - art.y) / cellSize);
      for (let j = gy - 1; j <= gy + 1 && allowed >= minR; j++) {
        if (j < 0 || j >= rows) continue;
        for (let i = gx - 1; i <= gx + 1; i++) {
          if (i < 0 || i >= cols) continue;
          for (const idx of grid[j * cols + i]) {
            const c = cs[idx];
            const dd = Math.hypot(c.x - x, c.y - y) - c.r - gap;
            if (dd < allowed) allowed = dd;
          }
        }
      }
      if (allowed < minR) continue;
      cs.push({ x, y, r: allowed });
      grid[gy * cols + gx].push(cs.length - 1);
    }
    const shapes: Shape[] = [];
    const lw = lerp(0.8, 4.5, s);
    const styles: [string, number][] = [['solid', 5], ['rings', 3], ['split', 2], ['dot', 2], ['outline', 1.2]];
    for (const c of cs) {
      const col = rng.pick(ACCENTS);
      let col2 = rng.pick(ACCENTS);
      if (col2 === col) col2 = 1;
      const style = c.r < 9 ? (rng.chance(0.7) ? 'solid' : 'outline') : rng.weighted(styles);
      if (style === 'solid') shapes.push({ k: 'circle', x: c.x, y: c.y, r: c.r, fill: col });
      else if (style === 'outline') shapes.push({ k: 'circle', x: c.x, y: c.y, r: c.r - lw / 2, stroke: col, sw: lw });
      else if (style === 'rings') {
        shapes.push({ k: 'circle', x: c.x, y: c.y, r: c.r, fill: col });
        const spacing = lw * 2.4 + 3;
        for (let r = c.r - spacing; r > spacing * 0.6; r -= spacing) shapes.push({ k: 'circle', x: c.x, y: c.y, r, stroke: 0, sw: lw });
      } else if (style === 'split') {
        const a0 = rng.pick([0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) + (rng.chance(0.5) ? Math.PI : 0);
        shapes.push({ k: 'sector', x: c.x, y: c.y, r: c.r, a0, a1: a0 + Math.PI, fill: col });
        shapes.push({ k: 'sector', x: c.x, y: c.y, r: c.r, a0: a0 + Math.PI, a1: a0 + TAU, fill: col2 });
      } else {
        shapes.push({ k: 'circle', x: c.x, y: c.y, r: c.r, fill: col });
        shapes.push({ k: 'circle', x: c.x, y: c.y, r: c.r * rng.float(0.22, 0.42), fill: col2 });
      }
    }
    return { artBg: 0, shapes };
  },
};

// ---------------------------------------------------------------------------
// 3. Recursive subdivision — a Bauhaus-style grid built by splitting rectangles
// ---------------------------------------------------------------------------
const subdivide: Algo = {
  id: 'grid', name: '나눔의 격자', en: 'Recursive Subdivision', vector: true,
  blurb: '화면을 황금비·삼등분 같은 비율로 계속 쪼갠 다음, 칸마다 반원·줄무늬·점 같은 무늬를 골라 채웁니다.',
  build(rng, _noise, art, d, s) {
    const maxDepth = Math.round(lerp(3, 7, d));
    const gutter = lerp(1.5, 20, s);
    const ratios = [0.5, 1 / 3, 2 / 3, 0.382, 0.618, 0.25, 0.75];
    const leaves: Rect[] = [];
    const split = (r: Rect, depth: number) => {
      const small = Math.min(r.w, r.h) < 46;
      if (depth >= maxDepth || small || (depth > 2 && rng.chance(0.12 + depth * 0.03))) { leaves.push(r); return; }
      const vertical = r.w > r.h * 1.15 ? rng.chance(0.85) : r.h > r.w * 1.15 ? rng.chance(0.15) : rng.chance(0.5);
      const t = rng.pick(ratios);
      if (vertical) {
        const w1 = Math.round(r.w * t);
        split({ x: r.x, y: r.y, w: w1, h: r.h }, depth + 1);
        split({ x: r.x + w1, y: r.y, w: r.w - w1, h: r.h }, depth + 1);
      } else {
        const h1 = Math.round(r.h * t);
        split({ x: r.x, y: r.y, w: r.w, h: h1 }, depth + 1);
        split({ x: r.x, y: r.y + h1, w: r.w, h: r.h - h1 }, depth + 1);
      }
    };
    split(art, 0);
    const lines = rng.chance(0.3);
    const shapes: Shape[] = [];
    const g = gutter / 2;
    const kinds: [string, number][] = [['solid', 4], ['quarter', 3], ['half', 2.2], ['circle', 2], ['stripes', 2], ['dots', 1.4], ['nested', 1.2], ['empty', 1.4]];
    for (const L of leaves) {
      const r = { x: L.x + g, y: L.y + g, w: L.w - gutter, h: L.h - gutter };
      if (r.w < 4 || r.h < 4) continue;
      const base = rng.chance(0.3) ? 0 : rng.pick(ACCENTS);
      let fg = rng.pick([...ACCENTS, 1] as Slot[]);
      if (fg === base) fg = base === 1 ? 0 : 1;
      const kind = rng.weighted(kinds);
      shapes.push({ k: 'rect', ...r, fill: kind === 'empty' ? 0 : base });
      const m = Math.min(r.w, r.h);
      if (kind === 'quarter') {
        const corner = rng.int(0, 3);
        const cx = corner % 2 === 0 ? r.x : r.x + r.w;
        const cy = corner < 2 ? r.y : r.y + r.h;
        const a0 = [0, Math.PI / 2, -Math.PI / 2, Math.PI][corner];
        shapes.push({ k: 'sector', x: cx, y: cy, r: m, a0, a1: a0 + Math.PI / 2, fill: fg });
      } else if (kind === 'half') {
        if (r.w >= r.h * 2 || (r.w > r.h && rng.chance(0.5))) {
          const rr = Math.min(r.w / 2, r.h);
          const up = rng.chance(0.5);
          shapes.push({ k: 'sector', x: r.x + r.w / 2, y: up ? r.y + r.h : r.y, r: rr, a0: up ? Math.PI : 0, a1: up ? TAU : Math.PI, fill: fg });
        } else {
          const rr = Math.min(r.h / 2, r.w);
          const left = rng.chance(0.5);
          shapes.push({ k: 'sector', x: left ? r.x : r.x + r.w, y: r.y + r.h / 2, r: rr, a0: left ? -Math.PI / 2 : Math.PI / 2, a1: left ? Math.PI / 2 : (3 * Math.PI) / 2, fill: fg });
        }
      } else if (kind === 'circle') {
        shapes.push({ k: 'circle', x: r.x + r.w / 2, y: r.y + r.h / 2, r: m * rng.float(0.28, 0.44), fill: fg });
      } else if (kind === 'stripes') {
        const horiz = rng.chance(0.5);
        const n = Math.max(3, Math.round((horiz ? r.h : r.w) / rng.float(10, 26)));
        const band = (horiz ? r.h : r.w) / n;
        for (let i = 1; i < n; i += 2) {
          shapes.push(horiz ? { k: 'rect', x: r.x, y: r.y + i * band, w: r.w, h: band, fill: fg } : { k: 'rect', x: r.x + i * band, y: r.y, w: band, h: r.h, fill: fg });
        }
      } else if (kind === 'dots') {
        const sp = rng.float(14, 26);
        const nx = Math.max(1, Math.floor(r.w / sp)), ny = Math.max(1, Math.floor(r.h / sp));
        const ox = r.x + (r.w - (nx - 1) * sp) / 2, oy = r.y + (r.h - (ny - 1) * sp) / 2;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) shapes.push({ k: 'circle', x: ox + i * sp, y: oy + j * sp, r: sp * 0.22, fill: fg });
      } else if (kind === 'nested') {
        const st = rng.float(8, 16);
        let k = 1;
        for (let ins = st; ins < m / 2 - 2; ins += st, k++) shapes.push({ k: 'rect', x: r.x + ins, y: r.y + ins, w: r.w - ins * 2, h: r.h - ins * 2, fill: k % 2 ? fg : base });
      }
      if (lines) shapes.push({ k: 'rect', ...r, stroke: 1, sw: lerp(1, 3, s) });
    }
    return { artBg: rng.chance(0.22) ? 1 : 0, shapes };
  },
};

// ---------------------------------------------------------------------------
// 4. Layered landscape — ridgelines of fractal noise with atmospheric perspective
// ---------------------------------------------------------------------------
const landscape: Algo = {
  id: 'mountains', name: '겹겹 산수', en: 'Layered Landscape', vector: true,
  blurb: '여러 겹의 프랙털 노이즈로 능선을 그리고, 멀리 있는 산일수록 종이색에 가깝게 섞어 공기원근법을 냅니다.',
  build(rng, noise, art, d, s) {
    const layers = Math.round(lerp(4, 15, d));
    const shapes: Shape[] = [];
    const near = rng.pick(ACCENTS);
    let mid = rng.pick(ACCENTS);
    if (mid === near) mid = (near % 5) + 2;
    const deep: Slot = rng.chance(0.55) ? 1 : near;
    // sky: a soft vertical wash, built from translucent bands
    const skyTint = rng.pick(ACCENTS);
    for (let i = 0; i < 24; i++) {
      shapes.push({ k: 'rect', x: art.x, y: art.y + (art.h * 0.7 * i) / 24, w: art.w, h: (art.h * 0.7) / 24 + 1, fill: { a: 0, b: skyTint, t: 0.16 * (1 - i / 24) } });
    }
    // sun (or moon) with horizontal cuts
    const sunR = rng.float(45, 105);
    const sunX = rng.float(art.x + art.w * 0.2, art.x + art.w * 0.8);
    const sunY = art.y + art.h * rng.float(0.1, 0.2);
    const sunCol = rng.pick(ACCENTS);
    shapes.push({ k: 'circle', x: sunX, y: sunY, r: sunR, fill: sunCol });
    if (rng.chance(0.6)) {
      const n = rng.int(3, 6);
      for (let i = 0; i < n; i++) {
        const yy = sunY + sunR * (0.15 + (i / n) * 0.85);
        shapes.push({ k: 'rect', x: sunX - sunR - 2, y: yy, w: sunR * 2 + 4, h: lerp(2, 9, i / n), fill: { a: 0, b: skyTint, t: 0.1 } });
      }
    }
    const ridgeW = lerp(0, 3.2, s);
    const stepX = 4;
    for (let i = 0; i < layers; i++) {
      const t = layers === 1 ? 1 : i / (layers - 1);
      const baseY = art.y + art.h * (0.5 + 0.42 * Math.pow(t, 0.9));
      const amp = lerp(220, 60, t) * rng.float(0.7, 1.1);
      const freq = lerp(0.0028, 0.0048, t) * rng.float(0.8, 1.2);
      const sharp = lerp(0.85, 0.25, t);
      const off = rng.float(0, 1000);
      const pts: number[] = [];
      for (let x = art.x - stepX; x <= art.x + art.w + stepX; x += stepX) {
        const n1 = fbm(noise, x * freq + off, i * 7.3, 5);
        const ridge = 1 - Math.abs(fbm(noise, x * freq * 1.6 + off * 2, i * 3.1 + 50, 4));
        const h = lerp(n1 * 0.5 + 0.5, ridge, sharp);
        pts.push(x, baseY - amp * h);
      }
      pts.push(art.x + art.w + stepX, art.y + art.h + 2, art.x - stepX, art.y + art.h + 2);
      const fill: ColorRef = t < 0.55 ? { a: 0, b: mid, t: lerp(0.18, 0.85, t / 0.55) } : { a: mid, b: near === deep ? 1 : near, t: lerp(0.2, 1, (t - 0.55) / 0.45) };
      shapes.push({ k: 'path', pts, closed: true, fill });
      if (ridgeW > 0.2) shapes.push({ k: 'path', pts: pts.slice(0, -4), stroke: deep, sw: ridgeW * lerp(0.5, 1, t), a: lerp(0.25, 0.7, t) });
      // mist band at the foot of each far layer
      if (t < 0.8) shapes.push({ k: 'rect', x: art.x, y: baseY + 10, w: art.w, h: art.h, fill: 0, a: 0.06 });
    }
    return { artBg: 0, shapes };
  },
};

// ---------------------------------------------------------------------------
// 5. Ridge lines — stacked noise profiles with hidden-line occlusion
// ---------------------------------------------------------------------------
const ridges: Algo = {
  id: 'ridges', name: '맥박', en: 'Ridge Lines', vector: true,
  blurb: '가로선마다 가운데가 솟는 노이즈 봉우리를 얹고, 앞줄이 뒷줄을 가리게 그려 소리의 파형 같은 지형을 만듭니다.',
  build(rng, noise, art, d, s) {
    const dark = rng.chance(0.45);
    const n = Math.round(lerp(28, 110, d));
    const top = art.y + art.h * 0.12, bottom = art.y + art.h * 0.9;
    const gapY = (bottom - top) / n;
    const amp = gapY * rng.float(4, 8);
    const freq = rng.float(0.006, 0.013);
    const cx = art.x + art.w * rng.float(0.4, 0.6);
    const spread = art.w * rng.float(0.16, 0.26);
    const xl = art.x + art.w * 0.12, xr = art.x + art.w * 0.88;
    const shapes: Shape[] = [];
    const lw = lerp(0.7, 3.6, s);
    const accentRow = rng.chance(0.6) ? rng.int(Math.floor(n * 0.3), Math.floor(n * 0.75)) : -1;
    const accent = rng.pick(ACCENTS);
    for (let i = 0; i < n; i++) {
      const y0 = top + i * gapY;
      const pts: number[] = [];
      for (let x = xl; x <= xr + 0.01; x += 3) {
        const env = Math.exp(-Math.pow((x - cx) / spread, 2));
        const v = Math.max(0, fbm(noise, x * freq, i * 0.33, 4) + 0.15);
        const jitter = 0.08 * noise(x * 0.05, i * 2.1);
        pts.push(x, y0 - amp * env * (v * v * 2.2 + Math.max(0, jitter)));
      }
      const poly = [...pts, xr, y0 + gapY * 0.5, xl, y0 + gapY * 0.5];
      shapes.push({ k: 'path', pts: poly, closed: true, fill: dark ? 1 : 0 });
      shapes.push({ k: 'path', pts, stroke: i === accentRow ? accent : dark ? 0 : 1, sw: i === accentRow ? lw * 1.6 : lw });
    }
    return { artBg: dark ? 1 : 0, shapes };
  },
};

// ---------------------------------------------------------------------------
// 6. Marbling — domain-warped noise quantised into colour bands (raster only)
// ---------------------------------------------------------------------------
const marble: Algo = {
  id: 'marble', name: '마블링', en: 'Domain Warping', vector: false,
  blurb: '노이즈의 좌표를 다른 노이즈로 두 번 비틀어(도메인 워핑) 물에 띄운 물감 같은 무늬를 만들고, 색 띠로 나눕니다. 픽셀마다 계산하므로 PNG로만 내보낼 수 있습니다.',
  build(rng, noise, _art, d) {
    const f = lerp(0.0003, 0.00075, d) * rng.float(0.85, 1.15);
    const warp = rng.float(1.1, 1.8);
    const bands = Math.round(lerp(4, 9, d));
    const seq: Slot[] = [];
    for (let i = 0; i < 6; i++) seq.push(i === 2 && rng.chance(0.6) ? 0 : rng.pick(ACCENTS));
    for (let i = 1; i < seq.length; i++) if (seq[i] === seq[i - 1]) seq[i] = seq[i] === 6 ? 2 : seq[i] + 1;
    const ox = rng.float(0, 100), oy = rng.float(0, 100);
    const field = (x: number, y: number) => {
      const px = x * f + ox, py = y * f + oy;
      const qx = fbm(noise, px, py, 2), qy = fbm(noise, px + 5.2, py + 1.3, 2);
      const rx = fbm(noise, px + warp * qx + 1.7, py + warp * qy + 9.2, 2);
      const ry = fbm(noise, px + warp * qx + 8.3, py + warp * qy + 2.8, 2);
      return fbm(noise, px + warp * rx, py + warp * ry, 3);
    };
    const shade: Raster['shade'] = (v, rgb, stroke, out, o) => {
      const b = (v * 0.5 + 0.5) * bands * 1.4;
      const idx = Math.floor(b);
      const fr = b - idx;
      const c = rgb[seq[((idx % seq.length) + seq.length) % seq.length]];
      const lineW = lerp(0.01, 0.09, stroke);
      const e = Math.min(fr, 1 - fr);
      const k = e < lineW ? 1 : e < lineW + 0.03 ? 1 - (e - lineW) / 0.03 : 0;
      const ink = rgb[1];
      out[o] = c[0] + (ink[0] - c[0]) * k;
      out[o + 1] = c[1] + (ink[1] - c[1]) * k;
      out[o + 2] = c[2] + (ink[2] - c[2]) * k;
      out[o + 3] = 255;
    };
    return { artBg: 0, shapes: [], raster: { field, shade } };
  },
};

export const ALGOS: Algo[] = [flow, circles, subdivide, landscape, ridges, marble];
export const algoById = (id: string) => ALGOS.find((a) => a.id === id) ?? ALGOS[0];

/** Builds the scene. Colour, grain and text are not part of it, so changing them never moves a single line. */
export function buildScene(p: Params): Scene {
  const algo = algoById(p.algo);
  const art = artRect(p.layout);
  const rng = new Rng(`${p.seed}|${algo.id}`);
  const noise = makeNoise(rng.fork('noise'));
  const built = algo.build(rng, noise, art, clamp(p.density, 0, 1), clamp(p.stroke, 0, 1));
  return { art, ...built };
}
