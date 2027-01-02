import { cut, finder } from './paint';
import { SAMPLES } from './samples';

/* "This note is about ____": the plugin finishes the sentence with the words it finds in the note. */
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero = $('hero');
const words = $('words');
const text = $('hero-text');
const said = $('said');
const button = $<HTMLButtonElement>('find');
const again = $<HTMLButtonElement>('again');
const found = $('found');
const undo = $('undo');
const ghost = $('ghost');
const own = $('own');
const ownText = $<HTMLTextAreaElement>('own-text');
const tabs = [...$('files').querySelectorAll<HTMLButtonElement>('button')];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let sample = SAMPLES[0];
let rows: string[] = JSON.parse(tabs[0].dataset.rows!);
let isOwn = false;
/** Whether Find keywords was pressed for the visitor's own note. From then on it follows what is written. */
let follows = false;
/** Counts what was started, so that an animation gives way to the next one. */
let run = 0;
let visited = { row: -1, at: -1 };

const element = (tag: string, className: string, content = '') => Object.assign(document.createElement(tag), { className, textContent: content });

const label = (word: Element, name: string, n: number) => word.setAttribute('aria-label', `${name}, ${n} ${n === 1 ? 'place' : 'places'}`);
function drawSentence(all: string[]) {
  const last = all.length - 1;
  // Without words yet, the sentence has gaps.
  if (!all.length) return words.replaceChildren(...[2.1, 2.6, 3.4, 3.6, 2.4, 3, 2].flatMap((width) => { const gap = element('span', 'gap', '\u00a0'); gap.style.width = `${width}em`; return [gap, ' ']; }));
  words.replaceChildren(...all.flatMap((row, i): (Node | string)[] => {
    const name = row.split(' | ')[0];
    const word = element('button', `word s${i + 1}`, name) as HTMLButtonElement;
    word.type = 'button';
    word.dataset.row = String(i);
    label(word, name, places(i).length);
    // The comma stays with its word when the line breaks.
    const unit = element('span', 'unit');
    unit.append(word, element('span', 'glue', i === last ? '.' : i === last - 1 ? '' : ','));
    return [unit, ' ', ...(i === last - 1 ? [element('span', 'glue and', 'and ')] : [])];
  }));
}
const area = () => (isOwn ? $('own-paint') : text);
const places = (row: number) => [...area().querySelectorAll<HTMLElement>(`.sig[data-row="${row}"]`)];
/** The sidebar: every word with its color, how often it comes up, and where in the note. */
function drawFound(all: string[]) {
  const where = all.map((): number[] => []);
  let length = 0;
  const walker = document.createTreeWalker(area(), NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const mark = node.parentElement!.closest<HTMLElement>('.sig');
    if (mark) where[Number(mark.dataset.row)]?.push(length);
    length += node.nodeValue!.length;
  }
  found.replaceChildren(...all.map((row, i) => {
    const item = document.createElement('li');
    const line = element('button', `s${i + 1}`) as HTMLButtonElement;
    line.type = 'button';
    line.dataset.row = String(i);
    const strip = element('span', 'strip');
    strip.ariaHidden = 'true';
    strip.append(...where[i].map((at) => { const tick = element('i', ''); tick.style.left = `${at / length * 100}%`; return tick; }));
    line.append(element('mark', 'sig', row.split(' | ')[0]), element('b', '', String(where[i].length)), strip);
    item.append(line);
    return item;
  }));
}
/** Text with its words marked. Nothing in it moves: a mark takes its padding back. */
function painted(value: string, find: ReturnType<typeof finder>, searched = value) {
  return cut(value, find(searched)).map((part) => {
    if (part.color === undefined) return document.createTextNode(part.text);
    const mark = element('mark', `sig s${part.color + 1}`, part.text);
    mark.dataset.row = String(part.row);
    return mark;
  });
}
function drawNote() {
  const find = finder(rows);
  text.replaceChildren(...sample.body.map((t) => { const p = document.createElement('p'); p.append(...painted(t, find)); return p; }));
}

