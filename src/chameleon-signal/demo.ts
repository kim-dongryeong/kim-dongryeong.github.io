/* The demo at the top of both pages. What a visitor does here, the program does in the same way. */
import { COLORS } from './colors';
import type { Demo } from './demos';
import { cut, finder, smartFinder } from './paint';

type Text = Demo & { found: string[] };
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const demo = $('demo');
const win = $('win');
const web = demo.dataset.kind === 'web';
const ko = demo.dataset.ko !== undefined;
/** The program itself speaks English; what stands around it is in the language of the page. */
const tr = (en: string, korean: string) => (ko ? korean : en);
const texts: Text[] = JSON.parse($('demo-data').textContent!);
const field = $<HTMLInputElement>('word');
const tell = $('tell');
const list = $('list');
const paper = $('paper');
const body = $('paper-text');
const ownText = $<HTMLTextAreaElement>('own-text');
const ownPaint = $('own-paint');
const menu = $('menu');
const pick = $<HTMLButtonElement>('pick');
const arrows = [$<HTMLButtonElement>('previous'), $<HTMLButtonElement>('next')];
const slot = document.getElementById('slot');
const root = document.documentElement;
const tabs = [...demo.querySelectorAll<HTMLButtonElement>('[data-text]')];
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
/** As many words as the program highlights at the first press of Find keywords. */
const FIRST_KEYWORDS = 8;

let text: Text = texts[0];
let isOwn = false;
let rows: string[] = [...text.typed, text.picked];
let current = -1;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const words = (row: string) => row.split('|').map((a) => a.trim()).filter(Boolean);
const rowOf = (word: string) => rows.findIndex((row) => words(row).some((a) => same(a, word)));
const slotOf = (i: number) => (i % COLORS) + 1;
const parts = () => (isOwn ? [ownText.value] : text.body);
const surface = () => (isOwn ? ownPaint : body);
const marks = () => [...surface().querySelectorAll<HTMLElement>('.sig')];
const say = (n: number) => `${n} ${n === 1 ? 'match' : 'matches'}`;

/** The room and the headline take the color of the word one is busy with, as the animal does. */
function mood(row: number, word = '') {
  if (row >= 0) root.style.setProperty('--mood', `var(--c${slotOf(row)})`);
  if (!slot) return;
  slot.textContent = word || tr('a word', '단어');
  slot.className = row >= 0 ? `s${slotOf(row)}` : '';
  slot.classList.toggle('is-typing', word !== '' && field.value !== '');
}

/** Draws the text with the given rows. Words of the rows in `fresh` are drawn in, one after another. */
function paint(shown: string[], fresh: (row: number) => boolean = () => false) {
  const all = parts().join('\n\n');
  const find = web ? smartFinder(shown, all) : finder(shown);
  const where = shown.map((): number[] => []);
  let start = 0;
  let n = 0;
  const pieces = parts().map((part) => {
    const nodes = cut(part, find(part)).map((piece) => {
      const at = start;
      start += piece.text.length;
      if (piece.color === undefined) return document.createTextNode(piece.text);
      where[piece.row!]?.push(at);
      const mark = Object.assign(document.createElement('mark'), { className: `sig s${piece.color + 1}`, textContent: piece.text });
      mark.dataset.row = String(piece.row);
      if (fresh(piece.row!)) { mark.classList.add('fresh'); mark.style.setProperty('--n', String(Math.min(n++, 14))); }
      return mark;
    });
    start += 2;
    return nodes;
  });
  // A line at the end of a text field needs something in it to have a height.
  if (isOwn) ownPaint.replaceChildren(...pieces[0], document.createTextNode('\n'));
  else body.replaceChildren(...pieces.map((nodes) => { const p = document.createElement('p'); p.append(...nodes); return p; }));
  current = -1;
  return { where, length: Math.max(1, all.length) };
}

