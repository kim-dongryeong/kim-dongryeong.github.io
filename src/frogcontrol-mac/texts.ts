// Every word of the FrogControl for Mac page, in both languages.
// [[CapsLock]] becomes the green key, [Control] a white key.
export type Lang = 'en' | 'ko';

/** [app number, what it does]; no entry = the key is free. Made-up apps, everyday shortcuts. */
type Use = [number, string];
type Layer = Record<string, Use[]>;

const en = {
  title: 'FrogControl for Mac: hold CapsLock, your Mac does the rest',
  description: 'A Mac app that turns CapsLock into one key for moving windows, clicking far-away buttons, floating timers. It also finds the shortcuts no app is using. Coming soon.',
  ogAlt: 'A white keyboard with a green CapsLock key held down. The other keys have turned yellow, blue, orange and green, and a window moves on a Mac screen.',
  other: { lang: 'ko', label: '한국어', href: '/frogcontrol-mac/ko/' },
  skip: 'Skip the demonstration',
  soon: 'Coming soon for Mac',
  soonShort: 'Coming soon.',
  cta: 'Tell me when it is ready',
  h1: ['Hold CapsLock.', 'Your Mac', 'does the rest.'],
  what: 'Move windows, click far-away buttons and float timers with one key. It also finds the shortcuts no app is using.',
  turn: 'Try it: hold this key,\nor your own CapsLock.',
  scenesLabel: 'Choose what to see',
  scenes: ['Move', 'Timer', 'Click', 'Find window', 'Free shortcuts'],
  kbLabel: 'Keyboard you can press. CapsLock first, then another key.',
  hero1: 'CapsLock is held down, and a window moves on the screen. The other keys have risen and turned yellow, blue, orange and green, each with a small picture of what it does.',
  srTitle: 'What the demonstration shows',
  sr: ['Hold CapsLock and drag: a window moves, wherever you grab it.', 'CapsLock and Space, then “10 minutes pasta” and Enter: a timer floats on top of everything.', 'CapsLock, Control and 1 save a button as 1. From then on, CapsLock and 1 fly there, click it and come back.', 'CapsLock and F2: the window you saved on F2 comes to the front.', 'CapsLock and Space, then “find shortcuts”: a keyboard shows the shortcuts of every app, and the keys no app uses turn green.'],
  desk: {
    bar: ['Desk', 'File', 'Edit', 'View'], time: 'Tue 10:09', photo: 'Lake photos',
    mail: ['New message', 'To: the weekend group', 'The cabin is ours from Friday. Bring a warm sweater and something to grill.', 'Send'],
    list: ['Packing list', 'For the lake', 'Tent and pegs', 'Rain jacket', 'Headlamp', 'Coffee, a lot', 'Swimsuit'],
    doc: 'Guide to the lake, 24 pages', music: 'Slow river', timer: 'Pasta',
  },
  move: { h: 'Grab a window anywhere.', p: ['Hold CapsLock and drag. No aiming for the title bar. Drop the window on the left or right edge of the screen and it fills that half.', 'Drag with the right button and the nearest corner follows, so resizing needs no aim either.'], alt: 'Close-up of the green CapsLock key',
    a: ['Recipe', 'Tomato pasta', 'Salt the water until it tastes like the sea. Ten minutes for the pasta, seven for the sauce.', 'Drag me from here. Any part of me works.'] },
  spots: { h: 'Click things without going there.', p: ['Rest the pointer on a button and press [[CapsLock]] [Control] [1] to bookmark that spot. From then on, [[CapsLock]] [1] flies over, clicks it and comes back.', 'With [Shift] the pointer only goes there and stays.'], tally: 'Try it: press 1, 2 or 3 below.', alt: 'The row of number keys, yellow and raised, each with a small pointer on it',
    far: [['Mute', 'Muted'], ['Send', 'Sent'], ['Next song', 'Playing']] },
  type: { h: 'Type it, and it floats.', p: ['[[CapsLock]] [Space] opens a box to type in. Say what you want in your own words, then press [Enter].', 'Timers, clocks, notes and photos stay on top of every window. Make them any size, make them see-through, or let them follow the pointer.'], alt: 'The space bar, green and raised, with the words: Type what you want',
    label: 'What do you want?', go: 'Float it', or: 'Or try', ph: '10 minutes pasta', ideas: ['call mom 3pm', 'clock', 'water the plants'], first: ['10 minutes pasta', 'until 6pm', 'water the plants'] },
  fkeys: { h: 'Your windows live on the F keys.', p: ['[[CapsLock]] [Control] [F1] bookmarks the window you are using. [[CapsLock]] [F1] brings it to the front, whatever is on top of it. Press it again to minimize it.', 'They are still there after a restart. If the F keys on your MacBook change the brightness, hold fn as well.'], hint: 'Press F1, F2 or F3 in the picture.', alt: 'The F1 to F4 keys, blue and raised, each with a picture of a window',
    s1: ['Budget', 'Weekend budget', 'Cabin', '180', 'Train', '46', 'Food', '75', 'Total', '301'], s2: 'Lake map', s3: ['Letter', 'Dear Grandma,', 'We are going to the lake again. This time I packed the good flashlight and a sweater for each of us. I will bring you a stone from the shore.'] },
  scroll: { h: 'The same flick, four times as far.', p: ['Hold CapsLock and scroll as you always do. Need more? Tap CapsLock once, then hold it and scroll. Now it goes eight times as far.', 'No mouse at hand? Hold CapsLock and press [W] [A] [S] [D].'], slow: 'Flick', fast: 'Hold CapsLock and flick', at: 'Line 1 of 400', alt: 'The W, A, S and D keys, orange and raised, with double arrows on them' },
  map: { h: 'Forgot a key? Just keep holding.', p: 'Hold CapsLock still for about a second and this appears on your screen, with your own windows and spots on it. Let go and it is gone. There is nothing to learn by heart.', alt: 'The app’s own help: a pale green keyboard that shows only the keys that work with CapsLock, each with a picture and a few words, and a frog holding on to the space bar', cap: 'A real picture from the app.', capS: 'A real picture from the app: the left half.', altS: 'The left half of the app’s own help: a pale green keyboard with the keys that work with CapsLock, each with a picture and a few words' },
  free: { h: 'Find a shortcut no app is using.', p: ['Making a new shortcut starts with a search for a key that is not taken. The app does the search: it lays the shortcuts of all your apps over one keyboard, and what no app uses turns green.', 'Press a green key and make it yours: open an app, a folder or a website, or paste a text.'],
    pick: 'Keys to hold', layers: ['Command', 'Command + Shift', 'Option'], stack: 'Apps to lay over each other', apps: ['Mac-wide', 'Browser', 'Writing', 'Drawing'], count: ['free keys', 'free key'], note: 'These are made-up apps. On your Mac you see your own. Shortcuts that an app does not list in its menus may be missing.', kb: 'Keyboard map. Green keys are free. Use the arrow keys to move.',
    alt: 'The app’s keyboard window with Shift and Command held. Free keys have a green outline, a line says how many there are, and a button offers to make a shortcut with Shift Command J.', cap: ['This is the real window.', 'Shift and Command are held, and every free key has a green outline. J is picked, and one button makes it your shortcut.'] },
  every: { h: 'See who uses a key.', p: 'Is a key already taken? Pick it, and the app names every app that uses it and what it does there.',
    alt: 'The app’s keyboard window with Command held. The D key is picked, and a list below shows the two apps that use Command D.', cap: ['This is the real window, too.', 'Command is held and D is picked. The list below names each app that uses it.'] },
  facts: { h: 'Your Mac stays yours.', li: [
    ['What you type', 'It is not recorded, and nothing is sent online. Shortcuts, notes and timers stay in files on your Mac. No account, no analytics.'],
    ['The permission it asks for', 'macOS will ask you to allow Accessibility. The app needs it to notice CapsLock, move windows and read menus.'],
    ['Your CapsLock', 'A quick tap switches your input language, or turns on capitals if you choose that in Settings. Only holding it is new. If CapsLock already has another job, hold fn instead, or use both.'],
    ['Your other apps', 'If a key clashes with another app, press [Control] [Option] [Shift] [F12] to turn every shortcut off. Press them again to turn them back on.']],
    need: 'For macOS 13 or later, on Apple silicon and Intel. In English and Korean.' },
  end: { h: ['Not out yet.', 'Ask me to write.'], p: 'Send me a short email that says “FrogControl”. I will write back when it is ready.', alt: 'A frog asleep behind the green CapsLock key, holding on to its edge with both feet' },
  foot: { by: 'FrogControl for Mac, by Kim Dongryeong', contact: 'Contact', projects: 'Other projects' },
  viewer: [
    { Q: [[0, 'Quit']], W: [[0, 'Close window']], H: [[0, 'Hide']], M: [[0, 'Minimize']], C: [[0, 'Copy']], V: [[0, 'Paste']], X: [[0, 'Cut']], Z: [[0, 'Undo']], A: [[0, 'Select all']], S: [[0, 'Save']], P: [[0, 'Print']], N: [[0, 'New']], O: [[0, 'Open']], F: [[0, 'Find']], T: [[1, 'New tab'], [2, 'Text style']], L: [[1, 'Address bar'], [3, 'Lock layer']], R: [[1, 'Reload'], [3, 'Show rulers']], D: [[1, 'Add bookmark'], [3, 'Duplicate']], '1': [[1, 'First tab']], '2': [[1, 'Second tab']], '3': [[1, 'Third tab']], '0': [[1, 'Normal size'], [3, 'Fit page']], B: [[2, 'Bold']], I: [[2, 'Italic']], U: [[2, 'Underline']], K: [[2, 'Add link']], E: [[2, 'Center text'], [3, 'Export']], G: [[3, 'Group']] },
    { '3': [[0, 'Capture screen']], '4': [[0, 'Capture area']], '5': [[0, 'Screenshot tools']], Z: [[0, 'Redo']], S: [[0, 'Save as']], T: [[1, 'Reopen closed tab']], N: [[1, 'Private window'], [3, 'New layer']], R: [[1, 'Reload everything']], B: [[1, 'Show bookmarks']], V: [[2, 'Paste as plain text'], [3, 'Paste in place']], '7': [[2, 'Numbered list']], '8': [[2, 'Bulleted list']], X: [[2, 'Strikethrough']], C: [[2, 'Count words']], G: [[3, 'Ungroup']], E: [[3, 'Export again']], H: [[3, 'Show grid']] },
    { V: [[3, 'Pick tool']], B: [[3, 'Brush']], E: [[3, 'Eraser']], D: [[1, 'Save link']], F: [[2, 'Footnote']], '1': [[2, 'Heading 1']], '2': [[2, 'Heading 2']], '3': [[2, 'Heading 3']], L: [[3, 'Align left']], R: [[3, 'Align right']] },
  ] as Layer[],
  js: {
    cap: [['[[CapsLock]] + drag', 'Grab a window anywhere.'], ['[[CapsLock]] [Space]', 'Type “10 minutes pasta”.'], ['[[CapsLock]] [Control] [1]', 'Save this button as 1.'], ['[[CapsLock]] [F2]', 'Lake photos lives on F2.'], ['[[CapsLock]] [Space]', 'Type “find shortcuts”.']],
    timerDone: ['[Enter]', 'A timer floats on top of everything.'], click1: ['[[CapsLock]] [1]', 'Now 1 clicks it, from anywhere.'], mapDone: ['[Enter]', 'All your shortcuts on one keyboard.'], mapFree: ['[[CapsLock]] [Space]', 'Green keys are free. No app uses them.'], mapLine: '# keys are free. No app uses them.',
    cap2: ['[[CapsLock]] [2]', '2 is the play button.'],
    turn: 'Try it: hold this key,\nor your own CapsLock.', turnTouch: 'Try it: touch and\nhold this key.', turn2: 'Now press 1, F2\nor Space.',
    yours: ['[[CapsLock]] is held', 'Drag any window, or press a colored key.'], free: ['Let go', 'A normal Mac again.'], holdFirst: ['[[CapsLock]] first', 'Hold the green key, then drag from anywhere.'],
    play: 'Play the demonstration', pause: 'Pause the demonstration',
    empty: ['[[CapsLock]] [#]', 'Nothing saved here yet. Hold Control as well to save.'], noWin: ['[[CapsLock]] [#]', 'No window saved here yet. Hold Control as well to save.'], noWinLine: '# has no window yet. CapsLock + Control + # saves the one you are using.', emptyLine: 'Nothing is saved on # yet. CapsLock + Control + # saves the spot under the pointer.', saved: ['[[CapsLock]] [Control] [#]', 'This spot is saved as #.'], went: ['[[CapsLock]] [Shift] [#]', 'The pointer goes there and stays.'], emptyKey: 'Nothing saved yet.',
    typeNow: ['[[CapsLock]] [Space]', 'Now type: 10 minutes pasta'], timerUp: ['[Enter]', 'Your timer floats on top of everything.'], noteUp: ['[Enter]', 'In the app, this note would now float on your screen.'],
    keys: { caps: 'Hold CapsLock. Everything starts here.', space: 'Opens a box where you type what you want.', tab: 'Presses Enter (Return) without moving your hand.', W: 'Scrolls up.', S: 'Scrolls down.', A: 'Scrolls left.', D: 'Scrolls right.', E: 'Brings the window to the pointer.', R: 'Brings the pointer to the window.', O: 'Types the date or the time.', Z: 'Left click, right where you are.', X: 'Middle click.', C: 'Right click.', M: 'Moves the pointer with the arrow keys.', F10: 'Lists every window you saved.' } as Record<string, string>,
    spot: 'Clicks saved spot # and comes back.', winkey: 'Brings back saved window #.',
    tally: 'Pointer travel saved here so far: # pixels.', at: 'Line # of 400', sent: 'Sent', send: 'Send', typed: 'Type what you want',
    type: [...'10 minutes pasta'].map((c, i, a) => [c === ' ' ? 'space' : c.toUpperCase(), a.slice(0, i + 1).join('')]) as [string, string][],
    type2: [...'find shortcuts'].map((c, i, a) => [c === ' ' ? 'space' : c.toUpperCase(), a.slice(0, i + 1).join('')]) as [string, string][],
    find: 'find shortcuts', findName: 'Find shortcuts', findSub: 'Every shortcut on this Mac', until: 'Until #',
    parts: ['10 minutes'], locale: 'en',
    doc: [['Getting there', 'The slow train stops four times and the last stop is yours. From the platform, follow the river.'], ['The cabin', 'The key hangs behind the blue shutter. Light the stove before you unpack.'], ['The water', 'Cold until June. Go in fast and come out laughing.'], ['Walks', 'The round path takes two hours with a dog and three with a camera.'], ['Food', 'The shop closes at six. The bakery opens at five, which is worth it once.'], ['At night', 'Turn off the porch light and wait ten minutes. Then look up.'], ['Rain', 'There is a shelf of puzzles. One of them is missing a single piece of sky.'], ['Going home', 'Leave the wood basket fuller than you found it.']],
    isFree: 'No app uses it.', and: 'Two apps share it:', one: 'Already taken:', give: 'Give it something to do:', jobs: ['Open the browser', 'Open the lake photos', 'Paste my address'], short: ['Browser', 'Photos', 'Address'], mine: 'Now it is yours:', undo: 'Free it again',
  },
};

