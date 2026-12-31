// What moves on the Joule page besides the landscape.
import type { Mark, Point } from './scene';
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as unknown as T[];
const T = JSON.parse($('#words').textContent!), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- the battery in the menu bar, in the page's own bar and in the picture of one ----
const shown = [true, false, true, false];
let state: { pct: number; w: number; chg: boolean } = { pct: 100, w: 5, chg: false }, written = '';
function chip() {
  const { pct, w, chg } = state, min = Math.round((chg ? 100 - pct : pct) / 100 * 48.8 / Math.max(2, w) * 60);
  const parts = [`${Math.round(pct)}%`, `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`, `${w.toFixed(w < 10 ? 1 : 0)}<small>W</small>`, '32°'].filter((_, i) => shown[i]).join(' ');
  const key = parts + chg; if (key === written) return; written = key;
  for (const c of $$('.chip')) { $('.chip-text', c).innerHTML = parts; $('.chip-fill', c).setAttribute('width', String(Math.max(1.5, 21.3 * pct / 100))); c.classList.toggle('chg', chg); c.classList.toggle('low', pct <= 20 && !chg); }
}

// ---- the landscape ----
const stage = $('#stage'), canvas = $<HTMLCanvasElement>('canvas', stage), marksEl = $('.marks'), card = $('.card'), cap = $('.cap'), pause = $('.pause'), tabs = $$<HTMLButtonElement>('.tabs button');
const names: Record<string, string> = { b0: T.film.badMarks[0], b1: T.film.badMarks[1] };
T.film.dayMarks.forEach((x: string, i: number) => (names[`d${i}`] = x)); T.film.hours.forEach((x: string, i: number) => (names[`h${i}`] = x));
const nodes = new Map<string, HTMLElement>();
for (const id in names) { const n = document.createElement('span'); n.className = id[0] === 'h' ? 'hour' : `mark ${id}`; n.append(names[id]); marksEl.append(n); nodes.set(id, n); }
const marks = (list: Mark[]) => { for (const m of list) { const n = nodes.get(m.id)!; if (!m.tall) { const w = n.offsetWidth / 2 + 10; m.x = Math.min(stage.clientWidth - w, Math.max(w, m.x)) - w + 10; } n.style.transform = `translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px)`; n.classList.toggle('on', m.show); if (m.tall) { n.style.height = `${m.tall.toFixed(0)}px`; n.classList.toggle('left', m.left); } } };

async function landscape() {
  let mod: typeof import('./scene');
  try { mod = await import('./scene'); } catch { stage.classList.add('none'); return; }
  const { start, DAYS, APPS } = mod;
  let film: ReturnType<typeof start>;
  const label = () => { const on = film.playing; pause.classList.toggle('paused', !on); pause.setAttribute('aria-label', on ? T.film.pause : T.film.play); };
  try {
    film = start(stage, canvas, {
      marks, ready: () => stage.classList.add('live'),
      chip: (p: Point) => { state = { pct: p[0], w: p[1] ? p[2] : 6, chg: p[1] === 2 }; chip(); },
      scene: i => { tabs.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); cap.textContent = T.film.caps[i]; stage.dataset.scene = String(i); },
      hover: (d, x, y) => {
        card.hidden = d === null; if (d === null) return;
        const day = DAYS[d], low = Math.min(...day.map(p => p[0])), use: Record<number, number> = {}; for (const p of day) if (p[1] === 1 && p[3] >= 0) use[p[3]] = (use[p[3]] ?? 0) + p[2];
        const top = Object.entries(use).sort((a, b) => b[1] - a[1])[0];
        card.innerHTML = `<b>${T.film.days[(d + 1) % 7]}</b><span>${T.film.lowest} <em>${Math.round(low)}%</em></span><span>${T.film.busiest} <em>${APPS[+top[0]].replace('zoom.us', 'Zoom')}</em></span>`;
        const w = card.offsetWidth; card.style.transform = `translate(${Math.min(stage.clientWidth - w - 12, Math.max(12, x - w / 2))}px,${Math.max(8, y - card.offsetHeight - 26)}px)`;
      },
    }, calm);
  } catch { stage.classList.add('none'); return; }                   // no WebGL: a still picture instead
  label();
  tabs.forEach((b, i) => b.addEventListener('click', () => { film.go(i, calm); film.play(false); label(); }));
  pause.addEventListener('click', () => { film.play(!film.playing); label(); });
}
if ('requestIdleCallback' in window) requestIdleCallback(() => landscape(), { timeout: 600 }); else setTimeout(landscape, 100);
chip();

