// Menu data for the QR table-order demo. The café "달무리 커피 & 브런치", its menu and prices are fictional.

export interface Choice { id: string; label: string; price?: number; }
export interface OptionGroup {
  id: string;
  label: string;
  type: 'single' | 'multi';
  choices: Choice[];
  default?: string; // single: chosen choice id
  max?: number; // multi: how many can be picked
  /** Only show this group when another group has a given choice (e.g. 얼음 양 only for ICE). */
  showIf?: { group: string; choice: string };
}
export interface Art {
  kind: 'latte' | 'iced' | 'tea' | 'toast' | 'pancake' | 'salad' | 'plate' | 'cheesecake' | 'scone' | 'croissant' | 'tiramisu';
  color?: string; // drink colour
  glass?: 'coffee' | 'latte' | 'cream' | 'fruit'; // how an iced drink is layered
  accent?: string; // garnish / art colour
  bg: string; // thumbnail background
}
export interface MenuItem {
  id: string;
  cat: string;
  name: string;
  desc: string;
  price: number;
  art: Art;
  badge?: 'BEST' | 'NEW' | '시그니처';
  soldOut?: boolean;
  options: OptionGroup[];
  kcal?: number;
}

/* ---- shared option groups ---- */
const temp = (iceOnly = false): OptionGroup => ({
  id: 'temp', label: '온도', type: 'single', default: iceOnly ? 'ice' : 'hot',
  choices: iceOnly ? [{ id: 'ice', label: 'ICE' }] : [{ id: 'hot', label: 'HOT' }, { id: 'ice', label: 'ICE' }],
});
const size: OptionGroup = { id: 'size', label: '사이즈', type: 'single', default: 'r', choices: [{ id: 'r', label: '레귤러' }, { id: 'l', label: '라지', price: 800 }] };
const shot: OptionGroup = {
  id: 'shot', label: '샷', type: 'single', default: 'base',
  choices: [{ id: 'base', label: '기본 (2샷)' }, { id: 'light', label: '연하게 (1샷)' }, { id: 'extra', label: '샷 추가', price: 500 }, { id: 'decaf', label: '디카페인', price: 500 }],
};
const ice = (dflt = 'normal'): OptionGroup => ({
  id: 'ice', label: '얼음 양', type: 'single', default: dflt, showIf: { group: 'temp', choice: 'ice' },
  choices: [{ id: 'less', label: '적게' }, { id: 'normal', label: '보통' }, { id: 'more', label: '많이' }],
});
const sweet = (dflt = '100'): OptionGroup => ({
  id: 'sweet', label: '당도', type: 'single', default: dflt,
  choices: [{ id: '0', label: '0%' }, { id: '30', label: '30%' }, { id: '50', label: '50%' }, { id: '100', label: '100%' }],
});

export const CATEGORIES = [
  { id: 'coffee', label: '커피' },
  { id: 'tea', label: '논커피 · 티' },
  { id: 'ade', label: '에이드' },
  { id: 'brunch', label: '브런치' },
  { id: 'dessert', label: '디저트' },
];

