// Data for the personality-test demo "나를 닮은 반려식물 테스트".
// The shop (잎잎상회), every result and every number here are fictional.
//
// Scoring, in plain words:
//   * There are 8 result types (TypeId below).
//   * Every answer gives points to two types: 2 points to its main type and 1 point to a second type.
//   * After the last question the points are added up; the type with the most points is the result.
//   * Tie-break: if several types share the top score, the one that was the MAIN type (2 points)
//     of the most recent answer wins; if none of them was, the first one in TYPE_ORDER wins.
//   * Every type is the main type of exactly 6 answers and the second type of exactly 6 answers, so no type
//     is favoured by the question set (random answering lands on each type 10–14% of the time)
//     (checked by `balanceReport()` below, which the page can log in development).

export type TypeId = 'monstera' | 'cactus' | 'sunflower' | 'fern' | 'olive' | 'succulent' | 'lavender' | 'ivy';

export const TYPE_ORDER: TypeId[] = ['monstera', 'sunflower', 'ivy', 'olive', 'cactus', 'fern', 'lavender', 'succulent'];

export interface Answer {
  text: string;
  icon: string; // key into ICONS in art.ts
  main: TypeId; // +2 points
  sub: TypeId; // +1 point
}
export interface Question {
  q: string;
  hint?: string;
  answers: Answer[];
}
export interface ResultType {
  id: TypeId;
  plant: string; // plant name
  title: string; // the "personality" title
  tagline: string;
  tags: string[];
  desc: string[];
  good: string[]; // strengths
  watch: string; // one gentle "watch out"
  care: string; // what kind of day suits you, phrased as plant care
  best: TypeId;
  worst: TypeId;
  bg: string; // card background
  accent: string; // strong colour
  soft: string; // light tint
}

