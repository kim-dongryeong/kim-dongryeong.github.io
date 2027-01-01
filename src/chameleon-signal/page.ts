import './hero';
import { COLORS } from './colors';
import { cut, finder } from './paint';
import { HERO, LONG, type LongNote } from './texts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const reveal = (...ids: string[]) => ids.forEach((id) => ($(id).hidden = false));
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const aliases = (row: string) => row.split('|').map((a) => a.trim()).filter(Boolean);
/** "1 place", "3 places" */
const places = (n: number) => (n === 1 ? '1 place' : `${n} places`);

const CROSS = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m2.5 2.5 7 7m0-7-7 7"/></svg>';
const has = (rows: string[], word: string) => rows.some((row) => aliases(row).some((a) => same(a, word)));

interface Hit { row: number; color: number; at: number; word: string }
/** Where in a note, from 0 to 1, each match is. */
function hitsIn(body: string[], find: ReturnType<typeof finder>): Hit[] {
  const length = body.join('\n\n').length;
  let start = 0;
  return body.flatMap((t) => {
    const hits = find(t).map((m) => ({ row: m.row, color: m.color, at: (start + m.from) / length, word: t.slice(m.from, m.to) }));
    start += t.length + 2;
    return hits;
  });
}
const ticks = (hits: Hit[]) => hits.map((h) => {
  const tick = document.createElement('i');
  tick.className = `tick s${h.color + 1}`;
  tick.style.setProperty('--at', h.at.toFixed(4));
  return tick;
});

/** Writes text with its highlights into a paragraph. Words of the rows in `fresh` are drawn in, one after another. */
function paint(target: HTMLElement, text: string, find: ReturnType<typeof finder>, fresh: Set<number>, counter: { n: number }) {
  target.replaceChildren(...cut(text, find(text)).map((part) => {
    if (part.color === undefined) return document.createTextNode(part.text);
    const mark = document.createElement('mark');
    mark.className = `sig s${part.color + 1}`;
    mark.dataset.row = String(part.row);
    mark.textContent = part.text;
    if (fresh.has(part.row!)) {
      mark.classList.add('fresh');
      mark.style.setProperty('--n', String(Math.min(counter.n++, 8)));
    }
    return mark;
  }));
}

/** Adds the word on the first free row, or takes it away, like the plugin's command. Rows keep their colors. */
function toggle(rows: string[], word: string): { rows: string[]; row: number | null } {
  const at = rows.findIndex((row) => aliases(row).some((a) => same(a, word)));
  const next = [...rows];
  if (at >= 0) {
    next[at] = aliases(next[at]).filter((a) => !same(a, word)).join(' | ');
    while (next.length && !next[next.length - 1]) next.pop();
    return { rows: next, row: null };
  }
  const free = next.findIndex((row) => !row);
  const row = free < 0 ? next.length : free;
  next[row] = word;
  return { rows: next, row };
}

