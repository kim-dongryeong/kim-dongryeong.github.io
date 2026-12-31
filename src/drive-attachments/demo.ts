import { FILES, noteSource, type DemoFile } from './content';

const ASSETS = '/assets/drive-attachments';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

const note = $('note');
const scroll = $('note-scroll');
const embeds = $('embeds');
const rows = $('rows');
const hint = $('hint');
const source = $<HTMLPreElement>('source');
const toggle = $<HTMLButtonElement>('source-toggle');
const buttons = [...document.querySelectorAll<HTMLButtonElement>('.file')];
const inNote: string[] = [];
let touched = false;
const finger = matchMedia('(hover: none)').matches;
const HOW = finger ? 'Tap a file to put it in the note.' : 'Drag a file onto the note, or click it.';

const fileOf = (button: HTMLElement) => FILES.find((f) => f.id === button.dataset.file)!;

function weigh(): void {
  source.textContent = noteSource(inNote);
  $('vault-size').textContent = `${new TextEncoder().encode(source.textContent).length} bytes`;
  $('empty').hidden = inNote.length > 0;
  const total = FILES.filter((f) => inNote.includes(f.id)).reduce((sum, f) => sum + f.megabytes, 0);
  const out = $('drive-size');
  out.textContent = total ? `${Number(total.toFixed(1))} MB` : '0 MB';
  // The heavier the upload, the heavier the number.
  out.style.setProperty('--weight', String(300 + Math.min(1, total / 386) * 600));
  out.style.setProperty('--width', String(100 + Math.min(1, total / 386) * 25));
}

function preview(file: DemoFile): HTMLElement {
  if (file.kind === 'video') {
    const video = document.createElement('video');
    Object.assign(video, { src: `${ASSETS}/boat.mp4`, poster: `${ASSETS}/boat.webp`, muted: true, loop: true, playsInline: true, controls: true });
    video.setAttribute('aria-label', 'A slow view across the lake');
    return video;
  }
  const img = document.createElement('img');
  img.src = `${ASSETS}/${file.picture}`;
  img.alt = file.kind === 'pdf' ? 'A trail map around Mirror Lake' : 'Red evening sky over the lake';
  return img;
}

function clear(): void {
  inNote.length = 0;
  embeds.replaceChildren();
  rows.replaceChildren();
  buttons.forEach((b) => { b.disabled = false; b.classList.remove('is-used'); });
  source.hidden = true;
  toggle.setAttribute('aria-pressed', 'false');
  toggle.textContent = 'Show what is saved';
  note.classList.remove('shows-source');
  weigh();
}

async function upload(file: DemoFile): Promise<void> {
  const button = buttons.find((b) => b.dataset.file === file.id)!;
  button.disabled = true;
  button.classList.add('is-used');
  if (note.classList.contains('shows-source')) toggle.click();

  const embed = document.createElement('div');
  embed.className = 'embed';
  const label = document.createElement('p');
  label.className = 'uploading';
  label.innerHTML = '<b></b> <span>Uploading to Drive</span> <span class="percent">0%</span>';
  label.querySelector('b')!.textContent = file.name;
  embed.append(label);
  embeds.append(embed);
  scroll.scrollTo({ top: scroll.scrollHeight, behavior: calm ? 'auto' : 'smooth' });

  // Bigger files take longer here too, but nobody has to wait for 386 MB.
  const steps = file.megabytes > 100 ? 14 : 7;
  const percent = label.querySelector('.percent')!;
  for (let i = 1; i <= steps; i++) {
    await wait(105);
    const done = i / steps;
    label.style.setProperty('--done', String(done));
    percent.textContent = `${Math.round(done * 100)}%`;
  }

  const picture = preview(file);
  embed.append(picture);
  label.remove();
  embed.classList.add('is-ready');
  if (picture instanceof HTMLVideoElement && !calm) picture.play().catch(() => undefined);

  const row = document.createElement('li');
  row.className = 'row is-new';
  row.innerHTML = `<img src="${ASSETS}/${file.picture}" alt="" width="44" height="32"><span></span>`;
  row.querySelector('span')!.textContent = file.name;
  rows.append(row);
  inNote.push(file.id);
  weigh();
  scroll.scrollTo({ top: scroll.scrollHeight, behavior: calm ? 'auto' : 'smooth' });
  say();
}