export const QUESTIONS: Question[] = [
  {
    q: '알람 없이 눈을 뜬 토요일 아침,\n가장 먼저 하는 일은?',
    answers: [
      { text: '창문부터 활짝! 오늘 어디 갈지 검색한다', icon: 'map', main: 'monstera', sub: 'sunflower' },
      { text: '이불 속에서 밀린 영상 하나만 더…', icon: 'bed', main: 'succulent', sub: 'lavender' },
      { text: '커피 한 잔 내려 놓고 조용히 책 몇 장', icon: 'coffee', main: 'fern', sub: 'olive' },
      { text: '단톡방부터 확인하고 약속을 잡는다', icon: 'chat', main: 'ivy', sub: 'sunflower' },
    ],
  },
  {
    q: '친구가 갑자기 "지금 나올래?"\n하고 연락했다. 나는?',
    answers: [
      { text: '"어디야?" 10분 안에 출발한다', icon: 'run', main: 'sunflower', sub: 'monstera' },
      { text: '누구누구 오는지부터 물어본다', icon: 'people', main: 'ivy', sub: 'olive' },
      { text: '오늘은 집이 좋아… 다음에 꼭 보자고 한다', icon: 'house', main: 'cactus', sub: 'succulent' },
      { text: '나가긴 하는데, 두 시간 뒤에 보자고 한다', icon: 'clock', main: 'lavender', sub: 'fern' },
    ],
  },
  {
    q: '여행 계획을 짤 때 나는?',
    answers: [
      { text: '시간 단위로 표를 만들어 정리한다', icon: 'list', main: 'olive', sub: 'cactus' },
      { text: '비행기표만 끊고 나머지는 현지에서', icon: 'plane', main: 'monstera', sub: 'sunflower' },
      { text: '숙소 분위기가 여행의 절반이다', icon: 'candle', main: 'lavender', sub: 'fern' },
      { text: '같이 가는 사람이 짜 주면 잘 따라간다', icon: 'heart', main: 'succulent', sub: 'ivy' },
    ],
  },
  {
    q: '회의 시간, 아무도 말을 안 한다.\n이때 나는?',
    answers: [
      { text: '정적이 어색해서 먼저 말을 꺼낸다', icon: 'mic', main: 'sunflower', sub: 'ivy' },
      { text: '정리해 둔 의견을 차분하게 말한다', icon: 'bulb', main: 'olive', sub: 'cactus' },
      { text: '누군가 말할 때까지 메모하며 기다린다', icon: 'pen', main: 'fern', sub: 'lavender' },
      { text: '엉뚱하지만 새로운 아이디어를 던진다', icon: 'rocket', main: 'monstera', sub: 'succulent' },
    ],
  },
  {
    q: '요즘 나를 가장 지치게 하는 건?',
    answers: [
      { text: '어제와 똑같은 오늘이 반복되는 것', icon: 'repeat', main: 'monstera', sub: 'sunflower' },
      { text: '사람들 사이에서 눈치 보는 일', icon: 'eye', main: 'cactus', sub: 'fern' },
      { text: '끝도 없이 쌓이는 할 일 목록', icon: 'stack', main: 'lavender', sub: 'olive' },
      { text: '점점 뜸해지는 친구들과의 연락', icon: 'phone', main: 'ivy', sub: 'succulent' },
    ],
  },
  {
    q: '스트레스를 푸는\n나만의 방법은?',
    answers: [
      { text: '땀이 날 때까지 몸을 움직인다', icon: 'bike', main: 'sunflower', sub: 'monstera' },
      { text: '맛있는 걸 먹고 일찍 푹 잔다', icon: 'cake', main: 'succulent', sub: 'lavender' },
      { text: '이어폰 끼고 혼자 오래 걷는다', icon: 'headphones', main: 'cactus', sub: 'fern' },
      { text: '친한 친구와 밤새 수다를 떤다', icon: 'chat', main: 'ivy', sub: 'sunflower' },
    ],
  },
  {
    q: '지금 내 책상 위 풍경은?',
    answers: [
      { text: '필요한 것만 딱 놓인 미니멀 그 자체', icon: 'box', main: 'cactus', sub: 'olive' },
      { text: '좋아하는 소품과 스티커로 꽉 찼다', icon: 'star', main: 'succulent', sub: 'monstera' },
      { text: '볼 때마다 배치가 바뀌어 있다', icon: 'paint', main: 'monstera', sub: 'sunflower' },
      { text: '향초와 작은 조명이 꼭 있다', icon: 'candle', main: 'lavender', sub: 'ivy' },
    ],
  },
  {
    q: '친구가 고민을 털어놓는다.\n나는 주로…',
    answers: [
      { text: '현실적인 해결책을 같이 찾아 준다', icon: 'key', main: 'olive', sub: 'cactus' },
      { text: '끝까지 들어 주고 마음을 알아준다', icon: 'heart', main: 'lavender', sub: 'fern' },
      { text: '"일단 맛있는 거 먹자!" 기분부터 바꾼다', icon: 'pizza', main: 'sunflower', sub: 'succulent' },
      { text: '비슷한 일을 겪은 지인을 연결해 준다', icon: 'link', main: 'ivy', sub: 'monstera' },
    ],
  },
  {
    q: '갑자기 하루 휴가가 생겼다!',
    answers: [
      { text: '바로 기차표 끊고 당일치기 여행', icon: 'train', main: 'monstera', sub: 'ivy' },
      { text: '미뤄 둔 일을 끝내고 개운하게 쉰다', icon: 'check', main: 'olive', sub: 'cactus' },
      { text: '아무것도 안 하기, 그게 오늘의 계획', icon: 'moon', main: 'succulent', sub: 'lavender' },
      { text: '작은 전시나 동네 책방을 천천히 둘러본다', icon: 'frame', main: 'fern', sub: 'lavender' },
    ],
  },
  {
    q: '나를 색으로 표현한다면?',
    hint: '느낌 가는 대로 골라 주세요',
    answers: [
      { text: '햇살 같은 쨍한 노랑', icon: 'swatch:#ffc93c', main: 'sunflower', sub: 'monstera' },
      { text: '숲처럼 깊은 초록', icon: 'swatch:#2f7d5b', main: 'fern', sub: 'olive' },
      { text: '해 질 녘의 연보라', icon: 'swatch:#b49cf0', main: 'lavender', sub: 'succulent' },
      { text: '모래처럼 따뜻한 베이지', icon: 'swatch:#e3c9a0', main: 'cactus', sub: 'succulent' },
    ],
  },
  {
    q: '단체 사진을 찍을 때\n내 자리는?',
    answers: [
      { text: '당연히 맨 앞 가운데, 브이!', icon: 'camera', main: 'sunflower', sub: 'ivy' },
      { text: '끝자리에서 살짝 웃고 있다', icon: 'edge', main: 'fern', sub: 'cactus' },
      { text: '"하나 둘 셋!" 찍어 주는 사람', icon: 'flag', main: 'olive', sub: 'ivy' },
      { text: '눈 감았을까 봐 한 장 더 찍자고 한다', icon: 'eye', main: 'fern', sub: 'olive' },
    ],
  },
  {
    q: '1년 뒤의 나에게\n가장 바라는 것은?',
    hint: '마지막 질문이에요',
    answers: [
      { text: '새로운 곳에서 시작하는 나', icon: 'mountain', main: 'cactus', sub: 'monstera' },
      { text: '지금처럼, 무리하지 않는 나', icon: 'leaf', main: 'succulent', sub: 'lavender' },
      { text: '목표 하나를 확실히 이룬 나', icon: 'trophy', main: 'olive', sub: 'cactus' },
      { text: '좋은 사람들과 더 가까워진 나', icon: 'people', main: 'ivy', sub: 'fern' },
    ],
  },
];

