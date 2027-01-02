// The circuit: one bar of music drawn as a loop road seen from above at night.
// Each instrument is a lane, each sound a street lamp, and a headlight drives round once per bar.
// The same drawing is used on the intro page, in the studio and in exported videos.

import { TRACKS, type Program, type TrackName } from './lang';
import { LAMP, chordInfo, pitchHeight } from './model';

const TAU = Math.PI * 2;

/** every canvas colour outside the lamps themselves; theme.ts swaps the values, so read them while drawing */
export const LOOK = {
  font: "400 1px 'NC Display', sans-serif",
  /** 'r,g,b' because the alpha changes */
  beam: '255,240,205', beat: '160,176,235', off: '128,145,212',
  head: 'rgba(255,247,222,0.9)', lit: '#fffdf4', name: '#fffaf0',
  accent: ['#ffb347', '#62b6ff'],
  /** hue of the spectrum bars for deck A and deck B, and whether the sound wave is drawn over them */
  hue: [36, -152], wave: false,
  roll: { head: '#a9b2e0', out: '#0d1336', root: '#1d2660', row: '#151c4a', keyRoot: '#2b3678', key: '#1a2256', labelOut: '#7c88c2', labelRoot: '#f4f2ff', label: '#c4cbf0', note: '#8a96cf', rule: '#171f50', bar: '#4a57a0', beat: '#2d387c', step: '#1c255c' },
  video: { sky: ['#0b1030', '#18205c', '#3a2a6b'], glow: [] as string[], title: '#fff6e2', sub: '#b9c2f0', code: '#dfe3ff', link: '#ffc978' },
};
export type Look = typeof LOOK;
/** the theme's heading font at a given size, for canvas text */
export const lookFont = (px: number) => LOOK.font.replace('1px', `${px}px`);

interface Dot { i: number; len: number; acc: boolean; half: boolean; h: number; /** a very quiet hit */ ghost?: boolean; /** glides into the next note */ slide?: boolean }
interface Lane { tr: TrackName; n: number; dots: Dot[]; melodic: boolean }

const hex = (c: string, a: number) => `rgba(${parseInt(c.slice(1, 3), 16)},${parseInt(c.slice(3, 5), 16)},${parseInt(c.slice(5, 7), 16)},${a})`;
const sprites = new Map<string, HTMLCanvasElement>();
/** a soft pool of light; drawn once per colour because shadowBlur on every lamp is slow */
function glow(color: string): HTMLCanvasElement {
  let c = sprites.get(color);
  if (!c) {
    c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, hex(color, 0.9)); r.addColorStop(0.18, hex(color, 0.5)); r.addColorStop(0.5, hex(color, 0.12)); r.addColorStop(1, hex(color, 0));
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    sprites.set(color, c);
  }
  return c;
}

export class Ring {
  prog: Program | null = null;
  /** position inside the piece, in 16th steps (fractional); negative = stopped */
  pos = -1;
  muted: (t: TrackName) => boolean = () => false;
  hover: { tr: TrackName; i: number } | null = null;
  /** a lamp to point at while nobody has touched the ring yet */
  hint: { tr: TrackName; i: number } | null = null;
  accent = '#ffb347';
  private flashes = new Map<string, number>();
  private chordGlow = 0;
  private level = 0;