function say(): void {
  if (inNote.length < FILES.length) {
    hint.textContent = touched || !inNote.length ? HOW : finger ? 'Your turn. Tap another file.' : 'Your turn. Drag another file onto the note.';
    return;
  }
  hint.textContent = 'All in Drive, and all still in the note. ';
  const again = document.createElement('button');
  again.type = 'button';
  again.className = 'quiet';
  again.textContent = 'Start over';
  again.onclick = () => { clear(); say(); buttons[0].focus(); };
  hint.append(again);
}

/** A copy of the file that follows the pointer, or flies by itself. */
function lift(button: HTMLElement): HTMLElement {
  const ghost = button.querySelector('img')!.cloneNode() as HTMLImageElement;
  const box = button.querySelector('img')!.getBoundingClientRect();
  ghost.className = 'ghost';
  ghost.style.width = `${box.width}px`;
  ghost.style.height = `${box.height}px`;
  ghost.style.translate = `${box.x}px ${box.y}px`;
  document.body.append(ghost);
  return ghost;
}

async function fly(button: HTMLButtonElement): Promise<void> {
  if (button.disabled) return;
  button.disabled = true;
  if (!calm) {
    const ghost = lift(button);
    const from = button.querySelector('img')!.getBoundingClientRect();
    const to = note.getBoundingClientRect();
    note.classList.add('is-target');
    await ghost.animate(
      [{ translate: `${from.x}px ${from.y}px` }, { translate: `${to.x + to.width / 2 - from.width / 2}px ${to.y + Math.min(to.height / 2, 260)}px` }],
      { duration: 750, easing: 'cubic-bezier(.45,0,.15,1)' },
    ).finished;
    ghost.remove();
    note.classList.remove('is-target');
  }
  await upload(fileOf(button));
}

for (const button of buttons) {
  let start: PointerEvent | null = null;
  let ghost: HTMLElement | null = null;
  let grip = { x: 0, y: 0 };
  let dragged = false;
  const over = (e: PointerEvent) => {
    const box = note.getBoundingClientRect();
    return e.clientX > box.left && e.clientX < box.right && e.clientY > box.top && e.clientY < box.bottom;
  };
  const end = () => {
    ghost?.remove();
    ghost = start = null;
    note.classList.remove('is-target');
    button.classList.remove('is-lifted');
  };
  button.addEventListener('pointerdown', (e) => {
    touched = true;
    if (button.disabled || e.button !== 0 || e.pointerType === 'touch') return;
    dragged = false;
    start = e;
    const box = button.querySelector('img')!.getBoundingClientRect();
    grip = { x: Math.min(Math.max(e.clientX - box.x, 0), box.width), y: Math.min(Math.max(e.clientY - box.y, 0), box.height) };
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove', (e) => {
    if (!start) return;
    if (!ghost && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 6) {
      ghost = lift(button);
      dragged = true;
      button.classList.add('is-lifted');
    }
    if (!ghost) return;
    ghost.style.translate = `${e.clientX - grip.x}px ${e.clientY - grip.y}px`;
    note.classList.toggle('is-target', over(e));
  });
  button.addEventListener('pointerup', (e) => {
    const drop = dragged && over(e);
    end();
    if (drop) void upload(fileOf(button));
  });
  button.addEventListener('pointercancel', end);
  button.addEventListener('click', () => {
    touched = true;
    if (!dragged) void fly(button);
    dragged = false;
  });
}

toggle.addEventListener('click', () => {
  const show = toggle.getAttribute('aria-pressed') !== 'true';
  toggle.setAttribute('aria-pressed', String(show));
  toggle.textContent = show ? 'Show the note' : 'Show what is saved';
  source.hidden = !show;
  note.classList.toggle('shows-source', show);
  scroll.scrollTop = 0;
});

clear();
say();
// Show the idea once without being asked, when the demo is on screen.
if (!calm) {
  new IntersectionObserver((entries, observer) => {
    if (!entries[0].isIntersecting) return;
    observer.disconnect();
    setTimeout(() => { if (!touched) void fly(buttons[0]); }, 900);
  }, { threshold: 0.3 }).observe(note);
}

const work = $<HTMLVideoElement>('work');
const dark = matchMedia('(prefers-color-scheme: dark)');
const paint = () => { work.poster = `${ASSETS}/work-${dark.matches ? 'dark' : 'light'}.webp`; };
paint();
dark.addEventListener('change', () => { paint(); work.load(); });
if (!calm) {
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) work.play().catch(() => undefined);
    else work.pause();
  }, { threshold: 0.4 }).observe(work);
}
