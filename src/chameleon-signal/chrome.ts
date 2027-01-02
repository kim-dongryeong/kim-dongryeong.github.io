// The demo on the page itself, drawn like in the extension: Chrome colors the text, and no element is changed.
import { COLORS } from './colors';
import { smartFinder } from './paint';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

document.querySelectorAll<HTMLInputElement>('input[name=palette]').forEach((r) => r.addEventListener('change', () => (root.dataset.palette = r.value)));
document.querySelectorAll<HTMLInputElement>('input[name=style]').forEach((r) => r.addEventListener('change', () => (root.dataset.style = r.value)));
addEventListener('pageshow', () => {
  root.dataset.palette = document.querySelector<HTMLInputElement>('input[name=palette]:checked')?.value ?? 'vivid';
  root.dataset.style = document.querySelector<HTMLInputElement>('input[name=style]:checked')?.value ?? 'fill';
});

if (!('highlights' in CSS)) $('here').hidden = true;
else {
  const field = $<HTMLInputElement>('here-word');
  const tell = $('here-tell');
  const bar = $('here-bar');
  const list = $('here-list');
  const hint = tell.textContent!;
  let rows: string[] = [];
  let ranges: { row: number; range: Range }[] = [];
  let current = -1;
  let frame: HTMLElement | null = null;
  document.head.append(Object.assign(document.createElement('style'), { textContent: Array.from({ length: COLORS }, (_, i) => `::highlight(here-${i + 1}){background-color:var(--c${i + 1});color:var(--t${i + 1})}`).join('') }));

  const unframe = () => { frame?.remove(); frame = null; current = -1; };
  function draw(shown: string[]) {
    unframe();
    for (let i = 1; i <= COLORS; i++) CSS.highlights.delete(`here-${i}`);
    ranges = [];
    if (!shown.length) return;
    const nodes: Text[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, (node) => {
      const parent = node.parentElement!;
      // The demo in its window has words of its own, and what cannot be seen is not counted.
      if (!node.nodeValue!.trim() || parent.closest('script, style, .win, .here-bar, #here-tell, [hidden], .sr, .skip, option') || !parent.checkVisibility?.({ visibilityProperty: true })) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    });
    for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node as Text);
    const find = smartFinder(shown, nodes.map((n) => n.data).join('\n'));
    const sets = new Map<number, Highlight>();
    for (const node of nodes) for (const m of find(node.data)) {
      const range = document.createRange();
      range.setStart(node, m.from);
      range.setEnd(node, m.to);
      ranges.push({ row: m.row, range });
      const slot = (m.row % COLORS) + 1;
      if (!sets.has(slot)) sets.set(slot, new Highlight());
      sets.get(slot)!.add(range);
    }
    for (const [slot, set] of sets) CSS.highlights.set(`here-${slot}`, set);
  }
  const count = (row: number) => ranges.filter((r) => r.row === row).length;
  function show() {
    draw(rows);
    bar.hidden = !rows.length;
    list.replaceChildren(...rows.map((row, i) => {
      const item = document.createElement('li');
      const button = Object.assign(document.createElement('button'), { type: 'button', className: `s${(i % COLORS) + 1}` });
      button.append(row, Object.assign(document.createElement('span'), { textContent: String(count(i)) }));
      button.setAttribute('aria-label', `${row}, ${count(i)} on this page. Go to the next one.`);
      button.addEventListener('click', () => go(1, i));
      item.append(button);
      return item;
    }));
  }
  function go(step: 1 | -1, row = -1) {
    const pool = ranges.map((r, i) => ({ ...r, i })).filter((r) => row < 0 || r.row === row);
    if (!pool.length) return;
    const at = pool.findIndex((r) => r.i === current);
    const next = at >= 0 ? pool[(at + step + pool.length) % pool.length] : pool.find((r) => r.range.getBoundingClientRect().top > 0) ?? pool[0];
    unframe();
    current = next.i;
    const box = next.range.getBoundingClientRect();
    frame = Object.assign(document.createElement('div'), { className: 'here-frame' });
    frame.style.cssText = `left:${box.left + scrollX - 3}px;top:${box.top + scrollY - 2}px;width:${box.width + 6}px;height:${box.height + 4}px`;
    document.body.append(frame);
    scrollTo({ top: box.top + scrollY - innerHeight / 2, behavior: calm ? 'auto' : 'smooth' });
  }
  field.addEventListener('input', () => {
    const word = field.value.trim();
    if (!word) { show(); tell.textContent = hint; return; }
    draw([...rows, word]);
    const n = count(rows.length);
    tell.textContent = n ? `${n} ${n === 1 ? 'match' : 'matches'} on this page. Press Enter to keep it and scroll.` : 'Not on this page yet.';
  });
  $('here-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const word = field.value.trim();
    if (!word) return;
    field.value = '';
    if (!rows.some((row) => row.toLowerCase() === word.toLowerCase())) rows.push(word);
    show();
    tell.textContent = 'It stays while you scroll. The bar at the bottom goes from one place to the next.';
  });
  $('here-previous').addEventListener('click', () => go(-1));
  $('here-next').addEventListener('click', () => go(1));
  $('here-clear').addEventListener('click', () => { rows = []; show(); tell.textContent = hint; });
  addEventListener('resize', unframe);
}