  lanes(bar: number): Lane[] {
    const p = this.prog;
    if (!p) return [];
    const out: Lane[] = [];
    for (const tr of TRACKS) {
      const tp = p.tracks[tr];
      if (!tp) continue;
      if (tp.type === 'steps') {
        const b = tp.bars[bar % tp.bars.length], melodic = tr === 'bass' || tr === 'pluck' || b.events.some((e) => e.pitch);
        out.push({ tr, n: b.n, melodic, dots: b.events.map((e) => ({ i: e.i, len: e.len, acc: e.vel > 0.9, half: e.prob < 1, slide: e.slide, ghost: e.ghost, h: melodic && e.pitch ? pitchHeight(p, tr, e.pitch.midi !== undefined ? midiTok(e.pitch.midi) : `${(e.pitch.deg ?? 0) + 1}${(e.pitch.oct ?? 0) > 0 ? '+' : (e.pitch.oct ?? 0) < 0 ? '-' : ''}`) : 0.5 })) });
      } else if (tp.type === 'arp') {
        const n = Math.min(32, tp.rate);
        out.push({ tr, n, melodic: true, dots: Array.from({ length: n }, (_, i) => ({ i, len: 1, acc: false, half: false, h: tp.mode === 'up' ? (i % 6) / 6 : tp.mode === 'down' ? 1 - (i % 6) / 6 : Math.abs(((i % 8) / 4) - 1) })) });
      } else if (tp.type === 'chords' && tp.hits) {
        const b = tp.hits[bar % tp.hits.length];
        out.push({ tr, n: b.n, melodic: false, dots: b.events.map((e) => ({ i: e.i, len: 1, acc: e.vel > 0.9, half: e.prob < 1, ghost: e.ghost, h: 0.5 })) });
      }
    }
    return out;
  }
  private geo(R: number, count: number) {
    const inner = R * 0.36, outer = R * 0.95;
    const w = Math.min(R * 0.14, (outer - inner) / Math.max(1, count));
    return { w, r: (k: number) => outer - w * (k + 0.5) };
  }

  /** an instrument sounded */
  flash(tr: TrackName) {
    if (this.pos < 0) return;
    if (tr === 'pad') this.chordGlow = 1;
    if (tr === 'kick') this.level = 1;
    for (const l of this.lanes(Math.floor(this.pos / 16))) if (l.tr === tr) this.flashes.set(`${tr}:${Math.floor(((this.pos % 16) * l.n) / 16 + 0.02)}`, 1);
  }

  /** which lamp is under a point, in the same units as draw() */
  hit(x: number, y: number, cx: number, cy: number, R: number): { tr: TrackName; i: number } | null {
    const lanes = this.lanes(Math.max(0, Math.floor(this.pos / 16)));
    const d = Math.hypot(x - cx, y - cy), g = this.geo(R, lanes.length);
    const k = lanes.findIndex((_, j) => Math.abs(d - g.r(j)) <= g.w / 2);
    if (k < 0) return null;
    const a = (Math.atan2(y - cy, x - cx) + Math.PI / 2 + TAU) % TAU, n = lanes[k].n;
    return { tr: lanes[k].tr, i: Math.round((a / TAU) * n) % n };
  }
  /** centre of a lamp, for placing a pointer next to it */
  at(tr: TrackName, i: number, cx: number, cy: number, R: number): { x: number; y: number } | null {
    const lanes = this.lanes(Math.max(0, Math.floor(this.pos / 16)));
    const k = lanes.findIndex((l) => l.tr === tr);
    if (k < 0) return null;
    const a = (i / lanes[k].n) * TAU - Math.PI / 2, r = this.geo(R, lanes.length).r(k);
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  }

