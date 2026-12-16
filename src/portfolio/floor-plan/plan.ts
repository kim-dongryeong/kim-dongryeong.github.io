// Single source of truth for the floor plan. Both the 2D SVG plan and the 3D model are generated from this data.
// Units: metres. Plan coordinates: x grows to the east (right), y grows to the south (down the page).
// Room rectangles run along wall centre lines, which is how Korean 전용면적 is measured.

export type RoomKind = 'living' | 'bed' | 'wet' | 'entry' | 'service';

export interface Room {
  id: string;
  name: string;
  kind: RoomKind;
  x: number; y: number; w: number; d: number;
  /** included in 전용면적 (balcony is service area, not included) */
  exclusive: boolean;
  /** colour used in the 2D plan and in the "zone colour" 3D floor mode */
  color: string;
  /** which floor finish applies: the user's choice, or fixed tile for wet areas */
  floor: 'main' | 'tile' | 'stone';
  note: string;
}

export type OpeningType = 'door' | 'slide' | 'window' | 'opening';
export interface Opening {
  type: OpeningType;
  /** distance along the wall from its start point to the opening's centre */
  at: number;
  width: number;
  sill?: number;
  head?: number;
  /** door: hinge at the start-side (-1) or end-side (+1) jamb */
  hinge?: -1 | 1;
  /** door: swings to the left (-1) or right (+1) of the wall direction */
  swing?: -1 | 1;
  /** door: how far the 3D leaf stands open, 0 (closed) to 1 (90°). Default 0.8 */
  open?: number;
}
export interface Wall {
  x1: number; y1: number; x2: number; y2: number;
  t: number;
  h?: number;
  openings?: Opening[];
}

export interface Furniture {
  kind: 'bed' | 'sofa' | 'table' | 'counter' | 'box' | 'rug' | 'chair' | 'toilet' | 'sink' | 'tub' | 'tv' | 'plant' | 'wardrobe';
  x: number; y: number; w: number; d: number; h: number;
  color: string;
  /** rotation in quarter turns, used by kinds with a front side (bed head, sofa back) */
  facing?: 'n' | 's' | 'e' | 'w';
}

export const WALL_H = 2.4;
const EXT = 0.2;
const INT = 0.12;

