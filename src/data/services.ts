// Ten kinds of work I take on. Used by /work/ (the full list) and /showcase/ (one tower each in the block world).
// Every "proof" link must point at something that already exists on this site, so a visitor can check the claim.

export interface Proof { label: string; href: string }

export interface Service {
  id: string;
  title: string;
  ko: string; // Korean name, shown under the title
  pitch: string; // one line; also the subtitle of the tower label in the showcase
  makes: string[]; // concrete things a client could ask for
  proof: Proof[];
}

export const SERVICES: Service[] = [
  {
    id: 'mac-apps',
    title: 'Native Mac apps',
    ko: 'macOS 앱',
    pitch: 'Menu-bar utilities and full apps that feel at home on a Mac.',
    makes: [
      'A menu-bar tool that watches something and tells you when it matters',
      'A fast search or viewer for files, notes or logs your team already has',
      'Signed, self-updating builds you can hand to customers',
    ],
    proof: [
      { label: 'Joule', href: '/projects/joule/' },
      { label: 'Maverything', href: '/maverything/' },
      { label: 'Shortcut Viewer', href: '/shortcut-viewer/' },
    ],
  },
  {
    id: 'windows-automation',
    title: 'Windows automation',
    ko: 'Windows 자동화',
    pitch: 'Keyboard-first tools that remove repetitive clicking from daily work.',
    makes: [
      'Hotkeys and window layouts tailored to one workflow or one team',
      'Small scripts that fill forms, move files or tidy windows for you',
      'A packaged installer so colleagues can use it without setup',
    ],
    proof: [{ label: 'FrogControl', href: '/projects/frogcontrol/' }],
  },
  {
    id: 'web-apps',
    title: 'Local-first web apps',
    ko: '로컬 우선 웹 앱',
    pitch: 'Browser tools that work on your data without sending it anywhere.',
    makes: [
      'An internal tool that opens a spreadsheet export and answers questions about it',
      'A calculator, planner or checker your customers can use on your site',
      'Offline-capable pages with no server to maintain',
    ],
    proof: [
      { label: '매칭 앱 결', href: '/portfolio/matching/' },
      { label: 'Dish Ingredients', href: '/projects/dish-ingredients/' },
      { label: 'Infomap', href: '/infomap/' },
    ],
  },
  {
    id: 'data-maps',
    title: 'Data visualisation and maps',
    ko: '데이터 시각화·지도',
    pitch: 'Turn public statistics or your own records into maps and charts people explore.',
    makes: [
      'An interactive map of regions coloured by the numbers you care about',
      'A dashboard that cross-checks two sources and shows where they disagree',
      '3D views of time series that are hard to read as a flat chart',
    ],
    proof: [
      { label: '해는 언제 뜨고 질까', href: '/portfolio/daylight/' },
      { label: 'Infomap', href: '/infomap/' },
      { label: 'Joule (3D battery history)', href: '/projects/joule/' },
    ],
  },
  {
    id: 'explainers',
    title: 'Interactive explainers',
    ko: '인터랙티브 해설',
    pitch: 'Hard ideas taught step by step, with pieces the reader can move.',
    makes: [
      'A lesson or product explainer where readers change values and see the result',
      'Rigorous science or maths notes for students, written in Korean or English',
      'Onboarding pages that show how a technical product works inside',
    ],
    proof: [
      { label: 'Two coin tosses', href: '/quantum/coin-toss/' },
      { label: "Grover's search", href: '/quantum/grover/' },
    ],
  },
  {
    id: 'worlds',
    title: '3D worlds in the browser',
    ko: '웹 3D 가상공간',
    pitch: 'Walkable spaces and small games that open from a link, no install.',
    makes: [
      'A virtual exhibition or showroom visitors walk through',
      'A playful portfolio or event page built as a small world',
      'Prototypes that can later move to a game engine such as Unity',
    ],
    proof: [
      { label: '3D 제품 페이지', href: '/portfolio/product-3d/' },
      { label: '사이버 모델하우스', href: '/portfolio/floor-plan/' },
      { label: '3D 게임 바람 팽이', href: '/portfolio/game-3d/' },
      { label: 'This block showcase', href: '/showcase/' },
    ],
  },
  {
    id: 'art',
    title: 'Code for art projects',
    ko: '예술 협업',
    pitch: 'The technical half of an artwork: interaction, generative visuals, data.',
    makes: [
      'Generative or data-driven visuals for an exhibition, album or performance',
      'An interactive piece that runs in a browser or on a gallery screen',
      'Turning an artist’s rules or sketches into a working system',
    ],
    proof: [
      { label: '2D 게임 반딧불 목동', href: '/portfolio/game-2d/' },
      { label: 'This block showcase', href: '/showcase/' },
    ],
  },
  {
    id: 'ai-tools',
    title: 'AI agent tooling',
    ko: 'AI 에이전트 도구',
    pitch: 'Connect coding agents to your files, history and internal tools.',
    makes: [
      'An MCP server that lets Claude, Codex or Gemini use one of your systems',
      'Search over past agent sessions, notes or tickets, kept on your machine',
      'Command-line tools and workflows that make agents safer to run',
    ],
    proof: [
      { label: 'AI Session Search', href: '/ai-session-search/' },
      { label: 'Maverything (CLI and MCP server)', href: '/maverything/' },
    ],
  },
  {
    id: 'knowledge',
    title: 'Obsidian and knowledge systems',
    ko: 'Obsidian·지식관리',
    pitch: 'Plugins and setups for notes that stay useful as they grow.',
    makes: [
      'A custom Obsidian plugin for one workflow',
      'Moving attachments, tags or structure of a large vault without breaking links',
      'A shared note system a small team can keep up to date',
    ],
    proof: [
      { label: 'Drive Attachments', href: '/projects/drive-attachments/' },
      { label: 'Note Signals', href: '/projects/note-signals/' },
    ],
  },
  {
    id: 'websites',
    title: 'Websites, built and deployed',
    ko: '웹사이트 제작·배포',
    pitch: 'Fast personal, product and project sites on your own domain.',
    makes: [
      'A portfolio or product site with a blog, in Korean, English or both',
      'Custom domain, HTTPS and automatic deploys set up and documented',
      'Moving an existing site to a static host to cut cost and upkeep',
    ],
    proof: [
      { label: '펜션 홈페이지', href: '/portfolio/pension/' },
      { label: '모바일 청첩장', href: '/portfolio/wedding/' },
      { label: '온라인 추모관', href: '/portfolio/memorial/' },
      { label: '생일 축하 페이지', href: '/portfolio/birthday/' },
      { label: 'This website', href: '/' },
    ],
  },
];
