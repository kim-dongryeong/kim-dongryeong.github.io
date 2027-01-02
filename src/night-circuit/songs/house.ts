import type { Preset, Recipe } from './types';

export const SONGS: Preset[] = [
  {
    id: 'deep',
    family: 'house',
    name: '딥 하우스',
    en: 'Deep House',
    title: '코트는 맡기고',
    titleEn: 'Coats at the Door',
    desc: '따뜻한 7화음 스탭과 둥근 베이스',
    tempo: 122,
    code: `// 딥 하우스 — 따뜻한 7화음 스탭, 둥근 베이스
tempo 122
scale a minor
swing 0.12

kick:  x . . . x . . . x . . . x . . .
clap:  . . . . x . . . . . . . x . . .
hat:   x? . o . x . o . x? . o . x . o x?
bass:  1 ~ . 1 . . 8 . . 1 . . 5 . 1 . | 6 ~ . 6 . . 6+ . . 6 . . 3 . 6 . | 4 ~ . 4 . . 8 . . 4 . . 6 . 4 . | 5 ~ . 5 . . 5+ . . 5 . . 7 . 5 .
pad:   chords i7 VI7 iv7 v7 hits . . . x . . x . . . . . . . . .
air:   0.2

pad.cutoff 0.55
pad.decay 0.35
pad.delay 0.3
bass.cutoff 0.3
hat.gain 0.26
`,
  },
  {
    id: 'chicago',
    family: 'house',
    name: '시카고 하우스',
    en: 'Chicago House',
    title: '창고 셔터 반쯤',
    titleEn: 'Warehouse Door, Half Up',
    desc: '통통 튀는 짧은 화음과 드럼머신 톰',
    tempo: 123,
    code: `// 시카고 하우스: 짧게 끊어 치는 화음과 드럼머신 톰, 다섯째 마디에서 현악기가 들어와요
tempo 123
scale bb minor
swing 0.1

kick:  x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . x x . . .
clap:  . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . x . . x . x x x X
hat:   x , o , x , o , x , o , x , o x
perc:  . . . . . . . x . . x . . . . . | . . . . . . . x . . x . . . x x
bass:  1 . . 1 . 1+ . . 1 . . 1 . 1+ . . | 1 . . 1 . 1+ . . 1 . . 1 . 7- . 5- | 6- . . 6- . 6 . . 6- . . 6- . 6 . . | 7- . . 7- . 7 . . 7- . . 7- . 7 . 7-
pad:   chords i i VI VII hits . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~
pluck: 1 . . 1 . . 1 . . 7- . . 1 . . . | 1 . . 1 . . 1 . . 3 . . 1 . 7- . | 6- . . 6- . . 6- . . 7- . . 6- . . . | 7- . . 7- . . 7- . . 6- . . 7- . 7- .

kick.decay 0.45
clap.gain 0.5
hat.gain 0.28
perc.wave tom
perc.gain 0.34
bass.wave square
bass.cutoff 0.3
bass.decay 0.2
pad.wave strings
pad.gain 0.34
pad.pump 0.3
pluck.wave stab
pluck.cutoff 0.68
pluck.decay 0.25
pluck.delay 0.1
pluck.reverb 0.25
pluck.gain 0.46
`,
  },
  {
    id: 'acidhouse',
    family: 'house',
    name: '애시드 하우스',
    en: 'Acid House',
    title: '레몬 맛 손전등',
    titleEn: 'Lemon Flashlight',
    desc: '쉼표가 많은 말랑한 애시드 베이스와 카우벨',
    tempo: 120,
    code: `// 애시드 하우스: 빈칸이 많은 말랑한 애시드 베이스와 카우벨, 8마디마다 열리고 닫혀요
tempo 120
scale c minor
swing 0.08

kick:  x . . . x . . . x . . . x . . .
clap:  . . . . x . . . . . . . x . . . | . . . . x . . . . . . x x . . . | . . . . x . . . . . . . x . . . | . . . . x . . x . . x . x . . .
hat:   . . o . . . o . . . o . . x o .
perc:  . . . . . . . . . . . . . . . . | . . . x . . x . . . x . . . . .
bass:  1 . 8> 1 . 1 3! . 1 . 8! . 7> 5 . 1 | 1 . 8> 1 . 1 3! . 1 . 8 . 10!> 8 7 . | 1 . 8> 1 . 1 3! . 1 . 8! . 7> 5 . 1 | 1 . 8> 1 . . . . 8!> 12 . 10> 8 7 5> 3
pad:   chords i every 4 hits . . . x . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . .

kick.wave 808
kick.decay 0.25
clap.gain 0.46
clap.reverb 0.2
hat.gain 0.3
perc.wave cowbell
perc.gain 0.24
bass.wave acid
bass.cutoff 0.26
bass.reso 0.7
bass.env 0.55
bass.decay 0.3
bass.drive 0.12
bass.sweep 8
bass.delay 0.12
bass.gain 0.8
pad.wave organ
pad.gain 0.3
pad.decay 0.2
pad.delay 0.5
`,
  },
  {
    id: 'techhouse',
    family: 'house',
    name: '테크 하우스',
    en: 'Tech House',
    title: '내려가는 에스컬레이터',
    titleEn: 'Escalator Going Down',
    desc: '한 칸씩 내려가는 베이스와 바싹 마른 타악기',
    tempo: 127,
    code: `// 테크 하우스: 바싹 마른 타악기 위에서 베이스가 계단처럼 내려가요
tempo 127
scale f minor
swing 0.12

kick:  x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . . . . .
clap:  . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . x X
snare: . . . , . . . x . , . . . . , .
hat:   , , o , , , o x , , o , , x o ,
perc:  . . x . . x . . . . . x . . x . | . . x . . x . . x . . x . x . .
bass:  . . 1 . . 1 . 8 . . 1 . . . 7 . | . . 1 . . 1 . 8 . . 7 . . . 5 . | . . 1 . . 1 . 8 . . 1 . . . 7 . | 1 . . 8 . . 7 . . 5 . . 4 . 3 .
pad:   chords i7 hits . . . . . . . . . . . . . . . . | . . . . . . . . . . x . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . x

kick.decay 0.35
clap.gain 0.44
clap.reverb 0.1
snare.wave 808
snare.gain 0.34
snare.reverb 0.05
hat.wave tight
hat.gain 0.42
perc.wave rim
perc.gain 0.42
perc.reverb 0.08
bass.wave round
bass.cutoff 0.42
bass.decay 0.2
bass.drive 0.3
bass.gain 0.75
pad.wave saw
pad.cutoff 0.5
pad.decay 0.12
pad.delay 0.4
pad.reverb 0.25
pad.gain 0.5
`,
  },
  {
    id: 'progressive',
    family: 'house',
    name: '프로그레시브 하우스',
    en: 'Progressive House',
    title: '해안도로 42km',
    titleEn: 'Coast Road, Windows Down',
    desc: '8마디에 걸쳐 천천히 밝아지는 넓은 화음',
    tempo: 124,
    code: `// 프로그레시브 하우스: 넓은 화음이 숨 쉬고, 셋씩 묶은 멜로디가 8마디에 걸쳐 밝아져요
tempo 124
scale d major

kick:  x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . . . . .
clap:  . . . . x . . . . . . . x . . .
hat:   . . o . . . o . . . o . . , o ,
ride:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | x . , . x . , . x . , . x . , . | x . , . x . , . x . , . x . , . | x . , . x . , . x . , . x . , . | x . , . x . , . x . , . x . , .
bass:  . . 6- . . 6- . . . . 6- . . 6- . 6- | . . 6- . . 6- . . . . 6- . . 6- . 6- | . . 4- . . 4- . . . . 4- . . 4- . 4- | . . 4- . . 4- . . . . 4- . . 4- . 4- | . . 1 . . 1 . . . . 1 . . 1 . 1 | . . 1 . . 1 . . . . 1 . . 1 . 1 | . . 5- . . 5- . . . . 5- . . 5- . 5- | . . 5- . . 5- . . . . 5- . . 5- . 5-
pad:   chords vi IV I V every 2
pluck: 3 . . 6 . . 1+ . . 3 . . 2+ . 1+ . | 3 . . 6 . . 1+ . . 3 . . 3+ . 2+ . | 4 . . 6 . . 1+ . . 4 . . 2+ . 1+ . | 4 . . 6 . . 1+ . . 4 . . 3+ . 2+ . | 3 . . 5 . . 1+ . . 3 . . 2+ . 1+ . | 3 . . 5 . . 1+ . . 3 . . 5+ . 3+ . | 5 . . 7 . . 2+ . . 5 . . 3+ . 2+ . | 5 . . 7 . . 2+ . . 5+ . 4+ . 2+ . 7
air:   0.2

clap.gain 0.38
clap.reverb 0.45
hat.gain 0.24
ride.gain 0.2
bass.wave reese
bass.cutoff 0.3
bass.decay 0.25
bass.pump 0.5
pad.wave super
pad.cutoff 0.42
pad.gain 0.55
pad.pump 0.8
pad.sweep 8
pluck.wave saw
pluck.cutoff 0.36
pluck.decay 0.25
pluck.sweep 8
pluck.delay 0.45
pluck.reverb 0.4
pluck.gain 0.48
`,
  },
  {
    id: 'french',
    family: 'house',
    name: '프렌치 하우스',
    en: 'French House',
    title: '거울공 수리점',
    titleEn: 'Mirrorball Repair Shop',
    desc: '먹먹했다가 반짝 열리는 디스코 화음 반복',
    tempo: 125,
    code: `// 프렌치 하우스: 디스코 화음 반복이 먹먹했다가 열리고, 넷째 마디 끝에서 바늘이 걸려요
tempo 125
scale b minor
swing 0.06

kick:  X . . . X . . . X . . . X . . .
snare: . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . , x
clap:  . . . . x . . . . . . . x . . .
hat:   x , o , x , o , x , o , x , o ,
bass:  6- . 6- 6 . 6- . 6 . . 1 . 3 . 5- . | 5- . 5- 5 . 5- . 5 . . 7- . 5- . 7- . | 1 . 1 1+ . 1 . 1+ . . 5 . 7 . 1+ . | 3 . 3 3+ . 3 . 3+ . . 5 . 7 . 7- .
pad:   chords VI7 v7 i7 III7 hits x . . x . . x . . . x . . x . . | x . . x . . x . . . x . . x . . | x . . x . . x . . . x . . x . . | x . . x . . x . x x x x x x x x
pluck: . . . . 3 . . 3 . . . . 3 . . . | . . . . 5 . . 5 . . . . 5 . . . | . . . . 5 . . 5 . . . . 5 . . . | . . . . 5 . . 5 . . . . . . . .

kick.decay 0.4
snare.gain 0.26
clap.gain 0.4
hat.gain 0.27
bass.cutoff 0.45
bass.decay 0.25
bass.pump 0.5
pad.cutoff 0.5
pad.reso 0.3
pad.sweep 8
pad.decay 0.35
pad.delay 0
pad.reverb 0.2
pad.pump 0.85
pad.drive 0.2
pad.gain 0.72
pluck.wave string
pluck.decay 0.1
pluck.delay 0.1
pluck.gain 0.3
`,
  },
  {
    id: 'afro',
    family: 'house',
    name: '아프로 하우스',
    en: 'Afro House',
    title: '옥상에 뜬 보름달',
    titleEn: 'Full Moon, Flat Roof',
    desc: '콩가와 서로 다른 박이 겹치는 둥근 리듬',
    tempo: 121,
    code: `// 아프로 하우스: 콩가 위로 열둘로 나눈 막대기 소리가 겹치고, 작은 종이 셋씩 돌아요
tempo 121
scale c minor

kick:  x . . . x . . . x . . . x . . .
snare: x . x . x x . x . x . x
clap:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . x . . .
hat:   , , x , , , x , , , x , , , x x
perc:  x . , x . , x , . x , . x . x , | x . , x . , x , . x , x . x x x
bass:  1 . . . . . 1 . . 1 . . . . 5- . | 1 . . . . . 1 . . . . 5- . . 1 . | 6- . . . . . 6- . . 6- . . . . 3 . | 6- . . . . . 6- . . . . 3 . . 6- . | 4- . . . . . 4- . . 4- . . . . 1 . | 4- . . . . . 4- . . . . 1 . . 4- . | 1 . . . . . 1 . . 1 . . . . 5- . | 1 . . . . . 1 . . . . 5- . . 1 .
pad:   chords i7 VI7 iv7 i7 every 2
pluck: 1 . . 5 . . 3+ . . . 1+ . . 5 . . | 1 . . 5 . . 3+ . . . 4+ . . 3+ . . | 1 . . 6 . . 3+ . . . 1+ . . 6 . . | 1 . . 6 . . 5+ . . . 3+ . . 1+ . . | 1 . . 6 . . 4+ . . . 1+ . . 6 . . | 1 . . 6 . . 4+ . . . 3+ . . 1+ . . | 1 . . 5 . . 3+ . . . 1+ . . 5 . . | 1 . . 5 . . . . . . . . 7 . . .

kick.decay 0.45
snare.wave 808
snare.cutoff 0.8
snare.decay 0
snare.gain 0.3
snare.pan -0.35
clap.gain 0.3
clap.reverb 0.5
hat.wave dusty
hat.gain 0.3
perc.wave conga
perc.gain 0.5
perc.reverb 0.25
bass.cutoff 0.28
bass.decay 0.4
bass.gain 0.72
pad.wave choir
pad.gain 0.36
pad.reverb 0.7
pad.pump 0.35
pluck.wave bell
pluck.cutoff 0.35
pluck.decay 0.3
pluck.delay 0.35
pluck.gain 0.4
`,
  },
  {
    id: 'garage',
    family: 'house',
    name: 'UK 개러지',
    en: 'UK Garage',
    title: '젖은 운동화',
    titleEn: 'Wet Trainers',
    desc: '절뚝이듯 건너뛰는 드럼과 오르간 베이스',
    tempo: 132,
    code: `// UK 개러지: 킥이 건너뛰고 나머지가 절뚝이듯 밀려요. 잘게 끊은 목소리 같은 화음이 대답해요
tempo 132
scale d minor
swing 0.24

kick:  x . . . . . . . . . x . . . . . | x . . . . . . x . . x . . . . . | x . . . . . . . . . x . . . . . | x . . . . . . x . . x . . x . .
snare: . . . . X . . , . , . . X . . , | . . . . X . . , . , . . X . , .
clap:  . . . . x . . . . . . . x . . .
hat:   x . x x . x x . x . x x . x o . | x . x x . x x . x x . x . x o .
perc:  . . . x . . . . . x . . . . x . | . . . x . . . . . . . x . . . x
bass:  6- . . 6- . . . 6 . . . 6- . . 6- . | 7- . . 7- . . . 7 . . 7- . . . 2 . | 1 . . 1 . . . 1+ . . . 1 . . 5- . | 5- . . 5- . . . 5 . . 5- . 7- . 5- .
pad:   chords VI7 VII7 i7 v7 hits . . . x . . x . . . . . . x . . | . . . x . . x . . x . . . . . .
pluck: 6- . . . . . . . . . . 1 . . 3 . | 7- . . . . . . . . . . 2 . . 4 . | 1 . . . . . . . . . . 3 . . 5 . | 5- . . . . . . . . . . 7- . . . .

kick.wave punch
kick.decay 0.45
kick.gain 1.05
snare.wave crack
snare.gain 0.42
clap.gain 0.34
hat.wave tight
hat.gain 0.44
perc.wave rim
perc.gain 0.3
bass.wave organ
bass.cutoff 0.38
bass.decay 0.35
bass.gain 0.9
pad.wave choir
pad.cutoff 0.6
pad.decay 0.15
pad.delay 0.3
pad.reverb 0.3
pad.gain 0.65
pluck.wave stab
pluck.cutoff 0.5
pluck.decay 0.3
pluck.delay 0.2
pluck.gain 0.36
`,
  },
  {
    id: 'basshouse',
    family: 'house',
    name: '베이스 하우스',
    en: 'Bass House',
    title: '트렁크가 떨린다',
    titleEn: 'The Trunk Is Rattling',
    desc: '으르렁대는 베이스와 딱 멈추는 순간',
    tempo: 126,
    code: `// 베이스 하우스: 베이스가 으르렁대며 묻고 답하다가 넷째 마디에서 딱 멈춰요
tempo 126
scale f phrygian

kick:  X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . . . . .
snare: . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . . . . .
clap:  . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x x x X
hat:   . . o . . . o . . . o . . x o x | . . o . . . o . . . o . . x o x | . . o . . . o . . . o . . x o x | . . o . . . o . . . . . . . . .
perc:  . . . . . . . . . . . . . . . . | . . . x . . x . . . . . . . . .
bass:  . . 1 ~ ~ ~ . 1 . . 1 ~ 3 ~ 2 . | . . 1 ~ ~ ~ . 1+ . 1 . 1+ . . 2> 1 | . . 1 ~ ~ ~ . 1 . . 1 ~ 3 ~ 2 . | . . 1 ~ ~ ~ ~ ~ 5 ~ . . . . . .
pad:   chords i hits . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . x . . . . .
pluck: . . 1-- ~ ~ ~ . 1-- . . 1-- ~ 3-- ~ 2-- . | . . 1-- ~ ~ ~ . 1- . 1-- . 1- . . 2--> 1-- | . . 1-- ~ ~ ~ . 1-- . . 1-- ~ 3-- ~ 2-- . | . . 1-- ~ ~ ~ ~ ~ 5-- ~ . . . . . .

kick.decay 0.4
kick.drive 0.25
snare.wave fat
snare.gain 0.32
clap.gain 0.3
hat.gain 0.32
perc.wave metal
perc.gain 0.28
perc.delay 0.25
bass.wave growl
bass.wobble 4 8 8 12
bass.cutoff 0.45
bass.env 0.9
bass.reso 0.5
bass.drive 0.8
bass.decay 0.5
bass.pump 0.4
bass.gain 0.8
pad.wave super
pad.decay 0.15
pad.delay 0.45
pad.gain 0.4
pluck.wave saw
pluck.cutoff 0.45
pluck.reso 0.45
pluck.env 0.7
pluck.decay 0.3
pluck.drive 0.7
pluck.pump 0.4
pluck.pan 0
pluck.delay 0
pluck.reverb 0.08
pluck.gain 0.6
`,
  },
  {
    id: 'amapiano',
    family: 'house',
    name: '아마피아노',
    en: 'Amapiano',
    title: '해 진 뒤 세차장',
    titleEn: 'Car Wash After Dark',
    desc: '통나무처럼 울리는 베이스와 쉬지 않는 셰이커',
    tempo: 112,
    code: `// 아마피아노: 통나무 베이스가 빈자리를 골라 두드리고, 셰이커와 재즈 화음이 떠받쳐요
tempo 112
scale c minor
swing 0.14

kick:  x . . . x . . . x . . . x . . .
snare: . . . x . . x . . . . x . . x . | . . . x . . x . . . . x . x . ,
hat:   . . o . . . o . . . o . . . o .
perc:  x , x , x , x x x , x , x , x x
bass:  . . . . . . 4- . . 4- . . 4- . 4 . | 7- . . . . . . 7- . . 7-> 4 . . . . | . . . 3 . . 3 . . . 5- . . 3 . . | 6- . . . 6 . . 6- . . 6-> 1 . 5-> 4- .
pad:   chords iv7 VII7 III7 VI7 hits . . x ~ ~ ~ . . . . x ~ ~ . . . | . . x ~ ~ ~ . . . x . . . . . .
pluck: . . . . . . . . 5+ ~ 3+ . 1+ ~ . . | 2+ ~ ~ . . . . . . . . . . . . . | . . . . . . . . 7 ~ 1+ . 2+ ~ . . | 3+ ~ ~ . . . . . 1+ . 7 . 5 . . .

kick.gain 0.72
kick.decay 0.3
snare.wave 808
snare.gain 0.38
snare.decay 0.1
hat.gain 0.14
perc.wave shaker
perc.gain 0.34
bass.wave log
bass.decay 0.45
bass.cutoff 0.45
bass.gain 0.95
pad.wave fm
pad.cutoff 0.55
pad.decay 0.4
pad.gain 0.5
pluck.wave piano
pluck.delay 0.3
pluck.reverb 0.45
pluck.gain 0.4
`,
  },
  {
    id: 'lofihouse',
    family: 'house',
    name: '로파이 하우스',
    en: 'Lo-fi House',
    title: '늘어난 비디오테이프',
    titleEn: 'Worn-Out Videotape',
    desc: '먼지 낀 드럼과 흐릿하고 쓸쓸한 건반',
    tempo: 119,
    code: `// 로파이 하우스: 먼지 낀 드럼과 흐릿한 건반, 8마디마다 멜로디가 거꾸로 감겨요
tempo 119
scale c# minor
swing 0.1
vinyl 0.5

kick:  x . . . x . . . x . . . x . . .
snare: . . . . x . . , . . . . x . . . | . . . . x . . , . , . . x . . x?
hat:   x , o , x , o x? x , o , x x? o ,
ride:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . x . . . x . . . x . . . x . | . . x . . . x . . . x . . . x . | . . x . . . x . . . x . . . x . | . . x . . . x . . . x . . . x .
bass:  6- ~ . 6- . . 6- . . . 6- . 3 . . . | 1 ~ . 1 . . 1 . . . 1 . 5- . . . | 4- ~ . 4- . . 4- . . . 4- . 1 . . . | 5- ~ . 5- . . 5- . . . 5- . 7- . 5- .
pad:   chords VI7 i7 iv7 v7 hits x ~ ~ ~ ~ ~ . . . . x ~ ~ ~ . . | x ~ ~ ~ ~ ~ . x ~ ~ ~ ~ . . . .
pluck: . . 5 ~ . 3 . . 5 ~ ~ . 1+ ~ . . | 7 ~ ~ . 5 ~ . . . . . . 3 . 4 . | . . 3 ~ . 1 . . 4 ~ ~ . 6 ~ . . | 5 ~ ~ . 2 ~ ~ . . . . . . . . .

kick.wave dusty
kick.drive 0.4
snare.wave dusty
snare.drive 0.35
snare.gain 0.42
hat.wave dusty
hat.drive 0.35
hat.gain 0.2
ride.gain 0.2
bass.cutoff 0.25
bass.decay 0.35
bass.gain 0.7
pad.wave fm
pad.cutoff 0.28
pad.drive 0.3
pad.reverb 0.5
pad.pump 0.55
pad.gain 0.55
pluck.wave keys
pluck.cutoff 0.35
pluck.drive 0.25
pluck.rev 8
pluck.delay 0.4
pluck.reverb 0.5
pluck.gain 0.42
`,
  },
];

