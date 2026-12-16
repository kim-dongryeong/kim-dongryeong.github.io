import { CITIES, sunTimes, sunPosition, yearSeries, hhmm, duration, type City, type YearDay } from './sun';
import { SOUTH, NORTH, DMZ, ISLANDS, makeProjection, type LonLat } from './map';

// ---------- state ----------
interface State {
  a: string;
  b: string;
  y: number;
  m: number;
  d: number;
  /** minutes after midnight shown on the sun path */
  minute: number;
  /** the sun-path time follows the real clock (only while the selected date is today) */
  live: boolean;
  hover: number | null;
}

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function nowKST() {
  const k = new Date(Date.now() + 9 * 3600e3);
  return { y: k.getUTCFullYear(), m: k.getUTCMonth() + 1, d: k.getUTCDate(), minute: k.getUTCHours() * 60 + k.getUTCMinutes() };
}

const now0 = nowKST();
const state: State = { a: 'seoul', b: 'busan', y: now0.y, m: now0.m, d: now0.d, minute: now0.minute, live: true, hover: null };

// restore from the URL hash (#a=seoul&b=busan&d=2026-06-21)
(() => {
  const h = new URLSearchParams(location.hash.slice(1));
  const a = h.get('a'), b = h.get('b'), d = h.get('d');
  if (a && CITIES.some((c) => c.id === a)) state.a = a;
  if (b && CITIES.some((c) => c.id === b)) state.b = b;
  if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
    const [yy, mm, dd] = d.split('-').map(Number);
    if (yy >= 1950 && yy <= 2100 && mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
      Object.assign(state, { y: yy, m: mm, d: dd });
      if (!isToday()) { state.live = false; state.minute = 12 * 60; }
    }
  }
})();

function isToday() {
  const n = nowKST();
  return n.y === state.y && n.m === state.m && n.d === state.d;
}
function writeHash() {
  const ds = `${state.y}-${String(state.m).padStart(2, '0')}-${String(state.d).padStart(2, '0')}`;
  history.replaceState(null, '', `#a=${state.a}&b=${state.b}&d=${ds}`);
}

// ---------- helpers ----------
const city = (id: string) => CITIES.find((c) => c.id === id)!;
const cache = new Map<string, YearDay[]>();
function series(id: string, year: number) {
  const key = `${id}:${year}`;
  let s = cache.get(key);
  if (!s) {
    const c = city(id);
    s = yearSeries(year, c.lat, c.lon);
    cache.set(key, s);
  }
  return s;
}
function doyOf(y: number, m: number, d: number) {
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000);
}
function dateOfDoy(y: number, doy: number) {
  const dt = new Date(Date.UTC(y, 0, 1) + doy * 86400000);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const md = (m: number, d: number) => `${m}월 ${d}일`;
function mdw(y: number, m: number, d: number) {
  return `${y}년 ${m}월 ${d}일 (${WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]})`;
}
/** minutes → "3분 12초" (absolute) */
function minSec(min: number) {
  const s = Math.round(Math.abs(min) * 60);
  const mm = Math.floor(s / 60), ss = s % 60;
  if (!mm) return `${ss}초`;
  return ss ? `${mm}분 ${ss}초` : `${mm}분`;
}
function minRound(min: number) {
  return `${Math.round(Math.abs(min))}분`;
}
function compass(az: number) {
  const names = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
  return names[Math.round(az / 45) % 8];
}
/** 받침 유무에 따라 조사를 고른다: 서울과 / 부산와 → 부산과 */
function josa(word: string, withB: string, withoutB: string) {
  const c = word.charCodeAt(word.length - 1);
  return word + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? withB : withoutB);
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const f1 = (n: number) => n.toFixed(1);
const pts = (a: [number, number][]) => a.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ');

function el<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T;
}

// ---------- sky colour for the hero ----------
type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const SKY: [number, RGB, RGB][] = [
  [-18, hex('#05081a'), hex('#0f1433')],
  [-9, hex('#0d1230'), hex('#2b2a63')],
  [-4, hex('#1f2a6b'), hex('#a3557a')],
  [0, hex('#2f4a96'), hex('#f28f6b')],
  [5, hex('#3a68b8'), hex('#f6c38f')],
  [15, hex('#2f6fd0'), hex('#a9d4f5')],
  [60, hex('#1f63d1'), hex('#8cc6f2')],
];
function sky(elv: number) {
  const e = Math.max(-18, Math.min(60, elv));
  let i = 0;
  while (i < SKY.length - 2 && e > SKY[i + 1][0]) i++;
  const [e0, t0, b0] = SKY[i], [e1, t1, b1] = SKY[i + 1];
  const t = Math.max(0, Math.min(1, (e - e0) / (e1 - e0)));
  const mix = (a: RGB, b: RGB) => `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * t)).join(',')})`;
  return [mix(t0, t1), mix(b0, b1)];
}