/* ---------- The note at the top ---------- */
{
  const text = $('demo-text');
  const pills = document.querySelector<HTMLElement>('#demo .pills')!;
  const input = $<HTMLInputElement>('demo-add');
  const status = $('demo-status');
  let rows = [...HERO.rows];
  const paragraphs = [...text.children] as HTMLElement[];

  const count = (word: string, whole = false) => HERO.body.reduce((n, t) => n + finder([word], whole)(t).length, 0);
  /** What the note says about a word that was just added. */
  const report = (word: string) => {
    const n = count(word);
    if (!n) return `“${word}” is not in this note. Try a word you can see.`;
    return `“${word}” is in ${places(n)}${count(word, true) < n ? ', also inside longer words. A setting limits it to whole words' : ''}.`;
  };
  function draw(fresh = new Set<number>()) {
    const find = finder(rows);
    const counter = { n: 0 };
    paragraphs.forEach((p, i) => paint(p, HERO.body[i], find, fresh, counter));
    pills.querySelectorAll('.pill').forEach((p) => p.remove());
    rows.forEach((row, i) => {
      if (!row) return;
      const pill = document.createElement('span');
      pill.className = `pill s${(i % COLORS) + 1}`;
      pill.append(row);
      const x = document.createElement('button');
      x.type = 'button';
      x.setAttribute('aria-label', `Remove ${row}`);
      x.innerHTML = CROSS;
      x.addEventListener('click', (event) => {
        rows[i] = '';
        while (rows.length && !rows[rows.length - 1]) rows.pop();
        draw();
        status.textContent = `“${row}” is no longer highlighted.`;
        // With the keyboard, go on from the next word. After a tap, focusing the field would open the phone's keyboard.
        if (event.detail === 0) (pills.querySelectorAll<HTMLElement>('.pill button')[rows.slice(0, i).filter(Boolean).length] ?? input).focus({ preventScroll: true });
      });
      pill.append(x);
      pills.insertBefore(pill, input);
    });
  }
  function use(word: string) {
    const result = toggle(rows, word);
    rows = result.rows;
    draw(result.row === null ? undefined : new Set([result.row]));
    if (result.row === null) status.textContent = `“${word}” is no longer highlighted.`;
    else status.textContent = report(word);
  }

  /** The word under the pointer, or null between words. */
  function wordAt(event: MouseEvent): string | null {
    const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
    const position = doc.caretPositionFromPoint?.(event.clientX, event.clientY);
    const range = position ? null : document.caretRangeFromPoint?.(event.clientX, event.clientY);
    const node = position?.offsetNode ?? range?.startContainer;
    const offset = position?.offset ?? range?.startOffset ?? 0;
    if (!node || node.nodeType !== Node.TEXT_NODE || !text.contains(node)) return null;
    const value = node.nodeValue ?? '';
    for (const m of value.matchAll(/[\p{L}\p{N}]+/gu)) {
      if (m.index > offset || m.index + m[0].length < offset) continue;
      const box = document.createRange();
      box.setStart(node, m.index);
      box.setEnd(node, m.index + m[0].length);
      return [...box.getClientRects()].some((r) => event.clientX >= r.left - 3 && event.clientX <= r.right + 3 && event.clientY >= r.top - 4 && event.clientY <= r.bottom + 4) ? m[0] : null;
    }
    return null;
  }

  text.addEventListener('click', (event) => {
    if (!getSelection()?.isCollapsed) return;
    const word = wordAt(event);
    if (!word) return;
    use(word);
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.isComposing) {
      input.value = '';
      status.textContent = '';
      draw();
    }
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    const word = input.value.trim();
    if (!word) return;
    input.value = '';
    if (aliases(word).every((a) => has(rows, a))) {
      draw();
      status.textContent = `“${word}” is already highlighted.`;
    } else use(word);
  });
  // While a word is being typed it already lights up, in the color it is going to get.
  input.addEventListener('input', () => {
    const word = input.value.trim();
    if (!word) return draw();
    const { rows: next, row } = toggle(rows, word);
    if (row === null || aliases(word).every((a) => has(rows, a))) {
      draw();
      status.textContent = `“${word}” is already highlighted.`;
      return;
    }
    const kept = rows;
    rows = next;
    const find = finder(next);
    paragraphs.forEach((p, i) => paint(p, HERO.body[i], find, new Set(), { n: 0 }));
    rows = kept;
    const n = count(word);
    status.textContent = n ? `“${word}” is in ${places(n)}. Press Enter to keep it.` : '';
  });
  input.addEventListener('blur', () => {
    if (!input.value) return;
    input.value = '';
    status.textContent = '';
    draw();
  });
  reveal('demo-add', 'demo-hint');
  draw();
  if (matchMedia('(pointer: coarse)').matches) $('demo-hint').textContent = 'Tap any word in the note to highlight it. Tap it again to stop.';
}

