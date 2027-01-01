import { pot, totals, grams, STEW, MOST } from './pot.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const t = JSON.parse(document.body.dataset.t), still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* One number in, the whole pot follows. */
const range = $('#pork'), hero = $('#hero-pot');
function place(at) {
  // Labels sit beside their layer; thin layers would overlap, so each keeps its distance from the one below.
  const list = $$('li', hero).reverse(), h = $('.draw', hero).offsetHeight, side = getComputedStyle(list[0]).position === 'absolute';
  let floor = h + 20;
  for (const li of list) {
    if (!side) { li.style.top = ''; continue; }
    const y = Math.min((at[li.dataset.g] / 100) * h, floor - li.offsetHeight / 2 - 4);
    li.style.top = `${y}px`; floor = y - li.offsetHeight / 2;
  }
}
function cook() {
  const g = Number(range.value), f = g / 300, p = pot(totals(f), { level: g / MOST, id: 'h', steam: true });
  $('.draw', hero).innerHTML = p.svg;
  $('#g').textContent = g;
  $$('[data-n]', hero).forEach((b) => { b.textContent = `${grams(b.dataset.n * f)}g`; });
  $('#said').textContent = g === 300 ? t.same : t.fitted.replace('{p}', Math.round(f * 100));
  range.style.setProperty('--p', `${((g - 100) / (MOST - 100)) * 100}%`);
  place(p.at);
}
let touched = false;
range.addEventListener('input', () => { touched = true; cook(); });
addEventListener('resize', cook);
cook();
document.fonts?.ready.then(cook);
// Once, on arrival: the meat goes from 300 to 200 g, so the idea is seen before anything is read.
if (!still) setTimeout(() => {
  const t0 = performance.now(), run = (now) => {
    if (touched) return;
    const k = Math.min(1, (now - t0) / 1400), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
    range.value = Math.round((300 - 100 * e) / 10) * 10; cook();
    if (k < 1) requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
}, 1400);

/* Take the leek out: four ways the vegetables can add up. */
const veg = Object.fromEntries(STEW.filter((x) => x[1] === 'veg').map(([k, , n]) => [k, n])), want = Object.values(veg).reduce((a, b) => a + b), rest = want - veg.leek;
const ways = [veg, { ...veg, leek: 0, cabbage: 45 }, Object.fromEntries(Object.entries(veg).map(([k, n]) => [k, k === 'leek' ? 0 : (n * want) / rest])), { ...veg, leek: 0 }];
$$('#swap .chips button').forEach((b, i, all) => b.addEventListener('click', () => {
  all.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  const sum = Object.values(ways[i]).reduce((a, n) => a + n, 0), gap = Math.round(want - sum);
  $$('#veg-row > div').forEach((d) => {
    const n = d.dataset.k === 'gap' ? gap : ways[i][d.dataset.k] ?? 0;
    d.style.flexGrow = n; d.classList.toggle('none', n < 1);
    if (d.dataset.k !== 'gap') { $('b', d).textContent = `${grams(n)}g`; d.classList.toggle('up', n > (veg[d.dataset.k] ?? 0) + 0.4); }
  });
  $('#veg-sum').textContent = `${Math.round(sum)}g`;
  const say = $('#veg-say'); say.textContent = gap > 0 ? t.short.replace('{g}', gap) : t.on; say.classList.toggle('off', gap > 0);
}));

/* Meals lower the pot. Whole-pot values are what the app works out for this stew. */
const WHOLE = { kcal: 1453.8, prot: 66.1, vegg: 447 };
let shown = 1, anim;
function eat() {
  const on = $$('#meals button').filter((b) => b.getAttribute('aria-pressed') === 'true'), sum = (l) => l.reduce((a, b) => a + Number(b.dataset.p), 0) / 100;
  const left = Math.max(0, Math.round((1 - sum(on)) * 100) / 100), mine = sum(on.filter((b) => b.dataset.mine === '1'));
  for (const k in WHOLE) $(`#${k}`).textContent = Math.round(WHOLE[k] * mine).toLocaleString('en-US');
  $('#left').textContent = left ? `${Math.round(left * 100)}%` : ''; $('#left-say').textContent = left ? t.left : t.gone;
  const from = shown, t0 = performance.now();
  cancelAnimationFrame(anim);
  const run = (now) => { const k = still ? 1 : Math.min(1, (now - t0) / 500); shown = from + (left - from) * (1 - (1 - k) ** 3); $('#eat-pot .draw').innerHTML = pot(totals(), { level: shown, id: 'e' }).svg; if (k < 1) anim = requestAnimationFrame(run); };
  anim = requestAnimationFrame(run);
}
$$('#meals button').forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); eat(); }));
// The first meal is taken when the pot comes into view.
new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { io.disconnect(); const b = $('#meals button'); if (!$('#meals [aria-pressed=true]')) { b.setAttribute('aria-pressed', 'true'); eat(); } } }, { threshold: 0.6 }).observe($('#eat-pot'));
