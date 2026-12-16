// Hand-made SVG illustrations for the birthday demo: memory cards and wishlist icons. No photos, no remote files.

const C = {
  ink: '#2a1f3d', coral: '#ff6f61', sun: '#ffc845', mint: '#34c3a0', sky: '#5aa9ff', lilac: '#b28dff', pink: '#ff9ec7',
  cream: '#fff7ec', skin: '#ffd9b8', hair: '#3b2a3f',
};

/** The birthday girl as a simple, friendly character: round head, short bob, yellow top. */
const bom = (x: number, y: number, s = 1, top = C.sun) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-20 60 C -20 30 20 30 20 60 Z" fill="${top}"/>
    <rect x="-5" y="20" width="10" height="12" fill="${C.skin}"/>
    <circle cy="6" r="20" fill="${C.skin}"/>
    <path d="M-21 8 C -24 -22 24 -22 21 8 C 18 -4 10 -10 0 -10 C -10 -10 -18 -4 -21 8 Z" fill="${C.hair}"/>
    <path d="M-21 8 C -22 18 -20 24 -16 26 L -14 6 Z M21 8 C 22 18 20 24 16 26 L 14 6 Z" fill="${C.hair}"/>
    <circle cx="-7" cy="8" r="2" fill="${C.ink}"/><circle cx="7" cy="8" r="2" fill="${C.ink}"/>
    <path d="M-6 15 C -2 19 2 19 6 15" stroke="${C.ink}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="-12" cy="14" r="3" fill="${C.pink}" opacity=".7"/><circle cx="12" cy="14" r="3" fill="${C.pink}" opacity=".7"/>
  </g>`;

const card = (bg: string, inner: string, label: string) =>
  `<svg viewBox="0 0 240 200" role="img" aria-label="${label}"><rect width="240" height="200" fill="${bg}"/>${inner}</svg>`;

export interface Moment { year: string; title: string; text: string; tilt: number; svg: string }

export const moments: Moment[] = [
  {
    year: '1997', title: '세상에 온 날', text: '눈 오는 1월, 3.2kg으로 등장.', tilt: -3,
    svg: card('#dfefff', `
      ${Array.from({ length: 18 }, (_, i) => `<circle cx="${(i * 53) % 240}" cy="${(i * 37) % 120}" r="${2 + (i % 3)}" fill="#fff"/>`).join('')}
      <ellipse cx="120" cy="150" rx="70" ry="26" fill="#fff"/>
      <path d="M70 150 C 70 110 170 110 170 150 Z" fill="${C.pink}"/>
      <circle cx="120" cy="108" r="22" fill="${C.skin}"/>
      <path d="M98 104 C 100 82 140 82 142 104 C 132 94 108 94 98 104 Z" fill="${C.pink}"/>
      <circle cx="120" cy="84" r="6" fill="${C.pink}"/>
      <path d="M112 110 c 2 2 4 2 6 0 M122 110 c 2 2 4 2 6 0" stroke="${C.ink}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <circle cx="108" cy="118" r="3" fill="${C.coral}" opacity=".4"/><circle cx="132" cy="118" r="3" fill="${C.coral}" opacity=".4"/>
      <path d="M176 60 l 4 10 10 1 -8 6 3 10 -9 -6 -9 6 3 -10 -8 -6 10 -1 Z" fill="${C.sun}"/>
    `, '분홍 담요에 싸인 아기와 눈송이'),
  },
  {
    year: '2004', title: '두발자전거 첫 성공', text: '무릎에 반창고 세 개는 덤.', tilt: 2.5,
    svg: card('#e6f8ef', `
      <rect y="150" width="240" height="50" fill="#bfe8d2"/>
      <circle cx="40" cy="40" r="18" fill="${C.sun}"/>
      <g fill="none" stroke="${C.ink}" stroke-width="4"><circle cx="70" cy="150" r="26"/><circle cx="170" cy="150" r="26"/></g>
      <path d="M70 150 L 110 110 L 150 110 L 170 150 M110 110 L 126 150 L 150 110 M146 100 h 16" stroke="${C.coral}" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
      ${bom(120, 52, 0.95, C.sky)}
      <path d="M104 108 l -12 -6 M136 108 l 12 -8" stroke="${C.skin}" stroke-width="6" stroke-linecap="round"/>
      <g stroke="${C.ink}" stroke-width="2" stroke-linecap="round" opacity=".35"><path d="M20 120 h 22 M14 132 h 30 M24 144 h 16"/></g>
    `, '파란 티셔츠를 입고 빨간 자전거를 타는 어린 봄이'),
  },
  {
    year: '2010', title: '수학여행에서 길 잃은 날', text: '덕분에 우리 넷이 친해졌지.', tilt: -2,
    svg: card('#fff0d9', `
      <path d="M0 140 L 50 80 L 90 120 L 140 60 L 200 130 L 240 100 V200 H0 Z" fill="#ffd79a"/>
      <path d="M0 160 C 80 150 160 170 240 155 V200 H0 Z" fill="#f7b267"/>
      <path d="M150 64 l 6 -18 6 18" fill="#fff" opacity=".9"/>
      ${bom(60, 100, 0.8, C.mint)}${bom(100, 104, 0.8, C.lilac)}${bom(140, 100, 0.8, C.coral)}${bom(180, 104, 0.8, C.sky)}
      <g transform="translate(196 42) rotate(12)"><rect x="-22" y="-16" width="44" height="32" rx="3" fill="#fff" stroke="${C.ink}" stroke-width="2"/><path d="M-14 -6 h 16 M-14 2 h 26 M-14 9 h 10" stroke="${C.ink}" stroke-width="1.6" opacity=".5"/><text x="12" y="-2" font-size="12" font-weight="700" fill="${C.coral}">?</text></g>
    `, '산길에서 지도를 펼쳐 든 네 친구'),
  },
  {
    year: '2016', title: '대학 축제 무대', text: '노래는 반 박자 늦었지만 최고였어.', tilt: 3,
    svg: card('#2a1f3d', `
      <path d="M60 0 L 0 200 H 140 Z" fill="${C.sun}" opacity=".18"/><path d="M180 0 L 100 200 H 240 Z" fill="${C.pink}" opacity=".18"/>
      <rect y="160" width="240" height="40" fill="#46365f"/>
      ${bom(120, 94, 1.1, C.coral)}
      <path d="M140 120 L 150 92" stroke="#bbb" stroke-width="3"/><ellipse cx="152" cy="88" rx="6" ry="8" fill="#555"/>
      <g fill="${C.sun}">${[[30, 40], [200, 30], [60, 100], [190, 110], [24, 140]].map(([x, y]) => `<path d="M${x} ${y - 7} L ${x + 2} ${y - 2} ${x + 7} ${y} ${x + 2} ${y + 2} ${x} ${y + 7} ${x - 2} ${y + 2} ${x - 7} ${y} ${x - 2} ${y - 2} Z"/>`).join('')}</g>
      <g fill="#fff" opacity=".8">${[40, 70, 100, 140, 170, 200].map((x, i) => `<circle cx="${x}" cy="${186 + (i % 2) * 4}" r="7"/>`).join('')}</g>
    `, '조명 아래 무대에서 마이크를 잡고 노래하는 봄이'),
  },
  {
    year: '2019', title: '첫 배낭여행', text: '20kg 배낭, 세 나라, 열네 밤.', tilt: -2.5,
    svg: card('#e9e4ff', `
      <circle cx="190" cy="44" r="20" fill="${C.coral}" opacity=".85"/>
      <path d="M0 150 L 40 100 L 80 140 L 130 80 L 180 140 L 210 110 L 240 140 V200 H0 Z" fill="${C.lilac}" opacity=".6"/>
      <path d="M0 170 C 80 160 160 176 240 166 V200 H0 Z" fill="#c9b8ff"/>
      <rect x="92" y="84" width="40" height="56" rx="10" fill="${C.mint}"/><rect x="98" y="110" width="28" height="18" rx="4" fill="#2aa486"/>
      ${bom(120, 86, 1, C.sun)}
      <path d="M30 60 q 10 -8 20 0 q 10 -8 20 0" stroke="${C.ink}" stroke-width="2" fill="none" opacity=".4"/>
    `, '큰 배낭을 메고 산을 배경으로 선 봄이'),
  },
  {
    year: '2022', title: '찹쌀이를 만나다', text: '보호소에서 데려온 하얀 고양이.', tilt: 2,
    svg: card('#ffe6ef', `
      <rect x="20" y="150" width="200" height="12" rx="6" fill="#f3b6cc"/>
      ${bom(84, 78, 1.05, C.sky)}
      <g transform="translate(150 130)"><ellipse rx="34" ry="24" fill="#fff" stroke="#f0c9d6" stroke-width="2"/><circle cx="-22" cy="-22" r="18" fill="#fff" stroke="#f0c9d6" stroke-width="2"/>
      <path d="M-36 -34 l 4 -14 8 10 Z M-14 -38 l 6 -12 4 14 Z" fill="#fff" stroke="#f0c9d6" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="-28" cy="-22" r="2" fill="${C.ink}"/><circle cx="-17" cy="-22" r="2" fill="${C.ink}"/><path d="M-24 -16 l 2 2 2 -2" stroke="${C.ink}" stroke-width="1.4" fill="none"/>
      <path d="M32 6 C 50 4 52 -20 40 -24" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none"/></g>
      <path d="M196 50 c -8 -10 -24 0 -12 12 l 12 10 12 -10 c 12 -12 -4 -22 -12 -12 Z" fill="${C.coral}" opacity=".8"/>
    `, '하얀 고양이 찹쌀이를 안고 웃는 봄이'),
  },
  {
    year: '2025', title: '첫 하프 마라톤 완주', text: '2시간 14분. 결승선에서 울었지?', tilt: -3,
    svg: card('#dff7f1', `
      <rect y="150" width="240" height="50" fill="#9fdcc9"/>
      <path d="M0 176 H 240" stroke="#fff" stroke-width="3" stroke-dasharray="14 10"/>
      <path d="M30 40 V 150 M210 40 V 150" stroke="${C.ink}" stroke-width="4"/>
      <rect x="30" y="40" width="180" height="26" fill="${C.coral}"/>
      <text x="120" y="58" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" letter-spacing="3">FINISH</text>
      ${bom(120, 96, 1, C.mint)}
      <path d="M100 116 l -18 -22 M140 116 l 18 -22" stroke="${C.skin}" stroke-width="7" stroke-linecap="round"/>
      <rect x="108" y="128" width="24" height="16" fill="#fff"/><text x="120" y="140" text-anchor="middle" font-size="9" font-weight="700" fill="${C.ink}">123</text>
      <g fill="${C.sun}">${[[60, 90], [180, 86], [70, 124], [174, 128]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3"/>`).join('')}</g>
    `, '두 팔을 들고 결승선을 통과하는 봄이'),
  },
];

const icon = (inner: string) => `<svg viewBox="0 0 96 96" aria-hidden="true">${inner}</svg>`;

export interface Wish { id: string; name: string; note: string; price: string; claimedBy?: string; svg: string; tone: string }

export const wishes: Wish[] = [
  { id: 'camera', name: '필름 카메라', note: '여행 사진은 역시 필름으로', price: '10만 원대', tone: '#fff0d9',
    svg: icon(`<rect x="14" y="30" width="68" height="44" rx="8" fill="${C.ink}"/><rect x="22" y="24" width="18" height="10" rx="3" fill="${C.ink}"/><rect x="14" y="40" width="68" height="8" fill="${C.coral}"/><circle cx="52" cy="54" r="15" fill="#fff"/><circle cx="52" cy="54" r="10" fill="${C.sky}"/><circle cx="48" cy="50" r="3" fill="#fff"/><rect x="68" y="32" width="8" height="5" rx="2" fill="${C.sun}"/>`) },
  { id: 'shoes', name: '러닝화', note: '다음 목표는 풀코스!', price: '15만 원대', tone: '#dff7f1', claimedBy: '다온이',
    svg: icon(`<path d="M12 62 C 12 46 22 40 32 40 L 44 48 C 52 52 60 52 70 54 C 80 56 86 60 86 68 V 72 H 12 Z" fill="${C.mint}"/><path d="M12 72 H 86 V 76 C 86 78 84 80 82 80 H 16 C 14 80 12 78 12 76 Z" fill="#fff" stroke="${C.ink}" stroke-width="2"/><path d="M36 46 l 6 -4 M42 50 l 6 -4 M48 52 l 6 -4" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M20 62 C 40 64 60 64 84 64" stroke="${C.sun}" stroke-width="3"/>`) },
  { id: 'plant', name: '몬스테라 화분', note: '찹쌀이가 안 먹는 걸로', price: '5만 원대', tone: '#e6f8ef',
    svg: icon(`<path d="M30 60 h36 l -5 26 H35 Z" fill="${C.coral}"/><rect x="27" y="56" width="42" height="8" rx="3" fill="#e85c50"/><path d="M48 58 V 34" stroke="#2a8a6c" stroke-width="3"/><path d="M48 40 C 30 40 18 28 22 14 C 36 14 48 24 48 40 Z" fill="${C.mint}"/><path d="M48 36 C 64 36 78 26 74 12 C 60 12 48 22 48 36 Z" fill="#2aa486"/><path d="M30 22 l 8 6 M28 30 l 10 3 M66 20 l -8 6 M70 26 l -10 4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`) },
  { id: 'lp', name: '턴테이블과 LP 한 장', note: '좋아하는 앨범은 우리가 골라 줄게', price: '20만 원대', tone: '#e9e4ff',
    svg: icon(`<rect x="10" y="28" width="76" height="50" rx="6" fill="${C.lilac}"/><circle cx="42" cy="53" r="20" fill="${C.ink}"/><circle cx="42" cy="53" r="13" fill="none" stroke="#4a3b63" stroke-width="1.5"/><circle cx="42" cy="53" r="6" fill="${C.sun}"/><path d="M74 34 V 52 L 58 62" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="74" cy="34" r="4" fill="#fff"/>`) },
  { id: 'chair', name: '캠핑 의자', note: '한강에서 노을 보기용', price: '7만 원대', tone: '#dfefff',
    svg: icon(`<path d="M24 30 L 30 62 H 70 L 76 30 Z" fill="${C.sky}"/><path d="M24 30 L 30 62 H 70 L 76 30" stroke="${C.ink}" stroke-width="3" fill="none"/><path d="M22 84 L 74 60 M74 84 L 22 60" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/><rect x="16" y="56" width="16" height="6" rx="3" fill="${C.sun}"/><rect x="64" y="56" width="16" height="6" rx="3" fill="${C.sun}"/>`) },
  { id: 'tower', name: '찹쌀이 캣타워', note: '사실 이건 찹쌀이 선물', price: '12만 원대', tone: '#ffe6ef',
    svg: icon(`<rect x="44" y="20" width="8" height="64" fill="#d9a77a"/><rect x="26" y="78" width="44" height="8" rx="3" fill="${C.coral}"/><rect x="22" y="50" width="30" height="7" rx="3" fill="${C.pink}"/><rect x="46" y="30" width="30" height="7" rx="3" fill="${C.pink}"/><circle cx="64" cy="22" r="8" fill="#fff" stroke="#f0c9d6" stroke-width="2"/><path d="M58 16 l 1 -6 4 4 Z M66 14 l 4 -4 1 6 Z" fill="#fff" stroke="#f0c9d6" stroke-width="1.5"/><path d="M28 57 v 10" stroke="${C.sun}" stroke-width="2"/><circle cx="28" cy="69" r="3" fill="${C.sun}"/>`) },
];

export const balloon = (fill: string) =>
  `<svg viewBox="0 0 60 120" aria-hidden="true"><path d="M30 2 C 50 2 58 20 58 36 C 58 58 40 72 30 74 C 20 72 2 58 2 36 C 2 20 10 2 30 2 Z" fill="${fill}"/><path d="M18 16 C 12 22 10 30 12 38" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".45"/><path d="M26 74 h8 l -4 6 Z" fill="${fill}"/><path d="M30 80 C 26 92 36 100 30 118" stroke="#2a1f3d" stroke-width="1.2" fill="none" opacity=".4"/></svg>`;