// ---- old, or busy? An invented year: power climbs first, then the battery ages. ----
{
  const sm = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, FULL = 52.8, W0 = 5.5;
  const year = Array.from({ length: 12 }, (_, i) => { const w = W0 + 3.2 * sm(i, 0, 5), hold = 1 - 0.21 * sm(i, 5, 13) ; return { w, hold, now: FULL * hold / w, work: FULL / W0 - FULL / w, age: FULL * (1 - hold) / w }; });
  const box = $('.aging'), bars = $('.bars', box), input = $<HTMLInputElement>('input', box), max = FULL / W0, says = $('.says', box);
  year.forEach((m, i) => { const b = document.createElement('div'); b.innerHTML = `<i class="work" style="height:${m.work / max * 100}%"></i><i class="age" style="height:${m.age / max * 100}%"></i><i class="now" style="height:${m.now / max * 100}%"></i><span>${i + 1}</span>`; b.addEventListener('click', () => { stop(); input.value = String(i + 1); show(); }); bars.append(b); });
  const show = () => {
    const i = +input.value - 1, m = year[i], min = Math.round(m.now * 60);
    [...bars.children].forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('past', k < i); });
    $('.lasts', box).textContent = T.hours.replace('77', String(Math.floor(min / 60))).replace('88', String(min % 60)); $('.holds', box).textContent = `${Math.round(m.hold * 100)}%`;
    const kind = i === 0 ? 0 : m.hold > 0.965 ? 1 : 2; says.textContent = T.says[kind]; box.dataset.kind = String(kind); input.setAttribute('aria-valuetext', `${T.months[i]}. ${T.says[kind]}`); input.style.setProperty('--at', String(i / 11));
  };
  let timer = 0; const stop = () => clearInterval(timer);
  input.addEventListener('input', () => { stop(); show(); }); input.addEventListener('pointerdown', stop); show();
  if (!calm) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); timer = window.setInterval(() => { if (+input.value >= 12) return stop(); input.value = String(+input.value + 1); show(); }, 620); } }, { threshold: 0.6 }).observe(bars);
}

