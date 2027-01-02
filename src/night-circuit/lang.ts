// Pattern language for the live-coding panel.
//
//   // comment
//   tempo 122            scale a minor        swing 0.12        vinyl 0.4
//   kick:  x . . . x . . . x . . . x . . .
//   hat:   x x o x | x x o X?                  (| separates bars, ? = 50 % chance, ! or upper case = accent)
//   snare: . , . , X . , . . , . , X . . ,?     (, = a ghost hit: very quiet)
//   bass:  1 ~ . 1 . . 5- . eb2 . . . ~ . . .  (scale degree 1–7, - / + octave, note names, ~ ties)
//   bass:  1> 1+ . 3>! 1 . . .                  (> glides into the next note without striking it again)
//   s1:    x . x 3 . 5 . .                     (your own sound file: x = as recorded, notes move its pitch)
//   pad:   chords i7 VI7 iv7 v7 every 1 hits . . . x . . x .
//   pluck: arp updown 16 x2                    (arpeggiates the current pad chord)
//   air:   0.6                                 (generative random-walk texture, density 0–1)
//   pad.reverb 0.6   bass.cutoff 0.3   pluck.wave bell   bass.reso 0.7   pad.pump 0.8   kick.rumble 0.5
//   bass.wobble 4 4 8 12                       (how often the filter opens per bar, for each part of the bar)
//
// The parser returns a Program plus a token list used for syntax colouring and step highlighting,
// and errors with line / column so the editor can point at the exact word.

import { t as $t } from './i18n';

export const TRACKS = ['kick', 'snare', 'clap', 'hat', 'ride', 'perc', 'bass', 'pad', 'pluck', 'air', 's1', 's2'] as const;
export type TrackName = (typeof TRACKS)[number];
/** tracks written with drum steps (x X o .) */
export const DRUMS: TrackName[] = ['kick', 'snare', 'clap', 'hat', 'ride', 'perc', 's1', 's2'];
/** tracks that play the visitor's own sound files. They take drum steps and notes: 1 and c4 are the file as it was recorded. */
export const SAMPLES: TrackName[] = ['s1', 's2'];
export const TEMPO_MIN = 60, TEMPO_MAX = 200;
export const TRACK_KO: Record<TrackName, string> = {
  kick: $t`킥`, snare: $t`스네어`, clap: $t`클랩`, hat: $t`하이햇`, ride: $t`라이드`, perc: $t`퍼커션`, bass: $t`베이스`, pad: $t`패드`, pluck: $t`플럭`, air: $t`공기`, s1: $t`샘플 1`, s2: $t`샘플 2`,
};

export const SCALES: Record<string, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  ionian: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  pentatonic: [0, 2, 4, 7, 9],
  minpent: [0, 3, 5, 7, 10],
};
const PC: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii'];

export interface Pitch { midi?: number; deg?: number; oct?: number }
export interface Ev { i: number; len: number; vel: number; prob: number; open: boolean; pitch?: Pitch; /** glides into the next note */ slide?: boolean; /** a very quiet hit (,) */ ghost?: boolean }
export interface Bar { n: number; events: Ev[]; ids: string[] }
export interface Chord { deg: number; seventh: boolean; rest: boolean; id: string }
export interface Params {
  gain: number; pan: number; reverb: number; delay: number; cutoff: number; decay: number; wave: string;
  /** variation rules (all 0 = off): drum fill every N bars, reverse every N bars, chance to drop a hit, chance to vary, polymeter */
  fill: number; rev: number; thin: number; vary: number; poly: number;
  /** filter resonance; how far the filter opens on each note (0.5 = the classic sound); distortion; ducking under the kick;
   *  bars for one slow opening and closing of the filter (0 = off); low rolling tail of the kick */
  reso: number; env: number; drive: number; pump: number; sweep: number; rumble: number;
  /** how many times per bar the bass filter opens: one number for each equal part of the bar. Empty or all 0 = off */
  wobble: number[];
}
export type TrackProg =
  | { type: 'steps'; line: number; bars: Bar[] }
  | { type: 'chords'; line: number; chords: Chord[]; every: number; hits?: Bar[] }
  | { type: 'arp'; line: number; mode: 'up' | 'down' | 'updown' | 'random'; rate: number; octaves: number; id: string }
  | { type: 'air'; line: number; density: number };