  draw(g: CanvasRenderingContext2D, cx: number, cy: number, R: number, dt: number, opt: { text?: boolean; time?: number } = {}) {
    const fade = Math.pow(0.002, dt);
    const bar = Math.max(0, Math.floor(this.pos / 16)), inBar = this.pos < 0 ? -1 : this.pos % 16;
    const lanes = this.lanes(bar), geo = this.geo(R, lanes.length);
    const u = R / 300; // sizes below were tuned on a 600 px ring
    this.chordGlow *= Math.pow(0.1, dt); this.level *= fade;
    g.save();
    g.lineCap = 'round';

    // headlight beam: brightest at the head, trailing off behind it
    if (inBar >= 0) {
      const head = (inBar / 16) * TAU - Math.PI / 2;
      const beam = g.createConicGradient(head - 1.25, cx, cy);
      beam.addColorStop(0, `rgba(${LOOK.beam},0)`); beam.addColorStop(1.25 / TAU - 0.002, `rgba(${LOOK.beam},0.26)`); beam.addColorStop(1.25 / TAU, `rgba(${LOOK.beam},0)`); beam.addColorStop(1, `rgba(${LOOK.beam},0)`);
      g.fillStyle = beam;
      g.beginPath(); g.arc(cx, cy, R * 0.97, 0, TAU); g.arc(cx, cy, R * 0.34, 0, TAU, true); g.fill();
    }
    // lanes
    lanes.forEach((l, k) => {
      const r = geo.r(k), dim = this.muted(l.tr) ? 0.25 : 1;
      g.strokeStyle = hex(LAMP[l.tr], 0.17 * dim); g.lineWidth = Math.max(1, 1.4 * u);
      g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
      // unlit lamps
      for (let i = 0; i < l.n; i++) {
        const a = (i / l.n) * TAU - Math.PI / 2, beat = (i * 16) / l.n % 4 === 0;
        g.fillStyle = beat ? `rgba(${LOOK.beat},0.62)` : `rgba(${LOOK.off},0.34)`;
        g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, (beat ? 3.3 : 2.5) * u, 0, TAU); g.fill();
      }
      // a gliding note is joined to the next one by a thin road that bends to the next one's height
      for (const [j, d] of l.dots.entries()) {
        const nx = l.dots[j + 1];
        if (!d.slide || !nx || nx.i - d.i - d.len > 0.01) continue;
        const ang = (i: number) => (i / l.n) * TAU - Math.PI / 2, rad = (h: number) => r + (h - 0.5) * geo.w * 0.62;
        const a0 = ang(d.i + d.len - 1), a1 = ang(nx.i);
        g.strokeStyle = LAMP[l.tr]; g.globalAlpha = 0.8 * dim; g.lineWidth = 2.6 * u;
        g.beginPath();
        for (let k = 0; k <= 8; k++) { const f = k / 8, rr = rad(d.h + (nx.h - d.h) * f * f * (3 - 2 * f)), a = a0 + (a1 - a0) * f; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
        g.stroke(); g.globalAlpha = 1;
      }
      for (const d of l.dots) {
        const a = (d.i / l.n) * TAU - Math.PI / 2;
        const rr = r + (l.melodic ? (d.h - 0.5) * geo.w * 0.62 : 0);
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        const key = `${l.tr}:${Math.floor(d.i + 0.001)}`, f = this.flashes.get(key) ?? 0;
        const base = (l.melodic ? 5.2 : l.tr === 'kick' ? 8.6 : 7) * (d.acc ? 1.25 : d.ghost ? 0.56 : 1) * u, soft = d.ghost ? 0.62 : 1;
        const size = base * (1 + f * 0.5);
        g.globalAlpha = (d.half ? 0.55 : 1) * dim;
        g.globalCompositeOperation = 'lighter';
        const s = size * (5 + f * 7);
        g.globalAlpha *= (0.55 + f * 0.45) * soft;
        g.drawImage(glow(LAMP[l.tr]), x - s / 2, y - s / 2, s, s);
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = (d.half ? 0.6 : 1) * dim * soft;
        if (l.melodic && d.len > 1) {
          g.strokeStyle = LAMP[l.tr]; g.lineWidth = size * 1.25;
          g.beginPath(); g.arc(cx, cy, rr, a, a + ((d.len - 0.7) / l.n) * TAU); g.stroke();
        }
        g.fillStyle = f > 0.3 ? LOOK.lit : LAMP[l.tr];
        g.beginPath(); g.arc(x, y, size, 0, TAU);
        if (d.half) { g.lineWidth = 2.2 * u; g.strokeStyle = LAMP[l.tr]; g.stroke(); } else g.fill();
        g.globalAlpha = 1;
      }
    });
    for (const [k, v] of this.flashes) { const n = v * fade; if (n < 0.02) this.flashes.delete(k); else this.flashes.set(k, n); }

    // the lamp under the pointer, and the lamp the page suggests pressing
    for (const [h, pulse] of [[this.hover, 0], [this.hint, 1]] as const) {
      const p = h && this.at(h.tr, h.i, cx, cy, R);
      if (!p) continue;
      const k = pulse ? 0.5 + 0.5 * Math.sin((opt.time ?? 0) / 260) : 1;
      g.strokeStyle = `rgba(255,255,255,${pulse ? 0.45 + 0.5 * k : 0.9})`; g.lineWidth = 2 * u;
      g.beginPath(); g.arc(p.x, p.y, (pulse ? 12 + 5 * k : 12) * u, 0, TAU); g.stroke();
    }

    // the head itself
    if (inBar >= 0) {
      const a = (inBar / 16) * TAU - Math.PI / 2;
      g.strokeStyle = LOOK.head; g.lineWidth = 2 * u;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.355, cy + Math.sin(a) * R * 0.355); g.lineTo(cx + Math.cos(a) * R * 0.965, cy + Math.sin(a) * R * 0.965); g.stroke();
    }