/* ---------- The long notes and the panel ---------- */
{
  const text = $('reader-text');
  const scroll = $('reader-scroll');
  const list = $('rows');
  const overview = $('overview');
  const tabs = [...$('tabs').querySelectorAll<HTMLButtonElement>('[role=tab]')];
  let note: LongNote = LONG[0];
  const rowsOf = new Map(LONG.map((n) => [n.id, [...n.rows]]));
  const status = $('panel-status');
  const sight = Object.assign(document.createElement('span'), { className: 'sight' });
  let current = -1;
  /** Whether next and previous stay with the row of the current word. */
  let only = false;
  let marks: HTMLElement[] = [];

  function draw(fresh = new Set<number>()) {
    const rows = rowsOf.get(note.id)!;
    const find = finder(rows);
    const hits = hitsIn(note.body, find);
    const counter = { n: 0 };
    text.replaceChildren(...note.body.map((t) => {
      const p = document.createElement('p');
      paint(p, t, find, fresh, counter);
      return p;
    }));
    marks = [...text.querySelectorAll<HTMLElement>('.sig')];
    overview.replaceChildren(sight, ...ticks(hits));
    list.replaceChildren(...rows.flatMap((row, i) => {
      if (!row) return [];
      const own = hits.filter((h) => h.row === i);
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `row s${(i % COLORS) + 1}`;
      button.disabled = !own.length;
      button.setAttribute('aria-label', `${aliases(row).join(', ')}: ${own.length ? `${places(own.length)}. Go to the next one.` : 'not in this note'}`);
      const head = document.createElement('span');
      head.className = 'row-head';
      const names = document.createElement('span');
      names.className = 'names';
      const words = aliases(row);
      names.append(...words.flatMap((a) => {
        const mark = Object.assign(document.createElement('mark'), { className: `sig s${(i % COLORS) + 1}`, textContent: a });
        // With several words in a row, each one says how often it is in the note.
        return words.length > 1 ? [mark, Object.assign(document.createElement('small'), { textContent: String(own.filter((h) => same(h.word, a)).length) })] : [mark];
      }));
      const count = Object.assign(document.createElement('span'), { className: 'count', textContent: String(own.length) });
      count.dataset.count = String(i);
      count.dataset.all = String(own.length);
      head.append(names, count);
      const strip = document.createElement('span');
      strip.className = 'strip';
      strip.append(...ticks(own));
      button.append(head, strip);
      button.addEventListener('click', () => jump(i));
      li.append(button);
      if (i >= note.rows.length) {
        li.className = 'own';
        const drop = document.createElement('button');
        drop.type = 'button';
        drop.className = 'drop';
        drop.setAttribute('aria-label', `Remove ${row}`);
        drop.innerHTML = CROSS;
        drop.addEventListener('click', (event) => {
          rows[i] = '';
          redraw();
          status.textContent = `“${row}” is no longer highlighted.`;
          if (event.detail === 0) $('panel-add').querySelector('input')!.focus({ preventScroll: true });
        });
        li.append(drop);
      }
      return [li];
    }));
  }
  const placeOf = (mark: HTMLElement) => {
    const before = document.createRange();
    before.setStart(text, 0);
    before.setEndBefore(mark);
    return before.toString().length;
  };
  /** After a change of the list: goes to the new word, or stays with the word that is nearest to where one was. */
  function redraw(added = -1) {
    const was = marks[current] ? placeOf(marks[current]) : 0;
    const row = marks[current] ? rowOf(marks[current]) : -1;
    draw(added < 0 ? undefined : new Set([added]));
    current = -1;
    const target = marks.find((m) => rowOf(m) === added);
    if (target) {
      only = false;
      return go(target);
    }
    const nearest = marks.map((m) => ({ m, far: Math.abs(placeOf(m) - was) })).sort((a, b) => a.far - b.far)[0];
    if (nearest && rowOf(nearest.m) !== row) only = false;
    if (nearest) go(nearest.m, false);
    else report();
  }
  const rowOf = (mark: HTMLElement) => Number(mark.dataset.row);
  function jump(row: number) {
    const own = marks.filter((m) => rowOf(m) === row);
    if (!own.length) return;
    only = true;
    go(own.find((m) => marks.indexOf(m) > current) ?? own[0]);
  }
  /** The next or previous word, from the current one on, and around at the end. */
  function step(direction: 1 | -1) {
    const pool = only && current >= 0 ? marks.filter((m) => rowOf(m) === rowOf(marks[current])) : marks;
    if (!pool.length) return;
    const at = current < 0 ? (direction === 1 ? -1 : 0) : pool.indexOf(marks[current]);
    go(pool[(at + direction + pool.length) % pool.length]);
  }
  function go(target: HTMLElement, scrolls = true) {
    current = marks.indexOf(target);
    text.querySelector('.now')?.classList.remove('now');
    target.classList.add('now');
    report();
    if (!scrolls) return;
    const top = target.getBoundingClientRect().top - scroll.getBoundingClientRect().top + scroll.scrollTop;
    scroll.scrollTo({ top: top - scroll.clientHeight / 2, behavior: calm ? 'auto' : 'smooth' });
  }
  /** Says which word it is: in the bar, in its row, and on the strip. */
  function report() {
    const target = marks[current];
    list.querySelectorAll<HTMLElement>('[data-count]').forEach((c) => (c.textContent = c.dataset.all!));
    list.querySelectorAll('.current').forEach((r) => r.classList.remove('current'));
    overview.querySelector('.tick.now')?.classList.remove('now');
    $('finder').hidden = !target;
    if (!target) return;
    const row = rowOf(target);
    const own = marks.filter((m) => rowOf(m) === row);
    const count = list.querySelector<HTMLElement>(`[data-count="${row}"]`)!;
    count.textContent = `${own.indexOf(target) + 1}/${own.length}`;
    count.closest('.row')!.classList.add('current');
    overview.querySelectorAll('.tick')[current]?.classList.add('now');
    $('finder-word').replaceChildren(Object.assign(document.createElement('mark'), { className: `sig s${(row % COLORS) + 1}`, textContent: target.textContent }));
    $('finder-count').textContent = only ? `${own.indexOf(target) + 1} of ${own.length}` : `${current + 1} of ${marks.length} in all`;
    $('finder-only').setAttribute('aria-pressed', String(only));
  }
  /** Marks the part of the strip that is on screen. */
  function look() {
    const all = scroll.scrollHeight;
    sight.style.left = `${(scroll.scrollTop / all) * 100}%`;
    sight.style.width = `${(scroll.clientHeight / all) * 100}%`;
  }
  scroll.addEventListener('scroll', look, { passive: true });
  addEventListener('resize', look);
  overview.addEventListener('click', (event) => {
    const box = overview.getBoundingClientRect();
    const at = (event.clientX - box.left) / box.width;
    scroll.scrollTo({ top: at * scroll.scrollHeight - scroll.clientHeight / 2, behavior: calm ? 'auto' : 'smooth' });
  });
  function open(id: string) {
    note = LONG.find((n) => n.id === id)!;
    current = -1;
    tabs.forEach((t) => {
      const on = t.dataset.note === id;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    $('reader-title').textContent = note.title;
    $('reader-note').lang = note.lang;
    $('panel').lang = note.lang;
    $('reader').setAttribute('aria-labelledby', `tab-${id}`);
    status.textContent = '';
    scroll.scrollTop = 0;
    only = false;
    draw();
    // The first word is marked from the start, so that it is clear what the bar does.
    if (marks[0]) go(marks[0], false);
    look();
  }
  $('reader').setAttribute('role', 'tabpanel');
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => open(tab.dataset.note!));
    tab.addEventListener('keydown', (event) => {
      const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      const edge = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
      if (!step && edge === null) return;
      event.preventDefault();
      const next = tabs[edge ?? (i + step + tabs.length) % tabs.length];
      next.focus();
      open(next.dataset.note!);
    });
  });
  $('finder-prev').addEventListener('click', () => step(-1));
  $('finder-next').addEventListener('click', () => step(1));
  $('finder-only').addEventListener('click', () => { only = !only; report(); });
  $('panel-add').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = $('panel-add').querySelector('input')!;
    const word = aliases(input.value).join(' | ');
    if (!word) return;
    const rows = rowsOf.get(note.id)!;
    if (aliases(word).every((a) => has(rows, a))) {
      status.textContent = `“${word}” is already highlighted.`;
      return;
    }
    input.value = '';
    rows.push(word);
    redraw(rows.length - 1);
    const n = marks.filter((m) => m.dataset.row === String(rows.length - 1)).length;
    status.textContent = n ? `“${word}” is in ${places(n)}.` : `“${word}” is not in this note.`;
  });
  reveal('tabs', 'panel-add');
  open(note.id);
  document.fonts?.ready.then(look);
}

