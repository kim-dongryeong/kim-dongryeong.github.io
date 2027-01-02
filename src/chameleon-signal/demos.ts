// The texts of the demo at the top of /chameleon-signal/obsidian/ and /chameleon-signal/chrome/.
// The novel is in the public domain (Project Gutenberg, no. 1342); the people, places and offers in the others are invented.
export interface Demo {
  id: string;
  /** What the button says: the kind of text, as a visitor would call it. */
  tab: string;
  lang: string;
  title: string;
  body: string[];
  /** The words that are typed in the demo, and the one that is picked with a right-click. */
  typed: string[];
  picked: string;
  site?: string;
  address?: string;
}

export const NOTES: Demo[] = [
  {
    id: 'meeting', tab: 'Meeting notes', lang: 'en', title: 'Spring newsletter', typed: ['budget', 'Friday'], picked: 'Mina', body: [
      'The draft is nearly there. Mina wants a shorter opening, and Joon will send photos by Friday.',
      'The budget is still open. Printing takes most of it, so Joon will ask for a second quote before Friday. If the price is higher than last year, we cut two pages.',
      'We are printing one long story instead of four small ones. If readers miss the old format, we can switch back in June.',
      'Mina sends the next draft on Friday. I check it against the budget, and the final draft goes to print.',
    ],
  },
  {
    id: 'lecture', tab: 'Lecture notes', lang: 'en', title: 'Photosynthesis', typed: ['ATP', 'light'], picked: 'electrons', body: [
      'Photosynthesis happens in two stages. The light reactions catch energy, and the Calvin cycle spends it on building sugar.',
      'The light reactions take place in the thylakoid membrane. Chlorophyll absorbs light, mostly red and blue, and passes excited electrons down a chain of proteins.',
      'Water is split to replace the lost electrons. As electrons move along the chain, protons collect inside the thylakoid. They flow back through ATP synthase, and that flow makes ATP.',
      'The Calvin cycle runs in the stroma. It does not need light directly, but it stops soon after dark because ATP runs out.',
    ],
  },
  {
    id: 'novel', tab: 'A novel', lang: 'en', title: 'Pride and Prejudice, chapter 1', typed: ['Bingley', 'single'], picked: 'Netherfield', body: [
      '“My dear Mr. Bennet,” said his lady to him one day, “have you heard that Netherfield Park is let at last?”',
      'Mr. Bennet replied that he had not.',
      '“Why, my dear, you must know, Mrs. Long says that Netherfield is taken by a young man of large fortune from the north of England.”',
      '“What is his name?” “Bingley.” “Is he married or single?”',
      '“Oh, single, my dear, to be sure! A single man of large fortune; four or five thousand a year. What a fine thing for our girls!”',
      '“But, my dear, you must indeed go and see Mr. Bingley when he comes into the neighbourhood.”',
    ],
  },
  {
    id: 'minutes', tab: '한국어 회의록', lang: 'ko', title: '봄 소식지 회의', typed: ['예산', '금요일'], picked: '민아', body: [
      '민아가 표지 시안 세 개를 가져왔다. 두 번째 시안이 가장 읽기 쉽다는 데 모두 동의했다.',
      '준호는 인쇄 비용이 걱정이라고 했다. 종이값이 작년보다 올라서 지금 예산으로는 24쪽까지만 가능하다. 예산을 늘리거나 쪽수를 줄여야 한다.',
      '마감은 다음 주 금요일이다. 민아는 수요일까지 사진을 고르고, 금요일 오전에 인쇄소로 파일을 보낸다.',
      '예산이 바뀌면 바로 모두에게 알린다. 다음 회의는 마감 다음 날인 토요일이다.',
    ],
  },
];

export const PAGES: Demo[] = [
  {
    id: 'job', tab: 'A job offer', lang: 'en', site: 'Northlight Jobs', address: 'northlight.example/jobs/garden-planner', title: 'Garden planner for schools', typed: ['remote', 'salary'], picked: 'deadline', body: [
      'We need someone who plans vegetable gardens together with schools. The job is remote, with two visits a month. The deadline for letters is 12 March.',
      'The salary is 34,000 to 38,000 pounds a year. Part-time is possible, and then the salary is adjusted. There is a small budget for travel and tools.',
      'You have worked with children before, and you can explain a plan to people who have never held a spade. Remote work means that you manage your own week.',
      'Send a short letter and one garden plan you are proud of. We start reading after the deadline and answer everybody.',
    ],
  },
  {
    id: 'mill', tab: 'An article', lang: 'en', site: 'The Harbour Letter', address: 'harbourletter.example/tide-mill', title: 'The mill that waits for the moon', typed: ['tide', 'gate'], picked: 'pond', body: [
      'A tide mill has no river. Twice a day the sea fills a pond behind a wall, and a gate closes when the tide turns. The miller waits until the water outside is low. Then the pond runs out under the wheel, and the wheel turns the stones.',
      'That makes for odd hours. The tide comes about fifty minutes later each day, so the miller works in the morning one week and at midnight the next.',
      'Ines Varga has run the mill for eleven years. “The pond does the work,” Ines says, “but the gate decides when.” A stuck gate means a day without flour.',
    ],
  },
  {
    id: 'reviews', tab: 'Product reviews', lang: 'en', site: 'Camp & Kettle', address: 'campandkettle.example/trail-lamp/reviews', title: 'Trail lamp: what buyers say', typed: ['battery', 'strap'], picked: 'bright', body: [
      '“Very bright for its size. The battery lasted three nights, and I forgot the charger at home, so that mattered.”',
      '“The strap slips when it is wet. I sewed a few stitches into the strap and now it holds.”',
      '“Good lamp, but after a year the battery is weaker. The shop sent me a new battery without asking questions.”',
      '“Almost too bright for reading in a tent. The red light is better. The strap is comfortable.”',
    ],
  },
  {
    id: 'bakery', tab: '한국어 기사', lang: 'ko', site: '골목 신문', address: 'golmok.example/bakery', title: '새벽 네 시의 빵집', typed: ['반죽', '오븐'], picked: '새벽', body: [
      '빵집의 하루는 새벽 네 시에 시작한다. 은주 씨는 먼저 오븐을 켜고, 어젯밤에 만들어 둔 반죽을 꺼낸다.',
      '반죽은 온도에 예민하다. 여름에는 얼음물을 쓰고, 겨울에는 오븐 옆에 반죽을 둔다. “반죽이 기다리는 게 아니라 제가 기다리는 거예요.”',
      '새벽 여섯 시, 첫 식빵이 오븐에서 나온다. 이 시간에 오는 손님은 늘 같다. 새벽 근무를 마친 버스 기사들이다.',
    ],
  },
];
