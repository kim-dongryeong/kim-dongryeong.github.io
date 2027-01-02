// The demo at the top: the side panel next to an article. Pointing at a word shows it, a click keeps it.
import { ARTICLE } from './article';
import { cut, finder } from './paint';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const text = $('web-text');
const parts = [$('web-title'), ...text.children];
const status = $('web-status');
const input = $<HTMLInputElement>('web-add');
const all = $<HTMLButtonElement>('web-all');
const arrows = [$<HTMLButtonElement>('web-previous'), $<HTMLButtonElement>('web-next')];
const chips = [...$('chips').querySelectorAll<HTMLButtonElement>('button')];
const TEXT = [ARTICLE.title, ...ARTICLE.body].join('\n\n');
const words = chips.map((chip) => chip.dataset.word!);
const hint = status.textContent!;
const touch = matchMedia('(pointer: coarse)').matches;

/** Kept words by color. A word of the list always has the color of its place in the list. */
let kept: string[] = words.filter((_, i) => chips[i].getAttribute('aria-pressed') === 'true');
let current = -1;
let shown = '';
const count = (word: string) => finder([word], true)(TEXT).length;
const places = (n: number) => (n === 1 ? '1 match' : `${n} matches`);

function draw(rows: string[], fresh = false) {
  const key = JSON.stringify(rows);
  if (key === shown && current < 0) return;
  shown = key;
  const find = finder(rows.map((row) => row ?? ''), true);
  let n = 0;
  [ARTICLE.title, ...ARTICLE.body].forEach((t, i) => {
    parts[i].replaceChildren(...cut(t, find(t)).map((part) => {
      if (part.color === undefined) return document.createTextNode(part.text);
      const mark = Object.assign(document.createElement('mark'), { className: `sig s${part.color + 1}${fresh ? ' fresh' : ''}`, textContent: part.text });
      mark.style.setProperty('--n', String(Math.min(n++, 8)));
      return mark;
    }));
  });
  current = -1;
}
function settle(message = '') {
  draw(kept);
  chips.forEach((chip, i) => chip.setAttribute('aria-pressed', String(kept[i] === words[i])));
  const some = kept.some(Boolean);
  arrows.forEach((arrow) => (arrow.disabled = !some));
  all.textContent = words.every((word, i) => kept[i] === word) ? 'Remove all' : 'Find keywords';
  status.textContent = message || (some ? 'Kept. The arrows go from one to the next.' : hint);
}
const withWord = (i: number, word: string) => { const rows = [...kept]; rows[i] = word; return rows; };
const ownPlace = () => { let i = words.length; while (kept[i]) i++; return i; };

chips.forEach((chip, i) => {
  const preview = () => { if (kept[i]) return; draw(withWord(i, words[i])); status.textContent = `“${words[i]}”: ${places(count(words[i]))}. Click to keep it.`; };
  chip.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') preview(); });
  chip.addEventListener('pointerleave', () => settle());
  chip.addEventListener('focus', () => { if (chip.matches(':focus-visible')) preview(); });
  chip.addEventListener('blur', () => settle());
  chip.addEventListener('click', () => {
    if (kept[i]) delete kept[i]; else kept[i] = words[i];
    settle(kept[i] ? `“${words[i]}” stays highlighted.` : `“${words[i]}” is no longer highlighted.`);
  });
});
all.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse' && all.textContent !== 'Remove all') draw(words.map((word, i) => kept[i] ?? word)); });
all.addEventListener('pointerleave', () => { if (shown !== JSON.stringify(kept)) settle(); });
all.addEventListener('click', () => {
  const off = all.textContent === 'Remove all';
  const before = shown;
  kept = off ? [] : words.map((word, i) => kept[i] ?? word).concat(kept.slice(words.length));
  settle(off ? '' : `${words.length} words highlighted. The arrows go from one to the next.`);
  if (!off && before === '[]') { shown = ''; draw(kept, true); }
});
input.addEventListener('input', () => {
  const word = input.value.trim();
  if (!word) return settle();
  const n = count(word);
  draw(withWord(ownPlace(), word));
  status.textContent = n ? `“${word}”: ${places(n)}. Press Enter to keep it.` : `“${word}” is not in this article.`;
});
input.addEventListener('keydown', (event) => {
  if (event.isComposing) return;
  if (event.key === 'Escape') { input.value = ''; settle(); }
  const word = input.value.trim();
  if (event.key !== 'Enter' || !word) return;
  input.value = '';
  if (!count(word)) return settle(`“${word}” is not in this article.`);
  const at = words.findIndex((w) => w.toLowerCase() === word.toLowerCase());
  kept[at < 0 ? ownPlace() : at] = at < 0 ? word : words[at];
  settle(`“${word}” stays highlighted.`);
});
input.addEventListener('blur', () => { if (input.value) { input.value = ''; settle(); } });
arrows.forEach((arrow, k) => arrow.addEventListener('click', (event) => {
  const marks = parts.flatMap((part) => [...part.querySelectorAll<HTMLElement>('.sig')]);
  if (!marks.length) return;
  const was = current;
  current = was < 0 ? (k ? 0 : marks.length - 1) : (was + (k ? 1 : -1) + marks.length) % marks.length;
  marks[was]?.classList.remove('now');
  marks[current].classList.add('now');
  status.textContent = `${current + 1} of ${marks.length}: “${marks[current].textContent}”`;
  const box = marks[current].getBoundingClientRect();
  if (event.isTrusted && (box.top < 0 || box.bottom > innerHeight)) marks[current].scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
}));
if (touch) status.textContent = 'Tap a word to highlight it in the article.';
document.querySelectorAll<HTMLElement>('.js-start').forEach((e) => (e.hidden = false));
settle(touch ? status.textContent! : hint);