/* ---------- One list for two notes ---------- */
{
  const list = $('team-words');
  const rows = [...list.children].map((c) => c.textContent!);
  const off = new Set<number>();
  const notes = [...document.querySelectorAll<HTMLElement>('[data-team]')];
  const draw = (fresh = new Set<number>()) => {
    const find = finder(rows.map((row, i) => (off.has(i) ? '' : row)));
    notes.forEach((n) => paint(n, n.dataset.team!, find, fresh, { n: 0 }));
  };
  list.replaceChildren(...rows.map((row, i) => {
    const button = Object.assign(document.createElement('button'), { type: 'button', className: `pill s${i + 1}`, textContent: row });
    button.setAttribute('aria-pressed', 'true');
    button.addEventListener('click', () => {
      const back = off.delete(i);
      if (!back) off.add(i);
      button.setAttribute('aria-pressed', String(back));
      draw(back ? new Set([i]) : undefined);
    });
    return button;
  }));
}

/* ---------- The look of a single note ---------- */
{
  const card = $('festival');
  const palettes = [...card.querySelectorAll<HTMLButtonElement>('[data-note-palette]')];
  const looks = [...card.querySelectorAll<HTMLButtonElement>('[data-note-look]')];
  const press = (all: HTMLButtonElement[], one: HTMLButtonElement) => all.forEach((b) => b.setAttribute('aria-pressed', String(b === one)));
  palettes.forEach((b) => b.addEventListener('click', () => { card.dataset.palette = b.dataset.notePalette; press(palettes, b); }));
  looks.forEach((b) => b.addEventListener('click', () => { card.dataset.look = b.dataset.noteLook; press(looks, b); }));
  reveal('only-here');
}

