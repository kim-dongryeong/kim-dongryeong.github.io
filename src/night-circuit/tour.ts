// Guided tour: dims the page, lights up one part at a time and explains it in a small card.
// Steps whose target is hidden (for example the editors on a phone) are skipped.

import { t as $t } from './i18n';

export interface TourStep { sel: string; title: string; body: string; tab?: string }

export function startTour(root: HTMLElement, steps: TourStep[], openTab: (id: string) => void) {
  const visible = steps.filter((s) => { const el = root.querySelector<HTMLElement>(s.sel); return el && el.offsetParent !== null; });
  if (!visible.length) return;
  let i = 0;

  const shade = document.createElement('div');
  shade.className = 'tour-spot';
  const card = document.createElement('div');
  card.className = 'tour-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'false');
  card.setAttribute('aria-live', 'polite');
  const block = document.createElement('div');
  block.className = 'tour-block';
  root.append(block, shade, card);
  const prevFocus = document.activeElement as HTMLElement | null;

  const place = () => {
    const step = visible[i];
    // a delayed call can arrive after the tour has closed
    if (!step || !card.isConnected) return;
    const el = root.querySelector<HTMLElement>(step.sel)!;
    const r = el.getBoundingClientRect();
    const pad = 8;
    Object.assign(shade.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    const cw = Math.min(360, window.innerWidth - 24);
    const below = r.bottom + 14 + 220 < window.innerHeight;
    const top = below ? r.bottom + 14 : Math.max(12, r.top - 14 - card.offsetHeight);
    const left = Math.min(Math.max(12, r.left), window.innerWidth - cw - 12);
    Object.assign(card.style, { width: `${cw}px`, left: `${left}px`, top: `${top}px` });
  };

  const show = () => {
    const step = visible[i];
    if (step.tab) openTab(step.tab);
    const el = root.querySelector<HTMLElement>(step.sel)!;
    card.innerHTML = `
      <p class="tour-n">${i + 1} / ${visible.length}</p>
      <h3>${step.title}</h3>
      <p>${step.body}</p>
      <div class="tour-btns">
        <button type="button" data-t="close">${$t`그만 보기`}</button>
        <span></span>
        ${i > 0 ? `<button type="button" data-t="prev">${$t`이전`}</button>` : ''}
        <button type="button" data-t="next" class="tour-next">${i === visible.length - 1 ? $t`끝` : $t`다음`}</button>
      </div>`;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    requestAnimationFrame(place);
    setTimeout(place, 350);
    card.querySelector<HTMLButtonElement>('.tour-next')!.focus({ preventScroll: true });
  };

  const end = () => {
    window.removeEventListener('resize', place);
    window.removeEventListener('scroll', place, true);
    document.removeEventListener('keydown', key);
    shade.remove(); card.remove(); block.remove();
    prevFocus?.focus({ preventScroll: true });
  };
  const go = (d: number) => { i += d; if (i >= visible.length || i < 0) end(); else show(); };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Escape') end();
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft' && i > 0) go(-1);
  };
  card.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-t]')?.dataset.t;
    if (t === 'close') end(); else if (t === 'next') go(1); else if (t === 'prev') go(-1);
  });
  block.addEventListener('click', end);
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, true);
  document.addEventListener('keydown', key);
  show();
}

export const TOUR: TourStep[] = [
  { sel: '#play', title: $t`재생`, body: $t`여기서 켜고 꺼요. 스페이스 키도 돼요. 모든 소리는 녹음 파일이 아니라 지금 이 브라우저가 만들어요.` },
  { sel: '.songs', title: $t`곡 고르기`, body: $t`누르면 지금 안 들리는 덱에 실려서 8마디 동안 자연스럽게 넘어가요. "새 곡 굴리기"는 매번 다른 곡을 지어 줘요.` },
  { sel: '.deck-a .gbody', title: $t`불빛`, body: $t`한 줄이 악기 하나, 가로가 한 마디예요. 불빛을 누르면 거기서 소리가 나고, 음이나 화음을 누르면 고를 수 있는 값이 모두 나와요.` },
  { sel: '.deck-a .modes', title: $t`코드`, body: $t`같은 곡을 글자로도 쓸 수 있어요. 불빛을 바꾸면 코드가, 코드를 바꾸면 불빛이 바뀌어요.` },
  { sel: '.xfblock', title: $t`두 덱 섞기`, body: $t`왼쪽 끝은 덱 A만, 오른쪽 끝은 덱 B만 들려요. 안 들리는 덱에 다음 곡을 준비해 두세요.` },
  { sel: '.perf', title: $t`필터와 DROP`, body: $t`필터를 왼쪽으로 돌리면 먹먹해지고 오른쪽으로 돌리면 가벼워져요. DROP은 저음을 한 마디 뺐다가 한꺼번에 터뜨려요.` },
  { sel: '.tabs', tab: 'live', title: $t`나머지 도구`, body: $t`패드 연주, 소리 녹음, 장면, DJ 믹서, 음색, 저장이 모두 이 탭 안에 있어요.` },
];
