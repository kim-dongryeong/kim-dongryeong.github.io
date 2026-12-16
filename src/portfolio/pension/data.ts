// Data and drawing helpers for the fictional guest house demo "윤슬마루".
// Shared by the page (server render) and the client script (calendar and price calculation).

export type RateKind = 'weekday' | 'weekend' | 'peak';

export interface Room {
  id: string;
  name: string;
  en: string;
  tagline: string;
  size: string;
  base: number;
  max: number;
  rates: Record<RateKind, number>;
  amenities: string[];
  view: 'sea' | 'sunset' | 'forest' | 'night';
  palette: { wall: string; floor: string; bed: string; blanket: string; accent: string; frame: string };
}

export const EXTRA_PERSON = 20000;

export const rooms: Room[] = [
  {
    id: 'mulgyeol',
    name: '물결',
    en: 'Mulgyeol',
    tagline: '창 하나 가득 바다가 들어오는 2인실',
    size: '10평 · 원룸형',
    base: 2,
    max: 3,
    rates: { weekday: 140000, weekend: 190000, peak: 240000 },
    amenities: ['오션뷰 통창', '퀸 침대', '개별 테라스', '캡슐 커피머신'],
    view: 'sea',
    palette: { wall: '#f3ece2', floor: '#d9c4a5', bed: '#ffffff', blanket: '#9cc3cf', accent: '#e07a5f', frame: '#8a6d4f' },
  },
  {
    id: 'morae',
    name: '모래',
    en: 'Morae',
    tagline: '아이와 함께 머물기 좋은 가족실',
    size: '16평 · 방 2개',
    base: 4,
    max: 6,
    rates: { weekday: 190000, weekend: 250000, peak: 320000 },
    amenities: ['키즈 텐트', '퀸 + 더블 침대', '개별 바비큐', '취사 가능'],
    view: 'sunset',
    palette: { wall: '#f6e7d8', floor: '#cfae86', bed: '#fffaf3', blanket: '#f2b880', accent: '#c96f53', frame: '#7d5a3c' },
  },
  {
    id: 'solsup',
    name: '솔숲',
    en: 'Solsup',
    tagline: '소나무 숲을 마주한 프라이빗 독채',
    size: '14평 · 독채',
    base: 2,
    max: 2,
    rates: { weekday: 220000, weekend: 280000, peak: 350000 },
    amenities: ['야외 히노키 스파', '킹 침대', '불멍 화로', '조식 바구니'],
    view: 'forest',
    palette: { wall: '#e9eee6', floor: '#b89b77', bed: '#ffffff', blanket: '#7f9a7a', accent: '#d08c4f', frame: '#5c4a36' },
  },
  {
    id: 'deungdae',
    name: '등대',
    en: 'Deungdae',
    tagline: '복층 다락에서 등대 불빛을 보는 스위트',
    size: '24평 · 복층',
    base: 4,
    max: 8,
    rates: { weekday: 290000, weekend: 370000, peak: 450000 },
    amenities: ['복층 다락', '대형 거실', '보드게임 라운지', '전용 주차 2대'],
    view: 'night',
    palette: { wall: '#e6e3ee', floor: '#a88f74', bed: '#fdfcff', blanket: '#5d6f9a', accent: '#f0b45e', frame: '#4a4058' },
  },
];

// Example holiday list (used to charge the weekend rate on the night before a holiday).
const HOLIDAYS = new Set([
  '2026-12-25', '2027-01-01', '2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09', '2027-03-01',
  '2027-05-05', '2027-05-13', '2027-06-06', '2027-08-15', '2027-08-16', '2027-09-14', '2027-09-15',
  '2027-09-16', '2027-10-03', '2027-10-04', '2027-10-09', '2027-10-11', '2027-12-25',
]);

export const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const won = (n: number) => n.toLocaleString('ko-KR') + '원';

export function isPeak(d: Date) {
  const m = d.getMonth() + 1;
  const day = d.getDate();
  return (m === 7 && day >= 15) || (m === 8 && day <= 24) || (m === 12 && day >= 24);
}

/** Which rate applies to the night that starts on date d. */
export function nightKind(d: Date): RateKind {
  if (isPeak(d)) return 'peak';
  const dow = d.getDay();
  if (dow === 5 || dow === 6 || HOLIDAYS.has(ymd(addDays(d, 1)))) return 'weekend';
  return 'weekday';
}

/** Deterministic fake occupancy so the calendar looks lived-in but stays the same on every visit. */
export function isBooked(roomId: string, d: Date) {
  const key = roomId + ymd(d);
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const r = ((h >>> 0) % 1000) / 1000;
  const kind = nightKind(d);
  const pressure = kind === 'peak' ? 0.42 : kind === 'weekend' ? 0.3 : 0.1;
  return r < pressure;
}

export const KIND_LABEL: Record<RateKind, string> = { weekday: '주중', weekend: '주말', peak: '성수기' };

/* ---------- SVG helpers (server side) ---------- */

export function wavePath(y: number, amp: number, len: number, width = 2880, bottom = 900) {
  let d = `M0 ${y}`;
  for (let x = 0; x < width; x += len) {
    d += ` Q ${x + len / 4} ${y - amp} ${x + len / 2} ${y} T ${x + len} ${y}`;
  }
  return d + ` L ${width} ${bottom} L 0 ${bottom} Z`;
}

