// The sample story: the small button opens the card, and saved files appear in the folder. It shows itself once, then it is the visitor's turn.
type Slide = { id: string; kind: 'image' | 'video'; src: string; video?: string; pos: string };
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const demo = $('demo'), win = $('window'), view = $('view'), ext = $('ext'), fab = $('fab'), card = $('card');
const photo = $<HTMLImageElement>('photo'), clip = $<HTMLVideoElement>('clip'), files = $('files'), hint = $('hint'), cursor = $('cursor');
const slides: Slide[] = JSON.parse(demo.dataset.slides!);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
let at = 0, busy = false, touched = false, badge = 0;

function show(i: number) {
  at = (i + slides.length) % slides.length;
  const s = slides[at];
  photo.src = s.src;
  photo.style.objectPosition = s.pos;
  clip.hidden = !s.video;
  if (s.video) {
    if (!clip.src) clip.src = s.video;
    clip.poster = s.src;
    if (!still) clip.play().catch(() => {});
  } else clip.pause();
  [...$('bars').children].forEach((b, n) => b.classList.toggle('on', n <= at));
}
$('prev').onclick = () => show(at - 1);
$('next').onclick = () => show(at + 1);

function status(text: string, tone: string) {
  $('status').dataset.tone = tone;
  $('status').querySelector('span')!.textContent = text;
}
function open(on: boolean, focus = false) {
  card.hidden = !on;
  fab.hidden = on;
  fab.setAttribute('aria-expanded', String(on));
  if (on) { fab.classList.remove('ok'); keepInside(); }
  if (focus) (on ? $('current') : fab).focus({ preventScroll: true });
}

function stamp() {
  const d = new Date(), p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}
async function save(which: Slide[]) {
  if (busy) return;
  busy = true;
  ext.classList.add('busy');
  const acts = card.querySelectorAll<HTMLButtonElement>('.act');
  acts.forEach((b) => b.setAttribute('aria-disabled', 'true'));
  status(`Saving ${which.length} ${which.length === 1 ? 'file' : 'files'}…`, 'busy');
  await wait(900);
  const time = stamp();
  for (const s of which) {
    files.querySelector(`[data-id="${s.id}"]`)?.remove();
    const li = document.createElement('li');
    li.dataset.id = s.id;
    const img = Object.assign(new Image(40, 54), { src: s.src, alt: '' });
    img.style.objectPosition = s.pos;
    const name = document.createElement('span');
    name.textContent = `${s.kind}-lake_diary-story-${s.id}-${time}.${s.kind === 'video' ? 'mp4' : 'jpg'}`;
    li.append(img, name);
    files.append(li);
    if (which.length > 1) await wait(140);
  }
  $('empty').hidden = true;
  status(`Saved ${which.length} ${which.length === 1 ? 'file' : 'files'} to Downloads/instagram.`, 'ok');
  ext.classList.remove('busy');
  acts.forEach((b) => b.removeAttribute('aria-disabled'));
  busy = false;
  if (card.hidden) {
    fab.classList.add('ok');
    clearTimeout(badge);
    badge = window.setTimeout(() => fab.classList.remove('ok'), 5000);
  }
}
$('current').onclick = () => save([slides[at]]);
$('all').onclick = () => save(slides);
$('close').onclick = () => open(false, true);
ext.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !card.hidden) open(false, true); });
document.addEventListener('pointerdown', (e) => { if (!card.hidden && !ext.contains(e.target as Node)) open(false); });

// Drag the button or the top of the card. Measured from the nearest corner, as in the extension.
let drag: { x: number; y: number; left: number; top: number; moved: boolean } | null = null;
let skipClick = false;
function place(left: number, top: number) {
  const w = ext.offsetWidth, h = ext.offsetHeight, W = view.clientWidth, H = view.clientHeight;
  left = Math.max(6, Math.min(W - w - 6, left));
  top = Math.max(6, Math.min(H - h - 6, top));
  const right = left + w / 2 > W / 2, low = top + h / 2 > H / 2;
  ext.style.left = right ? 'auto' : `${left}px`;
  ext.style.right = right ? `${W - left - w}px` : 'auto';
  ext.style.top = low ? 'auto' : `${top}px`;
  ext.style.bottom = low ? `${H - top - h}px` : 'auto';
}
function keepInside() {
  const l = ext.offsetLeft, t = ext.offsetTop;
  if (l < 6 || t < 6 || l + ext.offsetWidth > view.clientWidth - 6 || t + ext.offsetHeight > view.clientHeight - 6) place(l, t);
}
ext.addEventListener('pointerdown', (e) => {
  const el = e.target as HTMLElement;
  skipClick = false;
  if (e.button || !el.closest('.fab, .card-head') || el.closest('#close')) return;
  drag = { x: e.clientX, y: e.clientY, left: ext.offsetLeft, top: ext.offsetTop, moved: false };
});
addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 4) return;
  drag.moved = true;
  place(drag.left + dx, drag.top + dy);
});
const drop = () => { skipClick = !!drag?.moved; drag = null; };
addEventListener('pointerup', drop);
addEventListener('pointercancel', drop);
fab.addEventListener('click', () => { if (!skipClick) open(true, true); skipClick = false; });

// Show it once. Any press or key inside the demo hands it over at once.
async function play() {
  const go = async (el: HTMLElement) => {
    const a = el.getBoundingClientRect(), b = win.getBoundingClientRect();
    cursor.style.transform = `translate(${a.left - b.left + a.width / 2}px, ${a.top - b.top + a.height / 2}px)`;
    await wait(900);
  };
  const press = async () => { cursor.classList.add('press'); await wait(160); cursor.classList.remove('press'); };
  hint.textContent = demo.dataset.watching!;
  cursor.style.transform = `translate(${win.clientWidth * 0.45}px, ${win.clientHeight * 0.6}px)`;
  cursor.hidden = false;
  const steps = [
    () => wait(300), () => go(fab), press, async () => open(true), () => wait(450),
    () => go($('current')), press, () => save([slides[at]]), () => wait(1300), async () => open(false),
  ];
  for (const s of steps) { if (touched) break; await s(); }
  cursor.hidden = true;
  hint.textContent = demo.dataset.turn!;
}
const take = () => { touched = true; cursor.hidden = true; };
demo.addEventListener('pointerdown', take, { capture: true });
demo.addEventListener('keydown', take, { capture: true });
if (!still) {
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    setTimeout(() => { if (!touched) play(); }, 700);
  }, { threshold: 0.6 });
  io.observe(view);
}