/** how "roll a new song" writes each genre of this family; the key is the id of the song above */
export const RECIPES: Record<string, Recipe> = {
  deep: {
    tempo: [118, 126], scales: ['minor', 'dorian', 'minor'], swing: [0.08, 0.12, 0.16],
    kick: ['x . . . x . . . x . . . x . . .', 'x . . . x . . . x . . . x . . x?'],
    clap: ['. . . . x . . . . . . . x . . .', '. . . . x . . x? . . . . x . . .'],
    hat: ['. . o . . . o . . . o . . . o .', 'x? . o . x . o . x? . o . x . o x?', '. x o . . x o . . x o . . x o x?'],
    prog: { minor: ['i7 VI7 iv7 v7', 'i VI III VII', 'i7 iv7 VII7 III7', 'i iv v i', 'i7 VII7 VI7 VII7'], major: ['I7 vi7 ii7 V7', 'I V vi IV', 'IV7 iii7 vi7 I7', 'I7 iii7 IV7 V7'] }, hits: ['. . . x . . x . . . . . . . . .', 'x . . x . . x . . . x . . . . .', '. . x . . . . x . . x . . . . .'], every: [1],
    pluck: ['melody', 'arp updown 8 x2', ''], air: [0.15, 0.3], set: ['pad.cutoff 0.55', 'pad.decay 0.35', 'pad.delay 0.3', 'bass.cutoff 0.3', 'hat.gain 0.26'],
    bass: ['1 ~ . 1 . . 1+ . . 1 . . 5 . 1 .', '. . 1 . . . 1 . . . 1 . . 1+ 1 .', '1 . . 1 . . 1 . . 1 . . 1+ . 5 .'],
  },
  chicago: {
    tempo: [119, 126],
    scales: ['minor', 'minor', 'dorian', 'mixolydian'],
    swing: [0.06, 0.1, 0.14],
    kick: ['x . . . x . . . x . . . x . . .', 'x . . . x . . . x . . . x . . x?'],
    hat: ['x , o , x , o , x , o , x , o x', '. . o . . . o . . . o . . . o .', 'x . o x x . o . x . o x x . o .'],
    prog: { minor: ['i i VI VII', 'i VII', 'i VII VI VII', 'i iv i VII'], major: ['I VII', 'I IV', 'I VII IV I'] },
    hits: ['x . . x . . x . . . x . . . . .', '. . x . . x . . . . x . . x . .', 'x . . . . . x . . x . . . . . .'],
    every: [1],
    pluck: ['melody', 'melody', 'arp up 8 x2'],
    air: [0],
    set: ['kick.decay 0.45', 'clap.gain 0.5', 'hat.gain 0.28', 'perc.wave tom', 'perc.gain 0.34', 'bass.wave square', 'bass.decay 0.2', 'pluck.delay 0.1', 'pluck.reverb 0.25', 'pluck.wave piano', 'pluck.gain 0.42', 'pad.cutoff 0.55', 'pad.decay 0.25', 'pad.gain 0.5'],
    clap: ['. . . . x . . . . . . . x . . .', '. . . . x . . . . . . x x . . .', '. . . . x . . x . . . . x . . .'],
    perc: ['. . . . . . . x . . x . . . . .', '. . . x . . x . . . . . . . x x', ''],
    pick: [['pad.wave organ', 'pad.wave saw', 'pad.wave fm'], ['bass.cutoff 0.26', 'bass.cutoff 0.34']],
    bass: ['1 . . 1 . 1+ . . 1 . . 1 . 1+ . .', '. . 1 . . 1 1+ . . . 1 . . 1 1+ .', '1 . 1+ . . 1 . 1+ . 1 . . 5 . 1 .'],
  },
  acidhouse: {
    tempo: [117, 124],
    scales: ['minor', 'dorian', 'minor'],
    swing: [0.04, 0.08, 0.12],
    kick: ['x . . . x . . . x . . . x . . .', 'x . . . x . . . x . . . x . . x?'],
    hat: ['. . o . . . o . . . o . . . o .', '. . o . . . o . . . o . . x o .', 'x . o . x . o . x . o . x . o x?'],
    prog: { minor: ['i'], major: ['I'] },
    hits: ['. . . x . . . . . . . . . . . .', '. . . . . . x . . x . . . . . .'],
    every: [4],
    pluck: [''],
    air: [0],
    set: ['kick.wave 808', 'kick.decay 0.25', 'clap.gain 0.46', 'clap.reverb 0.2', 'hat.gain 0.3', 'perc.gain 0.24', 'bass.wave acid', 'bass.delay 0.12', 'bass.gain 0.8', 'pad.wave organ', 'pad.gain 0.3', 'pad.decay 0.2', 'pad.delay 0.5', 'bass.thin 0.08'],
    clap: ['. . . . x . . . . . . . x . . .', '. . . . x . . . . . . x x . . .', '. . . . x . . x . . x . x . . .'],
    perc: ['. . . x . . x . . . x . . . . .', '. . . . . . x . . x . . . . x .', ''],
    pick: [['bass.cutoff 0.22', 'bass.cutoff 0.26', 'bass.cutoff 0.3'], ['bass.reso 0.62', 'bass.reso 0.7', 'bass.reso 0.76'], ['bass.env 0.45', 'bass.env 0.55'], ['bass.decay 0.2', 'bass.decay 0.3'], ['bass.sweep 8', 'bass.sweep 16'], ['bass.drive 0.08', 'bass.drive 0.16'], ['perc.wave cowbell', 'perc.wave tom', 'perc.wave clave']],
    bass: ['1 . 1+> 1 . 1 3! . 1 . 1+! . 7> 5 . 1 | 1 . 1+> 1 . 1 3! . 1 . 1+ . 3+!> 1+ 7 .', '1+ . . 1 1+! . 1 . 5 . 7> 1+ . . 1 . | 1+ . . 1 1+! . 1 . 5 . 3+> 1+ . 7 5 .', '. 1 1! . 1+ . 1 3 . 1 . 1+!> 3+ . 7 . | . 1 1! . 1+ . 1 3 . 1 . 5!> 1 . 4 .', '1 1 . 1+!> 3+ . 1 . 1 . 7 . 1+! . . 5 | 1 1 . 1+!> 3+ . 1 . 1 . 7 . 5> 4 3 .', '1 . 3 . 5!> 1+ . 1 . 1 . 3> 1 . 7 . | 1 . 3 . 5!> 1+ . 1 . 1+ . 4+> 3+ . 1+ .', '1+ 1 . . 1+> 1 . 7! . . 1 . 3> 5 . . | 1+ 1 . . 1+> 1 . 7! . . 1 . 1++!> 1+ . 7'],
  },
  techhouse: {
    tempo: [125, 130],
    scales: ['minor', 'dorian', 'minor'],
    swing: [0.08, 0.12, 0.16],
    kick: ['x . . . x . . . x . . . x . . .', 'x . . . x . . . x . . . x . . x?'],
    hat: [', , o , , , o x , , o , , x o ,', '. . o . . . o . . . o . . . o .', ', x o , , x o , , x o , , x o x'],
    prog: { minor: ['i7', 'i7', 'i7 i7 iv7 i7', 'i7 VII7'], major: ['I7 vi7 ii7 V7', 'I V vi IV', 'IV7 iii7 vi7 I7'] },
    hits: ['. . . . . . . . . . x . . . . .', '. . . x . . . . . . . . . . . .', '. . . . . . x . . . . . . . . x'],
    every: [1, 2],
    pluck: [''],
    air: [0],
    set: ['kick.decay 0.35', 'clap.gain 0.44', 'clap.reverb 0.1', 'snare.wave 808', 'snare.gain 0.34', 'snare.reverb 0.05', 'hat.wave tight', 'hat.gain 0.42', 'perc.gain 0.42', 'perc.reverb 0.08', 'bass.cutoff 0.42', 'bass.decay 0.2', 'bass.drive 0.3', 'bass.gain 0.75', 'pad.cutoff 0.5', 'pad.decay 0.12', 'pad.delay 0.4', 'pad.reverb 0.25', 'pad.gain 0.5'],
    clap: ['. . . . x . . . . . . . x . . .', '. . . . x . . . . . . . x . . x?'],
    snare: ['. . . , . . . x . , . . . . , .', '. , . . . . . x . . , . . . , .'],
    perc: ['. . x . . x . . . . . x . . x .', 'x(5,16)', '. . . x . . x . . x . . . x . .'],
    pick: [['perc.wave rim', 'perc.wave conga', 'perc.wave clave'], ['bass.wave round', 'bass.wave square'], ['pad.wave saw', 'pad.wave choir', 'pad.wave organ'], ['clap.fill 8', 'clap.fill 4']],
    bass: ['. . 1 . . 1 . 1+ . . 1 . . . 1 . | . . 1 . . 1 . 1+ . . 5 . . . 1 .', '. . 1 1 . . 1 . . . 1 1+ . . 1 . | . . 1 1 . . 1 . . 5 . 1+ . 5 . 1', '1 . . 1 . . 1+ . . 1 . . 5 . . . | 1 . . 1 . . 1+ . . . . 1 . 1+ . .'],
  },
  progressive: {
    tempo: [121, 127],
    scales: ['major', 'major', 'minor', 'mixolydian'],
    swing: [0],
    kick: ['x . . . x . . . x . . . x . . .'],
    hat: ['. . o . . . o . . . o . . . o .', '. . o . . . o . . . o . . , o ,'],
    prog: { minor: ['VI III VII i', 'i VI III VII', 'VI VII i i', 'i III VII iv'], major: ['vi IV I V', 'I V vi IV', 'IV I vi V', 'vi I IV IV'] },
    hits: [null],
    every: [2],
    pluck: ['arp up 16 x2', 'arp updown 8 x2', 'melody', 'arp up 12 x2'],
    air: [0.15, 0.25],
    set: ['clap.gain 0.38', 'clap.reverb 0.45', 'hat.gain 0.24', 'ride.gain 0.2', 'bass.wave reese', 'bass.cutoff 0.3', 'bass.decay 0.25', 'bass.pump 0.5', 'pad.wave super', 'pad.cutoff 0.42', 'pad.gain 0.55', 'pad.pump 0.8', 'pluck.cutoff 0.36', 'pluck.delay 0.45', 'pluck.reverb 0.4', 'pluck.gain 0.48'],
    clap: ['. . . . x . . . . . . . x . . .'],
    ride: ['', 'x . , . x . , . x . , . x . , .', '. . x . . . x . . . x . . . x .'],
    pick: [['pluck.wave saw', 'pluck.wave saw', 'pluck.wave keys'], ['pluck.decay 0.2', 'pluck.decay 0.35'], ['pad.sweep 8', 'pad.sweep 16'], ['pluck.sweep 8', 'pluck.sweep 16']],
    bass: ['. . 1 . . 1 . . . . 1 . . 1 . 1', '. . 1 . . . 1 . . . 1 . . . 1 .', '. . 1 . . . 1 . . . 1 . . . 1 5'],
  },
  french: {
    tempo: [121, 128],
    scales: ['minor', 'minor', 'dorian', 'major'],
    swing: [0.04, 0.06, 0.1],
    kick: ['X . . . X . . . X . . . X . . .'],
    hat: ['x , o , x , o , x , o , x , o ,', 'x , o x x , o x x , o x x , o x'],
    prog: { minor: ['VI7 v7 i7 III7', 'i7 iv7 VI7 v7', 'i7 VII7 VI7 v7', 'iv7 v7 i7 i7'], major: ['IV7 iii7 vi7 I7', 'I7 iii7 IV7 V7', 'ii7 V7 I7 vi7'] },
    hits: ['x . . x . . x . . . x . . x . .', 'x . . x . . x . x . . x . . x .', '. . x x . . x . . . x x . . x .', 'x . x . . x . . x . x . . x . .'],
    every: [1],
    pluck: ['melody', 'arp up 8 x2', ''],
    air: [0],
    set: ['kick.decay 0.4', 'snare.gain 0.26', 'clap.gain 0.4', 'hat.gain 0.27', 'bass.cutoff 0.45', 'bass.decay 0.25', 'bass.pump 0.5', 'pad.cutoff 0.5', 'pad.sweep 8', 'pad.decay 0.35', 'pad.delay 0', 'pad.reverb 0.2', 'pad.pump 0.85', 'pad.drive 0.2', 'pad.gain 0.72', 'pluck.delay 0.1', 'pluck.wave keys', 'pluck.gain 0.24'],
    clap: ['. . . . x . . . . . . . x . . .'],
    snare: ['. . . . x . . . . . . . x . . .', '. . . . x . . . . . . . x . , x'],
    pick: [['pad.reso 0.2', 'pad.reso 0.35'], ['pad.wave saw', 'pad.wave saw', 'pad.wave fm']],
    bass: ['1 . 1 1+ . 1 . 1+ . . 1 . 5 . 1 .', '1 . . 1+ . . 1 1+ . 1 . 1+ . 5 1 .', '1 . 1+ . 1 . 1+ 1 . 1 1+ . 5 . 1+ .'],
  },
  afro: {
    tempo: [118, 124],
    scales: ['minor', 'dorian', 'minor'],
    swing: [0, 0.04],
    kick: ['x . . . x . . . x . . . x . . .', 'x . . . x . . . x . . . x . . x?'],
    hat: [', , x , , , x , , , x , , , x x', '. , x , . , x , . , x , . , x ,'],
    prog: { minor: ['i7 VI7 iv7 i7', 'i7 VI7', 'i7 iv7', 'i VII'], major: ['I7 vi7 ii7 V7', 'I V vi IV', 'IV7 iii7 vi7 I7'] },
    hits: [null],
    every: [2],
    pluck: ['melody', 'arp up 12 x2', 'melody'],
    air: [0, 0.15],
    set: ['kick.decay 0.45', 'snare.wave 808', 'snare.cutoff 0.8', 'snare.decay 0', 'snare.gain 0.3', 'snare.pan -0.35', 'clap.gain 0.3', 'clap.reverb 0.5', 'hat.wave dusty', 'hat.gain 0.3', 'perc.wave conga', 'perc.gain 0.5', 'perc.reverb 0.25', 'bass.cutoff 0.28', 'bass.decay 0.4', 'bass.gain 0.72', 'pad.reverb 0.7', 'pad.pump 0.35', 'pluck.decay 0.3', 'pluck.delay 0.35', 'pluck.gain 0.4'],
    snare: ['x . x . x x . x . x . x', 'x . . x . x . . x . x .', ''],
    clap: ['. . . . . . . . . . . . x . . .', '. . . . . . . . . . . . . . . . | . . . . . . . . . . . . x . . .'],
    perc: ['x . , x . , x , . x , . x . x ,', 'x , . x , . x . , x . x , . x x', 'x . x , . x , x . x , . x x , .'],
    pick: [['pluck.wave bell\npluck.cutoff 0.35', 'pluck.wave string\npluck.cutoff 0.5', 'pluck.wave flute\npluck.cutoff 0.45'], ['pad.wave choir\npad.gain 0.36', 'pad.wave strings\npad.gain 0.36']],
    bass: ['1 . . . . . 1 . . 1 . . . . 5 .', '1 . . 1 . . . . . . 1 . . 1 . .', '. . . 1 . . 1 . . . . 1 . . 1 .'],
  },
  garage: {
    tempo: [129, 135],
    scales: ['minor', 'dorian', 'minor'],
    swing: [0.2, 0.24, 0.28],
    kick: ['x . . . . . . . . . x . . . . . | x . . . . . . x . . x . . . . .', 'x . . . . . . . . . x . . . . .', 'x . . . . . . x . . x . . . . . | x . . . . . . . . . x . . x . .'],
    hat: ['x . x x . x x . x . x x . x o .', '. . x . . x x . . . x . . x o .', 'x . x x . x x . x x . x . x o .'],
    prog: { minor: ['VI7 VII7 i7 v7', 'i7 VI7', 'i7 iv7 VII7 III7', 'i7 v7 VI7 v7'], major: ['I7 vi7 ii7 V7', 'I V vi IV', 'IV7 iii7 vi7 I7'] },
    hits: ['. . . x . . x . . . . . . x . .', '. . . x . . x . . x . . . . . .', '. . x . . x . . . . . x . . x .'],
    every: [1],
    pluck: ['melody', 'melody', ''],
    air: [0, 0.1],
    set: ['kick.wave punch', 'kick.decay 0.45', 'kick.gain 1.05', 'snare.wave crack', 'snare.gain 0.42', 'clap.gain 0.34', 'hat.wave tight', 'hat.gain 0.44', 'perc.wave rim', 'perc.gain 0.3', 'bass.cutoff 0.38', 'bass.decay 0.35', 'bass.gain 0.9', 'pad.decay 0.15', 'pad.delay 0.3', 'pad.reverb 0.3', 'pad.gain 0.65', 'pluck.decay 0.3', 'pluck.delay 0.2', 'pluck.gain 0.36', 'pluck.wave keys', 'pluck.cutoff 0.55'],
    snare: ['. . . . X . . , . , . . X . . ,', '. . . . X . . . . . . , X . , .'],
    clap: ['. . . . x . . . . . . . x . . .', ''],
    perc: ['. . . x . . . . . x . . . . x .', '. . . . . . . x . . . x . . . .', ''],
    pick: [['pad.wave choir\npad.cutoff 0.6', 'pad.wave fm\npad.cutoff 0.55', 'pad.wave organ\npad.cutoff 0.5'], ['bass.wave organ', 'bass.wave organ', 'bass.wave round']],
    bass: ['1 . . 1 . . . 1+ . . . 1 . . 5 .', '1 . . . . . 1 . . . . 1 . 1+ . .', '. . 1 . . . . 1 . . 1+ . . 1 . .'],
  },
  basshouse: {
    tempo: [124, 129],
    scales: ['phrygian', 'minor'],
    swing: [0, 0.04],
    kick: ['X . . . X . . . X . . . X . . .', 'X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . . . . .'],
    hat: ['. . o . . . o . . . o . . . o .', '. . o . . . o . . . o . . x o x'],
    prog: { minor: ['i', 'i', 'i i i i'], major: ['I'] },
    hits: ['. . . . . . . . . . . . . . . . | . . . . . . . . . . x . . . . .', 'x . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . .'],
    every: [1],
    pluck: ['. . 1-- ~ . . 1-- . . . 1-- ~ . . 1- .', '. . . . . . 1-- ~ . . . . . . 1- 1-- | . . . . . . 1-- ~ . . 5-- ~ . . 1-- .', '. . 1-- . . . . 1-- . . . . 1- . . .'],
    air: [0],
    set: ['kick.decay 0.4', 'kick.drive 0.25', 'snare.wave fat', 'snare.gain 0.32', 'clap.gain 0.3', 'hat.gain 0.32', 'perc.gain 0.28', 'perc.delay 0.25', 'bass.cutoff 0.45', 'bass.env 0.9', 'bass.reso 0.5', 'bass.decay 0.5', 'bass.pump 0.4', 'bass.gain 0.8', 'pad.wave super', 'pad.decay 0.15', 'pad.delay 0.45', 'pad.gain 0.4', 'pluck.wave saw', 'pluck.cutoff 0.45', 'pluck.reso 0.45', 'pluck.env 0.7', 'pluck.decay 0.3', 'pluck.drive 0.7', 'pluck.pump 0.4', 'pluck.pan 0', 'pluck.delay 0', 'pluck.reverb 0.08', 'pluck.gain 0.6'],
    snare: ['. . . . x . . . . . . . x . . .'],
    clap: ['. . . . x . . . . . . . x . . .', '. . . . x . . . . . . . x . x x'],
    perc: ['', '. . . . . . . . . . . . . . . . | . . . x . . x . . . . . . . . .', '. . . . . . x . . . . . . x . .'],
    pick: [['bass.wave growl', 'bass.wave growl', 'bass.wave reese'], ['bass.wobble 4 8 8 12', 'bass.wobble 8 8 4 16', 'bass.wobble 4 4 8 6', 'bass.wobble 2 8'], ['bass.drive 0.6', 'bass.drive 0.8'], ['perc.wave metal', 'perc.wave cowbell'], ['clap.fill 8', 'clap.fill 4']],
    bass: ['. . 1 ~ ~ ~ . 1 . . 1 ~ 5 ~ 1 . | . . 1 ~ ~ ~ . 1+ . 1 . 1+ . . 5> 1', '. . 1 ~ ~ . 1 ~ ~ . 1 ~ 1+ ~ . . | . . 1 ~ ~ . 1 ~ ~ ~ ~ ~ . . . .', '. . 1 ~ . . 1 ~ . . 1 ~ . 1+ 1 . | . . 1 ~ . . 5 ~ . . 1 ~ ~ ~ . .'],
  },
  amapiano: {
    tempo: [109, 115],
    scales: ['minor', 'dorian', 'minor'],
    swing: [0.1, 0.14, 0.18],
    kick: ['x . . . x . . . x . . . x . . .', 'x . . . x . . . x . . . x . . . | x . . . x . . . x . . . . . . .'],
    hat: ['. . o . . . o . . . o . . . o .', '. . . . . . o . . . . . . . o .'],
    prog: { minor: ['iv7 VII7 III7 VI7', 'i7 iv7 VII7 III7', 'i7 VI7 iv7 v7', 'VI7 v7 i7 i7'], major: ['I7 vi7 ii7 V7', 'I V vi IV', 'IV7 iii7 vi7 I7'] },
    hits: ['. . x ~ ~ ~ . . . . x ~ ~ . . .', 'x ~ ~ . . . x ~ ~ . . . . . . .', '. . . x ~ ~ . . . . x ~ ~ ~ . .'],
    every: [1],
    pluck: ['melody', 'melody', ''],
    air: [0.1, 0.2],
    set: ['kick.gain 0.72', 'kick.decay 0.3', 'snare.wave 808', 'snare.gain 0.38', 'snare.decay 0.1', 'hat.gain 0.14', 'perc.wave shaker', 'perc.gain 0.34', 'bass.wave log', 'bass.decay 0.45', 'bass.cutoff 0.45', 'bass.gain 0.95', 'pad.wave fm', 'pad.cutoff 0.55', 'pad.decay 0.4', 'pad.gain 0.5', 'pluck.delay 0.3', 'pluck.reverb 0.45', 'pluck.gain 0.4'],
    snare: ['. . . x . . x . . . . x . . x .', '. . . x . . . x . . . x . . x .', '. . . . . . x . . . . . x . . .'],
    perc: ['x , x , x , x x x , x , x , x x', 'x , , x , , x , x , , x , , x ,', 'x x , x x , x , x x , x x , x ,'],
    pick: [['pluck.wave piano', 'pluck.wave flute', 'pluck.wave keys']],
    bass: ['. . . . . . 1 . . 1 . . 1 . 1+ . | 1 . . . . . . 1 . . 1> 5 . . . .', '. . . 1 . . 1 . . . 1+ . . 1 . . | 1 . . . 1+ . . 1 . . 1> 1+ . . 1 .', '1 . . . . . . 1 . . 1 . . . . . | . . . 1 . . 1+ . . 1 . 1 . . 5> 1'],
  },
  lofihouse: {
    tempo: [115, 123],
    scales: ['minor', 'minor', 'dorian'],
    swing: [0.06, 0.1, 0.14],
    kick: ['x . . . x . . . x . . . x . . .', 'x . . . x . . . x . . . x . . x?'],
    hat: ['x , o , x , o x? x , o , x x? o ,', '. . o . . . o . . . o . . . o .', '. x o . x x o . . x o . x x o x?'],
    prog: { minor: ['VI7 i7 iv7 v7', 'i7 VI7', 'VI7 VII7 v7 i7', 'i7 v7 iv7 VI7'], major: ['I7 vi7 ii7 V7', 'I V vi IV', 'IV7 iii7 vi7 I7'] },
    hits: ['x ~ ~ ~ ~ ~ . . . . x ~ ~ ~ . .', 'x ~ ~ . . . x ~ ~ ~ . . . . . .', null],
    every: [1],
    pluck: ['melody', 'melody', 'arp updown 8 x2'],
    air: [0, 0.15],
    set: ['kick.wave dusty', 'snare.wave dusty', 'snare.drive 0.35', 'snare.gain 0.42', 'hat.wave dusty', 'hat.drive 0.35', 'hat.gain 0.2', 'ride.gain 0.2', 'bass.cutoff 0.25', 'bass.decay 0.35', 'bass.gain 0.7', 'pad.wave fm', 'pad.cutoff 0.28', 'pad.drive 0.3', 'pad.reverb 0.5', 'pad.pump 0.55', 'pad.gain 0.55', 'pluck.cutoff 0.35', 'pluck.drive 0.25', 'pluck.delay 0.4', 'pluck.reverb 0.5', 'pluck.gain 0.42'],
    vinyl: [0.35, 0.5, 0.65],
    snare: ['. . . . x . . , . . . . x . . .', '. . . . x . . , . , . . x . . x?'],
    ride: ['', '. . x . . . x . . . x . . . x .'],
    pick: [['pluck.wave keys', 'pluck.wave bell', 'pluck.wave piano'], ['kick.drive 0.3', 'kick.drive 0.45'], ['pluck.rev 8', 'pluck.rev 0']],
    bass: ['1 ~ . 1 . . 1 . . . 1 . 5 . . .', '. . 1 . . . 1 . . . 1 . . . 1 .', '1 ~ ~ . . . 1 ~ . 1 . . 1+ . 1 .'],
  },
};
