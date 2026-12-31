export type Lang = 'en' | 'ko';
export const LANGS: Lang[] = ['en', 'ko'];

const en = {
  title: 'Joule: see where your Mac battery went',
  description: 'A free Mac app that remembers every charge and every drain. See which day it went, how fast, and which charger brought it back, in 3D. Try it in your browser.',
  ogAlt: 'A month of battery charge as a landscape of paper slices, one for each day.',
  skip: 'Skip to content', other: '한국어', otherHref: '/joule/ko/', menu: 'What it does',
  nav: [['Busy or old?', '#aging'], ['Chargers', '#chargers'], ['Menu bar', '#menubar'], ['Try it', '#try']],
  get: 'Download', chip: 'Battery in the menu bar. Show what Joule puts here.',
  h1: 'Where did your battery go?',
  sub: 'Joule is a free Mac app that remembers every charge and every drain, then shows you which day it went, how fast, and what your charger really gave back.',
  cta: 'Download for Mac', cta2: 'Try it in your browser', ctaNote: 'Free. macOS 13 or later.',
  film: {
    label: 'How Joule shows your battery', pause: 'Pause', play: 'Play', drag: 'Drag to turn it. Point at a day.', dragTouch: 'Swipe to turn it. Tap a day.', example: 'Example data',
    tabs: ['One day', 'One month', 'The day it vanished'],
    caps: ['The height is how full the battery is, from morning to midnight.', 'Keep every day, and a month becomes a place you can look around.', 'One Thursday drops to the floor: 88% to 8% in 90 minutes.'],
    drain: 'Using battery', charge: 'Charging', rest: 'Full or asleep',
    hours: ['6 am', 'noon', '6 pm', 'midnight'],
    dayMarks: ['Unplugged', 'Busier', 'Plugged in'],
    badMarks: ['Late morning: 88%', '90 minutes later: 8%'],
    lowest: 'Lowest', used: 'Used on battery', days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], week: 'week',
    alt: 'A landscape made of 28 slices, one for each day. Each slice is as tall as the battery was full at that hour. Its edge is orange while the battery drains and green while it charges.',
  },
  aging: {
    h: 'Is your battery old, or were you just busy?',
    p: 'Both make a charge run out sooner. Only one of them means a new battery. Joule measures them apart.',
    slider: 'Month', month: (n: number) => `Month ${n}`, hours: (h: number, m: number) => `${h} h ${m} min`,
    lasts: 'A full charge lasts', work: 'Lost to heavier work', age: 'Lost to battery age', holds: 'The battery still holds', ofNew: 'of what it held when new',
    says: ['Like new.', 'You are working it harder. The battery is fine.', 'Now it is age as well.'],
    note: 'Example: one invented year.',
  },
  chargers: {
    h: 'It says 90 W. Your Mac got 69.',
    p: 'Joule knows each charger you plug in and writes down what really arrives. Pick one.',
    names: ['90 W charger', '35 W charger', '30 W charger', 'Power bank'], label: 'On the label', none: 'not compared', real: 'Reached the Mac', pick: 'Choose a charger',
    note: 'Measured with Joule on one MacBook. A gap is not always a fault: a Mac takes only what it needs, and less as the battery fills up.',
  },
  bar: {
    h: 'One click, and you know.',
    p: 'Joule lives in the menu bar. Choose what you see there, then click it for the rest. This is the real panel, running here on example numbers.',
    show: 'Show in the menu bar', items: ['Battery level', 'Time left', 'Power in use', 'Temperature'], plug: 'Plug in the charger', unplug: 'Unplug the charger', frame: 'Joule panel with example numbers',
  },
  try: {
    h: 'Don’t take our word for it. Turn it yourself.',
    p: 'The same viewer you get on your Mac, filled with an invented month. Nothing to install, nothing read from your computer.',
    open: 'Open Joule here', full: 'Open in its own tab', alt: 'The Joule viewer with a month of charge and drain lines in 3D', frame: 'Joule viewer with example data', small: 'It is made for a big screen. On a phone, turn it sideways.',
    can: ['Turn a month of battery around in 3D, or lay it flat as a timeline.', 'Color it by processor load, temperature or watts.', 'Mark any two moments and get the energy between them.', 'See when the battery will run out, from how you really use it.'],
  },
  quiet: {
    h: 'It watches the battery. Not you.',
    rows: [['Stays on your Mac', 'The history is one file on your own disk. No account and no upload.'], ['Barely there', 'One reading a minute. It asks for no password and installs no system extension.'], ['Checked by Apple', 'Signed and notarized, so it opens without a warning. It updates itself.']],
  },
  end: {
    h: 'Your history starts the day you install it.', p: 'Joule cannot look back at last month. Start today, and next month you will have an answer.',
    arm: 'Apple silicon', armNote: 'M1 or later', intel: 'Intel', intelNote: 'Level, health and speed only',
    steps: ['Open the file you downloaded.', 'Drag Joule to Applications.', 'Open it and allow recording. That is all.'], which: 'Not sure? Apple menu, then About This Mac. If it says M1, M2 or higher, choose Apple silicon.',
  },
  faq: {
    h: 'Questions',
    rows: [
      ['Is it really free?', 'Yes. There is nothing to buy and no trial that ends.'],
      ['How is this different from System Settings?', 'macOS shows your charge level for the last 24 hours. Joule keeps every reading, so you can compare days and months, and it measures what each charger delivers.'],
      ['Will it wear out my battery?', 'It reads numbers the Mac already keeps, once a minute. It does not change how your Mac charges.'],
      ['What does not work on Intel Macs?', 'Watts and charger measurements. Those come from sensors that Joule supports only on Apple silicon.'],
      ['How do I remove it?', 'Turn off recording in the menu bar, quit, and move Joule to the Trash. Your history is in Library/Application Support/joule, and you can delete that folder too.'],
    ],
  },
  foot: { by: 'Made by Kim Dongryeong', links: [['Why is my battery draining?', '/joule/guide/'], ['Source on GitHub', 'https://github.com/kim-dongryeong/joule-battery-power-charging-analyzer'], ['Report a problem', 'https://github.com/kim-dongryeong/joule-battery-power-charging-analyzer/issues/new/choose'], ['Other projects', '/projects/']] },
};

