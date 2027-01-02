import type { Preset, Recipe } from './types';

export const SONGS: Preset[] = [
  {
    id: 'deepdubstep',
    family: 'dubstep',
    name: '딥 덥스텝',
    en: 'Deep Dubstep',
    title: '맨홀 아래 심장',
    titleEn: 'Heartbeat Under the Manhole',
    desc: '두근거리는 킥과 몸으로 느끼는 낮은 저음',
    tempo: 140,
    code: `// 딥 덥스텝: 두근거리는 킥, 몸으로 느끼는 낮은 저음, 소리보다 넓은 빈자리
tempo 140
scale f phrygian
swing 0.14

kick:  X . . x . . . . . . . . . . . . | X . . x . . . . . . . . . . x . | X . . x . . . . . . . . . . . . | X . . x . . . . . . . x . . . .
snare: . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . . , | . . . . . . . . X . . . . . . . | . . . . . . . . X . . , . . , .
hat:   . . x . . , x . . . x . . x , . | . . x . . , x . . . . x . . x .
perc:  . . . . . . . . . . . x . . x . | . . . . . . . x . x . . . . . .
bass:  1 ~ ~ ~ ~ ~ ~ ~ . . 1 ~ ~ ~ . . | . . 1 ~ ~ ~ ~ . . . 3 ~ 1 ~ . . | 1 ~ ~ ~ ~ ~ ~ ~ . . 1 ~ ~ ~ . . | . . 8> 1 ~ ~ ~ ~ ~ ~ ~ ~ . . . . | 2 ~ ~ ~ ~ ~ ~ ~ . . 2 ~ ~ ~ . . | . . 2 ~ ~ ~ ~ . . . 4 ~ 3 ~ . . | 1 ~ ~ ~ ~ ~ ~ ~ . . 1 ~ ~ ~ . . | . . . . . . . . . . . . . . . .
pad:   chords i i II i every 2
pluck: . . . . . . 1 . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . 1 . . . . . . . 3 . | . . . . . . . . . . . . . . . . | . . . . . . 2 . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . 1 . . . . . . 5 . . | . . . . . . . . . . . . . . . .
air:   0.2

kick.decay 0.35
snare.wave crack
snare.gain 0.5
snare.reverb 0.5
snare.delay 0.15
hat.wave dusty
hat.gain 0.2
perc.wave conga
perc.cutoff 0.4
perc.gain 0.4
perc.reverb 0.5
perc.delay 0.3
bass.cutoff 0.12
bass.decay 0.6
bass.gain 1
pad.wave strings
pad.cutoff 0.25
pad.gain 0.26
pad.reverb 0.8
pluck.wave stab
pluck.cutoff 0.35
pluck.decay 0.2
pluck.delay 0.7
pluck.reverb 0.55
pluck.gain 0.42
`,
  },
  {
    id: 'brostep',
    family: 'dubstep',
    name: '브로스텝',
    en: 'Brostep',
    title: '로봇 이가 빠졌다',
    titleEn: 'Robot Lost a Tooth',
    desc: '으르렁대는 저음과 찢어지는 신스의 말다툼',
    tempo: 150,
    code: `// 브로스텝: 으르렁대는 저음과 찢어지는 신스의 말다툼, 4마디째에 한 박이 쏙 빠져요
tempo 150
scale e minor

kick:  X . . . . . x . . . X . . . . . | X . . . . . . . . . X . . x . . | X . . . . . x . . . X . . . . . | X . . . X . . . . . . . . . . . | X . . . . . x . . . X . . . . . | X . . . . . . . . . X . . x . . | X . . . . . x . . . X . . . . . | X . X . X . X . X X X X . . . .
snare: . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . . . | . . . . . . . . . . . . . . x X | . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . . . | . . . . . . . . X . X . X X X X
hat:   . . x . . . x . . . x . x . x . | . . x . . . x . . . x . o . . .
bass:  8 ~ ~ ~ ~ ~ 1 ~ . . 8 ~ ~ . 10 ~ | 8 ~ ~ ~ 5 ~ ~ ~ . . . . . . . . | 8 ~ ~ ~ ~ ~ 1 ~ . . 8 ~ ~ . 9 ~ | 6 ~ ~ ~ 13 ~ ~ ~ . . . . . . . . | 8 8 8 ~ ~ . 1 ~ . 8 8 8 | 1 ~ ~ ~ 8 ~ ~ ~ . . . . . . . . | 11 ~ ~ ~ 4 . 4 ~ . . 6 ~ ~ . 11 ~ | 5 ~ ~ ~ 12 ~ 5 . . . . . . . . .
pad:   chords i i i VI i i iv v hits X ~ . . . . . . . . . . . . . .
pluck: . . . . . . . . . . . . . . . . | . . . . . . . . . . 8 . 7> 8 5 . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . 12> 8 12> 8 10 5 | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . .

kick.wave punch
kick.decay 0.3
kick.drive 0.3
kick.gain 0.95
snare.wave fat
snare.gain 0.72
snare.reverb 0.25
hat.gain 0.26
bass.wave growl
bass.wobble 4 8 12 16
bass.cutoff 0.5
bass.env 0.9
bass.reso 0.5
bass.drive 0.75
bass.gain 0.9
bass.pump 0.5
pad.wave super
pad.cutoff 0.7
pad.decay 0.2
pad.gain 0.5
pad.reverb 0.3
pluck.wave saw
pluck.cutoff 0.8
pluck.reso 0.5
pluck.drive 0.6
pluck.delay 0.1
pluck.gain 0.5
`,
  },
  {
    id: 'riddim',
    family: 'dubstep',
    name: '리딤',
    en: 'Riddim',
    title: '멈추지 않는 굴착기',
    titleEn: "The Excavator Won't Stop",
    desc: '똑같은 저음을 셋씩 끊어 고집스럽게 반복',
    tempo: 140,
    code: `// 리딤: 똑같은 저음을 셋씩 끊어 고집스럽게 반복해요. 끝에 후진 경고음이 울려요
tempo 140
scale f phrygian

kick:  X . . . . . . . . . . . . . . .
snare: . . . . . . . . X . . . . . . .
hat:   . . . x . . . . . x . . | . . . x . . . . . x . x
perc:  . . . . . . . . . . . . | . . . . . . . . . x . . | . . . . . . . . . . . . | . . . . . . . . . x . x
bass:  1 ~ . 8 ~ . . . . 1 ~ . | 1 ~ . 8 ~ . . . . 1 ~ 2 | 1 ~ . 8 ~ . . . . 1 ~ . | 1 ~ . 8 8 8 . . . 8> 1 ~ | 1 ~ . 8 ~ . . . . 1 ~ . | 1 ~ . 8 ~ . . . . 1 ~ 2 | 1 ~ . 8 ~ . . . . 1 ~ . | 8 8 8 9 9 9 . . . . . .
pluck: . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | 8 ~ . . 8 ~ . . 8 ~ . . 8 ~ . . | 8 ~ . . 8 ~ . . . . . . . . . .

kick.wave punch
kick.gain 1
kick.decay 0.25
snare.wave fat
snare.decay 0.25
snare.gain 0.7
snare.reverb 0.1
hat.wave tight
hat.gain 0.3
perc.wave metal
perc.cutoff 0.35
perc.gain 0.34
perc.drive 0.3
bass.wave growl
bass.wobble 12
bass.cutoff 0.4
bass.env 0.9
bass.reso 0.7
bass.drive 0.8
bass.gain 1
pluck.wave bell
pluck.cutoff 0.3
pluck.decay 0.2
pluck.delay 0
pluck.reverb 0.3
pluck.gain 0.22
`,
  },
  {
    id: 'melodicdubstep',
    family: 'dubstep',
    name: '멜로딕 덥스텝',
    en: 'Melodic Dubstep',
    title: '폭죽 뒤의 고요',
    titleEn: 'After the Last Firework',
    desc: '하늘을 가득 채우는 화음과 벅찬 선율',
    tempo: 145,
    code: `// 멜로딕 덥스텝: 하늘을 가득 채우는 화음과 벅찬 선율, 마지막 마디는 연기만 남아요
tempo 145
scale d major

kick:  X . . . . . . . . . . . . . . . | X . . . . . x . . . x . . . . . | X . . . . . . . . . . . . . . . | X . . . . . x . . . x . . x . . | X . . . . . . . . . . . . . . . | X . . . . . x . . . x . . . . . | X . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . .
snare: . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . x x | . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . . . | . . . . . . . . . . . . . . . .
hat:   x . x . x . x . x . x . x . x . | x . x . x . x . x . x . x x x x | x . x . x . x . x . x . x . x . | x . x . x . x . x . x . x x x x | x . x . x . x . x . x . x . x . | x . x . x . x . x . x . x x x x | x . x . x . x . x . x . x . x . | . . . . . . . . . . . . . . . .
ride:  X . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . .
bass:  6- ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | 6- ~ ~ ~ ~ ~ ~ ~ 6- ~ ~ ~ 6- ~ 5- ~ | 4- ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | 4- ~ ~ ~ ~ ~ ~ ~ 4- ~ ~ ~ 6- ~ 7- ~ | 1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | 1 ~ ~ ~ ~ ~ ~ ~ 1 ~ ~ ~ 1 ~ 7- ~ | 5- ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | 5- ~ ~ ~ . . . . . . . . . . . .
pad:   chords vi IV I V every 2 hits X ~ ~ ~ x ~ x ~ x ~ ~ ~ x ~ x ~ | X ~ ~ ~ x ~ x ~ x ~ x ~ x ~ x ~ | X ~ ~ ~ x ~ x ~ x ~ ~ ~ x ~ x ~ | X ~ ~ ~ x ~ x ~ x ~ x ~ x ~ x ~ | X ~ ~ ~ x ~ x ~ x ~ ~ ~ x ~ x ~ | X ~ ~ ~ x ~ x ~ x ~ x ~ x ~ x ~ | X ~ ~ ~ x ~ x ~ x ~ ~ ~ x ~ x ~ | , ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~
pluck: 10 ~ ~ . 8 . 10 ~ 13 ~ ~ ~ ~ . 12 . | 10 ~ ~ ~ ~ ~ . . 8 . 10 . 12 ~ 10 . | 11 ~ ~ . 8 . 11 ~ 13 ~ ~ ~ ~ . 12 . | 11 ~ ~ ~ ~ ~ . . 13 . 11 . 8 ~ ~ . | 12 ~ ~ . 10 . 12 ~ 15 ~ ~ ~ ~ . 14 . | 12 ~ ~ ~ ~ ~ . . 10 . 12 . 15 ~ ~ . | 14 ~ ~ . 12 . 14 ~ 9+ ~ ~ ~ ~ ~ ~ ~ | ~ ~ ~ ~ ~ ~ . . 12 ~ ~ ~ 9 ~ ~ .
air:   0.25

kick.wave punch
kick.gain 1
snare.wave fat
snare.gain 0.66
snare.reverb 0.5
hat.gain 0.16
ride.decay 1
ride.reverb 0.6
ride.gain 0.22
bass.wave reese
bass.cutoff 0.3
bass.gain 0.66
bass.pump 0.6
pad.wave super
pad.cutoff 0.62
pad.reverb 0.5
pad.gain 0.6
pad.pump 0.7
pluck.wave saw
pluck.cutoff 0.6
pluck.decay 0.5
pluck.reverb 0.5
pluck.delay 0.4
pluck.gain 0.46
`,
  },
  {
    id: 'purple',
    family: 'dubstep',
    name: '퍼플 사운드',
    en: 'Purple Sound',
    title: '포도맛 오락실',
    titleEn: 'Grape Soda Arcade',
    desc: '출렁이는 펑크 베이스와 오락실 신스',
    tempo: 138,
    code: `// 퍼플 사운드: 출렁이는 펑크 베이스, 음을 휘어 부르는 신스, 동전 넣은 오락기 소리
tempo 138
scale f minor
swing 0.16

kick:  X . . . . . x . . . . x . . . . | X . . . . . . . . . x . . x . .
snare: . . . . . . . . X . . . . . . . | . . . . . . . . X . . , . . . .
clap:  . . . . . . . . x . . . . . . .
hat:   x . x . x . x x . . x . x . x . | x . x x x . x . . . x . x x o .
bass:  6 ~ ~ . 6 . 13> 12 . . 10 . 8 . 6 . | 7 ~ ~ . 7 . 14> 11 . . 9 . 7 . 9 . | 1 ~ ~ . 1 . 8> 7 . . 5 . 3 . 5 . | 3 ~ ~ . 3 . 10> 12 . . 10 . 7 . 5 .
pad:   chords VI7 VII i7 III
pluck: 5 ~ 3> 5 8 ~ ~ . 7> 8 ~ 5 3 ~ ~ . | 4 ~ 2> 4 7 ~ ~ . 8> 9 ~ 7 4 ~ ~ . | 5 ~ 3> 5 8 ~ ~ . 10> 12 ~ 10 8 ~ ~ . | 3 5 7 10 12 14 10 12 14 12 10 7 5 3 . . . . . . . . . . | 8 ~ ~ ~ 5 ~ 3> 5 ~ ~ . . 8 . 10 . | 9 ~ ~ ~ 7 ~ 4> 7 ~ ~ . . 9 . 11 . | 12 ~ ~ ~ 10 ~ 8> 10 ~ ~ 8 . 7> 8 5 . | 14 12 10 7 5 3 14 12 10 7 5 3 . . . . . . 3 5 7 10 12 14

kick.wave punch
snare.gain 0.55
clap.gain 0.4
hat.wave tight
hat.gain 0.32
bass.wave square
bass.cutoff 0.3
bass.env 0.6
bass.reso 0.4
bass.decay 0.45
bass.gain 0.8
pad.cutoff 0.4
pad.gain 0.34
pad.pump 0.4
pad.reverb 0.4
pluck.wave saw
pluck.cutoff 0.55
pluck.reso 0.3
pluck.decay 0.4
pluck.delay 0.25
pluck.reverb 0.25
pluck.gain 0.5
`,
  },
  {
    id: 'futuregarage',
    family: 'dubstep',
    name: '퓨처 개러지',
    en: 'Future Garage',
    title: '막차 유리창 낙서',
    titleEn: 'Written on Bus Glass',
    desc: '빗소리 속에서 절뚝이는 드럼과 젖은 목소리',
    tempo: 132,
    code: `// 퓨처 개러지: 빗소리 속에서 절뚝이는 드럼, 말하다 마는 피리 소리, 젖은 합창
tempo 132
scale e minor
swing 0.32
vinyl 0.6

kick:  x . . . . . . . . . x . . . . . | x . . . . . . x . . x . . . . . | x . . . . . . . . . x . . . . . | . . . x . . . . . . x . . . . .
snare: . . . . x . . . . . . . x . . . | . . . . x . . , . . . . x . . , | . . . . x . . . . . . . x . . . | . . . . x . . , . , . . x . . .
hat:   . . x . . , x . . x x . . , x . | . . x , . . x . . . x x . . , x
perc:  . . . . . . . x . . . . . . . . | . . . . . . . . . . . . . . x . | . x . . . . . . . . . . . . . .
bass:  6 ~ ~ ~ ~ . . . . . 6 ~ ~ . . . | 1 ~ ~ ~ ~ . . 1 ~ . . . . . . . | 3 ~ ~ ~ ~ . . . . . 3 ~ ~ . . . | 7 ~ ~ ~ ~ ~ . . . . . . 7> 5 . .
pad:   chords VI7 i7 III7 VII
pluck: . . 8 . . 10> 8 . . . . . 5 ~ . . | . . 8 . . 10> 8 . . . 7 . 5 ~ . . | . . 9 . . 10> 7 . . . . . 5 ~ . . | . . . . . . . . 9 ~ ~ 7> 4 ~ ~ . | . . 8 . . 10> 8 . . . . . . . . . | . . . . . . . . . . 7 . 5 ~ . . | . . 9 . . 10> 7 . . . . . . . . . | . . . . . . . . . . . . . . . .
air:   0.35

kick.wave dusty
kick.gain 0.95
snare.wave dusty
snare.decay 0.25
snare.gain 0.5
snare.reverb 0.45
hat.wave dusty
hat.gain 0.32
perc.wave metal
perc.cutoff 0.75
perc.decay 0.15
perc.gain 0.18
perc.reverb 0.6
perc.delay 0.35
bass.wave reese
bass.cutoff 0.14
bass.gain 0.85
bass.pump 0.4
pad.wave choir
pad.cutoff 0.42
pad.reverb 0.8
pad.gain 0.55
pad.pump 0.5
pluck.wave flute
pluck.cutoff 0.5
pluck.reverb 0.6
pluck.delay 0.5
pluck.gain 0.42
`,
  },
];