function draw(fresh?: (row: number) => boolean) {
  const { where, length } = paint(rows, fresh);
  list.replaceChildren(...rows.map((row, i) => {
    const item = Object.assign(document.createElement('li'), { className: `s${slotOf(i)}` });
    const line = Object.assign(document.createElement('button'), { type: 'button', className: 'line' });
    line.setAttribute('aria-label', `${row}, ${say(where[i].length)}. Go to the next one.`);
    line.disabled = !where[i].length;
    const strip = Object.assign(document.createElement('span'), { className: 'strip' });
    strip.append(...where[i].map((at) => { const tick = document.createElement('i'); tick.style.left = `${at / length * 100}%`; return tick; }));
    line.append(Object.assign(document.createElement('mark'), { className: 'sig', textContent: words(row).join(' | ') }), Object.assign(document.createElement('b'), { textContent: String(where[i].length) }), strip);
    line.addEventListener('click', () => go(1, i));
    const drop = Object.assign(document.createElement('button'), { type: 'button', className: 'drop', innerHTML: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m2.5 2.5 7 7m0-7-7 7"/></svg>' });
    drop.setAttribute('aria-label', `Remove ${row}`);
    drop.addEventListener('click', (event) => { rows.splice(i, 1); draw(); mood(-1); if (event.detail === 0) field.focus({ preventScroll: true }); });
    item.append(line, drop);
    return item;
  }));
  $('clear').hidden = !rows.length;
  const some = where.some((w) => w.length);
  arrows.forEach((arrow) => (arrow.disabled = !some));
  return where;
}

/** What is being typed lights up at once, in the color it is going to have. */
function typing() {
  const word = field.value.trim();
  demo.classList.remove('your-turn');
  if (!word) { tell.textContent = ''; draw(); mood(-1); return; }
  const known = words(word).every((a) => rowOf(a) >= 0);
  const { where } = paint(known ? rows : [...rows, word]);
  const n = where[rows.length]?.length ?? 0;
  tell.textContent = known ? 'Already highlighted.' : n ? `${say(n)}. Press Enter to keep.` : `Not in this ${web ? 'page' : isOwn ? 'text' : 'note'} yet.`;
  mood(known ? rowOf(words(word)[0]) : rows.length, word);
}
function keep(word: string, fresh = false) {
  const clean = words(word).join(' | ');
  if (!clean) return;
  const known = words(clean).every((a) => rowOf(a) >= 0);
  if (!known) rows.push(clean);
  const row = known ? rowOf(words(clean)[0]) : rows.length - 1;
  field.value = '';
  const where = draw(fresh ? (i) => i === row : undefined);
  mood(row, clean);
  tell.textContent = where[row].length ? '' : `“${clean}” is not in this ${web ? 'page' : 'text'} yet. It lights up when it is.`;
  list.children[row]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function toggle(word: string) {
  const at = rowOf(word);
  tell.textContent = '';
  if (at < 0) return keep(word, true);
  const rest = words(rows[at]).filter((a) => !same(a, word));
  if (rest.length) rows[at] = rest.join(' | ');
  else rows.splice(at, 1);
  draw();
  mood(-1);
}
async function seek() {
  const before = rows.length;
  let found = text.found;
  if (isOwn) {
    const { find } = await import('./find');
    found = find(ownText.value, '', FIRST_KEYWORDS, web).map((row) => row.split(' | ')[0]);
  }
  for (const word of found) if (rows.length < FIRST_KEYWORDS && rowOf(word) < 0) rows.push(word);
  const added = rows.length - before;
  field.value = '';
  draw((row) => row >= before);
  tell.textContent = added ? `Highlighted ${added} ${added === 1 ? 'keyword' : 'keywords'}.` : `No other keywords found${isOwn && !ownText.value.trim() ? '. There is no text yet' : ''}.`;
  if (added) mood(rows.length - 1);
}

/** The next or the previous match, of one row or of all. */
function go(step: 1 | -1, row = -1) {
  const all = marks();
  const pool = row < 0 ? all : all.filter((m) => m.dataset.row === String(row));
  if (!pool.length) return;
  const was = all[current];
  const at = was ? pool.indexOf(was) : -1;
  const target = at >= 0 ? pool[(at + step + pool.length) % pool.length] : (step > 0 ? pool.find((m) => all.indexOf(m) > current) ?? pool[0] : pool[pool.length - 1]);
  was?.classList.remove('now');
  target.classList.add('now');
  current = all.indexOf(target);
  [...list.children].forEach((item, i) => item.classList.toggle('is-current', String(i) === target.dataset.row));
  tell.textContent = `${target.textContent}: ${pool.indexOf(target) + 1} of ${pool.length}${row < 0 ? ' in all' : ''}`;
  mood(Number(target.dataset.row), target.textContent!);
  // Only the text scrolls, not the page around it.
  const top = target.getBoundingClientRect().top - paper.getBoundingClientRect().top;
  if (paper.scrollHeight > paper.clientHeight && (top < 20 || top > paper.clientHeight - 40)) paper.scrollTo({ top: paper.scrollTop + top - paper.clientHeight / 2, behavior: calm ? 'auto' : 'smooth' });
}

/** The word at a place on the screen, or null between words. */
function wordAt(x: number, y: number): string | null {
  const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
  const position = doc.caretPositionFromPoint?.(x, y);
  const range = position ? null : document.caretRangeFromPoint?.(x, y);
  const node = position?.offsetNode ?? range?.startContainer;
  const offset = position?.offset ?? range?.startOffset ?? 0;
  if (!node || node.nodeType !== Node.TEXT_NODE || !body.contains(node)) return null;
  const mark = node.parentElement?.closest('.sig');
  if (mark) return mark.textContent;
  for (const m of node.nodeValue!.matchAll(/[\p{L}\p{N}]+/gu)) {
    if (m.index > offset || m.index + m[0].length < offset) continue;
    const box = document.createRange();
    box.setStart(node, m.index);
    box.setEnd(node, m.index + m[0].length);
    if ([...box.getClientRects()].some((r) => x >= r.left - 3 && x <= r.right + 3 && y >= r.top - 4 && y <= r.bottom + 4)) return m[0];
  }
  return null;
}
let menuWord = '';
function openMenu(word: string, x: number, y: number) {
  menuWord = word;
  const on = rowOf(word) >= 0;
  pick.querySelector('span')!.textContent = on ? `Stop highlighting “${word}”` : `Highlight “${word}” ${web ? 'on this page' : 'in this note'}`;
  menu.hidden = false;
  const box = win.getBoundingClientRect();
  menu.style.left = `${Math.max(8, Math.min(x - box.left, box.width - menu.offsetWidth - 8))}px`;
  menu.style.top = `${Math.max(8, Math.min(y - box.top, box.height - menu.offsetHeight - 8))}px`;
}
const closeMenu = () => { menu.hidden = true; };

function open(id: string) {
  tabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.text === id)));
  isOwn = id === 'own';
  if (!isOwn) text = texts.find((t) => t.id === id)!;
  body.hidden = isOwn;
  $('own').hidden = !isOwn;
  const title = isOwn ? tr('Your own text', '내 글') : text.title;
  $('paper-title').textContent = $('win-tab').textContent = title;
  paper.lang = $('win-tab').lang = isOwn ? 'en' : text.lang;
  if (web) { $('site').textContent = isOwn ? '' : text.site!; $('url').textContent = isOwn ? 'about:your-text' : text.address!; }
  field.value = tell.textContent = '';
  rows = isOwn ? [] : [...text.typed, text.picked];
  paper.scrollTop = 0;
  draw(() => true);
  mood(isOwn ? -1 : 0, isOwn ? '' : rows[0]);
}

