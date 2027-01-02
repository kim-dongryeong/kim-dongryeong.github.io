import type { Preset, Recipe } from './types';

export const SONGS: Preset[] = [
  {
    id: 'fullon',
    family: 'psy',
    name: '풀온 싸이트랜스',
    en: 'Full-on Psytrance',
    title: '로켓에 탄 고무공',
    titleEn: 'Rubber Ball Rocket',
    desc: '공처럼 점점 빨리 튀는 신스와 쉼 없이 구르는 베이스',
    tempo: 145,
    code: `// 풀온 싸이트랜스: 떨어뜨린 공처럼 점점 촘촘하게 튀는 신스, 킥 사이를 꽉 채우는 베이스
tempo 145
scale f# minor

kick:  X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . . . . .
snare: . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . , x x | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . , . , . x . x . x x x x X X X X
clap:  . . . . x . . . . . . . x . . .
hat:   x , O , x , O , x , O , x , O x
bass:  . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 3 4 5 | . 6 6 6 . 6 6 6 . 6 6 6 . 6 6 6 | . 6 6 6 . 6 6 6 . 6 6 6 . 6 5 6 | . 7- 7- 7- . 7- 7- 7- . 7- 7- 7- . 7- 7- 7- | . 7- 7- 7- . 7- 7- 7- . 7- 7- 7- . . . .
pad:   chords i i VI VII every 2 hits . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . x . . . x . . . x . . . x . | . . x . . . x . . . x . . x . x | . . x . . . x . . . x . . . x . | . . x . . . x . . . x . . x . x | . . x . . . x . . . x . . . x . | . . x . . . x . . . x . . . . .
pluck: 1> 8! ~ . . . 1> 5 ~ . 1> 3 . 1> 2 1 | 8 . 7 8 5 . 7 . 8 . 9 10 8 . 7 5 | 1> 8! ~ . . . 1> 5 ~ . 1> 3 . 1> 2 1 | 8 7 5 8 7 5 10 9 8 10 9 8 12 10 8 12 10 8 7 5 3 5 7 8 | 3> 10! ~ . . . 3> 8 ~ . 3> 6 . 3> 4 3 | 10 . 8 10 6 . 8 . 10 . 11 12 10 . 8 6 | 4> 11! ~ . . . 4> 9 ~ . 4> 7 . 4> 5 4 | 11 9 7 11 9 7 12 11 9 12 11 9 14 ~ ~ ~ ~ ~ ~ ~ ~ . . .

kick.wave punch
kick.decay 0.45
snare.gain 0.3
snare.wave crack
clap.gain 0.46
clap.reverb 0.2
hat.gain 0.26
bass.wave saw
bass.cutoff 0.36
bass.decay 0.14
bass.gain 0.66
bass.pump 0.2
pad.wave super
pad.cutoff 0.5
pad.decay 0.2
pad.gain 0.5
pad.pump 0.4
pad.reverb 0.5
pluck.wave saw
pluck.cutoff 0.42
pluck.reso 0.45
pluck.env 0.6
pluck.decay 0.28
pluck.sweep 16
pluck.delay 0.35
pluck.reverb 0.25
pluck.gain 0.75
kick.gain 1.05
`,
  },
  {
    id: 'progpsy',
    family: 'psy',
    name: '프로그레시브 싸이트랜스',
    en: 'Progressive Psytrance',
    title: '사막을 걷는 그림자',
    titleEn: 'Long Shadows, Slow Desert',
    desc: '엇박으로 누르는 깊은 베이스와 그림자처럼 따라오는 피리',
    tempo: 137,
    code: `// 프로그레시브 싸이트랜스: 엇박 베이스가 걷고, 피리가 부른 말을 한 옥타브 아래 그림자가 더 길게 따라 해요
tempo 137
scale g phrygian

kick:  X . . . X . . . X . . . X . . .
clap:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . x . . .
hat:   . . x . . . x . . . x . . . x , | . . x . . . x . . . x . . , x .
perc:  , , x , , , x , , , x , , x , ,
bass:  . . 1 . . . 1 . . . 1 . . . 1 . | . . 1 . . . 1 . . . 1 . . . 1 1 | . . 1 . . . 1 . . . 1 . . . 1 . | . . 1 . . . 1 . . . 1 . . 1 3 1 | . . 2 . . . 2 . . . 2 . . . 2 . | . . 2 . . . 2 . . . 2 . . . 2 1 | . . 1 . . . 1 . . . 1 . . . 1 . | . . 1 . . . 1 . . . 1 . . 7- . .
pad:   chords i i II i every 2
pluck: 8 ~ ~ ~ ~ ~ 9 8 7 ~ ~ ~ 5 ~ ~ ~ | . . . . . . . . . . . . . . . . | 1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 2 ~ 1 ~ | 7- ~ ~ ~ ~ ~ ~ ~ 5- ~ ~ ~ ~ ~ . . | 9 ~ ~ ~ ~ ~ 11 10 9 ~ ~ ~ 6 ~ ~ ~ | . . . . . . . . . . . . . . . . | 3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ 2 ~ 3 ~ | 1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ . . . .

kick.decay 0.5
kick.cutoff 0.52
clap.gain 0.55
clap.reverb 0.6
clap.delay 0.4
hat.gain 0.5
hat.decay 0.28
perc.wave shaker
perc.gain 0.5
bass.wave saw
bass.cutoff 0.24
bass.decay 0.45
bass.gain 0.85
bass.pump 0.25
pad.wave strings
pad.cutoff 0.35
pad.gain 0.5
pad.pump 0.5
pad.reverb 0.75
pad.sweep 16
pluck.wave flute
pluck.cutoff 0.45
pluck.decay 0.5
pluck.delay 0.45
pluck.reverb 0.55
pluck.gain 0.42
`,
  },
  {
    id: 'goa',
    family: 'psy',
    name: '고아 트랜스',
    en: 'Goa Trance',
    title: '모래 위 만화경',
    titleEn: 'Kaleidoscope in the Sand',
    desc: '앞뒤가 거울처럼 뒤집히는 동양풍 가락',
    tempo: 142,
    code: `// 고아 트랜스: 쉬지 않는 동양풍 가락이 두 마디를 가고, 다음 두 마디는 거울처럼 거꾸로 돌아와요
tempo 142
scale e harmonic

kick:  X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . x
clap:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . x x
hat:   x , O , x , O , x , O , x x O ,
perc:  . . x . . x . , . . x . . x , . | . . x . . x . , . x . x . x x .
bass:  . 1 1 1+ . 1 1 1+ . 1 1 1+ . 1 1+ 1 | . 5- 5- 5 . 5- 5- 5 . 5- 5- 5 . 5- 5 5- | . 5- 5- 5 . 5- 5- 5 . 5- 5- 5 . 5- 5 5- | . 1 1 1+ . 1 1 1+ . 1 1 1+ . 1 1+ 1 | . 6- 6- 6 . 6- 6- 6 . 6- 6- 6 . 6- 6 6- | . 4 4 4+ . 4 4 4+ . 4 4 4+ . 4 4+ 4 | . 4 4 4+ . 4 4 4+ . 4 4 4+ . 4 4+ 4 | . 5- 5- 5 . 5- 5- 5 . 5- 5- 5 . 5- 5 7-
pad:   chords i V V i VI iv iv V
pluck: 1 5 8 5 6 5 8 7 1 5 8 10 9 8 7 5 | 5 7 9 7 5 6 7 5 9 8 7 6 5 7 6 7 | 7 6 7 5 6 7 8 9 5 7 6 5 7 9 7 5 | 5 7 8 9 10 8 5 1 7 8 5 6 5 8 5 1 | 6 8 10 8 6 10 9 8 6 8 12 11 10 9 8 7 | 4 6 8 11 10 8 9 8 4 6 8 6 5 6 9 8 | 8 9 6 5 6 8 6 4 8 9 8 10 11 8 6 4 | 7 8 9 10 11 12 9 7 11 9 7 9 5 9 7 5

kick.wave punch
kick.decay 0.5
clap.gain 0.44
clap.reverb 0.3
hat.gain 0.24
perc.wave conga
perc.gain 0.46
perc.reverb 0.3
bass.wave saw
bass.cutoff 0.3
bass.decay 0.18
bass.gain 0.6
pad.wave strings
pad.cutoff 0.45
pad.gain 0.42
pad.reverb 0.7
pad.pump 0.3
pluck.wave saw
pluck.cutoff 0.3
pluck.reso 0.6
pluck.env 0.6
pluck.decay 0.18
pluck.drive 0.2
pluck.sweep 16
pluck.delay 0.42
pluck.reverb 0.3
pluck.gain 0.58
kick.gain 1.05
`,
  },
  {
    id: 'forest',
    family: 'psy',
    name: '포레스트 싸이트랜스',
    en: 'Forest Psytrance',
    title: '버섯이 속삭인다',
    titleEn: 'What the Mushrooms Said',
    desc: '축축한 숲 바닥에서 불쑥 속삭이는 작은 소리들',
    tempo: 150,
    code: `// 포레스트 싸이트랜스: 어둡고 눅눅한 저음, 말소리처럼 불규칙하게 속삭이는 신스, 나뭇가지 부러지는 소리
tempo 150
scale f phrygian

kick:  x . . . x . . . x . . . x . . .
hat:   . , x , . , x . . , x , . , x , | . , x , . , x . . , x , , , x ,
perc:  . . x . . . . , . x . . . . . . | . . . . . x . . , . . . . x . x | . . x . . . . , . x . . . . . . | , . . . x . , . . . x . . . . .
bass:  . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 . 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . . 1 1 1 1 . . 1 1 1 1 . . 1 1 1 1 . . 1 1 2 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 . 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 . 1 . . . .
pad:   chords i every 8
pluck: . . . . . 5> 6> 5 . . . . . . . . | . . 3 2 . . 3> 1 . . . . . . . . | . . . . . . . . . . . 8> 7> 8 . 5 | . . . . . . . . . . . . . . . . | . 2> 3 . 2 1 . . . . . . . . . . | . . . . . . . . . 5> 6> 5 . 3 . . | . . . . . . . . . . . . . . . . | . . 1 . 1> 2> 1 . . . . . 8> 2 1 .
air:   0.35

kick.wave punch
kick.cutoff 0.44
kick.decay 0.5
hat.wave tight
hat.gain 0.5
perc.wave clave
perc.cutoff 0.3
perc.decay 0.25
perc.gain 0.48
perc.reverb 0.55
perc.delay 0.3
perc.vary 0.15
bass.wave saw
bass.cutoff 0.17
bass.decay 0.1
bass.gain 0.56
pad.wave choir
pad.cutoff 0.28
pad.gain 0.44
pad.reverb 0.95
pad.sweep 8
air.gain 0.5
pluck.wave saw
pluck.cutoff 0.18
pluck.reso 0.75
pluck.env 0.75
pluck.decay 0.15
pluck.delay 0.6
pluck.reverb 0.6
pluck.vary 0.2
pluck.gain 0.75
kick.gain 1.1
hat.decay 0.4
`,
  },
  {
    id: 'darkpsy',
    family: 'psy',
    name: '다크 싸이트랜스',
    en: 'Dark Psytrance',
    title: '눈 뜬 늪',
    titleEn: 'The Swamp Blinked',
    desc: '모든 소리가 눈 깜빡이듯 한순간 사라졌다 돌아오는 어둠',
    tempo: 160,
    code: `// 다크 싸이트랜스: 일부러 부딪히는 음들, 그리고 네 마디에 한 번 모든 소리가 눈 깜빡이듯 사라져요
tempo 160
scale e locrian

kick:  X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . . . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . . . . . X . X X
snare: . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . x . | . . . . . . . . . . . . . . . . | . . . . . . x x . x . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . x . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . . . . . . . . . x x x x X X X X
hat:   . x O x . x O x . x O x . x O x | . x O x . x O x . x O x . x O x | . x O x . x O x . x O x . x O x | . x O x . x O x . x . . . . . . | . x O x . x O x . x O x . x O x | . x O x . x O x . x O x . x O x | . x O x . x O x . x O x . x O x | . x O x . x . . . . . . . x O x
perc:  . . . x . . x . . . . . . . x . | . . . . . x . . . . x . . . . . | . . . x . . x . . . . . . . x . | . . . . . . . x . . . . . . . .
bass:  . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 2 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 . . . . . . | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 5 4 2 | . 2 2 2 . 2 2 2 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 . . . . . . . 5 2 1
pad:   chords i II every 4 hits . . . . . . . . . . . . . . . . | . . . x . . x . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . x . . . . . . . . . . . . | x . . . . . . . . . . . . . . . | . . . x . . x . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . .
pluck: 1 . . 5> 1 . . . . . 9> 8 . . . . | . . 2> 5 . . . . 12 . 11 . 9 . 8 . | 1 . . 5> 1 . . . . . 9> 8 . . . . | 5> 12 5> 12 . . 9 8 . . . . . . . . | . . . . 2 . . 5> 2 . . . . 9> 12 . | 8 . 9 . 8 . 12 . . . . . . . . . | 1 . . 5> 1 . . . . . 9> 8 . 5> 2 . | 12> 5 9> 2 8 . . . . . . . . . 5> 1

kick.wave punch
kick.cutoff 0.58
kick.decay 0.4
kick.drive 0.3
snare.wave crack
snare.gain 0.3
snare.drive 0.3
snare.reverb 0.15
hat.gain 0.24
hat.decay 0.2
perc.wave metal
perc.cutoff 0.35
perc.gain 0.36
perc.drive 0.4
perc.reverb 0.2
bass.wave saw
bass.cutoff 0.34
bass.decay 0.08
bass.drive 0.4
bass.gain 0.6
pad.cutoff 0.35
pad.reso 0.5
pad.decay 0.3
pad.drive 0.5
pad.gain 0.34
pad.reverb 0.35
pluck.wave saw
pluck.cutoff 0.26
pluck.reso 0.7
pluck.env 0.7
pluck.decay 0.3
pluck.drive 0.5
pluck.delay 0.2
pluck.reverb 0.2
pluck.gain 0.44
kick.gain 1.05
`,
  },
  {
    id: 'hitech',
    family: 'psy',
    name: '하이테크 싸이트랜스',
    en: 'Hi-Tech Psytrance',
    title: '벌집 속 컴퓨터',
    titleEn: 'Computer Full of Bees',
    desc: '숨 돌릴 틈 없이 빠른 박자와 벌떼처럼 떠는 전자음',
    tempo: 184,
    code: `// 하이테크 싸이트랜스: 1분에 184박, 32분음표로 떠는 벌떼 소리, 박자 사이에 끼어드는 전자 오류음
tempo 184
scale a phrygian

kick:  X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . X . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . . . . . X . . . . . . . X . . . X . . . X . X . X X X X
snare: . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . x | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . . . . . . . . . x . . . x x x x x x x x
hat:   . . O . . . O . . . O . . . O . | . . . . O . . . . . . . O . . . . . . . O . . . x x x x x x x x
perc:  . . . . . . . . . . . x . . . . | . . . . . . . x . x . . . . . . | . . . . . . . . . . . x . . . . | . . . x . . . . . . . . . . . .
bass:  . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1+ | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 3 . 2 | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 1+ 1 1+ | . 2 2 2 . 2 2 2 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . . . .
pad:   chords i every 8 hits . . . . . . . . . . . . . . . . | . . . . . . . . . . x . x . . . | . . . . . . . . . . . . . . . . | . . . . . . x . . . . . . . . .
pluck: 8 9 8 9 8 9 8 9 . . . . . . . . . . . . 5 . 8 . 12 . . . . . . . | . . . . . . . . 1 . 8 . . . 15 . . . . . 8 7 8 7 8 7 8 7 . . . . | 10 11 10 11 10 11 10 11 . . . . . . . . . . . . 12 . 8 . 5 . . . . . . . | . . 3 . 10 . . 8 . . 1 . 8 5 3 1 8 5 3 1 9 5 3 1 | 12 13 12 13 12 13 12 13 11 12 11 12 11 12 11 12 . . . . . . . . 15 . . . 8 . . . | . . . . . . . . 1 . 8 . . . 15 . . . . . 8 7 8 7 8 7 8 7 . . . . | 9 10 9 10 9 10 9 10 . . . . . . . . 8 9 8 9 8 9 8 9 . . . . . . . . | 15 . 12 . 10 . 8 . 12 . 10 . 8 . 5 . 10 8 5 3 8 5 3 1 9 8 7 5 3 2 1 .

kick.wave punch
kick.cutoff 0.64
kick.decay 0.2
kick.drive 0.2
snare.wave crack
snare.gain 0.34
snare.decay 0.2
snare.reverb 0.08
hat.wave tight
hat.gain 0.4
perc.wave cowbell
perc.cutoff 0.8
perc.decay 0.1
perc.gain 0.42
perc.delay 0.2
bass.wave saw
bass.cutoff 0.44
bass.decay 0.03
bass.gain 0.66
pad.wave fm
pad.cutoff 0.7
pad.decay 0.08
pad.gain 0.5
pad.reverb 0.15
pluck.wave saw
pluck.cutoff 0.56
pluck.reso 0.5
pluck.env 0.55
pluck.decay 0.1
pluck.delay 0.15
pluck.reverb 0.1
pluck.gain 0.75
kick.gain 1.05
`,
  },
  {
    id: 'uplifting',
    family: 'psy',
    name: '업리프팅 트랜스',
    en: 'Uplifting Trance',
    title: '구름 위 활주로',
    titleEn: 'Runway Above the Clouds',
    desc: '화음을 타고 계속 올라가다 날아오르는 넓은 멜로디',
    tempo: 138,
    code: `// 업리프팅 트랜스: 넓은 화음 위로 가락이 한 칸씩 올라가고, 8마디에서 활주로를 달리듯 떠올라요
tempo 138
scale a minor

kick:  X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . . . . . . . . .
snare: . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . , . x x | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | , . . . , . . . , . . . , . . . | , . , . , . , . , . , . , . , . x . x . x . x . x x x x X X X X
clap:  . . . . x . . . . . . . x . . .
hat:   x , O , x , O , x , O , x , O ,
ride:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . x . . . x . . . x . . . x . | . . x . . . x . . . x . . . x . | . . x . . . x . . . x . . . x . | . . x . . . x . . . . . . . . .
bass:  . . 6- 6- . . 6- 6- . . 6- 6- . . 6- 6 | . . 7- 7- . . 7- 7- . . 7- 7- . . 7- 7 | . . 1 1 . . 1 1 . . 1 1 . . 1 1+ | . . 1 1 . . 1 1 . . 1 1 . . 1 5- | . . 6- 6- . . 6- 6- . . 6- 6- . . 6- 6 | . . 7- 7- . . 7- 7- . . 7- 7- . . 7- 7 | . . 3 3 . . 3 3 . . 3 3 . . 3 3+ | . . 5- 5- . . 5- 5- 5- ~ ~ ~ ~ ~ ~ ~
pad:   chords VI VII i i VI VII III v
pluck: 8 ~ ~ 6 ~ ~ 8 ~ 10 ~ ~ ~ 9 ~ 8 ~ | 9 ~ ~ 7 ~ ~ 9 ~ 11 ~ ~ ~ 9 ~ 7 ~ | 8 ~ ~ 10 ~ ~ 12 ~ 10 ~ ~ ~ 9 ~ 8 ~ | 12 ~ ~ ~ ~ ~ ~ ~ 8 9 10 12 10 9 8 . | 10 ~ ~ 8 ~ ~ 10 ~ 13 ~ ~ ~ 12 ~ 10 ~ | 11 ~ ~ 9 ~ ~ 11 ~ 14 ~ ~ ~ 13 ~ 11 ~ | 14 ~ ~ 12 ~ ~ 10 ~ 12 ~ ~ ~ ~ ~ ~ ~ | 5 7 9 12 7 9 12 7+ 9 12 7+ 9+ 12 7+ 9+ 12+

kick.decay 0.4
kick.cutoff 0.55
snare.gain 0.32
snare.reverb 0.35
clap.gain 0.54
clap.reverb 0.35
hat.gain 0.28
ride.gain 0.26
bass.wave saw
bass.cutoff 0.34
bass.decay 0.35
bass.gain 0.62
bass.pump 0.3
pad.wave super
pad.cutoff 0.55
pad.gain 0.78
pad.pump 0.7
pad.reverb 0.65
pad.delay 0.15
pluck.wave saw
pluck.cutoff 0.55
pluck.env 0.5
pluck.decay 0.5
pluck.pump 0.25
pluck.delay 0.42
pluck.reverb 0.5
pluck.gain 0.74
`,
  },
];

