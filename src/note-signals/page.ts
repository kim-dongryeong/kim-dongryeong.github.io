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

interface Hit { row: number; color: number; at: number }
/** Where in a note, from 0 to 1, each match is. */
function hitsIn(body: string[], find: ReturnType<typeof finder>): Hit[] {
  const length = body.join('\n\n').length;
  let start = 0;
  return body.flatMap((t) => {
    const hits = find(t).map((m) => ({ row: m.row, color: m.color, at: (start + m.from) / length }));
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
  let touched = false;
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
    $('demo-strip').replaceChildren(...ticks(hitsIn(HERO.body, find)));
    pills.querySelectorAll('.pill').forEach((p) => p.remove());
    rows.forEach((row, i) => {
      if (!row) return;
      const pill = document.createElement('span');
      pill.className = `pill s${(i % 8) + 1}`;
      pill.append(row);
      const x = document.createElement('button');
      x.type = 'button';
      x.setAttribute('aria-label', `Remove ${row}`);
      x.innerHTML = CROSS;
      x.addEventListener('click', (event) => {
        interrupt();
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

  // Once, a moment after the page opens: a fourth word is typed and lights up, to show cause and effect.
  let timers: number[] = [];
  function interrupt() {
    touched = true;
    timers.forEach(clearTimeout);
    timers = [];
    pills.querySelector('.typing')?.remove();
  }
  const example = 'draft';
  if (calm) {
    rows.push(example);
  } else {
    const at = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
    at(1100, () => {
      const pill = document.createElement('span');
      pill.className = 'pill typing s4';
      pills.insertBefore(pill, input);
      [...example].forEach((_, i) => at(120 + i * 95, () => (pill.textContent = example.slice(0, i + 1))));
      at(120 + example.length * 95 + 260, () => {
        pill.remove();
        rows.push(example);
        draw(new Set([rows.length - 1]));
        status.textContent = report(example);
      });
    });
  }
  // A visitor who acts first gets the finished note, not a race with the example.
  const finish = () => {
    if (touched) return;
    const pending = timers.length > 0 && !rows.some((r) => same(r, example));
    interrupt();
    if (pending) rows.push(example);
  };

  text.addEventListener('click', (event) => {
    if (!getSelection()?.isCollapsed) return;
    const word = wordAt(event);
    if (!word) return;
    finish();
    use(word);
  });
  input.addEventListener('focus', () => { if (!touched) { finish(); draw(); } });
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
    if (has(rows, word)) status.textContent = `“${word}” is already highlighted.`;
    else use(word);
  });
  // While a word is being typed it already lights up, in the color it is going to get.
  input.addEventListener('input', () => {
    const word = input.value.trim();
    if (!word) return draw();
    const { rows: next, row } = toggle(rows, word);
    if (row === null) return;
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
  reveal('demo-add', 'demo-hint', 'demo-strip');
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
      button.className = 'row';
      button.disabled = !own.length;
      button.setAttribute('aria-label', `${aliases(row).join(', ')}: ${own.length ? `${places(own.length)}. Go to the next one.` : 'not in this note'}`);
      const head = document.createElement('span');
      head.className = 'row-head';
      const names = document.createElement('span');
      names.className = 'names';
      names.append(...aliases(row).map((a) => Object.assign(document.createElement('mark'), { className: `sig s${(i % 8) + 1}`, textContent: a })));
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
        drop.addEventListener('click', () => {
          rows[i] = '';
          current = -1;
          draw();
          status.textContent = `“${row}” is no longer highlighted.`;
          $('panel-add').querySelector('input')!.focus({ preventScroll: true });
        });
        li.append(drop);
      }
      return [li];
    }));
  }
  function jump(row: number) {
    const own = marks.filter((m) => m.dataset.row === String(row));
    if (!own.length) return;
    const target = own.find((m) => marks.indexOf(m) > current) ?? own[0];
    go(target);
    const count = list.querySelector<HTMLElement>(`[data-count="${row}"]`)!;
    list.querySelectorAll<HTMLElement>('[data-count]').forEach((c) => (c.textContent = c.dataset.all!));
    count.textContent = `${own.indexOf(target) + 1} of ${own.length}`;
    status.textContent = `${target.textContent}: ${count.textContent}`;
  }
  function go(target: HTMLElement) {
    current = marks.indexOf(target);
    text.querySelector('.now')?.classList.remove('now');
    target.classList.add('now');
    const top = target.getBoundingClientRect().top - scroll.getBoundingClientRect().top + scroll.scrollTop;
    scroll.scrollTo({ top: top - scroll.clientHeight * 0.4, behavior: calm ? 'auto' : 'smooth' });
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
    draw();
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
    draw(new Set([rows.length - 1]));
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

/* ---------- Colors, style and theme ---------- */
{
  const quick = [...document.querySelectorAll<HTMLButtonElement>('[data-set-palette]')];
  const radios = [...document.querySelectorAll<HTMLInputElement>('input[name=palette]')];
  const setPalette = (id: string) => {
    root.dataset.palette = id;
    quick.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setPalette === id)));
    radios.forEach((r) => (r.checked = r.value === id));
    $('quick-name').textContent = quick.find((b) => b.dataset.setPalette === id)?.title ?? '';
  };
  quick.forEach((b) => b.addEventListener('click', () => setPalette(b.dataset.setPalette!)));
  radios.forEach((r) => r.addEventListener('change', () => setPalette(r.value)));
  document.querySelectorAll<HTMLInputElement>('input[name=style]').forEach((r) => r.addEventListener('change', () => (root.dataset.style = r.value)));
  // A browser may restore form fields after going back.
  addEventListener('pageshow', () => {
    setPalette(radios.find((r) => r.checked)?.value ?? 'dawn');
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
  reveal('theme', 'quick');
}

/* ---------- The file, copying, and the film ---------- */
{
  reveal('file-switch', 'copy');
  const show = () => ($('file-note').dataset.view = document.querySelector<HTMLInputElement>('input[name=file]:checked')!.value);
  $('file-switch').addEventListener('change', show);
  addEventListener('pageshow', show);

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
      const now = film.currentTime < 5 ? 0 : film.currentTime < 8.5 ? 1 : 2;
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
  reveal('film-toggle');
  update();
}