    // the middle: the chord that is sounding
    const pad = this.prog?.tracks.pad;
    const ch = pad?.type === 'chords' ? pad.chords[Math.floor(bar / pad.every) % pad.chords.length] : null;
    const rc = R * 0.31, hue = ch ? LAMP.pad : this.accent;
    const disc = g.createRadialGradient(cx, cy, 0, cx, cy, rc);
    const lv = 0.13 + this.chordGlow * 0.4 + this.level * 0.12;
    disc.addColorStop(0, hex(hue, lv + 0.12)); disc.addColorStop(0.75, hex(hue, lv)); disc.addColorStop(1, hex(hue, lv * 0.6));
    g.fillStyle = disc; g.beginPath(); g.arc(cx, cy, rc, 0, TAU); g.fill();
    if (opt.text !== false && ch && !ch.rest && this.prog) {
      const inf = chordInfo(this.prog, ch.deg, ch.seventh);
      g.fillStyle = LOOK.name; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = 54 * u; g.font = lookFont(fs);
      const w = g.measureText(inf.name).width; if (w > rc * 1.6) { fs *= (rc * 1.6) / w; g.font = lookFont(fs); }
      g.fillText(inf.name, cx, cy + 2 * u);
    }
    g.restore();
  }
}
const N = ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b'];
const midiTok = (m: number) => N[m % 12] + (Math.floor(m / 12) - 1);

/** attach a ring to a canvas: sizing, pointer, and a draw call for the page's frame loop */
export function mountRing(cv: HTMLCanvasElement, ring: Ring, onPress?: (tr: TrackName, i: number) => void) {
  const g = cv.getContext('2d')!;
  let W = 0, H = 0, dpr = 1;
  const size = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr); };
  new ResizeObserver(size).observe(cv); size();
  const R = () => Math.min(W, H) / 2 - 2;
  const pick = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return ring.hit(e.clientX - r.left, e.clientY - r.top, W / 2, H / 2, R()); };
  if (onPress) {
    cv.addEventListener('pointermove', (e) => { ring.hover = e.pointerType === 'mouse' ? pick(e) : null; cv.style.cursor = ring.hover ? 'pointer' : ''; });
    cv.addEventListener('pointerleave', () => { ring.hover = null; });
    cv.addEventListener('click', (e) => { const h = pick(e as PointerEvent); if (h) onPress(h.tr, h.i); });
  }
  let last = 0;
  return {
    draw(time: number) {
      const dt = Math.min(0.1, (time - last) / 1000); last = time;
      if (!W) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      ring.draw(g, W / 2, H / 2, R(), dt, { time });
    },
    spot: (tr: TrackName, i: number) => ring.at(tr, i, W / 2, H / 2, R()),
  };
}