// ---- chargers ----
{
  const bench = $('.bench'), bricks = $$<HTMLButtonElement>('.brick', bench), svg = $<SVGSVGElement>('.cable', bench), paths = $$<SVGPathElement>('path', svg), mac = $('.mac', bench), real = $('.real', bench), label = $('.label', bench);
  let now = 0, raf = 0;
  const draw = () => {
    const b = bench.getBoundingClientRect(), a = $('.body', bricks[now]).getBoundingClientRect(), m = $('.base', mac).getBoundingClientRect(), x0 = a.left + a.width / 2 - b.left, y0 = a.top - b.top + 4, y1 = m.top + m.height / 2 - b.top;
    const right = x0 > b.width / 2, x1 = right ? m.right - 8 - b.left : m.left + 8 - b.left, out = (right ? 1 : -1) * Math.min(70, right ? b.width - x1 + 8 : x1 + 8), mid = (y0 + y1) / 2, bend = (y0 - y1) / 2;
    svg.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`);
    // Beside the Mac: one curve. Under it: out past the edge, then back in to the port.
    const d = (right ? x0 > x1 : x0 < x1) ? `M${x0} ${y0} C${x0} ${y1} ${x0} ${y1} ${x1} ${y1}` : `M${x0} ${y0} C${x0} ${y0 - bend * 1.1} ${x1 + out} ${mid + bend} ${x1 + out} ${mid} S${x1 + out} ${y1} ${x1} ${y1}`; paths.forEach(p => p.setAttribute('d', d));
  };
  const count = (el: Element, to: number, dec: number) => { cancelAnimationFrame(raf); const t0 = performance.now(), from = parseFloat(el.textContent!) || 0; const f = (t: number) => { const k = calm ? 1 : Math.min(1, (t - t0) / 700), v = from + (to - from) * (1 - Math.pow(1 - k, 4)); el.textContent = `${v.toFixed(dec)} W`; if (k < 1) raf = requestAnimationFrame(f); }; f(t0); if (calm) return; raf = requestAnimationFrame(f); };
  const pick = (i: number) => {
    now = i; bricks.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); const L = +bricks[i].dataset.label!, R = +bricks[i].dataset.real!;
    count($('b', real), R, 1); $('b', label).textContent = L ? `${L} W` : T.none; label.classList.toggle('none', !L);
    real.style.setProperty('--w', String(R / 90)); label.style.setProperty('--w', String(L / 90)); svg.style.setProperty('--speed', `${(26 / R).toFixed(2)}s`);
    draw(); const len = paths[1].getTotalLength(); if (!calm) for (const p of paths.slice(0, 2)) p.animate([{ strokeDasharray: `${len} ${len}`, strokeDashoffset: len }, { strokeDasharray: `${len} ${len}`, strokeDashoffset: 0 }], { duration: 620, easing: 'cubic-bezier(.16,1,.3,1)' });
  };
  bricks.forEach((b, i) => b.addEventListener('click', () => pick(i))); new ResizeObserver(draw).observe(bench); document.fonts?.ready.then(draw); pick(0);
}

// ---- the real panel ----
{
  const box = $('.menubar'), frame = $<HTMLIFrameElement>('.panel', box), plug = $('.plug', box); let on = false;
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); frame.src = frame.dataset.src!; } }, { rootMargin: '600px' }).observe(frame);
  $$<HTMLInputElement>('input', box).forEach(c => { shown[+c.value] = c.checked; c.addEventListener('change', () => { shown[+c.value] = c.checked; chip(); }); });
  const live = () => { state = { pct: 48.6, w: on ? 18.9 : 12.6, chg: on }; written = ''; chip(); };
  plug.addEventListener('click', () => { on = !on; plug.textContent = on ? plug.dataset.on! : plug.dataset.off!; frame.contentWindow?.postMessage({ joulePower: on ? 'on' : 'off' }, location.origin); live(); });
  new IntersectionObserver(e => { if (e[0].isIntersecting) live(); }, { threshold: 0.3 }).observe(box);
  addEventListener('message', e => {
    if (e.origin !== location.origin || !e.data) return;
    if (e.data.jouleHeight && e.source === frame.contentWindow) frame.style.height = `${Math.min(980, Math.max(420, e.data.jouleHeight))}px`;
    if (e.data.jouleAction && String(e.data.jouleAction).includes('report')) $('#try').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  });
  const clock = $('time', box), tick = () => { clock.textContent = new Date().toLocaleTimeString(T.lang, { hour: 'numeric', minute: '2-digit' }); }; tick(); setInterval(tick, 20000);
}

// ---- the real viewer, on request ----
{
  const v = $('.view');
  $('button', v).addEventListener('click', () => { const f = document.createElement('iframe'); f.src = v.dataset.src!; f.title = v.dataset.title!; v.replaceChildren(f); v.classList.add('open'); f.focus(); });
}

// Point the buttons at the files themselves. If GitHub does not answer, they open the release page.
fetch('https://api.github.com/repos/kim-dongryeong/joule-battery-power-charging-analyzer/releases/latest').then(r => (r.ok ? r.json() : null)).then(j => {
  for (const a of $$<HTMLAnchorElement>('[data-file]')) { const f = j?.assets?.find((x: { name: string }) => x.name.endsWith(`${a.dataset.file}.dmg`)); if (f) a.href = f.browser_download_url; }
}).catch(() => { /* keep the link */ });