export const MENU: MenuItem[] = [
  // coffee
  {
    id: 'dalmuri-latte', cat: 'coffee', name: '달무리 라떼', badge: '시그니처', price: 5800, kcal: 240,
    desc: '흑당 시럽 위에 우유와 에스프레소, 달처럼 동그란 크림을 올렸어요.',
    art: { kind: 'latte', color: '#b5835a', accent: '#fff6e6', bg: '#f6e6d4' },
    options: [temp(), size, shot, ice(), sweet()],
  },
  {
    id: 'americano', cat: 'coffee', name: '아메리카노', badge: 'BEST', price: 4500, kcal: 10,
    desc: '고소한 견과류 향의 하우스 블렌드 원두로 내려요.',
    art: { kind: 'iced', glass: 'coffee', color: '#4a2c1a', accent: '#c9a27a', bg: '#efe3d3' },
    options: [temp(), size, shot, ice()],
  },
  {
    id: 'cafe-latte', cat: 'coffee', name: '카페 라떼', price: 5300, kcal: 190,
    desc: '에스프레소와 부드럽게 데운 우유의 기본 조합.',
    art: { kind: 'latte', color: '#c69a6d', accent: '#ffffff', bg: '#f3e9de' },
    options: [temp(), size, shot, ice()],
  },
  {
    id: 'vanilla-latte', cat: 'coffee', name: '바닐라 빈 라떼', price: 5800, kcal: 230,
    desc: '바닐라 빈을 직접 끓여 만든 시럽이 들어가요.',
    art: { kind: 'iced', glass: 'latte', color: '#d9b48c', accent: '#f7e7c6', bg: '#fbf0dc' },
    options: [temp(), size, shot, ice(), sweet()],
  },
  {
    id: 'einspanner', cat: 'coffee', name: '아인슈페너', badge: 'NEW', price: 6000, kcal: 260,
    desc: '진한 커피 위에 쫀쫀한 크림을 두껍게 얹었어요. 섞지 말고 드세요.',
    art: { kind: 'iced', glass: 'cream', color: '#3b2416', accent: '#fff8ec', bg: '#eee4d8' },
    options: [temp(true), shot, ice('less')],
  },
  // tea / non-coffee
  {
    id: 'matcha-latte', cat: 'tea', name: '말차 라떼', badge: 'BEST', price: 6000, kcal: 210,
    desc: '제주산 말차를 곱게 풀어 쌉싸름하고 진해요.',
    art: { kind: 'latte', color: '#8bb86a', accent: '#eaf5dd', bg: '#e6f1dc' },
    options: [temp(), size, ice(), sweet('50')],
  },
  {
    id: 'sweet-potato', cat: 'tea', name: '고구마 라떼', price: 5800, kcal: 280,
    desc: '직접 찐 호박고구마를 갈아 넣어 든든해요.',
    art: { kind: 'latte', color: '#e0a35c', accent: '#fff0d8', bg: '#fbe8d2' },
    options: [temp(), size, ice(), sweet('50')],
  },
  {
    id: 'earl-grey', cat: 'tea', name: '얼그레이 밀크티', price: 6200, kcal: 200,
    desc: '진하게 우린 얼그레이에 우유를 더한 밀크티.',
    art: { kind: 'iced', glass: 'latte', color: '#b08a6a', accent: '#eadfce', bg: '#efe6dc' },
    options: [temp(), size, ice(), sweet('50')],
  },
  {
    id: 'yuja-chamomile', cat: 'tea', name: '유자 캐모마일', price: 5500, kcal: 120,
    desc: '수제 유자청과 캐모마일, 잠들기 전에도 좋아요.',
    art: { kind: 'tea', color: '#f0c24a', accent: '#ffe48a', bg: '#fff4cf' },
    options: [temp(), ice(), sweet('100')],
  },
  // ade
  {
    id: 'grapefruit-ade', cat: 'ade', name: '자몽 에이드', badge: 'BEST', price: 6000, kcal: 150,
    desc: '생자몽 과육이 가득, 톡 쏘는 탄산과 함께.',
    art: { kind: 'iced', glass: 'fruit', color: '#ff8a7a', accent: '#ff5f57', bg: '#ffe3de' },
    options: [temp(true), size, ice(), sweet()],
  },
  {
    id: 'green-grape-ade', cat: 'ade', name: '청포도 에이드', price: 6000, kcal: 160,
    desc: '청포도 알갱이를 씹는 재미가 있어요.',
    art: { kind: 'iced', glass: 'fruit', color: '#b9de7a', accent: '#8cc152', bg: '#ecf6da' },
    options: [temp(true), size, ice(), sweet()],
  },
  {
    id: 'strawberry', cat: 'ade', name: '생딸기 주스', price: 6800, soldOut: true, kcal: 180,
    desc: '제철 딸기를 통째로 갈았어요. 오늘 준비한 딸기가 모두 소진됐어요.',
    art: { kind: 'iced', glass: 'fruit', color: '#f2667a', accent: '#e0324c', bg: '#fde0e4' },
    options: [temp(true), sweet()],
  },
  // brunch
  {
    id: 'ricotta-toast', cat: 'brunch', name: '리코타 허니 토스트', badge: 'BEST', price: 12800, kcal: 520,
    desc: '직접 만든 리코타 치즈, 꿀, 견과류를 올린 사워도우 토스트.',
    art: { kind: 'toast', bg: '#fbeed6' },
    options: [
      { id: 'add', label: '추가 토핑', type: 'multi', max: 3, choices: [{ id: 'egg', label: '반숙 달걀', price: 1500 }, { id: 'bacon', label: '베이컨', price: 2500 }, { id: 'fig', label: '무화과', price: 2000 }] },
    ],
  },
  {
    id: 'souffle', cat: 'brunch', name: '수플레 팬케이크', badge: '시그니처', price: 14500, kcal: 640,
    desc: '주문 후 굽기 시작해요. 약 15분 걸려요.',
    art: { kind: 'pancake', bg: '#fff0d6' },
    options: [
      { id: 'syrup', label: '시럽', type: 'single', default: 'maple', choices: [{ id: 'maple', label: '메이플' }, { id: 'berry', label: '베리 콩포트', price: 1000 }, { id: 'choco', label: '초콜릿', price: 800 }] },
      { id: 'cream', label: '생크림', type: 'single', default: 'yes', choices: [{ id: 'yes', label: '올려 주세요' }, { id: 'side', label: '따로 주세요' }, { id: 'no', label: '빼 주세요' }] },
    ],
  },
  {
    id: 'salmon-bowl', cat: 'brunch', name: '훈제연어 샐러드 보울', price: 13900, kcal: 430,
    desc: '훈제연어, 아보카도, 퀴노아와 제철 채소.',
    art: { kind: 'salad', bg: '#e3f2e1' },
    options: [
      { id: 'dressing', label: '드레싱', type: 'single', default: 'yuzu', choices: [{ id: 'yuzu', label: '유자 간장' }, { id: 'balsamic', label: '발사믹' }, { id: 'sesame', label: '참깨' }] },
      { id: 'add', label: '추가', type: 'multi', max: 2, choices: [{ id: 'salmon', label: '연어 추가', price: 4000 }, { id: 'egg', label: '반숙 달걀', price: 1500 }] },
    ],
  },
  {
    id: 'brunch-plate', cat: 'brunch', name: '달무리 브런치 플레이트', price: 15800, kcal: 780,
    desc: '스크램블, 베이컨, 소시지, 구운 토마토와 토스트 한 접시.',
    art: { kind: 'plate', bg: '#fde9d9' },
    options: [
      { id: 'egg', label: '달걀 조리', type: 'single', default: 'scramble', choices: [{ id: 'scramble', label: '스크램블' }, { id: 'sunny', label: '서니사이드업' }, { id: 'over', label: '완숙 프라이' }] },
      { id: 'bread', label: '빵', type: 'single', default: 'sour', choices: [{ id: 'sour', label: '사워도우' }, { id: 'brioche', label: '브리오슈', price: 500 }] },
    ],
  },
  // dessert
  {
    id: 'basque', cat: 'dessert', name: '바스크 치즈케이크', badge: 'BEST', price: 6800, kcal: 410,
    desc: '겉은 까맣게 그을리고 속은 촉촉하게.',
    art: { kind: 'cheesecake', bg: '#fbefd8' },
    options: [],
  },
  {
    id: 'scone', cat: 'dessert', name: '소금 버터 스콘', price: 3800, kcal: 330,
    desc: '겉은 바삭, 속은 포슬포슬. 데워 드리면 더 맛있어요.',
    art: { kind: 'scone', bg: '#f6ead6' },
    options: [
      { id: 'warm', label: '데우기', type: 'single', default: 'warm', choices: [{ id: 'warm', label: '따뜻하게' }, { id: 'room', label: '그대로' }] },
      { id: 'add', label: '곁들임', type: 'multi', max: 2, choices: [{ id: 'clotted', label: '클로티드 크림', price: 1000 }, { id: 'jam', label: '딸기잼', price: 500 }] },
    ],
  },
  {
    id: 'croissant', cat: 'dessert', name: '버터 크루아상', price: 4200, kcal: 290,
    desc: '프랑스산 버터로 매일 아침 구워요.',
    art: { kind: 'croissant', bg: '#fcebd0' },
    options: [{ id: 'warm', label: '데우기', type: 'single', default: 'warm', choices: [{ id: 'warm', label: '따뜻하게' }, { id: 'room', label: '그대로' }] }],
  },
  {
    id: 'tiramisu', cat: 'dessert', name: '컵 티라미수', badge: 'NEW', price: 7200, kcal: 380,
    desc: '마스카포네 크림과 에스프레소에 적신 시트.',
    art: { kind: 'tiramisu', bg: '#efe3d6' },
    options: [],
  },
];

export const STORE = { name: '달무리', full: '달무리 커피 & 브런치', table: 7 };