/** how "roll a new song" writes each genre of this family; the key is the id of the song above */
export const RECIPES: Record<string, Recipe> = {
  deepdubstep: {
    tempo: [138, 142], scales: ['phrygian', 'minor', 'minor'], swing: [0.08, 0.14, 0.2],
    kick: ['X . . x . . . . . . . . . . . . | X . . x . . . . . . . . . . x .', 'X . . . . . . . . . . x . . . . | X . . . . . x . . . . . . . . .', 'X . . . . . x . . . . . . . . . | . . x . . . . . . . . x . . . .'],
    snare: ['. . . . . . . . X . . . . . . .', '. . . . . . . . X . . . . . . , | . . . . . . . . X . . , . . , .'],
    hat: ['. . x . . , x . . . x . . x , .', 'x . . x . . x . . . x . . x . .', '. . x . . . x , . . x . . . x x?'],
    perc: ['', '. . . . . . . . . . . x . . x . | . . . . . . . x . x . . . . . .', 'x . . x . . . . . . x . .'],
    prog: { minor: ['i', 'i7'], major: ['I'] }, hits: [null], every: [4],
    pluck: ['. . . . . . 1 . . . . . . . . . | . . . . . . . . . . . . . . . .', '. . . 1 . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . 1 . . 1 . . . . . . . . . | . . . . . . . . . . . . . . . .', ''], air: [0.1, 0.25],
    set: ['kick.decay 0.35', 'snare.gain 0.5', 'snare.reverb 0.5', 'snare.delay 0.15', 'hat.wave dusty', 'hat.gain 0.2', 'perc.gain 0.4', 'perc.cutoff 0.4', 'perc.reverb 0.5', 'perc.delay 0.3', 'bass.decay 0.6', 'bass.gain 1', 'pad.wave strings', 'pad.cutoff 0.25', 'pad.gain 0.26', 'pad.reverb 0.8', 'pluck.wave stab', 'pluck.cutoff 0.35', 'pluck.decay 0.2', 'pluck.delay 0.7', 'pluck.reverb 0.55', 'pluck.gain 0.42'],
    pick: [['perc.wave conga', 'perc.wave tom', 'perc.wave rim'], ['snare.wave crack', 'snare.wave dusty'], ['bass.cutoff 0.1', 'bass.cutoff 0.15']],
    bass: ['1- ~ ~ ~ ~ ~ ~ ~ . . 1- ~ ~ ~ . . | . . 1- ~ ~ ~ ~ . . . 5- ~ 1- ~ . .', '1- ~ ~ ~ . . 1- ~ ~ ~ . . . . . . | . . . . 1- ~ ~ ~ . . 1- ~ ~ . . .', '1- ~ ~ ~ ~ ~ . . . . . 1- ~ ~ ~ . | . . 1> 1- ~ ~ ~ ~ ~ ~ . . . . . .'],
  },
  brostep: {
    tempo: [145, 152], scales: ['minor', 'phrygian', 'harmonic'], swing: [0],
    kick: ['X . . . . . x . . . X . . . . . | X . . . . . . . . . X . . x . .', 'X . . x . . . . . . X . . . . . | X . . . . . x . . . X . X . . .', 'X . . . . . . . . . X . . X . .'],
    snare: ['. . . . . . . . X . . . . . . .', '. . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . x x'],
    hat: ['. . x . . . x . . . x . x . x .', '. . x . . . x . . . x . o . . .', 'x . x . x . x . . . x . x x x x'],
    prog: { minor: ['i i i VI', 'i VI iv v', 'i', 'i i VII VI'], major: ['I vi'] }, hits: ['X ~ . . . . . . . . . . . . . .', 'X ~ . x . . x . . . . . . . . .'], every: [1],
    pluck: ['', 'arp up 8 x2', 'melody'], air: [0],
    set: ['kick.wave punch', 'kick.decay 0.3', 'kick.drive 0.3', 'kick.gain 0.95', 'snare.wave fat', 'snare.gain 0.72', 'snare.reverb 0.25', 'hat.gain 0.26', 'bass.wave growl', 'bass.env 0.9', 'bass.reso 0.5', 'bass.gain 0.9', 'bass.pump 0.5', 'pad.wave super', 'pad.cutoff 0.7', 'pad.decay 0.2', 'pad.gain 0.5', 'pad.reverb 0.3', 'pluck.wave saw', 'pluck.decay 0.15', 'pluck.cutoff 0.7', 'pluck.drive 0.5', 'pluck.delay 0.1', 'pluck.gain 0.3'],
    pick: [['bass.wobble 4 8 12 16', 'bass.wobble 8 4 16 12', 'bass.wobble 4 12 8 4', 'bass.wobble 16 8 4 12'], ['bass.drive 0.65', 'bass.drive 0.8'], ['bass.cutoff 0.4', 'bass.cutoff 0.5']],
    bass: ['1+ ~ ~ ~ ~ ~ 1 ~ . . 1+ ~ ~ . 5 ~ | 1+ ~ ~ ~ 5 ~ ~ ~ . . . . . . . .', '1 ~ ~ . 1+ ~ ~ . . . 1+ ~ 1 ~ 1+ ~ | 1+ ~ ~ ~ ~ ~ ~ ~ . . 5 ~ 1+ . . .', '1 ~ ~ ~ ~ ~ ~ ~ . . 1+ ~ 1 ~ . . | 1 1 1 ~ ~ . 5 ~ . 1 1 1'],
  },
  riddim: {
    tempo: [138, 145], scales: ['phrygian', 'minor'], swing: [0],
    kick: ['X . . . . . . . . . . . . . . .', 'X . . . . . . . . . . . . . . . | X . . . . . . . . . . . . . x .', 'X . . . . . x . . . . . . . . .'],
    snare: ['. . . . . . . . X . . . . . . .'],
    hat: ['. . . x . . . . . x . .', '. . . x . . . . . x . . | . . . x . . . . . x . x', 'x . . x . . . . . x . .'],
    perc: ['', '. . . . . . . . . . . . | . . . . . . . . . x . x', '. . . . x . . . . . . .'],
    prog: { minor: ['i'], major: ['I'] }, hits: ['X . . . . . . . . . . . . . . .', 'X . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . .'], every: [4],
    pluck: [''], air: [0],
    set: ['kick.wave punch', 'kick.gain 1', 'kick.decay 0.25', 'snare.wave fat', 'snare.decay 0.25', 'snare.gain 0.7', 'snare.reverb 0.1', 'hat.wave tight', 'hat.gain 0.3', 'perc.cutoff 0.35', 'perc.gain 0.34', 'perc.drive 0.3', 'bass.cutoff 0.4', 'bass.env 0.9', 'bass.reso 0.7', 'bass.gain 1', 'pad.wave super', 'pad.gain 0.14', 'pad.decay 0.15', 'pad.reverb 0.1'],
    pick: [['bass.wave growl', 'bass.wave growl', 'bass.wave square'], ['bass.wobble 12', 'bass.wobble 6', 'bass.wobble 24'], ['bass.drive 0.7', 'bass.drive 0.85'], ['perc.wave metal', 'perc.wave tom', 'perc.wave cowbell']],
    bass: ['1- ~ . 1 ~ . . . . 1- ~ .', '1- ~ . 1 ~ . . . . 1- ~ . | 1- ~ . 1 1 1 . . . 1> 1- ~', '1- . 1 1- . 1 . . . 1- . 1', '1- ~ ~ 1 ~ ~ . . . 1 1- 1'],
  },
  melodicdubstep: {
    tempo: [140, 150], scales: ['major', 'major', 'minor', 'lydian'], swing: [0],
    kick: ['X . . . . . . . . . . . . . . . | X . . . . . x . . . x . . . . .', 'X . . . . . . . . . x . . . . .', 'X . . . . . x . . . . . . . . . | X . . . . . . . . . x . . x . .'],
    snare: ['. . . . . . . . X . . . . . . .', '. . . . . . . . X . . . . . . . | . . . . . . . . X . . . . . x x'],
    hat: ['x . x . x . x . x . x . x . x . | x . x . x . x . x . x . x x x x', 'x . . . x . . . x . . . x . x .'],
    ride: ['', 'X . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . .'],
    prog: { minor: ['VI VII i v', 'i VI III VII', 'VI III VII i'], major: ['vi IV I V', 'IV V vi I', 'I V vi IV'] }, hits: ['X ~ ~ ~ x ~ x ~ x ~ ~ ~ x ~ x ~', 'x ~ ~ ~ ~ ~ x ~ x ~ ~ ~ x ~ x ~', null], every: [1, 2],
    pluck: ['melody', 'melody', 'arp updown 16 x2'], air: [0.2, 0.3],
    set: ['kick.wave punch', 'kick.gain 1', 'snare.wave fat', 'snare.gain 0.66', 'snare.reverb 0.5', 'hat.gain 0.16', 'ride.decay 1', 'ride.reverb 0.6', 'ride.gain 0.22', 'bass.wave reese', 'bass.gain 0.66', 'bass.pump 0.6', 'pad.wave super', 'pad.cutoff 0.62', 'pad.reverb 0.5', 'pad.gain 0.6', 'pad.pump 0.7', 'pluck.decay 0.5', 'pluck.reverb 0.5', 'pluck.delay 0.4', 'pluck.gain 0.42'],
    pick: [['pluck.wave saw', 'pluck.wave saw', 'pluck.wave piano'], ['pluck.cutoff 0.5', 'pluck.cutoff 0.65'], ['bass.cutoff 0.25', 'bass.cutoff 0.35']],
    bass: ['1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~', '1 ~ ~ ~ ~ ~ ~ ~ 1 ~ ~ ~ 1 ~ 1 ~'],
  },
  purple: {
    tempo: [136, 142], scales: ['minor', 'dorian', 'minor'], swing: [0.12, 0.16, 0.2],
    kick: ['X . . . . . x . . . . x . . . . | X . . . . . . . . . x . . x . .', 'X . . x . . . . . . x . . . . .', 'X . . . . . . x . . x . . . . .'],
    snare: ['. . . . . . . . X . . . . . . .', '. . . . . . . . X . . . . . . . | . . . . . . . . X . . , . . . .'], clap: ['. . . . . . . . x . . . . . . .'],
    hat: ['x . x . x . x x . . x . x . x .', 'x . x x x . x . . . x . x x o .', 'x x . x x . x . . x x . x . x .'],
    prog: { minor: ['VI7 VII i7 III', 'i7 III7 VI7 VII', 'i7 VII7', 'i7 iv7 VII7 III7'], major: ['I7 vi7 ii7 V7'] }, hits: [null, 'x ~ ~ . . . x ~ . . . . . . . .'], every: [1],
    pluck: ['melody', 'melody', 'arp updown 24 x2', 'arp up 12 x3'], air: [0],
    set: ['kick.wave punch', 'snare.gain 0.55', 'clap.gain 0.4', 'hat.wave tight', 'hat.gain 0.32', 'bass.env 0.6', 'bass.reso 0.4', 'bass.decay 0.45', 'bass.gain 0.8', 'pad.cutoff 0.4', 'pad.gain 0.36', 'pad.pump 0.4', 'pad.reverb 0.4', 'pluck.wave saw', 'pluck.reso 0.3', 'pluck.decay 0.4', 'pluck.delay 0.25', 'pluck.reverb 0.25', 'pluck.gain 0.42'],
    pick: [['bass.wave square', 'bass.wave saw', 'bass.wave acid'], ['bass.cutoff 0.25', 'bass.cutoff 0.35'], ['pluck.cutoff 0.5', 'pluck.cutoff 0.6'], ['bass.wobble 0', 'bass.wobble 0', 'bass.wobble 6']],
    bass: ['1 ~ ~ . 1 . 1+> 5 . . 1+ . 5 . 1 .', '1 ~ . 1 . . 1+ . . . 5 . 1> 1+ . .', '1 ~ ~ . . . 1 . . . 1+ . 5> 1 . 1'],
  },
  futuregarage: {
    tempo: [128, 136], scales: ['minor', 'dorian', 'minor', 'major'], swing: [0.26, 0.32, 0.38], vinyl: [0.45, 0.65],
    kick: ['x . . . . . . . . . x . . . . . | x . . . . . . x . . x . . . . .', 'x . . . . . . . . . . x . . . .', 'x . . . . . . . . . x . . . . . | . . . x . . . . . . x . . . . .'],
    snare: ['. . . . x . . . . . . . x . . .', '. . . . x . . , . . . . x . . ,', '. . . . x . . . . , . . x . . .'],
    hat: ['. . x . . , x . . x x . . , x .', '. . x , . . x . . . x x . . , x', '. x x . . . x . . , x . . x x .'],
    perc: ['', '. . . . . . . x . . . . . . . . | . . . . . . . . . . . . . . x .', 'x . . . . . . . . . . . .'],
    prog: { minor: ['VI7 i7 III7 VII', 'i7 VI7', 'i7 v7 VI7 VII7', 'VI7 VII7 i7 i7'], major: ['IV7 iii7 vi7 I7', 'I7 vi7'] }, hits: [null], every: [1, 2],
    pluck: ['melody'], air: [0.3, 0.4],
    set: ['kick.wave dusty', 'kick.gain 0.95', 'snare.wave dusty', 'snare.decay 0.25', 'snare.gain 0.5', 'snare.reverb 0.45', 'hat.wave dusty', 'hat.gain 0.32', 'perc.cutoff 0.7', 'perc.decay 0.15', 'perc.gain 0.18', 'perc.reverb 0.6', 'perc.delay 0.35', 'bass.cutoff 0.14', 'bass.gain 0.85', 'bass.pump 0.4', 'pad.cutoff 0.42', 'pad.reverb 0.8', 'pad.gain 0.55', 'pad.pump 0.5', 'pluck.cutoff 0.45', 'pluck.reverb 0.6', 'pluck.delay 0.5', 'pluck.gain 0.38'],
    pick: [['pluck.wave flute', 'pluck.wave keys', 'pluck.wave bell'], ['pad.wave choir', 'pad.wave strings'], ['bass.wave reese', 'bass.wave round'], ['perc.wave metal', 'perc.wave clave']],
    bass: ['1 ~ ~ ~ ~ . . . . . 1 ~ ~ . . .', '1 ~ ~ ~ . . . 1 ~ . . . . . . .', '. . . 1 ~ ~ ~ . . . 1 ~ ~ . . .'],
  },
};
