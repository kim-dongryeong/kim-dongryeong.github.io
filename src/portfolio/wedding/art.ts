// Hand-built SVG illustrations for the fictional wedding invitation demo.
// Every "photo" in the gallery is drawn here, so the page needs no image files.

const n = (v: number) => Math.round(v * 10) / 10;

export function flower(x: number, y: number, r: number, color: string, center = '#f3d9a4', rot = 0) {
  let petals = '';
  for (let i = 0; i < 5; i++) {
    const a = rot + i * 72;
    petals += `<ellipse cx="${n(x)}" cy="${n(y - r * 0.55)}" rx="${n(r * 0.42)}" ry="${n(r * 0.6)}" fill="${color}" transform="rotate(${a} ${n(x)} ${n(y)})"/>`;
  }
  return `<g>${petals}<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.22)}" fill="${center}"/></g>`;
}

export function leaf(x: number, y: number, len: number, angle: number, color = '#9aa98f') {
  return `<ellipse cx="${n(x)}" cy="${n(y - len / 2)}" rx="${n(len * 0.22)}" ry="${n(len / 2)}" fill="${color}" transform="rotate(${angle} ${n(x)} ${n(y)})"/>`;
}

/** A simple standing figure. kind: groom (suit) or bride (dress). (x, y) is where the feet touch the ground. */
export function person(x: number, y: number, s: number, kind: 'groom' | 'bride', color: string, accent = '#ffffff') {
  const X = (v: number) => n(x + v * s);
  const Y = (v: number) => n(y - v * s);
  if (kind === 'groom') {
    return `<g>
      <circle cx="${X(0)}" cy="${Y(88)}" r="${n(8.5 * s)}" fill="${color}"/>
      <path d="M${X(-13)} ${Y(74)} Q${X(0)} ${Y(80)} ${X(13)} ${Y(74)} L${X(11)} ${Y(36)} L${X(9)} ${Y(0)} L${X(2)} ${Y(0)} L${X(0)} ${Y(30)} L${X(-2)} ${Y(0)} L${X(-9)} ${Y(0)} L${X(-11)} ${Y(36)} Z" fill="${color}"/>
      <path d="M${X(0)} ${Y(76)} L${X(-3)} ${Y(66)} L${X(0)} ${Y(62)} L${X(3)} ${Y(66)} Z" fill="${accent}" opacity=".9"/>
    </g>`;
  }
  return `<g>
    <path d="M${X(-2)} ${Y(96)} Q${X(-16)} ${Y(70)} ${X(-22)} ${Y(30)} L${X(-6)} ${Y(30)} Z" fill="${accent}" opacity=".55"/>
    <circle cx="${X(0)}" cy="${Y(87)}" r="${n(8 * s)}" fill="${color}"/>
    <circle cx="${X(5)}" cy="${Y(93)}" r="${n(4.5 * s)}" fill="${color}"/>
    <path d="M${X(-9)} ${Y(74)} Q${X(0)} ${Y(79)} ${X(9)} ${Y(74)} L${X(8)} ${Y(50)} Q${X(22)} ${Y(12)} ${X(27)} ${Y(0)} L${X(-27)} ${Y(0)} Q${X(-22)} ${Y(12)} ${X(-8)} ${Y(50)} Z" fill="${accent}"/>
    <path d="M${X(-9)} ${Y(74)} Q${X(0)} ${Y(79)} ${X(9)} ${Y(74)} L${X(8)} ${Y(50)} L${X(-8)} ${Y(50)} Z" fill="${color}" opacity=".18"/>
  </g>`;
}

function svg(id: string, body: string, defs = '', label = '') {
  return `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}"><defs>${defs}</defs>${body}</svg>`;
}

const grad = (id: string, a: string, b: string, vertical = true) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

function blossomTree(cx: number, cy: number, scale: number) {
  const pinks = ['#f6c6cf', '#f2aebb', '#fbdde2', '#eea2b2'];
  let out = `<path d="M${cx} ${cy + 150 * scale} C ${cx - 4} ${cy + 90 * scale} ${cx + 6} ${cy + 60 * scale} ${cx - 10} ${cy + 20 * scale} M${cx - 2} ${cy + 70 * scale} Q ${cx + 30 * scale} ${cy + 40 * scale} ${cx + 46 * scale} ${cy + 26 * scale}" stroke="#8a6a5c" stroke-width="${7 * scale}" fill="none" stroke-linecap="round"/>`;
  const pts = [[-40, 10, 34], [0, -10, 40], [40, 10, 34], [-20, 30, 30], [26, 34, 30], [-56, 36, 24], [58, 40, 24], [4, 18, 30]];
  pts.forEach(([dx, dy, r], i) => {
    out += `<circle cx="${n(cx + dx * scale)}" cy="${n(cy + dy * scale)}" r="${n(r * scale)}" fill="${pinks[i % 4]}" opacity=".92"/>`;
  });
  for (let i = 0; i < 18; i++) {
    const a = (i * 137.5 * Math.PI) / 180;
    const rr = 40 + (i % 5) * 9;
    out += `<circle cx="${n(cx + Math.cos(a) * rr * scale)}" cy="${n(cy + 14 * scale + Math.sin(a) * rr * 0.6 * scale)}" r="${n(3.2 * scale)}" fill="#fff" opacity=".7"/>`;
  }
  return out;
}