// ---------- hero readout ----------
function renderReadout() {
  const c = city(state.a);
  const t = sunTimes(state.y, state.m, state.d, c.lat, c.lon);
  const prev = dateOfDoy(state.y, doyOf(state.y, state.m, state.d) - 1);
  const tp = sunTimes(prev.y, prev.m, prev.d, c.lat, c.lon);
  const dl = t.length - tp.length;
  el('ro-rise').textContent = hhmm(t.rise);
  el('ro-set').textContent = hhmm(t.set);
  el('ro-len').textContent = duration(t.length);
  el('ro-len-d').textContent = Math.abs(dl) < 1 / 120 ? '어제와 거의 같음' : `어제보다 ${minSec(dl)} ${dl > 0 ? '길어짐' : '짧아짐'}`;
  el('ro-noon').textContent = hhmm(t.noon);
  el('ro-alt').textContent = `남중 고도 ${t.noonElevation.toFixed(1)}°`;
  el('ro-place').textContent = `${c.name} · 북위 ${c.lat.toFixed(2)}° 동경 ${c.lon.toFixed(2)}°`;
  el('ro-date').textContent = mdw(state.y, state.m, state.d);
  (el<HTMLInputElement>('date')).value = `${state.y}-${String(state.m).padStart(2, '0')}-${String(state.d).padStart(2, '0')}`;
  el('today-btn').toggleAttribute('disabled', isToday());
  document.querySelectorAll<HTMLButtonElement>('#city-chips button').forEach((b) => {
    b.setAttribute('aria-checked', String(b.dataset.id === state.a));
    b.tabIndex = b.dataset.id === state.a ? 0 : -1;
  });
}

// ---------- sun path ----------
function renderSunPath() {
  const host = el('sunpath');
  const W = host.clientWidth || 600;
  const H = Math.round(Math.min(300, Math.max(210, W * 0.42)));
  const ml = 8, mr = 8, mt = 14, mb = 30;
  const azMin = 40, azMax = 320, elMin = -12, elMax = 82;
  const x = (az: number) => ml + ((az - azMin) / (azMax - azMin)) * (W - ml - mr);
  const y = (e: number) => mt + ((elMax - e) / (elMax - elMin)) * (H - mt - mb);
  const c = city(state.a);
  const curve = (yy: number, mm: number, dd: number) => {
    const out: [number, number][][] = [[]];
    for (let t = 0; t <= 1440; t += 4) {
      const p = sunPosition(yy, mm, dd, t, c.lat, c.lon);
      if (p.elevation < elMin || p.azimuth < azMin || p.azimuth > azMax) {
        if (out[out.length - 1].length) out.push([]);
        continue;
      }
      out[out.length - 1].push([x(p.azimuth), y(p.elevation)]);
    }
    return out.filter((s) => s.length > 1).map((s) => `<polyline points="${pts(s)}"/>`).join('');
  };
  const pos = sunPosition(state.y, state.m, state.d, state.minute, c.lat, c.lon);
  const [top, bottom] = sky(pos.elevation);
  const hero = el('hero');
  hero.style.setProperty('--sky-top', top);
  hero.style.setProperty('--sky-bottom', bottom);
  hero.dataset.night = String(pos.elevation < -4);

  const ticks = [
    [45, '북동'], [90, '동'], [135, '남동'], [180, '남'], [225, '남서'], [270, '서'], [315, '북서'],
  ] as const;
  const elTicks = [0, 20, 40, 60, 80];
  const sx = x(pos.azimuth), sy = y(pos.elevation);
  const visible = pos.azimuth >= azMin && pos.azimuth <= azMax && pos.elevation >= elMin;
  const up = pos.elevation > -0.833;
  host.innerHTML = `
  <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="sp-title sp-desc">
    <title id="sp-title">${esc(c.name)}의 ${state.m}월 ${state.d}일 태양 경로</title>
    <desc id="sp-desc">가로축은 방위(동쪽에서 남쪽을 거쳐 서쪽), 세로축은 지평선 위 고도. ${hhmm(state.minute)} 현재 태양 고도 ${pos.elevation.toFixed(1)}도, 방위 ${pos.azimuth.toFixed(0)}도.</desc>
    <defs>
      <radialGradient id="sunglow"><stop offset="0" stop-color="#fff7d6"/><stop offset=".35" stop-color="#ffd166" stop-opacity=".9"/><stop offset="1" stop-color="#ffb703" stop-opacity="0"/></radialGradient>
      <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1020" stop-opacity=".55"/><stop offset="1" stop-color="#0b1020" stop-opacity=".85"/></linearGradient>
    </defs>
    ${elTicks.map((e) => `<line class="sp-grid" x1="${ml}" x2="${W - mr}" y1="${f1(y(e))}" y2="${f1(y(e))}"/>${e ? `<text class="sp-lbl" x="${ml + 4}" y="${f1(y(e) - 4)}">${e}°</text>` : ''}`).join('')}
    ${ticks.map(([a]) => `<line class="sp-grid v" x1="${f1(x(a))}" x2="${f1(x(a))}" y1="${mt}" y2="${f1(y(0))}"/>`).join('')}
    <g class="sp-ref">${curve(state.y, 6, 21)}</g>
    <g class="sp-ref">${curve(state.y, 12, 22)}</g>
    <text class="sp-lbl ref" x="${f1(x(180) + 6)}" y="${f1(y(sunTimes(state.y, 6, 21, c.lat, c.lon).noonElevation) - 6)}">하지</text>
    <text class="sp-lbl ref" x="${f1(x(180) + 6)}" y="${f1(y(sunTimes(state.y, 12, 22, c.lat, c.lon).noonElevation) - 6)}">동지</text>
    <g class="sp-today">${curve(state.y, state.m, state.d)}</g>
    <rect x="0" y="${f1(y(0))}" width="${W}" height="${f1(H - y(0))}" fill="url(#ground)"/>
    <line class="sp-horizon" x1="0" x2="${W}" y1="${f1(y(0))}" y2="${f1(y(0))}"/>
    ${ticks.map(([a, n]) => `<text class="sp-dir${a === 180 ? ' s' : ''}" x="${f1(x(a))}" y="${H - 9}" text-anchor="middle">${n}</text>`).join('')}
    ${visible ? `<g class="sp-sun${up ? '' : ' down'}" transform="translate(${f1(sx)},${f1(sy)})"><circle r="26" fill="url(#sunglow)"/><circle r="8" class="core"/></g>` : ''}
  </svg>`;
  el('sp-time').textContent = hhmm(state.minute);
  el('sp-info').textContent = up
    ? `고도 ${pos.elevation.toFixed(1)}° · ${compass(pos.azimuth)}쪽 (방위 ${pos.azimuth.toFixed(0)}°)`
    : pos.elevation > -6
      ? `해가 지평선 아래 ${Math.abs(pos.elevation).toFixed(1)}° — 시민 박명 (아직 밝음)`
      : `해가 지평선 아래 ${Math.abs(pos.elevation).toFixed(1)}° — 밤`;
  const slider = el<HTMLInputElement>('sp-slider');
  slider.value = String(state.minute);
  slider.setAttribute('aria-valuetext', `${hhmm(state.minute)}, ${el('sp-info').textContent}`);
  el('sp-live').hidden = !(state.live && isToday());
}

