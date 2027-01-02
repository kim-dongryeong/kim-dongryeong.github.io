import type { Preset, Recipe } from './types';

export const SONGS: Preset[] = [
  {
    id: 'lofi',
    family: 'hiphop',
    name: '로파이',
    en: 'Lo-fi',
    title: '창가의 식은 코코아',
    titleEn: 'Cold Cocoa, Warm Lamp',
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
    id: 'boombap',
    family: 'hiphop',
    name: '붐뱁',
    en: 'Boom Bap',
    title: '농구장 마지막 불',
    titleEn: 'Last Light, Back Court',
    desc: '툭툭 끊기는 피아노와 먼지 낀 드럼',
    tempo: 90,
    code: `// 붐뱁: 툭툭 끊기는 피아노 조각과 먼지 낀 드럼, 8마디째에 판을 뒤로 돌려요
tempo 90
scale d minor
swing 0.24
vinyl 0.35

kick:  X . . . . . . x . . x . . . . . | x . . x . . . . . x x . . . . . | X . . . . . . x . . x . . . . x | . . x . . . . x . . x . . . . . | X . . . . . . x . . x . . . . . | x . . x . . . . . x x . . . . . | X . . . . . . x . . x . . . . x | x . . . . . . . . . . . . . . .
snare: . . . . X . . , . , . . X . . . | . . . . X . . , . . . . X . . , | . . . . X . . , . , . . X . . . | . . . . X . . , . . . . X . , x | . . . . X . . , . , . . X . . . | . . . . X . . , . . . . X . . , | . . . . X . . , . , . . X . . . | . . . . X . . . . . . . . . , X
hat:   x . x . x . x . x . x , x . x . | x . x . x . x , x . x . x . o .
bass:  1 ~ . . . . . 1 . . 5- ~ 7- . . . | 6- ~ . . . . . 6- . . 1 ~ . . 5- . | 4- ~ . . . . . 4- . . 6- ~ 1 . . . | 5- ~ . . . . . 5- . . 7- ~ . . 2 .
pad:   chords i7 VI7 iv7 v7
pluck: 5 . 7 8 . . 10 . . 8 . 7 . . 5 . | 6 . 8 10 . . 12 . . 10 . 8 . . 6 . | 4 . 4 . 4 6 8 . . . . . 6 . 4 . | 5 . 5 . 5 7 9 . . . . . 7 . . . | 5 . 7 8 . . 10 . . 8 . 7 . . 5 . | 6 . 8 10 . . 12 . . 10 . 12 . . 13 . | 11 . 11 . 11 8 6 . . . . . 8 . 6 . | 5 . 5 . 5 7 9 . 7 . 5 . 4 . 2 .

kick.wave dusty
snare.wave dusty
snare.gain 0.62
hat.wave dusty
hat.gain 0.24
bass.cutoff 0.25
bass.gain 0.7
pad.wave organ
pad.gain 0.16
pad.cutoff 0.3
pad.reverb 0.25
pluck.wave piano
pluck.cutoff 0.42
pluck.decay 0.4
pluck.delay 0
pluck.reverb 0.14
pluck.gain 0.5
pluck.rev 8
`,
  },
  {
    id: 'trap',
    family: 'hiphop',
    name: '트랩',
    en: 'Trap',
    title: '엘리베이터 78층',
    titleEn: 'Elevator to 78',
    desc: '한 층씩 올라가는 종소리와 길게 우는 저음',
    tempo: 142,
    code: `// 트랩: 한 층씩 올라가는 종소리, 잘게 구르는 하이햇, 길게 우는 저음
tempo 142
scale f# harmonic

kick:  X . . . . . . . . . x . . . . . | X . . x . . . . . . . . . . x . | X . . . . . x . . . x . . . . . | X . . . . . . x . . . . . x . . | X . . . . . . . . . x . . . . . | X . . x . . . . . . . . . . x . | X . . . . . x . . . x . . . . . | X . . . . . . . . . . . . . . .
snare: . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . , x
clap:  . . . . . . . . x . . . . . . .
hat:   x . x . x . x . x . x x x . x . | x . . . x . . . x . . . x . . . x . . . x . . . x x x x x x , , | x . x x x . x . x . x . x . x x | x . . x . . x . . x . . x . . x x x x . . x x x
perc:  . . . . . . . . . . . . . . x . | . . . . . . x . . . . . . . . .
bass:  1 . . . . . . . . . 1 . . . . . | 1 . . 1 . . . . . . . . . . 3> 1 | 6 . . . . . 6 . . . 6 . . . . . | 6 . . . . . . 6> 1 . . . . 3 . . | 1 . . . . . . . . . 1 . . . . . | 1 . . 1 . . . . . . . . . . 1> 8 | 4 . . . . . 4 . . . 4 . . . . . | 5 . . . . . . . . . . . . . . .
pad:   chords i i VI VI i i iv V
pluck: 1 . . 3 . . 5 . . . 3 . 1 . . . | . . . . . . 5 . 3 . 2 . 1 . . . | 1 . . 3 . . 6 . . . 3 . 1 . . . | . . . . . . 5 . 6 . 3 . 1 . . . | 3 . . 5 . . 8 . . . 5 . 3 . . . | . . . . . . 8 . 5 . 3 . 5 . . . | 6 . . 8 . . 11 . . . 8 . 6 . . . | 7 . . 9 . . 12 . . . . . . . . .

kick.wave 808
kick.decay 0.3
snare.wave 808
snare.gain 0.6
clap.gain 0.42
clap.reverb 0.2
hat.wave tight
hat.gain 0.34
perc.wave clave
perc.gain 0.3
perc.reverb 0.3
bass.wave 808
bass.decay 0.6
bass.drive 0.2
bass.gain 0.72
pad.wave choir
pad.gain 0.3
pad.cutoff 0.3
pad.reverb 0.5
pad.pump 0.4
pluck.wave bell
pluck.cutoff 0.5
pluck.decay 0.4
pluck.delay 0.25
pluck.gain 0.42
`,
  },
  {
    id: 'drill',
    family: 'hiphop',
    name: '드릴',
    en: 'Drill',
    title: '골목 끝 발소리',
    titleEn: 'Footsteps, End of Block',
    desc: '미끄러지는 저음과 어긋나게 떨어지는 스네어',
    tempo: 142,
    code: `// 드릴: 위아래로 미끄러지는 저음, 세 칸씩 걷는 하이햇, 점점 다가오는 발소리
tempo 142
scale g minor

kick:  X . . . . . x . . . . x . . . . | . . X . . . . . x . . . . . x . | X . . . . . x . . . . x . . . . | . . X . . . . . x . . . . . . .
snare: . . . . . . . . X . . . . . . . | . . . . . . . . . . . . X . . .
hat:   X . . , . . x . X . . , . . x . | X . . , . . x . . , x x . . , . . x . . , x x X | X . . , . . x . X . . , . . x . | X . . , . . x . . , . . x x X , . . x . . , x X
perc:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | , . . . , . . . , . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | , . . . , . . . , . . . x . . . | x . . . x . . . X . . . . . . .
bass:  1 . . . . . 1 . . . . 1> 8 . 7 . | . . 1 . . . . . 7- . . . 1 . 3> 1 | 6 . . . . . 6 . . . . 6> 6- . 8 . | . . 6 . . . . . 3 . . . 6 . 8> 6 | 4 . . . . . 4 . . . . 4> 11 . 10 . | . . 4 . . . . . 6 . . . 4 . 6> 4 | 5 . . . . . 5 . . . . 5> 12 . 9 . | . . 5 . . 5> 4> 3> 2> 1 . . . . . .
pad:   chords i VI iv v every 2
pluck: 8 . 10 . 12 . . 10 . . 8 . . . . . | . . . . 12 . . 13 . . 12 . 10 . . . | 8 . 10 . 13 . . 10 . . 8 . . . . . | . . . . 13 . . 12 . . 10 . 8 . . . | 8 . 11 . 13 . . 11 . . 8 . . . . . | . . . . 13 . . 15 . . 13 . 11 . . . | 9 . 12 . 14 . . 12 . . 9 . . . . . | . . . . 14 . . . . . . . . . . .

kick.wave punch
kick.gain 0.9
snare.wave 808
snare.gain 0.6
snare.reverb 0.25
hat.wave tight
hat.gain 0.36
perc.wave rim
perc.cutoff 0.25
perc.gain 0.7
perc.reverb 0.55
bass.wave 808
bass.decay 0.45
bass.drive 0.35
bass.gain 0.62
pad.wave strings
pad.gain 0.34
pad.cutoff 0.35
pad.pump 0.3
pluck.wave piano
pluck.cutoff 0.5
pluck.decay 0.3
pluck.delay 0.2
pluck.reverb 0.35
pluck.gain 0.46
`,
  },
  {
    id: 'phonk',
    family: 'hiphop',
    name: '퐁크',
    en: 'Phonk',
    title: '지하 4층 타이어 연기',
    titleEn: 'Tire Smoke on B4',
    desc: '카우벨 가락과 찌그러진 저음',
    tempo: 132,
    code: `// 퐁크: 땡땡거리는 카우벨 가락, 찌그러진 저음, 지하 주차장의 울림
tempo 132
scale e minor
vinyl 0.25

kick:  X . . x . . X . . . X . . . . . | X . . x . . X . . . X . . x . . | X . . x . . X . . . X . . . . . | X . . x . . X . X . X . X . . .
clap:  . . . . X . . . . . . . X . . . | . . . . X . . . . . . . X . . x
hat:   x . x x x . x x x . x x x . o . | x . x x x . x x x . x x x x x x
perc:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . x . x . x . x x
bass:  1 . . 1 . . 1 . . . 1 . . . . . | 1 . . 1 . . 1 . . . 1 . . 3> 1 . | 6 . . 6 . . 6 . . . 6 . . . . . | 5 . . 5 . . 5 . . . 5> 1 . . . .
pad:   chords i i VI v
pluck: 8 . 8 10 . 8 . 12 . 11 . 10 8 . 7 . | 8 . 8 10 . 8 . 12 . 13 . 12 10 . 8 . | 8 . 8 10 . 8 . 13 . 12 . 10 8 . 6 . | 7 . 7 9 . 7 . 12 . 11 . 9 7 . . . | 8 . 8 10 . 8 . 12 . 11 . 10 8 . 7 . | 8 . 8 10 . 8 . 15 . 13 . 12 10 . 8 . | 13 . 13 12 . 10 . 8 . 10 . 12 13 . . . | . . . . . . . . . . . . . . . .

kick.wave 808
kick.decay 0.25
kick.drive 0.6
kick.gain 0.8
clap.gain 0.45
clap.drive 0.3
hat.gain 0.26
hat.drive 0.25
perc.wave cowbell
perc.gain 0.2
perc.reverb 0.3
bass.wave 808
bass.decay 0.4
bass.drive 0.7
bass.gain 0.62
pad.wave choir
pad.gain 0.3
pad.cutoff 0.22
pad.reverb 0.6
pad.pump 0.7
pluck.wave cowbell
pluck.cutoff 0.42
pluck.decay 0.08
pluck.drive 0.3
pluck.delay 0.08
pluck.reverb 0.22
pluck.gain 0.42
`,
  },
  {
    id: 'gfunk',
    family: 'hiphop',
    name: '지펑크',
    en: 'G-Funk',
    title: '지붕 열고 천천히',
    titleEn: 'Roof Down, No Hurry',
    desc: '높게 휘파람 부는 신스와 느긋한 펑크 베이스',
    tempo: 94,
    code: `// 지펑크: 높게 휘파람 부는 신스, 그 빈자리에 대답하는 느긋한 펑크 베이스
tempo 94
scale f dorian
swing 0.12

kick:  X . . . . . . x . . x . . . . . | X . . . . . x . . . x . . x . .
snare: . . . . X . . . . . . . X . . . | . . . . X . . . . . . . X . . ,
clap:  . . . . x . . . . . . . x . . .
hat:   x . x . x . x . x . x . x . o . | x . x . x . x x x . x . x . o .
perc:  . . , . . . x . . , . . . . x x
bass:  1 ~ . . 1 . . 8 . 7> 8 . 5 . 7 . | 1 ~ . . 1 . . 8 . . 5 . 4> 5 3 . | 4 ~ . . 4 . . 11 . 10> 11 . 8 . 10 . | 4 ~ . . 4 . . 11 . . 8 . 6 . 5 .
pad:   chords i7 IV7 every 2 hits . . x . . . . x . . . . x ~ . .
pluck: 12> 15 ~ ~ ~ ~ ~ . 14> 15 ~ 12 ~ . 10 . | 12 ~ ~ ~ ~ ~ ~ ~ . . 10 . 11> 12 . . | 11> 13 ~ ~ ~ ~ ~ . 12> 13 ~ 11 ~ . 10 . | 11 ~ ~ ~ ~ ~ ~ ~ . . 13 . 15 ~ ~ . | 15 ~ ~ 14> 12 ~ ~ . 10 ~ ~ 12 ~ ~ . . | . . . . 10 . 12> 14 ~ ~ 12 ~ 10 . 8 . | 13 ~ ~ 12> 11 ~ ~ . 10 ~ ~ 11 ~ ~ . . | . . . . . . . . . . . . . . . .

kick.wave punch
snare.gain 0.62
clap.gain 0.5
hat.gain 0.26
perc.wave conga
perc.gain 0.4
bass.wave saw
bass.cutoff 0.4
bass.decay 0.4
bass.reso 0.25
bass.gain 0.95
pad.wave fm
pad.decay 0.3
pad.gain 0.42
pad.reverb 0.25
pluck.wave saw
pluck.cutoff 0.5
pluck.env 0.3
pluck.decay 0.7
pluck.delay 0.16
pluck.reverb 0.25
pluck.gain 0.36
`,
  },
  {
    id: 'cloudrap',
    family: 'hiphop',
    name: '클라우드 랩',
    en: 'Cloud Rap',
    title: '구름에 두고 온 전화',
    titleEn: 'Left My Phone Up There',
    desc: '뿌연 합창 속에서 멀리 울리는 전화벨',
    tempo: 128,
    code: `// 클라우드 랩: 뿌옇게 번지는 합창, 멀리서 울리는데 아무도 받지 않는 전화
tempo 128
scale e major

kick:  x . . . . . . . . . . x . . . . | x . . . . . . . . . . . . . x . | x . . . . . . . . . . x . . . . | . . . . . . . . . . . . . . . .
clap:  . . . . . . . . x . . . . . . .
hat:   . . x . x . . . x . x . . . x . | . . x . x . . . x . x . x x x , | . . x . x . . . x . x . . . x . | . . . . . . . . x . . . . . . .
bass:  4 . . . . . . . . . . 4 . . . . | 4 . . . . . . . . . . . . . 6> 4 | 3 . . . . . . . . . . 3 . . . . | 3 . . . . . . . . . . . . . . . | 6 . . . . . . . . . . 6 . . . . | 6 . . . . . . . . . . . . . 8> 6 | 1 . . . . . . . . . . 1 . . . . | 1 . . . . . . . . . . . . . . .
pad:   chords IV7 iii7 vi7 I7 every 2
pluck: 8 . . . . . 10 . . . . . 6 . . . | 13 10 13 10 13 10 13 10 . . . . . . . . . . . . . . . . . . . . . . . . | 9 . . . . . 12 . . . . . 7 . . . | . . . . . . . . 10 ~ ~ ~ . . . . | 8 . . . . . 13 . . . . . 10 . . . | 13 10 13 10 13 10 13 10 . . . . 13 10 13 10 13 10 13 10 . . . . . . . . . . . . | 12 . . . . . 10 . . . . . 5 . . . | . . . . . . . . . . . . . . . .
air:   0.3

kick.wave 808
kick.decay 0.35
kick.gain 0.8
clap.gain 0.36
clap.reverb 0.6
hat.wave tight
hat.gain 0.26
hat.reverb 0.3
hat.delay 0.2
bass.wave 808
bass.decay 0.75
bass.gain 0.66
pad.wave choir
pad.cutoff 0.5
pad.reverb 0.85
pad.delay 0.25
pad.gain 0.62
pad.pump 0.35
pluck.wave bell
pluck.cutoff 0.35
pluck.decay 0.5
pluck.reverb 0.75
pluck.delay 0.55
pluck.gain 0.4
`,
  },
  {
    id: 'triphop',
    family: 'hiphop',
    name: '트립합',
    en: 'Trip-Hop',
    title: '비 새는 극장',
    titleEn: 'Rain in the Cinema',
    desc: '느리고 무거운 드럼과 영화 같은 현악기',
    tempo: 80,
    code: `// 트립합: 느리고 무거운 드럼, 영화 같은 현악기, 박자와 어긋나게 떨어지는 물방울
tempo 80
scale g harmonic
swing 0.18
vinyl 0.5

kick:  x . . . . . . . . x x . . . . . | x . . . . . x . . . x . . , . . | x . . . . . . . . x x . . . . . | x . . . . . . . . . . . . . . .
snare: . . . . X . . , . , . . X . . , | . . . . X . . , . , . . X . , .
hat:   x . x x . x x . x . x x . x x , | x . x x . x x . x . x x . o . .
perc:  x . . . . . . . . . . , . . . . . . .
bass:  1 ~ ~ ~ ~ . . . . . 1 ~ 5 . 3 . | 6 ~ ~ ~ ~ . . . . . 6 ~ 3 . 1 . | 4 ~ ~ ~ ~ . . . . . 4 ~ 6 . 4 . | 5 ~ ~ ~ ~ ~ ~ ~ . . . . . 4 2 .
pad:   chords i VI iv V
pluck: . . 8 . 10 . . . . . 9 . 8 . . . | . . 8 . 10 . . . . . 13 . 10 . . . | . . 11 . 13 . . . . . 11 . 8 . . . | . . 9 . 12 . . . . . . . . . . . | . . . . 12 ~ 10 . . . 9 . 8 . . . | . . . . 13 ~ 10 . . . 8 . 6 . . . | . . . . 11 ~ 8 . . . 6 . 4 . . . | . . . . . . . . . . . . . . . .

kick.wave dusty
kick.decay 0.7
snare.wave dusty
snare.decay 0.65
snare.reverb 0.4
snare.gain 0.58
hat.wave dusty
hat.gain 0.2
perc.wave metal
perc.cutoff 0.85
perc.decay 0.15
perc.gain 0.2
perc.delay 0.6
perc.reverb 0.7
perc.poly on
bass.cutoff 0.2
bass.decay 0.6
bass.gain 0.85
pad.wave strings
pad.cutoff 0.42
pad.reverb 0.6
pad.gain 0.5
pluck.wave keys
pluck.cutoff 0.4
pluck.decay 0.5
pluck.delay 0.35
pluck.reverb 0.45
pluck.gain 0.42
`,
  },
];