/** The gaps that the button lies on are not drawn, so that each one that is seen is whole. */
function makeRoom() {
  const box = button.getBoundingClientRect();
  for (const gap of words.querySelectorAll('.word, .gap')) {
    const r = gap.getBoundingClientRect();
    gap.classList.toggle('covered', !button.hidden && r.left < box.right + 8 && r.bottom > box.top + 8 && r.top < box.bottom - 8);
  }
}
addEventListener('resize', makeRoom);
void document.fonts.ready.then(makeRoom);
function state(name: 'before' | 'after') {
  hero.classList.toggle('before', name === 'before');
  hero.classList.toggle('is-own', isOwn);
  button.hidden = name !== 'before';
  button.disabled = again.disabled = isOwn && !ownText.value.trim();
  drawFound(name === 'before' ? [] : rows);
  makeRoom();
  words.ariaHidden = name === 'before' ? 'true' : null;
  for (const word of words.querySelectorAll<HTMLButtonElement>('.word')) word.disabled = name === 'before';
  visited = { row: -1, at: -1 };
}
function plain() {
  run++;
  isOwn = false;
  own.hidden = true;
  text.hidden = false;
  $('hero-title').textContent = sample.title;
  $('hero-title').lang = text.lang = sample.lang;
  drawNote();
  drawSentence(rows);
  state('before');
  said.textContent = 'Nothing is highlighted yet.';
}