function windowView(room: Room, id: string) {
  const v = room.view;
  if (v === 'sea' || v === 'sunset') {
    const sky = v === 'sea' ? ['#bfe0ec', '#e9f4f6'] : ['#f6b38a', '#fbe0c4'];
    const sea = v === 'sea' ? '#3f8aa3' : '#c07a6a';
    const sun = v === 'sea' ? '' : `<circle cx="290" cy="118" r="16" fill="#fff1d6"/>`;
    return `<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
      <rect x="226" y="46" width="128" height="98" fill="url(#${id}s)"/>${sun}
      <rect x="226" y="112" width="128" height="32" fill="${sea}"/>
      <path d="M232 122h22M268 128h30M310 120h20M240 136h26" stroke="#ffffff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="258" cy="72" rx="20" ry="6" fill="#fff" opacity=".8"/>`;
  }
  if (v === 'forest') {
    let trees = '';
    for (let i = 0; i < 7; i++) {
      const x = 222 + i * 20;
      const h = 44 + ((i * 37) % 26);
      trees += `<path d="M${x} 144 L${x + 14} ${144 - h} L${x + 28} 144Z" fill="${i % 2 ? '#56705a' : '#6f8a6b'}"/>`;
    }
    return `<rect x="226" y="46" width="128" height="98" fill="#dfeadf"/>${trees}`;
  }
  // night with lighthouse
  return `<rect x="226" y="46" width="128" height="98" fill="#283457"/>
    <circle cx="250" cy="66" r="1.4" fill="#fff"/><circle cx="300" cy="58" r="1.2" fill="#fff"/><circle cx="336" cy="80" r="1.4" fill="#fff"/><circle cx="276" cy="90" r="1" fill="#fff"/>
    <circle cx="330" cy="62" r="9" fill="#f6e7b8"/>
    <rect x="226" y="120" width="128" height="24" fill="#1b2440"/>
    <path d="M296 120 L300 92 L306 92 L310 120Z" fill="#e9e4dc"/><rect x="297" y="88" width="12" height="6" fill="#f0b45e"/>
    <path d="M309 91 L354 80 L354 100Z" fill="#f0b45e" opacity=".35"/>`;
}

export function roomArt(room: Room) {
  const p = room.palette;
  const id = 'ra-' + room.en.toLowerCase();
  const loft = room.view === 'night'
    ? `<rect x="0" y="0" width="200" height="26" fill="${p.frame}" opacity=".18"/><path d="M0 26h200" stroke="${p.frame}" stroke-width="3"/><path d="M30 26v-14M60 26v-14M90 26v-14M120 26v-14M150 26v-14M180 26v-14" stroke="${p.frame}" stroke-width="2" opacity=".6"/>`
    : '';
  return `<svg viewBox="0 0 400 260" role="img" aria-label="${room.name} 객실 일러스트" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="${id}g"><stop offset="0" stop-color="#ffd99a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd99a" stop-opacity="0"/></radialGradient></defs>
    <rect width="400" height="260" fill="${p.wall}"/>
    ${loft}
    <rect y="204" width="400" height="56" fill="${p.floor}"/>
    <path d="M0 204h400" stroke="#000" stroke-opacity=".08" stroke-width="2"/>
    <g>${windowView(room, id)}</g>
    <rect x="222" y="42" width="136" height="106" rx="4" fill="none" stroke="${p.frame}" stroke-width="7"/>
    <path d="M290 44v102" stroke="${p.frame}" stroke-width="4"/>
    <path d="M206 34 q10 60 4 124 l18 0 q-6 -60 0 -124z" fill="#fff" opacity=".85"/>
    <path d="M374 34 q-10 60 -4 124 l-18 0 q6 -60 0 -124z" fill="#fff" opacity=".85"/>
    <circle cx="70" cy="132" r="56" fill="url(#${id}g)"/>
    <path d="M70 92v44" stroke="${p.frame}" stroke-width="2"/>
    <path d="M56 92h28l-6 -18h-16z" fill="${p.accent}"/>
    <rect x="52" y="136" width="36" height="34" rx="3" fill="${p.frame}" opacity=".85"/>
    <rect x="96" y="150" width="170" height="56" rx="10" fill="${p.bed}" stroke="#000" stroke-opacity=".06"/>
    <rect x="96" y="118" width="12" height="88" rx="4" fill="${p.frame}"/>
    <ellipse cx="132" cy="150" rx="22" ry="10" fill="#fff" stroke="#000" stroke-opacity=".07"/>
    <path d="M150 160 h116 v34 a10 10 0 0 1 -10 10 h-106z" fill="${p.blanket}"/>
    <path d="M150 172 h116" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>
    <rect x="300" y="182" width="22" height="24" rx="3" fill="${p.accent}" opacity=".85"/>
    <ellipse cx="304" cy="170" rx="9" ry="16" fill="#6f8a6b" transform="rotate(-18 304 170)"/>
    <ellipse cx="318" cy="166" rx="8" ry="18" fill="#56705a" transform="rotate(16 318 166)"/>
    <ellipse cx="200" cy="232" rx="70" ry="10" fill="#fff" opacity=".25"/>
  </svg>`;
}