/* What the visitor does */
field.addEventListener('input', typing);
field.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || event.isComposing) return;
  field.value = '';
  typing();
});
$('add').addEventListener('submit', (event) => { event.preventDefault(); keep(field.value); });
$('seek').addEventListener('click', () => void seek());
arrows[0].addEventListener('click', () => go(-1));
arrows[1].addEventListener('click', () => go(1));
$('clear').addEventListener('click', (event) => { rows = []; draw(); tell.textContent = ''; mood(-1); if (event.detail === 0) field.focus({ preventScroll: true }); });
body.addEventListener('click', (event) => {
  if (!menu.hidden) return closeMenu();
  const word = getSelection()?.isCollapsed === false ? null : wordAt(event.clientX, event.clientY);
  if (word) toggle(word);
});
body.addEventListener('contextmenu', (event) => {
  const chosen = getSelection()?.toString().trim();
  const word = chosen && chosen.length < 40 && body.contains(getSelection()!.anchorNode) ? chosen.replace(/\s+/g, ' ') : wordAt(event.clientX, event.clientY);
  // A long press on a phone selects text, as people expect there.
  if (!word || matchMedia('(pointer: coarse)').matches) return;
  event.preventDefault();
  openMenu(word, event.clientX, event.clientY);
});
pick.addEventListener('click', () => { closeMenu(); getSelection()?.removeAllRanges(); toggle(menuWord); });
document.addEventListener('pointerdown', (event) => { if (!menu.contains(event.target as Node) && event.target !== body && !body.contains(event.target as Node)) closeMenu(); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenu(); });
ownText.addEventListener('input', () => { ownPaint.lang = ownText.lang = /[가-힣]/.test(ownText.value) ? 'ko' : 'en'; if (field.value.trim()) typing(); else draw(); });
tabs.forEach((tab) => tab.addEventListener('click', () => { open(tab.dataset.text!); if (isOwn) ownText.focus({ preventScroll: true }); }));
slot?.addEventListener('click', () => { stop(); field.focus(); });