export interface Program {
  source: string;
  tempo?: number;
  swing: number;
  root: number;
  scaleName: string;
  scale: number[];
  vinyl: number;
  tracks: Partial<Record<TrackName, TrackProg>>;
  params: Record<TrackName, Params>;
}
export interface Tok { line: number; col: number; len: number; cls: string; id?: string }
export interface ParseError { line: number; col: number; len: number; msg: string }
export interface ParseResult {
  program?: Program;
  /** the program built from the lines that parsed, even when other lines have errors — for display only (the piano roll), never for playback */
  partial: Program;
  tokens: Tok[];
  errors: ParseError[];
}

const P = (gain: number, o: Partial<Params> = {}): Params => ({ gain, pan: 0, reverb: 0, delay: 0, cutoff: 0.5, decay: 0.5, wave: '', fill: 0, rev: 0, thin: 0, vary: 0, poly: 0, reso: 0, env: 0.5, drive: 0, pump: 0, sweep: 0, rumble: 0, wobble: [], ...o });
/** velocity of a ghost hit */
export const GHOST = 0.3;
export const DEFAULT_PARAMS: Record<TrackName, Params> = {
  kick: P(0.95, { reverb: 0.03, wave: 'round' }),
  snare: P(0.55, { reverb: 0.2, pan: 0.04, wave: 'classic' }),
  clap: P(0.5, { reverb: 0.28, pan: -0.04 }),
  hat: P(0.3, { reverb: 0.08, pan: 0.18, decay: 0.3, wave: 'metal' }),
  ride: P(0.3, { reverb: 0.1, pan: -0.16, decay: 0.45 }),
  perc: P(0.45, { reverb: 0.16, pan: 0.24, decay: 0.4, wave: 'rim' }),
  bass: P(0.62, { cutoff: 0.35, decay: 0.35, wave: 'round' }),
  pad: P(0.42, { reverb: 0.55, delay: 0.08, cutoff: 0.45, wave: 'saw' }),
  pluck: P(0.38, { reverb: 0.3, delay: 0.3, cutoff: 0.6, pan: -0.12, wave: 'string' }),
  air: P(0.5, { reverb: 0.75, delay: 0.35, decay: 0.7 }),
  s1: P(0.7, { cutoff: 1, decay: 1 }),
  s2: P(0.7, { cutoff: 1, decay: 1 }),
};
const PARAM_NAMES = ['gain', 'pan', 'reverb', 'delay', 'cutoff', 'decay', 'wave', 'fill', 'rev', 'thin', 'vary', 'poly', 'reso', 'env', 'drive', 'pump', 'sweep', 'rumble', 'wobble'];
const VARIATION = ['fill', 'rev', 'thin', 'vary', 'poly'];
/** sound kinds per track; the first one is what you get without a wave line */
export const WAVES: Partial<Record<TrackName, string[]>> = {
  kick: ['round', '808', 'punch', 'dusty'], snare: ['classic', 'crack', 'fat', '808', 'dusty'], hat: ['metal', 'tight', 'dusty'],
  perc: ['rim', 'tom', 'cowbell', 'metal', 'shaker', 'conga', 'clave'],
  bass: ['round', 'acid', 'square', 'reese', '808', 'growl', 'saw', 'organ', 'log'],
  pad: ['saw', 'fm', 'organ', 'strings', 'choir', 'super'],
  pluck: ['string', 'bell', 'saw', 'keys', 'piano', 'flute', 'stab', 'cowbell'],
};
const FILTERED: TrackName[] = ['bass', 'pad', 'pluck'];
/** does a setting do anything on this track (and, when given, with this sound kind)? */
export function takes(tr: TrackName, param: string, wave?: string): boolean {
  if (param === 'wave') return !!WAVES[tr];
  if (param === 'rumble') return tr === 'kick';
  if (param === 'wobble') return tr === 'bass';
  if (param === 'pump') return tr !== 'kick';
  if (param === 'sweep') return FILTERED.includes(tr);
  if (param === 'reso' || param === 'env') return FILTERED.includes(tr) && (tr !== 'pluck' || wave === undefined || wave === 'saw' || wave === 'stab');
  if (param === 'fill') return DRUMS.includes(tr);
  if (VARIATION.includes(param)) return DRUMS.includes(tr) || tr === 'bass' || tr === 'pluck';
  return true;
}
const RANGE: Record<string, [number, number]> = { gain: [0, 1.5], pan: [-1, 1], reverb: [0, 1], delay: [0, 1], cutoff: [0, 1], decay: [0, 1], fill: [0, 32], rev: [0, 32], thin: [0, 1], vary: [0, 1], poly: [0, 1], reso: [0, 1], env: [0, 1], drive: [0, 1], pump: [0, 1], sweep: [0, 32], rumble: [0, 1], wobble: [0, 32] };
export const WOBBLE_MAX = 8;
const GLOBALS = ['tempo', 'scale', 'swing', 'vinyl'];
const ARP_MODES = ['up', 'down', 'updown', 'random'];

