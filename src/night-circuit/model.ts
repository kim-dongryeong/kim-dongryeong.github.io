// Turning lines of pattern code into cells that can be clicked, and back.
//
// The code stays the only copy of the music. Every view (light grid, ring, piano roll) reads a line,
// changes one token and writes the line back, so what you see and what you could type never disagree.
// Nothing in this file touches the page, so it can be tested with plain Node.

import { euclid, chordMidis, pitchToMidi, parsePitch, trackBase, TRACKS, DRUMS, SAMPLES, type Program, type TrackName } from './lang';
import { t } from './i18n';

export const DRUM_TRACKS = DRUMS;
export const isDrum = (tr: TrackName) => DRUM_TRACKS.includes(tr);
export const isSample = (tr: TrackName) => SAMPLES.includes(tr);
/** is this line drawn and edited as notes? A sound file can be struck like a drum or played as a melody, so its line decides. */
export const asNotes = (tr: TrackName, body: string) => !isDrum(tr) || (isSample(tr) && toBars(body).flat().some((tok) => { const { core } = splitMark(tok); return core.toLowerCase() !== 'x' && core !== ',' && !!parsePitch(core); }));
/** a sample line between plain hits (x) and notes: x and 1 are the same sound, so nothing audible changes until a note is moved */
export function sampleNotes(bars: string[][], on: boolean): string[][] {
  // an empty line has nothing that says it is for notes, so it gets its first one
  if (on && bars.every((b) => b.every((tok) => tok === '.'))) return bars.map((b, k) => (k ? b : ['1', ...b.slice(1)]));
  return bars.map((b) => b.map((tok) => {
    if (tok === '.' || tok === '~' || tok === '_') return tok;
    const m = splitMark(tok), loud = m.accent || m.core === 'X' || m.core === 'O';
    if (on) return /^[xo]$/i.test(m.core) ? joinMark({ core: '1', accent: loud, chance: m.chance }) : tok;
    return (m.core === ',' ? ',' : loud ? 'X' : 'x') + (m.chance ? '?' : '');
  }));
}

/** lamp colour of each instrument, used by the grid, the ring and the mixer */
export const LAMP: Record<TrackName, string> = {
  kick: '#ffb347', snare: '#ff8163', clap: '#ff93c9', hat: '#ffeeb0', ride: '#e6dc5e', perc: '#a9dc76', bass: '#62b6ff',
  pad: '#b9a2ff', pluck: '#74e0c1', air: '#a9c0ee', s1: '#e3c08a', s2: '#d3a4e8',
};

// ------------------------------------------------------------------ one line of code
export interface Line { index: number; head: string; body: string; tail: string }

/** the line that defines a track: what is before the pattern, the pattern, and a trailing comment */
export function readLine(src: string, tr: string): Line | null {
  const lines = src.split('\n');
  const re = new RegExp(`^(\\s*${tr}(?![\\w.])\\s*:?\\s*)(.*)$`, 'i');
  for (let i = 0; i < lines.length; i++) {
    const c = lines[i].indexOf('//');
    const code = c >= 0 ? lines[i].slice(0, c) : lines[i];
    const m = re.exec(code);
    if (m) return { index: i, head: m[1], body: m[2].trimEnd(), tail: (c >= 0 ? ' ' + lines[i].slice(c) : '') };
  }
  return null;
}

/** replace the pattern of a track, add the line if it is missing, or remove it (and its settings) with null */
export function writeLine(src: string, tr: string, body: string | null): string {
  const lines = src.split('\n');
  const l = readLine(src, tr);
  if (body === null) {
    return lines.filter((ln, i) => i !== l?.index && !new RegExp(`^\\s*${tr}\\.`, 'i').test(ln)).join('\n');
  }
  if (l) { lines[l.index] = (/\s$/.test(l.head) ? l.head : l.head + ' ') + body + l.tail; return lines.join('\n'); }
  let at = -1;
  lines.forEach((ln, k) => { if (TRACKS.some((x) => new RegExp(`^\\s*${x}(?![\\w.])`, 'i').test(ln))) at = k; });
  if (at < 0) lines.forEach((ln, k) => { if (/^\s*(tempo|scale|swing|vinyl)\b/i.test(ln)) at = k; });
  lines.splice(at + 1, 0, `${tr}:`.padEnd(7, ' ') + body);
  return lines.join('\n');
}

