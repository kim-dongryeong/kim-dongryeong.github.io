// Draws a scene to a 2D canvas (any resolution, any horizontal strip of the sheet) or serialises it to SVG.
import { Rng } from './rng';
import { Resolver, paletteById, type ColorRef } from './palettes';
import { W, H, algoById, type Params, type Scene, type Shape } from './scene';

export const FONT_STACK = {
  sans: "-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Pretendard', 'Noto Sans KR', 'Malgun Gothic', system-ui, sans-serif",
  serif: "'AppleMyungjo', 'Nanum Myeongjo', 'Noto Serif KR', 'Batang', 'Times New Roman', serif",
};

// ---------- typography ----------
export interface TextItem {
  text: string; x: number; y: number; size: number; weight: number;
  anchor: 'start' | 'end'; color: ColorRef; alpha: number; tracking: number; font: 'sans' | 'serif';
}
export interface Box { x: number; y: number; w: number; h: number; fill: ColorRef }

let measureCtx: CanvasRenderingContext2D | null = null;
function measure(text: string, size: number, weight: number, font: 'sans' | 'serif', tracking = 0) {
  measureCtx ??= document.createElement('canvas').getContext('2d')!;
  measureCtx.font = `${weight} 100px ${FONT_STACK[font]}`;
  return (measureCtx.measureText(text).width / 100) * size + tracking * size * Math.max(0, text.length - 1);
}

function fitSize(text: string, max: number, min: number, maxW: number, weight: number, font: 'sans' | 'serif', tracking = 0) {
  const w = measure(text, max, weight, font, tracking);
  return w <= maxW ? max : Math.max(min, (max * maxW) / w);
}

export function textLayout(p: Params, scene: Scene): { box?: Box; items: TextItem[] } {
  const algo = algoById(p.algo);
  const pal = paletteById(p.palette);
  const items: TextItem[] = [];
  const f = p.font;
  const titleW = f === 'serif' ? 600 : 760;
  const meta = (text: string, x: number, y: number, anchor: 'start' | 'end', alpha = 0.62): TextItem =>
    ({ text, x, y, size: 13.5, weight: 500, anchor, color: 1, alpha, tracking: 0.06, font: 'sans' });

  if (p.layout === 'caption') {
    const a = scene.art;
    const bottom = a.y + a.h;
    const title = p.title.trim() || '무제';
    const size = fitSize(title, 66, 30, a.w * 0.66, titleW, f, -0.02);
    items.push({ text: title, x: a.x, y: bottom + 52 + size * 0.86, size, weight: titleW, anchor: 'start', color: 1, alpha: 1, tracking: -0.02, font: f });
    if (p.subtitle.trim()) {
      const ss = fitSize(p.subtitle.trim(), 23, 14, a.w * 0.66, 400, f);
      items.push({ text: p.subtitle.trim(), x: a.x, y: bottom + 52 + size * 0.86 + 20 + ss, size: ss, weight: 400, anchor: 'start', color: 1, alpha: 0.7, tracking: 0, font: f });
    }
    const rx = a.x + a.w;
    items.push(meta(algo.en.toUpperCase(), rx, bottom + 62, 'end', 0.85));
    items.push(meta(`SEED  ${p.seed}`, rx, bottom + 84, 'end'));
    items.push(meta(pal.name, rx, bottom + 106, 'end'));
    items.push(meta('Seed Studio — 제너러티브 포스터', a.x, H - 46, 'start', 0.45));
    items.push(meta('에디션 1 / 1', rx, H - 46, 'end', 0.45));
    return { items };
  }
  if (p.layout === 'bleed') {
    const title = p.title.trim();
    if (!title) {
      items.push({ ...meta(p.seed, W - 44, H - 40, 'end', 0.9), color: 0 });
      return { box: { x: W - 150, y: H - 70, w: 150, h: 70, fill: 1 }, items };
    }
    const size = fitSize(title, 50, 24, 520, titleW, f, -0.02);
    const sub = p.subtitle.trim();
    const ss = sub ? fitSize(sub, 19, 12, 520, 400, f) : 0;
    const pad = 34;
    const textW = Math.max(measure(title, size, titleW, f, -0.02), sub ? measure(sub, ss, 400, f) : 0, 200);
    const boxH = pad * 2 + size * 0.9 + (sub ? ss + 14 : 0) + 34;
    const box: Box = { x: 0, y: H - 56 - boxH, w: pad * 2 + textW + 56, h: boxH, fill: 0 };
    let y = box.y + pad + size * 0.86;
    const x = 56;
    items.push({ text: title, x, y, size, weight: titleW, anchor: 'start', color: 1, alpha: 1, tracking: -0.02, font: f });
    if (sub) { y += 14 + ss; items.push({ text: sub, x, y, size: ss, weight: 400, anchor: 'start', color: 1, alpha: 0.72, tracking: 0, font: f }); }
    items.push(meta(`${algo.en.toUpperCase()}  ·  ${p.seed}`, x, box.y + box.h - pad + 4, 'start', 0.6));
    box.x = 0; box.w = x + textW + pad;
    return { box, items };
  }
  // plain: only a quiet signature in the margin, like a pencil mark under an etching
  items.push(meta(`${p.seed}  ·  ${algo.en}`, W - 90, H - 48, 'end', 0.5));
  return { items };
}