/* It plays once by itself. Whoever touches it takes over. */
let touched = false;
const ghost = $('ghost');
const caption = $('caption');
const replay = $('replay');
let playing = 0;
let runs = 0;
let at = { x: 0, y: 0 };
function stop() {
  if (!playing) return;
  playing = 0;
  ghost.getAnimations().forEach((a) => a.cancel());
  ghost.style.opacity = '0';
  closeMenu();
  win.querySelectorAll('.pressed').forEach((e) => e.classList.remove('pressed'));
  field.classList.remove('is-active');
  if (field.value) { field.value = ''; tell.textContent = ''; }
  draw();
  replay.textContent = tr('Watch it again', '다시 보기');
}
for (const type of ['pointerdown', 'keydown', 'focusin'] as const) demo.addEventListener(type, (event) => { if (event.isTrusted && !replay.contains(event.target as Node)) stop(); }, { capture: true });
class Stopped extends Error {}

async function play() {
  const mine = ++runs;
  playing = mine;
  const pause = async (ms: number) => { await wait(ms); if (playing !== mine) throw new Stopped(); };
  const place = (x: number, y: number) => `translate(${x}px, ${y}px)`;
  const move = async (target: { left: number; top: number; width: number; height: number }, dx = .5, ms = 620) => {
    const box = win.getBoundingClientRect();
    const to = { x: target.left - box.left + target.width * dx - 6, y: target.top - box.top + target.height * .55 - 3 };
    // In the sidebar, what the pointer is about stands beside it, so that it covers nothing.
    const side = demo.querySelector('aside')!.getBoundingClientRect();
    const beside = side.left > box.left + 40 && target.left >= side.left;
    ghost.classList.toggle('to-left', beside || to.x > box.width * .55);
    ghost.style.setProperty('--away', beside ? `${to.x - (side.left - box.left) + 14}px` : '34px');
    ghost.style.opacity = '1';
    await ghost.animate([{ transform: place(at.x, at.y) }, { transform: place(to.x, to.y) }], { duration: ms, easing: 'cubic-bezier(.45, 0, .1, 1)', fill: 'forwards' }).finished.catch(() => {});
    at = to;
    if (playing !== mine) throw new Stopped();
  };
  const press = async (target?: HTMLElement) => {
    ghost.classList.add('down');
    target?.classList.add('pressed');
    await wait(170);
    ghost.classList.remove('down');
    target?.classList.remove('pressed');
    if (playing !== mine) throw new Stopped();
  };
  const write = async (word: string) => {
    field.classList.add('is-active');
    for (let i = 1; i <= word.length; i++) { field.value = word.slice(0, i); typing(); await pause(word.length > 3 ? 125 : 260); }
    await pause(750);
    keep(word);
    await pause(550);
  };
  try {
    rows = [];
    field.value = tell.textContent = '';
    draw();
    mood(-1);
    root.style.setProperty('--mood', 'var(--c1)');
    win.classList.remove('waiting');
    replay.hidden = false;
    replay.textContent = tr('Stop', '멈추기');
    at = { x: win.clientWidth * .5, y: win.clientHeight * .7 };
    caption.textContent = tr('Type a word', '단어를 입력하거나');
    await pause(500);
    await move(field.getBoundingClientRect(), .3);
    await press();
    for (const word of text.typed) await write(word);
    field.classList.remove('is-active');

    caption.textContent = tr('Or right-click one', '오른쪽 클릭하거나');
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    let spot: DOMRect | null = null;
    for (let node = walker.nextNode(); node && !spot; node = walker.nextNode()) {
      const i = node.nodeValue!.indexOf(text.picked);
      if (i < 0) continue;
      const range = document.createRange();
      range.setStart(node, i);
      range.setEnd(node, i + text.picked.length);
      spot = range.getBoundingClientRect();
    }
    if (spot) {
      await move(spot);
      await press();
      const box = win.getBoundingClientRect();
      openMenu(text.picked, box.left + at.x + 8, box.top + at.y + 8);
      await pause(550);
      await move(pick.getBoundingClientRect(), .4, 420);
      pick.classList.add('pressed');
      await pause(260);
      await press(pick);
      closeMenu();
      keep(text.picked, true);
      await pause(1300);
    }

    caption.textContent = tr('Or let it find them', '찾아 달라고 하세요');
    await move($('seek').getBoundingClientRect(), .6);
    await pause(250);
    await press($('seek'));
    await seek();
    await pause(2200);
    caption.textContent = tr('Go to the next one', '다음 단어로 이동');
    await move(arrows[1].getBoundingClientRect(), .5, 480);
    for (let i = 0; i < 3; i++) { await press(arrows[1]); go(1); await pause(750); }
    await pause(300);
    ghost.style.opacity = '0';
    playing = 0;
    replay.textContent = tr('Watch it again', '다시 보기');
    tell.textContent = '';
    mood(-1);
    demo.classList.add('your-turn');
  } catch (error) {
    if (!(error instanceof Stopped)) throw error;
  }
}

replay.addEventListener('click', () => {
  if (playing) return stop();
  if (isOwn) open(texts[0].id);
  void play();
});

if (win.classList.contains('waiting')) {
  root.style.setProperty('--mood', 'var(--c1)');
  rows = [];
  draw();
  // Not before the demo can be seen.
  const seen = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    seen.disconnect();
    void document.fonts.ready.then(() => wait(700)).then(() => {
      win.classList.remove('waiting');
      // Somebody who is already busy with it needs no demonstration.
      if (!touched) void play();
    });
  }, { threshold: .8 });
  seen.observe($('add'));
} else {
  draw();
  mood(0, rows[0]);
  replay.hidden = calm;
}

for (const type of ['pointerdown', 'keydown', 'focusin'] as const) demo.addEventListener(type, (event) => { if (event.isTrusted) touched = true; }, { once: true, capture: true });
