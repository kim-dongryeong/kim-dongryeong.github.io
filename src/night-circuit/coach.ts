// The first beat: three presses, nothing to read beforehand. Each bubble waits for the real action.
import { t } from './i18n';

export type CoachEvent = 'play' | 'lamp' | 'chord';
const KEY = 'nc-coach-v1';
export const coachSeen = () => { try { return !!localStorage.getItem(KEY); } catch { return true; } };

export class Coach {
  private i = -1;
  private el: HTMLElement | null = null;
  private raf = 0;
  private target: HTMLElement | null = null;
  private steps: { on: CoachEvent; find: () => HTMLElement | null; text: () => string }[];
  constructor(private root: HTMLElement, /** the deck that is heard: 0 or 1 */ heard: () => number) {
    const vis = (s: string) => [...root.querySelectorAll<HTMLElement>(s)].find((e) => e.offsetParent !== null) ?? null;
    const deck = () => `.deck-${'ab'[heard()]}`;
    this.steps = [
      { on: 'play', find: () => vis('#play'), text: () => t`먼저 켜 보세요` },
      { on: 'lamp', find: () => vis(`${deck()} [data-t="kick"] .cell:not(.on)[data-i="6"]`) ?? vis(`${deck()} .drum .cell:not(.on)`), text: () => t`꺼진 불빛을 눌러 보세요. 거기서 소리가 나요` },
      { on: 'chord', find: () => vis(`${deck()} .chip`), text: () => t`화음을 눌러 다른 색으로 바꿔 보세요` },
    ];
  }
  start(playing: boolean) { this.stop(); this.i = playing ? 1 : 0; this.show(); }
  stop() { cancelAnimationFrame(this.raf); this.el?.remove(); this.el = null; this.i = -1; }
  done(ev: CoachEvent) {
    if (this.i < 0 || this.steps[this.i].on !== ev) return;
    this.i++;
    if (this.i >= this.steps.length) {
      const last = this.el;
      this.i = -1;
      try { localStorage.setItem(KEY, '1'); } catch { /* private mode */ }
      if (last) {
        // hand over to the composing helper, pointing at it when it can be seen from here
        const bar = this.root.querySelector<HTMLElement>('#helper .hbar'), r = bar?.getBoundingClientRect();
        this.target = r && r.bottom > 60 && r.top < innerHeight - 110 ? bar : null;
        last.querySelector('p')!.textContent = t`됐어요. 다음에 뭘 하면 좋을지는 작곡 도우미가 알려 줘요`;
        last.classList.toggle('end', !this.target);
        setTimeout(() => { cancelAnimationFrame(this.raf); last.remove(); if (this.el === last) this.el = null; this.target = null; }, 5200);
      }
      return;
    }
    this.show();
  }
  private show() {
    this.el?.remove();
    cancelAnimationFrame(this.raf);
    const b = document.createElement('div');
    b.className = 'coach';
    b.setAttribute('role', 'status');
    b.innerHTML = `<p></p><span>${this.i + 1} / ${this.steps.length}</span><button type="button" aria-label="${t`그만 보기`}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>`;
    b.querySelector('p')!.textContent = this.steps[this.i].text();
    b.querySelector('button')!.addEventListener('click', () => { try { localStorage.setItem(KEY, '1'); } catch { /* private mode */ } this.stop(); });
    this.root.append(b);
    this.el = b;
    const tick = () => {
      this.raf = requestAnimationFrame(tick);
      const a = this.i >= 0 ? this.steps[this.i].find() : this.target;
      if (!a || !this.el) return;
      const r = a.getBoundingClientRect(), w = this.el.offsetWidth, h = this.el.offsetHeight;
      // beside the play button, so that the names of the songs below it stay readable
      const side = this.i >= 0 && this.steps[this.i].on === 'play' && innerWidth > 760 && r.right + w + 24 < innerWidth;
      this.el.classList.toggle('side', side);
      if (side) { this.el.style.transform = `translate(${r.right + 14}px, ${Math.max(8, r.top + r.height / 2 - h / 2)}px)`; this.el.classList.remove('up'); return; }
      const x = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)), up = r.bottom + h + 16 > innerHeight;
      this.el.style.transform = `translate(${x}px, ${up ? r.top - h - 12 : r.bottom + 12}px)`;
      this.el.style.setProperty('--tip', `${r.left + r.width / 2 - x}px`);
      this.el.classList.toggle('up', up);
    };
    tick();
  }
}
