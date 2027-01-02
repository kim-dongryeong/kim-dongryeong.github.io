import type { Preset, Recipe } from './types';

export const SONGS: Preset[] = [
  {
    id: 'dawn',
    family: 'ambient',
    name: '앰비언트 새벽',
    en: 'Ambient Dawn',
    title: '우유 배달 오기 전',
    titleEn: 'Before the Milk Arrives',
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
    id: 'drone',
    family: 'ambient',
    name: '드론',
    en: 'Drone',
    title: '송전탑 아래 눕기',
    titleEn: 'Lying Under Pylons',
    desc: '거의 움직이지 않는 낮은 웅웅거림',
    tempo: 60,
    code: `// 드론: 낮은 소리 하나가 거의 움직이지 않고 울려요. 색만 아주 천천히 바뀌어요
tempo 60
scale b dorian

bass:  1 ~ ~ ~ | ~ ~ ~ ~ | ~ ~ ~ ~ | ~ ~ ~ ~ | ~ ~ ~ ~ | ~ ~ ~ ~ | ~ ~ ~ ~ | ~ ~ ~ ~
pad:   chords i7 v7 every 4
pluck: . . . . . . . . . . . . . . . . | . . . . 5 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | ~ ~ ~ ~ ~ ~ ~ ~ . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . 2+ ~ ~ ~ ~ ~ ~ ~ | ~ ~ ~ ~ 1+ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | . . . . . . . . . . . . . . . .
air:   0.15

bass.wave reese
bass.cutoff 0.26
bass.reso 0.2
bass.decay 0.9
bass.sweep 8
bass.gain 0.46
bass.reverb 0.25
pad.wave organ
pad.cutoff 0.4
pad.decay 1
pad.gain 0.55
pad.reverb 0.9
pad.sweep 16
pluck.wave flute
pluck.cutoff 0.35
pluck.decay 0.8
pluck.delay 0.5
pluck.reverb 0.9
pluck.gain 0.22
`,
  },
  {
    id: 'darkambient',
    family: 'ambient',
    name: '다크 앰비언트',
    en: 'Dark Ambient',
    title: '불 꺼진 수영장',
    titleEn: 'Swimming Pool, Lights Off',
    desc: '아무도 없는 곳에서 떨어지는 물방울',
    tempo: 62,
    code: `// 다크 앰비언트: 불 꺼진 수영장. 물방울이 드문드문 떨어지고, 바닥에서 펌프가 쿵 울려요
tempo 62
scale f phrygian

kick:  x . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | x . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . , .
perc:  . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . x? . . . . . | . . . . . . . . . . . . . . . . | . . . x . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . .
bass:  1 ~ ~ ~ | ~ ~ ~ ~ | ~ ~ ~ ~ | ~ ~ ~ . | 2 ~ ~ ~ | ~ ~ ~ ~ | ~ ~ ~ ~ | ~ ~ ~ .
pad:   chords i II every 4
pluck: . . . . . . 5+ . . . . . . . . . | . . 1+? . . . . . . . . . . . . . | . . . . . . . . . . . 5+ . 5+? . . | . . . . . . . . 3+? . . . . . . . | . . . . . . . . . 2+ . . . . . . | . . . . . . . . . . . . . . . . | . . . . 6+ . . 4+? . . . . . . . . | . . . . . . . . . . . . . . 1++? .
air:   0.3

kick.cutoff 0.25
kick.decay 0.8
kick.gain 0.5
kick.reverb 0.7
perc.wave metal
perc.cutoff 0.25
perc.decay 0.8
perc.gain 0.4
perc.reverb 1
bass.wave round
bass.cutoff 0.2
bass.decay 0.9
bass.gain 0.42
bass.reverb 0.3
pad.wave choir
pad.cutoff 0.28
pad.decay 1
pad.gain 0.8
pad.reverb 1
pad.sweep 8
pluck.wave bell
pluck.cutoff 0.35
pluck.decay 0.3
pluck.delay 0.6
pluck.reverb 1
pluck.gain 0.6
air.cutoff 0.25
`,
  },
  {
    id: 'space',
    family: 'ambient',
    name: '스페이스 앰비언트',
    en: 'Space Ambient',
    title: '토성 쪽 창가 자리',
    titleEn: 'Window Seat, Saturn Side',
    desc: '끝이 안 보이게 넓은 화음과 긴 피리 소리',
    tempo: 66,
    code: `// 스페이스 앰비언트: 드럼 없이 아주 넓은 화음이 열리고, 긴 피리 소리가 미끄러져 지나가요
tempo 66
scale d mixolydian

bass:  1 ~ ~ ~ | ~ ~ ~ ~ | 7- ~ ~ ~ | ~ ~ ~ ~ | 4- ~ ~ ~ | ~ ~ ~ ~ | 1 ~ ~ ~ | ~ ~ ~ ~
pad:   chords I VII IV I every 2
pluck: . . . . 5 ~ ~ ~ ~ ~ 1+> ~ 3+ ~ ~ ~ | ~ ~ ~ ~ ~ ~ ~ ~ . . . . 2+ ~ 1+> ~ | 2+ ~ ~ ~ ~ ~ ~ ~ 7 ~ ~ ~ ~ ~ ~ ~ | ~ ~ ~ ~ . . . . 7> ~ 2+ ~ 4+ ~ ~ ~ | 6 ~ ~ ~ 1+ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | ~ ~ ~ ~ . . . . 6> ~ 4 ~ ~ ~ ~ ~ | 5 ~ ~ ~ ~ ~ 3> ~ 1 ~ ~ ~ ~ ~ ~ ~ | . . . . . . . . . . . . . . . .
air:   0.85

bass.cutoff 0.25
bass.decay 0.8
bass.gain 0.36
pad.wave super
pad.cutoff 0.44
pad.decay 1
pad.gain 0.55
pad.reverb 0.95
pad.sweep 8
pluck.wave flute
pluck.decay 0.8
pluck.delay 0.65
pluck.reverb 0.85
pluck.gain 0.32
air.gain 0.6
`,
  },
  {
    id: 'psybient',
    family: 'ambient',
    name: '싸이비언트',
    en: 'Psybient',
    title: '해파리 산책로',
    titleEn: 'Jellyfish Promenade',
    desc: '느릿한 박자 위로 보글거리며 떠다니는 소리',
    tempo: 94,
    code: `// 싸이비언트: 느릿한 박자와 꿈틀거리는 베이스 위로 거품 같은 소리가 떠다녀요
tempo 94
scale e phrygian

kick:  x . . . . . . . . . x . . . . . | x . . . . . . x . . x . . . . .
snare: . . . . . . . . x . . . . . . . | . . . . . . . . x . . . . . , .
hat:   . . x . . . x . . . x . . , x . | . . x . , . x . . . x . o . . .
perc:  , . , x , . x , , . , x . x , . | , . , x , . x , , x , . x . x ,
bass:  1 . 1 1 . 1 1 . 1 . 1 1 . 1 2> 1 | 1 . 1 1 . 1 1 . 1 . 5 1 . 1 3> 1 | 2 . 2 2 . 2 2 . 2 . 2 2 . 2 3> 2 | 2 . 2 2 . 2 2 . 2 . 4 2 . 4 3> 2 | 1 . 1 1 . 1 1 . 1 . 1 1 . 1 2> 1 | 1 . 1 1 . 1 1 . 1 . 5 1 . 1 3> 1 | 7 . 7 7 . 7 7 . 7 . 7 7 . 5 4> 2 | 7 . 7 7 . 7 7 . 4 . 4 4 . 2 4> 2
pad:   chords i II i vii every 2
pluck: 5+ . 1+ 3+ . 5 1+ . 3+ . 5+ . 1++ . 5+ . | . . 3+ . 1+ . . 5 . 1+ . . . . . . | 4+ . 2+ 4+ . 6 2+ . 4+ . 6+ . 2++ . 6+ . | . . 4+ . 2+ . . 6 . 2+ . . . . . . | 5+ . 1+ 3+ . 5 1+ . 3+ . 5+ . 1++ . 5+ . | . . 3+ . 1+ . . 5 . 1+ . . . . . . | 4+ . 2+ 4+ . 7 2+ . 4+ . 7+ . 2++ . 7+ . | . . 4+ . 2+ . . 7 . 2+ . . . . . .
air:   0.6

kick.decay 0.5
snare.wave fat
snare.gain 0.6
snare.reverb 0.5
hat.gain 0.4
perc.wave shaker
perc.gain 0.42
bass.wave acid
bass.cutoff 0.26
bass.reso 0.5
bass.env 0.45
bass.decay 0.25
bass.gain 0.72
bass.pump 0.3
bass.sweep 8
pad.wave super
pad.cutoff 0.35
pad.gain 0.5
pad.reverb 0.9
pad.pump 0.35
pluck.wave saw
pluck.cutoff 0.35
pluck.reso 0.5
pluck.env 0.6
pluck.decay 0.2
pluck.sweep 8
pluck.delay 0.65
pluck.reverb 0.5
pluck.gain 0.55
kick.gain 1.05
`,
  },
  {
    id: 'berlin',
    family: 'ambient',
    name: '베를린 스쿨',
    en: 'Berlin School',
    title: '톱니바퀴 천문대',
    titleEn: 'Clockwork Observatory',
    desc: '기계처럼 도는 음들이 서로 어긋나며 맞물려요',
    tempo: 116,
    code: `// 베를린 스쿨: 드럼 없이 두 줄의 음이 톱니바퀴처럼 돌아요. 위의 줄은 11칸이라 조금씩 어긋나요
tempo 116
scale a minor

bass:  1 . 1 1+ . 1 5 . 1 . 1 3+ . 1 7 5 | 1 . 1 1+ . 1 5 . 1 . 1 5+ . 3+ 1+ 7 | 1 . 1 1+ . 1 5 . 1 . 1 3+ . 1 7 5 | 1 . 1 1+ . 1 5 . 3 . 5 7 . 5 3 1 | 6- . 6- 6 . 6- 3 . 6- . 6- 1+ . 6- 5 3 | 6- . 6- 6 . 6- 3 . 6- . 6- 3+ . 1+ 6 5 | 6- . 6- 6 . 6- 3 . 6- . 6- 1+ . 6- 5 1 | 6- . 6- 6 . 6- 3 . 5- . 5- 5 . 7- 7 5
pad:   chords i7 VI7 every 4
pluck: 1+ . 5 . 3+ . 7 . 5+ . 4+
air:   0.2

bass.wave saw
bass.cutoff 0.3
bass.decay 0.3
bass.env 0.35
bass.reso 0.35
bass.sweep 16
bass.delay 0.25
bass.gain 0.85
pad.wave strings
pad.cutoff 0.5
pad.gain 0.7
pad.reverb 0.8
pluck.poly on
pluck.wave saw
pluck.cutoff 0.3
pluck.reso 0.3
pluck.decay 0.3
pluck.sweep 11
pluck.delay 0.6
pluck.reverb 0.5
pluck.pan 0.25
pluck.gain 0.5
`,
  },
  {
    id: 'pianoambient',
    family: 'ambient',
    name: '피아노 앰비언트',
    en: 'Piano Ambient',
    title: '눈 쌓인 피아노',
    titleEn: 'Snow on the Piano',
    desc: '한 음씩 놓고 오래 기다리는 피아노',
    tempo: 66,
    code: `// 피아노 앰비언트: 한 음을 놓고 사라질 때까지 기다려요. 마지막 마디는 비워 뒀어요
tempo 66
scale d major
vinyl 0.12

bass:  1 ~ ~ ~ | ~ ~ ~ . | 5- ~ ~ ~ | ~ ~ ~ . | 6- ~ ~ ~ | ~ ~ ~ . | 4- ~ ~ ~ | ~ ~ . .
pad:   chords I7 V vi7 IV7 every 2
pluck: 5 . . . 3+ ~ ~ ~ ~ ~ . . 2+ . . . | 1+ ~ ~ ~ ~ ~ ~ ~ . . . . . . . . | 2+ . . . 7 ~ ~ ~ ~ ~ . . 5 . . . | . . . . . . . . 2 ~ ~ ~ 5 ~ ~ ~ | 3+ . . . 5+! ~ ~ ~ ~ ~ . . 3+ . 2+ . | 1+ ~ ~ ~ ~ ~ 6 ~ ~ ~ ~ ~ . . . . | 4 . 6 . 1+ . 3+ ~ ~ ~ ~ ~ ~ ~ ~ ~ | . . . . . . . . . . . . . . . .
air:   0.1

bass.cutoff 0.15
bass.decay 0.8
bass.gain 0.3
pad.wave strings
pad.cutoff 0.35
pad.decay 1
pad.gain 0.42
pad.reverb 0.9
pluck.wave piano
pluck.cutoff 0.5
pluck.decay 0.8
pluck.delay 0.2
pluck.reverb 0.75
pluck.gain 0.68
`,
  },
];

