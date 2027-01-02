// Words of the intro page, in English and Korean. The buttons inside the demo stay English, because the extension itself is in English.
export const SLIDES = [
  { id: 'mzg0nzi1', kind: 'image', src: '/assets/drive-attachments/sunset.webp', pos: '62% 50%' },
  { id: 'mzg0nzi2', kind: 'video', src: '/assets/drive-attachments/boat.webp', video: '/assets/drive-attachments/boat.mp4', pos: '50% 50%' },
  { id: 'mzg0nzi3', kind: 'image', src: '/assets/drive-attachments/village.webp', pos: '40% 50%' },
  { id: 'mzg0nzi4', kind: 'image', src: '/assets/drive-attachments/forest.webp', pos: '50% 50%' },
] as const;

export const ICON =
  '<svg viewBox="0 0 824 824" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="824" height="824" rx="185" fill="#26113f"/><g class="ring" stroke-width="72"><path d="M179.9 524.0A268 268 0 0 1 195.2 232.5" stroke="#ff9a45"/><path d="M266.0 165.2A268 268 0 0 1 558.0 165.2" stroke="#ff4f7c"/><path d="M628.8 232.5A268 268 0 0 1 644.1 524.0" stroke="#b84df5"/></g><path d="M412 274v416M284 562l128 128 128-128" stroke="#fff" stroke-width="92"/></svg>';

const en = {
  title: 'Media Downloader for Instagram: save stories, reels and posts',
  description: 'A Chrome extension that saves the Instagram story, reel, post or highlight you are looking at to your computer. One small button, tidy folders, no account and no tracking.',
  skip: 'Skip to content',
  other: { href: '/media-downloader/ko/', label: '한국어', lang: 'ko' },
  h1: ['Save the story', 'on your screen.'],
  lead: 'A Chrome extension for instagram.com on your computer. Press the small button, and the story, reel, post or highlight on the screen is saved to your Downloads folder.',
  soon: 'Coming soon to the Chrome Web Store.',
  tryIt: 'Try it here: press the small button in the corner.',
  watching: 'Watch: the button opens, and the story is saved.',
  yourTurn: 'Your turn. Press the small button, or drag it somewhere else.',
  demoLabel: 'Try the extension on a sample story',
  prev: 'Previous slide', next: 'Next slide',
  folder: 'Downloads', empty: 'Nothing saved yet.',
  small: {
    h: 'Out of the way until you need it.',
    p: 'You see one small button at the bottom right. It opens when you press it and shrinks when you press anywhere else. Drag it wherever you like, and it stays there next time.',
    states: [['', 'Waiting'], ['busy', 'Saving, the ring turns'], ['ok', 'Saved'], ['warn', 'Something was not saved']],
    hide: 'To hide even the small button, press the extension’s icon in the Chrome toolbar. Press it again to bring it back.',
  },
  what: {
    h: 'One, or all of them.',
    head: ['You are looking at', 'Download current', 'Download all on this page'],
    rows: [
      ['A story', 'The slide on the screen', 'Every slide of that story'],
      ['A highlight', 'The slide on the screen', 'Every slide of that highlight'],
      ['A post with several photos', 'The photo or video in view', 'Every photo and video in the post'],
      ['A reel', 'The reel', 'The reel'],
    ],
    p: 'Each photo and video is saved in the best version Instagram gives to the page. The cover picture of a video is left out unless you ask for it.',
  },
  names: {
    h: 'You can still find it next year.',
    p: 'Files go into a folder for each account, and the name tells you what it is. If you prefer fewer folders, switch to flat folders in the options.',
    parts: [['video', 'photo or video'], ['lake_diary', 'account'], ['story', 'where it was'], ['mzg0nzi2', 'its ID'], ['20270102_181205', 'when you saved it']],
  },
  priv: {
    h: 'It sees what you see. Nothing more.',
    items: [
      ['Only what you can already open.', 'It works with the Instagram you are signed in to. It cannot open private accounts or close friends stories that are closed to you.'],
      ['Nothing is sent to us.', 'There is no server, no account with us, no ads and no usage data. Your browser saves the files straight from Instagram.'],
      ['Two permissions.', 'Saving files, and reading www.instagram.com. It does not run on any other site.'],
    ],
    respect: 'Other people’s photos and videos belong to them. Save your own, or ask before you use someone else’s.',
  },
  qa: {
    h: 'Good to know',
    items: [
      ['When can I install it?', 'After Google has reviewed it. The link to the Chrome Web Store will be on this page.'],
      ['What does it cost?', 'The first version will be free.'],
      ['Does it work on my phone?', 'No. It is for Chrome on a computer.'],
      ['Can it save a whole profile at once?', 'No. It saves what is open in front of you: one story, highlight, post or reel.'],
      ['It says no media was found.', 'Wait until the photo or video has loaded, then press again. If it still fails, refresh the page.'],
    ],
  },
  foot: { by: 'Made by', projects: 'Other projects', problem: 'Report a problem', privacy: 'Privacy' },
  legal: 'An independent tool. Not affiliated with, endorsed by or sponsored by Instagram or Meta. Instagram is a trademark of Meta Platforms, Inc. The sample photos are in the public domain (CC0), and the account in the demo is made up.',
};

