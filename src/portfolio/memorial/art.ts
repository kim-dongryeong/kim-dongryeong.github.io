// Hand-drawn SVG illustrations for the memorial demo. Everything is vector, made here: no photos, no remote assets.
// Palette is shared so every scene reads as one quiet, muted set.

const P = {
  paper: '#f3ede3',
  cream: '#ebe2d3',
  sand: '#dccfb9',
  ink: '#4a4239',
  sage: '#8b9a83',
  sageD: '#66745f',
  sageL: '#b8c2ad',
  rose: '#c49a90',
  roseL: '#e2c5bd',
  blue: '#9aaabd',
  lilac: '#b3a7c2',
  gold: '#c6a875',
  sky: '#dfe3e0',
};

/** A pressed five-petal flower centred on 0,0. */
const bloom = (x: number, y: number, r: number, fill: string, rot = 0, op = 0.85) => {
  const petals = Array.from({ length: 5 }, (_, i) =>
    `<ellipse cx="0" cy="${-r * 0.55}" rx="${r * 0.36}" ry="${r * 0.55}" transform="rotate(${i * 72})"/>`,
  ).join('');
  return `<g transform="translate(${x} ${y}) rotate(${rot})" fill="${fill}" opacity="${op}">${petals}<circle r="${r * 0.18}" fill="${P.gold}"/></g>`;
};

const leaf = (x: number, y: number, s: number, rot: number, fill = P.sage) =>
  `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 0 C 6 -10 18 -14 30 -12 C 22 -2 12 4 0 0 Z" fill="${fill}" opacity=".85"/><path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 0 C 10 -6 20 -9 30 -12" stroke="${P.sageD}" stroke-width=".8" fill="none" opacity=".6"/>`;

const hydrangea = (x: number, y: number, r: number, tone: string) => {
  let s = `<g transform="translate(${x} ${y})">`;
  const n = Math.round(r * 1.4);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996;
    const d = Math.sqrt(i / n) * r;
    s += `<circle cx="${(Math.cos(a) * d).toFixed(1)}" cy="${(Math.sin(a) * d * 0.85).toFixed(1)}" r="${(r * 0.16).toFixed(1)}" fill="${tone}" opacity="${(0.55 + (i % 3) * 0.15).toFixed(2)}"/>`;
  }
  return s + '</g>';
};

