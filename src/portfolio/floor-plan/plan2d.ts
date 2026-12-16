// 2D architectural plan rendered as SVG from the shared plan data.
import { PLAN, area, fmt, toPyeong, type Furniture, type Room } from './plan';
import { doorFrame, solidRanges, span, wallFrame } from './geom';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag: string, attrs: Record<string, string | number> = {}, parent?: Element) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  parent?.appendChild(e);
  return e;
};

const M = 1.05; // margin around the plan, metres

function furniturePath(f: Furniture, g: Element) {
  const common = { fill: '#fffdf9', 'fill-opacity': 0.6, stroke: '#b4a998', 'stroke-width': 0.014 };
  if (f.kind === 'rug') {
    el('rect', { x: f.x, y: f.y, width: f.w, height: f.d, rx: 0.06, fill: 'none', stroke: '#c2b59f', 'stroke-width': 0.016, 'stroke-dasharray': '0.06 0.05' }, g);
    return;
  }
  if (f.kind === 'plant') {
    el('circle', { cx: f.x + f.w / 2, cy: f.y + f.d / 2, r: f.w / 2, fill: '#dbe7d3', stroke: '#93ad89', 'stroke-width': 0.018 }, g);
    return;
  }
  el('rect', { x: f.x, y: f.y, width: f.w, height: f.d, rx: f.kind === 'toilet' || f.kind === 'tub' ? 0.12 : 0.04, ...common }, g);
  if (f.kind === 'bed') {
    // pillows on the head side
    const horiz = f.facing === 'e' || f.facing === 'w';
    const n = (horiz ? f.d : f.w) > 1.2 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      if (horiz) {
        const px = f.facing === 'e' ? f.x + 0.08 : f.x + f.w - 0.38;
        el('rect', { x: px, y: f.y + 0.1 + (i * (f.d - 0.2)) / n, width: 0.3, height: (f.d - 0.2) / n - 0.06, rx: 0.06, ...common }, g);
      } else {
        const py = f.facing === 's' ? f.y + 0.08 : f.y + f.d - 0.38;
        el('rect', { x: f.x + 0.1 + (i * (f.w - 0.2)) / n, y: py, width: (f.w - 0.2) / n - 0.06, height: 0.3, rx: 0.06, ...common }, g);
      }
    }
    const fold = f.facing === 'e' ? `M${f.x + 0.5} ${f.y} V${f.y + f.d}` : f.facing === 'w' ? `M${f.x + f.w - 0.5} ${f.y} V${f.y + f.d}` : f.facing === 's' ? `M${f.x} ${f.y + 0.5} H${f.x + f.w}` : `M${f.x} ${f.y + f.d - 0.5} H${f.x + f.w}`;
    el('path', { d: fold, stroke: '#a99d8e', 'stroke-width': 0.014, fill: 'none' }, g);
  }
  if (f.kind === 'sofa') {
    const back = 0.22;
    if (f.facing === 'w') el('rect', { x: f.x + f.w - back, y: f.y, width: back, height: f.d, rx: 0.04, ...common }, g);
    if (f.facing === 'e') el('rect', { x: f.x, y: f.y, width: back, height: f.d, rx: 0.04, ...common }, g);
  }
  if (f.kind === 'sink' || f.kind === 'tub') {
    el('rect', { x: f.x + 0.08, y: f.y + 0.08, width: f.w - 0.16, height: f.d - 0.16, rx: 0.1, fill: 'none', stroke: '#a99d8e', 'stroke-width': 0.014 }, g);
  }
}

export interface Plan2D {
  svg: SVGSVGElement;
  setActive(show: string | null, pinned?: string | null): void;
  marker?: SVGGElement;
}