export const PLAN = {
  name: '하람 리버하임 84A',
  width: 10.8,
  depth: 9.26,
  rooms: [
    { id: 'living', name: '거실', kind: 'living', x: 3.7, y: 3.8, w: 4.2, d: 4.06, exclusive: true, color: '#f3d9a7', floor: 'main', note: '남향 4.2m 전면 창. 주방과 하나로 이어지는 넓은 공간입니다.' },
    { id: 'kitchen', name: '주방·식당', kind: 'living', x: 2.4, y: 0, w: 4.0, d: 3.8, exclusive: true, color: '#f6e3bf', floor: 'main', note: 'ㄱ자 조리대와 4인 식탁. 거실과 벽 없이 연결됩니다.' },
    { id: 'master', name: '안방', kind: 'bed', x: 0, y: 3.8, w: 3.7, d: 4.06, exclusive: true, color: '#c9dcef', floor: 'main', note: '퀸 침대가 들어가는 남향 안방. 드레스룸과 전용 욕실이 붙어 있습니다.' },
    { id: 'dress', name: '드레스룸', kind: 'service', x: 0, y: 1.9, w: 2.4, d: 1.9, exclusive: true, color: '#d9d2ec', floor: 'main', note: '안방에서 바로 들어가는 붙박이 수납 공간입니다.' },
    { id: 'mbath', name: '안방 욕실', kind: 'wet', x: 0, y: 0, w: 2.4, d: 1.9, exclusive: true, color: '#bfe3e0', floor: 'tile', note: '샤워 부스와 세면대가 있는 안방 전용 욕실입니다.' },
    { id: 'room1', name: '작은방 1', kind: 'bed', x: 7.9, y: 3.8, w: 2.9, d: 4.06, exclusive: true, color: '#d3e6cf', floor: 'main', note: '발코니와 이어지는 남향 방. 아이 방이나 서재로 알맞습니다.' },
    { id: 'room2', name: '작은방 2', kind: 'bed', x: 8.2, y: 0, w: 2.6, d: 2.4, exclusive: true, color: '#e4ecc8', floor: 'main', note: '북쪽 창이 있는 조용한 방. 손님방이나 작업실로 씁니다.' },
    { id: 'bath', name: '공용 욕실', kind: 'wet', x: 8.2, y: 2.4, w: 2.6, d: 1.4, exclusive: true, color: '#c4e6ea', floor: 'tile', note: '욕조가 있는 공용 욕실입니다.' },
    { id: 'hall', name: '복도', kind: 'entry', x: 6.4, y: 1.4, w: 1.8, d: 2.4, exclusive: true, color: '#ece6dc', floor: 'main', note: '현관에서 거실과 방으로 이어지는 동선입니다.' },
    { id: 'entry', name: '현관', kind: 'entry', x: 6.4, y: 0, w: 1.8, d: 1.4, exclusive: true, color: '#e2dbd0', floor: 'stone', note: '신발장과 중문 자리가 있는 현관입니다.' },
    { id: 'balcony', name: '발코니', kind: 'service', x: 0, y: 7.86, w: 10.8, d: 1.4, exclusive: false, color: '#e3e8ea', floor: 'tile', note: '전면 발코니(서비스 면적). 전용면적에는 들어가지 않습니다.' },
  ] as Room[],
  walls: [
    // exterior
    { x1: 0, y1: 0, x2: 10.8, y2: 0, t: EXT, openings: [
      { type: 'window', at: 0.9, width: 0.8, sill: 1.4, head: 2.0 },
      { type: 'window', at: 4.4, width: 2.2, sill: 1.05, head: 2.1 },
      { type: 'door', at: 7.3, width: 1.0, hinge: 1, swing: -1, open: 0 }, // Korean front doors open outward; shown closed in 3D
      { type: 'window', at: 9.5, width: 1.4, sill: 0.9, head: 2.1 },
    ] },
    { x1: 10.8, y1: 0, x2: 10.8, y2: 9.26, t: EXT, openings: [
      { type: 'window', at: 3.1, width: 0.6, sill: 1.4, head: 2.0 },
      { type: 'window', at: 5.9, width: 1.5, sill: 0.9, head: 2.1 },
    ] },
    { x1: 0, y1: 0, x2: 0, y2: 9.26, t: EXT, openings: [
      { type: 'window', at: 5.9, width: 1.6, sill: 0.9, head: 2.1 },
    ] },
    { x1: 0, y1: 7.86, x2: 10.8, y2: 7.86, t: EXT, openings: [
      { type: 'slide', at: 1.85, width: 2.6 },
      { type: 'slide', at: 5.8, width: 3.4 },
      { type: 'slide', at: 9.35, width: 1.9 },
    ] },
    { x1: 0, y1: 9.26, x2: 10.8, y2: 9.26, t: EXT, openings: [
      { type: 'window', at: 5.4, width: 10.4, sill: 0.9, head: 2.3 },
    ] },
    // interior
    { x1: 0, y1: 1.9, x2: 2.4, y2: 1.9, t: INT, openings: [{ type: 'door', at: 1.75, width: 0.7, hinge: 1, swing: -1 }] },
    { x1: 2.4, y1: 0, x2: 2.4, y2: 3.8, t: INT },
    { x1: 0, y1: 3.8, x2: 3.7, y2: 3.8, t: INT, openings: [{ type: 'opening', at: 1.2, width: 0.9 }] },
    { x1: 3.7, y1: 3.8, x2: 3.7, y2: 7.86, t: INT, openings: [{ type: 'door', at: 0.65, width: 0.9, hinge: -1, swing: 1 }] },
    { x1: 6.4, y1: 0, x2: 6.4, y2: 2.6, t: INT },
    { x1: 8.2, y1: 0, x2: 8.2, y2: 3.8, t: INT, openings: [
      { type: 'door', at: 1.95, width: 0.8, hinge: -1, swing: -1 },
      { type: 'door', at: 3.0, width: 0.7, hinge: 1, swing: 1 },
    ] },
    { x1: 8.2, y1: 2.4, x2: 10.8, y2: 2.4, t: INT },
    { x1: 7.9, y1: 3.8, x2: 10.8, y2: 3.8, t: INT },
    { x1: 7.9, y1: 3.8, x2: 7.9, y2: 7.86, t: INT, openings: [{ type: 'door', at: 0.65, width: 0.9, hinge: -1, swing: -1 }] },
  ] as Wall[],
  furniture: [
    // 안방
    { kind: 'bed', x: 0.15, y: 4.75, w: 2.15, d: 1.65, h: 0.5, color: '#e9e4dc', facing: 'e' },
    { kind: 'box', x: 0.15, y: 4.25, w: 0.45, d: 0.42, h: 0.5, color: '#b98d62' },
    { kind: 'box', x: 0.15, y: 6.5, w: 0.45, d: 0.42, h: 0.5, color: '#b98d62' },
    { kind: 'wardrobe', x: 3.05, y: 5.0, w: 0.55, d: 1.8, h: 1.1, color: '#d8cfc2' },
    // 드레스룸
    { kind: 'wardrobe', x: 0.1, y: 2.0, w: 0.6, d: 1.7, h: 2.2, color: '#e5ded3' },
    { kind: 'wardrobe', x: 0.8, y: 2.0, w: 1.5, d: 0.55, h: 2.2, color: '#e5ded3' },
    // 안방 욕실
    { kind: 'sink', x: 0.15, y: 0.15, w: 0.9, d: 0.5, h: 0.85, color: '#f4f4f2' },
    { kind: 'toilet', x: 1.55, y: 0.15, w: 0.45, d: 0.7, h: 0.75, color: '#fafafa', facing: 's' },
    { kind: 'box', x: 0.15, y: 0.95, w: 0.9, d: 0.85, h: 0.05, color: '#d6dfe2' },
    // 주방
    { kind: 'counter', x: 2.55, y: 0.15, w: 3.7, d: 0.6, h: 0.9, color: '#f2efe9' },
    { kind: 'counter', x: 2.55, y: 0.75, w: 0.6, d: 1.6, h: 0.9, color: '#f2efe9' },
    { kind: 'box', x: 5.55, y: 0.15, w: 0.7, d: 0.7, h: 1.9, color: '#d9dcdf' },
    { kind: 'table', x: 3.8, y: 1.9, w: 1.5, d: 0.85, h: 0.74, color: '#a8794e' },
    { kind: 'chair', x: 3.95, y: 1.45, w: 0.42, d: 0.42, h: 0.45, color: '#3e4146', facing: 's' },
    { kind: 'chair', x: 4.75, y: 1.45, w: 0.42, d: 0.42, h: 0.45, color: '#3e4146', facing: 's' },
    { kind: 'chair', x: 3.95, y: 2.8, w: 0.42, d: 0.42, h: 0.45, color: '#3e4146', facing: 'n' },
    { kind: 'chair', x: 4.75, y: 2.8, w: 0.42, d: 0.42, h: 0.45, color: '#3e4146', facing: 'n' },
    // 거실
    { kind: 'sofa', x: 6.85, y: 4.9, w: 0.9, d: 2.5, h: 0.8, color: '#7d8a99', facing: 'w' },
    { kind: 'rug', x: 4.9, y: 4.85, w: 1.8, d: 2.6, h: 0.01, color: '#d9cdb8' },
    { kind: 'table', x: 5.4, y: 5.55, w: 0.8, d: 1.2, h: 0.38, color: '#8a6a4c' },
    { kind: 'tv', x: 3.82, y: 5.0, w: 0.42, d: 2.0, h: 0.45, color: '#2d2f33', facing: 'e' },
    { kind: 'plant', x: 7.25, y: 7.2, w: 0.45, d: 0.45, h: 1.3, color: '#5f8a5a' },
    // 작은방 1
    { kind: 'bed', x: 9.75, y: 4.0, w: 0.95, d: 2.0, h: 0.45, color: '#e6ece4', facing: 's' },
    { kind: 'table', x: 8.02, y: 5.6, w: 0.65, d: 1.3, h: 0.74, color: '#cfc4b4' },
    { kind: 'chair', x: 8.75, y: 6.05, w: 0.42, d: 0.42, h: 0.45, color: '#5b6f63', facing: 'w' },
    { kind: 'wardrobe', x: 8.85, y: 3.92, w: 0.85, d: 0.55, h: 1.9, color: '#ece6dc' },
    // 작은방 2
    { kind: 'table', x: 8.35, y: 0.15, w: 1.4, d: 0.65, h: 0.74, color: '#b7a58e' },
    { kind: 'chair', x: 8.85, y: 0.85, w: 0.42, d: 0.42, h: 0.45, color: '#44474c', facing: 'n' },
    { kind: 'wardrobe', x: 10.25, y: 0.15, w: 0.45, d: 2.1, h: 1.8, color: '#e8e1d6' },
    // 공용 욕실
    { kind: 'tub', x: 9.3, y: 2.52, w: 1.4, d: 0.75, h: 0.55, color: '#fbfbfb' },
    { kind: 'toilet', x: 8.35, y: 3.05, w: 0.45, d: 0.65, h: 0.75, color: '#fafafa', facing: 'n' },
    { kind: 'sink', x: 8.35, y: 2.52, w: 0.5, d: 0.45, h: 0.85, color: '#f4f4f2' },
    // 현관
    { kind: 'wardrobe', x: 6.5, y: 0.15, w: 0.3, d: 1.15, h: 2.1, color: '#d9cdbd' },
    // 발코니
    { kind: 'box', x: 0.2, y: 8.0, w: 0.65, d: 0.65, h: 0.95, color: '#e9ecee' },
    { kind: 'box', x: 0.9, y: 8.0, w: 0.65, d: 0.65, h: 0.95, color: '#e9ecee' },
    { kind: 'plant', x: 6.2, y: 8.3, w: 0.5, d: 0.5, h: 0.9, color: '#6f9a63' },
    { kind: 'plant', x: 4.1, y: 8.4, w: 0.4, d: 0.4, h: 0.7, color: '#6f9a63' },
  ] as Furniture[],
};