/* It plays once by itself: point at a word, find the keywords, go to the next match. Whoever touches it takes over. */
const browser = $('browser');
if (browser.classList.contains('waiting')) {
  const ghost = $('ghost');
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  const plain = () => { kept = []; settle(); browser.classList.remove('waiting'); };
  let stopped = false;
  let at = '';
  const stop = (event: Event) => {
    if (stopped || !event.isTrusted) return;
    stopped = true;
    ghost.getAnimations().forEach((a) => a.cancel());
    browser.querySelectorAll('.pointed').forEach((e) => e.classList.remove('pointed'));
    settle();
  };
  // Before the handlers of the controls, so that what the visitor does is not undone.
  for (const type of ['pointerdown', 'keydown', 'focusin']) browser.addEventListener(type, stop, { capture: true });
  browser.querySelector('aside')!.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') stop(event); }, { capture: true });
  const moveTo = async (target: HTMLElement) => {
    const to = target.getBoundingClientRect();
    const box = browser.getBoundingClientRect();
    const next = `translate(${to.left - box.left + to.width * .6 - 6}px, ${to.top - box.top + to.height * .55 - 3}px)`;
    const from = at || `${next} translate(-160px, 130px)`;
    await ghost.animate([{ transform: from, opacity: at ? 1 : 0 }, { transform: next, opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.4, 0, .1, 1)', fill: 'forwards' }).finished.catch(() => {});
    at = next;
  };
  const press = async (button: HTMLButtonElement) => {
    button.classList.add('pointed');
    await wait(160);
    button.classList.remove('pointed');
    if (!stopped) button.click();
  };
  const play = async () => {
    await wait(900);
    if (stopped) return;
    await moveTo(chips[1]);
    if (stopped) return;
    chips[1].classList.add('pointed');
    draw(withWord(1, words[1]));
    status.textContent = `“${words[1]}”: ${places(count(words[1]))}. Click to keep it.`;
    await wait(1300);
    if (stopped) return;
    chips[1].classList.remove('pointed');
    settle();
    await moveTo(all);
    if (stopped) return;
    await press(all);
    await wait(1500);
    if (stopped) return;
    await moveTo(arrows[1]);
    for (let i = 0; i < 3 && !stopped; i++) { await press(arrows[1]); await wait(850); }
    if (!stopped) ghost.animate([{ transform: at, opacity: 1 }, { transform: at, opacity: 0 }], { duration: 250, fill: 'forwards' });
    stopped = true;
  };
  plain();
  // Not before the demo can be seen.
  const seen = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    seen.disconnect();
    void document.fonts.ready.then(play);
  }, { threshold: .6 });
  // On a phone the window is taller than the screen, so what counts is the part where it happens.
  seen.observe(browser.querySelector('.tools')!);
}

/* Palettes, styles, and light or dark */
document.querySelectorAll<HTMLInputElement>('input[name=palette]').forEach((r) => r.addEventListener('change', () => (root.dataset.palette = r.value)));
document.querySelectorAll<HTMLInputElement>('input[name=style]').forEach((r) => r.addEventListener('change', () => (root.dataset.style = r.value)));
addEventListener('pageshow', () => {
  root.dataset.palette = document.querySelector<HTMLInputElement>('input[name=palette]:checked')?.value ?? 'vivid';
  root.dataset.style = document.querySelector<HTMLInputElement>('input[name=style]:checked')?.value ?? 'fill';
});