/** Portrait: an abstract figure framed by a pressed-flower wreath. No facial features on purpose. */
export const portrait = `
<svg viewBox="0 0 320 400" role="img" aria-label="안경을 쓴 노년 여성의 추상적인 초상과 그 둘레를 감싼 압화 장식">
  <defs>
    <radialGradient id="pt-bg" cx="50%" cy="40%" r="70%">
      <stop offset="0" stop-color="#f7f2ea"/><stop offset="1" stop-color="#e6ddcd"/>
    </radialGradient>
    <clipPath id="pt-clip"><ellipse cx="160" cy="200" rx="116" ry="154"/></clipPath>
    <filter id="pt-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4"/>
      <feColorMatrix values="0 0 0 0 .3  0 0 0 0 .25  0 0 0 0 .2  0 0 0 .07 0"/>
      <feComposite in2="SourceGraphic" operator="in"/>
    </filter>
  </defs>
  <ellipse cx="160" cy="200" rx="146" ry="186" fill="${P.cream}"/>
  <ellipse cx="160" cy="200" rx="146" ry="186" fill="none" stroke="${P.sand}" stroke-width="1.5"/>
  <ellipse cx="160" cy="200" rx="122" ry="160" fill="none" stroke="${P.gold}" stroke-width="1" opacity=".6"/>
  <g clip-path="url(#pt-clip)">
    <rect width="320" height="400" fill="url(#pt-bg)"/>
    <circle cx="214" cy="120" r="60" fill="${P.roseL}" opacity=".35"/>
    <circle cx="96" cy="250" r="70" fill="${P.sageL}" opacity=".3"/>
    <path d="M58 370 C 66 300 112 276 160 274 C 208 276 254 300 262 370 Z" fill="${P.sage}"/>
    <path d="M128 280 L160 324 L192 280 C 180 276 170 274 160 274 C 150 274 140 276 128 280 Z" fill="#f4efe6"/>
    <path d="M144 252 C 144 266 146 276 160 280 C 174 276 176 266 176 252 Z" fill="#e2cbb6"/>
    <ellipse cx="160" cy="200" rx="44" ry="55" fill="#ead6c3"/>
    <path d="M114 196 C 110 150 132 130 160 130 C 188 130 210 150 206 196 C 200 172 186 160 160 158 C 134 160 120 172 114 196 Z" fill="#cfcac2"/>
    <ellipse cx="160" cy="124" rx="24" ry="19" fill="#c7c1b8"/>
    <path d="M140 122 C 150 116 170 116 180 122" stroke="#b5aea4" stroke-width="1.5" fill="none"/>
    <g fill="none" stroke="#6f6358" stroke-width="2" opacity=".7">
      <circle cx="143" cy="203" r="13"/><circle cx="177" cy="203" r="13"/><path d="M156 202 C 158 199 162 199 164 202"/>
    </g>
    <ellipse cx="136" cy="226" rx="9" ry="5" fill="${P.rose}" opacity=".25"/>
    <ellipse cx="184" cy="226" rx="9" ry="5" fill="${P.rose}" opacity=".25"/>
    ${bloom(204, 302, 13, P.roseL, 10, 0.95)}
    <rect width="320" height="400" filter="url(#pt-grain)"/>
  </g>
  ${leaf(46, 300, 1.2, -70)}${leaf(52, 262, 1, -100, P.sageL)}${leaf(70, 336, 1.1, -30)}
  ${bloom(60, 318, 16, P.roseL, 12)}${bloom(86, 352, 11, P.lilac, 40)}${bloom(42, 282, 9, '#fff', 0, 0.9)}
  ${leaf(274, 300, 1.2, 250)}${leaf(268, 262, 1, 280, P.sageL)}${leaf(250, 336, 1.1, 210)}
  ${bloom(262, 320, 14, P.blue, 30)}${bloom(236, 354, 10, P.roseL, 4)}${bloom(280, 282, 8, '#fff', 0, 0.9)}
  ${leaf(150, 386, 1, -10)}${leaf(170, 386, 1, 190)}${bloom(160, 384, 9, P.lilac, 18)}
  ${leaf(92, 40, 0.9, 150, P.sageL)}${bloom(104, 34, 8, P.roseL, 5)}
  ${leaf(228, 40, 0.9, 30, P.sageL)}${bloom(216, 34, 7, P.blue, 22)}
</svg>`;

const frame = (inner: string, label: string, bg = P.paper) =>
  `<svg viewBox="0 0 400 300" role="img" aria-label="${label}"><rect width="400" height="300" fill="${bg}"/>${inner}</svg>`;

export interface Memory { year: string; title: string; short: string; long: string; svg: string }