/** set a one-word setting such as `scale a minor`, `swing 0.1` or `hat.gain 0.3`; null removes the line */
export function setSetting(src: string, name: string, value: string | null): string {
  const lines = src.split('\n');
  const re = new RegExp(`^\\s*${name.replace('.', '\\.')}(\\s|$)`, 'i');
  const i = lines.findIndex((l) => re.test(l));
  if (value === null) return i < 0 ? src : lines.filter((_, k) => k !== i).join('\n');
  const text = `${name} ${value}`;
  if (i >= 0) { const c = lines[i].indexOf('//'); lines[i] = text + (c >= 0 ? '  ' + lines[i].slice(c) : ''); return lines.join('\n'); }
  if (name.includes('.')) {
    let at = lines.length;
    while (at > 0 && !lines[at - 1].trim()) at--;
    lines.splice(at, 0, text);
  } else {
    let at = -1;
    lines.forEach((l, k) => { if (/^\s*(tempo|scale|swing|vinyl)\b/i.test(l)) at = k; });
    if (at < 0) { at = -1; while (lines[at + 1]?.trim().startsWith('//')) at++; }
    lines.splice(at + 1, 0, text);
  }
  return lines.join('\n');
}

// ------------------------------------------------------------------ steps
/** a step pattern as bars of tokens, with shorthand such as x(3,8) written out */
export function toBars(body: string): string[][] {
  const bars: string[][] = [[]];
  for (const w of body.trim().split(/\s+/).filter(Boolean)) {
    if (w === '|') { bars.push([]); continue; }
    const m = /^(.+?)\((\d+),(\d+)(?:,(-?\d+))?\)([?!>]*)$/.exec(w);
    const n = m ? Number(m[3]) : 0;
    if (m && n >= 1 && n <= 64 && Number(m[2]) <= n) bars[bars.length - 1].push(...euclid(Number(m[2]), n, Number(m[4] ?? 0)).map((h) => (h ? m[1] + m[5] : '.')));
    else bars[bars.length - 1].push(w);
  }
  const out = bars.filter((b) => b.length);
  return out.length ? out : [new Array(16).fill('.')];
}
export const fromBars = (bars: string[][]) => bars.map((b) => b.join(' ')).join(' | ');

export interface Mark { core: string; accent: boolean; chance: boolean; /** glides into the next note */ slide?: boolean }
export function splitMark(tok: string): Mark {
  let core = tok, accent = false, chance = false, slide = false;
  while (core.length > 1 && /[?!>]$/.test(core)) { if (core.endsWith('?')) chance = true; else if (core.endsWith('!')) accent = true; else slide = true; core = core.slice(0, -1); }
  return { core, accent, chance, slide };
}
/** a quiet hit (,) that is made loud becomes an ordinary loud one */
export const joinMark = (m: Mark) => (m.core === ',' && m.accent ? 'x' : m.core) + (m.slide ? '>' : '') + (m.accent ? '!' : '') + (m.chance ? '?' : '');