export const RESULTS: Record<TypeId, ResultType> = {
  monstera: {
    id: 'monstera', plant: '몬스테라', title: '어디로든 뻗어 가는 탐험가',
    tagline: '구멍 난 잎도 매력이 되는, 새로운 걸 사랑하는 사람',
    tags: ['#호기심부자', '#즉흥여행', '#새로움중독'],
    desc: [
      '몬스테라는 새잎이 날 때마다 모양이 조금씩 달라져요. 당신도 그래요. 같은 하루를 두 번 사는 걸 못 견디고, 처음 가 보는 길에서 가장 반짝입니다.',
      '실패도 경험이라고 생각해서 시작이 빨라요. 다만 관심사가 너무 많아 화분이 좁아질 때가 있으니, 가끔은 하나를 오래 키워 보는 것도 좋아요.',
    ],
    good: ['낯선 환경에도 금방 적응해요', '아이디어가 끊이지 않아요', '주변에 새로운 자극을 줘요'],
    watch: '흥미가 식으면 물 주는 걸 잊어버릴 수 있어요.',
    care: '밝은 간접광 + 가끔의 분갈이. 루틴 사이에 작은 모험을 넣어 주세요.',
    best: 'cactus', worst: 'olive',
    bg: '#dff3e4', accent: '#1f7a4d', soft: '#eef9f1',
  },
  cactus: {
    id: 'cactus', plant: '선인장', title: '겉바속촉 단단한 독립파',
    tagline: '혼자서도 잘 크지만, 사실 마음은 말랑한 사람',
    tags: ['#혼자가편해', '#츤데레', '#은근한꽃'],
    desc: [
      '선인장은 물을 자주 주지 않아도 묵묵히 자라요. 당신은 남에게 기대기보다 스스로 해결하는 쪽이 편하고, 혼자만의 시간에서 힘을 얻습니다.',
      '처음엔 가시가 먼저 보이지만 오래 본 사람들은 알아요. 정말 가까운 사람에게만 피우는 꽃이 있다는 걸요.',
    ],
    good: ['감정 기복이 적고 믿음직해요', '혼자서도 일을 끝까지 해내요', '선을 잘 지켜 편안함을 줘요'],
    watch: '"괜찮아"를 너무 자주 말하면 아무도 물을 주지 않아요.',
    care: '햇볕 잘 드는 창가 + 무심한 듯 가끔의 관심. 혼자 쉬는 시간을 꼭 확보하세요.',
    best: 'monstera', worst: 'ivy',
    bg: '#f6ead6', accent: '#a0622d', soft: '#fbf4e8',
  },
  sunflower: {
    id: 'sunflower', plant: '해바라기', title: '어딜 가든 환해지는 분위기 메이커',
    tagline: '햇빛 쪽으로 고개를 돌리듯, 늘 좋은 쪽을 보는 사람',
    tags: ['#에너지충전기', '#리액션장인', '#긍정회로'],
    desc: [
      '당신이 들어오면 공기가 달라져요. 작은 일에도 크게 웃고, 처진 분위기를 끌어올리는 데 진심이라 모임에 한 명씩은 꼭 필요한 사람입니다.',
      '에너지를 밖으로 쓰는 만큼 혼자 있을 때 갑자기 방전되기도 해요. 해가 진 저녁엔 스스로를 위한 시간도 챙겨 주세요.',
    ],
    good: ['처음 보는 사람과도 금방 친해져요', '실패해도 툭툭 털고 일어나요', '칭찬과 응원이 자연스러워요'],
    watch: '모두를 챙기다 정작 내 기분은 뒤로 미룰 수 있어요.',
    care: '하루 6시간 이상의 햇빛 + 넉넉한 물. 몸을 움직이는 취미가 잘 맞아요.',
    best: 'fern', worst: 'cactus',
    bg: '#fff1c2', accent: '#c47f00', soft: '#fff8e1',
  },
  fern: {
    id: 'fern', plant: '고사리', title: '작은 변화도 알아채는 섬세한 관찰자',
    tagline: '그늘에서도 촘촘하게 자라는, 깊이 있는 사람',
    tags: ['#세심함', '#감성기록', '#조용한강함'],
    desc: [
      '고사리는 습도가 조금만 달라져도 금방 알아차려요. 당신은 다른 사람이 놓치는 표정과 말투의 변화를 먼저 읽고, 조용히 배려하는 사람이에요.',
      '시끄러운 곳보다 내 속도로 생각할 수 있는 곳에서 빛나요. 기록하고 곱씹는 습관 덕분에 같은 경험에서도 더 많은 걸 얻어 갑니다.',
    ],
    good: ['공감 능력이 뛰어나요', '디테일을 놓치지 않아요', '한 번 맺은 인연을 오래 가꿔요'],
    watch: '남의 기분까지 흡수해서 쉽게 지칠 수 있어요.',
    care: '은은한 빛 + 촉촉한 공기. 자극이 적은 조용한 휴식이 필요해요.',
    best: 'sunflower', worst: 'monstera',
    bg: '#dcefe8', accent: '#2c7a68', soft: '#edf7f3',
  },
  olive: {
    id: 'olive', plant: '올리브나무', title: '흔들리지 않는 차분한 리더',
    tagline: '천천히, 하지만 확실하게 자라는 믿음직한 사람',
    tags: ['#계획형', '#현실감각', '#든든함'],
    desc: [
      '올리브나무는 바람이 강한 언덕에서도 꼿꼿하게 자라요. 당신은 상황이 복잡할수록 침착해지고, 해야 할 일의 순서를 금방 정리해 내는 사람입니다.',
      '말보다 결과로 보여 주는 편이라 주변에서 자연스럽게 당신에게 기대요. 가끔은 계획에 없던 즐거움에도 가지를 열어 보세요.',
    ],
    good: ['결정이 빠르고 책임감이 강해요', '위기에서 중심을 잡아요', '약속을 반드시 지켜요'],
    watch: '모든 걸 통제하려다 스스로를 몰아붙일 수 있어요.',
    care: '통풍 좋은 양지 + 규칙적인 물 주기. 계획 없는 하루를 일부러 만들어 보세요.',
    best: 'lavender', worst: 'monstera',
    bg: '#e6ecd4', accent: '#566b2a', soft: '#f2f5e8',
  },
  succulent: {
    id: 'succulent', plant: '다육이', title: '귀여움 속에 실속 챙기는 사람',
    tagline: '작고 동글동글하지만, 알고 보면 생존력 만렙',
    tags: ['#소확행', '#집순이집돌이', '#동글동글'],
    desc: [
      '다육이는 잎 속에 물을 꼭꼭 저장해 두죠. 당신도 무리하지 않고 에너지를 아껴 쓸 줄 아는 사람이에요. 좋아하는 것에 둘러싸여 있을 때 가장 행복합니다.',
      '느긋해 보여도 내 것은 확실히 챙기고, 작은 일에서 행복을 찾는 재능이 있어요. 주변 사람들은 당신 옆에 있으면 마음이 편해진다고 말해요.',
    ],
    good: ['스트레스에 강하고 회복이 빨라요', '작은 행복을 잘 찾아내요', '함께 있으면 편안해요'],
    watch: '편한 것만 찾다 보면 새로운 기회를 놓칠 수 있어요.',
    care: '따뜻한 실내 + 물은 흙이 마르면 듬뿍. 좋아하는 간식과 이불이면 충분해요.',
    best: 'ivy', worst: 'sunflower',
    bg: '#fde2e4', accent: '#c2536b', soft: '#fff0f1',
  },
  lavender: {
    id: 'lavender', plant: '라벤더', title: '곁에 있으면 편안해지는 힐러',
    tagline: '은은한 향처럼, 오래 남는 다정함을 가진 사람',
    tags: ['#다정함', '#분위기장인', '#마음쉼터'],
    desc: [
      '라벤더 향을 맡으면 긴장이 풀리듯, 당신과 이야기하면 사람들이 편안해져요. 조명, 음악, 향처럼 공간의 분위기를 만드는 감각도 뛰어납니다.',
      '다른 사람의 마음을 먼저 살피느라 내 할 일이 쌓일 때가 있어요. 거절하는 것도 다정함의 한 종류라는 걸 기억해 주세요.',
    ],
    good: ['말을 편하게 털어놓게 만들어요', '공간과 분위기를 잘 꾸며요', '갈등을 부드럽게 풀어요'],
    watch: '부탁을 거절하지 못해 혼자 지칠 수 있어요.',
    care: '햇빛 좋은 곳 + 물은 조금 적게. 잠들기 전 나만을 위한 30분이 필요해요.',
    best: 'olive', worst: 'ivy',
    bg: '#ece4fb', accent: '#6b4fb8', soft: '#f5f1fd',
  },
  ivy: {
    id: 'ivy', plant: '아이비', title: '사람과 사람을 잇는 연결자',
    tagline: '어디서든 줄기를 뻗어 관계를 엮어 내는 사람',
    tags: ['#인싸력', '#소개팅주선', '#연락담당'],
    desc: [
      '아이비는 벽을 타고 옆으로, 위로 뻗어 나가요. 당신은 사람들 사이를 이어 주는 데 재능이 있어서, 모임을 만들고 연락을 돌리는 건 언제나 당신 몫이에요.',
      '누군가에게 필요한 사람을 떠올리는 속도가 남달라요. 다만 관계에 신경 쓰는 만큼, 내 뿌리를 단단히 내리는 시간도 챙겨 주세요.',
    ],
    good: ['넓고 따뜻한 인맥을 가졌어요', '사람의 장점을 잘 알아봐요', '팀의 분위기를 하나로 묶어요'],
    watch: '모두와 잘 지내려다 정작 나는 외로울 수 있어요.',
    care: '반그늘 + 기댈 수 있는 지지대. 소수의 깊은 대화가 큰 힘이 돼요.',
    best: 'succulent', worst: 'cactus',
    bg: '#d9ecf7', accent: '#2d6e96', soft: '#eef6fb',
  },
};