export const PYEONG = 3.305785;
export const toPyeong = (m2: number) => m2 / PYEONG;
export const area = (r: Room) => r.w * r.d;
export const exclusiveArea = () => PLAN.rooms.filter((r) => r.exclusive).reduce((s, r) => s + area(r), 0);
export const serviceArea = () => PLAN.rooms.filter((r) => !r.exclusive).reduce((s, r) => s + area(r), 0);
export const fmt = (n: number, d = 2) => n.toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });

export const FLOORS = [
  { id: 'oak', name: '내추럴 오크', sub: '원목 마루' },
  { id: 'walnut', name: '월넛', sub: '진한 원목 마루' },
  { id: 'chevron', name: '쉐브론', sub: '밝은 오크 V자 패턴' },
  { id: 'tile', name: '포세린 타일', sub: '500×500 무광 대형 타일' },
];
export const WALLS = [
  { id: 'white', name: '퓨어 화이트', color: '#f4f2ee' },
  { id: 'greige', name: '그레이지', color: '#ddd6cb' },
  { id: 'sage', name: '세이지', color: '#cfd8c8' },
  { id: 'clay', name: '클레이', color: '#e6d2c0' },
];

/** Camera tour: eye-level stops through the home. Positions are plan coordinates (x, y) plus a look-at point. */
export const TOUR = [
  { room: 'entry', from: [7.3, 0.55], look: [7.3, 3.2], text: '현관에 들어서면 복도 끝으로 거실 창이 보입니다.' },
  { room: 'hall', from: [7.25, 2.6], look: [5.0, 6.8], text: '복도에서 바로 거실과 주방이 열립니다.' },
  { room: 'living', from: [7.4, 4.3], look: [4.2, 7.3], text: '거실은 남쪽 발코니까지 4.2m 너비로 트여 있습니다.' },
  { room: 'kitchen', from: [6.0, 3.4], look: [3.0, 0.6], text: '주방은 ㄱ자 조리대와 4인 식탁이 들어가는 크기입니다.' },
  { room: 'master', from: [3.3, 7.2], look: [0.6, 4.6], text: '안방에는 퀸 침대와 화장대를 두고도 여유가 있습니다.' },
  { room: 'room1', from: [8.4, 4.3], look: [10.4, 7.5], text: '작은방 1은 발코니와 이어진 밝은 남향 방입니다.' },
  { room: 'balcony', from: [9.8, 8.55], look: [1.0, 8.5], text: '전면 발코니는 세탁 공간과 작은 정원으로 쓸 수 있습니다.' },
];
