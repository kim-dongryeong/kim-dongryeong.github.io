// "Do it all without leaving your note": a small Drive and a note. Each word shows its action once,
// and everything also works by hand: type, drag rows between folders, drag the corner of the preview.
import { VERBS } from './content';

type Verb = (typeof VERBS)[number]['id'];
type Folder = 'Trips' | 'Archive' | 'Trash';
interface Item { id: string; name: string; picture: string; kind: 'image' | 'video' | 'pdf'; folder: Folder; from?: Folder }

const ASSETS = '/assets/drive-attachments';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise((done) => setTimeout(done, calm ? 0 : ms));

const bench = $('bench');
const note = $('bench-note');
const frame = $('frame');
const view = $('frame-view');
const grip = $('grip');
const size = $('frame-size');
const search = $<HTMLInputElement>('bench-search');
const folders = $('bench-folders');
const verbs = [...document.querySelectorAll<HTMLButtonElement>('.verbs button')];

const items: Item[] = [
  { id: 'sunset', name: 'last-evening.jpg', picture: 'sunset', kind: 'image', folder: 'Trips' },
  { id: 'map', name: 'trail-map.pdf', picture: 'map', kind: 'pdf', folder: 'Trips' },
  { id: 'boat', name: 'boat-ride.mp4', picture: 'boat', kind: 'video', folder: 'Trips' },
  { id: 'blurry', name: 'blurry-shot.jpg', picture: 'forest', kind: 'image', folder: 'Trips' },
  { id: 'village', name: 'old-village.jpg', picture: 'village', kind: 'image', folder: 'Archive' },
];
const find = (id: string) => items.find((i) => i.id === id)!;
let verb: Verb = 'search';
let shown = '';
let editing = '';
let dragged = '';
let width = 500;
let wanted = width;
// Every new action makes the one before it stop.
let turn = 0;

const rows = new Map<string, HTMLLIElement>();
function rowOf(item: Item): HTMLLIElement {
  let li = rows.get(item.id);
  if (!li) {
    li = document.createElement('li');
    li.className = 'item';
    li.dataset.id = item.id;
    li.innerHTML = `<button type="button" class="open"><img src="${ASSETS}/${item.picture}.webp" alt="" width="40" height="30" draggable="false"><span></span></button><input aria-label="New name" spellcheck="false" autocomplete="off" hidden><button type="button" class="quiet back" hidden>Restore</button>`;
    if (item.id.startsWith('blurry')) li.classList.add('is-blurry');
    const input = li.querySelector('input')!;
    const finish = (save: boolean) => {
      if (editing !== item.id) return;
      editing = '';
      if (save && input.value.trim()) item.name = input.value.trim();
      draw();
    };
    input.addEventListener('focus', () => { turn++; });
    input.addEventListener('blur', () => finish(true));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === 'Escape') finish(e.key === 'Enter');
    });
    li.querySelector('.open')!.addEventListener('click', () => {
      turn++;
      if (item.folder === 'Trash') return;
      show(item.id);
      if (verb === 'rename') {
        editing = item.id;
        draw();
        input.value = item.name;
        input.focus();
        input.setSelectionRange(0, item.name.lastIndexOf('.'));
      } else draw();
    });
    li.querySelector('.back')!.addEventListener('click', () => { turn++; put(item, item.from ?? 'Trips'); });
    li.draggable = true;
    li.addEventListener('dragstart', (e) => {
      if (editing) return e.preventDefault();
      turn++;
      dragged = item.id;
      e.dataTransfer!.effectAllowed = 'move';
      e.dataTransfer!.setData('text/plain', item.name);
    });
    li.addEventListener('dragend', () => { dragged = ''; document.querySelectorAll('.is-over').forEach((el) => el.classList.remove('is-over')); });
    rows.set(item.id, li);
  }
  li.querySelector('span')!.textContent = item.name;
  li.querySelector<HTMLElement>('.open')!.classList.toggle('is-editing', editing === item.id);
  li.querySelector('input')!.hidden = editing !== item.id;
  li.querySelector<HTMLElement>('.back')!.hidden = item.folder !== 'Trash';
  li.classList.toggle('is-shown', item.id === shown && item.folder !== 'Trash');
  return li;
}