// ---------- grain ----------
const grainTiles = new Map<string, HTMLCanvasElement>();
function grainTile(): HTMLCanvasElement {
  let c = grainTiles.get('t');
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const img = g.createImageData(256, 256);
  const rng = new Rng('paper-grain');
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + rng.gauss(0, 46);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grainTiles.set('t', c);
  return c;
}
/** poster units covered by one grain texel */
const GRAIN_UNIT = 1.25;

// ---------- canvas ----------
function tracePath(ctx: CanvasRenderingContext2D, s: Shape) {
  ctx.beginPath();
  if (s.k === 'rect') ctx.rect(s.x, s.y, s.w, s.h);
  else if (s.k === 'circle') ctx.arc(s.x, s.y, Math.max(0, s.r), 0, Math.PI * 2);
  else if (s.k === 'sector') { ctx.moveTo(s.x, s.y); ctx.arc(s.x, s.y, s.r, s.a0, s.a1); ctx.closePath(); }
  else {
    const p = s.pts;
    ctx.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    if (s.closed) ctx.closePath();
  }
}

export interface RasterCache { key: string; w: number; h: number; x0: number; y0: number; data: Float32Array }

export interface CanvasTarget {
  ctx: CanvasRenderingContext2D;
  /** device pixels per poster unit */
  scale: number;
  /** first device-pixel row of this strip (0 for a full-sheet canvas) */
  offsetY: number;
  /** pixel size of the canvas / strip */
  pxW: number;
  pxH: number;
  rasterCache?: { current?: RasterCache; key: string };
}