const ko: typeof en = {
  title: 'Media Downloader for Instagram: 인스타그램 스토리, 릴스, 게시물 저장',
  description: '지금 보고 있는 인스타그램 스토리, 릴스, 게시물, 하이라이트를 컴퓨터에 저장하는 크롬 확장 프로그램입니다. 작은 버튼 하나로 저장하고, 계정별 폴더에 정리합니다. 회원 가입도 추적도 없습니다.',
  skip: '본문으로',
  other: { href: '/media-downloader/', label: 'English', lang: 'en' },
  h1: ['지금 보는 스토리를', '그대로 저장하세요.'],
  lead: '컴퓨터로 보는 인스타그램을 위한 크롬 확장 프로그램입니다. 작은 버튼을 누르면 화면에 있는 스토리, 릴스, 게시물, 하이라이트가 다운로드 폴더에 저장됩니다.',
  soon: '곧 Chrome 웹 스토어에 나옵니다.',
  tryIt: '직접 해 보세요. 구석의 작은 버튼을 누르면 됩니다.',
  watching: '버튼이 열리고, 스토리가 저장됩니다.',
  yourTurn: '이제 직접 해 보세요. 작은 버튼을 누르거나 다른 자리로 끌어 보세요.',
  demoLabel: '예시 스토리에서 확장 프로그램 써 보기',
  prev: '이전 장', next: '다음 장',
  folder: '다운로드', empty: '아직 저장한 파일이 없습니다.',
  small: {
    h: '필요할 때만 커집니다.',
    p: '평소에는 오른쪽 아래에 작은 버튼 하나만 보입니다. 누르면 펼쳐지고, 다른 곳을 누르면 다시 작아집니다. 원하는 자리로 끌어 두면 다음에도 그 자리에 있습니다.',
    states: [['', '기다리는 중'], ['busy', '저장하는 중에는 고리가 돕니다'], ['ok', '저장했습니다'], ['warn', '저장하지 못한 것이 있습니다']],
    hide: '작은 버튼까지 숨기려면 크롬 도구 모음에 있는 확장 프로그램 아이콘을 누르세요. 다시 누르면 나타납니다.',
  },
  what: {
    h: '한 장만, 아니면 전부.',
    head: ['보고 있는 것', 'Download current', 'Download all on this page'],
    rows: [
      ['스토리', '화면에 보이는 한 장', '그 스토리의 모든 장'],
      ['하이라이트', '화면에 보이는 한 장', '그 하이라이트의 모든 장'],
      ['사진이 여러 장인 게시물', '화면에 보이는 사진이나 동영상', '게시물의 모든 사진과 동영상'],
      ['릴스', '그 릴스', '그 릴스'],
    ],
    p: '인스타그램이 페이지에 보내 준 것 중 가장 좋은 화질로 저장합니다. 동영상의 표지 사진은 따로 켤 때만 저장합니다.',
  },
  names: {
    h: '내년에도 찾을 수 있습니다.',
    p: '계정마다 폴더를 만들어 넣고, 파일 이름만 봐도 무엇인지 알 수 있습니다. 폴더가 많은 것이 싫다면 옵션에서 한 단계 폴더로 바꿀 수 있습니다.',
    parts: [['video', '사진인지 동영상인지'], ['lake_diary', '계정'], ['story', '어디에 있었는지'], ['mzg0nzi2', '고유 번호'], ['20270102_181205', '저장한 때']],
  },
  priv: {
    h: '내가 볼 수 있는 것만 저장합니다.',
    items: [
      ['이미 열 수 있는 것만 됩니다.', '내가 로그인한 인스타그램 화면에서 동작합니다. 나에게 공개되지 않은 비공개 계정이나 친한 친구 스토리는 열 수 없습니다.'],
      ['저희에게 아무것도 보내지 않습니다.', '서버, 회원 가입, 광고, 사용 기록 수집이 없습니다. 브라우저가 인스타그램에서 바로 파일을 저장합니다.'],
      ['권한은 두 가지입니다.', '파일을 저장하는 권한과 www.instagram.com을 읽는 권한입니다. 다른 사이트에서는 동작하지 않습니다.'],
    ],
    respect: '다른 사람의 사진과 동영상은 그 사람의 것입니다. 내 것을 저장하거나, 다른 사람의 것은 허락을 받고 쓰세요.',
  },
  qa: {
    h: '알아 두면 좋습니다',
    items: [
      ['언제 설치할 수 있나요?', '구글의 심사가 끝나면 설치할 수 있습니다. 그때 이 페이지에 Chrome 웹 스토어 링크를 올립니다.'],
      ['얼마인가요?', '첫 버전은 무료입니다.'],
      ['휴대폰에서도 되나요?', '아니요. 컴퓨터의 크롬에서만 됩니다.'],
      ['프로필 전체를 한 번에 저장할 수 있나요?', '아니요. 지금 열어 둔 스토리, 하이라이트, 게시물, 릴스 하나를 저장합니다.'],
      ['메뉴가 한국어인가요?', '지금은 영어입니다. 위의 체험 화면에 나오는 버튼이 실제 버튼과 같습니다.'],
      ['미디어를 찾지 못했다고 나옵니다.', '사진이나 동영상이 다 뜬 다음에 다시 눌러 보세요. 그래도 안 되면 페이지를 새로고침하세요.'],
    ],
  },
  foot: { by: '만든 사람', projects: '다른 프로젝트', problem: '문제 알리기', privacy: '개인정보 처리방침 (영어)' },
  legal: '독립적으로 만든 도구이며 Instagram이나 Meta와 제휴, 보증, 후원 관계가 없습니다. Instagram은 Meta Platforms, Inc.의 상표입니다. 예시 사진은 저작권이 없는 사진(CC0)이고, 체험 화면의 계정은 지어낸 것입니다.',
};
export const TEXTS = { en, ko };
