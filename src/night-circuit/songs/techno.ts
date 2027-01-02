import type { Preset, Recipe } from './types';

export const SONGS: Preset[] = [
  {
    id: 'techno',
    family: 'techno',
    name: '테크노',
    en: 'Techno',
    title: '첫차까지 네 시간',
    titleEn: 'Four Hours Till Trains',
    desc: '프리지안 롤링 베이스와 금속성 벨',
    tempo: 132,
    code: `// 테크노 — 굴러가는 16분 베이스, 어두운 드론
tempo 132
scale f phrygian

kick:  X . . . x . . . x . . . x . . .
hat:   x x o x x x o x x x o x x x o X
clap:  . . . . x . . . . . . . x . . x?
bass:  . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 2 1 7-
pluck: 1+ . . 1+ . . 2+ . . . 1+ . . 5 . . | 1+ . . 1+ . . 3+ . . . 2+ . . . . .
pad:   chords i every 4

kick.decay 0.6
hat.gain 0.24
clap.gain 0.32
clap.reverb 0.45
bass.cutoff 0.28
bass.decay 0.12
pluck.wave bell
pluck.cutoff 0.35
pluck.delay 0.5
pluck.gain 0.24
pad.cutoff 0.22
pad.gain 0.3
pad.reverb 0.7
`,
  },
  {
    id: 'dub',
    family: 'techno',
    name: '덥 테크노',
    en: 'Dub Techno',
    title: '안개 속 뱃고동',
    titleEn: 'Foghorn, Far Pier',
    desc: '끝없이 메아리치는 마이너 7화음',
    tempo: 118,
    code: `// 덥 테크노 — 딜레이에 잠긴 코드 스탭
tempo 118
scale c minor
vinyl 0.2

kick:  x . . . x . . . x . . . x . . .
hat:   . . o . . . o . . . o . . . o .
snare: . . . . . . . . . . . . . . x? .
bass:  1 . . . . . . 1 . . 1 . . . . . | 1 . . . . . . 1 . . 4- . . . . .
pad:   chords i7 i7 iv7 i7 hits . . . . . . x . . . . . . . x? .
air:   0.3

pad.cutoff 0.36
pad.decay 0.28
pad.delay 0.75
pad.reverb 0.6
pad.gain 0.5
hat.gain 0.2
hat.decay 0.15
snare.gain 0.3
snare.reverb 0.6
bass.cutoff 0.15
`,
  },
  {
    id: 'acid',
    family: 'techno',
    name: '애시드 테크노',
    en: 'Acid Techno',
    title: '형광펜이 녹는다',
    titleEn: 'Melting Highlighter',
    desc: '꿈틀거리며 미끄러지는 베이스 한 줄',
    tempo: 134,
    code: `// 애시드 테크노: 미끄러지며 찌르는 베이스가 16마디에 걸쳐 열리고 닫혀요
tempo 134
scale a minor

kick:  X . . . X . . . X . . . X . . .
clap:  . . . . x . . . . . . . x . . x?
hat:   x x o x x x o x x x o x x x o X
ride:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . x . . . x . . . x . . . x . | . . x . . . x . . . x . . . x .
bass:  1+ 1+> 1++! . 1+ . 3+> 1+! . 1+ 1 1+> 7! 1+ . 1+ | 1+ 1+> 1++! . 1+ . 3+> 4+! . 3+> 1+ 1 7!> 1+ 5> 7
perc:  . . . x . . x . . . . x . . . .

kick.decay 0.4
kick.drive 0.25
hat.gain 0.2
ride.gain 0.3
clap.gain 0.36
clap.reverb 0.3
perc.gain 0.28
perc.delay 0.35
bass.wave acid
bass.cutoff 0.22
bass.reso 0.78
bass.env 0.52
bass.decay 0.35
bass.drive 0.35
bass.sweep 16
bass.delay 0.16
bass.pump 0.3
`,
  },
  {
    id: 'minimal',
    family: 'techno',
    name: '미니멀 테크노',
    en: 'Minimal Techno',
    title: '냉장고의 혼잣말',
    titleEn: 'The Fridge Is Humming',
    desc: '적은 소리로 서로 어긋나며 도는 리듬',
    tempo: 126,
    code: `// 미니멀 테크노: 7칸, 13칸짜리 줄이 마디와 어긋나게 돌아서 조금씩 달라져요
tempo 126
scale d minor
swing 0.08

kick:  x . . . x . . . x . . . x . . .
snare: . . x? . . . . x . . x? . . . . .
clap:  . . . . . . . . . . . . x . . .
hat:   . . x . . . x . . . x . . x x .
perc:  x . . x . . .
bass:  . . 1 . . . . 1 . . . . 1 . . . | . . 1 . . . . 1 . . 3 . . . 1 .
pad:   chords i7 i7 iv7 i7 hits . . . . . . . . . . x . . . . .
pluck: 5 . . . . 8 . . . 7 . . .

kick.decay 0.3
snare.decay 0
snare.gain 0.46
snare.cutoff 0.9
clap.decay 0.15
clap.gain 0.46
hat.decay 0.1
hat.gain 0.36
perc.poly on
perc.gain 0.5
perc.delay 0.2
bass.wave square
bass.cutoff 0.3
bass.gain 0.72
bass.decay 0.15
pad.cutoff 0.34
pad.decay 0.16
pad.delay 0.5
pad.gain 0.56
pad.reverb 0.35
pluck.poly on
pluck.wave bell
pluck.decay 0.1
pluck.cutoff 0.2
pluck.gain 0.24
pluck.delay 0.45
`,
  },
  {
    id: 'melodic',
    family: 'techno',
    name: '멜로딕 테크노',
    en: 'Melodic Techno',
    title: '관제탑의 야근',
    titleEn: 'Control Tower Overtime',
    desc: '킥에 맞춰 숨 쉬는 화음과 긴 아르페지오',
    tempo: 123,
    code: `// 멜로딕 테크노: 킥에 맞춰 숨 쉬는 화음, 8마디에 걸쳐 열리고 닫히는 아르페지오
tempo 123
scale f# minor

kick:  x . . . x . . . x . . . x . . .
clap:  . . . . x . . . . . . . x . . .
hat:   . . o . . . o . . . o . . . o x?
perc:  . . . . . . x . . . . . . x . .
bass:  . . 1 1 . . 1 1 . . 1 1 . . 1 1+ | . . 1 1 . . 1 1 . . 1 1 . . 1 5- | . . 6- 6- . . 6- 6- . . 6- 6- . . 6- 6 | . . 6- 6- . . 6- 6- . . 6- 6- . . 6- 3 | . . 3 3 . . 3 3 . . 3 3 . . 3 3+ | . . 3 3 . . 3 3 . . 3 3 . . 3 5 | . . 7- 7- . . 7- 7- . . 7- 7- . . 7- 7 | . . 7- 7- . . 7- 7- . . 7- 7- . . 7- 5-
pad:   chords i VI III VII every 2
pluck: 1 5 8 5 3+ 8 5 8 1 5 8 5 2+ 8 5 8 | 1 5 8 5 3+ 8 5 8 5+> 3+ 2+ 8 7> 8 5 3 | 1 6 8 6 3+ 8 6 8 1 6 8 6 2+ 8 6 8 | 1 6 8 6 3+ 8 6 8 5+> 3+ 2+ 8 7> 8 6 3 | 3 5 7 5 3+ 7 5 7 3 5 7 5 2+ 7 5 7 | 3 5 7 5 3+ 7 5 7 5+> 3+ 2+ 7 7> 5 3 2 | 2 4 7 4 2+ 7 4 7 2 4 7 4 2+ 7 4 7 | 2 4 7 4 4+> 2+ 7 4 5+> 4+ 2+ 7 4 5 7 8
air:   0.25

clap.gain 0.32
clap.reverb 0.5
hat.gain 0.2
perc.wave tom
perc.gain 0.26
perc.reverb 0.5
bass.wave reese
bass.cutoff 0.26
bass.decay 0.25
bass.pump 0.5
pad.cutoff 0.42
pad.gain 0.6
pad.reverb 0.6
pad.pump 0.85
pluck.wave saw
pluck.cutoff 0.3
pluck.env 0.45
pluck.reso 0.35
pluck.decay 0.3
pluck.sweep 8
pluck.pump 0.4
pluck.delay 0.45
pluck.reverb 0.35
pluck.gain 0.42
`,
  },
  {
    id: 'hardtechno',
    family: 'techno',
    name: '하드 테크노',
    en: 'Hard Techno',
    title: '계단 세 칸씩',
    titleEn: 'Stairs, Three by Three',
    desc: '찌그러뜨린 킥과 그 뒤로 구르는 저음',
    tempo: 150,
    code: `// 하드 테크노: 찌그러뜨린 킥, 그 뒤를 메우는 구르는 저음
tempo 150
scale f phrygian

kick:  X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . x x
clap:  . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . x
hat:   . . O . . . O . . . O . . . O .
ride:  x . x . x . x . x . x . x . x .
perc:  . . . x . . . . . . x . . . . . | . . . x . . . . . . x . . x . x
pad:   chords i i II i hits x . . x . . . . . . x . . . . . | . . . . . . . . . . . . . . . .
pluck: . . 1 1 . . 1 1 . . 1 1 . . 2> 1 | . . 1 1 . . 1 1 . . 1 1 . . 3> 2

kick.cutoff 0.7
kick.decay 0.5
kick.drive 0.6
kick.rumble 0.55
clap.drive 0.4
clap.gain 0.23
hat.gain 0.24
hat.drive 0.2
ride.gain 0.25
perc.wave tom
perc.gain 0.34
perc.drive 0.3
pad.cutoff 0.4
pad.decay 0.3
pad.drive 0.35
pad.gain 0.34
pad.delay 0.3
pad.pump 0.6
pluck.wave saw
pluck.cutoff 0.3
pluck.reso 0.45
pluck.decay 0.12
pluck.drive 0.45
pluck.gain 0.26
pluck.pump 0.6
pluck.sweep 16
`,
  },
  {
    id: 'industrial',
    family: 'techno',
    name: '인더스트리얼 테크노',
    en: 'Industrial Techno',
    title: '프레스 3호기',
    titleEn: 'Press No. 3',
    desc: '공장처럼 부딪히는 금속과 부서진 킥',
    tempo: 142,
    code: `// 인더스트리얼 테크노: 부서진 킥, 부딪히는 금속, 불안한 로크리안 음계
tempo 142
scale e locrian

kick:  X . . . X . . X . . X . X . . . | X . . . X . . X . . X . X . x .
snare: . . . . X . . . . . . . X . . . | . . . . X . . . . . x? . X . . x
hat:   x x . x x x . x x x . x x x . X
perc:  X . . x . . x . . . x . x . . x | . . x . . x . . X . . x . . x .
ride:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | o . . . . . . . . . . . . . . .
bass:  . . 1+ 1+ . 1 . . 1+ 1+ . . . . 2+> 1+ | . . 1+ 1+ . 1 . . 1+ 1+ . . . 5> 2+ 1+
pad:   chords i II i v every 2
pluck: . . . . . . 5+ . . . . . . . . . | . . . . . . . . . . . . . . 2+> 1+

kick.cutoff 0.65
kick.decay 0.45
kick.drive 0.7
kick.rumble 0.3
snare.drive 0.5
snare.gain 0.36
snare.reverb 0.45
hat.gain 0.2
hat.drive 0.45
perc.wave metal
perc.gain 0.34
perc.drive 0.4
perc.reverb 0.35
perc.vary 0.2
ride.gain 0.26
ride.decay 1
ride.reverb 0.5
bass.wave reese
bass.cutoff 0.34
bass.reso 0.35
bass.drive 0.55
bass.gain 0.4
bass.pump 0.4
pad.cutoff 0.28
pad.reso 0.4
pad.drive 0.3
pad.gain 0.3
pad.pump 0.7
pad.sweep 8
pluck.wave bell
pluck.drive 0.3
pluck.gain 0.18
pluck.delay 0.5
pluck.reverb 0.6
`,
  },
  {
    id: 'detroit',
    family: 'techno',
    name: '디트로이트 테크노',
    en: 'Detroit Techno',
    title: '야간조 퇴근길',
    titleEn: 'Night Shift Clocks Out',
    desc: '현악 패드 위로 엇박 화음을 던지는 따뜻한 기계',
    tempo: 128,
    code: `// 디트로이트 테크노: 길게 깔린 현악 위로 짧은 화음이 엇박으로 튀고, 5마디부터 심벌이 열려요
tempo 128
scale bb minor
swing 0.08

kick:  X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . x X . x .
clap:  . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . , | . . . . x . . . . . . . x . . . | . . . . x . . , . . , . x . . x
hat:   x , O , x , O x x , O , x x O ,
ride:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | x . X . x . X . x . X . x . X , | x . X . x . X . x . X . x . X , | x . X . x . X . x . X . x . X , | x . X . x . X . x . X . x . . .
perc:  . . . x . . x . . . . x . . . . | . . . x . . x . . x . x . . , .
bass:  1 . . 1 . . 1+ . . 1 . 7- . 1 . . | 1 . . 1 . . 1+ . . 1 . 3 . . 5- 7- | 4 . . 4 . . 8 . . 4 . 3 . 4 . . | 4 . . 4 . . 8 . . 4 . 6 . . 5 4 | 6- . . 6- . . 6 . . 6- . 5- . 6- . . | 6- . . 6- . . 6 . . 6- . 1 . . 3 1 | 5- . . 5- . . 5 . . 5- . 4 . 5- . . | 5- . . 5- . . 5 . . 7- . . 5- . 6- 7-
pad:   chords i7 iv7 VI7 v7 every 2
pluck: . . 5 . . 5 . . 3 . . 4 . 5 . . | . . 5 . . 5 . . 3 . . 1 . . . . | . . 6 . . 6 . . 4 . . 5 . 6 . . | . . 6 . . 6 . . 8 . . 6 . . . . | . . 8 . . 8 . . 6 . . 7 . 8 . . | . . 8 . . 8 . . 10 . . 8 . . . . | . . 7 . . 7 . . 5 . . 6 . 7 . . | . . 7 . . 7 . . 9 . 8 . 7 . 5 .

kick.decay 0.45
kick.drive 0.12
clap.gain 0.5
clap.reverb 0.3
hat.gain 0.28
ride.gain 0.26
perc.gain 0.38
bass.wave square
bass.cutoff 0.3
bass.decay 0.22
bass.gain 0.58
bass.pump 0.25
pad.wave strings
pad.cutoff 0.5
pad.gain 0.5
pad.reverb 0.65
pad.pump 0.35
pluck.wave stab
pluck.cutoff 0.45
pluck.decay 0.28
pluck.env 0.55
pluck.delay 0.42
pluck.reverb 0.35
pluck.gain 0.62
`,
  },
  {
    id: 'peaktime',
    family: 'techno',
    name: '피크타임 테크노',
    en: 'Peak-time Techno',
    title: '천장이 내려온다',
    titleEn: 'The Ceiling Gets Lower',
    desc: '두 마디마다 한 칸씩 내려앉는 큰 신스',
    tempo: 134,
    code: `// 피크타임 테크노: 맨 윗음이 두 마디마다 한 칸씩 내려오다가, 8마디 끝에서 킥이 빠지고 다시 떨어져요
tempo 134
scale f minor

kick:  X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . x | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . . . . . . . . .
snare: . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | , . . . , . . . , . . . , . . . | , . , . , . , . , . , . , . , . x . x . x . x . x x x x X X X X
clap:  . . . . x . . . . . . . x . . .
hat:   x , O , x , O , x , O , x , O x
ride:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | x . x . x . x . x . x . x . x . | x . x . x . x . x . x . x . x . | x . x . x . x . x . x . x . x . | x . x . x . x . . . . . . . . .
bass:  . . 1 . . 1 . 1 . . 1 . . 1 . 1 | . . 1 . . 1 . 1 . . 1 . . 1 7- 1 | . . 1 . . 1 . 1 . . 1 . . 1 . 1 | . . 1 . . 1 . 1 . . 1 . . 1 3 4 | . . 1 . . 1 . 1 . . 1 . . 1 . 1 | . . 1 . . 1 . 1 . . 1 . . 1 7- 1 | . . 1 . . 1 . 1 . . 1 . . 1 . 1 | . . 1 . . 1 . 1 . . . . . . . .
pad:   chords i VII VI v every 2 hits X . . . . . . . . . . . . . . . | . . . . . . . . . . x . . x . .
pluck: 8 . . 8 . . 8 . 1 . . 8 . . 8 1 | 8 . . 8 . . 8 . 1 . 3 5 . 8 . 5 | 7 . . 7 . . 7 . 2 . . 7 . . 7 2 | 7 . . 7 . . 7 . 2 . 4 7 . 9 . 7 | 6 . . 6 . . 6 . 1 . . 6 . . 6 1 | 6 . . 6 . . 6 . 1 . 3 6 . 8 . 6 | 5 . . 5 . . 5 . 2 . . 5 . . 5 2 | 5 . . 5 . . 5> ~ 9 ~ ~ ~ ~ ~ ~ ~

kick.cutoff 0.55
kick.decay 0.45
kick.drive 0.35
kick.rumble 0.4
snare.gain 0.34
snare.reverb 0.3
clap.gain 0.55
clap.reverb 0.3
hat.gain 0.3
ride.gain 0.3
bass.wave saw
bass.cutoff 0.28
bass.decay 0.2
bass.drive 0.25
bass.gain 0.58
bass.pump 0.5
pad.wave super
pad.cutoff 0.5
pad.decay 0.4
pad.gain 0.58
pad.delay 0.3
pad.reverb 0.6
pad.pump 0.6
pluck.wave saw
pluck.cutoff 0.36
pluck.reso 0.35
pluck.env 0.55
pluck.decay 0.28
pluck.drive 0.3
pluck.sweep 8
pluck.delay 0.35
pluck.pump 0.5
pluck.gain 0.56
`,
  },
  {
    id: 'hypnotic',
    family: 'techno',
    name: '최면 테크노',
    en: 'Hypnotic Techno',
    title: '끝없는 터널등',
    titleEn: 'Counting Tunnel Lights',
    desc: '길이가 서로 다른 줄이 겹쳐 도는 낮은 소리의 터널',
    tempo: 130,
    code: `// 최면 테크노: 11칸, 5칸, 3마디짜리 줄이 서로 어긋나며 돌고, 림은 마디마다 하나, 둘, 셋, 넷을 세요
tempo 130
scale g minor
swing 0.05

kick:  X . . . x . . . X . . . x . . .
snare: . . . . . . . . . . . . . . . , | . . . . . . . . . . . . , . . , | . . . . . . . . . , . . , . . , | . . . . . . , . . , . . , . . ,
hat:   , , x , , , x , , , x , , , x ,
perc:  x . . , .
bass:  . 1 . 1 . . 1 . . 1 . 1 . . 1 . | . 1 . 1 . . 1 . . 1 . 1 . . 1 1 | . 1 . 1 . . 1 . . 1 . 3 . . 1 7-
pad:   chords i every 8
pluck: 1 . . 5 . . 1 . 3 . .

kick.decay 0.5
kick.cutoff 0.45
kick.rumble 0.25
snare.wave dusty
snare.gain 0.65
snare.delay 0.45
snare.reverb 0.4
hat.wave tight
hat.gain 0.5
hat.reverb 0.15
perc.wave tom
perc.cutoff 0.35
perc.decay 0.3
perc.poly on
perc.gain 0.36
perc.delay 0.25
perc.reverb 0.35
bass.cutoff 0.25
bass.decay 0.15
bass.gain 0.58
bass.pump 0.4
pad.cutoff 0.22
pad.reso 0.3
pad.gain 0.5
pad.sweep 16
pad.pump 0.5
pad.reverb 0.8
pluck.poly on
pluck.wave bell
pluck.cutoff 0.38
pluck.decay 0.25
pluck.delay 0.55
pluck.reverb 0.5
pluck.sweep 16
pluck.gain 0.52
kick.drive 0.1
hat.decay 0.4
`,
  },
  {
    id: 'schranz',
    family: 'techno',
    name: '슈란츠',
    en: 'Schranz',
    title: '나사 풀린 놀이기구',
    titleEn: 'Runaway Fairground Ride',
    desc: '찌그러진 고리가 쉬지 않고 도는 아주 빠른 테크노',
    tempo: 155,
    code: `// 슈란츠: 찌그러진 쇳소리 고리가 쉬지 않고 돌다가, 네 번째 마디마다 놀이기구처럼 셋씩 헛돌아요
tempo 155
scale e phrygian

kick:  X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . x . X x X x
snare: . . . . x . . , . , . . x . . , | . . . . x . . , . , . . x . x ,
hat:   x x O x x x O x x x O x x x O x
ride:  X . x . X . x . X . x . X . x .
perc:  x . x x . x x . x . x x . x x . | x . x x . x x . x x . x . x x x
bass:  . . 1 . . . 1 . . . 1 . . . 1 . | . . 1 . . . 1 . . . 1 . . . 2 .
pad:   chords i every 4 hits . . x . . . x . . . x . . . x .
pluck: 8 . 5 8 . 5 8 . 8 . 5 8 . 5 9 . | 8 . 5 8 . 5 8 . 8 . 5 8 . 5 9 . | 8 . 5 8 . 5 8 . 8 . 5 8 . 5 9 . | 8 5 1 9 5 1 8 5 1 9 5 1 10 8 5 9 8 5 8 5 1 5 1 1

kick.cutoff 0.6
kick.decay 0.35
kick.drive 0.75
kick.rumble 0.3
snare.drive 0.5
snare.gain 0.32
snare.reverb 0.12
hat.gain 0.24
hat.drive 0.5
hat.pump 0.3
ride.gain 0.26
ride.drive 0.3
ride.pump 0.4
perc.wave metal
perc.cutoff 0.6
perc.decay 0.15
perc.drive 0.6
perc.gain 0.34
perc.pump 0.5
bass.wave reese
bass.cutoff 0.3
bass.decay 0.15
bass.drive 0.5
bass.gain 0.5
bass.pump 0.5
pad.cutoff 0.4
pad.decay 0.12
pad.drive 0.5
pad.reverb 0.2
pad.gain 0.3
pluck.wave stab
pluck.cutoff 0.42
pluck.reso 0.35
pluck.decay 0.12
pluck.drive 0.55
pluck.delay 0.1
pluck.reverb 0.15
pluck.pump 0.55
pluck.sweep 8
pluck.gain 0.36
kick.gain 0.85
`,
  },
  {
    id: 'hardgroove',
    family: 'techno',
    name: '하드그루브',
    en: 'Hardgroove',
    title: '땀 맺힌 벽',
    titleEn: 'Sweat on the Walls',
    desc: '손북과 짧은 오르간이 밀고 당기는 몸 쓰는 테크노',
    tempo: 138,
    code: `// 하드그루브: 손북이 네 마디 동안 말을 주고받고, 짧은 오르간 화음이 그 사이를 찔러요
tempo 138
scale g dorian
swing 0.14

kick:  X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . x X . . .
snare: . , . . . . . , . , . . . . , . | . , . . . . . , . , . . . , x .
clap:  . . . . x . . . . . . . x . . .
hat:   x , O x , x O , x , O x , x O x
ride:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . X . . . X . . . X . . . X . | . . X . . . X . . . X . . . X . | . . X . . . X . . . X . . . X . | . . X . . . X . . . X . X . X x
perc:  x , . x , . X , . x , x . X , . | x , . x , . X , x , . x . X x , | x , . x , . X , . x , x . X , . | X x , x . x X , x x , x X . X x
bass:  . . 1 . . 1 . . 8 . . 1 . . 7- . | . . 1 . . 1 . . 8 . 7 . 5 . 7- . | . . 1 . . 1 . . 8 . . 1 . . 7- . | . . 1 . . 1 . 3 . 4 . 5 . 7 8 .
pad:   chords i7 i7 i7 IV7 hits . . . x . . x . . . . . . x . . | . . . x . . x . . . x . . . . .
pluck: . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . 8 . 10 8 . 11 . 10 . 8 . . . . | . . . . . . . . . . . . . . . . | . . 8 . . . . . . . . . . . 7 8 | . . . . . . . . . . . . . . . . | . . 8 . 10 8 . 13 . 11 . 10 . 8 11 .

kick.cutoff 0.52
kick.decay 0.4
kick.drive 0.3
snare.wave dusty
snare.gain 0.5
clap.gain 0.42
clap.reverb 0.15
clap.decay 0.3
hat.gain 0.28
ride.gain 0.26
perc.wave conga
perc.gain 0.6
perc.drive 0.15
perc.reverb 0.2
bass.cutoff 0.36
bass.decay 0.2
bass.drive 0.2
bass.gain 0.66
bass.pump 0.3
pad.wave organ
pad.cutoff 0.5
pad.decay 0.15
pad.reverb 0.25
pad.delay 0.2
pad.sweep 8
pad.gain 0.55
pluck.wave keys
pluck.cutoff 0.6
pluck.decay 0.25
pluck.delay 0.3
pluck.gain 0.45
`,
  },
  {
    id: 'ebm',
    family: 'techno',
    name: 'EBM',
    en: 'EBM',
    title: '가죽 장갑 한 짝',
    titleEn: 'One Leather Glove',
    desc: '딱딱한 드럼과 군더더기 없이 달리는 기계 베이스',
    tempo: 118,
    code: `// EBM: 흔들림 없이 달리는 16분 기계 베이스, 마른 드럼, 손뼉은 네 마디에 딱 두 번
tempo 118
scale c phrygian

kick:  X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . X . X . . .
snare: . . . . X . . . . . . . X . . . | . . . . X . . . . . . . X . . . | . . . . X . . . . . . . X . . . | . . . . X . . . . . . . X . x x
clap:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . X X
hat:   x . x . x . x . x . x . x . x x
perc:  . . . . . . . . . . x . . . . . | . . . . . . . . . . x . . x . .
bass:  1 1 1+ 1 1 1 1+ 1 1 1 1+ 1 1 3 1 7- | 1 1 1+ 1 1 1 1+ 1 1 1 1+ 1 4 3 2 1 | 1 1 1+ 1 1 1 1+ 1 1 1 1+ 1 1 3 1 7- | 1 1 1+ 1 1 1 1+ 1 5 5 4 4 3 3 2 2 | 2 2 2+ 2 2 2 2+ 2 2 2 2+ 2 2 4 2 1 | 2 2 2+ 2 2 2 2+ 2 2 2 2+ 2 4 4 2 2 | 1 1 1+ 1 1 1 1+ 1 1 1 1+ 1 1 3 1 7- | 1 . 1+ . 1 . 1+ . 7- . 7 . 1 . . .
pad:   chords i i II i every 2 hits . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ . . | x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ . . | x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ . . | x ~ ~ ~ ~ ~ . . . . . . . . . .
pluck: . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | 5 . . 5 . . 3 . . . . . . . . . | 5 . . 5 . . 6 . 5 . 3 . 1 . . . | 6 . . 6 . . 4 . . . . . . . . . | 6 . . 6 . . 9 . 6 . 4 . 2 . . . | 5 . . 5 . . 3 . . . . . . . . . | 8 . . 8 . . 7 . 5 . 3 . 1 . . .

kick.cutoff 0.6
kick.decay 0.25
kick.drive 0.25
snare.wave fat
snare.decay 0.3
snare.gain 0.5
snare.reverb 0.25
clap.gain 0.5
clap.reverb 0.1
hat.gain 0.5
hat.decay 0.22
hat.reverb 0
perc.wave metal
perc.gain 0.44
perc.reverb 0.35
bass.wave saw
bass.cutoff 0.4
bass.reso 0.25
bass.decay 0.25
bass.drive 0.4
bass.gain 0.54
pad.wave choir
pad.cutoff 0.5
pad.gain 0.62
pad.reverb 0.6
pluck.wave saw
pluck.cutoff 0.4
pluck.decay 0.2
pluck.drive 0.3
pluck.delay 0.25
pluck.reverb 0.2
pluck.gain 0.5
`,
  },
];