/** how "roll a new song" writes each genre of this family; the key is the id of the song above */
export const RECIPES: Record<string, Recipe> = {
  lofi: {
    tempo: [72, 88], scales: ['major', 'dorian', 'minor'], swing: [0.22, 0.28, 0.34], vinyl: [0.4, 0.6],
    kick: ['x . . . . . . x . . x . . . . .', 'x . . x? . . . . x . x . . . . .', 'x . . . . . x . . . x . . x? . .'],
    snare: ['. . . . x . . . . . . . x . . .', '. . . . x . . x? . . . . x . . x?'],
    hat: ['x . x? . x . x . x . x? . x . x x?', 'x . x . x . x x? x . x . x . x .'],
    prog: { minor: ['i7 VI7 iv7 v7', 'i VI III VII', 'i7 iv7 VII7 III7', 'i iv v i', 'i7 VII7 VI7 VII7'], major: ['ii7 V7 I7 vi7', 'IV7 iii7 ii7 I7', 'I7 vi7 ii7 V7'] }, hits: [null, 'x . . . . . . x . . . . . . . .'], every: [1],
    pluck: ['melody'], air: [0.1, 0.2], set: ['pad.wave fm', 'pad.cutoff 0.4', 'pad.decay 0.55', 'pad.gain 0.5', 'kick.decay 0.7', 'snare.reverb 0.3', 'hat.gain 0.2', 'hat.cutoff 0.2', 'bass.cutoff 0.2', 'pluck.cutoff 0.35', 'pluck.reverb 0.4'],
    bass: ['1 ~ ~ . . . . 1 . . 1 ~ . . . .', '1 ~ . . . . 5 . 1 ~ . . . . 1 .'],
  },
  boombap: {
    tempo: [86, 95], scales: ['minor', 'dorian', 'minor'], swing: [0.2, 0.24, 0.3], vinyl: [0.25, 0.4],
    kick: ['X . . . . . . x . . x . . . . . | x . . x . . . . . x x . . . . .', 'X . . . . . . x . . x . . . . x', 'X . x . . . . . . . x . . . . . | . . x . . . . x . . x . . . . .'],
    snare: ['. . . . X . . , . , . . X . . .', '. . . . X . . , . . . . X . . ,', '. . . . X . . . . . . . X . . . | . . . . X . . , . . . . X . , x'],
    hat: ['x . x . x . x . x . x , x . x .', 'x . x . x . x , x . x . x . o .', 'x . x x x . x . x . x x x . x .'],
    prog: { minor: ['i7 VI7 iv7 v7', 'i7 iv7', 'i7 VII7 VI7 v7', 'i7 i7 iv7 v7'], major: ['I7 vi7 ii7 V7'] }, hits: [null], every: [1],
    pluck: ['melody'], air: [0],
    set: ['kick.wave dusty', 'snare.wave dusty', 'snare.gain 0.62', 'hat.wave dusty', 'hat.gain 0.24', 'bass.cutoff 0.25', 'bass.gain 0.7', 'pad.wave organ', 'pad.gain 0.2', 'pad.cutoff 0.3', 'pad.reverb 0.25', 'pluck.delay 0', 'pluck.reverb 0.14', 'pluck.decay 0.35', 'pluck.gain 0.5'],
    pick: [['pluck.wave piano', 'pluck.wave keys', 'pluck.wave string'], ['pluck.rev 4', 'pluck.rev 8', 'pluck.rev 0'], ['pluck.cutoff 0.35', 'pluck.cutoff 0.45']],
    bass: ['1 ~ . . . . . 1 . . 5 ~ . . . .', '1 ~ . 1 . . . . . 1 1 ~ . . 5 .', '1 ~ ~ . . . 1 . . . 1 ~ . 5 . .'],
  },
  trap: {
    tempo: [136, 150], scales: ['harmonic', 'minor', 'phrygian'], swing: [0],
    kick: ['X . . . . . . . . . x . . . . . | X . . x . . . . . . . . . . x .', 'X . . . . . x . . . x . . . . . | X . . . . . . x . . . . . x . .', 'X . . . . . . x . . x . . . . . | X . . . . . . . . . x . . x . .'],
    snare: ['. . . . . . . . X . . . . . . .', '. . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . , x'], clap: ['. . . . . . . . x . . . . . . .'],
    hat: ['x . x . x . x . x . x x x . x . | x . . . x . . . x . . . x . . . x . . . x . . . x x x x x x , ,', 'x . x x x . x . x . x . x . x x | x . . x . . x . . x . . x . . x x x x . . x x x', 'x . x . x . x x x . x . x . x . | x . . x . . x x x x . . x . . x . . x x x x x x'],
    perc: ['', '. . . . . . . . . . . . . . x .', '. . . . . . x . . . . . . . . . | . . . . . . . . . . . . . . . .'],
    prog: { minor: ['i VI', 'i i VI VII', 'i VI iv v', 'i II'], major: ['I vi'] }, hits: [null], every: [1, 2],
    pluck: ['melody'], air: [0],
    set: ['kick.wave 808', 'kick.decay 0.3', 'snare.wave 808', 'snare.gain 0.6', 'clap.gain 0.42', 'hat.wave tight', 'hat.gain 0.34', 'perc.gain 0.3', 'perc.reverb 0.3', 'bass.wave 808', 'bass.gain 0.72', 'pad.gain 0.32', 'pad.cutoff 0.3', 'pad.reverb 0.5', 'pad.pump 0.4', 'pluck.delay 0.25', 'pluck.gain 0.42'],
    pick: [['pluck.wave bell', 'pluck.wave bell', 'pluck.wave piano', 'pluck.wave flute'], ['pad.wave choir', 'pad.wave strings'], ['bass.decay 0.5', 'bass.decay 0.65'], ['bass.drive 0.15', 'bass.drive 0.3'], ['perc.wave clave', 'perc.wave rim']],
    bass: ['1 . . . . . . . . . 1 . . . . . | 1 . . 1 . . . . . . . . . . 1> 1+', '1 . . . . . 1 . . . 1 . . . . . | 1 . . . . . . 1 . . . . . 5> 1 .', '1 . . . . . . 1 . . 1 . . . . . | 1 . . . . . . . . . 1 . . 5 . .'],
  },
  drill: {
    tempo: [139, 145], scales: ['minor', 'harmonic', 'minor'], swing: [0],
    kick: ['X . . . . . x . . . . x . . . . | . . X . . . . . x . . . . . x .', 'X . . x . . . . . . . x . . . . | . . x . . . X . . . . . . . x .', 'X . . . . . . x . . . . . . x . | . . . x . . . . X . . . . . . .'],
    snare: ['. . . . . . . . X . . . . . . . | . . . . . . . . . . . . X . . .', '. . . . . . . . X . . . . . , . | . . . . . . , . . . . . X . . .'],
    hat: ['X . . , . . x . X . . , . . x . | X . . , . . x . . , x x . . , . . x . . , x x X', 'X . . , . . x . . X . . , . x . | X . . , . . x x X , . . x . . , . . x x X , . .'],
    perc: ['', '. . . . . . . . . . . . . . . . | . . . . x . . . . . . . . . . .', '. . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | , . . . , . . . x . . . x . . .'],
    prog: { minor: ['i VI iv v', 'i VI', 'i iv', 'i VI VII v'], major: ['vi IV'] }, hits: [null], every: [2],
    pluck: ['melody'], air: [0],
    set: ['kick.wave punch', 'kick.gain 0.85', 'snare.wave 808', 'snare.gain 0.52', 'snare.reverb 0.25', 'hat.wave tight', 'hat.gain 0.28', 'perc.wave rim', 'perc.cutoff 0.25', 'perc.gain 0.6', 'perc.reverb 0.5', 'bass.wave 808', 'bass.gain 0.62', 'pad.wave strings', 'pad.gain 0.34', 'pad.cutoff 0.35', 'pad.pump 0.3', 'pluck.decay 0.3', 'pluck.delay 0.2', 'pluck.gain 0.36'],
    pick: [['pluck.wave piano', 'pluck.wave piano', 'pluck.wave bell', 'pluck.wave string'], ['bass.decay 0.4', 'bass.decay 0.5'], ['bass.drive 0.3', 'bass.drive 0.45']],
    bass: ['1 . . . . . 1 . . . . 1> 1+ . 5 . | . . 1 . . . . . 5 . . . 1 . 5> 1', '1 . . 1 . . . . . . . 1> 1+ . . . | . . 1 . . . 1> 5 . . . . . . 1 .', '1 . . . . . . 1> 1+ . . . . . 5 . | . . . 1 . . . . 1> 5> 1 . . . . .'],
  },
  phonk: {
    tempo: [126, 142], scales: ['minor', 'phrygian', 'minor'], swing: [0], vinyl: [0.15, 0.3],
    kick: ['X . . x . . X . . . X . . . . .', 'X . . x . . X . . . X . . x . .', 'X . . . X . . . X . . . X . . .', 'X . . x . . X . X . . X . . . .'],
    clap: ['. . . . X . . . . . . . X . . .', '. . . . X . . . . . . . X . . . | . . . . X . . . . . . . X . . x'],
    hat: ['x . x x x . x x x . x x x . o .', 'x x x x x x x x x x x x x x o .', '. . o . . . o . . . o . . . o .'],
    perc: ['', 'x . . x . . x . . . x . x . . .', '. . . . . . . . . . . . . . . . | . . . . . . . . x . x . x . x x'],
    prog: { minor: ['i', 'i i VI v', 'i VI', 'i i VII VI'], major: ['I vi'] }, hits: [null], every: [1, 2],
    pluck: ['melody'], air: [0],
    set: ['kick.wave 808', 'kick.decay 0.25', 'kick.gain 0.8', 'clap.gain 0.45', 'clap.drive 0.3', 'hat.gain 0.26', 'hat.drive 0.25', 'perc.wave cowbell', 'perc.gain 0.2', 'bass.wave 808', 'bass.decay 0.4', 'bass.gain 0.62', 'pad.wave choir', 'pad.gain 0.3', 'pad.cutoff 0.22', 'pad.pump 0.7', 'pluck.wave cowbell', 'pluck.decay 0.08', 'pluck.drive 0.3', 'pluck.delay 0.08', 'pluck.reverb 0.22', 'pluck.gain 0.44'],
    pick: [['kick.drive 0.5', 'kick.drive 0.65'], ['bass.drive 0.6', 'bass.drive 0.75'], ['pluck.cutoff 0.35', 'pluck.cutoff 0.5']],
    bass: ['1 . . 1 . . 1 . . . 1 . . . . .', '. . 1 . . . 1 . . . 1 . . . 1 .', '1 . . 1 . . 1 . . . 1 . . 5> 1 .'],
  },
  gfunk: {
    tempo: [90, 99], scales: ['dorian', 'minor', 'dorian'], swing: [0.08, 0.12, 0.16],
    kick: ['X . . . . . . x . . x . . . . .', 'X . . . . . x . . . x . . x . .', 'X . . x . . . . . . x . . . . .'],
    snare: ['. . . . X . . . . . . . X . . .', '. . . . X . . . . . . . X . . ,'], clap: ['. . . . x . . . . . . . x . . .'],
    hat: ['x . x . x . x . x . x . x . o .', 'x . x . x . x x x . x . x . o .', 'x x x x x x x x x x x x x . o .'],
    perc: ['', '. . , . . . x . . , . . . . x x', '. . . x . . x . . . . x . . x .'],
    prog: { minor: ['i7 iv7', 'i7 VII7 iv7 i7', 'i7 i7 iv7 v7'], major: ['I7 IV7'] }, hits: ['. . x . . . . x . . . . x ~ . .', '. . . . x . . . . . . . x . . .', 'x . . x . . . . . . x . . . . .'], every: [1, 2],
    pluck: ['melody'], air: [0],
    set: ['kick.wave punch', 'snare.gain 0.5', 'clap.gain 0.4', 'hat.gain 0.24', 'perc.gain 0.4', 'bass.decay 0.4', 'bass.reso 0.25', 'bass.gain 0.9', 'pad.decay 0.3', 'pad.gain 0.42', 'pad.reverb 0.25', 'pluck.wave saw', 'pluck.env 0.3', 'pluck.decay 0.7', 'pluck.delay 0.16', 'pluck.reverb 0.25', 'pluck.gain 0.38'],
    pick: [['bass.wave saw', 'bass.wave square', 'bass.wave acid'], ['pad.wave fm', 'pad.wave organ'], ['perc.wave conga', 'perc.wave shaker'], ['pluck.cutoff 0.45', 'pluck.cutoff 0.55'], ['bass.cutoff 0.35', 'bass.cutoff 0.45']],
    bass: ['1 ~ . . 1 . . 1+ . 5> 1+ . 5 . 1 .', '1 ~ . 1 . . 1+ . . . 5 . 1 . 1+ .', '1 ~ ~ . . . 1 1+ . . 5 . 5> 1 . .'],
  },
  cloudrap: {
    tempo: [120, 138], scales: ['major', 'lydian', 'dorian', 'major'], swing: [0],
    kick: ['x . . . . . . . . . . x . . . . | x . . . . . . . . . . . . . x .', 'x . . . . . . . . . x . . . . . | x . . . . . . . . . . . . . . .', 'x . . . . . x . . . . . . . . . | . . . . . . . . . . x . . . . .'],
    clap: ['. . . . . . . . x . . . . . . .'],
    hat: ['. . x . x . . . x . x . . . x .', 'x . . . x . . . x . . . x . x x | x . . . x . . . . . x . x . . .', '. . x . x . . . x . x . x x x , | . . x . . . . . x . x . . . x .'],
    prog: { minor: ['i7 VII7', 'i7 v7', 'i7 IV7'], major: ['IV7 iii7 vi7 I7', 'IV7 I7', 'I7 iii7', 'vi7 IV7'] }, hits: [null], every: [2],
    pluck: ['melody', 'arp up 8 x2', 'arp random 6 x2'], air: [0.25, 0.4],
    set: ['kick.wave 808', 'kick.decay 0.35', 'kick.gain 0.8', 'clap.gain 0.36', 'clap.reverb 0.6', 'hat.wave tight', 'hat.gain 0.26', 'hat.reverb 0.3', 'hat.delay 0.2', 'bass.wave 808', 'bass.decay 0.75', 'bass.gain 0.66', 'pad.cutoff 0.5', 'pad.reverb 0.85', 'pad.delay 0.25', 'pad.gain 0.62', 'pad.pump 0.35', 'pluck.cutoff 0.35', 'pluck.decay 0.5', 'pluck.reverb 0.75', 'pluck.delay 0.55', 'pluck.gain 0.36'],
    pick: [['pad.wave choir', 'pad.wave strings', 'pad.wave super'], ['pluck.wave bell', 'pluck.wave flute', 'pluck.wave keys']],
    bass: ['1 . . . . . . . . . . 1 . . . .', '1 . . . . . . . . . 1 . . . . . | 1 . . . . . . . . . . . . . 5> 1', '1 . . . . . 1 . . . . . . . . .'],
  },
  triphop: {
    tempo: [74, 86], scales: ['harmonic', 'minor', 'minor'], swing: [0.14, 0.18, 0.22], vinyl: [0.4, 0.6],
    kick: ['x . . . . . . . . x x . . . . . | x . . . . . x . . . x . . , . .', 'x . . x . . . . . . x . . . . .', 'x . . . . . . x . x . . . . . .'],
    snare: ['. . . . X . . , . , . . X . . ,', '. . . . X . . , . . , . X . , .'],
    hat: ['x . x x . x x . x . x x . x x ,', 'x . x . x . x x x . x . x . o .', 'x . x x . x x . x . x x . o . .'],
    perc: ['', 'x . . . . . . . . . . , . . . . . . .', 'x . . . . . . . . . . . . , . . . . . . . . .'],
    prog: { minor: ['i VI iv v', 'i iv', 'i VI', 'i iv VI v'], major: ['I vi'] }, hits: [null], every: [1, 2],
    pluck: ['melody'], air: [0, 0.15],
    set: ['kick.wave dusty', 'kick.decay 0.7', 'snare.wave dusty', 'snare.decay 0.65', 'snare.reverb 0.4', 'snare.gain 0.58', 'hat.wave dusty', 'hat.gain 0.2', 'perc.wave metal', 'perc.cutoff 0.85', 'perc.decay 0.15', 'perc.gain 0.2', 'perc.delay 0.6', 'perc.reverb 0.7', 'perc.poly on', 'bass.cutoff 0.2', 'bass.decay 0.6', 'bass.gain 0.85', 'pad.wave strings', 'pad.cutoff 0.42', 'pad.reverb 0.6', 'pad.gain 0.5', 'pluck.cutoff 0.4', 'pluck.decay 0.5', 'pluck.delay 0.35', 'pluck.reverb 0.45', 'pluck.gain 0.42'],
    pick: [['pluck.wave keys', 'pluck.wave string', 'pluck.wave flute']],
    bass: ['1 ~ ~ ~ ~ . . . . . 1 ~ 5 . . .', '1 ~ ~ ~ . . . 1 ~ . . . . . 5 .', '1 ~ ~ ~ ~ ~ . . . . . . 1 ~ . .'],
  },
};
