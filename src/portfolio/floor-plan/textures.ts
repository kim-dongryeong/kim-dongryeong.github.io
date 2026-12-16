// Floor finishes drawn pixel by pixel on a canvas. One texture tile covers 2 m × 2 m.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';

export const TILE_M = 2;
const S = 512;

function hash(a: number, b: number) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function make(fn: (x: number, y: number) => [number, number, number]): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const [r, gg, b] = fn(x, y);
      const i = (y * S + x) * 4;
      img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const mix = (base: [number, number, number], k: number): [number, number, number] => [base[0] * k, base[1] * k, base[2] * k];

/** Straight planks: 25 cm wide, 1 m long, staggered rows. */
function planks(base: [number, number, number], contrast: number) {
  const PW = 64, PL = 256;
  return make((x, y) => {
    const row = Math.floor(y / PW);
    const off = Math.floor(hash(row, 7) * PL);
    const xx = (x + off) % S;
    const idx = Math.floor(xx / PL);
    const tone = 0.86 + hash(row, idx + 11) * 0.22 * contrast;
    const v = y % PW, u = xx % PL;
    const grain = Math.sin(v * 0.55 + Math.sin(u * 0.025 + hash(row, idx) * 9) * 2.4 + hash(idx, row) * 20) * 0.05 * contrast;
    const fleck = (hash(x, y) - 0.5) * 0.05;
    const seam = v < 1 || u < 1 ? 0.62 : 1;
    return mix(base, (tone + grain + fleck) * seam);
  });
}

/** Chevron parquet: alternating diagonal planks meeting on a centre line. */
function chevron(base: [number, number, number]) {
  const P = 64, PW = 32;
  return make((x, y) => {
    const col = Math.floor(x / P);
    const u = x - col * P;
    const t = y + (col % 2 ? P - u : u);
    const plank = Math.floor(t / PW);
    const tone = 0.86 + hash(col, ((plank % 16) + 16) % 16) * 0.2;
    const v = t % PW;
    const grain = Math.sin(u * 0.35 + v * 0.1 + hash(plank, col) * 30) * 0.035;
    const seam = v < 1.2 || u < 1 ? 0.64 : 1;
    return mix(base, (tone + grain + (hash(x, y) - 0.5) * 0.04) * seam);
  });
}

/** Square tiles with grout lines. */
function tiles(base: [number, number, number], size: number, grout: [number, number, number], vary: number) {
  return make((x, y) => {
    const tx = Math.floor(x / size), ty = Math.floor(y / size);
    const u = x % size, v = y % size;
    if (u < 2 || v < 2) return grout;
    const tone = 1 - vary / 2 + hash(tx, ty) * vary;
    const cloud = Math.sin(x * 0.03 + hash(tx, ty) * 6) * Math.sin(y * 0.025) * 0.025;
    return mix(base, tone + cloud + (hash(x, y) - 0.5) * 0.03);
  });
}

let cache: Record<string, Texture> | null = null;
export function floorTextures() {
  if (cache) return cache;
  cache = {
    oak: planks([214, 178, 132], 1),
    walnut: planks([122, 84, 58], 1.2),
    chevron: chevron([226, 196, 152]),
    tile: tiles([226, 223, 218], 128, [190, 186, 180], 0.05), // 50 cm
    wet: tiles([214, 222, 226], 64, [176, 184, 188], 0.06), // 25 cm
    stone: tiles([128, 124, 120], 128, [92, 90, 88], 0.12),
  };
  return cache;
}
