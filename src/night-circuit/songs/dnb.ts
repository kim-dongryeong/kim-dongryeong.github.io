import type { Preset, Recipe } from './types';

const R4 = '. . . . . . . . . . . . . . . .';

export const SONGS: Preset[] = [
  {
    id: 'liquid',
    family: 'dnb',
    name: '리퀴드 드럼앤드베이스',
    en: 'Liquid Drum & Bass',
    title: '강 건너 불빛들',
    titleEn: 'River of Headlights',
    desc: '빠른 드럼 위로 느긋하게 흐르는 피아노',
    tempo: 173,
    code: `// 리퀴드 드럼앤드베이스: 드럼은 빠른데 피아노와 화음은 느긋하게 흘러요
tempo 173
scale a minor

kick:  x . . . . . . . . . x . . . . . | x . . . . . . . . . x . . . . . | x . . . . . . . . . x . . . . . | x . . . . . . x . . x . . . . .
snare: . . . . X . . , . , . . X . . . | . . . . X . . , . , . . X . . , | . . . . X . . , . , . . X . . . | . . . . X . . , . , . . X . , x
hat:   x , x , x , x , x , x , x , o .
perc:  , . x . , . x , , . x . , , x .
bass:  6- ~ ~ ~ ~ ~ . . 6- ~ . . 6- ~ 1 ~ | 6- ~ ~ ~ ~ ~ . . 6- ~ . 3 ~ . 6- . | 5- ~ ~ ~ ~ ~ . . 5- ~ . . 5- ~ 7- ~ | 5- ~ ~ ~ ~ ~ . . 2 ~ . . 5- ~ 7- ~ | 1 ~ ~ ~ ~ ~ . . 1 ~ . . 1 ~ 3 ~ | 1 ~ ~ ~ ~ ~ . . 5 ~ . 3 ~ . 1 . | 7- ~ ~ ~ ~ ~ . . 7- ~ . . 7- ~ 2 ~ | 7- ~ ~ ~ ~ ~ . . 2 ~ . . 7- . 5- .
pad:   chords VI7 v7 i7 VII every 2
pluck: 5+ . . 3+ . . 1+ . . . . . 3+ . . . | 1+ ~ ~ ~ ~ ~ . . . . 5 . 1+ . . . | 2+ . . 7 . . 5 . . . . . 7 . . . | 4+ ~ ~ ~ ~ ~ 2+ ~ . . . . 7 . . . | 3+ . . 5+ . . 7+ ~ ~ ~ . . 5+ . . . | 3+ ~ ~ ~ ~ ~ . . . . 1+ . 3+ . . . | 4+ . . 2+ . . 7 . . . . . 2+ . . . | 4+ ~ ~ ~ ~ ~ 5+ . 4+ ~ 2+ ~ . . . .
air:   0.2

kick.wave punch
kick.decay 0.35
snare.wave crack
snare.reverb 0.25
hat.wave tight
hat.gain 0.4
perc.wave shaker
perc.gain 0.4
bass.cutoff 0.2
bass.decay 0.7
bass.gain 0.58
bass.pump 0.25
pad.wave strings
pad.cutoff 0.5
pad.gain 0.5
pad.reverb 0.7
pad.pump 0.3
pluck.wave piano
pluck.cutoff 0.6
pluck.delay 0.35
pluck.reverb 0.45
pluck.gain 0.54
`,
  },
  {
    id: 'neurofunk',
    family: 'dnb',
    name: '뉴로펑크',
    en: 'Neurofunk',
    title: '거미 로봇 점검',
    titleEn: 'Spider Robot Checkup',
    desc: '기계가 말하듯 으르렁거리며 꺾이는 베이스',
    tempo: 174,
    code: `// 뉴로펑크: 으르렁거리는 베이스가 세 칸씩 걷다가 갑자기 꺾여요
tempo 174
scale f phrygian

kick:  X . . . . . . . . . X . . . . . | X . . . . . . . . . X . . . . . | X . . . . . . . . . X . . . . . | X . . . . . X . . . X . . . . .
snare: . . . . X . . . . . . . X . . . | . . . . X . . . . . . . X . . , | . . . . X . . . . . . . X . . . | . . . . X . . . . , . . X . , x
hat:   x . x x x . x x x . x x x . x x | x . x x x . x x x . x x x . x x | x . x x x . x x x . x x x . x x | x . x . x . x . x . x . x . x . x . x . x . x . x x x x x x x .
ride:  . . x . . . x . . . x . . . x .
perc:  x . . x . . x . . x . . x . x . | . . . . . . . . . . . x . x . .
bass:  1! ~ ~ 1 ~ . 1! ~ . 1 2> 1 . . 1 . | 1! ~ . 1 ~ . 1! ~ . 3 ~ 2> 1 ~ . . | 1! ~ ~ 1 ~ . 1! ~ . 1 2> 1 . . 1 . | 1! ~ . 1 ~ . 1! ~ . 2 ~ . 4> 2> 1 ~ | 1+! ~ 1 ~ . . 1! ~ . 1 2> 1 . . 1+ . | 1! ~ . 1 ~ . 1! ~ . 3 ~ 2> 1 ~ . . | 1+> 1! ~ ~ ~ ~ . . 1+> 1! ~ ~ ~ ~ . . | 1! ~ . 1! ~ . 1! ~ . 1! ~ . . . . .
pad:   chords i II every 4 hits x . . . . . . . . . . . . . . . | ${R4}
pluck: 1-! ~ ~ 1- ~ . 1-! ~ . 1- 2-> 1- . . 1- . | 1-! ~ . 1- ~ . 1-! ~ . 3- ~ 2-> 1- ~ 5+> 1++ | 1-! ~ ~ 1- ~ . 1-! ~ . 1- 2-> 1- . . 1- . | 1-! ~ . 1- ~ . 1-! ~ . 2- ~ . 4-> 2-> 1- ~ | 1! ~ 1- ~ . . 1-! ~ . 1- 2-> 1- . . 1 . | 1-! ~ . 1- ~ . 1-! ~ . 3- ~ 2-> 1- ~ . . | 1> 1-! ~ ~ ~ ~ . . 1> 1-! ~ ~ ~ ~ . . | 1-! ~ . 1-! ~ . 1-! ~ . 1-! ~ . . . . .

kick.wave punch
kick.decay 0.4
kick.drive 0.35
snare.wave crack
snare.drive 0.25
snare.gain 0.72
snare.reverb 0.16
hat.wave tight
hat.gain 0.5
ride.gain 0.4
ride.decay 0.25
perc.wave metal
perc.gain 0.38
perc.decay 0.15
perc.delay 0.2
bass.wave growl
bass.wobble 8 4 16 12
bass.cutoff 0.5
bass.env 0.9
bass.reso 0.6
bass.drive 0.85
bass.decay 0.6
bass.gain 0.6
bass.pump 0.35
pad.cutoff 0.3
pad.drive 0.4
pad.gain 0.38
pad.reverb 0.6
pad.delay 0.4
pluck.wave saw
pluck.cutoff 0.45
pluck.reso 0.45
pluck.env 0.7
pluck.decay 0.3
pluck.drive 0.7
pluck.pump 0.35
pluck.pan 0
pluck.delay 0
pluck.reverb 0.08
pluck.gain 0.34
kick.gain 0.78
`,
  },
  {
    id: 'jungle',
    family: 'dnb',
    name: '정글',
    en: 'Jungle',
    title: '비바람 치는 온실',
    titleEn: 'Greenhouse in a Storm',
    desc: '잘게 썰어 뒤섞은 드럼과 아주 낮은 베이스',
    tempo: 164,
    code: `// 정글: 잘게 썰어 뒤섞은 드럼이 쏟아지고, 그 밑에서 낮은 베이스가 울려요
tempo 164
scale g minor
swing 0.08
vinyl 0.25

kick:  x . x . . . . . . . x . . . . . | x . . . . . x . . . x x . . . . | x . x . . . . . . . . . . . x . | . . x . . . . . x . . . . . . .
snare: . . . . X . . , . , . . X . . , | . . . . X . . , . x . . . . X . | . , . . X . . x . , . . X . , . | . . . . . . . . X . . . x . . . . . , . X . . . x . x . x x X X
hat:   x . x . x . x . x . x . x . o . | x . x . x . x x x . x . o . x . | x . x . x . x . x . x x x . o . | o . x . x . x . x . x . x . x x
perc:  . . . x . . . . . . x . . x . . | . . . . . . . x . . . . . . . . | . . . x . . . . . . x . . . x . | . x . . . x . . . x . x . . . .
bass:  1 . . . . . . . . . 1 . . . 3> 1 | . . . . . . 1 . . . . . . . . . | 1 . . . . . . . . . 1 . . . 5> 3 | . . . . 1 . . . . . 7- . . . . . | 4 . . . . . . . . . 4 . . . 3 . | . . . . . . 4 . . . . . 5 . . . | 7- . . . . . . . . . 7- . . . 2 . | . . . . 7- . . . . . 5 . 4> 2 . .
pad:   chords i7 i7 iv7 VII every 2
pluck: . . . 1 . . 1 . . . . . . . . . | ${R4} | . . . 1 . . 3 . . . . . . . . . | ${R4} | . . . 4 . . 4 . . . . . . . . . | ${R4} | . . . 7- . . 2 . . . 4 . . . . . | ${R4}
air:   0.45

kick.wave dusty
kick.gain 1
snare.wave crack
snare.cutoff 0.62
snare.reverb 0.18
snare.gain 0.62
snare.vary 0.12
hat.wave dusty
hat.gain 0.5
perc.wave conga
perc.gain 0.44
perc.pan 0.35
bass.wave 808
bass.decay 0.5
bass.gain 0.6
bass.drive 0.12
pad.wave strings
pad.cutoff 0.45
pad.gain 0.4
pad.reverb 0.8
pluck.wave stab
pluck.cutoff 0.55
pluck.delay 0.6
pluck.reverb 0.4
pluck.gain 0.5
`,
  },
  {
    id: 'jumpup',
    family: 'dnb',
    name: '점프업',
    en: 'Jump-Up',
    title: '트램펄린 금지 구역',
    titleEn: 'No Trampolines After Ten',
    desc: '높이 튀어 올랐다 떨어지는 장난스러운 베이스',
    tempo: 176,
    code: `// 점프업: 베이스가 튀어 올랐다 떨어지기를 되풀이해요. 짧고 장난스러워요
tempo 176
scale g minor

kick:  X . . . . . . . . . X . . . . . | X . . . . . . . . . X . . . . . | X . . . . . . . . . X . . . . . | X . . X . . X . . . . . . . . .
snare: . . . . X . . . . . . . X . . . | . . . . X . . . . . . . X . . . | . . . . X . . . . . . . X . . . | . . . . X . . . . . . . X . X x
hat:   x . x . x . x . x . x . x . x .
ride:  ${R4} | ${R4} | ${R4} | ${R4} | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . . | x . . . x . . . x . . . x . . .
bass:  1+> 1 ~ . . . 1+> 1 ~ . 1 . . . . . | 1+> 1 ~ . . . 1+> 1 ~ . 3+> 3 ~ . . . | 1+> 1 ~ . . . 1+> 1 ~ . 1 . . . . . | 1> 1+ . 1> 1+ . 1> 3+ . . 5+> 1 ~ . . . | 4+> 4 ~ . . . 4+> 4 ~ . 4 . . . . . | 3+> 3 ~ . . . 3+> 3 ~ . 7> 7- ~ . . . | 1+> 1 ~ . . . 1+> 1 ~ . 1 . . . . . | 1> 1+ . 1> 1+ . 1> 5+ . . . . . . . .
pad:   chords i i i i iv III i i hits . . . . . . . . . . . . . . x . | ${R4}
pluck: ${R4} | ${R4} | ${R4} | . . . . . . . . . . . . . 1+ 3+ 1++

kick.wave punch
kick.decay 0.45
kick.drive 0.2
snare.wave fat
snare.decay 0.35
snare.gain 0.62
snare.reverb 0.1
hat.wave metal
hat.decay 0.12
hat.gain 0.48
ride.gain 0.4
ride.decay 0.3
bass.wave growl
bass.wobble 6
bass.cutoff 0.4
bass.env 0.6
bass.reso 0.4
bass.decay 0.55
bass.drive 0.4
bass.gain 0.7
bass.pump 0.2
pad.wave super
pad.cutoff 0.5
pad.decay 0.2
pad.gain 0.34
pad.reverb 0.3
pluck.wave saw
pluck.decay 0.15
pluck.gain 0.42
pluck.delay 0.2
`,
  },
  {
    id: 'atmospheric',
    family: 'dnb',
    name: '애트모스페릭',
    en: 'Atmospheric',
    title: '잠수함 창밖',
    titleEn: 'Submarine Porthole',
    desc: '멀리서 들리는 드럼과 깊은 물속 같은 화음',
    tempo: 168,
    code: `// 애트모스페릭: 넓은 화음이 먼저고 드럼은 뒤에 있어요. 가끔 탐지기 소리가 퍼져요
tempo 168
scale g dorian
swing 0.05

kick:  x . . . . . . . . . x . . . . . | x . . . . . . . . . . x . . . . | x . . . . . . . . . x . . . . . | . . x . . . . . . . x . . . . .
snare: . . . . x . . , . , . . x . . . | . . . . x . . , . . . . x . . , | . . . . x . . , . , . . x . . . | . . . . x . , . . x . . . . x .
hat:   . . x . x . x . . . x . x . o . | . . x . x . x . . x x . x . x .
ride:  x . . . . . x . . . . . x . . .
bass:  1 . . . . . . . . . . . . . . . | . . . . . . . . . . 1 . . . . . | 1 . . . . . . . . . . . . . 5 . | . . . . . . . . . . . . . . . . | 7- . . . . . . . . . . . . . . . | . . . . . . . . . . 7- . . . . . | 7- . . . . . . . . . . . . . 2 . | . . . . . . . . . . . . . . . .
pad:   chords i7 VII7 every 4
pluck: 5+ . . . . . . . . . . . . . . . | ${R4} | ${R4} | . . . . . . . . 3+ . . . . . . . | 2+ . . . . . . . . . . . . . . . | ${R4} | ${R4} | . . . . . . 4+ . . . . . . . . .
air:   0.55

kick.wave punch
kick.cutoff 0.4
kick.gain 0.8
kick.reverb 0.12
snare.wave crack
snare.cutoff 0.4
snare.gain 0.44
snare.reverb 0.55
hat.wave dusty
hat.gain 0.24
hat.reverb 0.3
ride.gain 0.16
ride.cutoff 0.3
ride.reverb 0.5
bass.wave 808
bass.decay 0.8
bass.gain 0.66
pad.wave strings
pad.cutoff 0.5
pad.gain 0.78
pad.reverb 0.9
pad.sweep 8
pluck.wave bell
pluck.decay 0.7
pluck.cutoff 0.4
pluck.delay 0.75
pluck.reverb 0.8
pluck.gain 0.3
`,
  },
  {
    id: 'minimaldnb',
    family: 'dnb',
    name: '미니멀 드럼앤드베이스',
    en: 'Minimal Drum & Bass',
    title: '성냥개비 세 개',
    titleEn: 'Three Matchsticks',
    desc: '빈자리가 더 많은, 마른 소리 몇 개',
    tempo: 172,
    code: `// 미니멀 드럼앤드베이스: 마른 소리 몇 개뿐이에요. 빈자리가 박자를 만들어요
tempo 172
scale f# minor

kick:  x . . . . . . . . . x . . . . . | x . . . . . . . . . . . . . . . | x . . . . . . . . . x . . . . . | x . . . . . . x . . . . . . . .
snare: . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . . . . .
hat:   . . x . . . x . . . x . . . x .
perc:  . . . . . . . x . x . x . . . . | ${R4} | . . . . . . . x . x . x . . . . | . . . . . . . . . . . . . x x x
bass:  1 ~ . . . . . 1 . 1 . . . . . . | . . . . . . . . . . 1 ~ . . 3> 1 | 1 ~ . . . . . 1 . 1 . . . . . . | . . . . . . . . . . . . . . . . | 1 ~ . . . . . 1 . 1 . . . . . . | . . . . . . . . . . 7- ~ . . 5> 7- | 7- ~ . . . . . 1 . 1 . . . . . . | ${R4}

kick.wave punch
kick.decay 0.25
snare.wave classic
snare.decay 0.05
snare.reverb 0.06
snare.gain 0.9
hat.wave tight
hat.decay 0.08
hat.gain 0.5
perc.wave clave
perc.decay 0.2
perc.gain 0.6
perc.delay 0.25
bass.wave square
bass.cutoff 0.36
bass.decay 0.35
bass.gain 1.1
bass.reverb 0.04
kick.gain 1.1
bass.drive 0.5
kick.drive 0.35
snare.drive 0.3
hat.drive 0.3
`,
  },
  {
    id: 'halftime',
    family: 'dnb',
    name: '하프타임',
    en: 'Halftime',
    title: '거인의 느린 계단',
    titleEn: 'Giant Takes the Stairs',
    desc: '두 배 느리게 걷는 드럼과 한 칸씩 내려가는 저음',
    tempo: 170,
    code: `// 하프타임: 빠르기는 그대로인데 걸음만 절반이에요. 베이스가 계단을 한 칸씩 내려가요
tempo 170
scale a minor

kick:  X . . . . . . . . . . . . . . . | X . . . . . . . . . . x . . . . | X . . . . . . . . . . . . . . . | X . . . . . x . . . . . . . x .
snare: . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . , x
hat:   x . . x . . x . . . x . x . . . | x . . . . . x . . x . . . . . . . . x x x x x x | x . . x . . x . . . x . x . . . | x . . . . . . . . . . . x x x x x x x x x x x x
perc:  . . . . . . . . . . . . . x . . | ${R4} | . . . . . x . . . . . . . . . . | ${R4}
bass:  1! ~ ~ ~ ~ ~ ~ . . . . . 1 . . . | 7-! ~ ~ ~ ~ ~ ~ . . . . 7- ~ . . . | 6-! ~ ~ ~ ~ ~ ~ . . . . . 6- . . . | 5-! ~ ~ ~ ~ ~ 5- . . . 5-> ~ 6-> ~ 7- ~
pad:   chords i VII VI v
pluck: . . . . . . . . . . . . 5+ . . . | ${R4} | . . . . . . . . . . . . 3+ . . . | ${R4}

kick.wave 808
kick.decay 0.3
kick.drive 0.25
snare.wave fat
snare.gain 0.85
snare.decay 0.6
snare.reverb 0.4
hat.wave tight
hat.gain 0.5
perc.wave metal
perc.gain 0.4
perc.reverb 0.6
bass.wave growl
bass.cutoff 0.42
bass.reso 0.3
bass.drive 0.75
bass.decay 0.8
bass.gain 0.62
bass.wobble 2
bass.env 0.75
pad.wave choir
pad.cutoff 0.36
pad.gain 0.6
pad.reverb 0.8
pluck.wave bell
pluck.cutoff 0.35
pluck.delay 0.6
pluck.reverb 0.6
pluck.gain 0.45
kick.gain 0.68
`,
  },
];