export function renderCanvas(t: CanvasTarget, scene: Scene, p: Params) {
  const { ctx, scale, offsetY } = t;
  const res = new Resolver(paletteById(p.palette));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.setTransform(scale, 0, 0, scale, 0, -offsetY);
  ctx.fillStyle = res.css(0);
  ctx.fillRect(0, 0, W, H);

  const a = scene.art;
  if (scene.raster) {
    drawRaster(t, scene, p, res);
  } else {
    ctx.save();
    ctx.beginPath();
    ctx.rect(a.x, a.y, a.w, a.h);
    ctx.clip();
    ctx.fillStyle = res.css(scene.artBg);
    ctx.fillRect(a.x, a.y, a.w, a.h);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const top = offsetY / scale, bottom = (offsetY + t.pxH) / scale;
    for (const s of scene.shapes) {
      if (s.k === 'rect' && (s.y > bottom || s.y + s.h < top)) continue;
      if ((s.k === 'circle' || s.k === 'sector') && (s.y - s.r > bottom || s.y + s.r < top)) continue;
      ctx.globalAlpha = s.a ?? 1;
      tracePath(ctx, s);
      if ('fill' in s && s.fill !== undefined) { ctx.fillStyle = res.css(s.fill); ctx.fill(); }
      if ('stroke' in s && s.stroke !== undefined) { ctx.strokeStyle = res.css(s.stroke); ctx.lineWidth = s.sw ?? 1; ctx.stroke(); }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // text
  const { box, items } = textLayout(p, scene);
  if (box) { ctx.fillStyle = res.css(box.fill); ctx.fillRect(box.x, box.y, box.w, box.h); }
  for (const it of items) {
    ctx.globalAlpha = it.alpha;
    ctx.fillStyle = res.css(it.color);
    ctx.font = `${it.weight} ${it.size}px ${FONT_STACK[it.font]}`;
    ctx.textAlign = it.anchor === 'end' ? 'right' : 'left';
    ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) (ctx as any).letterSpacing = `${(it.tracking * it.size).toFixed(2)}px`;
    ctx.fillText(it.text, it.x, it.y);
  }
  if ('letterSpacing' in ctx) (ctx as any).letterSpacing = '0px';
  ctx.globalAlpha = 1;

  // grain: a tiled noise texture blended with soft-light over the whole sheet
  if (p.grain > 0.001) {
    const pat = ctx.createPattern(grainTile(), 'repeat')!;
    pat.setTransform(new DOMMatrix().scale(GRAIN_UNIT));
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = Math.min(1, p.grain * 0.9);
    ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function drawRaster(t: CanvasTarget, scene: Scene, p: Params, res: Resolver) {
  const r = scene.raster!;
  const a = scene.art;
  const { scale, offsetY } = t;
  const x0 = Math.max(0, Math.round(a.x * scale));
  const x1 = Math.min(t.pxW, Math.round((a.x + a.w) * scale));
  const y0 = Math.max(offsetY, Math.round(a.y * scale));
  const y1 = Math.min(offsetY + t.pxH, Math.round((a.y + a.h) * scale));
  const w = x1 - x0, h = y1 - y0;
  if (w <= 0 || h <= 0) return;
  let field: Float32Array | null = null;
  const cache = t.rasterCache;
  if (cache?.current && cache.current.key === cache.key && cache.current.w === w && cache.current.h === h && cache.current.y0 === y0) field = cache.current.data;
  if (!field) {
    field = new Float32Array(w * h);
    let i = 0;
    for (let py = 0; py < h; py++) {
      const y = (y0 + py + 0.5) / scale;
      for (let px = 0; px < w; px++) field[i++] = r.field((x0 + px + 0.5) / scale, y);
    }
    if (cache) cache.current = { key: cache.key, w, h, x0, y0, data: field };
  }
  const img = t.ctx.createImageData(w, h);
  const out = img.data;
  const rgb = res.rgb;
  for (let i = 0, o = 0; i < field.length; i++, o += 4) r.shade(field[i], rgb, p.stroke, out, o);
  t.ctx.putImageData(img, x0, y0 - offsetY);
}

// ---------- SVG ----------
const n2 = (v: number) => (Math.round(v * 100) / 100).toString();
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function svgShape(s: Shape, res: Resolver): string {
  const paint = (fill?: ColorRef, stroke?: ColorRef, sw?: number) =>
    `fill="${fill !== undefined ? res.css(fill) : 'none'}"` +
    (stroke !== undefined ? ` stroke="${res.css(stroke)}" stroke-width="${n2(sw ?? 1)}"` : '') +
    (s.a !== undefined && s.a < 1 ? ` opacity="${n2(s.a)}"` : '');
  if (s.k === 'rect') return `<rect x="${n2(s.x)}" y="${n2(s.y)}" width="${n2(s.w)}" height="${n2(s.h)}" ${paint(s.fill, s.stroke, s.sw)}/>`;
  if (s.k === 'circle') return `<circle cx="${n2(s.x)}" cy="${n2(s.y)}" r="${n2(Math.max(0, s.r))}" ${paint(s.fill, s.stroke, s.sw)}/>`;
  if (s.k === 'sector') {
    const sx = s.x + s.r * Math.cos(s.a0), sy = s.y + s.r * Math.sin(s.a0);
    const ex = s.x + s.r * Math.cos(s.a1), ey = s.y + s.r * Math.sin(s.a1);
    const large = s.a1 - s.a0 > Math.PI ? 1 : 0;
    return `<path d="M${n2(s.x)} ${n2(s.y)}L${n2(sx)} ${n2(sy)}A${n2(s.r)} ${n2(s.r)} 0 ${large} 1 ${n2(ex)} ${n2(ey)}Z" ${paint(s.fill)}/>`;
  }
  const p = s.pts;
  let d = `M${n2(p[0])} ${n2(p[1])}`;
  for (let i = 2; i < p.length; i += 2) d += `L${n2(p[i])} ${n2(p[i + 1])}`;
  if (s.closed) d += 'Z';
  return `<path d="${d}" ${paint(s.fill, s.stroke, s.sw)}/>`;
}

export function renderSvg(scene: Scene, p: Params): string {
  const res = new Resolver(paletteById(p.palette));
  const a = scene.art;
  const parts: string[] = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="420mm" viewBox="0 0 ${W} ${n2(H)}">`);
  parts.push(`<title>${esc(p.title.trim() || '무제')} — ${esc(algoById(p.algo).en)} · seed ${esc(p.seed)}</title>`);
  parts.push('<defs>');
  parts.push(`<clipPath id="art"><rect x="${n2(a.x)}" y="${n2(a.y)}" width="${n2(a.w)}" height="${n2(a.h)}"/></clipPath>`);
  if (p.grain > 0.001) {
    parts.push(`<filter id="grain" x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
      `<feTurbulence type="fractalNoise" baseFrequency="${n2(0.62 / GRAIN_UNIT)}" numOctaves="2" seed="7" stitchTiles="stitch"/>` +
      `<feColorMatrix type="saturate" values="0"/></filter>`);
  }
  parts.push('</defs>');
  parts.push(`<rect width="${W}" height="${n2(H)}" fill="${res.css(0)}"/>`);
  parts.push(`<g clip-path="url(#art)" stroke-linecap="round" stroke-linejoin="round">`);
  parts.push(`<rect x="${n2(a.x)}" y="${n2(a.y)}" width="${n2(a.w)}" height="${n2(a.h)}" fill="${res.css(scene.artBg)}"/>`);
  for (const s of scene.shapes) parts.push(svgShape(s, res));
  parts.push('</g>');
  const { box, items } = textLayout(p, scene);
  if (box) parts.push(`<rect x="${n2(box.x)}" y="${n2(box.y)}" width="${n2(box.w)}" height="${n2(box.h)}" fill="${res.css(box.fill)}"/>`);
  for (const it of items) {
    parts.push(`<text x="${n2(it.x)}" y="${n2(it.y)}" font-family="${esc(FONT_STACK[it.font])}" font-size="${n2(it.size)}" font-weight="${it.weight}"` +
      ` letter-spacing="${n2(it.tracking * it.size)}" text-anchor="${it.anchor}" fill="${res.css(it.color)}"${it.alpha < 1 ? ` fill-opacity="${n2(it.alpha)}"` : ''}>${esc(it.text)}</text>`);
  }
  if (p.grain > 0.001) parts.push(`<rect width="${W}" height="${n2(H)}" filter="url(#grain)" opacity="${n2(Math.min(1, p.grain * 0.9))}" style="mix-blend-mode:soft-light"/>`);
  parts.push('</svg>');
  return parts.join('\n');
}