export const memories: Memory[] = [
  {
    year: '1955',
    title: '첫 교단에 선 봄',
    short: '스물한 살, 분필 냄새 가득한 교실에서.',
    long: '사범학교를 마치고 처음 맡은 반은 2학년 마흔두 명이었습니다. 출석부 맨 뒷장에 아이들 이름을 하나하나 적어 두고, 한 달 만에 모두 외웠다고 늘 자랑하셨지요.',
    svg: frame(`
      <rect x="0" y="210" width="400" height="90" fill="${P.sand}"/>
      <rect x="40" y="46" width="230" height="130" rx="4" fill="#59665a"/>
      <rect x="36" y="42" width="238" height="138" rx="6" fill="none" stroke="#a48c68" stroke-width="6"/>
      <g stroke="#f3efe6" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".85">
        <path d="M66 82 h18 v18"/><path d="M98 80 v20 h18"/><path d="M130 80 h18 M130 80 v20 h18"/>
        <path d="M66 128 c 20 -8 40 8 60 0 s 40 -8 60 0"/><path d="M66 148 c 14 -5 28 5 42 0"/>
      </g>
      <circle cx="238" cy="150" r="7" fill="${P.roseL}"/>
      <rect x="300" y="40" width="70" height="110" fill="${P.sky}" stroke="#bfae8f" stroke-width="5"/>
      <path d="M335 40 v110 M300 95 h70" stroke="#bfae8f" stroke-width="3"/>
      <path d="M300 150 L 250 300 L 400 300 L 370 150 Z" fill="#fff" opacity=".25"/>
      <g fill="#a4896a"><rect x="40" y="236" width="80" height="10" rx="2"/><rect x="48" y="246" width="6" height="40"/><rect x="106" y="246" width="6" height="40"/>
      <rect x="150" y="236" width="80" height="10" rx="2"/><rect x="158" y="246" width="6" height="40"/><rect x="216" y="246" width="6" height="40"/></g>
      <path d="M300 300 C 302 250 312 220 330 214 C 348 220 358 250 360 300 Z" fill="${P.sageD}"/>
      <path d="M314 220 C 318 200 342 200 346 220 Z" fill="${P.sageD}"/>
      <circle cx="330" cy="190" r="17" fill="#3f3a35"/><circle cx="330" cy="170" r="9" fill="#3f3a35"/>
      <path d="M346 226 L 372 180" stroke="${P.sageD}" stroke-width="8" stroke-linecap="round"/>
      <path d="M372 180 l 6 -8" stroke="#f3efe6" stroke-width="3" stroke-linecap="round"/>
    `, '칠판 앞에서 분필을 든 젊은 선생님의 뒷모습'),
  },
  {
    year: '1978',
    title: '수국이 처음 핀 여름',
    short: '마당 있는 집으로 옮기고 네 해째.',
    long: '흙의 성질에 따라 수국 색이 달라진다는 걸 알고는 담장 쪽은 푸르게, 우물가 쪽은 분홍으로 키우셨습니다. 해마다 장마가 오기 전 꽃송이 수를 공책에 적어 두셨어요.',
    svg: frame(`
      <rect width="400" height="180" fill="${P.sky}"/>
      <circle cx="320" cy="60" r="26" fill="#f1e3c4"/>
      <g fill="#c9b89a">${Array.from({ length: 14 }, (_, i) => `<rect x="${i * 30}" y="120" width="18" height="80" rx="3"/>`).join('')}</g>
      <rect x="0" y="140" width="400" height="8" fill="#b8a585"/>
      <rect y="190" width="400" height="110" fill="#c8c09f"/>
      <ellipse cx="110" cy="210" rx="110" ry="40" fill="${P.sage}"/>
      <ellipse cx="300" cy="215" rx="110" ry="36" fill="${P.sageD}" opacity=".85"/>
      ${hydrangea(60, 180, 30, P.blue)}${hydrangea(130, 170, 34, P.lilac)}${hydrangea(200, 190, 26, P.blue)}
      ${hydrangea(270, 182, 30, P.roseL)}${hydrangea(340, 175, 32, P.rose)}
      <g transform="translate(210 230)"><path d="M0 0 h50 l -6 40 h-38 Z" fill="#9aa5a8"/><path d="M50 8 l 30 -18" stroke="#9aa5a8" stroke-width="6" stroke-linecap="round"/><path d="M-4 6 c -16 -10 -16 -26 4 -26" stroke="#9aa5a8" stroke-width="5" fill="none"/></g>
    `, '나무 울타리 앞에 푸른 수국과 분홍 수국이 핀 마당, 물뿌리개'),
  },
  {
    year: '1986',
    title: '봉숭아 물 들이던 밤',
    short: '손톱마다 실을 동여매 주시던 손.',
    long: '여름방학이면 손주들과 동네 아이들이 마루에 줄을 섰습니다. 백반과 함께 꽃잎을 곱게 찧고, 실로 묶은 손가락을 보며 "첫눈 올 때까지 남아 있으면 소원이 이뤄진단다" 하셨지요.',
    svg: frame(`
      <rect y="170" width="400" height="130" fill="#d6c4a6"/>
      <g stroke="#c4b090" stroke-width="2">${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${185 + i * 15} H400"/>`).join('')}</g>
      <ellipse cx="200" cy="205" rx="92" ry="22" fill="#8c7a66" opacity=".35"/>
      <path d="M118 170 C 122 222 278 222 282 170 Z" fill="#ece6dc" stroke="#b9ab96" stroke-width="2"/>
      <ellipse cx="200" cy="170" rx="82" ry="16" fill="#b0544f" opacity=".85"/>
      <ellipse cx="200" cy="168" rx="70" ry="10" fill="#c8706a"/>
      <g opacity=".95">${bloom(80, 120, 18, '#d07f78', 20)}${bloom(320, 110, 16, '#e0a7a1', 50)}${bloom(300, 150, 12, '#d07f78', 5)}${bloom(100, 160, 10, '#e0a7a1', 30)}</g>
      ${leaf(64, 140, 1.4, -40)}${leaf(330, 140, 1.4, 220)}
      <g transform="translate(300 230)"><ellipse rx="26" ry="10" fill="#efe9df"/><rect x="-26" y="-22" width="52" height="22" fill="#efe9df"/><ellipse cy="-22" rx="26" ry="10" fill="#f6f2ea"/><path d="M-26 -12 C 0 -4 20 -18 40 -30 C 60 -40 70 -36 84 -44" stroke="#b0544f" stroke-width="2" fill="none"/></g>
      <path d="M260 60 c 10 -6 22 -6 32 0" stroke="${P.ink}" stroke-width="1.4" fill="none" opacity=".25"/>
      <circle cx="40" cy="40" r="16" fill="#f1e3c4" opacity=".9"/>
    `, '봉숭아 꽃잎을 찧은 사발과 무명실 타래, 주변에 흩어진 꽃'),
  },
  {
    year: '1997',
    title: '바닷가에서 보낸 하루',
    short: '은퇴 후 처음 떠난 둘만의 여행.',
    long: '"평생 아이들 방학에 맞춰 살았으니 이제 우리 방학이다." 아버지와 함께 바다를 보러 가셨던 날, 돗자리 위에서 귤을 까며 해가 질 때까지 앉아 계셨다고 합니다.',
    svg: frame(`
      <defs><linearGradient id="sea-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9d9c8"/><stop offset="1" stop-color="#f3e6d6"/></linearGradient></defs>
      <rect width="400" height="160" fill="url(#sea-sky)"/>
      <circle cx="270" cy="150" r="34" fill="#e8b99b" opacity=".9"/>
      <rect y="150" width="400" height="60" fill="${P.blue}"/>
      <g stroke="#e6ecef" stroke-width="2" opacity=".7" stroke-linecap="round"><path d="M240 165 h60"/><path d="M220 178 h90"/><path d="M40 170 h40"/><path d="M110 190 h50"/></g>
      <path d="M0 200 C 100 190 300 196 400 206 V300 H0 Z" fill="#e3d4b9"/>
      <path d="M60 300 L 150 238 L 250 238 L 340 300 Z" fill="${P.rose}" opacity=".55"/>
      <path d="M86 300 L 160 238 M314 300 L 240 238 M120 300 L 176 238 M280 300 L 224 238" stroke="#fff" stroke-width="3" opacity=".5"/>
      <path d="M150 140 L 150 252" stroke="#8a7b6a" stroke-width="3"/>
      <path d="M86 150 C 110 110 190 110 214 150 Z" fill="${P.sage}"/>
      <path d="M150 112 L 118 150 M150 112 L 182 150" stroke="#f3ede3" stroke-width="2" opacity=".6"/>
      <g transform="translate(176 250)"><path d="M-14 0 C -14 -30 14 -30 14 0 Z" fill="${P.sageD}"/><circle cy="-34" r="10" fill="#cfcac2"/></g>
      <g transform="translate(212 250)"><path d="M-15 0 C -15 -34 15 -34 15 0 Z" fill="#7d8695"/><circle cy="-38" r="10" fill="#8d877f"/></g>
      <circle cx="194" cy="262" r="6" fill="#e5a35c"/>
    `, '해 질 무렵 바닷가 파라솔 아래 나란히 앉은 노부부의 뒷모습'),
  },
  {
    year: '2009',
    title: '손녀에게 쓴 편지',
    short: '편지지 귀퉁이에는 늘 압화 한 송이.',
    long: '멀리 유학 간 손녀에게 한 달에 한 번씩 편지를 보내셨습니다. 마당에서 꽃을 말려 편지지에 붙이고, 끝에는 꼭 "밥 잘 챙겨 먹어라"라고 쓰셨지요.',
    svg: frame(`
      <rect width="400" height="300" fill="#cdb998"/>
      <g stroke="#bda67f" stroke-width="2" opacity=".6">${Array.from({ length: 7 }, (_, i) => `<path d="M0 ${30 + i * 44} C 120 ${24 + i * 44} 260 ${38 + i * 44} 400 ${30 + i * 44}"/>`).join('')}</g>
      <g transform="rotate(-6 180 150)">
        <rect x="70" y="40" width="210" height="230" fill="#f7f3ea"/>
        <g stroke="#d9cfbd" stroke-width="1.2">${Array.from({ length: 9 }, (_, i) => `<path d="M90 ${90 + i * 20} H260"/>`).join('')}</g>
        <g stroke="${P.ink}" stroke-width="1.6" fill="none" opacity=".55" stroke-linecap="round">
          <path d="M94 86 c 10 -6 20 4 30 -2 s 20 4 30 -2"/><path d="M94 106 c 20 -6 40 4 60 -2 s 40 4 60 -2 s 20 4 30 0"/>
          <path d="M94 126 c 20 -6 40 4 60 -2 s 40 4 60 -2"/><path d="M94 146 c 30 -6 60 4 90 -2"/><path d="M94 166 c 20 -6 40 4 60 -2 s 40 4 70 -2"/>
          <path d="M180 226 c 10 -6 20 4 30 -2 s 20 4 30 -2"/>
        </g>
        ${leaf(236, 72, 0.8, 120)}${bloom(244, 62, 11, P.lilac, 10, 0.9)}
      </g>
      <path d="M268 250 L 348 160" stroke="#3f3a35" stroke-width="7" stroke-linecap="round"/>
      <path d="M262 256 l 6 -6" stroke="${P.gold}" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="335" cy="88" rx="34" ry="10" fill="#e9e2d6"/>
      <path d="M301 88 v34 c 0 14 68 14 68 0 v-34" fill="#e9e2d6"/>
      <ellipse cx="335" cy="88" rx="28" ry="7" fill="#b48a5c"/>
      <path d="M369 98 c 16 0 16 22 0 22" stroke="#e9e2d6" stroke-width="5" fill="none"/>
      <g stroke="#fff" stroke-width="2" fill="none" opacity=".6" stroke-linecap="round"><path d="M326 72 c -6 -10 6 -14 0 -26"/><path d="M342 74 c -6 -10 6 -14 0 -26"/></g>
    `, '찻잔 옆 책상 위에 놓인 손편지와 만년필, 편지지 귀퉁이의 압화'),
  },
  {
    year: '2014',
    title: '정원에서 맞은 팔순',
    short: '온 가족이 마당에 긴 상을 폈던 저녁.',
    long: '식당 대신 당신 정원에서 하고 싶다 하셔서, 수국 옆에 상을 펴고 전구를 달았습니다. 증손주까지 스물세 명이 모인 날, 케이크보다 꽃밭 자랑을 먼저 하셨어요.',
    svg: frame(`
      <rect width="400" height="300" fill="#e4ddd0"/>
      <rect width="400" height="150" fill="#d9d6cd"/>
      <path d="M0 40 C 100 90 300 90 400 40" stroke="#8a7b6a" stroke-width="1.5" fill="none"/>
      <g>${Array.from({ length: 11 }, (_, i) => { const x = 20 + i * 36; const y = 40 + Math.sin((i / 10) * Math.PI) * 38; return `<circle cx="${x}" cy="${y + 8}" r="5" fill="#f2d9a2"/><circle cx="${x}" cy="${y + 8}" r="11" fill="#f2d9a2" opacity=".25"/>`; }).join('')}</g>
      ${hydrangea(40, 160, 30, P.blue)}${hydrangea(360, 160, 30, P.lilac)}
      <ellipse cx="40" cy="200" rx="60" ry="30" fill="${P.sage}"/><ellipse cx="360" cy="200" rx="60" ry="30" fill="${P.sageD}"/>
      <path d="M60 196 L 340 196 L 370 236 L 30 236 Z" fill="#f6f1e8"/>
      <rect x="30" y="236" width="340" height="8" fill="#ddd2c0"/>
      <path d="M54 244 v46 M346 244 v46" stroke="#a48c68" stroke-width="6"/>
      <g transform="translate(200 186)"><rect x="-30" y="-20" width="60" height="30" rx="4" fill="#f3e7d6"/><rect x="-30" y="-20" width="60" height="9" rx="4" fill="${P.roseL}"/>
      <g stroke="#c6a875" stroke-width="2.5">${[-18, -6, 6, 18].map((x) => `<path d="M${x} -20 v-12"/>`).join('')}</g>
      <g fill="#f2c27a">${[-18, -6, 6, 18].map((x) => `<ellipse cx="${x}" cy="-36" rx="2.6" ry="4.5"/>`).join('')}</g></g>
      ${[90, 130, 270, 310].map((x) => `<ellipse cx="${x}" cy="206" rx="14" ry="5" fill="#e7ded0" stroke="#cfc3b0"/>`).join('')}
      ${[110, 290].map((x) => `<path d="M${x - 5} 210 h10 l -2 -22 h-6 Z" fill="${P.blue}" opacity=".5"/>`).join('')}
    `, '전구가 매달린 저녁 정원, 수국 사이 긴 상 위의 케이크'),
  },
];

/** Small glyphs for the timeline detail card, keyed by milestone. */
export const glyph = {
  birth: `<svg viewBox="0 0 120 120" aria-hidden="true">${leaf(52, 96, 1.4, -80)}${leaf(66, 96, 1.4, -100, '#b8c2ad')}<path d="M60 100 V 60" stroke="#66745f" stroke-width="3"/>${bloom(60, 52, 22, '#e2c5bd', 0, 1)}</svg>`,
  school: `<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="18" y="26" width="84" height="56" rx="4" fill="#59665a"/><rect x="14" y="22" width="92" height="64" rx="6" fill="none" stroke="#a48c68" stroke-width="4"/><path d="M32 46 h16 v14 M58 44 v16 h14" stroke="#f3efe6" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M60 86 v14 M44 100 h32" stroke="#a48c68" stroke-width="4" stroke-linecap="round"/></svg>`,
  ring: `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="50" cy="64" r="22" fill="none" stroke="#c6a875" stroke-width="5"/><circle cx="72" cy="64" r="22" fill="none" stroke="#b5aea4" stroke-width="5"/>${bloom(60, 30, 12, '#e2c5bd', 0, 1)}</svg>`,
  home: `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M24 58 L60 28 L96 58 V96 H24 Z" fill="#ebe2d3" stroke="#a48c68" stroke-width="3"/><rect x="52" y="70" width="16" height="26" fill="#a48c68"/>${hydrangea(30, 96, 12, '#9aaabd')}${hydrangea(92, 96, 12, '#b3a7c2')}</svg>`,
  baby: `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M30 70 C 30 46 90 46 90 70 C 90 94 30 94 30 70 Z" fill="#ebe2d3" stroke="#c49a90" stroke-width="3"/><circle cx="60" cy="56" r="14" fill="#ead6c3"/><path d="M38 74 C 50 84 70 84 82 74" stroke="#c49a90" stroke-width="2" fill="none"/></svg>`,
  bell: `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M40 82 C 40 50 46 34 60 34 C 74 34 80 50 80 82 Z" fill="#c6a875"/><rect x="34" y="82" width="52" height="6" rx="3" fill="#a48c68"/><circle cx="60" cy="94" r="6" fill="#a48c68"/>${leaf(70, 34, 0.9, -30)}</svg>`,
  sprout: `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M26 92 h68 l -8 18 H34 Z" fill="#c49a90"/><path d="M60 92 V54" stroke="#66745f" stroke-width="3"/>${leaf(60, 70, 1.3, -150)}${leaf(60, 60, 1.3, -30)}${bloom(42, 36, 9, '#b3a7c2', 0, 1)}${bloom(78, 40, 8, '#9aaabd', 20, 1)}</svg>`,
  cake: `<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="28" y="60" width="64" height="36" rx="5" fill="#f3e7d6" stroke="#c6a875" stroke-width="2"/><rect x="28" y="60" width="64" height="11" rx="5" fill="#e2c5bd"/><path d="M50 60 V44 M70 60 V44" stroke="#c6a875" stroke-width="3"/><ellipse cx="50" cy="38" rx="3" ry="6" fill="#f2c27a"/><ellipse cx="70" cy="38" rx="3" ry="6" fill="#f2c27a"/></svg>`,
  star: `<svg viewBox="0 0 120 120" aria-hidden="true">${bloom(60, 60, 34, '#f3ede3', 0, 1)}${bloom(60, 60, 34, 'none', 36, 1)}<g fill="none" stroke="#b5aea4" stroke-width="1.4">${Array.from({ length: 5 }, (_, i) => `<ellipse cx="0" cy="-19" rx="12" ry="19" transform="translate(60 60) rotate(${i * 72})"/>`).join('')}</g><circle cx="60" cy="60" r="6" fill="#c6a875"/></svg>`,
};

export const chrysanthemum = `<svg viewBox="0 0 60 90" aria-hidden="true"><path d="M30 88 C 30 70 28 50 30 34" stroke="#66745f" stroke-width="2.4" fill="none"/>${leaf(30, 66, 0.8, -150)}${leaf(30, 58, 0.8, -30)}<g transform="translate(30 26)">${Array.from({ length: 16 }, (_, i) => `<ellipse cx="0" cy="-11" rx="3.2" ry="11" fill="#fbf8f2" stroke="#e3dccd" stroke-width=".8" transform="rotate(${i * 22.5})"/>`).join('')}${Array.from({ length: 10 }, (_, i) => `<ellipse cx="0" cy="-6" rx="2.4" ry="6" fill="#fffdf8" stroke="#e8e1d3" stroke-width=".6" transform="rotate(${i * 36 + 18})"/>`).join('')}<circle r="3.6" fill="#e9d9a8"/></g></svg>`;