const BACK = '. . . . X . . . . . . . X . . .', STEP = 'x . . . . . . . . . x . . . . .';
/** the sound settings of a song above, without the lines that start with the words given */
const sound = (id: string, ...without: string[]) => SONGS.find((s) => s.id === id)!.code.split('\n').filter((l) => /^[a-z]+\.[a-z]+ /.test(l) && !without.some((w) => l.startsWith(w)));

/** how "roll a new song" writes each genre of this family; the key is the id of the song above */
export const RECIPES: Record<string, Recipe> = {
  liquid: {
    tempo: [172, 175], scales: ['minor', 'minor', 'dorian', 'major'], swing: [0],
    kick: [STEP, `${STEP} | x . . . . . . x . . x . . . . .`], snare: ['. . . . X . . , . , . . X . . .', '. . . . X . . , . , . . X . . . | . . . . X . . , . , . . X . , x'],
    hat: ['x , x , x , x , x , x , x , o .', 'x . x , x . x , x . x , x . o .'], perc: [', . x . , . x , , . x . , , x .', ''],
    prog: { minor: ['VI7 v7 i7 VII', 'i7 VI7 III7 VII', 'i7 iv7 VII7 III7', 'i7 v7 VI7 VII'], major: ['IV7 iii7 vi7 V', 'I7 vi7 ii7 V7', 'IV7 V vi7 I7'] }, hits: [null], every: [2],
    pluck: ['melody', 'melody', 'arp updown 8 x2'], air: [0.2, 0.3], set: sound('liquid', 'pluck.wave'), pick: [['pluck.wave piano', 'pluck.wave keys', 'pluck.wave flute']],
    bass: ['1 ~ ~ ~ ~ ~ . . 1 ~ . . 1 ~ 5 ~', '1 ~ ~ ~ . . 1 ~ . . 1 ~ . . 5 .', '1 ~ ~ ~ ~ ~ . . 1 ~ . . 1 . . . | 1 ~ ~ ~ ~ ~ . . 5 ~ . 1 ~ . . .'],
  },
  neurofunk: {
    tempo: [172, 176], scales: ['phrygian', 'minor', 'harmonic'], swing: [0], uneasy: true,
    kick: ['X . . . . . . . . . X . . . . .', 'X . . . . . . . . . X . . . . . | X . . . . . X . . . X . . . . .'], snare: [BACK, `${BACK} | . . . . X . . . . , . . X . , x`],
    hat: ['x . x x x . x x x . x x x . x x', 'x x x x x x x x x x x x x x x x'], ride: ['. . x . . . x . . . x . . . x .', ''],
    perc: ['x . . x . . x . . x . . x . x .', '. . . x . . . . . x . . . . x .', ''],
    prog: { minor: ['i', 'i II', 'i VI'], major: ['I'] }, hits: [`x . . . . . . . . . . . . . . . | ${R4}`, null], every: [4],
    pluck: ['', `${R4} | . . . . . . . . . . . . . . 5+> 1++`, `. . . . . . . . . . . . . . 1+ . | ${R4}`], air: [0], set: [...sound('neurofunk', 'pluck.', 'bass.wobble', 'bass.reso'), 'pluck.wave bell', 'pluck.decay 0.15', 'pluck.drive 0.4', 'pluck.gain 0.34', 'pluck.delay 0.4'],
    pick: [['bass.wobble 8 4 16 12', 'bass.wobble 4 8', 'bass.wobble 12 8 4 16', 'bass.wobble 6 8'], ['bass.reso 0.35', 'bass.reso 0.5']],
    bass: ['1! ~ ~ 1 ~ . 1! ~ . 1 5> 1 . . 1 . | 1! ~ . 1 ~ . 1! ~ . 5 ~ 5> 1 ~ . .', '1! ~ . 1 ~ . 1! ~ . 1 ~ . . . 1+> 1', '1+> 1! ~ ~ . . 1 ~ ~ . 1! ~ . . 1 . | 1+> 1! ~ ~ . . 1 ~ . 1 . 1 . . . .'],
  },
  jungle: {
    tempo: [160, 168], scales: ['minor', 'dorian'], swing: [0.06, 0.1], vinyl: [0.2, 0.35],
    kick: ['x . x . . . . . . . x . . . . . | x . . . . . x . . . x x . . . .', 'x . x . . . . . . . x x . . . . | . . x . . . . . x . . . . . . .', 'x . . x . . . . . . x . . . . . | x . x . . . . . . . . . . . x .'],
    snare: ['. . . . X . . , . , . . X . . , | . . . . X . . , . x . . . . X .', '. , . . X . . x . , . . X . , . | . . . . X . x . . , X . . x . x', '. . . . X . . , . x . . X . . , | . . . . . . . . X . . . x . . . . . , . X . . . x . x . x x X X'],
    hat: ['x . x . x . x . x . x . x . o .', 'x . x . x . x x x . x . o . x .'], perc: ['. . . x . . . . . . x . . x . .', '. . . . . . . x . . . . . x . .', ''],
    prog: { minor: ['i7 VII', 'i7 i7 iv7 VII', 'i7 VI7', 'i7 v7'], major: ['I7 IV7'] }, hits: [null], every: [2],
    pluck: ['', 'melody', 'melody'], air: [0.3, 0.45], set: sound('jungle', 'pluck'), pick: [['pluck.wave keys', 'pluck.wave bell', 'pluck.wave flute'], ['pluck.delay 0.6'], ['pluck.gain 0.32'], ['pluck.reverb 0.45']],
    bass: ['1 . . . . . . . . . 1 . . . 5> 1', '1 . . . . . 1 . . . . . . . . . | . . . . 1 . . . . . 5 . . . . .', '1 . . . . . . . . . 1 . . . . . | . . . . . . 1 . . . . . 5 . . .'],
  },
  jumpup: {
    tempo: [174, 178], scales: ['minor', 'phrygian'], swing: [0], uneasy: true,
    kick: ['X . . . . . . . . . X . . . . .', 'X . . . . . . . . . X . . . . . | X . . X . . X . . . . . . . . .'], snare: [BACK, `${BACK} | . . . . X . . . . . . . X . X x`],
    hat: ['x . x . x . x . x . x . x . x .', 'x . x . x . x . x . x . x . o .'], ride: ['', 'x . . . x . . . x . . . x . . .'],
    prog: { minor: ['i', 'i i iv i', 'i i VI VII'], major: ['I'] }, hits: [`. . . . . . . . . . . . . . x . | ${R4}`, `x . . . . . . . . . . . . . . . | ${R4}`], every: [2],
    pluck: ['', `${R4} | . . . . . . . . . . . . . 1+ . 1++`], air: [0], set: sound('jumpup', 'bass.wobble', 'bass.wave'),
    pick: [['bass.wobble 6', 'bass.wobble 8', 'bass.wobble 4', 'bass.wobble 12 6'], ['bass.wave growl', 'bass.wave square']],
    bass: ['1+> 1 ~ . . . 1+> 1 ~ . 1 . . . . . | 1+> 1 ~ . . . 1+> 1 ~ . 5+> 5 ~ . . .', '1> 1+ . 1> 1+ . 1 ~ ~ . . . . . . . | 1> 1+ . 1> 1+ . 1 ~ . 1+> 1 ~ . . . .', '1+> 1 . 1+> 1 . 1 . . . 1+> 1 ~ ~ . .'],
  },
  atmospheric: {
    tempo: [164, 170], scales: ['dorian', 'minor', 'lydian'], swing: [0.04, 0.06],
    kick: [`${STEP} | x . . . . . . . . . . x . . . .`, STEP, `${STEP} | . . x . . . . . . . x . . . . .`], snare: ['. . . . x . . , . , . . x . . .', '. . . . x . . , . , . . x . . . | . . . . x . , . . x . . . . x .'],
    hat: ['. . x . x . x . . . x . x . o .', 'x . x . x . x . x . x . x . x .'], ride: ['x . . . . . x . . . . . x . . .', ''],
    prog: { minor: ['i7 VII7', 'i7 IV7'], major: ['I7 vi7', 'I7 iii7'] }, hits: [null], every: [4],
    pluck: ['melody', `5+ . . . . . . . . . . . . . . . | ${R4} | ${R4} | . . . . . . . . 3+ . . . . . . . | ${R4} | ${R4} | ${R4} | ${R4}`, 'arp random 4 x2'], air: [0.5, 0.65], set: sound('atmospheric', 'pad.wave'), pick: [['pad.wave strings', 'pad.wave strings', 'pad.wave choir']],
    bass: ['1 . . . . . . . . . . . . . . . | . . . . . . . . . . 1 . . . . .', '1 . . . . . . . . . 1 . . . . . | . . . . . . . . . . . . 5 . . .'],
  },
  minimaldnb: {
    tempo: [170, 174], scales: ['minor', 'phrygian', 'dorian'], swing: [0, 0.05],
    kick: [`${STEP} | x . . . . . . . . . . . . . . .`, STEP, 'x . . . . . . x . . x . . . . .'], snare: ['. . . . x . . . . . . . x . . .', '. . . . x . . . . . . . x . . . | . . . . x . . . . . . . . . . .'],
    hat: ['. . x . . . x . . . x . . . x .', '. . x . . . x . . . . . . . x .'], perc: [`. . . . . . . x . x . x . . . . | ${R4}`, '. . . x . . . . . . . x . . x .', `${R4} | . . . . . . . . . . . . . x x x`],
    prog: { minor: ['i7', 'i7 i7 VII i7'], major: ['I7'] }, hits: [`. . . . . . . . . . . . . . x . | ${R4}`, `. . . x . . . . . . . . . . . . | ${R4}`], every: [2],
    pluck: [''], air: [0], set: [...sound('minimaldnb', 'perc.wave', 'bass.wave'), 'pad.wave fm', 'pad.decay 0.15', 'pad.cutoff 0.35', 'pad.gain 0.3', 'pad.delay 0.45', 'pad.reverb 0.3'],
    pick: [['perc.wave clave', 'perc.wave rim', 'perc.wave tom'], ['bass.wave square', 'bass.wave round']],
    bass: ['1 ~ . . . . . 1 . 1 . . . . . . | . . . . . . . . . . 1 ~ . . 5> 1', `. . 1 . . . . . . 1 . . . . 1 . | ${R4}`, '1 ~ . . . . . . . . 1 . 1 . . . | . . . . . . . 1 . . . . . . . .'],
  },
  halftime: {
    tempo: [168, 174], scales: ['minor', 'phrygian', 'minor'], swing: [0], uneasy: true,
    kick: ['X . . . . . . . . . . . . . . . | X . . . . . . . . . . x . . . .', 'X . . . . . x . . . . . . . . .', 'X . . . . . . . . . . . . . x . | X . . x . . . . . . . . . . . .'], snare: ['. . . . . . . . X . . . . . . .', '. . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . , x'],
    hat: ['x . . x . . x . . . x . x . . . | x . . . . . x . . x . . . . . . . . x x x x x x', 'x . x . x . x . x . x . x x x x', 'x . . . x . . . x . . . x . . . | x . . . . . . . . . . . x x x x x x x x x x x x'],
    perc: ['. . . . . . . . . . . . . x . .', `. . . . . x . . . . . . . . . . | ${R4}`, ''],
    prog: { minor: ['i VII VI v', 'i', 'i VI'], major: ['I VII'] }, hits: [null], every: [1],
    pluck: ['', `. . . . . . . . . . . . 3+ . . . | ${R4}`], air: [0, 0.2], set: sound('halftime', 'bass.wobble'), pick: [['bass.wobble 2', 'bass.wobble 4', 'bass.wobble 2 6', 'bass.wobble 1']],
    bass: ['1! ~ ~ ~ ~ ~ ~ . . . . . 1 . . .', '1! ~ ~ ~ . . 1 ~ . . . . 5> ~ 1 ~', '1! ~ ~ ~ ~ ~ ~ . . . . . . . . . | 1! ~ ~ . 1 ~ . . . . . 1 ~ . . .'],
  },
};