const R4 = '. . . . . . . . . . . . . . . .';
/** the sound settings of a song above, without the lines that start with the words given */
const sound = (id: string, ...without: string[]) => SONGS.find((s) => s.id === id)!.code.split('\n').filter((l) => /^[a-z]+\.[a-z]+ /.test(l) && !without.some((w) => l.startsWith(w)));

/** how "roll a new song" writes each genre of this family; the key is the id of the song above */
export const RECIPES: Record<string, Recipe> = {
  dawn: {
    tempo: [62, 78], scales: ['lydian', 'major', 'dorian', 'pentatonic'], swing: [0],
    kick: [''], hat: ['. . . . . . x? . . . . . . . x? .', ''],
    prog: { minor: ['i7 VI7', 'i VII VI VII'], major: ['I7 II I7 vii7', 'I7 IV7', 'I vi IV I'] }, hits: [null], every: [2],
    pluck: ['melody', 'arp random 6 x2'], air: [0.7, 0.9], set: ['pad.cutoff 0.32', 'pad.decay 0.9', 'pad.reverb 0.85', 'pad.gain 0.5', 'bass.cutoff 0.12', 'bass.gain 0.32', 'pluck.wave bell', 'pluck.delay 0.55', 'pluck.reverb 0.6', 'pluck.gain 0.3', 'hat.gain 0.12', 'hat.reverb 0.5'],
    bass: ['1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'],
  },
  drone: {
    tempo: [60, 66], scales: ['dorian', 'minor', 'mixolydian'], swing: [0],
    kick: [''], hat: [''],
    prog: { minor: ['i7 v7', 'i7', 'i7 VII'], major: ['I VII', 'I', 'I v7'] }, hits: [null], every: [4],
    pluck: ['', `${R4} | . . . . 5 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | ~ ~ ~ ~ ~ ~ ~ ~ . . . . . . . . | ${R4}`], air: [0.1, 0.2], set: sound('drone', 'bass.wave', 'pad.wave', 'pluck.wave'),
    pick: [['bass.wave reese', 'bass.wave round'], ['pad.wave organ', 'pad.wave strings'], ['pluck.wave flute', 'pluck.wave bell']],
    bass: ['1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'],
  },
  darkambient: {
    tempo: [60, 68], scales: ['phrygian', 'locrian', 'harmonic'], swing: [0], uneasy: true,
    kick: ['', `x . . . . . . . . . . . . . . . | ${R4}`], hat: [''], perc: ['', `${R4} | . . . . . . . . . . x? . . . . . | ${R4} | . . . x? . . . . . . . . . . . .`],
    prog: { minor: ['i II', 'i', 'i vii'], major: ['I'] }, hits: [null], every: [4],
    pluck: [`. . . . . . 5+ . . . . . . . . . | . . 1+? . . . . . . . . . . . . . | ${R4} | . . . . . . . . . 1++? . . . . . .`, `${R4} | . . . 1+ . . . . . . . . . . 5+? . | . . . . . . . . . 1+? . . . . . . | ${R4}`, ''], air: [0.25, 0.4], set: sound('darkambient', 'pad.wave'),
    pick: [['pad.wave choir', 'pad.wave strings']],
    bass: ['1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ .', '1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | ~ ~ ~ ~ ~ ~ ~ ~ . . . . . . . .'],
  },
  space: {
    tempo: [60, 72], scales: ['mixolydian', 'lydian', 'major', 'dorian'], swing: [0],
    kick: [''], hat: [''],
    prog: { minor: ['i IV', 'i VII IV i'], major: ['I VII IV I', 'I IV', 'I II IV I'] }, hits: [null], every: [2, 4],
    pluck: ['melody', 'melody', 'arp random 3 x3'], air: [0.75, 0.9], set: sound('space', 'pluck.wave', 'pad.wave'), pick: [['pluck.wave flute', 'pluck.wave flute', 'pluck.wave bell'], ['pad.wave super', 'pad.wave strings']],
    bass: ['1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'],
  },
  psybient: {
    tempo: [84, 102], scales: ['phrygian', 'minor', 'dorian', 'harmonic'], swing: [0],
    kick: ['x . . . . . . . . . x . . . . . | x . . . . . . x . . x . . . . .', 'x . . . . . x . . . . . . . . .', 'x . . . x . . . x . . . x . . .'],
    snare: ['. . . . . . . . x . . . . . . .', '. . . . . . . . x . . . . . , .'], hat: ['. . x . . . x . . . x . . , x .', '. . x . , . x . . . x . o . . .'],
    perc: [', . , x , . x , , . , x . x , .', '. . . x . . x . . . . x . . x .'],
    prog: { minor: ['i II i vii', 'i VI', 'i VII', 'i'], major: ['I VII'] }, hits: [null], every: [2],
    pluck: ['arp random 16 x2', 'arp updown 12 x3', 'melody'], air: [0.5, 0.7], set: sound('psybient', 'bass.wave', 'perc.wave'),
    pick: [['bass.wave acid', 'bass.wave round', 'bass.wave square'], ['perc.wave shaker', 'perc.wave conga']],
    bass: ['1 . 1 1 . 1 1 . 1 . 1 1 . 1 1 .', '1 . . 1 . . 1 . . 1 . . 1 . 5> 1', '. . 1 1 . . 1 1 . . 1 1 . 1 5 1'],
  },
  berlin: {
    tempo: [108, 124], scales: ['minor', 'dorian', 'minor'], swing: [0],
    kick: [''], hat: [''],
    prog: { minor: ['i7 i7 VI7 VII', 'i7 VII', 'i7 VI7', 'i7 i7 iv7 i7', 'i7 IV7'], major: ['I VII'] }, hits: [null], every: [2],
    pluck: ['arp up 8 x3', 'arp updown 12 x2', 'arp random 8 x2', 'melody'], air: [0.15, 0.3], set: sound('berlin', 'pluck.poly', 'bass.wave', 'pad.wave', 'pluck.sweep'),
    pick: [['bass.wave saw', 'bass.wave square'], ['pad.wave strings', 'pad.wave choir'], ['pluck.sweep 7', 'pluck.sweep 11', 'pluck.sweep 12']],
    bass: ['1 . 1 1+ . 1 5 . 1 . 1 1+ . 1 5 1', '1 1 1+ 1 5 1 1+ 5 1 1 1+ 1 5 1+ 5 1', '1 . 1+ . 5 . 1+ 1 . 1+ . 5 . 1 5 .', '1 5 1+ 1 5 1+ 1 5 1+ 1 5 1+ 1 5 1+ 5'],
  },
  pianoambient: {
    tempo: [60, 72], scales: ['major', 'major', 'lydian', 'minor'], swing: [0], vinyl: [0.08, 0.15],
    kick: [''], hat: [''],
    prog: { minor: ['i7 VI7 III7 VII', 'VI7 v7 i7 i7'], major: ['I7 V vi7 IV7', 'IV7 I7 ii7 vi7', 'I7 iii7 vi7 IV7'] }, hits: [null], every: [2],
    pluck: ['melody'], air: [0.08, 0.15], set: sound('pianoambient', 'pluck.cutoff', 'pluck.decay'), pick: [['pluck.cutoff 0.3', 'pluck.cutoff 0.4', 'pluck.cutoff 0.5'], ['pluck.decay 0.6', 'pluck.decay 0.8']],
    bass: ['1 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ | ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ . . . .'],
  },
};