const ko: typeof en = {
  title: 'FrogControl for Mac: CapsLock을 꾹, 나머지는 Mac이 합니다',
  description: '창 옮기기, 멀리 있는 버튼 누르기, 타이머 띄우기를 CapsLock 키 하나로 하는 Mac 앱입니다. 모든 앱에서 비어 있는 단축키도 찾아 줍니다. 곧 나옵니다.',
  ogAlt: '초록색 CapsLock 키를 누르고 있는 하얀 키보드. 다른 키들이 노랑, 파랑, 주황, 초록으로 바뀌었고 Mac 화면에서는 창이 움직입니다.',
  other: { lang: 'en', label: 'English', href: '/frogcontrol-mac/' },
  skip: '시연 건너뛰기',
  soon: 'Mac용, 곧 나옵니다',
  soonShort: '곧 나옵니다.',
  cta: '나오면 알려 주세요',
  h1: ['CapsLock을 꾹.', '나머지는', 'Mac이 합니다.'],
  what: '창 옮기기, 멀리 있는 버튼 누르기, 타이머 띄우기를 키 하나로. 모든 앱에서 비어 있는 단축키도 찾아 줍니다.',
  turn: '직접 해 보세요. 이 키나\n내 CapsLock을 꾹!',
  scenesLabel: '볼 장면 고르기',
  scenes: ['창 옮기기', '타이머', '클릭', '창 찾기', '빈 단축키'],
  kbLabel: '눌러 볼 수 있는 키보드. CapsLock을 먼저 누르고 다른 키를 누르세요.',
  hero1: 'CapsLock을 누르고 있고 화면에서는 창이 움직입니다. 다른 키들이 솟아오르며 노랑, 파랑, 주황, 초록으로 바뀌었고, 키마다 하는 일이 작은 그림으로 그려져 있습니다.',
  srTitle: '시연 내용',
  sr: ['CapsLock을 누른 채 끌면 창 어디를 잡아도 창이 움직입니다.', 'CapsLock과 Space를 누르고 “파스타 10분”이라고 적은 다음 Enter를 누르면 타이머가 모든 창 위에 뜹니다.', 'CapsLock, Control, 1을 함께 누르면 버튼이 1번에 저장됩니다. 다음부터는 CapsLock과 1만 누르면 커서가 날아가 클릭하고 돌아옵니다.', 'CapsLock과 F2를 누르면 F2에 저장한 창이 맨 앞으로 나옵니다.', 'CapsLock과 Space를 누르고 “단축키 찾기”라고 적으면 모든 앱의 단축키가 키보드 하나에 나오고, 어느 앱도 쓰지 않는 키가 초록색으로 바뀝니다.'],
  desk: {
    bar: ['책상', '파일', '편집', '보기'], time: '화 10:09', photo: '호수 사진',
    mail: ['새 메시지', '받는 사람: 주말 모임', '금요일부터 오두막을 쓸 수 있어요. 따뜻한 옷이랑 구워 먹을 것 챙겨 오세요.', '보내기'],
    list: ['준비물', '호수 갈 때', '텐트와 말뚝', '비옷', '헤드랜턴', '커피 넉넉히', '수영복'],
    doc: '호수 안내, 24쪽', music: '느린 강', timer: '파스타',
  },
  move: { h: '창 아무 데나 잡고 옮기세요.', p: ['CapsLock을 누른 채 끌면 됩니다. 제목 막대를 겨냥하지 않아도 됩니다. 화면 왼쪽이나 오른쪽 끝에 놓으면 그쪽 절반을 채웁니다.', '오른쪽 버튼으로 끌면 가장 가까운 모서리가 따라옵니다. 크기를 바꿀 때도 겨냥할 필요가 없습니다.'], alt: '가까이서 본 초록색 CapsLock 키',
    a: ['요리법', '토마토 파스타', '물에 소금을 넉넉히 넣으세요. 면은 10분, 소스는 7분이면 됩니다.', '여기를 잡고 끌어 보세요. 어디든 됩니다.'] },
  spots: { h: '멀리 있는 버튼도 제자리에서 누르세요.', p: ['버튼 위에 커서를 두고 [[CapsLock]] [Control] [1]을 누르면 그 자리가 1번 북마크로 저장됩니다. 다음부터는 [[CapsLock]] [1]만 누르세요. 커서가 날아가 클릭하고 제자리로 돌아옵니다.', '[Shift]를 함께 누르면 클릭하지 않고 커서만 옮겨 갑니다.'], tally: '아래에서 1, 2, 3을 눌러 보세요.', alt: '노랗게 솟아오른 숫자 키들. 키마다 작은 커서가 그려져 있습니다.',
    far: [['소리 끄기', '껐습니다'], ['보내기', '보냈습니다'], ['다음 곡', '재생 중']] },
  type: { h: '적으면 뜹니다.', p: ['[[CapsLock]] [Space]를 누르면 실행창이 열립니다. 원하는 것을 말하듯 적고 [Enter]를 누르세요.', '타이머, 시계, 메모, 사진이 모든 창 위에 떠 있습니다. 크기와 불투명도를 마음대로 바꿀 수 있고, 커서를 따라다니게 할 수도 있습니다.'], alt: '초록색으로 솟아오른 스페이스 바. ‘원하는 것을 적으세요’라고 쓰여 있습니다.',
    label: '무엇을 띄울까요?', go: '띄우기', or: '이것도 해 보세요', ph: '파스타 10분', ideas: ['오후 3시 엄마 전화', '시계', '화분에 물 주기'], first: ['파스타 10분', '오후 6시까지', '화분에 물 주기'] },
  fkeys: { h: '자주 쓰는 창은 F 키에.', p: ['[[CapsLock]] [Control] [F1]을 누르면 지금 쓰는 창이 북마크로 저장됩니다. [[CapsLock]] [F1]을 누르면 다른 창에 가려 있던 그 창이 맨 앞으로 나옵니다. 한 번 더 누르면 최소화됩니다.', 'Mac을 다시 켜도 북마크는 그대로 있습니다. MacBook에서 F 키를 눌렀을 때 화면 밝기가 바뀐다면 fn도 함께 누르세요.'], hint: '사진 속 F1, F2, F3을 눌러 보세요.', alt: '파랗게 솟아오른 F1부터 F4까지의 키. 키마다 창이 그려져 있습니다.',
    s1: ['예산', '주말 예산', '오두막', '18만', '기차', '5만', '먹을 것', '7만', '합계', '30만'], s2: '호수 지도', s3: ['편지', '할머니께', '저희 또 호수에 가요. 이번에는 좋은 손전등이랑 따뜻한 옷도 챙겼어요. 물가에서 예쁜 돌 하나 주워 갈게요.'] },
  scroll: { h: '똑같이 굴려도 네 배 멀리.', p: ['CapsLock을 누른 채 평소처럼 스크롤하세요. 더 빨라야 한다면 CapsLock을 한 번 톡 친 뒤 다시 누른 채 스크롤하세요. 여덟 배로 갑니다.', '마우스가 없어도 됩니다. CapsLock을 누른 채 [W] [A] [S] [D]를 누르면 스크롤됩니다.'], slow: '그냥 굴리기', fast: 'CapsLock 누르고 굴리기', at: '400줄 중 1번째 줄', alt: '주황색으로 솟아오른 W, A, S, D 키. 키마다 겹화살표가 그려져 있습니다.' },
  map: { h: '잊어버려도 괜찮습니다.', p: 'CapsLock을 1초쯤 가만히 누르고 있으면 쓸 수 있는 키가 모두 나타납니다. 저장해 둔 창과 자리도 보입니다. 손을 떼면 사라지니 외우지 않아도 됩니다.', alt: '앱의 실제 도움말 화면. CapsLock과 함께 쓸 수 있는 키만 그림과 짧은 설명으로 보여 주는 연두색 키보드이고, 개구리가 스페이스 바를 붙잡고 있습니다.', cap: '앱의 실제 화면입니다.', capS: '앱의 실제 화면에서 왼쪽 절반입니다.', altS: '앱의 실제 도움말 화면의 왼쪽 절반. CapsLock과 함께 쓸 수 있는 키가 그림과 짧은 설명으로 나와 있습니다.' },
  free: { h: '모든 앱에서 빈 단축키를 찾아 드립니다.', p: ['새 단축키를 만들려면 남는 키부터 찾아야 합니다. 그 일을 앱이 대신합니다. 내가 쓰는 모든 앱의 단축키를 키보드 하나에 겹쳐 놓고, 비어 있는 키를 초록색으로 보여 줍니다.', '초록색 키를 누르면 바로 내 단축키로 만들 수 있습니다. 앱이나 폴더, 웹사이트를 열거나 글을 붙여 넣게 하세요.'],
    pick: '함께 누를 키', layers: ['Command', 'Command + Shift', 'Option'], stack: '겹쳐 볼 앱', apps: ['Mac 공통', '브라우저', '글쓰기', '그림'], count: ['개 비어 있음', '개 비어 있음'], note: '예로 든 앱입니다. 내 Mac에서는 내가 쓰는 앱이 나옵니다. 앱이 메뉴에 적어 두지 않은 단축키는 빠질 수 있습니다.', kb: '단축키 지도. 초록색 키가 비어 있는 키입니다. 화살표 키로 움직입니다.',
    alt: 'Shift와 Command를 누른 상태의 앱 화면. 비어 있는 키에 초록 테두리가 있고, 빈 키가 몇 개인지 나오며, Shift Command J로 단축키를 만드는 단추가 있습니다.', cap: ['앱의 실제 화면입니다.', 'Shift와 Command를 함께 누르면 비어 있는 키마다 초록 테두리가 생깁니다. J를 고르고 단추를 누르면 내 단축키가 됩니다.'] },
  every: { h: '누가 쓰는지도 알려 줍니다.', p: '이미 쓰는 키인지 궁금하면 눌러 보세요. 그 키를 쓰는 앱과 하는 일이 모두 나옵니다.',
    alt: 'Command를 누른 상태의 앱 화면. D 키를 골랐고, 아래 목록에 Command D를 쓰는 앱 두 개가 나와 있습니다.', cap: ['이것도 실제 화면입니다.', 'Command를 누른 채 D를 골랐습니다. 이 키를 쓰는 앱이 아래에 나옵니다.'] },
  facts: { h: '안심하고 쓰세요.', li: [
    ['내가 입력한 것', '입력한 글자를 기록하지 않고, 인터넷으로 아무것도 보내지 않습니다. 단축키와 메모와 타이머는 내 Mac의 파일에만 저장됩니다. 계정을 만들 필요도 없습니다.'],
    ['필요한 권한', '처음에 macOS가 손쉬운 사용 권한을 물어봅니다. CapsLock을 알아보고, 창을 옮기고, 앱의 메뉴를 읽는 데 필요합니다.'],
    ['원래 쓰던 CapsLock', '짧게 누르면 전처럼 한/영이 바뀝니다. 대문자 잠금으로 바꿀 수도 있습니다. 누르고 있을 때만 새 기능이 켜집니다. CapsLock을 이미 다른 일에 쓰고 있다면 fn 키를 대신 쓰거나 두 키를 모두 쓸 수 있습니다.'],
    ['다른 앱과 겹칠 때', '다른 앱과 키가 겹치면 [Control] [Option] [Shift] [F12]를 누르세요. 모든 단축키가 꺼집니다. 한 번 더 누르면 다시 켜집니다.']],
    need: 'macOS 13 이상, Apple Silicon과 Intel Mac에서 쓸 수 있습니다. 한국어와 영어를 지원합니다.' },
  end: { h: ['곧 나옵니다.', '메일로 알려 드립니다.'], p: '메일에 “FrogControl”이라고만 적어 보내 주세요. 나오면 답장으로 알려 드리겠습니다.', alt: '초록색 CapsLock 키 뒤에서 두 발로 키를 붙잡고 자는 개구리' },
  foot: { by: 'FrogControl for Mac, 만든 사람 김동령', contact: '연락하기', projects: '다른 프로젝트' },
  viewer: [
    { Q: [[0, '종료']], W: [[0, '창 닫기']], H: [[0, '가리기']], M: [[0, '최소화']], C: [[0, '복사']], V: [[0, '붙여넣기']], X: [[0, '오려두기']], Z: [[0, '실행 취소']], A: [[0, '모두 선택']], S: [[0, '저장']], P: [[0, '인쇄']], N: [[0, '새로 만들기']], O: [[0, '열기']], F: [[0, '찾기']], T: [[1, '새 탭'], [2, '글자 모양']], L: [[1, '주소창'], [3, '레이어 잠금']], R: [[1, '새로 고침'], [3, '눈금자']], D: [[1, '책갈피 추가'], [3, '복제']], '1': [[1, '첫째 탭']], '2': [[1, '둘째 탭']], '3': [[1, '셋째 탭']], '0': [[1, '원래 크기'], [3, '화면 맞춤']], B: [[2, '굵게']], I: [[2, '기울임']], U: [[2, '밑줄']], K: [[2, '링크 넣기']], E: [[2, '가운데 맞춤'], [3, '내보내기']], G: [[3, '묶기']] },
    { '3': [[0, '화면 캡처']], '4': [[0, '영역 캡처']], '5': [[0, '캡처 도구']], Z: [[0, '다시 실행']], S: [[0, '별도 저장']], T: [[1, '닫은 탭 열기']], N: [[1, '비공개 창'], [3, '새 레이어']], R: [[1, '모두 새로 고침']], B: [[1, '책갈피 보기']], V: [[2, '서식 없이 붙여넣기'], [3, '제자리에 붙여넣기']], '7': [[2, '번호 목록']], '8': [[2, '점 목록']], X: [[2, '취소선']], C: [[2, '글자 수']], G: [[3, '묶음 풀기']], E: [[3, '다시 내보내기']], H: [[3, '격자 보기']] },
    { V: [[3, '선택 도구']], B: [[3, '붓']], E: [[3, '지우개']], D: [[1, '링크 저장']], F: [[2, '각주']], '1': [[2, '제목 1']], '2': [[2, '제목 2']], '3': [[2, '제목 3']], L: [[3, '왼쪽 맞춤']], R: [[3, '오른쪽 맞춤']] },
  ],
  js: {
    cap: [['[[CapsLock]] + 끌기', '창 아무 데나 잡고 옮깁니다.'], ['[[CapsLock]] [Space]', '“파스타 10분”이라고 적습니다.'], ['[[CapsLock]] [Control] [1]', '1번으로 저장합니다.'], ['[[CapsLock]] [F2]', 'F2에 저장한 호수 사진이 나옵니다.'], ['[[CapsLock]] [Space]', '“단축키 찾기”라고 적습니다.']],
    timerDone: ['[Enter]', '타이머가 모든 창 위에 뜹니다.'], click1: ['[[CapsLock]] [1]', '이제 어디서든 1로 누릅니다.'], mapDone: ['[Enter]', '이 Mac의 단축키가 모두 나옵니다.'], mapFree: ['[[CapsLock]] [Space]', '초록색은 비어 있는 키입니다.'], mapLine: '비어 있는 키 #개. 쓰는 앱이 없습니다.',
    cap2: ['[[CapsLock]] [2]', '2번은 재생 버튼입니다.'],
    turn: '직접 해 보세요. 이 키나\n내 CapsLock을 꾹!', turnTouch: '직접 해 보세요.\n이 키를 꾹!', turn2: '이제 1, F2, Space를\n눌러 보세요.',
    yours: ['[[CapsLock]] 누르는 중', '창을 끌거나 색이 든 키를 눌러 보세요.'], free: ['손을 떼면', '평소의 Mac으로 돌아갑니다.'], holdFirst: ['[[CapsLock]] 먼저', '초록 키를 누른 다음 끌어 보세요.'],
    play: '시연 재생', pause: '시연 멈춤',
    empty: ['[[CapsLock]] [#]', '저장한 자리가 없습니다. Control도 함께 누르면 저장됩니다.'], noWin: ['[[CapsLock]] [#]', '저장한 창이 없습니다. Control도 함께 누르면 저장됩니다.'], noWinLine: '# 키에는 아직 저장한 창이 없습니다. CapsLock + Control + # 키를 누르면 지금 쓰는 창이 저장됩니다.', emptyLine: '#번에는 아직 저장한 자리가 없습니다. CapsLock + Control + # 키를 누르면 지금 커서 자리가 저장됩니다.', saved: ['[[CapsLock]] [Control] [#]', '이 자리를 #번에 저장했습니다.'], went: ['[[CapsLock]] [Shift] [#]', '클릭하지 않고 커서만 옮깁니다.'], emptyKey: '아직 저장한 것이 없습니다.',
    typeNow: ['[[CapsLock]] [Space]', '이제 적어 보세요: 파스타 10분'], timerUp: ['[Enter]', '타이머가 모든 창 위에 떴습니다.'], noteUp: ['[Enter]', '앱에서는 이 메모가 화면에 뜹니다.'],
    keys: { caps: 'CapsLock을 누르고 있기. 모든 것이 여기서 시작됩니다.', space: '원하는 것을 적는 실행창을 엽니다.', tab: '손을 옮기지 않고 Enter를 누릅니다.', W: '위로 스크롤합니다.', S: '아래로 스크롤합니다.', A: '왼쪽으로 스크롤합니다.', D: '오른쪽으로 스크롤합니다.', E: '창을 커서가 있는 곳으로 가져옵니다.', R: '커서를 창으로 옮깁니다.', O: '날짜나 시각을 입력합니다.', Z: '커서가 있는 자리에서 클릭합니다.', X: '가운데 버튼으로 클릭합니다.', C: '오른쪽 버튼으로 클릭합니다.', M: '화살표 키로 커서를 움직입니다.', F10: '저장한 창을 모두 보여 줍니다.' },
    spot: '저장한 자리 #번을 클릭하고 돌아옵니다.', winkey: '저장한 창 #번을 부릅니다.',
    tally: '지금까지 커서가 덜 움직인 거리: #픽셀', at: '400줄 중 #번째 줄', sent: '보냄', send: '보내기', typed: '원하는 것을 적으세요',
    type: [['V', 'ㅍ'], ['K', '파'], ['T', '팟'], ['M', '파스'], ['X', '파슽'], ['K', '파스타'], ['space', '파스타 '], ['1', '파스타 1'], ['0', '파스타 10'], ['Q', '파스타 10ㅂ'], ['N', '파스타 10부'], ['S', '파스타 10분']],
    type2: [['E', 'ㄷ'], ['K', '다'], ['S', '단'], ['C', '단ㅊ'], ['N', '단추'], ['R', '단축'], ['Z', '단축ㅋ'], ['L', '단축키'], ['space', '단축키 '], ['C', '단축키 ㅊ'], ['K', '단축키 차'], ['W', '단축키 찾'], ['R', '단축키 찾ㄱ'], ['L', '단축키 찾기']],
    find: '단축키 찾기', findName: '단축키 찾기', findSub: '이 Mac의 모든 단축키', until: '#까지',
    parts: ['10분'], locale: 'ko',
    doc: [['가는 길', '완행열차는 네 번 섭니다. 마지막 역에서 내려 강을 따라 걸으세요.'], ['오두막', '열쇠는 파란 덧문 뒤에 걸려 있습니다. 짐을 풀기 전에 난로부터 켜세요.'], ['물', '6월까지는 차갑습니다. 단숨에 들어가면 웃으며 나오게 됩니다.'], ['산책', '한 바퀴 도는 데 두 시간, 사진을 찍으면 세 시간입니다.'], ['먹을 것', '가게는 여섯 시에 닫습니다. 빵집은 새벽 다섯 시에 엽니다.'], ['밤', '현관 불을 끄고 10분만 기다렸다가 위를 보세요.'], ['비 오는 날', '선반에 퍼즐이 있습니다. 하나는 하늘 한 조각이 없습니다.'], ['돌아갈 때', '장작 바구니를 처음보다 조금 더 채워 두세요.']],
    isFree: '쓰는 앱이 없습니다.', and: '두 앱이 이 단축키를 씁니다.', one: '이미 쓰는 앱이 있습니다.', give: '이 키로 무엇을 할까요?', jobs: ['브라우저 열기', '호수 사진 열기', '집 주소 붙여넣기'], short: ['브라우저', '사진', '주소'], mine: '내 단축키가 되었습니다.', undo: '다시 비우기',
  },
};

// words that belong together stay on one line
const tie = (t: typeof en): typeof en => JSON.parse(JSON.stringify(t).replace(/빈 단축키를|아무 데나|멀리 있는 버튼도|멀리 있는|둘 다|한 번 더|한 번 톡|읽는 데|쓸 수 있는|바꿀 수 있고|알 수 있습니다|쓸 수 있습니다|할 수도 있습니다|바꿀 수도 있습니다|쓰는 앱|키 하나|제목 막대|그쪽 절반|여덟 배로|네 배|내 Mac의|이 Mac의/g, (m) => m.replaceAll(' ', '\u00a0')));

export const TEXTS = { en, ko: tie(ko) };

/** Turns [[CapsLock]] and [Control] into keys. Only for the words in this file. */
export const keys = (s: string) =>
  s.replace(/\[\[(.+?)\]\]/g, '<kbd class="g">$1</kbd>').replace(/\[(.+?)\]/g, '<kbd>$1</kbd>')
    // keys pressed together stay on one line, with the Korean particle or the full stop behind them
    .replace(/(?:<kbd[^>]*>[^<]*<\/kbd>(?: (?=<kbd))?)+[^\s<]*/g, '<span class="nb">$&</span>');