/** how "roll a new song" writes each genre of this family; the key is the id of the song above */
export const RECIPES: Record<string, Recipe> = {
  fullon: {
    tempo: [142, 148], scales: ['minor', 'phrygian', 'harmonic'], swing: [0],
    kick: ['X . . . X . . . X . . . X . . .', 'X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . . . . .'],
    snare: ['', '. . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . , x x'],
    clap: ['. . . . x . . . . . . . x . . .'],
    hat: ['x , O , x , O , x , O , x , O x', '. . O . . . O . . . O . . . O .', '. x O x . x O x . x O x . x O x'],
    prog: { minor: ['i', 'i i VI VII', 'i VI VII i', 'i VII'], major: ['I'] }, hits: ['. . x . . . x . . . x . . . x .', '. . x . . x . . . . x . . x . .', null], every: [2],
    pluck: ['arp up 16 x2', 'arp updown 16 x2', 'arp random 16 x2', 'arp up 24 x2', 'melody'], air: [0],
    set: ['kick.wave punch', 'kick.decay 0.45', 'snare.gain 0.3', 'snare.wave crack', 'clap.gain 0.46', 'clap.reverb 0.2', 'hat.gain 0.26', 'bass.wave saw', 'bass.cutoff 0.36', 'bass.decay 0.14', 'bass.gain 0.66', 'bass.pump 0.2', 'pad.wave super', 'pad.cutoff 0.5', 'pad.decay 0.2', 'pad.gain 0.5', 'pad.pump 0.4', 'pad.reverb 0.5', 'pluck.wave saw', 'pluck.cutoff 0.42', 'pluck.env 0.6', 'pluck.delay 0.35', 'pluck.reverb 0.25', 'pluck.gain 0.75', 'kick.gain 1.05'],
    pick: [['pluck.reso 0.35', 'pluck.reso 0.5'], ['pluck.decay 0.15', 'pluck.decay 0.28'], ['pluck.sweep 8', 'pluck.sweep 16']],
    bass: ['. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1', '. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1+ 1'],
  },
  progpsy: {
    tempo: [134, 140], scales: ['phrygian', 'minor'], swing: [0],
    kick: ['X . . . X . . . X . . . X . . .'],
    clap: ['', '. . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . x . . .', '. . . . . . . . . . . . x . . .'],
    hat: ['. . x . . . x . . . x . . . x ,', '. . x . . . x , . . x . . , x .'],
    perc: [', , x , , , x , , , x , , x , ,', ', x , , x , , x , , x , , x , ,', '. . , . . x . . . . , . x . . .'],
    prog: { minor: ['i i II i', 'i VI', 'i', 'i VII'], major: ['I'] }, hits: [null], every: [2],
    pluck: ['melody', 'melody', 'arp random 4 x2'], air: [0, 0.15],
    set: ['kick.decay 0.5', 'kick.cutoff 0.52', 'clap.gain 0.55', 'clap.reverb 0.6', 'clap.delay 0.4', 'hat.gain 0.5', 'hat.decay 0.28', 'perc.gain 0.5', 'bass.wave saw', 'bass.cutoff 0.24', 'bass.decay 0.45', 'bass.gain 0.85', 'bass.pump 0.25', 'pad.wave strings', 'pad.cutoff 0.35', 'pad.gain 0.5', 'pad.pump 0.5', 'pad.reverb 0.75', 'pluck.cutoff 0.45', 'pluck.decay 0.5', 'pluck.delay 0.45', 'pluck.reverb 0.55', 'pluck.gain 0.42'],
    pick: [['pluck.wave flute', 'pluck.wave bell', 'pluck.wave keys'], ['perc.wave shaker', 'perc.wave conga'], ['pad.sweep 8', 'pad.sweep 16']],
    bass: ['. . 1 . . . 1 . . . 1 . . . 1 .', '. . 1 . . . 1 . . . 1 . . . 1 . | . . 1 . . . 1 . . . 1 . . . 1 1', '. . 1 1 . . 1 1 . . 1 1 . . 1 1'],
  },
  goa: {
    tempo: [136, 146], scales: ['harmonic', 'harmonic', 'phrygian'], swing: [0],
    kick: ['X . . . X . . . X . . . X . . .'],
    clap: ['', '. . . . x . . . . . . . x . . .'],
    hat: ['x , O , x , O , x , O , x x O ,', '. . O . . . O . . . O . . . O .', 'x x O x x x O x x x O x x x O x'],
    perc: ['. . x . . x . , . . x . . x , .', 'x . . x . . x . . x . . x . x .', '. , . x . , . x . , x x . , . x'],
    prog: { minor: ['i V V i', 'i iv V i', 'i VI iv V', 'i II i i'], major: ['I'] }, hits: [null], every: [1, 2],
    pluck: ['arp updown 16 x3', 'arp random 16 x2', 'arp up 16 x3', 'arp updown 12 x3'], air: [0, 0.1],
    set: ['kick.wave punch', 'kick.decay 0.5', 'clap.gain 0.44', 'clap.reverb 0.3', 'hat.gain 0.24', 'perc.gain 0.46', 'perc.reverb 0.3', 'bass.wave saw', 'bass.cutoff 0.3', 'bass.decay 0.18', 'bass.gain 0.6', 'pad.wave strings', 'pad.cutoff 0.45', 'pad.gain 0.42', 'pad.reverb 0.7', 'pad.pump 0.3', 'pluck.wave saw', 'pluck.cutoff 0.3', 'pluck.env 0.6', 'pluck.drive 0.2', 'pluck.sweep 16', 'pluck.delay 0.42', 'pluck.reverb 0.3', 'pluck.gain 0.58', 'kick.gain 1.05'],
    pick: [['pluck.reso 0.5', 'pluck.reso 0.6', 'pluck.reso 0.7'], ['pluck.decay 0.12', 'pluck.decay 0.22'], ['perc.wave conga', 'perc.wave tom']],
    bass: ['. 1 1 1+ . 1 1 1+ . 1 1 1+ . 1 1+ 1', '. 1 1+ 1 . 1 1+ 1 . 1 1+ 1 . 1 1+ 1', '. 1 1 1 . 1 1 1 . 1 1 1+ . 1 1 1+'],
  },
  forest: {
    tempo: [146, 154], scales: ['phrygian', 'locrian'], swing: [0], uneasy: true,
    kick: ['x . . . x . . . x . . . x . . .'],
    hat: ['. , x , . , x . . , x , . , x ,', '. , x , . , x . . , x , , , x ,', '. . x . . . x . . . x . . , x .'],
    perc: ['. . x . . . . , . x . . . . . . | . . . . . x . . , . . . . x . x', '. . . . . . x . . , . . . . . .', 'x(3,16,5)', '. . . x . , . . . x . . . . . .'],
    prog: { minor: ['i'], major: ['I'] }, hits: [null, 'x . . . . . . . . . . . . . . .'], every: [8],
    pluck: ['. . . . . 5> 6> 5 . . . . . . . . | . . 3 2 . . 3> 1 . . . . . . . .', '. 2> 3 . 2 1 . . . . . . . . . . | . . . . . . . . . 5> 6> 5 . 3 . .', '. . . . . . . . . . . 8> 7> 8 . 5 | . . . . . . . . . . . . . . . .', '. . 1 . 1> 2> 1 . . . . . . 2 1 . | . . . . . . . 5> 4> 3 . . . . . .'], air: [0.25, 0.35, 0.45],
    set: ['kick.wave punch', 'kick.cutoff 0.44', 'kick.decay 0.5', 'hat.wave tight', 'hat.gain 0.5', 'perc.cutoff 0.3', 'perc.decay 0.25', 'perc.gain 0.48', 'perc.reverb 0.55', 'perc.delay 0.3', 'perc.vary 0.15', 'bass.wave saw', 'bass.cutoff 0.17', 'bass.decay 0.1', 'bass.gain 0.56', 'pad.cutoff 0.28', 'pad.gain 0.44', 'pad.reverb 0.95', 'pad.sweep 8', 'air.gain 0.5', 'pluck.wave saw', 'pluck.reso 0.75', 'pluck.env 0.75', 'pluck.decay 0.15', 'pluck.delay 0.6', 'pluck.reverb 0.6', 'pluck.vary 0.2', 'pluck.gain 0.75', 'kick.gain 1.1', 'hat.decay 0.4'],
    pick: [['perc.wave clave', 'perc.wave metal', 'perc.wave shaker'], ['pluck.cutoff 0.14', 'pluck.cutoff 0.22'], ['pad.wave choir', 'pad.wave strings']],
    bass: ['. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1', '. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 . 1 . 1 1 1 . 1 1 1', '. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . . 1 1 1 1 . . 1 1 1 1 . . 1 1 1 1 . . 1 1 1 1'],
  },
  darkpsy: {
    tempo: [154, 165], scales: ['locrian', 'phrygian'], swing: [0], uneasy: true,
    kick: ['X . . . X . . . X . . . X . . .', 'X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . . . . .'],
    snare: ['', '. . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . x .', '. . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . . . . . . . . . x x x x X X X X'],
    hat: ['. x O x . x O x . x O x . x O x', 'x x O x x x O x x x O x x x O x'],
    perc: ['. . . x . . x . . . . . . . x .', '. . . . . x . . . . x . . . . .', 'x(5,16,3)', ''],
    prog: { minor: ['i II', 'i', 'i i II i'], major: ['I'] }, hits: ['. . . x . . x . . . . . . . . .', '. . . . . . . . . . . x . . . .', 'x . . . . . . . . . . . . . . .'], every: [2],
    pluck: ['arp random 16 x2', 'arp random 8 x3', 'melody', 'arp updown 24 x2'], air: [0, 0.15],
    set: ['kick.wave punch', 'kick.cutoff 0.58', 'kick.decay 0.4', 'kick.drive 0.3', 'snare.wave crack', 'snare.gain 0.3', 'snare.drive 0.3', 'snare.reverb 0.15', 'hat.gain 0.24', 'hat.decay 0.2', 'perc.wave metal', 'perc.cutoff 0.35', 'perc.gain 0.36', 'perc.drive 0.4', 'perc.reverb 0.2', 'bass.wave saw', 'bass.cutoff 0.34', 'bass.decay 0.08', 'bass.gain 0.6', 'pad.cutoff 0.35', 'pad.reso 0.5', 'pad.decay 0.3', 'pad.drive 0.5', 'pad.gain 0.34', 'pad.reverb 0.35', 'pluck.wave saw', 'pluck.cutoff 0.26', 'pluck.env 0.7', 'pluck.decay 0.3', 'pluck.delay 0.2', 'pluck.reverb 0.2', 'kick.gain 1.05'],
    pick: [['pluck.reso 0.6', 'pluck.reso 0.75'], ['pluck.drive 0.4', 'pluck.drive 0.6'], ['bass.drive 0.3', 'bass.drive 0.5'], ['pluck.rev 8', 'pluck.rev 4'], ['pluck.gain 0.3', 'pluck.gain 0.36']],
    bass: ['. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1', '. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 5 1 1'],
  },
  hitech: {
    tempo: [176, 194], scales: ['phrygian', 'minor'], swing: [0],
    kick: ['X . . . X . . . X . . . X . . .', 'X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . . . | X . . . X . . . X . . . X . X .'],
    snare: ['. . . . x . . . . . . . x . . .', '. . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . x . . . | . . . . x . . . . . . . . . . . . . . . x . . . x x x x x x x x'],
    hat: ['. . O . . . O . . . O . . . O .', '. . O . . . O . . . O . . . O . | . . . . O . . . . . . . O . . . . . . . O . . . x x x x x x x x'],
    perc: ['. . . . . . . . . . . x . . . .', '. . . . . . . x . x . . . . . .', ''],
    prog: { minor: ['i'], major: ['I'] }, hits: ['. . . . . . . . . . x . x . . .', '. . . x . . . . . . . . . . . .'], every: [8],
    pluck: ['8 9 8 9 8 9 8 9 . . . . . . . . . . . . 5 . 8 . 12 . . . . . . . | . . . . . . . . 1 . 8 . . . 15 . . . . . 8 7 8 7 8 7 8 7 . . . .', '10 11 10 11 10 11 10 11 . . . . . . . . . . . . 12 . 8 . 5 . . . . . . . | . . . . . . . . 8 . 5 . 3 . 1 . . . . . . . . . . . . . . . . .', '8 5 3 1 8 5 3 1 . . . . . . . . 12 10 8 5 12 10 8 5 . . . . . . . .', '. . . . 1 . 8 . . . 12 . . . . . 8 9 8 9 8 9 8 9 8 7 8 7 8 7 8 7'], air: [0],
    set: ['kick.wave punch', 'kick.cutoff 0.64', 'kick.decay 0.2', 'kick.drive 0.2', 'snare.wave crack', 'snare.gain 0.34', 'snare.decay 0.2', 'snare.reverb 0.08', 'hat.wave tight', 'hat.gain 0.4', 'perc.cutoff 0.8', 'perc.decay 0.1', 'perc.gain 0.42', 'perc.delay 0.2', 'bass.wave saw', 'bass.cutoff 0.44', 'bass.decay 0.03', 'bass.gain 0.66', 'pad.wave fm', 'pad.cutoff 0.7', 'pad.decay 0.08', 'pad.gain 0.5', 'pad.reverb 0.15', 'pluck.wave saw', 'pluck.env 0.55', 'pluck.decay 0.1', 'pluck.delay 0.15', 'pluck.reverb 0.1', 'pluck.gain 0.75', 'kick.gain 1.05'],
    pick: [['perc.wave cowbell', 'perc.wave metal', 'perc.wave clave'], ['pluck.reso 0.4', 'pluck.reso 0.6'], ['pluck.cutoff 0.42', 'pluck.cutoff 0.55']],
    bass: ['. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1', '. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1 | . 1 1 1 . 1 1 1 . 1 1 1 . 1+ 1 1+'],
  },
  uplifting: {
    tempo: [134, 142], scales: ['minor', 'minor', 'harmonic'], swing: [0],
    kick: ['X . . . X . . . X . . . X . . .'],
    snare: ['', '. . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | x . x . x . x . x x x x X X X X'],
    clap: ['. . . . x . . . . . . . x . . .'],
    hat: ['x , O , x , O , x , O , x , O ,', '. . O . . . O . . . O . . . O .'],
    ride: ['', '. . x . . . x . . . x . . . x .'],
    prog: { minor: ['VI VII i i', 'i VI III VII', 'VI VII i v', 'i iv VI VII'], major: ['I'] }, hits: [null, null, 'x . x x . x x . x . x x . x x .'], every: [1, 2],
    pluck: ['melody', 'arp up 16 x2', 'arp updown 16 x3', 'arp up 16 x3'], air: [0, 0.1],
    set: ['kick.decay 0.4', 'kick.cutoff 0.55', 'snare.gain 0.32', 'snare.reverb 0.35', 'clap.gain 0.54', 'clap.reverb 0.35', 'hat.gain 0.28', 'ride.gain 0.26', 'bass.wave saw', 'bass.cutoff 0.34', 'bass.decay 0.35', 'bass.gain 0.62', 'bass.pump 0.3', 'pad.wave super', 'pad.cutoff 0.55', 'pad.gain 0.78', 'pad.reverb 0.65', 'pad.delay 0.15', 'pluck.wave saw', 'pluck.env 0.5', 'pluck.decay 0.5', 'pluck.pump 0.25', 'pluck.delay 0.42', 'pluck.reverb 0.5', 'pluck.gain 0.74'],
    pick: [['pad.pump 0.6', 'pad.pump 0.8'], ['pluck.cutoff 0.48', 'pluck.cutoff 0.6'], ['pluck.sweep 32', 'pluck.sweep 16']],
    bass: ['. . 1 1 . . 1 1 . . 1 1 . . 1 1+', '. . 1 . . . 1 . . . 1 . . . 1 .', '. 1 1 1 . 1 1 1 . 1 1 1 . 1 1 1'],
  },
};
