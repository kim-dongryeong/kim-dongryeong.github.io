// Guided tour: dims the page, lights up one part at a time and explains it in a small card.
// Steps whose target is hidden (for example the editors on a phone) are skipped.

export interface TourStep { sel: string; title: string; body: string; link?: string }

export function startTour(root: HTMLElement, steps: TourStep[]) {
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
    const el = root.querySelector<HTMLElement>(step.sel)!;
    card.innerHTML = `
      <p class="tour-n">${i + 1} / ${visible.length}</p>
      <h3>${step.title}</h3>
      <p>${step.body}</p>
      ${step.link ? `<p><a href="${step.link}" target="_blank" rel="noopener">설명서에서 자세히 보기 →</a></p>` : ''}
      <div class="tour-btns">
        <button type="button" data-t="close">그만 보기</button>
        <span></span>
        ${i > 0 ? '<button type="button" data-t="prev">← 이전</button>' : ''}
        <button type="button" data-t="next" class="tour-next">${i === visible.length - 1 ? '끝' : '다음 →'}</button>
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

const G = '/night-circuit/guide/';
export const TOUR: TourStep[] = [
  { sel: '#play', title: '재생', body: '여기를 누르면 소리가 시작돼요. 모든 소리는 녹음 파일이 아니라 지금 이 브라우저가 계산해서 만들어요. 스페이스 키로도 켜고 끌 수 있어요.' },
  { sel: '#pgrid', title: '프리셋', body: '장르별로 미리 만들어 둔 곡이에요. 재생 중에 누르면 지금 안 들리는 덱에 실린 뒤 8마디 동안 자연스럽게 넘어가요. DJ가 다음 곡을 섞는 것과 같아요.' },
  { sel: '.deck-a .editor', title: '덱 A의 코드 = 악보', body: '한 줄이 악기 하나예요. kick(킥 드럼), hat(하이햇), bass(베이스), pad(화음), pluck(멜로디), air(공기) 같은 이름 뒤에 언제 칠지를 씁니다. x는 친다, .은 쉰다, 숫자는 음계의 몇 번째 음이에요.', link: `${G}#tracks` },
  { sel: '.deck-a .apply', title: '적용', body: '코드를 고친 뒤 이 버튼이나 Ctrl+Enter(Mac은 ⌘+Enter)를 누르면 다음 마디 첫 박에 바뀐 소리로 넘어가요. 오류가 있으면 빨간 줄로 알려 주고, 그동안 이전 패턴이 계속 재생돼요.' },
  { sel: '.xfblock', title: '크로스페이더', body: '왼쪽은 덱 A, 오른쪽은 덱 B만 들려요. 가운데면 둘이 섞여요. "B로 믹스"를 누르면 8마디 동안 자동으로 넘어가요.', link: `${G}#dj` },
  { sel: '#drop', title: 'DROP', body: '한 마디 동안 저음을 빼서 긴장을 만든 뒤, 다음 마디 첫 박에 한꺼번에 터뜨려요. 클럽 음악의 "드롭"이에요.' },
  { sel: '#filter', title: '마스터 필터', body: '왼쪽으로 돌리면 고음이 깎여 먹먹해지고, 오른쪽으로 돌리면 저음이 빠져 가벼워져요. 곡 전환할 때 많이 써요.' },
  { sel: '#live', title: '라이브 루프', body: '패드(키보드 A S D F…, 숫자 1–8, MIDI)를 치면서 "녹음"을 누르면 몇 마디를 녹음해 코드 줄로 쓰고 바로 반복해요. 오른쪽 오디오 루퍼는 마이크나 지금 들리는 소리를 그대로 녹음해 반복해요.', link: `${G}#live` },
  { sel: '.scenebox', title: '장면', body: '인트로, 드롭처럼 곡의 구간을 장면에 저장해 두고, 공연 중에 누르면 두 덱이 함께 바뀌어요. 맨 위 "적용 시점"을 4마디나 8마디로 두면 언제 눌러도 구간 경계에 맞춰 바뀌어요.', link: `${G}#perform` },
  { sel: '#djmix', title: 'DJ 믹서', body: '덱마다 고음·중음·저음 EQ와 KILL(그 높이대 통째로 끄기), 채널 볼륨, CUE(헤드폰 미리 듣기)가 있어요. ECHO와 WASH는 누르는 동안만 메아리와 잔향을 걸어요. 모두 누르는 순간 바로 바뀌어요.', link: `${G}#mixer` },
  { sel: '.midibar', title: 'MIDI 컨트롤러', body: '노브와 패드가 달린 USB 장비를 꽂고 "MIDI 연결" → "학습 시작" → 화면에서 조작부를 누르고 장비 손잡이를 움직이면 짝지어져요. Chrome과 Edge에서 돼요.', link: `${G}#midi` },
  { sel: '#roll', title: '피아노 롤', body: '플럭 멜로디나 베이스를 칸을 눌러 찍어요. 찍은 내용은 코드에 바로 써져요. "멜로디 만들기"는 그 덱의 음계와 화음에 맞춰 멜로디를 새로 써 줘요.', link: `${G}#roll` },
  { sel: '#texture', title: '음색', body: '트랙마다 밝기, 울림 길이, 공간감, 메아리, 소리 종류를 바꿔요. "따뜻하게"·"멀리서" 같은 버튼으로 한 번에 바꿀 수도 있어요.', link: `${G}#texture` },
  { sel: '#strips', title: '믹서', body: 'M은 그 악기만 끄기(음소거), S는 그 악기만 듣기(솔로)예요. 불빛은 덱 A와 B에서 그 악기가 소리 낼 때 깜빡여요.' },
  { sel: '#samples', title: '내 샘플', body: '내 소리 파일을 넣고 코드에 s1: x . . . 처럼 쓰면 그 리듬으로 울려요. 파일은 이 브라우저 안에만 보관돼요.', link: `${G}#samples-track` },
  { sel: '#exportbox', title: '내보내기', body: '지금 상태를 WAV 파일(전체 또는 악기별)이나 MIDI 파일로 받아 작곡 프로그램에서 이어 작업할 수 있어요.', link: `${G}#export` },
  { sel: '#savebox', title: '저장 · 공유', body: '작업은 이 브라우저에 자동으로 저장돼요. 이름 붙여 여러 개 저장하거나, 링크로 공유하거나, 파일로 내보낼 수 있어요.', link: `${G}#save` },
  { sel: '#guide-link', title: '설명서', body: '트랙, 기호, 화음(iv7 같은 것), 음계, 음색 설정을 모두 풀어 쓴 설명서예요. 새 탭에서 열려요.' },
];
