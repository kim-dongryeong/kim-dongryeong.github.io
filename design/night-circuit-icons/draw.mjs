// Night Circuit icon proposals. Every icon is hand-written vector code: node draw.mjs → svg/*.svg
// Shared recipe with Layout Never Jumps, FrogControl for Mac and Chameleon Signal: the same squircle,
// the same orange → pink → violet sky, soft clay shading, a friendly animal whose paws rest on a control.
import fs from 'node:fs';
const SQ = 'M924 512L924 739C924 841.2 841.2 924 739 924L285 924C182.8 924 100 841.2 100 739L100 285C100 182.8 182.8 100 285 100L739 100C841.2 100 924 182.8 924 285Z';
let n = 0, defs = '';
const id = () => `g${++n}`;
const lin = (a, b, x1 = 0, y1 = 0, x2 = 0.3, y2 = 1, mid = '') => { const i = id(); defs += `<linearGradient id="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/>${mid}<stop offset="1" stop-color="${b}"/></linearGradient>`; return `url(#${i})`; };
const rad = (stops, o = '') => { const i = id(); defs += `<radialGradient id="${i}" ${o}>${stops.map(([k, c, a = 1]) => `<stop offset="${k}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`; return `url(#${i})`; };
const blur = (s) => { const i = id(); defs += `<filter id="${i}" x="-50" y="-50" width="1124" height="1124" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${s}"/></filter>`; return `url(#${i})`; };
const E = (cx, cy, rx, ry = rx, rot = 0) => { const a = (rot * Math.PI) / 180, dx = rx * Math.cos(a), dy = rx * Math.sin(a); return `M${cx - dx} ${cy - dy}A${rx} ${ry} ${rot} 1 1 ${cx + dx} ${cy + dy}A${rx} ${ry} ${rot} 1 1 ${cx - dx} ${cy - dy}Z`; };
const RR = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
/** a soft clay shape: cast shadow, gradient, a light rim up left and a dark rim down right */
const clay = (d, a, b, { k = 1, shade = '#1c1040', sh = 0.3, hi = 0.55, lo = 0.34, tf = '' } = {}) => {
  const c = id(); defs += `<clipPath id="${c}"><path d="${d}"/></clipPath>`;
  return `<g${tf ? ` transform="${tf}"` : ''}><path d="${d}" fill="${shade}" opacity="${sh}" transform="translate(0 ${14 * k})" filter="${blur(14 * k)}"/><path d="${d}" fill="${lin(a, b)}"/><g clip-path="url(#${c})"><path d="${d}" fill="none" stroke="${shade}" stroke-opacity="${lo}" stroke-width="${40 * k}" transform="translate(${-7 * k} ${-13 * k})" filter="${blur(15 * k)}"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity="${hi}" stroke-width="${18 * k}" transform="translate(${5 * k} ${9 * k})" filter="${blur(8 * k)}"/></g></g>`;
};
const P = (d, fill, o = '') => `<path d="${d}" fill="${fill}" ${o}/>`;
const S = (d, c, w, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const glow = (x, y, r, c, a = 0.9) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${rad([[0, c, a], [0.35, c, a * 0.45], [1, c, 0]])}"/>`;
const mir = (s) => s + `<g transform="matrix(-1 0 0 1 1024 0)">${s}</g>`;
const cheeks = (x, y, rx = 40, c = '#ff8fa0') => `<ellipse cx="${512 - x}" cy="${y}" rx="${rx}" ry="${rx * 0.62}" fill="${c}" opacity=".8"/><ellipse cx="${512 + x}" cy="${y}" rx="${rx}" ry="${rx * 0.62}" fill="${c}" opacity=".8"/>`;
/** the family's big shiny eye */
const eye = (x, y, r, iris = '') => (iris ? `<circle cx="${x}" cy="${y}" r="${r * 1.34}" fill="${rad([[0, iris], [0.8, iris], [1, '#e08a00']])}"/>` : '') + `<circle cx="${x}" cy="${y}" r="${r}" fill="${rad([[0, '#2a5560'], [0.55, '#0c1c26'], [1, '#05090f']], 'cx=".42" cy=".7"')}"/><circle cx="${x - r * 0.28}" cy="${y - r * 0.34}" r="${r * 0.33}" fill="#fff"/><circle cx="${x + r * 0.34}" cy="${y + r * 0.3}" r="${r * 0.15}" fill="#fff" opacity=".85"/>`;
const paw = (x, y, a, b, w = 92, h = 112, line = '#00000033') => clay(RR(x - w / 2, y - h / 2, w, h, w * 0.47), a, b, { k: 0.5 }) + [-0.17, 0.17].map((f) => S(`M${x + w * f} ${y + h * 0.2}V${y + h * 0.4}`, line, 7)).join('');
const pad = (x, y, w, h, a, b, lit) => (lit ? glow(x + w / 2, y + h / 2, w * 0.95, lit, 0.75) : '') + clay(RR(x, y, w, h, 40), a, b, { k: 0.7, sh: 0.4 });
const family = (body) => `<g clip-path="url(#sq)"><path d="${SQ}" fill="${lin('#ff7a8e', '#8869f7', 0, 0.2, 1, 0.8, '<stop offset=".52" stop-color="#ff7ae7"/>')}"/>${glow(230, 190, 420, '#ffd600', 0.75)}${glow(820, 260, 330, '#ffffff', 0.34)}${glow(850, 860, 520, '#7a5cf5', 0.6)}${body}<path d="${SQ}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="10"/></g>`;
const night = (body, top = '#3b46c4', mid = '#1d2677', bot = '#0c1136') => `<g clip-path="url(#sq)"><path d="${SQ}" fill="${lin(top, bot, 0.3, 0, 0.5, 1, `<stop offset=".5" stop-color="${mid}"/>`)}"/>${body}<path d="${SQ}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="8"/></g>`;
const AM = '#ffb347', SK = '#62b6ff', CR = '#fff3d0', PK = '#ff8fd0';

const icons = {
  // ------------------------------------------------------------ the family style
  'a1-owl-step-pads': () => {
    const head = 'M250 205C296 240 352 250 404 232C474 208 550 208 620 232C672 250 728 240 774 205C806 282 818 366 812 452C802 640 664 742 512 742C360 742 222 640 212 452C206 366 218 282 250 205Z';
    const pads = [[AM, '#ff8a1f', AM], ['#5b6be0', '#3946b0'], ['#ff9ad2', '#f0529f', PK], ['#5b6be0', '#3946b0']].map(([a, b, g], i) => pad(140 + i * 189, 690, 177, 168, a, b, g)).join('');
    return family(S('M206 440C196 96 828 96 818 440', '#2b1d66', 62, 'opacity=".25" transform="translate(0 16)"') + clay(head, '#5f86ff', '#2c3fb4')
      + S('M214 420C206 118 818 118 810 420', '#fff1dc', 46) + S('M222 400C224 136 800 136 802 400', '#ffffff', 10, 'opacity=".7"')
      + mir(P(E(398, 430, 158, 166), '#fff3dc') + `<circle cx="398" cy="430" r="158" fill="${rad([[0.6, '#fff3dc', 0], [1, '#e7b98a', 0.55]])}"/>`)
      + eye(410, 420, 76, '#ffc928') + eye(614, 420, 76, '#ffc928') + clay('M512 470C544 470 558 496 546 520L526 560C520 572 504 572 498 560L478 520C466 496 480 470 512 470Z', '#ffb13d', '#f5841f', { k: 0.5 })
      + cheeks(232, 548, 42) + mir(clay(RR(166, 372, 92, 178, 44), '#ff8a7a', '#e8483f', { k: 0.8 }))
      + pads + mir(paw(330, 700, '#5b80fb', '#2f44bb', 104, 118, '#1b2780')));
  },
  'a2-hedgehog-equalizer': () => {
    const cols = ['#ff5f6d', '#ff8f3f', '#ffd23f', '#8be04e', '#37d3a8', '#3fb6ff', '#5f7cff', '#a06bff', '#f067d8'], len = [372, 402, 384, 430, 408, 436, 390, 406, 372];
    const spines = cols.map((c, i) => { const a = -172 + i * 20.5; return `<g transform="translate(512 540) rotate(${a + 90})">${clay(RR(-52, -len[i], 104, len[i] - 60, 52), c, c, { k: 0.7, lo: 0.3 })}</g>`; }).join('');
    const face = 'M512 380C560 330 660 340 706 420C760 520 720 700 512 700C304 700 264 520 318 420C364 340 464 330 512 380Z';
    return family(spines + mir(clay(E(318, 440, 52), '#e9a877', '#c67b4f', { k: 0.6 })) + clay(face, '#fff1dc', '#f3c79c') + eye(414, 520, 52) + eye(610, 520, 52)
      + cheeks(168, 594, 38) + clay(E(512, 566, 36, 28), '#5a3550', '#2b1630', { k: 0.4 }) + S('M512 596C512 632 462 634 452 612M512 596C512 632 562 634 572 612', '#3a2036', 12)
      + clay(RR(146, 706, 732, 148, 50), '#2b3796', '#1a2266') + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const on = [0, 3, 6].includes(i); return (on ? glow(203 + i * 88.5, 790, 74, CR, 0.9) : '') + `<circle cx="${203 + i * 88.5}" cy="790" r="${on ? 27 : 13}" fill="${on ? '#fff0c0' : '#5666cf'}"/>`; }).join('')
      + mir(paw(352, 702, '#f6c79a', '#d99463', 96, 100)));
  },
  'a3-raccoon-two-decks': () => {
    const deck = (x, c, c2) => clay(E(x, 742, 176), '#343f9e', '#141a52') + [140, 112].map((r) => `<circle cx="${x}" cy="742" r="${r}" fill="none" stroke="#6f7fe6" stroke-opacity=".55" stroke-width="6"/>`).join('') + clay(E(x, 742, 72), c, c2, { k: 0.6 }) + `<circle cx="${x}" cy="742" r="14" fill="#141a52"/>` + glow(x + 90, 742 - 86, 60, CR, 0.9) + `<circle cx="${x + 90}" cy="${742 - 86}" r="17" fill="#fff6dc"/>`;
    const head = 'M512 196C620 196 690 216 748 292C800 350 850 440 838 486C820 560 690 640 512 640C334 640 204 560 186 486C174 440 224 350 276 292C334 216 404 196 512 196Z';
    return family(mir(clay(E(306, 262, 96), '#8e97b4', '#5f6788') + P(E(312, 274, 56), '#33304e')) + clay(head, '#c3cae0', '#7d87a8')
      + mir(P('M196 470C250 350 380 320 464 388C500 420 486 500 430 522C340 556 240 560 196 470Z', '#3b3558') + S('M254 352C310 292 400 290 462 336', '#fff7ea', 34))
      + P('M512 214C540 214 548 300 540 400H484C476 300 484 214 512 214Z', '#565074', 'opacity=".75"') + clay('M512 440C590 440 640 496 620 556C604 606 560 622 512 622C464 622 420 606 404 556C384 496 434 440 512 440Z', '#fffaf0', '#e5dccb', { k: 0.7, sh: 0.1 })
      + eye(380, 436, 56) + eye(644, 436, 56) + `<circle cx="380" cy="436" r="58" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5"/><circle cx="644" cy="436" r="58" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5"/>`
      + clay(E(512, 492, 42, 31), '#4d4468', '#211b38', { k: 0.4 }) + S('M512 524C512 566 458 568 446 544M512 524C512 566 566 568 578 544', '#332b4d', 12) + cheeks(236, 540, 40)
      + deck(302, AM, '#f58a1c') + deck(722, SK, '#2f83e6') + mir(paw(330, 622, '#6e668e', '#463f66', 104, 112, '#2a2444')));
  },
  'a4-fennec-crossfader': () => {
    const ear = 'M196 128C150 250 190 420 330 500L470 380C450 250 340 130 196 128Z';
    const bars = [[252, 250, '#ff6f7d'], [300, 250, '#ffa53d'], [348, 290, '#ffe04a'], [396, 345, '#5ed6a5']].map(([x, y, c], i) => `<rect x="${x - 15}" y="${y - [30, 10, 0, -10][i]}" width="30" height="${[150, 190, 160, 90][i]}" rx="15" fill="${c}"/>`).join('');
    const head = 'M512 330C640 322 748 372 770 468C784 560 660 700 512 704C364 700 240 560 254 468C276 372 384 322 512 330Z';
    return family(mir(clay(ear, '#fff5e2', '#f0cfa0') + `<g transform="translate(-14 14)">${P('M228 176C204 270 244 380 336 440L424 372C400 276 330 196 228 176Z', '#8a5bd6', 'opacity=".9"')}${bars}</g>`)
      + clay(head, '#fff7e8', '#f2d2a4') + mir(P('M258 470C300 400 380 420 420 500C440 560 470 620 512 640V704C400 704 250 600 258 470Z', '#ffffff', 'opacity=".55"'))
      + eye(398, 500, 60) + eye(626, 500, 60) + cheeks(190, 580, 42) + clay(E(512, 578, 38, 28), '#4a3550', '#221428', { k: 0.4 }) + S('M512 606C512 640 466 642 456 622M512 606C512 640 558 642 568 622', '#3a2436', 12)
      + clay(RR(150, 720, 724, 128, 64), '#2b3796', '#171e5e') + `<rect x="200" y="771" width="624" height="26" rx="13" fill="${lin(AM, SK, 0, 0, 1, 0)}"/>` + glow(250, 784, 90, AM, 0.5) + glow(774, 784, 90, SK, 0.5)
      + clay(RR(462, 708, 100, 152, 30), '#ffffff', '#d8d6f4', { k: 0.7 }) + S('M512 742V826', '#8b88c8', 10) + paw(404, 722, '#fff7e8', '#edc896', 96, 108) + paw(620, 722, '#fff7e8', '#edc896', 96, 108));
  },
  'a5-firefly-lamp': () => family(glow(512, 690, 470, '#fff59a', 1) + `<g transform="translate(62 84) scale(.88)">` + glow(512, 690, 330, '#fffbd0', 1)
      + mir(`<g transform="rotate(-24 330 420)" opacity=".92">${clay('M470 470C380 300 220 210 150 270C90 330 170 470 330 520C400 540 450 520 470 470Z', '#ffffff', '#bfe3ff', { lo: 0.18, sh: 0.18 })}</g>`)
      + clay('M512 470C640 470 700 560 684 660C670 770 600 850 512 850C424 850 354 770 340 660C324 560 384 470 512 470Z', '#fffbd0', '#ffc21f', { shade: '#a04a00', lo: 0.3 })
      + S('M420 648V716M420 648', '#fff', 22, 'opacity=".75"') + [[250, 690], [300, 800], [774, 690], [724, 800]].map(([x, y]) => `<path d="M${x - 24} ${y}H${x + 24}M${x} ${y - 24}V${y + 24}" stroke="#fffbe0" stroke-width="13" stroke-linecap="round"/>`).join('')
      + mir(S('M430 210C420 150 380 120 330 122', '#26307f', 22) + glow(322, 122, 74, '#fff7c0', 0.95) + clay(E(322, 124, 32), '#fffbd8', '#ffd24a', { k: 0.4 }))
      + clay('M512 176C660 176 756 270 756 386C756 510 650 590 512 590C374 590 268 510 268 386C268 270 364 176 512 176Z', '#4c5fdd', '#1f2a80') + eye(406, 392, 72) + eye(618, 392, 72)
      + S('M462 494C486 524 538 524 562 494', '#0c1238', 14) + cheeks(188, 486, 42) + mir(clay(RR(300, 560, 108, 62, 31), '#4053cc', '#25318d', { k: 0.5, tf: 'rotate(24 350 590)' })) + '</g>'),
  'a6-bat-moon-record': () => {
    const wing = 'M430 470C330 380 210 380 122 470C160 500 168 540 150 590C206 574 250 596 266 650C310 612 370 620 400 670C440 650 470 600 470 540Z';
    return family(mir(clay(wing, '#7c6cf0', '#3e2f9e')) + mir(clay('M322 330C270 240 268 150 300 112C370 130 452 200 478 280Z', '#6a5ae2', '#40319f') + P('M338 294C306 232 304 180 318 156C364 176 410 222 430 272Z', '#ffa6c6'))
      + clay('M512 216C650 216 738 300 738 410C738 540 640 610 512 610C384 610 286 540 286 410C286 300 374 216 512 216Z', '#7d6df2', '#4130a4') + eye(410, 410, 68) + eye(614, 410, 68)
      + cheeks(194, 496, 40) + `<path d="M490 470Q512 458 534 470Q526 490 512 490Q498 490 490 470Z" fill="#2a1c66"/>` + S('M452 510C474 536 550 536 572 510', '#23175a', 13) + P('M474 524L486 552L500 530ZM550 524L538 552L524 530Z', '#ffffff')
      + glow(512, 756, 300, '#fff2a0', 0.9) + clay(E(512, 752, 158), '#fff7cf', '#ffc53d', { shade: '#9c4a00', lo: 0.28 }) + [124, 96, 68].map((r) => `<circle cx="512" cy="752" r="${r}" fill="none" stroke="#e79a1e" stroke-opacity=".55" stroke-width="7"/>`).join('') + `<circle cx="512" cy="752" r="36" fill="#5a46c8"/><circle cx="512" cy="752" r="10" fill="#fff7cf"/>`
      + mir(paw(372, 690, '#6f5fe8', '#40319f', 88, 104, '#251a66')));
  },
  // ------------------------------------------------------------ the product's own world
  'b1-circuit-ring': () => {
    const R = [330, 250, 170], L = [[AM, [0, 4, 8, 12]], [PK, [2, 7, 10, 14]], [SK, [1, 5, 9]]];
    return night(R.map((r) => `<circle cx="512" cy="512" r="${r}" fill="none" stroke="#7d8cff" stroke-opacity=".42" stroke-width="9"/>`).join('')
      + `<path d="M512 512L512 160A352 352 0 0 1 816.8 336Z" fill="${lin('#fff3d0', '#fff3d0', 0, 1, 1, 0)}" opacity=".26"/><path d="M512 430V160" stroke="#fff6dc" stroke-width="14" stroke-linecap="round" transform="rotate(60 512 512)"/>`
      + L.map(([c, hs], k) => hs.map((h) => { const a = -Math.PI / 2 + (h / 16) * Math.PI * 2, x = 512 + Math.cos(a) * R[k], y = 512 + Math.sin(a) * R[k]; return glow(x, y, 92, c, 0.85) + `<circle cx="${x}" cy="${y}" r="35" fill="${c}"/><circle cx="${x - 9}" cy="${y - 10}" r="11" fill="#fff" opacity=".65"/>`; }).join('')).join('')
      + glow(512, 512, 170, CR, 0.6) + clay(E(512, 512, 86), '#fff8e0', '#ffd27a', { k: 0.7, shade: '#a05a10', lo: 0.2 }) + P('M488 468L556 512L488 556Z', '#1d2677', 'stroke="#1d2677" stroke-width="16" stroke-linejoin="round"'));
  },
  'b2-lamp-note': () => night(glow(400, 742, 420, AM, 0.75) + `<path d="M706 326L586 712A196 92 -10 0 1 200 778L690 320Z" fill="${lin('#ffe9b0', '#ffb347', 0.8, 0, 0.3, 1)}" opacity=".3" filter="${blur(10)}"/>`
      + `<ellipse cx="392" cy="744" rx="196" ry="92" transform="rotate(-10 392 744)" fill="${rad([[0, '#fffbe6'], [0.6, '#ffd98a'], [1, '#ffab3d']])}"/>`
      + S('M566 712V250C566 196 606 176 654 186C704 196 744 222 764 270', '#0a0e30', 52, 'opacity=".4" transform="translate(8 10)"') + S('M566 712V250C566 196 606 176 654 186C704 196 744 222 764 270', lin('#dfe5ff', '#8d9bf2'), 46)
      + glow(764, 316, 170, '#fff3c0', 1) + clay('M690 296C690 250 838 250 838 296L846 322C846 336 682 336 682 322Z', '#f2f4ff', '#9aa6f0', { k: 0.6 }) + `<ellipse cx="764" cy="332" rx="62" ry="24" fill="#fff6d4"/>`
      + [[220, 250, 9], [330, 190, 6], [300, 360, 7], [450, 300, 5], [180, 430, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".8"/>`).join(''), '#5a4fd0', '#2b2f92', '#141743'),
  'b3-window-steps': () => {
    const on = { 0: AM, 5: CR, 6: PK, 10: AM, 3: SK, 12: AM, 15: CR, 9: SK };
    return night(Array.from({ length: 16 }, (_, i) => { const x = 204 + (i % 4) * 160, y = 196 + Math.floor(i / 4) * 160, c = on[i]; return (c ? glow(x + 68, y + 68, 150, c, 0.6) : '') + clay(RR(x, y, 136, 136, 40), c ?? '#37439f', c ? c : '#252f80', { k: 0.6, lo: c ? 0.2 : 0.35, hi: c ? 0.8 : 0.3, sh: 0.3, shade: c ? '#7a3300' : '#080b2a' }); }).join(''), '#3542b6', '#1e2878', '#10164a');
  },
  'b4-n-road': () => {
    const d = 'M296 752V330C296 262 378 240 418 296L606 728C640 784 728 762 728 694V272';
    return night(glow(728, 250, 330, AM, 0.55) + S(d, '#070a26', 176, 'opacity=".5" transform="translate(0 16)"') + S(d, lin('#4b5ad6', '#2f3ba6'), 168) + S(d, '#1a2268', 138) + S(d, '#fff3d0', 13, 'stroke-dasharray="44 46"')
      + [[296, 752, SK], [728, 272, AM]].map(([x, y, c]) => glow(x, y, 190, c, 0.95) + `<circle cx="${x}" cy="${y}" r="56" fill="${c}"/><circle cx="${x - 14}" cy="${y - 16}" r="18" fill="#fff" opacity=".7"/>`).join(''));
  },
  'b5-crescent-record': () => night(glow(452, 520, 460, AM, 0.5) + clay(E(512, 512, 330), '#2a3596', '#0e1340') + [292, 250, 208, 166].map((r) => `<circle cx="512" cy="512" r="${r}" fill="none" stroke="#5d6de0" stroke-opacity=".4" stroke-width="6"/>`).join('')
      + P('M512 182A330 330 0 1 0 842 512A262 262 0 1 1 512 182Z', lin('#fff6cf', '#ffa93a')) + S('M470 232A290 290 0 0 0 300 712', '#fff', 16, 'opacity=".5"')
      + [[652, 330, PK], [722, 452, CR], [610, 470, SK]].map(([x, y, c]) => glow(x, y, 88, c, 0.9) + `<circle cx="${x}" cy="${y}" r="27" fill="${c}"/>`).join(''), '#4a3fb8', '#232b80', '#0d1239'),
  'b6-two-headlights': () => `${night(`<path d="M512 610L900 924H124Z" fill="#090d30" opacity=".55"/>` + glow(372, 470, 400, AM, 0.5) + glow(652, 470, 400, SK, 0.5) + `<g style="mix-blend-mode:screen">${P(E(388, 480, 222), lin('#ffcf80', '#f5871f'), 'opacity=".95"')}</g><g style="mix-blend-mode:screen">${P(E(636, 480, 222), lin('#9fd4ff', '#2b7be8'), 'opacity=".95"')}</g>`
      + P('M512 295.9A222 222 0 0 1 512 664.1A222 222 0 0 1 512 295.9Z', '#fffaf0') + [0, 1, 2].map((i) => `<rect x="${500 - i * 5}" y="${720 + i * 62}" width="${24 + i * 10}" height="${34 + i * 6}" rx="10" fill="#fff3d0" opacity="${0.9 - i * 0.1}"/>`).join(''))}`,
};
fs.mkdirSync('svg', { recursive: true });
for (const [name, f] of Object.entries(icons)) {
  n = 0; defs = ''; const body = f();
  fs.writeFileSync(`svg/${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024"><defs><clipPath id="sq"><path d="${SQ}"/></clipPath>${defs}</defs>${body}</svg>\n`);
}
console.log(Object.keys(icons).length);
