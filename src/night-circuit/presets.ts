export interface Preset { id: string; name: string; en: string; desc: string; tempo: number; code: string }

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
];