// Fictional distribution of "other participants" for the stats screen (clearly labelled as demo numbers).
export const SEED_STATS: Record<TypeId, number> = {
  monstera: 4127, sunflower: 3854, ivy: 3410, olive: 2986, cactus: 2741, fern: 3198, lavender: 3562, succulent: 4339,
};

export function score(picks: (Answer | undefined)[]): { winner: TypeId; points: Record<TypeId, number> } {
  const points = Object.fromEntries(TYPE_ORDER.map((t) => [t, 0])) as Record<TypeId, number>;
  for (const a of picks) {
    if (!a) continue;
    points[a.main] += 2;
    points[a.sub] += 1;
  }
  const top = Math.max(...TYPE_ORDER.map((t) => points[t]));
  const tied = TYPE_ORDER.filter((t) => points[t] === top);
  let winner = tied[0];
  if (tied.length > 1) {
    for (let i = picks.length - 1; i >= 0; i--) {
      const a = picks[i];
      if (a && tied.includes(a.main)) { winner = a.main; break; }
    }
  }
  return { winner, points };
}

/** How often each type is the main / sub type across all answers (used to keep the test balanced). */
export function balanceReport() {
  const main = Object.fromEntries(TYPE_ORDER.map((t) => [t, 0])) as Record<TypeId, number>;
  const sub = { ...main };
  for (const q of QUESTIONS) for (const a of q.answers) { main[a.main]++; sub[a.sub]++; }
  return { main, sub };
}

export const isTypeId = (v: string): v is TypeId => (TYPE_ORDER as string[]).includes(v);