/** how many cells a note fills, counting the ties that follow it inside the same bar */
export function noteLen(bar: string[], i: number): number {
  let n = 1;
  while (i + n < bar.length && (bar[i + n] === '~' || bar[i + n] === '_')) n++;
  return n;
}
/** put a note of `len` cells at i. Ties left without a note in front of them become rests. */
export function putNote(bar: string[], i: number, tok: string, len = 1): string[] {
  const out = [...bar];
  if (out[i] !== '~' && out[i] !== '_' && out[i] !== '.') { const old = noteLen(out, i); for (let k = 1; k < old; k++) out[i + k] = '.'; }
  out[i] = tok;
  let k = i + 1;
  if (tok !== '.') for (; k < Math.min(out.length, i + len); k++) out[k] = '~';
  while (k < out.length && (out[k] === '~' || out[k] === '_')) out[k++] = '.';
  return out;
}
/** a tie at the start of a bar needs something before it; clean the whole line after an edit */
export function fixTies(bars: string[][]): string[][] {
  let sounding = false;
  return bars.map((b) => b.map((tok) => {
    if (tok === '~' || tok === '_') return sounding ? '~' : '.';
    sounding = tok !== '.';
    return tok;
  }));
}
/** the note that starts right where the note at bar b, cell i ends (across bar lines and the loop point), or null */
export function nextNote(bars: string[][], b: number, i: number): string | null {
  const flat = bars.flat(), isTie = (x: string) => x === '~' || x === '_';
  let k = bars.slice(0, b).reduce((a, x) => a + x.length, 0) + i;
  const from = k;
  do k = (k + 1) % flat.length; while (isTie(flat[k]) && k !== from);
  return flat[k] === '.' ? null : flat[k];
}
/** 0 = no glides, 1 = a glide into every other change of pitch, 2 = every note that touches the next one */
export function setSlides(bars: string[][], amount: 0 | 1 | 2): string[][] {
  let n = 0;
  return bars.map((bar, b) => bar.map((tok, i) => {
    if (tok === '.' || tok === '~' || tok === '_') return tok;
    const m = splitMark(tok), next = nextNote(bars, b, i);
    const slide = !!next && amount > 0 && (amount === 2 || (splitMark(next).core !== m.core && n++ % 2 === 0));
    return joinMark({ ...m, slide });
  }));
}
/** change the number of cells in every bar without moving any note in time (only when that is possible) */
export function regrid(bars: string[][], n: number, melodic: boolean): string[][] | null {
  const out: string[][] = [];
  for (const b of bars) {
    if (b.length === n) { out.push(b); continue; }
    if (n % b.length === 0) {
      const k = n / b.length;
      out.push(b.flatMap((tok) => [tok, ...new Array(k - 1).fill(melodic && tok !== '.' ? '~' : '.')]));
    } else if (b.length % n === 0) {
      const k = b.length / n;
      if (b.some((tok, i) => i % k !== 0 && tok !== '.' && tok !== '~' && tok !== '_')) return null;
      out.push(b.filter((_, i) => i % k === 0));
    } else {
      // 16 ↔ 24 and the like: possible when every sound starts (and every held one ends) on a line both grids share
      const to = (i: number) => (i * n) / b.length, fine = (i: number) => Number.isInteger(to(i)), bar: string[] = new Array(n).fill('.');
      for (let i = 0; i < b.length; i++) {
        if (b[i] === '.') continue;
        const len = b[i] === '~' || b[i] === '_' || melodic || b[i + 1] === '~' || b[i + 1] === '_' ? noteLen(b, i) : 1;
        if (!fine(i) || (len > 1 || melodic) && !fine(i + len)) return null;
        bar[to(i)] = b[i];
        if (len > 1 || melodic) for (let k = to(i) + 1; k < to(i + len); k++) bar[k] = '~';
        i += len - 1;
      }
      out.push(bar);
    }
  }
  return out;
}