const ko: typeof en = {
  title: 'Joule: 맥 배터리가 어디로 갔는지 보여 주는 앱',
  description: '충전과 방전을 모두 기억하는 무료 맥 앱입니다. 어느 날 얼마나 빨리 닳았는지, 어떤 충전기로 얼마나 채웠는지 입체로 보여 줍니다. 브라우저에서 바로 써 볼 수 있습니다.',
  ogAlt: '한 달 동안의 배터리 잔량을 하루에 한 장씩 세워 만든 풍경.',
  skip: '본문으로 가기', other: 'English', otherHref: '/joule/', menu: '하는 일',
  nav: [['노화일까?', '#aging'], ['충전기', '#chargers'], ['메뉴바', '#menubar'], ['써 보기', '#try']],
  get: '다운로드', chip: '메뉴바의 배터리 표시. Joule이 여기에 무엇을 보여 주는지 보기.',
  h1: '배터리가 다 어디로 갔지?',
  sub: 'Joule은 충전과 방전을 모두 기억하는 무료 맥 앱입니다. 어느 날 얼마나 빨리 닳았는지, 충전기가 실제로 얼마를 채워 줬는지 보여 줍니다.',
  cta: '맥용 다운로드', cta2: '브라우저에서 써 보기', ctaNote: '무료. macOS 13 이상.',
  film: {
    label: 'Joule이 배터리를 보여 주는 방법', pause: '멈춤', play: '재생', drag: '끌어서 돌려 보세요. 하루를 가리켜 보세요.', dragTouch: '밀어서 돌려 보세요. 하루를 눌러 보세요.', example: '예시 데이터',
    tabs: ['하루', '한 달', '사라진 날'],
    caps: ['높이는 배터리 잔량입니다. 아침부터 자정까지입니다.', '날마다 한 장씩 세우면 한 달이 둘러볼 수 있는 풍경이 됩니다.', '어느 목요일만 바닥까지 꺼져 있습니다. 90분 만에 88%에서 8%가 됐습니다.'],
    drain: '배터리 사용', charge: '충전', rest: '완충 또는 잠자기',
    hours: ['오전 6시', '정오', '오후 6시', '자정'],
    dayMarks: ['충전기 뽑음', '일이 많아짐', '충전 시작'],
    badMarks: ['늦은 아침: 88%', '90분 뒤: 8%'],
    lowest: '가장 낮을 때', used: '배터리로 쓴 양', days: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'], week: '주차',
    alt: '하루에 한 장씩, 28장을 세워 만든 풍경입니다. 각 장의 높이는 그 시각의 배터리 잔량입니다. 윗선은 배터리를 쓰는 동안 주황색, 충전하는 동안 초록색입니다.',
  },
  aging: {
    h: '배터리가 늙은 걸까, 내가 바빴던 걸까?',
    p: '둘 다 배터리를 빨리 닳게 합니다. 하지만 배터리를 바꿔야 하는 건 한쪽뿐입니다. Joule은 둘을 따로 잽니다.',
    slider: '달', month: n => `${n}개월째`, hours: (h, m) => `${h}시간 ${m}분`,
    lasts: '완충하면 쓸 수 있는 시간', work: '일이 많아져서 줄어든 시간', age: '배터리가 늙어서 줄어든 시간', holds: '지금 담을 수 있는 양', ofNew: '새 배터리와 비교한 값',
    says: ['새것과 같습니다.', '일이 많아졌을 뿐입니다. 배터리는 멀쩡합니다.', '이제는 배터리도 늙었습니다.'],
    note: '예시로 만든 1년입니다.',
  },
  chargers: {
    h: '90W라고 적혀 있는데, 맥에는 69W가 왔습니다.',
    p: 'Joule은 꽂은 충전기를 알아보고 실제로 들어온 전력을 적어 둡니다. 하나를 골라 보세요.',
    names: ['90W 충전기', '35W 충전기', '30W 충전기', '보조배터리'], label: '충전기에 적힌 값', none: '비교하지 않음', real: '맥에 들어온 값', pick: '충전기 고르기',
    note: '맥북 한 대에서 Joule로 잰 값입니다. 차이가 난다고 고장은 아닙니다. 맥은 필요한 만큼만 받고, 배터리가 찰수록 덜 받습니다.',
  },
  bar: {
    h: '한 번 누르면 바로 압니다.',
    p: 'Joule은 메뉴바에 있습니다. 무엇을 보여 줄지 고르고, 누르면 나머지를 볼 수 있습니다. 아래는 실제 앱의 패널이고, 예시 숫자로 움직입니다.',
    show: '메뉴바에 표시할 것', items: ['배터리 잔량', '남은 시간', '쓰는 전력', '온도'], plug: '충전기 꽂기', unplug: '충전기 뽑기', frame: '예시 숫자로 움직이는 Joule 패널',
  },
  try: {
    h: '설명보다 직접 돌려 보는 게 빠릅니다.',
    p: '맥에 설치하면 보게 될 화면에 예시로 만든 한 달을 넣었습니다. 설치할 것이 없고, 이 컴퓨터에서 아무것도 읽지 않습니다.',
    open: '여기서 Joule 열기', full: '새 탭에서 열기', alt: '한 달 동안의 충전과 방전을 입체로 보여 주는 Joule 화면', frame: '예시 데이터를 넣은 Joule 화면', small: '큰 화면에 맞춘 앱입니다. 휴대폰에서는 가로로 돌려 보세요.',
    can: ['한 달을 입체로 돌려 보거나, 시간 순서대로 펼쳐 봅니다.', '프로세서 부하, 온도, 전력에 따라 색을 바꿉니다.', '두 시점을 고르면 그 사이의 전력량을 계산합니다.', '내가 실제로 쓰는 속도로 언제 꺼질지 예상합니다.'],
  },
  quiet: {
    h: '배터리만 봅니다. 사람은 보지 않습니다.',
    rows: [['맥 안에만 남습니다', '기록은 내 디스크의 파일 하나입니다. 계정도 없고 전송도 하지 않습니다.'], ['있는 듯 없는 듯', '1분에 한 번만 읽습니다. 비밀번호를 묻지 않고, 시스템 확장 프로그램도 설치하지 않습니다.'], ['Apple이 검사했습니다', '서명과 공증을 받아 경고 없이 열립니다. 업데이트도 알아서 합니다.']],
  },
  end: {
    h: '기록은 설치한 날부터 시작됩니다.', p: 'Joule도 지난달을 되돌아볼 수는 없습니다. 오늘 시작하면 다음 달에는 답이 있습니다.',
    arm: 'Apple 실리콘', armNote: 'M1 이상', intel: 'Intel', intelNote: '잔량, 건강, 속도만 지원',
    steps: ['내려받은 파일을 엽니다.', 'Joule을 응용 프로그램 폴더로 끕니다.', 'Joule을 열고 기록을 허용하면 끝입니다.'], which: '잘 모르겠다면 Apple 메뉴에서 이 Mac에 관하여를 여세요. M1, M2처럼 M으로 시작하면 Apple 실리콘입니다.',
  },
  faq: {
    h: '자주 묻는 질문',
    rows: [
      ['정말 무료인가요?', '네. 살 것도 없고, 끝나는 체험 기간도 없습니다.'],
      ['시스템 설정의 배터리 화면과 무엇이 다른가요?', 'macOS는 잔량을 최근 24시간까지만 보여 줍니다. Joule은 기록을 모두 간직해서 날과 달을 서로 비교할 수 있고, 충전기마다 실제로 들어온 전력을 잽니다.'],
      ['배터리가 더 빨리 닳지는 않나요?', '맥이 이미 가지고 있는 숫자를 1분에 한 번 읽을 뿐입니다. 맥이 충전하는 방식은 바꾸지 않습니다.'],
      ['Intel 맥에서는 무엇이 안 되나요?', '전력과 충전기 측정입니다. Joule이 Apple 실리콘의 센서만 지원하기 때문입니다.'],
      ['어떻게 지우나요?', '메뉴바에서 기록을 끄고, 앱을 종료한 뒤 휴지통에 넣으세요. 기록은 라이브러리/Application Support/joule 폴더에 있고, 이 폴더도 지울 수 있습니다.'],
    ],
  },
  foot: { by: '만든 사람: 김동령', links: [['배터리가 빨리 닳는 이유 찾기', '/joule/ko/guide/'], ['GitHub 소스', en.foot.links[1][1]], ['문제 알리기', en.foot.links[2][1]], ['다른 프로젝트', '/projects/']] },
};
export const TEXTS = { en, ko };