// ---------- map ----------
function renderMap() {
  const host = el('map');
  const W = Math.min(host.clientWidth || 420, 520);
  const pr = makeProjection(W);
  const path = (a: LonLat[]) => 'M' + a.map((p) => pr.p(p).map(f1).join(',')).join('L') + 'Z';
  const line = (a: LonLat[]) => 'M' + a.map((p) => pr.p(p).map(f1).join(',')).join('L');
  const rises = CITIES.map((c) => sunTimes(state.y, state.m, state.d, c.lat, c.lon).rise);
  const rMin = Math.min(...rises), rMax = Math.max(...rises);
  const meridians = [125, 127, 129, 131];
  const labelSide: Record<string, 'l' | 'r'> = { incheon: 'l', baengnyeong: 'r', mokpo: 'l', gwangju: 'r', seoul: 'r', chuncheon: 'r', gangneung: 'r', ulleung: 'l', daejeon: 'r', daegu: 'r', busan: 'r', jeju: 'r' };
  host.innerHTML = `
  <svg width="${W}" height="${f1(pr.height)}" viewBox="0 0 ${W} ${f1(pr.height)}" role="group" aria-label="한반도 남부 개략도. 도시를 눌러 선택합니다.">
    <rect width="100%" height="100%" class="sea"/>
    ${meridians.map((lon) => { const [mx] = pr.p([lon, 0]); return `<line class="mer" x1="${f1(mx)}" x2="${f1(mx)}" y1="0" y2="${f1(pr.height)}"/><text class="mer-l" x="${f1(mx + 4)}" y="${f1(pr.height - 8)}">${lon}°E</text>`; }).join('')}
    <path class="land north" d="${path(NORTH)}"/>
    <path class="land" d="${path(SOUTH)}"/>
    ${ISLANDS.map((i) => { const [cx, cy] = pr.p(i.c); return `<ellipse class="land" cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(i.rx * pr.k * pr.scale)}" ry="${f1(i.ry * pr.scale)}"/>`; }).join('')}
    <path class="dmz" d="${line(DMZ)}"/>
    ${CITIES.map((c, i) => {
      const [cx, cy] = pr.p([c.lon, c.lat]);
      const t = rMax > rMin ? (rises[i] - rMin) / (rMax - rMin) : 0;
      const sel = c.id === state.a ? ' a' : c.id === state.b ? ' b' : '';
      const side = labelSide[c.id] ?? 'r';
      const tx = side === 'r' ? cx + 10 : cx - 10;
      const anchor = side === 'r' ? 'start' : 'end';
      return `<g class="city${sel}" data-id="${c.id}" tabindex="0" role="button" aria-pressed="${c.id === state.a}" aria-label="${c.name}, 일출 ${hhmm(rises[i])}">
        <circle class="hit" cx="${f1(cx)}" cy="${f1(cy)}" r="16"/>
        <circle class="dot" cx="${f1(cx)}" cy="${f1(cy)}" r="${c.id === state.a ? 7 : 5.5}" style="--t:${t.toFixed(3)}"/>
        <text x="${f1(tx)}" y="${f1(cy - 1)}" text-anchor="${anchor}" class="nm">${c.name}</text>
        <text x="${f1(tx)}" y="${f1(cy + 11)}" text-anchor="${anchor}" class="tm">${hhmm(rises[i])}</text>
      </g>`;
    }).join('')}
  </svg>`;
  const first = CITIES[rises.indexOf(rMin)], last = CITIES[rises.indexOf(rMax)];
  el('map-cap').innerHTML = `${md(state.m, state.d)} 일출이 가장 이른 곳은 <b>${first.name}</b>(${hhmm(rMin)}), 가장 늦은 곳은 <b>${last.name}</b>(${hhmm(rMax)})입니다. 점이 밝을수록 해가 일찍 뜹니다.`;
}

// ---------- year chart ----------
const MONTHS = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
interface Frame { x: (doy: number) => number; ml: number; W: number; n: number }
let yearFrame: Frame | null = null;

function renderYear() {
  const host = el('year');
  const W = host.clientWidth || 800;
  const narrow = W < 560;
  const H = narrow ? 300 : 380;
  const ml = 40, mr = 10, mt = 12, mb = 26;
  const A = series(state.a, state.y), B = series(state.b, state.y);
  const n = A.length;
  const t0 = 3 * 60, t1 = 22 * 60;
  const x = (doy: number) => ml + ((doy + 0.5) / n) * (W - ml - mr);
  const y = (min: number) => mt + ((min - t0) / (t1 - t0)) * (H - mt - mb);
  yearFrame = { x, ml, W: W - ml - mr, n };
  const band = (top: (d: YearDay) => number, bot: (d: YearDay) => number) =>
    pts([...A.map((d) => [x(d.doy), y(top(d))] as [number, number]), ...[...A].reverse().map((d) => [x(d.doy), y(bot(d))] as [number, number])]);
  const lineOf = (S: YearDay[], f: (d: YearDay) => number) => pts(S.map((d) => [x(d.doy), y(f(d))]));
  const monthStarts = Array.from({ length: 12 }, (_, i) => doyOf(state.y, i + 1, 1));
  const hours = [4, 6, 8, 10, 12, 14, 16, 18, 20];
  const sel = doyOf(state.y, state.m, state.d);
  const sameCity = state.a === state.b;
  const longest = A.reduce((p, c) => (c.sun.length > p.sun.length ? c : p));
  const shortest = A.reduce((p, c) => (c.sun.length < p.sun.length ? c : p));
  host.innerHTML = `
  <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="yr-t yr-d">
    <title id="yr-t">${esc(city(state.a).name)} ${state.y}년 일출·일몰 시각</title>
    <desc id="yr-d">가로축은 날짜, 세로축은 하루 중 시각. 노란 띠가 낮, 보라 띠가 시민 박명입니다. 가장 긴 낮은 ${md(longest.m, longest.d)} ${duration(longest.sun.length)}, 가장 짧은 낮은 ${md(shortest.m, shortest.d)} ${duration(shortest.sun.length)}.</desc>
    <defs>
      <linearGradient id="dayfill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffd27a"/><stop offset=".5" stop-color="#fff1c9"/><stop offset="1" stop-color="#ffb36b"/>
      </linearGradient>
      <clipPath id="yr-clip"><rect x="${ml}" y="${mt}" width="${W - ml - mr}" height="${H - mt - mb}" rx="8"/></clipPath>
    </defs>
    <g clip-path="url(#yr-clip)">
      <rect x="${ml}" y="${mt}" width="${W - ml - mr}" height="${H - mt - mb}" class="yr-night"/>
      <polygon class="yr-civil" points="${band((d) => d.civilRise, (d) => d.civilSet)}"/>
      <polygon class="yr-day" points="${band((d) => d.sun.rise, (d) => d.sun.set)}"/>
      ${hours.map((h) => `<line class="yr-grid" x1="${ml}" x2="${W - mr}" y1="${f1(y(h * 60))}" y2="${f1(y(h * 60))}"/>`).join('')}
      ${monthStarts.slice(1).map((d) => `<line class="yr-grid v" x1="${f1(x(d) - 0.5 * (W - ml - mr) / n)}" x2="${f1(x(d) - 0.5 * (W - ml - mr) / n)}" y1="${mt}" y2="${H - mb}"/>`).join('')}
      <polyline class="yr-noon" points="${lineOf(A, (d) => d.sun.noon)}"/>
      <polyline class="yr-edge" points="${lineOf(A, (d) => d.sun.rise)}"/>
      <polyline class="yr-edge" points="${lineOf(A, (d) => d.sun.set)}"/>
      ${sameCity ? '' : `<polyline class="yr-b" points="${lineOf(B, (d) => d.sun.rise)}"/><polyline class="yr-b" points="${lineOf(B, (d) => d.sun.set)}"/>`}
      <line class="yr-sel" x1="${f1(x(sel))}" x2="${f1(x(sel))}" y1="${mt}" y2="${H - mb}"/>
      <line class="yr-hover" id="yr-hover" x1="0" x2="0" y1="${mt}" y2="${H - mb}" visibility="hidden"/>
    </g>
    ${hours.map((h) => `<text class="ax" x="${ml - 6}" y="${f1(y(h * 60) + 4)}" text-anchor="end">${h}시</text>`).join('')}
    ${monthStarts.map((d, i) => (narrow && i % 2 ? '' : `<text class="ax" x="${f1(x(d + 14))}" y="${H - 8}" text-anchor="middle">${MONTHS[i]}</text>`)).join('')}
    <text class="yr-note" x="${f1(x(longest.doy))}" y="${f1(y(longest.sun.rise) - 6)}" text-anchor="middle">하지 무렵 ${duration(longest.sun.length)}</text>
    <text class="yr-note" x="${f1(Math.min(x(shortest.doy), W - mr - 70))}" y="${f1(y(shortest.sun.rise) - 6)}" text-anchor="middle">동지 ${duration(shortest.sun.length)}</text>
    <text class="yr-note dim" x="${f1(x(sel) + 4)}" y="${f1(y(12 * 60) + 18)}">${state.m}/${state.d}</text>
    <rect id="yr-hit" x="${ml}" y="${mt}" width="${W - ml - mr}" height="${H - mt - mb}" fill="transparent" tabindex="0" role="slider"
      aria-label="날짜 탐색: 좌우 화살표로 하루씩, Page Up/Down으로 한 달씩 이동" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${sel + 1}" aria-valuetext="${md(state.m, state.d)}"/>
  </svg>`;
  el('lg-b').hidden = sameCity;
  el('lg-b-name').textContent = city(state.b).name;
  el('lg-a-name').textContent = city(state.a).name;
  renderLength();
}

function renderLength() {
  const host = el('lenchart');
  const W = host.clientWidth || 800;
  const H = W < 560 ? 170 : 200;
  const ml = 40, mr = 10, mt = 10, mb = 22;
  const A = series(state.a, state.y), B = series(state.b, state.y);
  const n = A.length;
  const all = [...A, ...B].map((d) => d.sun.length);
  const lo = Math.floor(Math.min(...all) / 60), hi = Math.ceil(Math.max(...all) / 60);
  const x = (doy: number) => ml + ((doy + 0.5) / n) * (W - ml - mr);
  const y = (min: number) => mt + ((hi * 60 - min) / ((hi - lo) * 60)) * (H - mt - mb);
  const sameCity = state.a === state.b;
  const area = pts([[x(0), y(lo * 60)], ...A.map((d) => [x(d.doy), y(d.sun.length)] as [number, number]), [x(n - 1), y(lo * 60)]]);
  const hrs: number[] = [];
  for (let h = lo; h <= hi; h++) hrs.push(h);
  const sel = doyOf(state.y, state.m, state.d);
  host.innerHTML = `
  <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${sameCity ? esc(city(state.a).name) : `${esc(josa(city(state.a).name, '과', '와'))} ${esc(city(state.b).name)}`}의 낮 길이 변화">
    <defs><linearGradient id="lenfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f59e0b" stop-opacity=".35"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/></linearGradient></defs>
    ${hrs.map((h) => `<line class="ln-grid${h === 12 ? ' twelve' : ''}" x1="${ml}" x2="${W - mr}" y1="${f1(y(h * 60))}" y2="${f1(y(h * 60))}"/><text class="ax" x="${ml - 6}" y="${f1(y(h * 60) + 4)}" text-anchor="end">${h}h</text>`).join('')}
    <polygon points="${area}" fill="url(#lenfill)"/>
    <polyline class="ln-a" points="${pts(A.map((d) => [x(d.doy), y(d.sun.length)]))}"/>
    ${sameCity ? '' : `<polyline class="ln-b" points="${pts(B.map((d) => [x(d.doy), y(d.sun.length)]))}"/>`}
    <line class="yr-sel dark" x1="${f1(x(sel))}" x2="${f1(x(sel))}" y1="${mt}" y2="${H - mb}"/>
    <line class="yr-hover dark" id="ln-hover" x1="0" x2="0" y1="${mt}" y2="${H - mb}" visibility="hidden"/>
    <text class="ax" x="${W - mr}" y="${f1(y(12 * 60) - 5)}" text-anchor="end">12시간 (낮과 밤이 같은 선)</text>
  </svg>`;
}

function showHover(doy: number | null, clientX?: number) {
  state.hover = doy;
  const tip = el('yr-tip');
  const hl = document.getElementById('yr-hover');
  const ll = document.getElementById('ln-hover');
  if (doy === null || !yearFrame) {
    tip.hidden = true;
    hl?.setAttribute('visibility', 'hidden');
    ll?.setAttribute('visibility', 'hidden');
    return;
  }
  const A = series(state.a, state.y)[doy], B = series(state.b, state.y)[doy];
  const xx = yearFrame.x(doy);
  for (const l of [hl, ll]) {
    if (!l) continue;
    l.setAttribute('x1', f1(xx));
    l.setAttribute('x2', f1(xx));
    l.setAttribute('visibility', 'visible');
  }
  const ca = city(state.a), cb = city(state.b);
  const same = state.a === state.b;
  tip.innerHTML = `<div class="tip-date">${md(A.m, A.d)}</div>
    <table><thead><tr><th></th><th><i class="sw a"></i>${ca.name}</th>${same ? '' : `<th><i class="sw b"></i>${cb.name}</th>`}</tr></thead>
    <tbody>
    <tr><th>일출</th><td>${hhmm(A.sun.rise)}</td>${same ? '' : `<td>${hhmm(B.sun.rise)}</td>`}</tr>
    <tr><th>일몰</th><td>${hhmm(A.sun.set)}</td>${same ? '' : `<td>${hhmm(B.sun.set)}</td>`}</tr>
    <tr><th>낮</th><td>${duration(A.sun.length)}</td>${same ? '' : `<td>${duration(B.sun.length)}</td>`}</tr>
    </tbody></table>`;
  tip.hidden = false;
  const wrap = el('year-wrap').getBoundingClientRect();
  const px = clientX !== undefined ? clientX - wrap.left : xx;
  const tw = tip.offsetWidth;
  const left = px + 16 + tw > wrap.width ? px - 16 - tw : px + 16;
  tip.style.transform = `translate(${Math.max(0, left)}px, 8px)`;
}

// ---------- insights ----------
function renderInsights() {
  const c = city(state.a);
  const S = series(state.a, state.y);
  const longest = S.reduce((p, q) => (q.sun.length > p.sun.length ? q : p));
  const shortest = S.reduce((p, q) => (q.sun.length < p.sun.length ? q : p));
  const earlyRise = S.reduce((p, q) => (q.sun.rise < p.sun.rise ? q : p));
  const lateSet = S.reduce((p, q) => (q.sun.set > p.sun.set ? q : p));
  const lateRise = S.reduce((p, q) => (q.sun.rise > p.sun.rise ? q : p));
  const earlySet = S.reduce((p, q) => (q.sun.set < p.sun.set ? q : p));
  // biggest daily change in day length (spring) and the change at the solstice
  let gain = { v: -Infinity, i: 0 }, loss = { v: Infinity, i: 0 };
  for (let i = 1; i < S.length; i++) {
    const dlen = S[i].sun.length - S[i - 1].sun.length;
    if (dlen > gain.v) gain = { v: dlen, i };
    if (dlen < loss.v) loss = { v: dlen, i };
  }
  const nearSol = S[longest.doy + 1] ? S[longest.doy + 1].sun.length - longest.sun.length : 0;
  const g = S[gain.i], l = S[loss.i];
  // east vs west
  const west = city('baengnyeong'), east = city('ulleung');
  const sw = sunTimes(state.y, state.m, state.d, west.lat, west.lon);
  const se = sunTimes(state.y, state.m, state.d, east.lat, east.lon);
  const seoul = city('seoul');
  const tSeoul = sunTimes(state.y, state.m, state.d, seoul.lat, seoul.lon);
  const tA = sunTimes(state.y, state.m, state.d, c.lat, c.lon);
  // A vs B across the year
  const B = series(state.b, state.y), cb = city(state.b);
  const juneDiff = B[longest.doy].sun.length - longest.sun.length;
  const decDiff = B[shortest.doy].sun.length - shortest.sun.length;
  const cards: { k: string; h: string; p: string }[] = [
    {
      k: '가장 긴 낮과 가장 짧은 낮',
      h: `${duration(longest.sun.length - shortest.sun.length)} 차이`,
      p: `${c.name}에서 낮이 가장 긴 날은 ${md(longest.m, longest.d)}로 ${duration(longest.sun.length)}(${hhmm(longest.sun.rise)}–${hhmm(longest.sun.set)}), 가장 짧은 날은 ${md(shortest.m, shortest.d)}로 ${duration(shortest.sun.length)}(${hhmm(shortest.sun.rise)}–${hhmm(shortest.sun.set)})입니다.`,
    },
    {
      k: '춘분 무렵의 속도',
      h: `하루 ${minSec(gain.v)}씩`,
      p: `낮 길이는 춘분 무렵(${md(g.m, g.d)} 전후)에 가장 빨리 늘어 하루에 ${minSec(gain.v)}씩 길어지고, 추분 무렵(${md(l.m, l.d)} 전후)에는 하루 ${minSec(loss.v)}씩 짧아집니다. 반면 하지 바로 다음 날의 변화는 ${minSec(nearSol)}에 불과합니다.`,
    },
    {
      k: '하지가 가장 이른 일출은 아니다',
      h: `${md(earlyRise.m, earlyRise.d)} · ${md(lateSet.m, lateSet.d)}`,
      p: `가장 이른 일출은 하지보다 앞선 ${md(earlyRise.m, earlyRise.d)}(${hhmm(earlyRise.sun.rise)}), 가장 늦은 일몰은 하지 뒤인 ${md(lateSet.m, lateSet.d)}(${hhmm(lateSet.sun.set)})입니다. 겨울도 마찬가지로 가장 이른 일몰은 ${md(earlySet.m, earlySet.d)}, 가장 늦은 일출은 ${md(lateRise.m, lateRise.d)}입니다. 지구 궤도가 타원이고 자전축이 기울어 생기는 균시차 때문에 해가 정남쪽에 오는 시각 자체가 1년 동안 30분 가까운 폭으로 앞뒤로 움직이기 때문입니다.`,
    },
    {
      k: '동쪽과 서쪽의 시차',
      h: `${minRound(sw.rise - se.rise)} 늦게`,
      p: `같은 ${md(state.m, state.d)}에 서쪽 끝 백령도(동경 ${west.lon.toFixed(1)}°)의 해는 동쪽 울릉도(동경 ${east.lon.toFixed(1)}°)보다 ${minRound(sw.rise - se.rise)} 늦게 뜹니다(${hhmm(sw.rise)} 대 ${hhmm(se.rise)}). 경도 1°마다 해가 4분씩 늦어집니다. 같은 시간대를 쓰는 나라 안에서도 이만큼 차이가 납니다.`,
    },
    {
      k: '한국의 정오는 12시가 아니다',
      h: `${c.name} 남중 ${hhmm(tA.noon)}`,
      p: `한국 표준시는 동경 135°(일본 아카시 부근)를 기준으로 하지만 한반도는 그보다 서쪽에 있습니다. 그래서 해가 정남쪽에 오는 시각이 ${state.m}월 ${state.d}일 ${c.name}에서는 ${hhmm(tA.noon)}${c.id === 'seoul' ? '' : `, 서울에서는 ${hhmm(tSeoul.noon)}`}입니다. 해 기준으로 보면 우리는 늘 30분 남짓 앞당겨 살고 있습니다.`,
    },
    state.a === state.b
      ? {
          k: '두 도시 비교',
          h: '비교할 도시를 골라 보세요',
          p: '위의 “비교할 도시”에서 다른 도시를 고르면 위도 차이가 계절마다 낮 길이를 어떻게 바꾸는지 여기에 정리됩니다.',
        }
      : {
          k: `${josa(c.name, '과', '와')} ${cb.name}`,
          h: `여름 ${juneDiff >= 0 ? '+' : '−'}${minRound(juneDiff)} · 겨울 ${decDiff >= 0 ? '+' : '−'}${minRound(decDiff)}`,
          p: `하지에 ${cb.name}의 낮은 ${c.name}보다 ${minRound(juneDiff)} ${juneDiff >= 0 ? '길고' : '짧고'}, 동지에는 ${minRound(decDiff)} ${decDiff >= 0 ? '깁니다' : '짧습니다'}. ${Math.abs(cb.lat - c.lat) < 0.3 ? '두 도시의 위도가 비슷해 낮 길이는 거의 같고, 차이는 대부분 경도에서 오는 일출·일몰 시각의 평행 이동입니다.' : `${josa(cb.lat > c.lat ? cb.name : c.name, '이', '가')} 더 북쪽(위도 차 ${Math.abs(cb.lat - c.lat).toFixed(1)}°)이라 여름 낮은 더 길고 겨울 낮은 더 짧습니다.`}`,
        },
  ];
  el('insights').innerHTML = cards
    .map((cd) => `<article class="ins"><p class="ins-k">${cd.k}</p><h3>${cd.h}</h3><p>${cd.p}</p></article>`)
    .join('');
}

// ---------- comparison table ----------
function renderCompare() {
  const ca = city(state.a), cb = city(state.b);
  const ta = sunTimes(state.y, state.m, state.d, ca.lat, ca.lon);
  const tb = sunTimes(state.y, state.m, state.d, cb.lat, cb.lon);
  const diff = (a: number, b: number) => {
    const v = Math.round(b - a);
    if (v === 0) return '<span class="eq">같음</span>';
    return `<span class="${v > 0 ? 'later' : 'earlier'}">${v > 0 ? '+' : '−'}${Math.abs(v)}분</span>`;
  };
  const sel = el<HTMLSelectElement>('city-b');
  sel.value = state.b;
  el('cmp').innerHTML = `
  <table class="cmp">
    <caption>${mdw(state.y, state.m, state.d)} 기준. 차이는 ${cb.name} − ${ca.name}.</caption>
    <thead><tr><th scope="col"></th><th scope="col"><i class="sw a"></i>${ca.name}</th><th scope="col"><i class="sw b"></i>${cb.name}</th><th scope="col">차이</th></tr></thead>
    <tbody>
      <tr><th scope="row">일출</th><td>${hhmm(ta.rise)}</td><td>${hhmm(tb.rise)}</td><td>${diff(ta.rise, tb.rise)}</td></tr>
      <tr><th scope="row">일몰</th><td>${hhmm(ta.set)}</td><td>${hhmm(tb.set)}</td><td>${diff(ta.set, tb.set)}</td></tr>
      <tr><th scope="row">남중</th><td>${hhmm(ta.noon)}</td><td>${hhmm(tb.noon)}</td><td>${diff(ta.noon, tb.noon)}</td></tr>
      <tr><th scope="row">낮 길이</th><td>${duration(ta.length)}</td><td>${duration(tb.length)}</td><td>${diff(ta.length, tb.length)}</td></tr>
      <tr><th scope="row">남중 고도</th><td>${ta.noonElevation.toFixed(1)}°</td><td>${tb.noonElevation.toFixed(1)}°</td><td>${(tb.noonElevation - ta.noonElevation >= 0 ? '+' : '−') + Math.abs(tb.noonElevation - ta.noonElevation).toFixed(1)}°</td></tr>
      <tr><th scope="row">위치</th><td>${ca.lat.toFixed(2)}°N<br>${ca.lon.toFixed(2)}°E</td><td>${cb.lat.toFixed(2)}°N<br>${cb.lon.toFixed(2)}°E</td><td></td></tr>
    </tbody>
  </table>`;
}

// ---------- orchestration ----------
function renderAll() {
  renderReadout();
  renderSunPath();
  renderMap();
  renderYear();
  renderInsights();
  renderCompare();
  writeHash();
}

function setDate(y: number, m: number, d: number) {
  Object.assign(state, { y, m, d });
  if (isToday()) { state.live = true; state.minute = nowKST().minute; }
  else if (state.live) { state.live = false; }
  renderAll();
}
function shiftDays(n: number) {
  const dt = new Date(Date.UTC(state.y, state.m - 1, state.d) + n * 86400000);
  setDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}
function setCityA(id: string) {
  if (id === state.a) return;
  state.a = id;
  renderAll();
}

export function init() {
  // city chips
  const chips = el('city-chips');
  chips.innerHTML = CITIES.map((c) => `<button type="button" role="radio" data-id="${c.id}" aria-checked="false">${c.name}</button>`).join('');
  chips.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (b?.dataset.id) setCityA(b.dataset.id);
  });
  chips.addEventListener('keydown', (e) => {
    const i = CITIES.findIndex((c) => c.id === state.a);
    let j = i;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % CITIES.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + CITIES.length) % CITIES.length;
    else return;
    e.preventDefault();
    setCityA(CITIES[j].id);
    (chips.querySelector(`[data-id="${CITIES[j].id}"]`) as HTMLButtonElement)?.focus();
  });
  // compare select
  const selB = el<HTMLSelectElement>('city-b');
  selB.innerHTML = CITIES.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
  selB.addEventListener('change', () => { state.b = selB.value; renderAll(); });
  el('swap').addEventListener('click', () => { [state.a, state.b] = [state.b, state.a]; renderAll(); });
  // date
  el<HTMLInputElement>('date').addEventListener('change', (e) => {
    const v = (e.target as HTMLInputElement).value;
    if (!v) return;
    const [yy, mm, dd] = v.split('-').map(Number);
    if (yy < 1950 || yy > 2100) return;
    setDate(yy, mm, dd);
  });
  el('prev-day').addEventListener('click', () => shiftDays(-1));
  el('next-day').addEventListener('click', () => shiftDays(1));
  el('today-btn').addEventListener('click', () => { const n = nowKST(); setDate(n.y, n.m, n.d); });
  document.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach((b) =>
    b.addEventListener('click', () => {
      const [mm, dd] = b.dataset.jump!.split('-').map(Number);
      setDate(state.y, mm, dd);
    }),
  );
  // map
  const map = el('map');
  map.addEventListener('click', (e) => {
    const g = (e.target as Element).closest('.city') as SVGGElement | null;
    if (g?.dataset.id) setCityA(g.dataset.id);
  });
  map.addEventListener('keydown', (e) => {
    const g = (e.target as Element).closest('.city') as SVGGElement | null;
    if (g?.dataset.id && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      const id = g.dataset.id;
      setCityA(id);
      (map.querySelector(`.city[data-id="${id}"]`) as SVGGElement | null)?.focus();
    }
  });
  // sun path slider + play
  const slider = el<HTMLInputElement>('sp-slider');
  slider.addEventListener('input', () => {
    state.minute = Number(slider.value);
    state.live = false;
    stopPlay();
    renderSunPath();
  });
  let raf = 0;
  const playBtn = el<HTMLButtonElement>('sp-play');
  function stopPlay() {
    cancelAnimationFrame(raf);
    raf = 0;
    playBtn.setAttribute('aria-pressed', 'false');
    playBtn.querySelector('span')!.textContent = '하루 재생';
  }
  playBtn.addEventListener('click', () => {
    if (raf) return stopPlay();
    state.live = false;
    playBtn.setAttribute('aria-pressed', 'true');
    playBtn.querySelector('span')!.textContent = '멈춤';
    if (reduceMotion) {
      // step by hours instead of a continuous animation
      state.minute = (Math.floor(state.minute / 60) + 1) * 60 % 1440;
      renderSunPath();
      return stopPlay();
    }
    let last = performance.now();
    const step = (t: number) => {
      const dt = Math.min(64, t - last);
      last = t;
      state.minute = (state.minute + dt * 0.09) % 1440; // a whole day in about 16 seconds
      renderSunPath();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  });
  el('sp-live-btn').addEventListener('click', () => {
    const n = nowKST();
    stopPlay();
    if (!isToday()) setDate(n.y, n.m, n.d);
    state.live = true;
    state.minute = n.minute;
    renderSunPath();
  });
  // year chart interactions
  const wrap = el('year-wrap');
  const doyFromX = (clientX: number) => {
    if (!yearFrame) return null;
    const r = el('year').getBoundingClientRect();
    const px = clientX - r.left - yearFrame.ml;
    if (px < 0 || px > yearFrame.W) return null;
    return Math.max(0, Math.min(yearFrame.n - 1, Math.floor((px / yearFrame.W) * yearFrame.n)));
  };
  wrap.addEventListener('pointermove', (e) => showHover(doyFromX(e.clientX), e.clientX));
  wrap.addEventListener('pointerleave', () => showHover(null));
  wrap.addEventListener('click', (e) => {
    const d = doyFromX(e.clientX);
    if (d === null) return;
    const dt = dateOfDoy(state.y, d);
    setDate(dt.y, dt.m, dt.d);
    showHover(d, e.clientX);
  });
  wrap.addEventListener('keydown', (e) => {
    if ((e.target as Element).id !== 'yr-hit') return;
    const steps: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 1, ArrowDown: -1, PageUp: 30, PageDown: -30 };
    if (!(e.key in steps)) return;
    e.preventDefault();
    shiftDays(steps[e.key]);
    document.getElementById('yr-hit')?.focus();
    showHover(doyOf(state.y, state.m, state.d));
  });
  wrap.addEventListener('focusout', () => showHover(null));
  // live clock
  setInterval(() => {
    if (state.live && isToday() && !raf) {
      state.minute = nowKST().minute;
      renderSunPath();
    }
  }, 30_000);
  // re-layout on resize
  let rt = 0, lastW = document.body.clientWidth;
  new ResizeObserver(() => {
    const w = document.body.clientWidth;
    if (w === lastW) return;
    lastW = w;
    cancelAnimationFrame(rt);
    rt = requestAnimationFrame(() => { renderSunPath(); renderMap(); renderYear(); });
  }).observe(document.body);
  renderAll();
  document.documentElement.classList.add('ready');
}
