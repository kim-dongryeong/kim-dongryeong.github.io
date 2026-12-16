// Geometry helpers shared by the 2D plan and the 3D model, so both views read openings the same way.
import { WALL_H, type Opening, type Wall } from './plan';

export const DOOR_HEAD = 2.1;
export const SLIDE_HEAD = 2.2;

export function wallFrame(w: Wall) {
  const dx = w.x2 - w.x1, dy = w.y2 - w.y1;
  const len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len;
  // "left-hand" normal in plan coordinates; an opening's swing multiplies it
  return { len, ux, uy, nx: -uy, ny: ux };
}

export const span = (o: Opening) => [o.at - o.width / 2, o.at + o.width / 2] as const;

/** Ranges along the wall with no opening at all (full-height wall). */
export function solidRanges(w: Wall) {
  const { len } = wallFrame(w);
  const ops = [...(w.openings ?? [])].sort((a, b) => a.at - b.at);
  const out: [number, number][] = [];
  let cur = 0;
  for (const o of ops) {
    const [a, b] = span(o);
    if (a > cur) out.push([cur, a]);
    cur = Math.max(cur, b);
  }
  if (cur < len) out.push([cur, len]);
  return out;
}

export interface Piece { a: number; b: number; y0: number; y1: number; ext0: boolean; ext1: boolean }

/** Every solid box the 3D wall is made of: full-height runs plus the parts below sills and above heads. */
export function wallPieces(w: Wall): Piece[] {
  const { len } = wallFrame(w);
  const H = w.h ?? WALL_H;
  const pieces: Piece[] = solidRanges(w).map(([a, b]) => ({ a, b, y0: 0, y1: H, ext0: a <= 1e-6, ext1: b >= len - 1e-6 }));
  for (const o of w.openings ?? []) {
    const [a, b] = span(o);
    const head = o.type === 'window' ? o.head ?? 2.1 : o.type === 'slide' ? SLIDE_HEAD : DOOR_HEAD;
    if (head < H) pieces.push({ a, b, y0: head, y1: H, ext0: false, ext1: false });
    if (o.type === 'window' && (o.sill ?? 0) > 0) pieces.push({ a, b, y0: 0, y1: o.sill!, ext0: false, ext1: false });
  }
  return pieces;
}

/** Door leaf geometry in plan coordinates: hinge point, closed direction and the swing normal. */
export function doorFrame(w: Wall, o: Opening) {
  const f = wallFrame(w);
  const [a, b] = span(o);
  const hingeAt = (o.hinge ?? -1) < 0 ? a : b;
  const hx = w.x1 + f.ux * hingeAt, hy = w.y1 + f.uy * hingeAt;
  const toward = (o.hinge ?? -1) < 0 ? 1 : -1; // direction from hinge to the latch side along the wall
  const cx = f.ux * toward, cy = f.uy * toward;
  const s = o.swing ?? 1;
  return { hx, hy, cx, cy, sx: f.nx * s, sy: f.ny * s, width: o.width };
}

/** Distance from point p to segment ab (plan space). */
export function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const vx = bx - ax, vy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}

/** Segments that block walking: every wall run that is not a door, an open passage or a sliding door. */
export function blockingSegments(walls: Wall[]) {
  const segs: { ax: number; ay: number; bx: number; by: number; t: number }[] = [];
  for (const w of walls) {
    const f = wallFrame(w);
    const ranges: [number, number][] = [...solidRanges(w)];
    for (const o of w.openings ?? []) if (o.type === 'window') ranges.push([...span(o)] as [number, number]);
    for (const [a, b] of ranges) segs.push({ ax: w.x1 + f.ux * a, ay: w.y1 + f.uy * a, bx: w.x1 + f.ux * b, by: w.y1 + f.uy * b, t: w.t });
  }
  return segs;
}
