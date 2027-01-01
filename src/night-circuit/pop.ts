// One small floating panel, anchored to the thing that was clicked. Used by every picker.

let box: HTMLElement | null = null;
let anchorEl: HTMLElement | null = null;
let onShut: (() => void) | null = null;

export const popOpen = () => box !== null;

export function closePop(refocus = false) {
  if (!box) return;
  box.remove(); box = null;
  anchorEl?.classList.remove('picking');
  if (refocus) anchorEl?.focus({ preventScroll: true });
  const fn = onShut; onShut = null; anchorEl = null;
  fn?.();
}

export function openPop(root: HTMLElement, anchor: HTMLElement, label: string, html: string, shut?: () => void): HTMLElement {
  closePop();
  const b = document.createElement('div');
  b.className = 'pop';
  b.setAttribute('role', 'dialog');
  b.setAttribute('aria-label', label);
  b.innerHTML = html;
  root.append(b);
  box = b; anchorEl = anchor; onShut = shut ?? null;
  anchor.classList.add('picking');
  placePop();
  b.querySelector<HTMLElement>('[data-first], button')?.focus({ preventScroll: true });
  return b;
}
/** the clicked cell may have been drawn again; keep the panel tied to its replacement */
export function reanchorPop(el: HTMLElement | null) { if (box && el) { anchorEl = el; el.classList.add('picking'); } }

export function placePop() {
  if (!box || !anchorEl) return;
  const r = anchorEl.getBoundingClientRect();
  const w = box.offsetWidth, h = box.offsetHeight, m = 10;
  const left = Math.max(m, Math.min(innerWidth - w - m, r.left + r.width / 2 - w / 2));
  const below = r.bottom + 8 + h < innerHeight - m;
  const top = below ? r.bottom + 8 : Math.max(m, r.top - 8 - h);
  box.style.left = `${left}px`; box.style.top = `${top}px`;
  box.style.transformOrigin = `${r.left + r.width / 2 - left}px ${below ? 0 : h}px`;
}

if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => {
    const el = e.target as HTMLElement;
    if (box && !box.contains(el) && !el.closest('.picking')) closePop();
  }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box) { e.stopPropagation(); closePop(true); } }, true);
  addEventListener('resize', placePop);
  document.addEventListener('scroll', (e) => { if (box && !box.contains(e.target as Node)) placePop(); }, true);
}
