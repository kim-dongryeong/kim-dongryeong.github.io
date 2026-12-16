// A deliberately schematic outline of the Korean peninsula (south of about 39°N),
// as [longitude, latitude] pairs. It is hand-simplified for a small illustrative map:
// coastlines are approximate and must not be read as an accurate map.

export type LonLat = [number, number];

export const BOUNDS = { lonMin: 124.15, lonMax: 131.45, latMin: 32.85, latMax: 38.95 };

/** Military demarcation line, west to east (approximate). */
export const DMZ: LonLat[] = [
  [126.62, 37.76], [126.95, 37.93], [127.2, 38.18], [127.6, 38.3], [128.05, 38.3], [128.37, 38.61],
];

/** South of the demarcation line, clockwise from the Han river estuary. */
export const SOUTH: LonLat[] = [
  ...DMZ,
  [128.6, 38.2], [128.92, 37.78], [129.12, 37.48], [129.3, 37.15], [129.43, 36.8], [129.41, 36.4],
  [129.38, 36.1], [129.58, 36.08], [129.48, 35.82], [129.45, 35.5], [129.3, 35.32], [129.17, 35.16],
  [128.98, 35.05], [128.72, 34.98], [128.6, 34.78], [128.38, 34.86], [128.05, 34.9], [127.78, 34.72],
  [127.55, 34.62], [127.38, 34.48], [127.1, 34.55], [126.88, 34.42], [126.6, 34.3], [126.42, 34.4],
  [126.3, 34.62], [126.38, 34.82], [126.27, 35.0], [126.38, 35.28], [126.5, 35.55], [126.7, 35.95],
  [126.55, 36.18], [126.52, 36.45], [126.18, 36.62], [126.2, 36.85], [126.5, 36.95], [126.82, 37.0],
  [126.75, 37.2], [126.6, 37.42], [126.5, 37.6],
];

/** North of the line, only the part that fits in the frame (faded on the map). */
export const NORTH: LonLat[] = [
  [126.62, 37.76], [126.2, 37.72], [125.75, 37.9], [125.3, 37.72], [125.05, 37.95], [124.8, 38.15],
  [124.95, 38.55], [125.2, 38.9], [125.3, 39.4], [128.2, 39.4], [128.15, 38.95], [128.37, 38.61],
  ...[...DMZ].reverse(),
];

/** Islands drawn as ellipses: centre lon/lat and radii in degrees. */
export const ISLANDS: { name: string; c: LonLat; rx: number; ry: number }[] = [
  { name: '제주도', c: [126.55, 33.38], rx: 0.4, ry: 0.16 },
  { name: '울릉도', c: [130.87, 37.5], rx: 0.07, ry: 0.055 },
  { name: '백령도', c: [124.68, 37.96], rx: 0.06, ry: 0.04 },
  { name: '거제도', c: [128.62, 34.88], rx: 0.1, ry: 0.11 },
  { name: '진도', c: [126.25, 34.45], rx: 0.1, ry: 0.07 },
  { name: '강화도', c: [126.45, 37.7], rx: 0.09, ry: 0.07 },
];

/** Equirectangular projection scaled by cos(36°) so the shape is not stretched. */
export function makeProjection(width: number) {
  const k = Math.cos((36 * Math.PI) / 180);
  const spanX = (BOUNDS.lonMax - BOUNDS.lonMin) * k;
  const spanY = BOUNDS.latMax - BOUNDS.latMin;
  const s = width / spanX;
  return {
    width,
    height: spanY * s,
    scale: s,
    k,
    p: ([lon, lat]: LonLat): [number, number] => [(lon - BOUNDS.lonMin) * k * s, (BOUNDS.latMax - lat) * s],
  };
}
