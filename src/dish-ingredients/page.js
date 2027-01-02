// What moves on the Dish Ingredients page. Words come from texts.ts through <body data-t>; drawings from art.js.
import { C, DEFS, FRONT, cell, clamp, nameTray, pot, rnd, tray, use } from './art.js';

const $ = (s) => document.querySelector(s), f = (n) => Math.round(n).toLocaleString('en-US'), T = JSON.parse(document.body.dataset.t);
const say = (k, o = {}) => T[k].replace(/\{(\w+)\}/g, (_, x) => o[x]);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
nameTray(T.names);
$('#defs').innerHTML = DEFS;

/* ---------- the example: what was eaten by lunch, and a whole pot of curry (worked out with the app's own food data) ---------- */
const GOAL = { k: 2350, p: 140, c: 300, f: 65, v: 400 }, POT = { k: 940, p: 103, c: 76, f: 24, v: 460 }, POT_G = 1310;
// Breakfast, lunch and the snack after training, one after the other.
const MEALS = [{ k: 460, p: 19, c: 72, f: 10, v: 20 }, { k: 800, p: 45, c: 113, f: 18, v: 150 }, { k: 471, p: 35, c: 70, f: 7, v: 20 }];
const eatenBy = (n) => Object.fromEntries(Object.keys(POT).map((k) => [k, MEALS.slice(0, Math.floor(n)).reduce((a, m) => a + m[k], 0) + (MEALS[Math.floor(n)]?.[k] ?? 0) * (n % 1)]));
const EATEN = eatenBy(3);
const CURRY = [{ g: 50, c: C.spice, k: 'dot' }, { g: 10, c: C.fat }, { g: 340, c: C.water, k: 'water' }, { g: 120, c: C.carb, bits: ['potato'] }, { g: 460, c: C.veg, bits: ['zuke', 'carrot', 'onion', 'zuke'] }, { g: 400, c: C.meat, bits: ['chicken'] }];
const curryOpt = { float: ['curried', 'carrot', 'potato', 'zuke', 'curried', 'carrot'], seed: 9 };
const mob = matchMedia('(max-width:760px)'), sz = () => (mob.matches ? 'compact' : '');
let meals = 3; // how much of the day has been eaten; only the opening plays it from zero
const dayWith = (v) => { const e = eatenBy(meals); return Object.fromEntries(Object.keys(e).map((k) => [k, e[k] + POT[k] * v / 100])); };