/** how "roll a new song" writes each genre of this family; the key is the id of the song above */
export const RECIPES: Record<string, Recipe> = {
  techno: {
    tempo: [128, 136], scales: ['phrygian', 'minor', 'harmonic'], swing: [0, 0.04],
    kick: ['X . . . x . . . x . . . x . . .', 'X . . . x . . . x . . . x . x? .'],
    clap: ['. . . . x . . . . . . . x . . .', '. . . . . . . . . . . . x . . x?'],
    hat: ['x x o x x x o x x x o x x x o X', '. . o . . . o . . . o x . . o .', 'x . o x . x o . x . o x . x o x?'],
    prog: { minor: ['i', 'i VI', 'i i iv i', 'i7 i7 VII7 i7'], major: ['I7 vi7 ii7 V7', 'I V vi IV', 'IV7 iii7 vi7 I7', 'I7 iii7 IV7 V7'] }, hits: [null, '. . . x . . . . . . x . . . . .'], every: [2, 4],
    pluck: ['melody', 'arp random 16', 'arp up 12 x2'], air: [0.1], set: ['hat.gain 0.24', 'bass.cutoff 0.28', 'bass.decay 0.14', 'pluck.wave bell', 'pluck.delay 0.5', 'pluck.gain 0.26', 'pad.cutoff 0.25', 'pad.gain 0.34', 'pad.reverb 0.7', 'hat.fill 8'],
    bass: ['. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1', '. . 1 . . . 1 . . . 1 . . . 1 1', '1 . 1 1 . 1 . 1 1 . 1 . . 1 1 .'],
  },
  acid: {
    tempo: [128, 138], scales: ['minor', 'phrygian', 'dorian'], swing: [0, 0.04],
    kick: ['X . . . X . . . X . . . X . . .', 'X . . . X . . . X . . . X . . x?'],
    clap: ['. . . . x . . . . . . . x . . .', '. . . . x . . . . . . . x . . x?'],
    hat: ['. . o . . . o . . . o . . . o .', 'x x o x x x o x x x o x x x o X', 'x . o x . x o . x . o x . x o x?'],
    perc: ['', '. . . x . . x . . . . x . . . .', '. . x . . x . . . . x . . x . .'],
    prog: { minor: ['i'], major: ['I'] }, hits: [null, '. . . x . . . . . . . . . . . .'], every: [4],
    pluck: [''], air: [0],
    set: ['kick.drive 0.25', 'hat.gain 0.2', 'clap.gain 0.36', 'perc.gain 0.28', 'perc.delay 0.35', 'pad.cutoff 0.2', 'pad.gain 0.2', 'pad.pump 0.7', 'pad.delay 0.3', 'bass.wave acid', 'bass.pump 0.3', 'bass.delay 0.15'],
    pick: [['bass.cutoff 0.16', 'bass.cutoff 0.22', 'bass.cutoff 0.28'], ['bass.reso 0.65', 'bass.reso 0.75', 'bass.reso 0.82'], ['bass.env 0.4', 'bass.env 0.5', 'bass.env 0.6'], ['bass.decay 0.2', 'bass.decay 0.35', 'bass.decay 0.5'], ['bass.drive 0.2', 'bass.drive 0.35', 'bass.drive 0.5'], ['bass.sweep 8', 'bass.sweep 16']],
    bass: ['acid'],
  },
  minimal: {
    tempo: [124, 128], scales: ['minor', 'dorian'], swing: [0.04, 0.08, 0.12],
    kick: ['x . . . x . . . x . . . x . . .'],
    snare: ['. . x? . . . . x . . x? . . . . .', '. . . . . . . x . . . . . x? . .'],
    clap: ['. . . . . . . . . . . . x . . .', '. . . . x . . . . . . . x . . .', ''],
    hat: ['. . x . . . x . . . x . . . x .', '. . x . . . x . . . x . . x x .', 'x? . x . . x? x . . . x . x? . x .'],
    perc: ['x . . x . . .', 'x . x . . x . . . .', '. x . . x', 'x . . . . x . . . x .'],
    prog: { minor: ['i7 i7 iv7 i7', 'i7', 'i7 VII7'], major: ['I7 vi7 ii7 V7', 'I V vi IV', 'IV7 iii7 vi7 I7', 'I7 iii7 IV7 V7'] }, hits: ['. . . . . . . . . . x . . . . .', '. . . x . . . . . . . . . . . .', '. . . . . . x . . . . . . . . .'], every: [1, 2],
    pluck: ['', '5 . . . . 8 . . . 7 . . .', '1 . . . 3 . . . .', '8 . . 5 . . . . . . 3'], air: [0, 0.1],
    set: ['perc.poly on', 'pluck.poly on', 'kick.decay 0.3', 'snare.decay 0', 'snare.gain 0.38', 'clap.decay 0.15', 'clap.gain 0.46', 'hat.decay 0.1', 'hat.gain 0.36', 'perc.delay 0.2', 'bass.cutoff 0.3', 'bass.gain 0.72', 'bass.decay 0.15', 'pad.cutoff 0.34', 'pad.decay 0.16', 'pad.delay 0.5', 'pad.gain 0.56', 'pluck.wave bell', 'pluck.decay 0.1', 'pluck.cutoff 0.2', 'pluck.gain 0.24', 'pluck.delay 0.45'],
    pick: [['perc.wave rim', 'perc.wave cowbell', 'perc.wave tom'], ['bass.wave square', 'bass.wave round']],
    bass: ['. . 1 . . . . 1 . . . . 1 . . .', '. . . 1 . . 1 . . . . . . . 1 .', '1 . . . . . 1 . . . . 1 . . . .'],
  },
  melodic: {
    tempo: [120, 126], scales: ['minor', 'minor', 'dorian', 'harmonic'], swing: [0],
    kick: ['x . . . x . . . x . . . x . . .'],
    clap: ['. . . . x . . . . . . . x . . .', ''],
    hat: ['. . o . . . o . . . o . . . o .', '. . o . . . o . . . o . . x o x?'],
    ride: ['', '', '. . x . . . x . . . x . . . x .'], perc: ['', '. . . . . . x . . . . . . x . .', '. . . x . . . . . . x . . . . .'],
    prog: { minor: ['i VI III VII', 'i iv VI v', 'VI VII i i', 'i III VII iv'], major: ['I7 vi7 ii7 V7', 'I V vi IV', 'IV7 iii7 vi7 I7', 'I7 iii7 IV7 V7'] }, hits: [null], every: [2],
    pluck: ['arp updown 16 x2', 'arp up 16 x2', 'arp up 12 x3', 'melody'], air: [0.2, 0.3],
    set: ['clap.gain 0.32', 'clap.reverb 0.5', 'hat.gain 0.2', 'ride.gain 0.2', 'perc.wave tom', 'perc.gain 0.26', 'perc.reverb 0.5', 'bass.wave reese', 'bass.cutoff 0.26', 'bass.decay 0.25', 'bass.pump 0.5', 'pad.cutoff 0.42', 'pad.gain 0.6', 'pad.reverb 0.6', 'pluck.wave saw', 'pluck.cutoff 0.3', 'pluck.reso 0.35', 'pluck.pump 0.4', 'pluck.delay 0.45', 'pluck.reverb 0.35', 'pluck.gain 0.42'],
    pick: [['pad.pump 0.7', 'pad.pump 0.85'], ['pluck.sweep 8', 'pluck.sweep 16'], ['pluck.decay 0.25', 'pluck.decay 0.4']],
    bass: ['. . 1 1 . . 1 1 . . 1 1 . . 1 1', '. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1', '. . 1 . . . 1 . . . 1 . . . 1 1+'],
  },
  hardtechno: {
    tempo: [145, 156], scales: ['phrygian', 'minor'], swing: [0],
    kick: ['X . . . X . . . X . . . X . . .', 'X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . x x'],
    clap: ['. . . . x . . . . . . . x . . .', '. . . . x . . . . . . . x . . x'],
    hat: ['. . O . . . O . . . O . . . O .', 'x . O . x . O . x . O . x . O .'],
    ride: ['x . x . x . x . x . x . x . x .', '. . x . . . x . . . x . . . x .', ''], perc: ['', '. . . x . . . . . . x . . . . .', '. . . . . . . . . . . . . x x x'],
    prog: { minor: ['i i II i', 'i', 'i i VII i'], major: ['I7 vi7 ii7 V7', 'I V vi IV', 'IV7 iii7 vi7 I7', 'I7 iii7 IV7 V7'] }, hits: ['x . . x . . . . . . x . . . . .', 'x . . . . . . . . . . . . . . .'], every: [2],
    pluck: ['. . 1 1 . . 1 1 . . 1 1 . . 2> 1', '. . 1 . . . 1 . . . 1 . . 3> 1 .', ''], air: [0],
    set: ['kick.cutoff 0.7', 'clap.drive 0.4', 'clap.gain 0.23', 'hat.gain 0.24', 'hat.drive 0.2', 'ride.gain 0.25', 'perc.wave tom', 'perc.gain 0.34', 'perc.drive 0.3', 'bass.gain 0.3', 'bass.cutoff 0.25', 'bass.pump 0.9', 'pad.cutoff 0.4', 'pad.decay 0.3', 'pad.drive 0.35', 'pad.gain 0.34', 'pad.delay 0.3', 'pad.pump 0.6', 'pluck.wave saw', 'pluck.cutoff 0.3', 'pluck.reso 0.45', 'pluck.decay 0.12', 'pluck.drive 0.45', 'pluck.gain 0.26', 'pluck.pump 0.6', 'pluck.sweep 16'],
    pick: [['kick.drive 0.5', 'kick.drive 0.6', 'kick.drive 0.7'], ['kick.rumble 0.45', 'kick.rumble 0.6']],
    bass: ['. . 1 . . . 1 . . . 1 . . . 1 .', '. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1'],
  },
  industrial: {
    tempo: [135, 150], scales: ['phrygian', 'locrian'], swing: [0],
    kick: ['X . . . X . . X . . X . X . . .', 'X . . X . . X . . . X . X . . .', 'X . . . X . . . X . . . X . x .'],
    snare: ['. . . . X . . . . . . . X . . .', '. . . . X . . . . . x? . X . . x', '. . . . . . . . . . . . X . . .'],
    hat: ['x x . x x x . x x x . x x x . X', 'x . x x . x x . x . x x . x x .'],
    perc: ['X . . x . . x . . . x . x . . x', 'x(7,16)', 'x(5,16,2)', 'X . . x . . X . . x . . X . x .'],
    prog: { minor: ['i II', 'i II i v', 'i'], major: ['I7 vi7 ii7 V7', 'I V vi IV', 'IV7 iii7 vi7 I7', 'I7 iii7 IV7 V7'] }, hits: [null], every: [2],
    pluck: ['', '. . . . . . 5+ . . . . . . . . .', '. . . . . . . . . . . . . . 2+> 1+'], air: [0, 0.1],
    set: ['kick.cutoff 0.65', 'snare.drive 0.5', 'snare.gain 0.36', 'snare.reverb 0.45', 'hat.gain 0.2', 'hat.drive 0.45', 'perc.wave metal', 'perc.gain 0.34', 'perc.drive 0.4', 'perc.reverb 0.35', 'perc.vary 0.2', 'bass.wave reese', 'bass.cutoff 0.34', 'bass.drive 0.55', 'bass.gain 0.4', 'bass.pump 0.4', 'pad.cutoff 0.28', 'pad.reso 0.4', 'pad.drive 0.3', 'pad.gain 0.3', 'pad.pump 0.7', 'pluck.wave bell', 'pluck.drive 0.3', 'pluck.gain 0.18', 'pluck.delay 0.5', 'pluck.reverb 0.6'],
    pick: [['kick.drive 0.6', 'kick.drive 0.75'], ['kick.rumble 0.2', 'kick.rumble 0.4'], ['perc.cutoff 0.35', 'perc.cutoff 0.5', 'perc.cutoff 0.65']],
    bass: ['. . 1 1 . 1 . . 1 1 . . . . 1 1', '. 1 . 1 . . 1 . 1 . . 1 . . 1 1'], uneasy: true,
  },
  detroit: {
    tempo: [124, 132], scales: ['minor', 'minor', 'dorian'], swing: [0.06, 0.08, 0.1],
    kick: ['X . . . X . . . X . . . X . . .', 'X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . x X . . .'],
    clap: ['. . . . x . . . . . . . x . . .', '. . . . x . . , . . , . x . . x'],
    hat: ['x , O , x , O x x , O , x x O ,', '. . O . . . O . . . O . . x O .', 'x x O , x , O x x x O , x , O x'],
    ride: ['', 'x . X . x . X . x . X . x . X ,', '. . x . . . x . . . x . . . x .'],
    perc: ['. . . x . . x . . . . x . . . .', '. . x . . x . . . . x . . x . .', 'x . . x . . x . . . . . x . . .'],
    prog: { minor: ['i7 iv7 VI7 v7', 'i7 VII7 VI7 VII7', 'i7 v7 VI7 iv7', 'VI7 v7 i7 i7'], major: ['I'] }, hits: [null], every: [2],
    pluck: ['melody'], air: [0],
    set: ['kick.decay 0.45', 'kick.drive 0.12', 'clap.gain 0.5', 'clap.reverb 0.3', 'hat.gain 0.28', 'ride.gain 0.26', 'perc.gain 0.38', 'bass.wave square', 'bass.cutoff 0.3', 'bass.decay 0.22', 'bass.gain 0.58', 'bass.pump 0.25', 'pad.cutoff 0.5', 'pad.gain 0.5', 'pad.reverb 0.65', 'pad.pump 0.35', 'pluck.wave stab', 'pluck.decay 0.28', 'pluck.env 0.55', 'pluck.delay 0.42', 'pluck.reverb 0.35', 'pluck.gain 0.62'],
    pick: [['perc.wave rim', 'perc.wave conga', 'perc.wave clave'], ['pad.wave strings', 'pad.wave saw'], ['pluck.cutoff 0.4', 'pluck.cutoff 0.5']],
    bass: ['1 . . 1 . . 1+ . . 1 . 5 . 1 . .', '1 . . 1 . . 1+ . . 1 . . 1+ . 5 .', '. . 1 1 . . 1+ . . 1 . 1 . . 5 1'],
  },
  peaktime: {
    tempo: [130, 138], scales: ['minor', 'minor', 'phrygian'], swing: [0],
    kick: ['X . . . X . . . X . . . X . . .', 'X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . . . . .'],
    snare: ['', '. . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | x . x . x . x . x x x x X X X X'],
    clap: ['. . . . x . . . . . . . x . . .'],
    hat: ['x , O , x , O , x , O , x , O x', '. . O . . . O . . . O . . . O .'],
    ride: ['', 'x . x . x . x . x . x . x . x .', '. . x . . . x . . . x . . . x .'],
    prog: { minor: ['i VII VI VII', 'i VI', 'i i VI VII', 'i'], major: ['I'] }, hits: [null, 'X . . . . . . . . . x . . x . .', 'X . . . . . . . . . . . . . . .'], every: [2],
    pluck: ['melody', 'arp updown 16 x2', 'arp up 12 x2'], air: [0],
    set: ['kick.cutoff 0.55', 'kick.decay 0.45', 'snare.gain 0.34', 'snare.reverb 0.3', 'clap.gain 0.55', 'clap.reverb 0.3', 'hat.gain 0.3', 'ride.gain 0.3', 'bass.wave saw', 'bass.cutoff 0.28', 'bass.decay 0.2', 'bass.drive 0.25', 'bass.gain 0.58', 'bass.pump 0.5', 'pad.wave super', 'pad.cutoff 0.5', 'pad.decay 0.4', 'pad.gain 0.58', 'pad.delay 0.3', 'pad.reverb 0.6', 'pad.pump 0.6', 'pluck.wave saw', 'pluck.cutoff 0.36', 'pluck.env 0.55', 'pluck.decay 0.28', 'pluck.drive 0.3', 'pluck.delay 0.35', 'pluck.pump 0.5', 'pluck.gain 0.56'],
    pick: [['kick.drive 0.3', 'kick.drive 0.4'], ['kick.rumble 0.3', 'kick.rumble 0.5'], ['pluck.sweep 8', 'pluck.sweep 16'], ['pluck.reso 0.25', 'pluck.reso 0.4']],
    bass: ['. . 1 . . 1 . 1 . . 1 . . 1 . 1', '. . 1 . . . 1 . . . 1 . . . 1 1+', '. 1 . 1 . 1 . 1 . 1 . 1 . 1 1 1+'],
  },
  hypnotic: {
    tempo: [126, 134], scales: ['minor', 'phrygian', 'dorian'], swing: [0, 0.05],
    kick: ['X . . . x . . . X . . . x . . .'],
    snare: ['. . . . . . . . . . . . . . . , | . . . . . . . . . . . . , . . , | . . . . . . . . . , . . , . . , | . . . . . . , . . , . . , . . ,', '. . . . . . . , . . . . . . . . | . . . . . . . . . . , . . . . .', ''],
    hat: [', , x , , , x , , , x , , , x ,', ', x , , x , , x , , x , , x , ,', '. , x , . , x , . , x , . , x x'],
    perc: ['x . . , .', 'x . , . . x .', 'x . . . , . x . .', 'x , .'],
    prog: { minor: ['i', 'i7'], major: ['I'] }, hits: [null], every: [8],
    pluck: ['1 . . 5 . . 1 . 3 . .', '8 . . . 5 . .', '1 . 5 . . . 3 . . 1 . . .', '5 . . . .', '1 . . 8 . 5 . . .'], air: [0, 0.15],
    set: ['kick.decay 0.5', 'kick.cutoff 0.45', 'kick.rumble 0.25', 'snare.wave dusty', 'snare.gain 0.65', 'snare.delay 0.45', 'snare.reverb 0.4', 'hat.wave tight', 'hat.gain 0.5', 'hat.reverb 0.15', 'perc.decay 0.3', 'perc.poly on', 'perc.gain 0.36', 'perc.delay 0.25', 'perc.reverb 0.35', 'bass.cutoff 0.25', 'bass.decay 0.15', 'bass.gain 0.58', 'bass.pump 0.4', 'pad.cutoff 0.22', 'pad.reso 0.3', 'pad.gain 0.5', 'pad.pump 0.5', 'pad.reverb 0.8', 'pluck.poly on', 'pluck.cutoff 0.38', 'pluck.decay 0.25', 'pluck.delay 0.55', 'pluck.reverb 0.5', 'pluck.sweep 16', 'pluck.gain 0.52', 'kick.drive 0.1', 'hat.decay 0.4'],
    pick: [['perc.wave tom', 'perc.wave conga', 'perc.wave rim'], ['perc.cutoff 0.3', 'perc.cutoff 0.45'], ['pluck.wave bell', 'pluck.wave keys', 'pluck.wave saw'], ['pad.sweep 8', 'pad.sweep 16']],
    bass: ['. 1 . 1 . . 1 . . 1 . 1 . . 1 .', '. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1', '. . 1 . . 1 . . 1 . . 1 . . 1 . | . . 1 . . 1 . . 1 . . 1 . 1 . 1', '. 1 . . 1 . 1 . . 1 . . 1 . 1 .'],
  },
  schranz: {
    tempo: [150, 160], scales: ['phrygian', 'minor'], swing: [0],
    kick: ['X . . . X . . . X . . . X . . .', 'X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . x . X x X x'],
    snare: ['. . . . x . . , . , . . x . . ,', '. . . . x . . . . . . . x . x ,'],
    hat: ['x x O x x x O x x x O x x x O x', 'x . O x x . O x x . O x x . O x'],
    ride: ['X . x . X . x . X . x . X . x .', '. . X . . . X . . . X . . . X .'],
    perc: ['x . x x . x x . x . x x . x x .', 'x(7,16)', 'x(11,16)', 'x x . x x . x x . x x . x x . x'],
    prog: { minor: ['i'], major: ['I'] }, hits: ['. . x . . . x . . . x . . . x .', 'x . . x . . x . . . . . . . . .', '. . . x . . . . . . . x . . . .'], every: [4],
    pluck: ['8 . 5 8 . 5 8 . 8 . 5 8 . 5 8 .', '1 1 . 1 1 . 8 . 1 1 . 1 1 . 5 .', '. 8 . 8 5 . 8 . . 8 . 8 5 . 8 . | . 8 . 8 5 . 8 . . 8 . 8 5 . 8 . | . 8 . 8 5 . 8 . . 8 . 8 5 . 8 . | 8 5 1 8 5 1 8 5 1 8 5 1 8 5 1 8 5 1 8 5 1 5 1 1', '8 . . 8 . . 5 . 8 . . 8 . . 10 .'], air: [0],
    set: ['kick.cutoff 0.6', 'kick.decay 0.35', 'kick.rumble 0.3', 'snare.drive 0.5', 'snare.gain 0.32', 'snare.reverb 0.12', 'hat.gain 0.24', 'hat.drive 0.5', 'hat.pump 0.3', 'ride.gain 0.26', 'ride.drive 0.3', 'ride.pump 0.4', 'perc.cutoff 0.6', 'perc.decay 0.15', 'perc.drive 0.6', 'perc.gain 0.34', 'perc.pump 0.5', 'bass.wave reese', 'bass.cutoff 0.3', 'bass.decay 0.15', 'bass.drive 0.5', 'bass.gain 0.5', 'bass.pump 0.5', 'pad.cutoff 0.4', 'pad.decay 0.12', 'pad.drive 0.5', 'pad.reverb 0.2', 'pad.gain 0.3', 'pluck.wave stab', 'pluck.cutoff 0.42', 'pluck.reso 0.35', 'pluck.decay 0.12', 'pluck.drive 0.55', 'pluck.delay 0.1', 'pluck.reverb 0.15', 'pluck.pump 0.55', 'pluck.gain 0.36', 'kick.gain 0.85'],
    pick: [['kick.drive 0.65', 'kick.drive 0.75', 'kick.drive 0.85'], ['perc.wave metal', 'perc.wave rim', 'perc.wave cowbell'], ['pluck.sweep 4', 'pluck.sweep 8'], ['pluck.rev 8', 'pluck.rev 4']],
    bass: ['. . 1 . . . 1 . . . 1 . . . 1 .', '. 1 1 . . 1 1 . . 1 1 . . 1 1 .'],
  },
  hardgroove: {
    tempo: [132, 142], scales: ['dorian', 'minor'], swing: [0.1, 0.14, 0.18],
    kick: ['X . . . X . . . X . . . X . . .', 'X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . x X . . .'],
    snare: ['. , . . . . . , . , . . . . , .', '. . , . . . . , . , . , . . . ,'],
    clap: ['. . . . x . . . . . . . x . . .'],
    hat: ['x , O x , x O , x , O x , x O x', '. x O , . x O x . x O , . x O x', '. . O , . . O , . . O , . x O ,'],
    ride: ['', '. . X . . . X . . . X . . . X .'],
    perc: ['x , . x , . X , . x , x . X , .', 'x , . x , . X , . x , x . X , . | x , . x , . X , x , . x . X x ,', 'X . , x . , x . X . , x x , x .', '. x , x X . , x . x , X . x x ,'],
    prog: { minor: ['i7', 'i7 IV7', 'i7 VII7', 'i7 i7 iv7 i7'], major: ['I'] }, hits: ['. . . x . . x . . . . . . x . .', '. . x . . x . . . . x . . . . .', 'x . . x . . . . . . . x . . . .'], every: [2],
    pluck: ['', '', 'melody'], air: [0],
    set: ['kick.cutoff 0.52', 'kick.decay 0.4', 'kick.drive 0.3', 'snare.wave dusty', 'snare.gain 0.5', 'clap.gain 0.42', 'clap.reverb 0.15', 'clap.decay 0.3', 'hat.gain 0.28', 'ride.gain 0.26', 'perc.wave conga', 'perc.gain 0.6', 'perc.reverb 0.2', 'bass.cutoff 0.36', 'bass.decay 0.2', 'bass.drive 0.2', 'bass.gain 0.66', 'bass.pump 0.3', 'pad.cutoff 0.5', 'pad.decay 0.15', 'pad.reverb 0.25', 'pad.delay 0.2', 'pad.sweep 8', 'pad.gain 0.55', 'pluck.wave keys', 'pluck.cutoff 0.6', 'pluck.decay 0.25', 'pluck.delay 0.3', 'pluck.gain 0.45'],
    pick: [['pad.wave organ', 'pad.wave fm', 'pad.wave saw'], ['perc.drive 0.1', 'perc.drive 0.25']],
    bass: ['. . 1 . . 1 . . 1+ . . 1 . . 5 .', '. 1 . 1 . . 1+ . . 1 . 1 . 5 . .', '. . 1 . . 1 . . 1+ . . 1 . . 5 . | . . 1 . . 1 . . 1+ . 1 . 5 . 1+ .'],
  },
  ebm: {
    tempo: [112, 124], scales: ['phrygian', 'minor'], swing: [0],
    kick: ['X . . . X . . . X . . . X . . .', 'X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . X . X . . .'],
    snare: ['. . . . X . . . . . . . X . . .', '. . . . X . . . . . . . X . . . | . . . . X . . . . . . . X . . . | . . . . X . . . . . . . X . . . | . . . . X . . . . . . . X . x x'],
    clap: ['', '. . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . X X'],
    hat: ['x . x . x . x . x . x . x . x x', '. . x . . . x . . . x . . . x .', ''],
    perc: ['. . . . . . . . . . x . . . . .', '. . . x . . . . . . x . . x . .', ''],
    prog: { minor: ['i i II i', 'i i VI VII', 'i VII VI i', 'i'], major: ['I'] }, hits: [null, 'x ~ ~ ~ ~ ~ ~ ~ . . . . . . . .', 'x . . . . . . . . . . . . . . .'], every: [2],
    pluck: ['', 'melody', 'melody'], air: [0],
    set: ['kick.cutoff 0.6', 'kick.decay 0.25', 'kick.drive 0.25', 'snare.wave fat', 'snare.decay 0.3', 'snare.gain 0.5', 'snare.reverb 0.25', 'clap.gain 0.5', 'clap.reverb 0.1', 'hat.gain 0.5', 'hat.decay 0.22', 'hat.reverb 0', 'perc.wave metal', 'perc.gain 0.44', 'perc.reverb 0.35', 'bass.wave saw', 'bass.reso 0.25', 'bass.decay 0.25', 'bass.gain 0.54', 'pad.cutoff 0.5', 'pad.gain 0.62', 'pad.reverb 0.6', 'pluck.wave saw', 'pluck.cutoff 0.4', 'pluck.decay 0.2', 'pluck.drive 0.3', 'pluck.delay 0.25', 'pluck.reverb 0.2', 'pluck.gain 0.5'],
    pick: [['bass.cutoff 0.35', 'bass.cutoff 0.45'], ['bass.drive 0.3', 'bass.drive 0.5'], ['pad.wave choir', 'pad.wave organ']],
    bass: ['1 1 1+ 1 1 1 1+ 1 1 1 1+ 1 1 5 1 1+', '1 . 1 1+ 1 . 1 1+ 1 . 1 1+ 1 . 5 1+', '1 1 . 1 1 1+ . 1 1 1 . 1 5 . 1+ .'],
  },
};