export function buildPlan2D(opts: { mini?: boolean; onHover?: (id: string | null) => void; onSelect?: (id: string) => void } = {}): Plan2D {
  const { mini = false } = opts;
  const W = PLAN.width, D = PLAN.depth;
  const svg = el('svg', {
    viewBox: mini ? `-0.3 -0.3 ${W + 0.6} ${D + 0.6}` : `${-M} ${-M - 0.8} ${W + 2 * M} ${D + 2 * M + 0.75}`,
    class: mini ? 'plan-svg mini' : 'plan-svg',
    role: mini ? 'presentation' : 'img',
    'aria-label': mini ? '' : `${PLAN.name} 평면도`,
  }) as SVGSVGElement;

  // rooms
  const roomLayer = el('g', { class: 'rooms' }, svg);
  const roomEls = new Map<string, Element>();
  for (const r of PLAN.rooms) {
    const g = el('g', { class: 'room', 'data-id': r.id, tabindex: mini ? -1 : 0, role: mini ? 'presentation' : 'button', 'aria-label': `${r.name} ${fmt(area(r))}제곱미터` }, roomLayer);
    el('rect', { x: r.x, y: r.y, width: r.w, height: r.d, fill: r.color }, g);
    roomEls.set(r.id, g);
  }
  // 현관 step line
  el('path', { d: 'M6.4 1.4 H8.2', stroke: '#9b9184', 'stroke-width': 0.02, 'stroke-dasharray': '0.08 0.06' }, svg);

  // furniture
  if (!mini) {
    const fl = el('g', { class: 'furniture', 'pointer-events': 'none' }, svg);
    for (const f of PLAN.furniture) furniturePath(f, fl);
  }

  // walls
  const wallLayer = el('g', { class: 'walls', 'pointer-events': 'none' }, svg);
  for (const w of PLAN.walls) {
    const f = wallFrame(w);
    const ht = w.t / 2;
    const quad = (a: number, b: number, fill: string, ext0 = 0, ext1 = 0, half = ht) => {
      const ax = w.x1 + f.ux * (a - ext0), ay = w.y1 + f.uy * (a - ext0);
      const bx = w.x1 + f.ux * (b + ext1), by = w.y1 + f.uy * (b + ext1);
      const pts = [[ax + f.nx * half, ay + f.ny * half], [bx + f.nx * half, by + f.ny * half], [bx - f.nx * half, by - f.ny * half], [ax - f.nx * half, ay - f.ny * half]];
      return el('polygon', { points: pts.map((p) => p.join(',')).join(' '), fill }, wallLayer);
    };
    for (const [a, b] of solidRanges(w)) quad(a, b, '#2b2d31', a < 1e-6 ? ht : 0, b > f.len - 1e-6 ? ht : 0);
    for (const o of w.openings ?? []) {
      const [a, b] = span(o);
      if (o.type === 'window') {
        quad(a, b, '#ffffff', 0, 0, ht);
        const p = (t: number, off: number) => `${w.x1 + f.ux * t + f.nx * off},${w.y1 + f.uy * t + f.ny * off}`;
        el('polygon', { points: [p(a, ht), p(b, ht), p(b, -ht), p(a, -ht)].join(' '), fill: '#f6fbfd', stroke: '#2b2d31', 'stroke-width': 0.014 }, wallLayer);
        el('path', { d: `M${p(a, 0)} L${p(b, 0)}`, stroke: '#5a8fb0', 'stroke-width': 0.02 }, wallLayer);
      } else if (o.type === 'slide') {
        const p = (t: number, off: number) => `${w.x1 + f.ux * t + f.nx * off},${w.y1 + f.uy * t + f.ny * off}`;
        el('polygon', { points: [p(a, ht), p(b, ht), p(b, -ht), p(a, -ht)].join(' '), fill: '#f6fbfd' }, wallLayer);
        const mid = (a + b) / 2;
        el('path', { d: `M${p(a, 0.035)} L${p(mid + 0.08, 0.035)} M${p(mid - 0.08, -0.035)} L${p(b, -0.035)}`, stroke: '#5a8fb0', 'stroke-width': 0.035 }, wallLayer);
        el('path', { d: `M${p(a, ht)} L${p(a, -ht)} M${p(b, ht)} L${p(b, -ht)}`, stroke: '#2b2d31', 'stroke-width': 0.02 }, wallLayer);
      } else if (o.type === 'door' && !mini) {
        const d = doorFrame(w, o);
        const lx = d.hx + d.sx * d.width, ly = d.hy + d.sy * d.width;
        const ex = d.hx + d.cx * d.width, ey = d.hy + d.cy * d.width;
        // sweep direction: cross product sign decides the arc flag
        const cross = d.sx * d.cy - d.sy * d.cx;
        el('path', { d: `M${lx} ${ly} A${d.width} ${d.width} 0 0 ${cross > 0 ? 1 : 0} ${ex} ${ey}`, fill: 'none', stroke: '#9b9184', 'stroke-width': 0.014, 'stroke-dasharray': '0.05 0.04' }, wallLayer);
        el('path', { d: `M${d.hx} ${d.hy} L${lx} ${ly}`, stroke: '#2b2d31', 'stroke-width': 0.04, 'stroke-linecap': 'round' }, wallLayer);
      }
    }
  }

  // labels
  if (!mini) {
    const labels = el('g', { class: 'labels', 'pointer-events': 'none' }, svg);
    for (const r of PLAN.rooms) {
      const cx = r.x + r.w / 2, cy = r.y + r.d / 2 + (r.id === 'living' ? -0.9 : r.id === 'master' ? 0.95 : r.id === 'kitchen' ? -0.8 : r.id === 'room1' ? 0.9 : 0);
      const fs = Math.min(0.3, r.w * 0.12, r.d * 0.2);
      const g = el('g', { class: 'label', 'data-id': r.id }, labels);
      const t1 = el('text', { x: cx, y: cy - fs * 0.15, 'font-size': fs, 'text-anchor': 'middle', class: 'lbl-name' }, g);
      t1.textContent = r.name;
      const t2 = el('text', { x: cx, y: cy + fs * 0.95, 'font-size': fs * 0.68, 'text-anchor': 'middle', class: 'lbl-area' }, g);
      t2.textContent = `${fmt(area(r), 1)}㎡ · ${fmt(toPyeong(area(r)), 1)}평`;
    }

    // dimension strings (mm), as on a Korean 분양 plan
    const dims = el('g', { class: 'dims', 'pointer-events': 'none' }, svg);
    const dimRow = (stops: number[], y: number, tick: number) => {
      el('path', { d: `M${stops[0]} ${y} H${stops[stops.length - 1]}`, stroke: '#8d8478', 'stroke-width': 0.012 }, dims);
      stops.forEach((x) => el('path', { d: `M${x} ${y - tick} V${y + tick}`, stroke: '#8d8478', 'stroke-width': 0.012 }, dims));
      for (let i = 0; i < stops.length - 1; i++) {
        const t = el('text', { x: (stops[i] + stops[i + 1]) / 2, y: y - 0.07, 'font-size': 0.17, 'text-anchor': 'middle', class: 'dim' }, dims);
        t.textContent = Math.round((stops[i + 1] - stops[i]) * 1000).toLocaleString('en-US');
      }
    };
    dimRow([0, 2.4, 6.4, 8.2, 10.8], -1.2, 0.06);
    dimRow([0, 10.8], -1.55, 0.06);
    dimRow([0, 3.7, 7.9, 10.8], D + 0.55, 0.06);
    const dimCol = (stops: number[], x: number) => {
      el('path', { d: `M${x} ${stops[0]} V${stops[stops.length - 1]}`, stroke: '#8d8478', 'stroke-width': 0.012 }, dims);
      stops.forEach((y) => el('path', { d: `M${x - 0.06} ${y} H${x + 0.06}`, stroke: '#8d8478', 'stroke-width': 0.012 }, dims));
      for (let i = 0; i < stops.length - 1; i++) {
        const my = (stops[i] + stops[i + 1]) / 2;
        const t = el('text', { x: x - 0.08, y: my, 'font-size': 0.17, 'text-anchor': 'middle', class: 'dim', transform: `rotate(-90 ${x - 0.08} ${my})` }, dims);
        t.textContent = Math.round((stops[i + 1] - stops[i]) * 1000).toLocaleString('en-US');
      }
    };
    dimCol([0, 3.8, 7.86, 9.26], -0.5);

    // north arrow
    const na = el('g', { transform: `translate(${W + 0.55} ${-0.55})`, class: 'north' }, svg);
    el('circle', { r: 0.26, fill: '#fff', stroke: '#8d8478', 'stroke-width': 0.014 }, na);
    el('path', { d: 'M0 -0.19 L0.09 0.12 L0 0.06 L-0.09 0.12 Z', fill: '#2b2d31' }, na);
    const nt = el('text', { y: -0.32, 'font-size': 0.16, 'text-anchor': 'middle', class: 'dim' }, na);
    nt.textContent = 'N';
  }

  const setActive = (show: string | null, pinned: string | null = null) => {
    roomEls.forEach((g, rid) => {
      g.classList.toggle('hot', rid === show);
      g.classList.toggle('pinned', rid === pinned);
    });
    svg.querySelectorAll('.label').forEach((l) => l.classList.toggle('hot', l.getAttribute('data-id') === show));
  };

  if (!mini) {
    roomLayer.addEventListener('pointerover', (e) => {
      const g = (e.target as Element).closest('.room');
      if (g && (e as PointerEvent).pointerType === 'mouse') opts.onHover?.(g.getAttribute('data-id'));
    });
    roomLayer.addEventListener('pointerleave', (e) => { if ((e as PointerEvent).pointerType === 'mouse') opts.onHover?.(null); });
    roomLayer.addEventListener('click', (e) => {
      const g = (e.target as Element).closest('.room');
      if (g) opts.onSelect?.(g.getAttribute('data-id')!);
    });
    roomLayer.addEventListener('keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key !== 'Enter' && ke.key !== ' ') return;
      const g = (e.target as Element).closest('.room');
      if (g) { e.preventDefault(); opts.onSelect?.(g.getAttribute('data-id')!); }
    });
  }

  let marker: SVGGElement | undefined;
  if (mini) {
    marker = el('g', { class: 'marker' }, svg) as SVGGElement;
    el('path', { d: 'M0 0 L1.6 -0.75 A1.8 1.8 0 0 1 1.6 0.75 Z', fill: 'rgba(59,111,216,0.28)' }, marker);
    el('circle', { r: 0.22, fill: '#3b6fd8', stroke: '#fff', 'stroke-width': 0.08 }, marker);
  }
  return { svg, setActive, marker };
}

export function roomById(id: string): Room {
  return PLAN.rooms.find((r) => r.id === id)!;
}
