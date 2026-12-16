// Level maps for 바람 팽이 (Breeze Top). One character = one 2x2 tile. Row 0 is the far end.
//  .  empty sky            #  grass tile
//  S  start                G  gate (opens when every seed is taken)
//  o  seed                 *  spin crystal (refills spin)
//  B  bumper mushroom      R  rotating sweeper (center tile)
//  c  crumbling tile       ^ v < >  boost pad (direction on screen)

export interface LevelDef { name: string; sub: string; tip: string; map: string[] }

export const LEVELS: LevelDef[] = [
  {
    name: '첫 바람', sub: 'First Breeze', tip: '씨앗을 모두 모으면 문이 열려요 · Space로 도약해 틈을 건너세요',
    map: [
      '....#G#....',
      '....###....',
      '...........',
      '...##o##...',
      '..o#####o..',
      '..##.#.##..',
      '..#o.#.o#..',
      '..##.#.##..',
      '..###*###..',
      '....#S#....',
    ],
  },
  {
    name: '버섯 정원', sub: 'Bumper Garden', tip: '버섯에 부딪히면 튕겨 나가요 · 화살표 발판은 가속!',
    map: [
      '.....#G#.....',
      '.....###.....',
      '...#######...',
      '...#B#o#B#...',
      '...#######...',
      '.....#^#.....',
      '.....#^#.....',
      '..o###o###o..',
      '..##B###B##..',
      '..#o#####o#..',
      '..####*####..',
      '.....#S#.....',
    ],
  },
  {
    name: '무너지는 다리', sub: 'Crumbling Bridge', tip: '모래색 발판은 밟으면 곧 무너져요. 멈추지 마세요!',
    map: [
      '......#G#......',
      '......###......',
      '......#c#......',
      '..o###ccc###o..',
      '..#....c....#..',
      '..c....c....c..',
      '..c....o....c..',
      '..#ccccccccc#..',
      '..#....*....#..',
      '..o####o####o..',
      '......#S#......',
    ],
  },
  {
    name: '회전 날개', sub: 'Windmill Hall', tip: '날개가 지나간 직후에 들어가세요',
    map: [
      '.....###G###.....',
      '.....#######.....',
      '....o#######o....',
      '....###o#o###....',
      '....####R####....',
      '....###o#o###....',
      '....#########....',
      '......#...#......',
      '......#...#......',
      '....#########....',
      '....###o#o###....',
      '....####R####....',
      '....###o#o###....',
      '....####*####....',
      '........S........',
    ],
  },
  {
    name: '바람의 끝', sub: "Wind's End", tip: '지금까지 배운 모든 것!',
    map: [
      '.......#G#.......',
      '.......###.......',
      '....#B#####B#....',
      '....###o#o###....',
      '......#####......',
      '.................',
      '......#ccc#......',
      '......#*.o#......',
      '......#ccc#......',
      '.......#^#.......',
      '..o###########o..',
      '..##R#######R##..',
      '..#o#########o#..',
      '........#........',
      '........S........',
    ],
  },
];

// Endless mode: stack random 9-wide chunks between a start and a gate.
const CHUNKS: { w: number; rows: string[] }[] = [
  { w: 1, rows: ['...###...', '...#o#...', '...###...'] },
  { w: 2, rows: ['#########', '#B#o#o#B#', '##..#..##', '....#....'] },
  { w: 2, rows: ['...#o#...', '.........', '...###...'] },
  { w: 3, rows: ['....c....', '...coc...', '....c....', '....c....'] },
  { w: 3, rows: ['#########', '##o###o##', '####R####', '##o###o##', '#########'] },
  { w: 2, rows: ['....#....', '....^....', '....^....', '..#o#o#..'] },
  { w: 2, rows: ['o##.#....', '###.#....', '#########', '......###', '......##o', '....###..'] },
  { w: 1, rows: ['...#*#...', '...###...'] },
  { w: 3, rows: ['.o#####o.', '.#.....#.', '.#.....#.', '.ccccccc.', '....#....'] },
  { w: 2, rows: ['...###...', '..B#o#B..', '..#####..', '..o#B#o..', '...###...'] },
  { w: 3, rows: ['....o....', '.........', '....#....', '....#....', '.........', '...###...'] },
];

export function makeEndless(n: number, rnd: () => number): LevelDef {
  const count = Math.min(7, 3 + Math.floor(n / 2));
  const rows: string[] = ['....G....', '...###...'];
  let crystal = false;
  for (let i = 0; i < count; i++) {
    const pool = CHUNKS.filter((c) => c.w <= 1 + Math.min(2, Math.floor((n + 1) / 2)) || rnd() < 0.3);
    let ch = pool[Math.floor(rnd() * pool.length)];
    if (!crystal && i === Math.floor(count / 2)) { ch = CHUNKS[7]; crystal = true; }
    rows.push(...ch.rows);
  }
  rows.push('...###...', '....S....');
  return { name: `끝없는 바람 ${n + 1}`, sub: `Endless ${n + 1}`, tip: '얼마나 멀리 갈 수 있을까요?', map: rows };
}