interface W { t: string; c: number; cls?: string; id?: string; bad?: boolean }

function closest(word: string, list: readonly string[]): string | null {
  let best: string | null = null, bd = 3;
  for (const cand of list) {
    const d = lev(word, cand);
    if (d < bd) { bd = d; best = cand; }
  }
  return best;
}
function lev(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[n];
}

export function parsePitch(t: string): Pitch | null {
  if (t === 'x' || t === 'X') return { deg: 0, oct: 0 };
  let m = /^([a-gA-G])(#|b)?(-?\d)$/.exec(t);
  if (m) {
    const midi = 12 * (Number(m[3]) + 1) + PC[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return midi >= 12 && midi <= 108 ? { midi } : null;
  }
  m = /^(\d{1,2})([+-]*)$/.exec(t);
  if (m) {
    const n = Number(m[1]);
    if (n < 1 || n > 15) return null;
    let oct = 0;
    for (const ch of m[2]) oct += ch === '+' ? 1 : -1;
    return { deg: n - 1, oct };
  }
  return null;
}

export function parse(src: string): ParseResult {
  const tokens: Tok[] = [];
  const errors: ParseError[] = [];
  const params = {} as Record<TrackName, Params>;
  for (const t of TRACKS) params[t] = { ...DEFAULT_PARAMS[t] };
  const prog: Program = { source: src, swing: 0, root: 0, scaleName: 'c minor', scale: SCALES.minor, vinyl: 0, tracks: {}, params };
  const defined = new Map<string, number>();
  const lines = src.split('\n');

  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li];
    const ci = raw.indexOf('//');
    const code = ci >= 0 ? raw.slice(0, ci) : raw;
    if (ci >= 0) tokens.push({ line: li, col: ci, len: raw.length - ci, cls: 'cm' });
    const words: W[] = [];
    for (const m of code.matchAll(/\S+/g)) words.push({ t: m[0], c: m.index ?? 0 });
    if (!words.length) continue;

    const err = (w: W | null, msg: string) => {
      errors.push({ line: li, col: w ? w.c : 0, len: w ? w.t.length : code.trimEnd().length, msg });
      if (w) w.bad = true;
    };
    const all: W[] = [];
    const flush = () => {
      for (const w of all) tokens.push({ line: li, col: w.c, len: w.t.length, cls: w.bad ? 'err' : (w.cls ?? 'plain'), id: w.bad ? undefined : w.id });
    };

    const h = words[0];
    const hm = /^([A-Za-z][A-Za-z0-9]*)(?:\.([A-Za-z]*))?(:?)(.*)$/.exec(h.t);
    if (!hm) {
      all.push(...words);
      err(h, $t`'${h.t}' — 줄은 트랙 이름(kick, bass …)이나 tempo · scale · swing · vinyl 로 시작해야 합니다.`);
      flush();
      continue;
    }
    const name = hm[1].toLowerCase();
    const param = hm[2] !== undefined ? hm[2].toLowerCase() : undefined;
    const rest = hm[4];
    const headLen = h.t.length - rest.length;
    const head: W = { t: h.t.slice(0, headLen), c: h.c };
    const args = words.slice(1);
    if (rest) args.unshift({ t: rest, c: h.c + headLen });
    all.push(head, ...args);

    const num = (w: W | undefined, lo: number, hi: number, what: string): number | null => {
      if (!w) { err(head, $t`${what} 값이 필요합니다 (${lo}–${hi}).`); return null; }
      const v = Number(w.t);
      if (!/^-?\d*\.?\d+$/.test(w.t) || !Number.isFinite(v)) { err(w, $t`'${w.t}' 은(는) 숫자가 아닙니다. ${what} 값은 ${lo}–${hi} 사이 숫자로 쓰세요.`); return null; }
      if (v < lo || v > hi) { err(w, $t`${what} 값 ${w.t} 은(는) 범위를 벗어났습니다. ${lo}–${hi} 사이로 쓰세요.`); return null; }
      w.cls = 'num';
      return v;
    };
    const extra = (from: number) => { for (let i = from; i < args.length; i++) err(args[i], $t`'${args[i].t}' — 이 줄에서는 필요 없는 값입니다.`); };

    // ---------- global settings ----------
    if (GLOBALS.includes(name) && param === undefined) {
      head.cls = 'gl';
      if (name === 'tempo') { const v = num(args[0], TEMPO_MIN, TEMPO_MAX, 'tempo'); if (v !== null) prog.tempo = v; extra(1); }
      else if (name === 'swing') { const v = num(args[0], 0, 0.6, 'swing'); if (v !== null) prog.swing = v; extra(1); }
      else if (name === 'vinyl') { const v = num(args[0], 0, 1, 'vinyl'); if (v !== null) prog.vinyl = v; extra(1); }
      else {
        const r = args[0], md = args[1];
        const rm = r ? /^([a-gA-G])(#|b)?$/.exec(r.t) : null;
        if (!r) err(head, $t`scale 뒤에 으뜸음과 음계를 쓰세요. 예: 'scale a minor'`);
        else if (!rm) err(r, $t`'${r.t}' 은(는) 으뜸음이 아닙니다. c, eb, f# 처럼 쓰세요.`);
        else {
          r.cls = 'kw';
          prog.root = (PC[rm[1].toLowerCase()] + (rm[2] === '#' ? 1 : rm[2] === 'b' ? -1 : 0) + 12) % 12;
        }
        if (r && !md) err(r, $t`음계 이름이 빠졌습니다. ${Object.keys(SCALES).join(', ')} 중 하나를 쓰세요.`);
        else if (md) {
          const sc = SCALES[md.t.toLowerCase()];
          if (!sc) {
            const s = closest(md.t.toLowerCase(), Object.keys(SCALES));
            err(md, $t`'${md.t}' 은(는) 모르는 음계입니다.${s ? $t` '${s}' 를 뜻했나요?` : ''} 가능: ${Object.keys(SCALES).join(', ')}`);
          } else { md.cls = 'kw'; prog.scale = sc; prog.scaleName = `${r!.t.toLowerCase()} ${md.t.toLowerCase()}`; }
        }
        extra(2);
      }
      flush();
      continue;
    }

    if (!(TRACKS as readonly string[]).includes(name)) {
      const s = closest(name, [...TRACKS, ...GLOBALS]);
      err(head, $t`'${name}' 은(는) 모르는 트랙입니다.${s ? $t` '${s}' 를 뜻했나요?` : ''} 트랙: ${TRACKS.join(', ')}`);
      flush();
      continue;
    }
    const tr = name as TrackName;

    // ---------- track.param value ----------
    if (param !== undefined) {
      head.cls = 'pm';
      if (!PARAM_NAMES.includes(param)) {
        const s = closest(param, PARAM_NAMES);
        err(head, $t`'${param}' 은(는) 모르는 설정입니다.${s ? $t` '${s}' 를 뜻했나요?` : ''} 가능: ${PARAM_NAMES.join(', ')}`);
      } else if (param === 'wave') {
        const opts = WAVES[tr];
        const w = args[0];
        if (!opts) err(head, $t`${tr} 트랙에는 wave 설정이 없습니다. ${Object.keys(WAVES).join(', ')} 트랙에만 있습니다.`);
        else if (!w || !opts.includes(w.t.toLowerCase())) err(w ?? head, $t`${tr}.wave 는 ${opts.join($t` 또는 `)} 중 하나입니다.`);
        else { w.cls = 'kw'; params[tr].wave = w.t.toLowerCase(); }
        extra(1);
      } else if (VARIATION.includes(param) && param !== 'fill' && !takes(tr, param) || param === 'fill' && (tr === 'pad' || tr === 'air')) {
        err(head, $t`${tr} 트랙에는 ${param} 변화 규칙을 쓸 수 없습니다. 칸(스텝)으로 쓰는 트랙(${[...DRUMS, 'bass', 'pluck'].join(', ')})에만 됩니다.`);
        extra(0);
      } else if ((param === 'fill') && (tr === 'bass' || tr === 'pluck')) {
        err(head, $t`fill(마디 끝 채우기)은 드럼과 샘플 트랙에만 됩니다. bass · pluck 에는 vary 나 rev 를 써 보세요.`);
        extra(0);
      } else if (!takes(tr, param)) {
        err(head, param === 'rumble' ? $t`rumble(킥 뒤로 구르는 저음)은 kick 에만 됩니다.` : param === 'wobble' ? $t`wobble(박자에 맞춰 와우와우 열리고 닫히기)은 bass 에만 됩니다.` : param === 'pump' ? $t`pump 는 킥이 울릴 때 다른 소리를 낮추는 설정이라 kick 에는 쓸 수 없습니다.` : $t`${param} 은(는) 필터가 있는 트랙(${FILTERED.join(', ')})에만 됩니다.`);
        // every value of a wrong wobble line is one mistake, not eight
        if (param !== 'wobble') extra(1);
      } else if (param === 'wobble') {
        const vals = args.slice(0, WOBBLE_MAX).map((w) => {
          if (/^\d+$/.test(w.t) && Number(w.t) <= RANGE.wobble[1]) { w.cls = 'num'; return Number(w.t); }
          err(w, $t`'${w.t}' — bass.wobble 에는 한 마디에 몇 번 열릴지 0–32 사이 정수를 1–8개 쓰세요. 여러 개 쓰면 마디를 똑같이 나눠 차례로 써요. 0은 끔입니다. 예: bass.wobble 4 4 8 12`);
          return 0;
        });
        if (!args.length) err(head, $t`bass.wobble 뒤에 한 마디에 몇 번 열릴지 쓰세요. 예: bass.wobble 4 4 8 12`);
        else if (args.length > WOBBLE_MAX) err(args[WOBBLE_MAX], $t`bass.wobble 에는 값을 ${WOBBLE_MAX}개까지 쓸 수 있습니다.`);
        params[tr].wobble = vals;
      } else if (param === 'poly' && args[0] && /^(on|off)$/i.test(args[0].t)) {
        args[0].cls = 'kw'; params[tr].poly = args[0].t.toLowerCase() === 'on' ? 1 : 0;
        extra(1);
      } else {
        const [lo, hi] = RANGE[param];
        if ((param === 'fill' || param === 'rev' || param === 'sweep') && args[0] && !/^\d+$/.test(args[0].t)) { err(args[0], $t`${tr}.${param} 는 몇 마디마다인지 정수로 쓰세요. 예: ${tr}.${param} 4`); extra(1); flush(); continue; }
        const v = num(args[0], lo, hi, `${tr}.${param}`);
        if (v !== null) (params[tr] as unknown as Record<string, number>)[param] = v;
        extra(1);
      }
      flush();
      continue;
    }

    // ---------- track: pattern ----------
    head.cls = 'tr';
    if (defined.has(tr)) err(head, $t`${tr} 트랙은 ${defined.get(tr)! + 1}번째 줄에서 이미 정의했습니다. 한 트랙은 한 줄에만 쓰세요.`);
    defined.set(tr, li);
    if (!args.length) { err(head, $t`${tr}: 뒤에 패턴이 비어 있습니다.`); flush(); continue; }

    if (DRUMS.includes(tr)) {
      const bars = parseSteps(args, `${li}:`, SAMPLES.includes(tr) ? 'sample' : 'drum', err);
      prog.tracks[tr as 'kick'] = { type: 'steps', line: li, bars };
    } else if (tr === 'bass' || (tr === 'pluck' && args[0].t !== 'arp')) {
      const bars = parseSteps(args, `${li}:`, 'note', err);
      prog.tracks[tr] = { type: 'steps', line: li, bars };
    } else if (tr === 'pluck') {
      const a = args[0];
      a.cls = 'kw';
      a.id = `${li}:a`;
      let mode: 'up' | 'down' | 'updown' | 'random' = 'up', rate = 16, octaves = 1;
      for (const w of args.slice(1)) {
        const lw = w.t.toLowerCase();
        if (ARP_MODES.includes(lw)) { w.cls = 'kw'; mode = lw as typeof mode; }
        else if (/^\d+$/.test(w.t)) {
          const v = Number(w.t);
          if (v < 1 || v > 32) err(w, $t`arp 속도 ${w.t} 은(는) 1–32 사이여야 합니다 (한 마디에 몇 음을 칠지).`);
          else { w.cls = 'num'; rate = v; }
        } else if (/^x[1-4]$/.test(lw)) { w.cls = 'num'; octaves = Number(lw.slice(1)); }
        else err(w, $t`'${w.t}' — arp 뒤에는 방향(up, down, updown, random), 속도(예: 16), 옥타브 수(x2)만 올 수 있습니다.`);
      }
      prog.tracks.pluck = { type: 'arp', line: li, mode, rate, octaves, id: a.id };
    } else if (tr === 'pad') {
      let i = 0;
      if (args[0].t === 'chords') { args[0].cls = 'kw'; i = 1; }
      const chords: Chord[] = [];
      let every = 1;
      let hits: Bar[] | undefined;
      for (; i < args.length; i++) {
        const w = args[i];
        if (w.t === 'every') {
          w.cls = 'kw';
          const n = args[i + 1];
          if (!n || !/^\d+$/.test(n.t) || Number(n.t) < 1 || Number(n.t) > 16) err(n ?? w, $t`'every' 뒤에는 화음 하나가 이어질 마디 수(1–16)를 쓰세요.`);
          else { n.cls = 'num'; every = Number(n.t); }
          i++;
          continue;
        }
        if (w.t === 'hits') {
          w.cls = 'kw';
          const hw = args.slice(i + 1);
          if (!hw.length) err(w, $t`'hits' 뒤에 화음을 칠 리듬(예: . . x . . x . .)을 쓰세요.`);
          else hits = parseSteps(hw, `${li}:h`, 'drum', err);
          break;
        }
        const id = `${li}:c${chords.length}`;
        w.id = id;
        if (w.t === '.') { w.cls = 'rest'; chords.push({ deg: 0, seventh: false, rest: true, id }); continue; }
        const m = /^(vii|vi|iv|v|iii|ii|i)(7)?$/i.exec(w.t);
        if (!m) { err(w, $t`'${w.t}' 은(는) 화음이 아닙니다. 음계 안의 로마 숫자 i–vii 를 쓰고, 7 을 붙이면 7화음입니다 (예: i7 VI7 iv7). 쉬려면 '.'`); continue; }
        w.cls = 'chord';
        chords.push({ deg: ROMAN.indexOf(m[1].toLowerCase()), seventh: !!m[2], rest: false, id });
      }
      if (!chords.length) err(head, $t`화음이 하나도 없습니다. 예: pad: chords i iv v i`);
      prog.tracks.pad = { type: 'chords', line: li, chords, every, hits };
    } else {
      const w = args[0];
      const lw = w.t.toLowerCase();
      let density = 0;
      if (lw === 'on') { w.cls = 'kw'; density = 0.6; }
      else if (lw === 'off') { w.cls = 'kw'; density = 0; }
      else { const v = num(w, 0, 1, $t`air 밀도`); if (v !== null) density = v; }
      extra(1);
      prog.tracks.air = { type: 'air', line: li, density };
    }
    flush();
  }

  errors.sort((a, b) => a.line - b.line || a.col - b.col);
  return { program: errors.length ? undefined : prog, partial: prog, tokens, errors };
}

/** Euclidean rhythm: spread k hits as evenly as possible over n steps, then rotate by r */
export function euclid(k: number, n: number, r = 0): boolean[] {
  const out = Array.from({ length: n }, (_, i) => (i * k) % n < k);
  const sh = ((r % n) + n) % n;
  return out.slice(n - sh).concat(out.slice(0, n - sh));
}

function parseSteps(ws0: W[], idPrefix: string, kind: 'drum' | 'note' | 'sample', err: (w: W | null, msg: string) => void): Bar[] {
  // expand Euclidean shorthand like x(3,8) or 1(5,16,2) into ordinary steps
  const ws: W[] = [];
  const ghostsOf = new Map<W, W[]>();
  for (const w of ws0) {
    const m = /^(.+?)\((\d+),(\d+)(?:,(-?\d+))?\)([?!>]*)$/.exec(w.t);
    if (!m) { ws.push(w); continue; }
    const k = Number(m[2]), n = Number(m[3]), r = Number(m[4] ?? 0);
    if (n < 1 || n > 64 || k > n) { err(w, $t`'${w.t}' — 유클리드 리듬은 (칠 횟수, 칸 수[, 돌리기]) 형식이고, 칠 횟수는 칸 수보다 클 수 없습니다 (칸은 64개까지). 예: x(3,8)`); continue; }
    const ghosts = euclid(k, n, r).map((hit) => ({ t: hit ? m[1] + m[5] : '.', c: w.c } as W));
    ghostsOf.set(w, ghosts);
    ws.push(...ghosts);
  }
  const groups: W[][] = [];
  let cur: W[] = [];
  for (const w of ws) {
    if (w.t === '|') { w.cls = 'bar'; groups.push(cur); cur = []; }
    else cur.push(w);
  }
  groups.push(cur);
  const bars: Bar[] = [];
  let k = 0;
  // a tie (~) may continue the last note of the previous bar, so these live across bars
  let last: Ev | null = null;
  let lastN = 16;
  let prevBad = false;
  groups.forEach((g, gi) => {
    if (!g.length) { err(null, $t`${gi + 1}번째 마디가 비어 있습니다 ('|' 사이에 스텝이 없음).`); return; }
    if (g.length > 64) err(g[64], $t`한 마디에는 스텝을 64개까지 쓸 수 있습니다.`);
    const bar: Bar = { n: g.length, events: [], ids: [] };
    g.forEach((w, i) => {
      const id = `${idPrefix}${k++}`;
      bar.ids.push(id);
      w.id = id;
      if (w.t === '.') { w.cls = 'rest'; last = null; prevBad = false; return; }
      if (w.t === '~' || w.t === '_') {
        w.cls = 'tie';
        // one step of this bar, measured in steps of the bar the note started in
        if (last) last.len += lastN / bar.n;
        else if (!prevBad) err(w, k === 1 ? $t`'~'(앞 음 늘이기)가 줄 맨 앞에 있어 이어 붙일 음이 없습니다. 음 바로 뒤에 쓰세요.` : $t`'~'(앞 음 늘이기) 앞에 이어 붙일 음이 없습니다. 바로 앞이 쉼표(.)입니다. 음 바로 뒤에 쓰세요.`);
        return;
      }
      let t = w.t, prob = 1, acc = false, slide = false;
      while (t.length > 1 && /[?!>]$/.test(t) && !(kind !== 'note' && t.endsWith('>'))) {
        if (t.endsWith('?')) prob = 0.5; else if (t.endsWith('!')) acc = true; else slide = true;
        t = t.slice(0, -1);
      }
      let ev: Ev | null = null;
      const own = kind === 'sample' && !/^[xXoO,]$/.test(t) ? parsePitch(t) : null;
      if (own) {
        ev = { i, len: 1, vel: acc ? 1 : 0.72, prob, open: false, pitch: own };
        w.cls = own.midi !== undefined ? 'note' : 'deg';
      } else if (kind !== 'note') {
        if (/^[xXoO]$/.test(t)) {
          const big = acc || t === 'X' || t === 'O';
          ev = { i, len: 1, vel: big ? 1 : 0.72, prob, open: t === 'o' || t === 'O' };
          w.cls = big ? 'acc' : 'hit';
        } else if (t === ',' && !acc) {
          ev = { i, len: 1, vel: GHOST, prob, open: false, ghost: true };
          w.cls = 'hit';
        } else if (t === ',') err(w, $t`'${w.t}' — 콤마(,)는 아주 여리게 치는 기호라서 세게(!)와 함께 쓸 수 없습니다. 여리게는 ',', 세게는 'X' 로 쓰세요.`);
        else if (t.includes('>')) err(w, $t`'${w.t}' 에 붙인 미끄러지기(>)는 음이 있는 bass 와 pluck 에만 됩니다.`);
        else if (kind === 'sample') err(w, $t`'${w.t}' 은(는) 샘플 줄에 쓸 수 없습니다. x(녹음한 그대로 틀기) X(세게) ,(아주 여리게) .(쉼) 또는 음(1–7, '5-' 는 한 옥타브 아래, '3+' 는 위, c4)을 쓰세요. 뒤에 ! 를 붙이면 세게, ? 는 가끔만 울립니다.`);
        else err(w, $t`'${w.t}' 은(는) 드럼 스텝이 아닙니다. x(치기) X(세게) ,(아주 여리게) o(열린 소리) .(쉼) ~(늘이기), 뒤에 ? 를 붙이면 50% 확률입니다.`);
      } else {
        const pitch = parsePitch(t);
        if (pitch) {
          ev = { i, len: 1, vel: acc || t === 'X' ? 1 : 0.78, prob, open: false, pitch, ...(slide && { slide }) };
          w.cls = pitch.midi !== undefined ? 'note' : 'deg';
        } else err(w, $t`'${w.t}' 은(는) 음이 아닙니다. 음계 번호(1–7, '5-' 는 한 옥타브 아래, '3+' 는 위), 음이름(c2, eb3, f#1), x(으뜸음) 중 하나를 쓰세요. 뒤에 ! 를 붙이면 세게, ? 는 가끔만, > 는 다음 음으로 미끄러집니다.`);
      }
      prevBad = !ev;
      if (ev) { bar.events.push(ev); last = ev; lastN = bar.n; } else last = null;
    });
    bars.push(bar);
  });
  // the shorthand word itself gets the colour and step id of its first step (and turns red if any step was wrong)
  for (const [w, gs] of ghostsOf) {
    w.id = gs[0].id;
    w.bad = gs.some((g) => g.bad);
    w.cls = 'kw';
  }
  return bars;
}

// ---------- pitch helpers ----------
const LOW: Record<string, number> = { bass: 28, pluck: 55, pad: 48, air: 62 };
/** midi note of the scale root in the register used by a track */
export function trackBase(root: number, tr: string): number {
  // nobody knows which note a sound file holds, so step 1 is the file itself whatever the key
  if (tr === 's1' || tr === 's2') return 60;
  const lo = LOW[tr] ?? 48;
  return lo + (((root - lo) % 12) + 12) % 12;
}
export function degToMidi(scale: number[], base: number, deg: number): number {
  const len = scale.length;
  const o = Math.floor(deg / len);
  return base + scale[deg - o * len] + 12 * o;
}
export function pitchToMidi(p: Program, tr: string, pitch: Pitch): number {
  if (pitch.midi !== undefined) return pitch.midi;
  return degToMidi(p.scale, trackBase(p.root, tr), pitch.deg ?? 0) + 12 * (pitch.oct ?? 0);
}
const fold = (m: number, lo: number, hi: number) => { while (m < lo) m += 12; while (m >= hi) m -= 12; return m; };
export function chordMidis(p: Program, ch: { deg: number; seventh: boolean }): { notes: number[]; root: number } {
  const base = trackBase(p.root, 'pad');
  const steps = ch.seventh ? [0, 2, 4, 6] : [0, 2, 4];
  const notes = [...new Set(steps.map((k) => fold(degToMidi(p.scale, base, ch.deg + k), 52, 76)))].sort((a, b) => a - b);
  const root = fold(degToMidi(p.scale, base, ch.deg), 36, 48);
  return { notes, root };
}
export function arpNotes(p: Program, ch: { deg: number; seventh: boolean }, mode: string, octaves: number): number[] {
  const { notes } = chordMidis(p, ch);
  const shift = notes[0] < 57 ? 12 : 0;
  let seq: number[] = [];
  for (let o = 0; o < octaves; o++) for (const n of notes) seq.push(n + shift + 12 * o);
  if (mode === 'down') seq = seq.reverse();
  else if (mode === 'updown' && seq.length > 2) seq = seq.concat(seq.slice(1, -1).reverse());
  return seq;
}

/** token ids that are "under the playhead" for a bar / 16th step — used for the step indicators in the editor */
export function activeIds(p: Program, bar: number, s: number): string[] {
  const out: string[] = [];
  const stepId = (bars: Bar[]) => {
    const b = bars[bar % bars.length];
    out.push(b.ids[Math.floor((s * b.n) / 16)]);
  };
  for (const tr of TRACKS) {
    const tp = p.tracks[tr];
    if (!tp) continue;
    if (tp.type === 'steps') stepId(tp.bars);
    else if (tp.type === 'chords') {
      out.push(tp.chords[Math.floor(bar / tp.every) % tp.chords.length].id);
      if (tp.hits) stepId(tp.hits);
    } else if (tp.type === 'arp') out.push(tp.id);
  }
  return out;
}