/* ---------- first screen ---------- */
const heroPot = pot($('#heroPot'), CURRY, { ...curryOpt, nofront: true });
$('#heroFront').innerHTML = FRONT;
let heroTray;
const share = $('#share'), scene = $('#scene');
$('#ladle').innerHTML = `<defs><clipPath id="sub"><path clip-rule="evenodd"/></clipPath></defs><g clip-path="url(#sub)"><g id="ldl"><path d="M22-6Q38-28 48-76L64-166" stroke="#163387" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M21-8Q36-30 46-78L62-166" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M57-138L62-166" stroke="#1f45b0" stroke-width="15" stroke-linecap="round"/><path d="M-36-4Q-34 30 0 30Q34 30 36-4z" fill="#fff"/><path d="M-36-4Q-34 30 0 30Q34 30 36-4Q24 22-4 21Q-28 19-36-4z" fill="#b9c9e8"/><ellipse cy="-4" rx="36" ry="12" fill="#dfe8f8"/><g id="scoop"><ellipse cy="-4" rx="32" ry="10" fill="#e9a83c"/>${use('curried', -10, -10, .62)}${use('carrot', 13, -8, .6)}${use('zuke', 2, -3, .55)}</g><ellipse cy="-4" rx="36" ry="12" fill="none" stroke="#1f45b0" stroke-width="5"/></g></g>`;
const ldl = $('#ldl'), scoop = $('#scoop'), sub = $('#sub path');
let cur = 0, trip = 0, tripNo = 0, anim = 0, user = false;
const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** The ladle on its way: 0 in the pot, .5 over the tray, 1 back in the pot. */
function place(t) {
  const s = scene.getBoundingClientRect(), p = $('#heroPot').getBoundingClientRect(), q = $('#heroTray').getBoundingClientRect(), z = p.width / 420, tz = q.width / 600;
  const sx = p.left - s.left + 238 * z, sy = p.top - s.top + Math.min(heroPot.top + 44, 306) * z, c = heroTray.centers[['p', 'v', 'c'][tripNo % 3]];
  const tx = q.left - s.left + c[0] * tz - 10 * z, ty = q.top - s.top + c[1] * tz - 62 * z, up = p.top - s.top + 34 * z;
  const u = t < .5 ? t * 2 : 2 - t * 2;
  let x, y;
  if (u < .3) { const e = ease(u / .3); x = sx; y = sy + (up - sy) * e; } else { const e = ease((u - .3) / .7); x = sx + (tx - sx) * e; y = up + (ty - up) * e - 12 * Math.sin(Math.PI * e); }
  const tip = t > .4 && t < .62 ? Math.sin((t - .4) / .22 * Math.PI) * -26 : 0;
  ldl.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(tip + 26 * clamp(u / .3, 0, 1)).toFixed(1)}) scale(${(z * 1.02).toFixed(3)})`);
  scoop.style.display = t < .52 && (cur < 99.5 || t > 0) ? '' : 'none';
  const a = p.left - s.left + 60 * z, b = p.left - s.left + 360 * z, l = p.top - s.top + (heroPot.top + 14) * z, bot = p.top - s.top + 350 * z;
  sub.setAttribute('d', `M0-300H${s.width}V${s.height}H0z` + (x < b && u < .5 ? `M${a} ${l}H${b}V${bot}H${a}z` : '')); // the food hides what is under it
}
$('#phLog').innerHTML = T.log.map(([when, what], i) => `<li><span><b>${when}</b><i>${what}</i></span><em>${i < 3 ? `${MEALS[i].k}kcal` : ''}</em></li>`).join('');
const rows = [...$('#phLog').children], small = pot($('#phPot'), CURRY, { ...curryOpt, noold: 1 });
function show(v) {
  cur = v;
  const r = Math.round(v), d = dayWith(v), left = Math.round(GOAL.p - d.p);
  heroPot.set(1 - v / 100); small.set(1 - v / 100); heroTray.set(d, GOAL);
  share.value = r; share.style.setProperty('--p', `${v}%`); share.setAttribute('aria-valuetext', say('shareText', { n: r, g: f(POT_G * r / 100) })); $('#shareOut').textContent = `${r}%`;
  $('#phBig').innerHTML = left > 0 ? say('left', { n: left }) : left === 0 ? T.full : say('over', { n: -left });
  const over = d.k > GOAL.k * 1.005; $('#phBig').classList.toggle('over', over);
  if (over) $('#phBig').innerHTML = say('kcalOver', { n: f(d.k - GOAL.k) });
  rows.forEach((el, i) => el.classList.toggle('on', i < 3 ? meals > i + .3 : r > 0));
  rows[3].querySelector('i').textContent = say('curry', { n: r }); rows[3].querySelector('em').textContent = `${f(POT.k * r / 100)}kcal`;
  $('#phLeft').textContent = say('potLeft', { n: 100 - r });
}
function go(to, ms = 1150, then) {
  cancelAnimationFrame(anim); to = clamp(to, 0, 100);
  const from = cur, back = to < from;
  if (calm || from === to) { show(to); place(0); then?.(); return; }
  const t0 = performance.now(); tripNo++;
  (function step(n) {
    const t = clamp((n - t0) / ms, 0, 1);
    show(from + (to - from) * (back ? ease(t) : clamp((t - .38) / .24, 0, 1))); place(back ? 1 - t : t);
    if (t < 1) anim = requestAnimationFrame(step); else { show(to); place(0); then?.(); }
  })(t0);
}
let settle;
share.addEventListener('input', () => {
  stop(); cancelAnimationFrame(anim); clearTimeout(settle);
  const v = +share.value;
  if (Math.abs(v - cur) > 6) { go(v, 900); return; }
  tripNo = Math.floor(v / 10); show(v); trip = (v % 10) / 10; place(calm ? 0 : trip); settle = setTimeout(rest, 260);
});
function rest() {
  if (calm || trip === 0) { place(0); return; }
  const a = trip, b = a < .5 ? 0 : 1, t0 = performance.now(); cancelAnimationFrame(anim);
  (function s(n) { const t = clamp((n - t0) / 420, 0, 1); place(a + (b - a) * ease(t)); if (t < 1) anim = requestAnimationFrame(s); else { trip = 0; place(0); } })(t0);
}
$('#more').onclick = () => { stop(); go(Math.round(cur / 10) * 10 + 10, 800); };
$('#less').onclick = () => { stop(); go(Math.round(cur / 10) * 10 - 10, 800); };
$('#fit').onclick = () => { stop(); const d = eatenBy(3); go(Math.ceil((GOAL.p - d.p) / POT.p * 100), 1100); };
/** Someone took over: the opening stops and the day is as it will be in the evening. */
function stop() { if (!user) { user = true; cancelAnimationFrame(anim); meals = 3; } }
$('#heroPot').addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') return;
  stop();
  const r = e.currentTarget.getBoundingClientRect(), mv = (q) => { share.value = clamp(100 - (330 - (q.clientY - r.top) / r.height * 372) / 2.42, 0, 100); share.dispatchEvent(new Event('input')); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
  mv(e); addEventListener('pointermove', mv); addEventListener('pointerup', up); e.preventDefault();
});

/* ---------- the real app: a recording and four screens ---------- */
const tabs = [...document.querySelectorAll('[role=tab]')], video = $('#film'), vbtn = $('#film-btn');
if (matchMedia('(max-width:760px)').matches) { // a phone gets the recording made on a phone
  video.width = 390; video.height = 760; video.poster = `${video.dataset.m}.webp`; video.src = `${video.dataset.m}.mp4`;
}
tabs.forEach((t, i) => {
  t.onclick = () => {
    tabs.forEach((u) => { const on = u === t; u.setAttribute('aria-selected', on); u.tabIndex = on ? 0 : -1; document.getElementById(u.getAttribute('aria-controls')).hidden = !on; });
    if (i) video.pause();
  };
  t.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; n.click(); n.focus({ preventScroll: true }); } };
});
const label = () => { vbtn.textContent = video.ended ? T.replay : video.paused ? T.play : T.pause; };
vbtn.onclick = () => (video.paused ? video.play() : video.pause());
['play', 'pause', 'ended'].forEach((e) => video.addEventListener(e, label));
if (!calm) { // plays once, the first time it is properly in view
  const seen = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { seen.disconnect(); video.play().catch(() => {}); } }, { threshold: .5 });
  seen.observe(video);
}

/* ---------- cooking it again with less meat ---------- */
const STEW = T.foods.map(([n, w], i) => [n, w, ['pork', 'tofuW', 'kimchi', 'onionW', 'leekW', 'waterW', 'chili', 'fish'][i]]);
const STL = [{ g: 8, c: C.spice, k: 'dot' }, { g: 9, c: C.salt }, { g: 420, c: C.water, k: 'water' }, { g: 435, c: C.veg, bits: ['leaf', 'onion', 'leaf'] }, { g: 450, c: C.meat, bits: ['chicken', 'chicken', 'tofu'] }];
const stew = pot($('#stew'), STL, { surf: '#e5672c', float: ['leaf', 'tofu', 'chicken', 'leaf', 'tofu'], full: 1322 * 1.5, noold: 1 });
let noLeek = false;
$('#board').innerHTML = STEW.map(() => '<div class="ing"><svg viewBox="-52 -56 104 104" aria-hidden="true"><g></g></svg><span></span><b></b><small></small></div>').join('');
function cook() {
  const g = +$('#pork').value, k = g / 300, z = Math.sqrt(k / 1.5);
  $('#porkOut').textContent = `${g}g`; $('#pork').style.setProperty('--p', `${(g - 100) / 3.5}%`); stew.set(k / 1.5);
  [...$('#board').children].forEach((el, i) => {
    const [n, w, art] = STEW[i], sw = i === 4 && noLeek;
    el.querySelector('g').innerHTML = `<g transform="translate(0 ${(24 * (1 - z)).toFixed(1)}) scale(${(z * 1.06).toFixed(3)})"><use href="#i-${sw ? 'cabbage' : art}"/></g>`;
    el.querySelector('span').textContent = sw ? T.cabbage : n; el.querySelector('b').textContent = `${Math.max(1, Math.round(w * k))}g`; el.querySelector('small').textContent = sw ? '' : say('was', { n: w });
  });
  $('#bal').textContent = say(noLeek ? 'swap' : 'same', { a: Math.round(450 * k), b: Math.round(435 * k), n: Math.round(45 * k) });
}
$('#pork').oninput = cook;
$('#leek').onclick = (e) => { noLeek = !noLeek; e.currentTarget.setAttribute('aria-pressed', noLeek); cook(); };
cook();

/* ---------- a goal for the day, by the app's own formula ---------- */
let gymTray, aim = 0, rest_ = 0;
const near = (n, s) => Math.round(n / s) * s;
function planDay(kg) { // Mifflin-St Jeor for a man of 174 cm and 33, four training days; 7,700 kcal per kg of body weight
  const keep = (10 * kg + 6.25 * 174 - 5 * 33 + 5) * 1.6, pace = [-.005, 0, .0025][aim], even = Math.max(1500, keep + pace * kg * 7700 / 7);
  const p = near(Math.min([2, 1.6, 1.8][aim] * kg, even * .35 / 4), 5), fat = near(Math.max(.6 * kg, even * .27 / 9), 5), k = near(even + (rest_ ? -300 * 4 / 7 : 300 * 3 / 7), 10);
  return { avg: near(even, 10), gap: near(even - keep, 5), k, p, f: fat, c: near((k - p * 4 - fat * 9) / 4, 5), v: 400 };
}
function gym() {
  const kg = +$('#kg').value, G = planDay(kg), left = G.p - EATEN.p, s = Math.ceil(left / 1.03 - 1e-9);
  $('#kgOut').textContent = `${kg}kg`; $('#kg').style.setProperty('--p', `${(kg - 50) * 2}%`);
  gymTray.set(EATEN, G);
  $('#verdict').textContent = say('goal', { p: G.p, k: f(G.k) }) + (left <= 0 ? T.had : s > 100 ? say('short', { n: left - 103 }) : say('fit', { s, n: left }));
  $('#avg').textContent = say('avg', { a: f(G.avg) }) + (G.gap ? say(G.gap < 0 ? 'less' : 'moreK', { d: Math.abs(G.gap) }) : T.even);
}
$('#kg').oninput = gym;
[['#aim', (i) => { aim = i; }], ['#day', (i) => { rest_ = i; }]].forEach(([q, set]) => [...$(q).children].forEach((b, i, all) => { b.onclick = () => { set(i); all.forEach((x, j) => x.setAttribute('aria-pressed', i === j)); gym(); }; }));

let n = 5;
function boxes() {
  const m = Math.round(60 / n), r = rnd(12), veg = ['broc', 'carrot', 'zuke', 'leaf'];
  $('#prepTxt').textContent = say('prep', { n, p: f(205 / n), k: f(1794 / n) });
  $('#boxes').innerHTML = Array.from({ length: n }, (_, b) => {
    let o = '';
    for (let i = 0; i < m; i++) { const row = Math.floor(i / 4); o += use(i % 2 ? veg[(i + b) % 4] : 'curried', 46 + (i % 4) * 35 + (row % 2) * 9 - 4 + (r() - .5) * 6, 128 - row * 19 + (r() - .5) * 4, .98, (r() - .5) * 30); }
    return `<div><svg viewBox="0 0 200 170" aria-hidden="true"><ellipse cx="102" cy="156" rx="88" ry="10" fill="#6d5408" opacity=".3" filter="url(#blur2)"/><path d="M10 40L22 142Q24 156 40 156H160Q176 156 178 142L190 40z" fill="#fff" opacity=".7"/>${o}<path d="M10 40L22 142Q24 156 40 156H160Q176 156 178 142L190 40" fill="none" stroke="#fff" stroke-width="5"/><path d="M28 62L36 128" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/><rect x="2" y="22" width="196" height="24" rx="10" fill="#163387"/><rect x="2" y="18" width="196" height="22" rx="10" fill="#1f45b0"/><path d="M14 24H110" stroke="#8ea9ef" stroke-width="3.5" stroke-linecap="round"/></svg><b>${say('boxP', { p: f(205 / n) })}</b>${f(1794 / n)}kcal</div>`;
  }).join('');
  $('#boxLess').disabled = n <= 3; $('#boxMore').disabled = n >= 7;
}
$('#boxLess').onclick = () => { n = Math.max(3, n - 1); boxes(); };
$('#boxMore').onclick = () => { n = Math.min(7, n + 1); boxes(); };
boxes();

/* ---------- a week of trays and four weeks of weight ---------- */
$('#days').innerHTML = [142, 118, 145, 140, 151, 126, 140].map((p, i) => `<div>${cell(p / 140, i + 3)}<strong>${T.week[i]}</strong><span>${T.weekPot[i]}</span><b class="${p < 140 ? 'miss' : ''}">${p < 140 ? say('miss', { n: 140 - p }) : say('ok', { n: p })}</b></div>`).join('');
const KG = [71.1, 70.8, 71.3, 70.9, 70.6, 71.0, 70.7, 70.9, 70.4, 70.8, 70.6, 70.3, 70.7, 70.2, 70.6, 70.4, 70.1, 70.5, 70.3, 69.9, 70.4, 70.2, 70.0, 70.3, 69.8, 70.2, 69.9, 70.0];
const X = (i) => 46 + i * (510 / 27), Y = (v) => (71.6 - v) * 104 + 6;
$('#weight').innerHTML = `<svg viewBox="0 0 600 236" role="img" aria-label="${T.weight}">${[71.5, 71, 70.5, 70].map((v) => `<path d="M46 ${Y(v)}H560" stroke="#dce5f7" stroke-width="1.5"/><text x="36" y="${Y(v) + 5}" text-anchor="end" font-size="18" fill="#465881">${v.toFixed(1)}</text>`).join('')}${KG.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="5" fill="#a9c0ef"/>`).join('')}<path d="M${X(0)} ${Y(71)}L${X(27)} ${Y(70)}" stroke="#1f45b0" stroke-width="6" stroke-linecap="round"/><circle cx="${X(27)}" cy="${Y(70)}" r="10" fill="#fff" stroke="#1f45b0" stroke-width="5"/><text x="46" y="226" font-size="20" fill="#465881">${T.from}</text><text x="560" y="226" text-anchor="end" font-size="22" font-weight="850" fill="#1f45b0">${T.now}</text></svg>`;

/* ---------- typing what you ate: a tiny version of the app's own reader ---------- */
const FOOD = T.dict.map((d, i) => [...d, ...[[315, 6, 'rice', 210], [72.5, 6.7, 'egg', 50], [291, 29, 'tofu', 300], [84, 1, 'drop', 100], [19, 1, 'leaf', 50], [106, 23, 'chicken', 100], [105, 3, 'potato', 150]][i]]);
const li = (a, b, c) => { const el = document.createElement('li'); [a, b, c].forEach((x) => { const s = document.createElement('span'); if (x?.html) s.innerHTML = x.html; else s.textContent = x; el.append(s); }); return el; };
function find() {
  const parts = $('#fi').value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 8);
  $('#got').replaceChildren(...(parts.length ? parts.map((s) => {
    const q = FOOD.find(([name]) => s.includes(name)), rest = q && s.replace(q[0], ' '), c = q && (rest.includes(T.half) ? .5 : +(rest.match(/\d+(\.\d+)?/)?.[0] ?? 1));
    if (!q || !(c > 0 && c < 100)) return li('', say('unknown', { s: s.slice(0, 24) }), '');
    const [name, one, many, k, p, art, g] = q, unit = c > 1 ? many : one;
    return li({ html: `<svg viewBox="-28 -22 56 44" aria-hidden="true">${use(art, 0, 0, 1)}</svg>` }, { html: `${name} ${c}${unit ? (document.documentElement.lang === 'ko' ? '' : ' ') + unit : ''} <small>${say('detail', { g: f(g * c), p: f(p * c) })}</small>` }, `${f(k * c)}kcal`);
  }) : [li('', T.empty, '')]));
}
$('#ff').onsubmit = (e) => { e.preventDefault(); find(); };
find();

