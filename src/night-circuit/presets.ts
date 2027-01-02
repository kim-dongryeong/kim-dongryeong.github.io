export interface Preset { id: string; name: string; en: string; desc: string; tempo: number; code: string; /** songs shown together under one label */ group?: 'techno' }

/** the code of a song, with its title in the chosen language */
export const presetCode = (p: Preset, en: boolean) => (en && p.en ? p.code.replace(/^\/\/.*/, `// ${p.en}`) : p.code);

export const PRESETS: Preset[] = [
  {
    id: 'deep',
    name: '딥 하우스',
    en: 'Deep House',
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
    id: 'dawn',
    name: '앰비언트 새벽',
    en: 'Ambient Dawn',
    desc: '리디안 화음 위로 번지는 종소리와 공기',
    tempo: 72,
    code: `// 앰비언트 새벽 — 리디안 음계, 느린 패드, 종소리
tempo 72
scale f lydian

pad:   chords I7 II I7 vii7 every 2
bass:  1 ~ ~ ~ | 1 ~ ~ ~ | 2 ~ ~ ~ | 2 ~ ~ ~ | 1 ~ ~ ~ | 1 ~ ~ ~ | 7- ~ ~ ~ | 7- ~ ~ ~
pluck: 5+ . . . . . . . . . . . 3+ . . . | . . . . 7 . . . . . . . . . 2+ . | . . 8 . . . . . . . . . . . . . | 6 . . . . . 5 . . . . . . . . .
hat:   . . . . . . x? . . . . . . . x? .
air:   0.85

pad.cutoff 0.32
pad.decay 0.9
pad.reverb 0.85
pad.gain 0.5
bass.cutoff 0.12
bass.gain 0.32
pluck.wave bell
pluck.delay 0.55
pluck.reverb 0.6
pluck.gain 0.3
hat.gain 0.12
hat.reverb 0.5
`,
  },
  {
    id: 'techno',
    group: 'techno',
    name: '테크노',
    en: 'Techno',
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
    id: 'lofi',
    name: '로파이',
    en: 'Lo-fi',
    desc: '스윙 붐뱁, 일렉트릭 피아노, 바이닐 노이즈',
    tempo: 82,
    code: `// 로파이 — 끈적한 스윙, FM 일렉트릭 피아노, 바이닐
tempo 82
scale eb major
swing 0.28
vinyl 0.55

kick:  x . . . . . . x . . x . . . . .
snare: . . . . x . . . . . . . x . . x?
hat:   x . x? . x . x . x . x? . x . x x?
pad:   chords ii7 V7 I7 vi7
bass:  2 ~ ~ . . . . 2 . . 2 ~ . . . . | 5- ~ ~ . . . . 5- . . 5- ~ . . 4- . | 1 ~ ~ . . . . 1 . . 1 ~ . . 7- . | 6- ~ ~ . . . . 6- . . 6- ~ . . 5- .
pluck: 5+ . . 3+ . . 2+ . . . . . . . . . | . . . . 4 . 5 . 6 . . . . . . . | 3+ . . 2+ . . 7 . . . . . 5 . . . | . . . . . . . . 3 . 2 . 1 . . .

pad.wave fm
pad.cutoff 0.4
pad.decay 0.55
pad.gain 0.5
pad.reverb 0.35
kick.decay 0.7
snare.decay 0.5
snare.reverb 0.3
hat.gain 0.2
hat.cutoff 0.2
bass.cutoff 0.2
pluck.cutoff 0.35
pluck.reverb 0.4
`,
  },
  {
    id: 'dub',
    group: 'techno',
    name: '덥 테크노',
    en: 'Dub Techno',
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
    id: 'synth',
    name: '신스웨이브',
    en: 'Synthwave',
    desc: '밤의 고속도로를 달리는 아르페지오',
    tempo: 104,
    code: `// 신스웨이브 — 밤의 고속도로, 쉬지 않는 아르페지오
tempo 104
scale a minor

kick:  x . . . x . . . x . . . x . . .
snare: . . . . X . . . . . . . X . . .
hat:   x . x . x . x . x . x . x . x o
bass:  1 . 1 . 1 . 1 . 1 . 1 . 1 . 1 1 | 6- . 6- . 6- . 6- . 6- . 6- . 6- . 6- 6- | 3 . 3 . 3 . 3 . 3 . 3 . 3 . 3 3 | 7- . 7- . 7- . 7- . 7- . 7- . 7- . 7- 7-
pad:   chords i VI III VII
pluck: arp updown 16 x2

snare.reverb 0.55
snare.decay 0.6
snare.fill 8
hat.gain 0.16
pad.cutoff 0.5
pad.reverb 0.6
pluck.cutoff 0.5
pluck.delay 0.45
pluck.gain 0.3
bass.cutoff 0.4
`,
  },
  {
    id: 'break',
    name: '브레이크비트',
    en: 'Breakbeat',
    desc: '부서진 드럼과 길게 미끄러지는 베이스',
    tempo: 140,
    code: `// 브레이크비트 — 부서진 드럼, 길게 눌린 베이스
tempo 140
scale d minor
swing 0.08

kick:  x . x . . . . . . . x . . x? . .
snare: . . . . X . . x? . x? . . X . . x?
hat:   x . x . x . o . x . x . x . o .
bass:  1 ~ ~ ~ ~ ~ . . . . 1 ~ ~ . . . | 1 ~ ~ ~ ~ ~ . . . . 3 ~ ~ . . . | 6- ~ ~ ~ ~ ~ . . . . 6- ~ ~ . . . | 6- ~ ~ ~ ~ ~ . . . . 7- ~ ~ . . .
pad:   chords i7 VI7 every 2
pluck: 5+ . . . . . 3+ . . . . . 2+ . . . | . . . . . . . . . . . . . . . . | 3+ . . . . . 1+ . . . . . 7 . . . | . . . . . . . . . . . . . . . .
air:   0.3

hat.gain 0.22
snare.vary 0.15
pad.cutoff 0.4
pad.reverb 0.7
bass.cutoff 0.22
bass.decay 0.6
pluck.delay 0.5
pluck.wave bell
pluck.gain 0.3
`,
  },
  {
    id: 'acid',
    group: 'techno',
    name: '애시드 테크노',
    en: 'Acid Techno',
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
    group: 'techno',
    name: '미니멀 테크노',
    en: 'Minimal Techno',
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
    group: 'techno',
    name: '멜로딕 테크노',
    en: 'Melodic Techno',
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
    group: 'techno',
    name: '하드 테크노',
    en: 'Hard Techno',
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
    group: 'techno',
    name: '인더스트리얼 테크노',
    en: 'Industrial Techno',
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
];
