// Curated palettes. Every palette has the same shape (paper, ink, five accents),
// so a poster stores colour *slots* rather than colours and can be recoloured without being regenerated.
export interface Palette {
  id: string;
  name: string;
  paper: string;
  ink: string;
  accents: [string, string, string, string, string];
}

export const PALETTES: Palette[] = [
  { id: 'hanji', name: '한지와 먹', paper: '#f3ede1', ink: '#1d1c1a', accents: ['#2b2a27', '#57534b', '#8c8577', '#b8ae9b', '#a3342a'] },
  { id: 'kiln', name: '가마', paper: '#f1e6d6', ink: '#2a1a14', accents: ['#b5522f', '#d98b4f', '#e9c08a', '#6e3b2b', '#3f5a59'] },
  { id: 'dancheong', name: '단청', paper: '#efe7d4', ink: '#1f2321', accents: ['#2f6e5f', '#c2412d', '#e2a93b', '#2f4b7c', '#7fa88c'] },
  { id: 'bauhaus', name: '바우하우스', paper: '#ece6d9', ink: '#161616', accents: ['#d6402b', '#f0b52a', '#24539d', '#161616', '#e9dfcc'] },
  { id: 'dawn-sea', name: '새벽 바다', paper: '#e8ecee', ink: '#0f1d2b', accents: ['#173f5f', '#20639b', '#3caea3', '#9fc9c3', '#f6d55c'] },
  { id: 'moss', name: '이끼 정원', paper: '#eceadf', ink: '#1c241d', accents: ['#33452f', '#5f7a4b', '#a3b07a', '#d6cf9e', '#b86b3c'] },
  { id: 'peony', name: '모란', paper: '#f6ece9', ink: '#2b1620', accents: ['#7c1d3c', '#c9395a', '#ef8a8f', '#f5c3b8', '#3d5a6c'] },
  { id: 'night', name: '한밤의 네온', paper: '#121420', ink: '#f2efe6', accents: ['#ff5d73', '#ffb84d', '#4dd2ff', '#9d7bff', '#2e3350'] },
];

export function paletteById(id: string): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

/** Colour slot: 0 = paper, 1 = ink, 2..6 = accents. A Mix blends two slots (used for atmospheric depth). */
export type Slot = number;
export interface Mix { a: Slot; b: Slot; t: number }
export type ColorRef = Slot | Mix;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export class Resolver {
  rgb: [number, number, number][];
  cache = new Map<string, string>();
  constructor(public pal: Palette) {
    this.rgb = [pal.paper, pal.ink, ...pal.accents].map(hexToRgb);
  }
  css(c: ColorRef): string {
    if (typeof c === 'number') {
      const [r, g, b] = this.rgb[c];
      return `rgb(${r},${g},${b})`;
    }
    const key = `${c.a}:${c.b}:${c.t.toFixed(3)}`;
    let v = this.cache.get(key);
    if (!v) {
      const [r, g, b] = this.mixRgb(c);
      v = `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
      this.cache.set(key, v);
    }
    return v;
  }
  mixRgb(c: Mix): [number, number, number] {
    const A = this.rgb[c.a], B = this.rgb[c.b];
    return [A[0] + (B[0] - A[0]) * c.t, A[1] + (B[1] - A[1]) * c.t, A[2] + (B[2] - A[2]) * c.t];
  }
  /** true when the paper is dark (the night palette) */
  get darkPaper() {
    const [r, g, b] = this.rgb[0];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 110;
  }
}