/* ---------- the end, and the start ---------- */
pot($('#endPot'), CURRY, { ...curryOpt, noold: 1 }).set(0);
function trays() {
  heroTray = tray($('#heroTray'), { size: sz() }); gymTray = tray($('#gymTray'), { size: sz() });
  tray($('#endTray'), { size: 'bare' }).set(GOAL, GOAL); show(cur); gym(); place(0);
}
trays(); mob.addEventListener('change', trays); addEventListener('resize', () => place(0));
document.documentElement.classList.add('ready');
if (calm) show(40);
else {
  meals = 0; show(0);
  const scoops = (i = 0) => { if (!user && i < 4) go((i + 1) * 10, 1000, () => setTimeout(scoops, 60, i + 1)); };
  const eat = (i) => { // a meal drops onto the tray
    if (user) return;
    if (i === 3) { setTimeout(scoops, 350); return; }
    const t0 = performance.now();
    (function step(n) { if (user) return; const t = clamp((n - t0) / 480, 0, 1); meals = i + (1 - (1 - t) ** 3); if (t === 1) meals = i + 1; show(0); if (t < 1) anim = requestAnimationFrame(step); else setTimeout(eat, 260, i + 1); })(t0);
  };
  document.fonts.ready.then(() => setTimeout(eat, 600, 0));
}