// ------------------------------------------------------------------ chords
export interface PadLine { chords: string[]; every: number; hits: string[][] | null }
export function readPad(body: string): PadLine {
  const w = body.trim().split(/\s+/).filter(Boolean);
  if (w[0] === 'chords') w.shift();
  const out: PadLine = { chords: [], every: 1, hits: null };
  for (let i = 0; i < w.length; i++) {
    if (w[i] === 'every') { out.every = Math.max(1, Math.min(16, Number(w[++i]) || 1)); continue; }
    if (w[i] === 'hits') { out.hits = toBars(w.slice(i + 1).join(' ')); break; }
    out.chords.push(w[i]);
  }
  return out;
}
export const writePad = (p: PadLine) =>
  `chords ${p.chords.join(' ')}${p.every > 1 ? ` every ${p.every}` : ''}${p.hits ? ` hits ${fromBars(p.hits)}` : ''}`;

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii'];
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** name of a scale step, spelled the way musicians write it (B♭ rather than A♯ in F major) */
export function degName(p: Program, deg: number): string {
  const len = p.scale.length, pc = mod(p.root + p.scale[mod(deg, len)], 12);
  const m = /^([a-g])(#|b)?/i.exec(p.scaleName);
  if (len !== 7 || !m) return FLAT[pc];
  const li = (LETTERS.indexOf(m[1].toUpperCase()) + mod(deg, 7)) % 7;
  const acc = mod(pc - LETTER_PC[li] + 6, 12) - 6;
  return Math.abs(acc) > 1 ? FLAT[pc] : LETTERS[li] + (acc === 1 ? '♯' : acc === -1 ? '♭' : '');
}
const QUALITY: Record<string, string> = {
  '4,7': '', '3,7': 'm', '3,6': 'dim', '4,8': 'aug',
  '4,7,11': 'maj7', '4,7,10': '7', '3,7,10': 'm7', '3,6,10': 'm7♭5', '3,6,9': 'dim7', '3,7,11': 'm(maj7)', '4,8,11': 'maj7♯5',
};
/** how a chord feels in its key. 'plain' = a five-note scale, where nothing pulls */
export type Role = 'home' | 'away' | 'pull' | 'plain';
/** chords without an ordinary name from their own first note, as in five-note scales: try every note as the root */
const EXTRA: Record<string, string> = { '5,7': 'sus4', '2,4,7': 'add9', '2,4,9': '6/9', '5,7,10': '7sus4' };
function slashName(p: Program, pcs: number[], root: string): string {
  for (const table of [QUALITY, EXTRA]) for (const r of pcs) {
    const q = table[pcs.filter((x) => x !== r).map((x) => mod(x - r, 12)).sort((a, b) => a - b).join(',')];
    if (q !== undefined) return degName(p, p.scale.indexOf(mod(r - p.root, 12))) + q + (r === pcs[0] ? '' : `/${root}`);
  }
  return root + '*';
}
/** diminished and augmented chords cannot rest anywhere */
export const isUneasy = (name: string) => /dim|aug|♭5|♯5/.test(name);
/** the second step sits one key above home, as in phrygian and locrian: the strongest lean back home there is */
export const halfAbove = (p: Program, deg: number) => p.scale.length === 7 && p.scale[1] === 1 && mod(deg, 7) === 1;
export interface ChordChoice { token: string; roman: string; name: string; notes: string; deg: number; seventh: boolean; role: Role; sameAs: string | null }

export function parseChord(tok: string): { deg: number; seventh: boolean } | null {
  const m = /^(vii|vi|iv|v|iii|ii|i)(7)?$/i.exec(tok);
  return m ? { deg: ROMAN.indexOf(m[1].toLowerCase()), seventh: !!m[2] } : null;
}
export function chordInfo(p: Program, deg: number, seventh: boolean): Omit<ChordChoice, 'sameAs'> {
  const at = (k: number) => p.scale[mod(deg + k, p.scale.length)] + 12 * Math.floor((deg + k) / p.scale.length);
  const iv = (seventh ? [2, 4, 6] : [2, 4]).map((k) => mod(at(k) - at(0), 12));
  const q = QUALITY[iv.join(',')];
  const minor = iv[0] === 3;
  const roman = (minor ? ROMAN[deg] : ROMAN[deg].toUpperCase()) + (seventh ? '7' : '');
  const names = [0, ...(seventh ? [2, 4, 6] : [2, 4])].map((k) => degName(p, deg + k));
  // how the chord feels in the key: rests at home, moves away from it, or pulls back to it
  const name = q === undefined ? slashName(p, [0, ...(seventh ? [2, 4, 6] : [2, 4])].map((k) => mod(p.root + p.scale[mod(deg + k, p.scale.length)], 12)), names[0]) : names[0] + q;
  const role: Role = p.scale.length !== 7 ? 'plain' : deg !== 0 && (isUneasy(name) || halfAbove(p, deg)) ? 'pull' : [0, 2, 5].includes(deg) ? 'home' : [1, 3].includes(deg) ? 'away' : 'pull';
  return { token: roman, roman, name, notes: names.join(' '), deg, seventh, role };
}
/** every chord that can be written in this scale: seven steps, each as a three- or four-note chord */
export function chordChoices(p: Program): ChordChoice[] {
  const seen = new Map<string, string>();
  const out: ChordChoice[] = [];
  for (const seventh of [false, true]) for (let deg = 0; deg < 7; deg++) {
    const c = chordInfo(p, deg, seventh);
    const { notes, root } = chordMidis(p, { deg, seventh });
    const key = `${notes.join()}|${root}`;
    out.push({ ...c, sameAs: seen.get(key) ?? null });
    if (!seen.has(key)) seen.set(key, c.roman);
  }
  return out;
}

// ------------------------------------------------------------------ notes
export interface NoteChoice { token: string; name: string; deg: number; oct: number; midi: number; inChord: boolean }
/** the notes offered for a bass or pluck cell: the scale over three octaves, highest row first */
export function noteChoices(p: Program, tr: TrackName, bar: number): NoteChoice[][] {
  const pad = p.tracks.pad;
  const ch = pad?.type === 'chords' ? pad.chords[Math.floor(bar / pad.every) % pad.chords.length] : null;
  const pcs = new Set(chordMidis(p, ch && !ch.rest ? ch : { deg: 0, seventh: false }).notes.map((m) => mod(m, 12)));
  return [1, 0, -1].map((oct) => p.scale.map((_, deg) => {
    const midi = pitchToMidi(p, tr, { deg, oct });
    return { token: `${deg + 1}${oct > 0 ? '+' : oct < 0 ? '-' : ''}`, name: degName(p, deg), deg, oct, midi, inChord: pcs.has(mod(p.root + p.scale[deg], 12)) };
  }));
}
/** 0 (low) … 1 (high): where a pitch token sits, for drawing it at the right height */
export function pitchHeight(p: Program, tr: TrackName, tok: string): number {
  const { core } = splitMark(tok);
  const base = trackBase(p.root, tr);
  let midi = base;
  const d = /^(\d{1,2})([+-]*)$/.exec(core);
  const n = /^([a-gA-G])(#|b)?(-?\d)$/.exec(core);
  if (d) midi = pitchToMidi(p, tr, { deg: Number(d[1]) - 1, oct: [...d[2]].reduce((a, c) => a + (c === '+' ? 1 : -1), 0) });
  else if (n) midi = 12 * (Number(n[3]) + 1) + LETTER_PC[LETTERS.indexOf(n[1].toUpperCase())] + (n[2] === '#' ? 1 : n[2] === 'b' ? -1 : 0);
  return Math.max(0, Math.min(1, (midi - base + 12) / 36));
}

// ------------------------------------------------------------------ sound kinds
/** every wave of every track: a short name and what it sounds like */
export const WAVE_INFO: Partial<Record<TrackName, Record<string, { name: () => string; like: () => string }>>> = {
  kick: {
    round: { name: () => t`둥근 킥`, like: () => t`묵직하고 둥근 기본 소리` }, 808: { name: () => t`긴 붐`, like: () => t`붐— 하고 길게 남는 힙합 킥` },
    punch: { name: () => t`짧은 펀치`, like: () => t`딱 끊기는 킥. 싸이트랜스와 드럼앤베이스` }, dusty: { name: () => t`먼지 낀 킥`, like: () => t`낡은 레코드처럼 먹먹한 킥` },
  },
  snare: {
    classic: { name: () => t`기본 스네어`, like: () => t`짝 하는 기본 소리` }, crack: { name: () => t`쨍한 스네어`, like: () => t`밝고 짧게 탁! 드럼앤베이스와 정글` },
    fat: { name: () => t`큰 스네어`, like: () => t`여러 겹으로 크게 쾅. 덥스텝` }, 808: { name: () => t`가벼운 스네어`, like: () => t`작고 또랑또랑한 소리. 트랩` }, dusty: { name: () => t`먼지 낀 스네어`, like: () => t`낡은 레코드처럼 둔한 소리. 붐뱁` },
  },
  hat: {
    metal: { name: () => t`쇳소리 햇`, like: () => t`찰랑거리는 기본 소리` }, tight: { name: () => t`짧은 햇`, like: () => t`틱 하고 아주 짧게. 빠른 트랩 롤` }, dusty: { name: () => t`먼지 낀 햇`, like: () => t`높은 소리가 깎여 부드러운 소리` },
  },
  perc: {
    rim: { name: () => t`림`, like: () => t`북 테두리를 딱` }, tom: { name: () => t`톰`, like: () => t`둥둥 울리는 작은북` }, cowbell: { name: () => t`카우벨`, like: () => t`땡땡거리는 종` }, metal: { name: () => t`쇠파이프`, like: () => t`쇠파이프를 때리는 소리` },
    shaker: { name: () => t`셰이커`, like: () => t`모래알이 찰찰` }, conga: { name: () => t`콩가`, like: () => t`손바닥으로 치는 통통한 북` }, clave: { name: () => t`클라베`, like: () => t`나무 막대 두 개를 똑` },
  },
  bass: {
    round: { name: () => t`둥근 베이스`, like: () => t`깊고 부드러운 기본 소리` }, acid: { name: () => t`애시드`, like: () => t`꿈틀거리며 삐용거림` }, square: { name: () => t`네모파`, like: () => t`속이 빈 나무 같음` }, reese: { name: () => t`리스`, like: () => t`여러 겹이 어긋나 으르렁` },
    808: { name: () => t`808 베이스`, like: () => t`바닥을 길게 울리는 저음. 다음 음이 나올 때까지 남아요` }, growl: { name: () => t`그라울`, like: () => t`입을 벌렸다 닫으며 으르렁. 덥스텝` }, saw: { name: () => t`짧은 톱니파`, like: () => t`다다다 달리는 싸이트랜스 베이스` },
    organ: { name: () => t`오르간 베이스`, like: () => t`속이 빈 파이프 소리. 하우스와 개러지` }, log: { name: () => t`로그 드럼`, like: () => t`통나무를 두드리듯 퉁. 아마피아노` },
  },
  pad: {
    saw: { name: () => t`톱니파`, like: () => t`따뜻하고 두꺼운 신스` }, fm: { name: () => t`유리 건반`, like: () => t`유리처럼 맑은 전자 피아노` }, organ: { name: () => t`오르간`, like: () => t`파이프처럼 고르게 이어짐` },
    strings: { name: () => t`현악`, like: () => t`천천히 차오르는 넓은 현악기` }, choir: { name: () => t`합창`, like: () => t`아— 하고 부르는 목소리` }, super: { name: () => t`슈퍼 톱니파`, like: () => t`양옆을 가득 채우는 트랜스 화음` },
  },
  pluck: {
    string: { name: () => t`현`, like: () => t`기타처럼 튕김` }, bell: { name: () => t`종`, like: () => t`맑게 울리는 금속` }, saw: { name: () => t`톱니파`, like: () => t`밝게 뻗는 신스` }, keys: { name: () => t`전자 피아노`, like: () => t`둥글고 따뜻한 건반` },
    piano: { name: () => t`피아노`, like: () => t`망치로 친 현이 밝았다가 어두워짐` }, flute: { name: () => t`피리`, like: () => t`숨소리가 섞인 길고 둥근 소리` }, stab: { name: () => t`화음 스탭`, like: () => t`한 음만 써도 화음이 짧게 쾅` }, cowbell: { name: () => t`카우벨`, like: () => t`가락을 치는 땡땡 소리. 퐁크` },
  },
};
/** ready-made wobbles: value of bass.wobble and what it does */
export const WOBBLES: [string, () => string][] = [['2', () => t`느리게`], ['4', () => t`박자마다`], ['8', () => t`빠르게`], ['6', () => t`셋잇단`], ['4 4 8 12', () => t`점점 빠르게`], ['2 8 4 16', () => t`섞어서`]];

// ------------------------------------------------------------------ scales
export const SCALE_INFO: { id: string; name: () => string; mood: () => string }[] = [
  { id: 'minor', name: () => t`마이너`, mood: () => t`어둡고 차분함` },
  { id: 'major', name: () => t`메이저`, mood: () => t`밝고 안정적` },
  { id: 'dorian', name: () => t`도리안`, mood: () => t`어둡지만 세련됨` },
  { id: 'phrygian', name: () => t`프리지안`, mood: () => t`긴장되고 이국적` },
  { id: 'lydian', name: () => t`리디안`, mood: () => t`붕 뜬 꿈결` },
  { id: 'mixolydian', name: () => t`믹솔리디안`, mood: () => t`밝고 느긋함` },
  { id: 'locrian', name: () => t`로크리안`, mood: () => t`불안하고 위태로움` },
  { id: 'harmonic', name: () => t`하모닉 마이너`, mood: () => t`극적이고 고전적` },
  { id: 'pentatonic', name: () => t`펜타토닉`, mood: () => t`아무거나 눌러도 어울림` },
  { id: 'minpent', name: () => t`마이너 펜타토닉`, mood: () => t`블루스 느낌` },
];
export const ROOTS = ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b'];
export const rootLabel = (r: string) => r[0].toUpperCase() + (r[1] === '#' ? '♯' : r[1] === 'b' ? '♭' : '');

/** a first pattern that already sounds right when an instrument is added */
export const STARTER: Record<TrackName, string> = {
  kick: 'x . . . x . . . x . . . x . . .',
  snare: '. . . . x . . . . . . . x . . .',
  clap: '. . . . x . . . . . . . x . . .',
  hat: '. . x . . . x . . . x . . . x .',
  ride: '. . x . . . x . . . x . . . x .',
  perc: '. . . x . . x . . . . x . . . .',
  bass: '1 . . 1 . . 1 . . . 1 . 5- . . .',
  pad: 'chords i VI iv v',
  pluck: 'arp updown 16 x2',
  air: '0.4',
  s1: 'x . . . . . . . . . . . . . . .',
  s2: '. . . . x . . . . . . . x . . .',
};