/* ---------- Colors, style and theme ---------- */
{
  const radios = [...document.querySelectorAll<HTMLInputElement>('input[name=palette]')];
  const setPalette = (id: string) => {
    root.dataset.palette = id;
    radios.forEach((r) => (r.checked = r.value === id));
  };
  radios.forEach((r) => r.addEventListener('change', () => setPalette(r.value)));
  document.querySelectorAll<HTMLInputElement>('input[name=style]').forEach((r) => r.addEventListener('change', () => (root.dataset.style = r.value)));
  // A browser may restore form fields after going back.
  addEventListener('pageshow', () => {
    setPalette(radios.find((r) => r.checked)?.value ?? 'vivid');
    root.dataset.style = document.querySelector<HTMLInputElement>('input[name=style]:checked')?.value ?? 'fill';
  });

  const theme = $<HTMLButtonElement>('theme');
  const label = () => (theme.textContent = root.dataset.theme === 'dark' ? 'Light' : 'Dark');
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    label();
    dispatchEvent(new Event('note-theme'));
  });
  label();
  reveal('theme');
}

/* ---------- Copying, and the film ---------- */
{
  reveal('copy');

  $('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(`${$('yaml').textContent}\n`);
      $('copy').textContent = $('copy-status').textContent = 'List copied';
    } catch {
      getSelection()?.selectAllChildren($('yaml'));
      $('copy').textContent = 'Could not copy. The list is selected, copy it yourself.';
    }
    setTimeout(() => { $('copy').textContent = 'Copy list'; $('copy-status').textContent = ''; }, 2400);
  });

  const films = [...document.querySelectorAll<HTMLVideoElement>('.film video')];
  const toggleFilm = $('film-toggle');
  let wanted = !calm;
  let visible = false;
  const steps = [...$('steps').children];
  // The explanation below follows what is happening in the recording.
  for (const film of films) {
    film.defaultPlaybackRate = film.playbackRate = 0.8;
    film.addEventListener('timeupdate', () => {
      const at = film.currentTime - (film.classList.contains('tall-film') ? 1.4 : 0);
      const now = at < 3.3 ? 0 : at < 10 ? 1 : 2;
      steps.forEach((s, i) => s.classList.toggle('on', i === now));
    });
  }
  const update = () => {
    $('steps').classList.toggle('playing', wanted && visible);
    for (const film of films) {
      const shown = film.offsetParent !== null;
      if (wanted && visible && shown) film.play().catch(() => {});
      else film.pause();
    }
    toggleFilm.textContent = wanted ? 'Pause' : 'Play';
  };
  toggleFilm.addEventListener('click', () => { wanted = !wanted; visible = true; update(); });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }, { threshold: 0.25 }).observe(films[0].parentElement!);
  addEventListener('note-theme', update);
  matchMedia('(max-width: 700px)').addEventListener('change', update);
  reveal('film-toggle');
  update();
}