const groups = (['Trips', 'Archive', 'Trash'] as Folder[]).map((name) => {
  const el = document.createElement('div');
  el.className = `group${name === 'Trash' ? ' trash' : ''}`;
  el.innerHTML = `<p class="folder-name">${name}</p><ul></ul>`;
  target(el, (item) => put(item, name));
  folders.append(el);
  return { name, el, list: el.querySelector('ul')! };
});
const none = document.createElement('p');
none.className = 'none';
none.textContent = 'No file has that in its name.';
folders.append(none);

function target(el: HTMLElement, drop: (item: Item) => void): void {
  el.addEventListener('dragover', (e) => { if (dragged) { e.preventDefault(); el.classList.add('is-over'); } });
  el.addEventListener('dragleave', (e) => { if (!el.contains(e.relatedTarget as Node)) el.classList.remove('is-over'); });
  el.addEventListener('drop', (e) => { e.preventDefault(); el.classList.remove('is-over'); if (dragged) drop(find(dragged)); });
}
target(note, (item) => { if (item.folder !== 'Trash') { show(item.id); draw(); } });

function draw(): void {
  const before = new Map([...rows].filter(([, el]) => el.isConnected).map(([id, el]) => [id, el.getBoundingClientRect()]));
  const query = search.value.trim().toLowerCase();
  let hits = 0;
  for (const { name, el, list } of groups) {
    const here = items.filter((i) => i.folder === name && (!query || (name !== 'Trash' && i.name.toLowerCase().includes(query))));
    hits += here.length;
    const wanted = here.map(rowOf);
    // Leave the list alone when nothing moved, so a field being typed in keeps the cursor.
    if (wanted.length !== list.children.length || wanted.some((li, i) => li !== list.children[i])) list.replaceChildren(...wanted);
    el.hidden = !here.length && (!!query || name === 'Trash');
  }
  none.hidden = hits > 0;
  if (calm) return;
  for (const [id, el] of rows) {
    if (!el.isConnected) continue;
    const from = before.get(id);
    const to = el.getBoundingClientRect();
    if (!from) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
    else if (Math.abs(from.y - to.y) > 1) el.animate([{ translate: `0 ${from.y - to.y}px` }, { translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(.3,0,.1,1)' });
  }
}

function put(item: Item, folder: Folder): void {
  if (item.folder === folder) return;
  if (folder === 'Trash') item.from = item.folder;
  item.folder = folder;
  items.push(...items.splice(items.indexOf(item), 1));
  draw();
  rows.get(item.id)!.classList.add('is-moved');
  setTimeout(() => rows.get(item.id)?.classList.remove('is-moved'), 900);
}

function show(id: string): void {
  if (shown === id) return;
  shown = id;
  const item = find(id);
  frame.dataset.kind = item.kind;
  if (item.kind === 'pdf') {
    view.innerHTML = `<div class="reader" tabindex="0" role="region" aria-label="trail-map.pdf, 2 pages"><div><img src="${ASSETS}/map.webp" alt="Page 1: a trail map around Mirror Lake" width="842" height="595"></div><div class="reader-text"><h4>Before you go</h4><p>The loop is 7 km and takes about two hours.</p><p>Water is at the boat house. The north shore has no shade after noon.</p><p>The last boat leaves at 18:30.</p></div></div>`;
  } else if (item.kind === 'video') {
    view.innerHTML = `<video src="${ASSETS}/boat.mp4" poster="${ASSETS}/boat.webp" width="854" height="480" muted loop playsinline controls aria-label="A slow view across the lake"></video>`;
    if (!calm) view.querySelector('video')!.play().catch(() => undefined);
  } else {
    view.innerHTML = `<img src="${ASSETS}/${item.picture}.webp" alt="" width="1000" height="563">`;
    view.querySelector('img')!.alt = item.name;
    view.firstElementChild!.classList.toggle('blurred', item.id.startsWith('blurry'));
  }
  if (!calm) view.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
}

const widest = () => frame.parentElement!.clientWidth - 2 * parseFloat(getComputedStyle(frame.parentElement!).paddingLeft);
function setWidth(next: number): void {
  wanted = next;
  const max = Math.min(widest(), 600);
  width = Math.round(Math.max(160, Math.min(max, next)));
  frame.style.width = `${width}px`;
  size.textContent = `${width} px`;
  grip.setAttribute('aria-valuemin', '160');
  grip.setAttribute('aria-valuemax', String(Math.round(max)));
  grip.setAttribute('aria-valuenow', String(width));
}
grip.addEventListener('pointerdown', (e) => {
  turn++;
  e.preventDefault();
  grip.focus({ preventScroll: true });
  grip.setPointerCapture(e.pointerId);
  const start = { x: e.clientX, width };
  const move = (m: PointerEvent) => setWidth(start.width + m.clientX - start.x);
  frame.classList.add('is-sizing');
  grip.addEventListener('pointermove', move);
  grip.addEventListener('lostpointercapture', () => { grip.removeEventListener('pointermove', move); frame.classList.remove('is-sizing'); }, { once: true });
});
grip.addEventListener('keydown', (e) => {
  const step = { ArrowLeft: -20, ArrowDown: -20, ArrowRight: 20, ArrowUp: 20 }[e.key];
  if (!step) return;
  e.preventDefault();
  turn++;
  setWidth(width + step);
});
addEventListener('resize', () => setWidth(wanted));
search.addEventListener('input', () => { turn++; draw(); });
bench.addEventListener('pointerdown', () => { touched = true; });

async function glide(to: number, alive: () => boolean): Promise<void> {
  const from = width;
  for (let i = 1; i <= 36 && alive(); i++) {
    const t = i / 36;
    setWidth(from + (to - from) * (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2));
    await wait(16);
  }
}
async function type(input: HTMLInputElement, text: string, alive: () => boolean): Promise<void> {
  for (let i = 1; i <= text.length && alive(); i++) {
    input.value = text.slice(0, i);
    if (input === search) draw();
    await wait(input === search ? 130 : 45);
  }
}

const actions: Record<Verb, (alive: () => boolean) => Promise<void>> = {
  async search(alive) {
    await wait(350);
    await type(search, 'vil', alive);
    await wait(450);
    if (alive()) { show('village'); draw(); }
  },
  async preview(alive) {
    show('map');
    draw();
    const pdf = view.querySelector('.reader')!;
    await wait(900);
    if (alive() && !calm) pdf.scrollTo({ top: 130, behavior: 'smooth' });
  },
  async resize(alive) {
    frame.classList.add('is-sizing');
    await glide(220, alive);
    await wait(180);
    await glide(Math.min(widest(), 580), alive);
    await wait(500);
    if (alive()) frame.classList.remove('is-sizing');
  },
  async rename(alive) {
    const item = find('sunset');
    const name = item.name === 'red-sky.jpg' ? 'last-evening.jpg' : 'red-sky.jpg';
    editing = item.id;
    draw();
    const input = rows.get(item.id)!.querySelector('input')!;
    input.value = item.name;
    await wait(450);
    await type(input, name, alive);
    await wait(450);
    if (alive()) { item.name = name; editing = ''; draw(); }
  },
  async move(alive) {
    await wait(350);
    const item = find('sunset');
    if (alive()) put(item, item.folder === 'Trips' ? 'Archive' : 'Trips');
  },
  async copy(alive) {
    const old = items.findIndex((i) => i.id === 'copy');
    if (old >= 0) { items.splice(old, 1); rows.delete('copy'); draw(); }
    await wait(350);
    if (!alive()) return;
    const first = find('sunset');
    items.push({ ...first, id: 'copy', name: `Copy of ${first.name}`, folder: first.folder === 'Trips' ? 'Archive' : 'Trips' });
    draw();
    rows.get('copy')!.classList.add('is-moved');
    await wait(900);
    rows.get('copy')?.classList.remove('is-moved');
  },
  async delete(alive) {
    const item = find('blurry');
    if (item.folder === 'Trash') put(item, 'Trips');
    await wait(450);
    if (alive()) put(item, 'Trash');
  },
};

function choose(next: Verb): void {
  const mine = ++turn;
  verb = next;
  verbs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.verb === next)));
  $('verb-line').textContent = VERBS.find((v) => v.id === next)!.line;
  bench.dataset.verb = next;
  search.value = '';
  editing = '';
  frame.classList.remove('is-sizing');
  if (next !== 'preview' && next !== 'search') {
    const sunset = find('sunset');
    if (sunset.folder === 'Trash') sunset.folder = 'Trips';
    show('sunset');
  }
  draw();
  void actions[next](() => mine === turn);
}
let touched = false;
verbs.forEach((b) => b.addEventListener('click', () => { touched = true; choose(b.dataset.verb as Verb); }));

show('sunset');
setWidth(width);
draw();
if (!calm) {
  new IntersectionObserver((entries, observer) => {
    if (!entries[0].isIntersecting) return;
    observer.disconnect();
    if (!touched) choose('search');
  }, { threshold: 0.45 }).observe(bench);
}