function petals(count: number, seed: number, color = '#f2aebb') {
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = (seed * 97 + i * 53) % 300;
    const y = (seed * 31 + i * 89) % 400;
    out += `<ellipse cx="${x}" cy="${y}" rx="3.2" ry="2" fill="${color}" opacity=".75" transform="rotate(${(i * 47) % 180} ${x} ${y})"/>`;
  }
  return out;
}

export interface Photo { caption: string; svg: string }

export const gallery: Photo[] = [
  {
    caption: '처음 함께 걸었던 봄날의 벚꽃길',
    svg: svg('g1', `<rect width="300" height="400" fill="url(#g1s)"/>
      <path d="M0 300 Q150 270 300 300 V400 H0Z" fill="#e8eedf"/>
      <path d="M120 400 Q150 330 170 300" stroke="#f6efe4" stroke-width="40" fill="none"/>
      ${blossomTree(90, 120, 1)}
      ${petals(16, 3)}
      ${person(168, 318, 0.62, 'groom', '#5a4a4f')}
      ${person(190, 320, 0.6, 'bride', '#5a4a4f', '#fffaf6')}`,
      grad('g1s', '#fbe4e2', '#fff7ef'), '벚꽃 나무 아래를 걷는 두 사람 일러스트'),
  },
  {
    caption: '해 질 녘 바닷가에서',
    svg: svg('g2', `<rect width="300" height="400" fill="url(#g2s)"/>
      <circle cx="150" cy="238" r="46" fill="#fff1dc"/>
      <rect y="246" width="300" height="70" fill="#9fbccb"/>
      <path d="M100 262h100M120 276h60M136 290h28" stroke="#fff4e2" stroke-width="3" stroke-linecap="round" opacity=".8"/>
      <path d="M0 306 Q150 292 300 312 V400 H0Z" fill="#f2dfc4"/>
      <path d="M0 312 Q60 300 120 310 T 300 306" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>
      ${person(140, 352, 0.72, 'groom', '#4b3c42')}
      ${person(164, 354, 0.7, 'bride', '#4b3c42', '#fdf6ef')}
      <path d="M40 120 q6 -6 12 0 q6 -6 12 0M220 90 q5 -5 10 0 q5 -5 10 0" stroke="#7d6b70" stroke-width="2" fill="none"/>`,
      grad('g2s', '#f3b69a', '#fbe5cf'), '노을 진 바다 앞에 선 두 사람 일러스트'),
  },
  {
    caption: '서로의 약속, 두 개의 반지',
    svg: svg('g3', `<rect width="300" height="400" fill="url(#g3s)"/>
      <circle cx="122" cy="210" r="52" fill="none" stroke="url(#g3r)" stroke-width="12"/>
      <circle cx="178" cy="210" r="52" fill="none" stroke="url(#g3r)" stroke-width="12"/>
      <path d="M150 168 a52 52 0 0 1 0 84" fill="none" stroke="url(#g3r)" stroke-width="12"/>
      <path d="M122 152 l8 -12 l8 12 l-8 6Z" fill="#fff" stroke="#e6d4b2" stroke-width="1.5"/>
      ${[[70, 110, 10], [236, 128, 7], [220, 300, 9], [80, 300, 6]].map(([x, y, r]) => `<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z" fill="#fff"/>`).join('')}`,
      grad('g3s', '#f4ddd5', '#fbf1ec') + `<linearGradient id="g3r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9cf95"/><stop offset=".5" stop-color="#b9975b"/><stop offset="1" stop-color="#f1deb0"/></linearGradient>`,
      '서로 겹친 금색 반지 두 개 일러스트'),
  },
  {
    caption: '신부가 고른 작약 부케',
    svg: svg('g4', `<rect width="300" height="400" fill="#eef0e7"/>
      <path d="M140 250 L128 370 M150 250 L150 372 M160 250 L172 370" stroke="#8a9a7c" stroke-width="5" stroke-linecap="round"/>
      ${leaf(100, 210, 70, -60)}${leaf(200, 210, 70, 60)}${leaf(110, 170, 60, -30, '#b5c2a6')}${leaf(190, 170, 60, 30, '#b5c2a6')}
      ${flower(150, 170, 46, '#f3c1c6', '#f7e2b5')}${flower(108, 198, 36, '#fbe3e1')}${flower(194, 200, 36, '#e9a9b4', '#f7e2b5', 20)}
      ${flower(128, 140, 28, '#fff', '#f1d9a0', 10)}${flower(178, 138, 30, '#f6d2cf', '#f1d9a0', 30)}${flower(150, 226, 30, '#fff7f2', '#f1d9a0', 5)}
      <path d="M128 280 Q150 300 172 280 L180 316 Q150 300 120 316Z" fill="#e8c3be"/>
      <path d="M150 292 q-30 30 -36 64 M150 292 q30 30 38 62" stroke="#e8c3be" stroke-width="5" fill="none" stroke-linecap="round"/>`,
      '', '분홍 작약 부케 일러스트'),
  },
  {
    caption: '첫 데이트를 했던 동네 카페',
    svg: svg('g5', `<rect width="300" height="400" fill="#efe2d3"/>
      <rect x="40" y="40" width="220" height="170" rx="8" fill="#cfe0cf"/>
      <circle cx="90" cy="150" r="40" fill="#a9c3a5"/><circle cx="200" cy="130" r="50" fill="#b9d0b4"/>
      <path d="M150 40v170M40 125h220" stroke="#efe2d3" stroke-width="8"/>
      <rect x="40" y="40" width="220" height="170" rx="8" fill="none" stroke="#b79a7f" stroke-width="6"/>
      <rect y="262" width="300" height="138" fill="#c8a582"/>
      <rect y="256" width="300" height="10" fill="#b38f6c"/>
      <g><path d="M78 250 h56 v-10 a28 28 0 0 0 -56 0z" fill="#fff" transform="translate(0 -4)"/><ellipse cx="106" cy="222" rx="26" ry="6" fill="#c98f5f"/><path d="M100 221 q6 -6 6 0 q0 -6 6 0 q0 6 -6 8 q-6 -2 -6 -8z" fill="#f4e3cf"/><path d="M134 232 q14 0 10 10 q-3 6 -12 4" stroke="#fff" stroke-width="5" fill="none"/><ellipse cx="106" cy="252" rx="40" ry="6" fill="#fff" opacity=".9"/></g>
      <g transform="translate(90 0)"><path d="M78 250 h56 v-10 a28 28 0 0 0 -56 0z" fill="#fff" transform="translate(0 -4)"/><ellipse cx="106" cy="222" rx="26" ry="6" fill="#c98f5f"/><path d="M100 221 q6 -6 6 0 q0 -6 6 0 q0 6 -6 8 q-6 -2 -6 -8z" fill="#f4e3cf"/><ellipse cx="106" cy="252" rx="40" ry="6" fill="#fff" opacity=".9"/></g>
      <path d="M100 196 q-8 -12 0 -24 t0 -24M200 196 q-8 -12 0 -24 t0 -24" stroke="#fff" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/>`,
      '', '창가 테이블 위 라테 두 잔 일러스트'),
  },
  {
    caption: '별을 보러 올라간 언덕',
    svg: svg('g6', `<rect width="300" height="400" fill="url(#g6s)"/>
      ${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 73) % 300}" cy="${(i * 41) % 240}" r="${(i % 3) * 0.5 + 0.6}" fill="#fff" opacity="${0.4 + (i % 4) * 0.15}"/>`).join('')}
      <circle cx="226" cy="80" r="24" fill="#fbf0cf"/><circle cx="236" cy="72" r="22" fill="#2d3a62"/>
      <path d="M0 330 Q120 260 300 320 V400 H0Z" fill="#1c2443"/>
      <path d="M30 200 Q150 240 270 196" stroke="#f3d9a0" stroke-width="1" fill="none" opacity=".6"/>
      ${Array.from({ length: 9 }, (_, i) => { const t = i / 8; const x = 30 + 240 * t; const y = (1 - t) * (1 - t) * 200 + 2 * (1 - t) * t * 240 + t * t * 196; return `<circle cx="${n(x)}" cy="${n(y + 3)}" r="3.2" fill="#ffe2a0"/>`; }).join('')}
      ${person(140, 296, 0.62, 'groom', '#0f1530')}
      ${person(162, 298, 0.6, 'bride', '#0f1530', '#0f1530')}`,
      grad('g6s', '#1e2a52', '#4a4f7d'), '별이 뜬 언덕 위의 두 사람 실루엣 일러스트'),
  },
  {
    caption: '비 오는 날에도 한 우산 아래',
    svg: svg('g7', `<rect width="300" height="400" fill="#dfe6ea"/>
      ${Array.from({ length: 36 }, (_, i) => { const x = (i * 47) % 320; const y = (i * 83) % 380; return `<path d="M${x} ${y} l-6 16" stroke="#a9b9c3" stroke-width="2" stroke-linecap="round"/>`; }).join('')}
      <path d="M0 340 H300 V400 H0Z" fill="#c9d3d8"/>
      <ellipse cx="150" cy="346" rx="80" ry="6" fill="#b6c2c8"/>
      <path d="M78 196 Q150 120 222 196 Q204 186 186 196 Q168 186 150 196 Q132 186 114 196 Q96 186 78 196Z" fill="#d98c87"/>
      <path d="M150 140 L150 260 q0 10 -8 10" stroke="#6b5a5e" stroke-width="3" fill="none"/>
      ${person(136, 340, 0.66, 'groom', '#55474c')}
      ${person(162, 342, 0.64, 'bride', '#55474c', '#f9f3ee')}`,
      '', '빨간 우산을 함께 쓴 두 사람 일러스트'),
  },
  {
    caption: '프러포즈 날 건넨 손편지',
    svg: svg('g8', `<rect width="300" height="400" fill="#f4ece4"/>
      <g transform="rotate(-6 150 210)">
        <rect x="50" y="140" width="200" height="140" rx="6" fill="#fffaf4" stroke="#e3d5c4"/>
        <path d="M50 146 L150 218 L250 146" fill="none" stroke="#e3d5c4" stroke-width="2"/>
        <path d="M50 280 L130 214 M250 280 L170 214" stroke="#ece0d0" stroke-width="2"/>
        <circle cx="150" cy="218" r="20" fill="#c98b86"/>
        <path d="M150 228 l-9 -9 a5 5 0 0 1 9 -6 a5 5 0 0 1 9 6z" fill="#f6dcd6"/>
      </g>
      ${leaf(232, 330, 50, 30)}${leaf(246, 336, 40, 70, '#b5c2a6')}${flower(222, 318, 20, '#f6d2cf')}
      ${leaf(70, 110, 40, -30)}${flower(78, 98, 16, '#fff', '#f1d9a0')}`,
      '', '하트 실링 왁스로 봉한 편지 봉투 일러스트'),
  },
  {
    caption: '우리가 설 꽃길 위에서',
    svg: svg('g9', `<rect width="300" height="400" fill="url(#g9s)"/>
      <path d="M60 360 V190 A90 90 0 0 1 240 190 V360" fill="none" stroke="#b5c2a6" stroke-width="10"/>
      ${Array.from({ length: 14 }, (_, i) => { const t = Math.PI * (i / 13); const x = 150 - Math.cos(t) * 90; const y = 190 - Math.sin(t) * 90; const c = ['#f3c1c6', '#fff', '#e9a9b4', '#fbe3e1'][i % 4]; return leaf(x, y, 26, (i * 40) % 360) + flower(x, y, 13 + (i % 3) * 3, c, '#f1d9a0', i * 17); }).join('')}
      ${[220, 260, 300, 340].map((y, i) => flower(60, y, 12, i % 2 ? '#fff' : '#f3c1c6') + flower(240, y + 10, 12, i % 2 ? '#f3c1c6' : '#fff')).join('')}
      <path d="M110 400 L135 300 H165 L190 400Z" fill="#f5e7e2"/>
      ${petals(10, 7)}
      ${person(136, 326, 0.78, 'groom', '#4a3d44')}
      ${person(166, 328, 0.76, 'bride', '#4a3d44', '#fffaf6')}`,
      grad('g9s', '#fbefe9', '#fff9f4'), '꽃 아치 아래 선 신랑과 신부 일러스트'),
  },
];

/** Floral spray used as corner decoration on the cover. */
export function spray(flip = false) {
  const body = `${leaf(60, 120, 70, -50)}${leaf(80, 110, 60, -10, '#b5c2a6')}${leaf(110, 90, 54, 30)}${leaf(40, 80, 50, -80, '#b5c2a6')}
    ${flower(70, 76, 30, '#f3c1c6', '#f7e2b5')}${flower(110, 58, 20, '#fff', '#f1d9a0', 20)}${flower(36, 50, 18, '#fbe3e1', '#f1d9a0', 40)}
    <circle cx="140" cy="44" r="4" fill="#e9a9b4"/><circle cx="150" cy="30" r="3" fill="#f3c1c6"/><circle cx="14" cy="100" r="3" fill="#e9a9b4"/>`;
  return `<svg viewBox="0 0 170 150" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"${flip ? ' style="transform:scale(-1,-1)"' : ''}>${body}</svg>`;
}