/** The small screens have no room for words that fly over the text. */
const narrow = matchMedia('(max-width: 940px)');
/** The marks sweep through the note, and its words go up into the sentence, one after another. */
async function press({ byKey = false, held = 170 } = {}) {
  const mine = ++run;
  button.classList.add('down');
  await Promise.all([wait(calm ? 0 : held), isOwn && readWords()]);
  button.classList.remove('down');
  if (mine !== run) return;
  if (isOwn) {
    if (!rows.length) { said.textContent = 'No main words yet. Write a few more sentences.'; return; }
    follows = true;
  }
  const marks = [...area().querySelectorAll<HTMLElement>('.sig')];
  const big = [...words.querySelectorAll<HTMLElement>('.word')];
  const glue = [...words.querySelectorAll<HTMLElement>('.glue')];
  const stays = byKey && (document.activeElement === button || document.activeElement === document.body);
  if (!calm) [...marks, ...big, ...glue].forEach((w) => w.classList.add('off'));
  said.textContent = '';
  state('after');
  // The button is now beside the title of the note, and the keyboard stays with it.
  if (stays) again.focus({ preventScroll: true });
  if (calm) return;
  await wait(80);
  const step = Math.min(60, 900 / marks.length);
  void (async () => {
    for (const mark of marks) {
      if (mine !== run) return;
      mark.classList.remove('off');
      await wait(step);
    }
  })();
  await wait(100);
  const landings: Promise<unknown>[] = [];
  for (const [row, word] of big.entries()) {
    if (mine !== run) return;
    const mark = marks.find((m) => Number(m.dataset.row) === row);
    // A word leaves the note after it has been marked there.
    while (mark?.classList.contains('off')) {
      await wait(20);
      if (mine !== run) return;
    }
    word.classList.remove('off');
    if (mark && !narrow.matches) {
      const from = mark.getBoundingClientRect();
      const to = word.getBoundingClientRect();
      word.classList.add('flying');
      landings.push(word.animate(
        [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.height / to.height})` }, { transform: 'none' }],
        { duration: 520, easing: 'cubic-bezier(.45, 0, .1, 1)' },
      ).finished.then(() => word.classList.remove('flying'), () => {}));
    } else {
      word.animate([{ transform: 'scale(.86)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2, .8, .2, 1)' });
      mark?.animate([{ transform: 'none' }, { boxShadow: '0 0 0 3px var(--deep)' }, { transform: 'none' }], { duration: 420 });
    }
    await wait(150);
  }
  await Promise.all(landings);
  if (mine === run) glue.forEach((g) => g.classList.remove('off'));
}
/** Back to the plain note, and once more. */
async function replay(options: { byKey?: boolean } = {}) {
  if (isOwn) plainOwn();
  else plain();
  if (options.byKey) button.focus({ preventScroll: true });
  const mine = run;
  await wait(calm ? 0 : 450);
  if (mine === run) await press(options);
}

/** Goes to the next place of a word, with the mark the plugin uses. */
function visit(row: number) {
  const all = places(row);
  if (!all.length) return;
  visited = { row, at: visited.row === row ? (visited.at + 1) % all.length : 0 };
  hero.querySelectorAll('.now').forEach((m) => m.classList.remove('now'));
  const mark = all[visited.at];
  mark.classList.add('now');
  for (const list of [words.querySelectorAll('.word'), found.querySelectorAll('button')]) list.forEach((w, i) => w.classList.toggle('chosen', i === row));
  said.textContent = `${mark.textContent}: ${visited.at + 1} of ${all.length}`;
  const box = mark.getBoundingClientRect();
  if (box.top < 0 || box.bottom > innerHeight) mark.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
}

let timer = 0;
let shown = '';
/** Finds the words of the visitor's own note and marks them. */
async function readWords() {
  const value = ownText.value;
  const mine = run;
  // The word lists are only loaded for a note of your own; the other notes were read when the page was built.
  const { find, visibleText } = await import('./find');
  if (mine !== run || !isOwn) return;
  rows = value.trim() ? find(value) : [];
  // Properties, code and comments are not searched. A line at the end needs something in it to have a height.
  $('own-paint').replaceChildren(...painted(value, finder(rows), visibleText(value)), document.createTextNode('\n'));
  $('own-paint').lang = ownText.lang = /[가-힣]/.test(value) ? 'ko' : 'en';
  if (rows.join() === shown && rows.length) words.querySelectorAll('.word').forEach((w, i) => label(w, w.textContent!, places(i).length));
  else drawSentence(rows);
  shown = rows.join();
}
function plainOwn() {
  run++;
  follows = false;
  rows = [];
  shown = '';
  // The text gives the field its height, with or without marks.
  $('own-paint').textContent = `${ownText.value}\n`;
  $('own-paint').lang = ownText.lang = /[가-힣]/.test(ownText.value) ? 'ko' : 'en';
  drawSentence(rows);
  state('before');
  said.textContent = '';
}
async function typed() {
  if (!isOwn) return;
  if (!follows || !ownText.value.trim()) return plainOwn();
  words.querySelector('.chosen')?.classList.remove('chosen');
  said.textContent = '';
  const mine = ++run;
  await readWords();
  if (mine !== run || !isOwn) return;
  if (rows.length) state('after');
  else plainOwn();
}
function openOwn() {
  isOwn = true;
  text.hidden = true;
  own.hidden = false;
  $('hero-title').textContent = 'Your own note';
  $('hero-title').lang = 'en';
  plainOwn();
  ownText.focus({ preventScroll: true });
}

let touched = false;
const touch = () => { touched = true; };
// Who is here with the keyboard presses it themselves.
hero.addEventListener('focusin', touch);
// A click by a key has no count.
button.addEventListener('click', (event) => { touch(); void press({ byKey: event.detail === 0 }); });
again.addEventListener('click', (event) => { touch(); void (button.hidden ? replay : press)({ byKey: event.detail === 0 }); });
undo.addEventListener('click', () => { touch(); if (isOwn) plainOwn(); else plain(); button.focus({ preventScroll: true }); });
words.addEventListener('click', (event) => {
  const word = (event.target as Element).closest<HTMLElement>('.word');
  if (word) { touch(); visit(Number(word.dataset.row)); }
});
found.addEventListener('click', (event) => {
  const line = (event.target as Element).closest<HTMLElement>('button');
  if (line) { touch(); visit(Number(line.dataset.row)); }
});
ownText.addEventListener('input', () => {
  clearTimeout(timer);
  if (follows) {
    // The text is drawn at once, with the words that are known. New ones are looked for when the typing rests.
    $('own-paint').replaceChildren(...painted(ownText.value, finder(rows)), document.createTextNode('\n'));
    timer = window.setTimeout(typed, 180);
  }
  else void typed();
});
tabs.forEach((tab) => tab.addEventListener('click', async () => {
  touch();
  clearTimeout(timer);
  tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
  if (tab.dataset.sample === 'own') return openOwn();
  sample = SAMPLES.find((n) => n.id === tab.dataset.sample)!;
  rows = JSON.parse(tab.dataset.rows!);
  plain();
  const mine = run;
  await wait(calm ? 0 : 450);
  if (mine === run) void press();
}));

// It presses itself once, after the plain note has been seen.
if (hero.classList.contains('before')) {
  plain();
  const start = async () => {
    await wait(1000);
    if (touched) return;
    // A pointer shows that it is a button that does this.
    const to = button.getBoundingClientRect();
    const box = ghost.parentElement!.getBoundingClientRect();
    const x = to.left - box.left + to.width * .62;
    const y = to.top - box.top + to.height * .55;
    const at = (dx: number, dy: number, scale = 1) => `translate(${x + dx}px, ${y + dy}px) scale(${scale})`;
    await ghost.animate([{ transform: at(170, 150), opacity: 0 }, { opacity: 1, offset: .25 }, { transform: at(0, 0), opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.4, 0, .1, 1)', fill: 'forwards' }).finished;
    if (!touched) {
      ghost.animate([{ transform: at(0, 0, .86) }, { transform: at(0, 0, .86) }], { duration: 300 });
      void press({ held: 280 });
      await wait(380);
    }
    ghost.animate([{ transform: at(0, 0), opacity: 1 }, { transform: at(0, 0), opacity: 0 }], { duration: 250, fill: 'forwards' });
  };
  if (document.hidden) document.addEventListener('visibilitychange', start, { once: true });
  else void document.fonts.ready.then(start);
} else {
  drawNote();
  drawSentence(rows);
  state('after');
}
