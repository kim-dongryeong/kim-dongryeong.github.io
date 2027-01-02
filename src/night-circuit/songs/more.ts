import type { Preset, Recipe } from './types';

export const SONGS: Preset[] = [
  {
    id: 'synth',
    family: 'more',
    name: '신스웨이브',
    en: 'Synthwave',
    title: '야자수 주유소',
    titleEn: 'Palm Tree Gas Station',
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
    family: 'more',
    name: '브레이크비트',
    en: 'Breakbeat',
    title: '스프레이 마르기 전',
    titleEn: 'Before the Paint Dries',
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

/** how "roll a new song" writes each genre of this family; the key is the id of the song above */
export const RECIPES: Record<string, Recipe> = {
  synth: {
    tempo: [96, 112], scales: ['minor', 'minor', 'dorian'], swing: [0],
    kick: ['x . . . x . . . x . . . x . . .', 'x . . . . . . . x . . . . . . .'], snare: ['. . . . X . . . . . . . X . . .'],
    hat: ['x . x . x . x . x . x . x . x .', 'x x x x x x x x x x x x x x x x'],
    prog: { minor: ['i VI III VII', 'i VII VI VII', 'VI VII i i'], major: ['I V vi IV'] }, hits: [null], every: [1],
    pluck: ['arp up 16 x2', 'arp updown 16 x2', 'arp up 8 x3'], air: [0], set: ['snare.reverb 0.55', 'snare.decay 0.6', 'hat.gain 0.16', 'pad.cutoff 0.5', 'pad.reverb 0.6', 'pluck.cutoff 0.5', 'pluck.delay 0.45', 'bass.cutoff 0.4', 'snare.fill 8'],
    bass: ['1 . 1 . 1 . 1 . 1 . 1 . 1 . 1 .', '1 1 . 1 1 . 1 1 1 1 . 1 1 . 1+ 1'],
  },
  break: {
    tempo: [134, 148], scales: ['minor', 'dorian'], swing: [0.06, 0.12],
    kick: ['x . . . . . . . . . x . . . . .', 'x . x . . . . . . . x . . x? . .'],
    snare: ['. . . . X . . x? . x? . . X . . x?', '. . . . X . . x . . . . X . x? .'],
    hat: ['x . x . x . o . x . x . x . o .', 'x x x? x x . x x x x x? x x . o .'],
    prog: { minor: ['i7 VI7', 'i7 iv7', 'i VII VI VI'], major: ['I7 vi7 ii7 V7', 'I V vi IV', 'IV7 iii7 vi7 I7', 'I7 iii7 IV7 V7'] }, hits: [null, 'x . . . . . . . . . . x . . . .'], every: [2],
    pluck: ['melody', 'arp random 12 x2'], air: [0.3], set: ['hat.gain 0.22', 'pad.cutoff 0.4', 'pad.reverb 0.7', 'bass.cutoff 0.22', 'bass.decay 0.6', 'pluck.delay 0.5', 'snare.vary 0.15'],
    bass: ['1 ~ ~ ~ ~ ~ . . . . 1 ~ ~ . . .', '1 ~ ~ . . . . 1 . . 5 ~ ~ . . .'],
  },
};
