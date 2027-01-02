// The helper under the code editor: shows every value the line you are on can take, and types it for you.
// Press several in a row and they fill the line from left to right.

import { type Program, type TrackName, TRACKS, TRACK_KO, WAVES, TEMPO_MIN, TEMPO_MAX, takes } from './lang';
import { LAMP, STARTER, SCALE_INFO, WAVE_INFO, WOBBLES, ROOTS, rootLabel, isDrum, isSample, chordChoices, noteChoices } from './model';
import { t, tr as T } from './i18n';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
type Item = [token: string, label: string, cls?: string];

const PARAMS: Record<string, () => string> = {
  gain: () => t`음량 0–1.5`, pan: () => t`좌우 -1–1`, reverb: () => t`공간의 울림 0–1`, delay: () => t`메아리 0–1`, cutoff: () => t`밝기 0–1`, decay: () => t`울리는 길이 0–1`,
  wave: () => t`소리 종류`, fill: () => t`몇 마디마다 끝을 채울지 0–32`, rev: () => t`몇 마디마다 거꾸로 칠지 0–32`, thin: () => t`빼먹을 확률 0–1`, vary: () => t`바꿔 칠 확률 0–1`, poly: () => t`마디와 어긋나게 돌기 on / off`,
  reso: () => t`찌르는 소리 0–1`, env: () => t`칠 때마다 열리는 정도 0–1`, drive: () => t`거칠기 0–1`, pump: () => t`킥에 맞춰 숨쉬기 0–1`, sweep: () => t`몇 마디에 걸쳐 열리고 닫힐지 0–32`, rumble: () => t`킥 뒤로 구르는 저음 0–1`, wobble: () => t`한 마디에 몇 번 와우와우 열릴지 0–32, 8개까지`,
};

export class Palette {
  private key = '';
  constructor(private el: HTMLElement, private ta: HTMLTextAreaElement, private prog: () => Program) {
    for (const ev of ['keyup', 'click', 'focus', 'input', 'select']) ta.addEventListener(ev, () => this.sync());
    // keep the caret in the editor when a helper button is pressed
    el.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('button')) e.preventDefault(); });
    el.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (!b) return;
      if (b.dataset.line) this.insertLine(b.dataset.line);
      else if (b.dataset.arg) this.setArg(Number(b.dataset.at), b.dataset.arg);
      else if (b.dataset.mark) this.mark(b.dataset.mark);
      else if (b.dataset.tok) this.insert(b.dataset.tok);
    });
  }
  private line() {
    const v = this.ta.value, at = this.ta.selectionStart, s = v.lastIndexOf('\n', at - 1) + 1, e0 = v.indexOf('\n', at), e = e0 < 0 ? v.length : e0;
    return { s, e, text: v.slice(s, e), at };
  }
  sync() {
    const { text, at, s } = this.line(), p = this.prog();
    const code = text.split('//')[0];
    const head = /^\s*([a-z][a-z0-9]*)(?:\.([a-z]*))?/i.exec(code);
    const name = head?.[1].toLowerCase() ?? '', param = head?.[2]?.toLowerCase();
    const bar = (code.slice(0, at - s).match(/\|/g) ?? []).length;
    const afterHits = /\bhits\b/.test(code.slice(0, at - s));
    const key = [name, param, p.scaleName, bar, afterHits, p.tracks.pad?.type === 'chords' ? p.tracks.pad.chords.map((c) => c.deg).join('') : ''].join('|');
    if (key === this.key) return;
    this.key = key;
    this.el.innerHTML = this.html(name, param, p, bar, afterHits);
  }
  private html(name: string, param: string | undefined, p: Program, bar: number, afterHits: boolean): string {
    const wrap = (title: string, body: string, lamp = 'var(--dim)') => `<p style="--lamp:${lamp}">${title}</p><div class="pbtns" style="--lamp:${lamp}">${body}</div>`;
    const btn = ([tok, label, cls = '']: Item) => `<button type="button" data-tok="${esc(tok)}" class="${cls}"><code>${esc(tok)}</code>${label}</button>`;
    if ((TRACKS as readonly string[]).includes(name)) {
      const k = name as TrackName, ko = T(TRACK_KO[k]);
      if (param === 'wave' && WAVES[k]) return wrap(t`${ko} 소리 종류. 누르면 바뀌어요.`, WAVES[k]!.map((w) => `<button type="button" data-at="1" data-arg="${w}"><code>${w}</code>${WAVE_INFO[k]![w].name()} · ${WAVE_INFO[k]![w].like()}</button>`).join(''), LAMP[k]);
      if (param === 'wobble' && takes(k, param)) return wrap(t`한 마디에 몇 번 와우와우 열릴지. 숫자를 여러 개(8개까지) 쓰면 마디를 똑같이 나눠 차례로 써요. 0은 끔이에요.`, [['0', () => t`끔`] as const, ...WOBBLES].map(([v, l]) => `<button type="button" data-line="${k}.wobble ${v}"><code>${v}</code>${l()}</button>`).join(''), LAMP[k]);
      if (param !== undefined) {
        return wrap(t`${ko} 소리 설정. 이름 뒤에 값을 써요.`, Object.entries(PARAMS).filter(([n]) => takes(k, n)).map(([n, d]) => `<span class="${n === param ? 'cur' : ''}"><code>${k}.${n}</code>${d()}${n === 'wave' ? ' ' + WAVES[k]!.join(' / ') : ''}</span>`).join(''), LAMP[k]);
      }
      if (isDrum(k) || (k === 'pad' && afterHits)) {
        const items: Item[] = [['x', t`치기`], ['X', t`세게`], [',', t`아주 여리게`], ['.', t`쉼`], ['x?', t`가끔만`]];
        if (isSample(k)) items.push(...noteChoices(p, k, bar)[1].map((c): Item => [c.token, c.deg ? t`${c.midi - 60}반음 높게` : t`녹음한 높이`]));
        if (k === 'hat') items.splice(3, 0, ['o', t`길게`], ['O', t`길고 세게`]);
        return wrap(t`${ko} 줄에 쓸 수 있는 기호`, items.map(btn).join('') + `<button type="button" data-tok="|"><code>|</code>${t`다음 마디`}</button><button type="button" data-tok="x(5,16)"><code>x(5,16)</code>${t`16칸에 5번 고르게`}</button>`, LAMP[k]);
      }
      if (k === 'pad') {
        const all = chordChoices(p);
        return wrap(t`화음 자리에 쓸 수 있는 값은 이 15가지예요`, all.map((c) => btn([c.token, c.name, c.role])).join('') + btn(['.', t`쉼`]) + btn(['every 2', t`두 마디씩`]) + btn(['hits . . . x . . x .', t`리듬으로 치기`]), LAMP.pad);
      }
      if (k === 'air') return wrap(t`공기 소리의 양. 0은 없음, 1은 가득이에요.`, (['0.2', '0.4', '0.6', '0.8', '1'] as string[]).map((v) => btn([v, ''])).join(''), LAMP.air);
      const rows = noteChoices(p, k, bar);
      return wrap(t`${ko} 줄에 쓸 수 있는 음. 밝은 음이 이 마디의 화음과 잘 어울려요.`, [2, 1, 0].flatMap((r) => rows[r].map((c) => btn([c.token, c.name + (r === 0 ? '↑' : r === 2 ? '↓' : ''), c.inChord ? 'fit' : 'dim']))).join('')
        + btn(['~', t`늘이기`]) + btn(['.', t`쉼`]) + `<button type="button" data-mark="!"><code>!</code>${t`세게`}</button><button type="button" data-mark="?"><code>?</code>${t`가끔만`}</button><button type="button" data-mark="&gt;"><code>&gt;</code>${t`다음 음으로 미끄러지기`}</button>` + btn(['|', t`다음 마디`])
        + (k === 'pluck' ? `<button type="button" data-line="pluck: arp updown 16 x2"><code>arp</code>${t`자동 아르페지오로`}</button>` : ''), LAMP[k]);
    }
    if (name === 'scale') {
      return wrap(t`으뜸음 12가지와 음계 ${SCALE_INFO.length}가지`, ROOTS.map((r) => `<button type="button" data-at="1" data-arg="${r}"><code>${r}</code>${rootLabel(r)}</button>`).join('') + SCALE_INFO.map((s) => `<button type="button" data-at="2" data-arg="${s.id}"><code>${s.id}</code>${s.mood()}</button>`).join(''));
    }
    if (name === 'tempo') return wrap(t`빠르기 ${TEMPO_MIN}–${TEMPO_MAX} (1분에 몇 박)`, ['72', '90', '110', '122', '132', '145', '174'].map((v) => `<button type="button" data-at="1" data-arg="${v}"><code>${v}</code></button>`).join(''));
    if (name === 'swing' || name === 'vinyl') return wrap(name === 'swing' ? t`통통 튀는 정도 0–0.6` : t`레코드 잡음 0–1`, ['0', '0.1', '0.2', '0.3', '0.5'].map((v) => `<button type="button" data-at="1" data-arg="${v}"><code>${v}</code></button>`).join(''));
    const src = this.ta.value;
    const free = TRACKS.filter((k) => !new RegExp(`^\\s*${k}(?![\\w.])`, 'im').test(src));
    return wrap(t`새 줄에 쓸 수 있는 것. 누르면 바로 써져요.`, free.map((k) => `<button type="button" data-line="${k}: ${STARTER[k]}" style="--lamp:${LAMP[k]}"><code>${k}</code>${T(TRACK_KO[k])}</button>`).join('')
      + (['swing 0.12', 'vinyl 0.4', 'scale a minor', 'tempo 120'] as string[]).filter((l) => !new RegExp(`^\\s*${l.split(' ')[0]}\\b`, 'im').test(src)).map((l) => `<button type="button" data-line="${l}"><code>${l.split(' ')[0]}</code></button>`).join(''));
  }
  /** type through the browser so that undo keeps working */
  private type(from: number, to: number, text: string) {
    this.ta.focus({ preventScroll: true });
    this.ta.setSelectionRange(from, to);
    if (!document.execCommand('insertText', false, text)) { this.ta.setRangeText(text, from, to, 'end'); this.ta.dispatchEvent(new Event('input', { bubbles: true })); }
  }
  private token() {
    const { s, text, at } = this.line(), c = at - s;
    const code = text.split('//')[0];
    for (const m of code.matchAll(/\S+/g)) if (c >= m.index! && c <= m.index! + m[0].length) return { from: s + m.index!, to: s + m.index! + m[0].length, tok: m[0], first: m.index === code.search(/\S/) };
    return null;
  }
  private insert(tok: string) {
    const k = this.token();
    if (k && !k.first && k.tok !== 'chords' && k.tok !== '|' && tok !== '|' && !/\s/.test(tok)) this.type(k.from, k.to, tok);
    else {
      const at = k ? k.to : this.ta.selectionStart, v = this.ta.value;
      const pre = at > 0 && !/\s/.test(v[at - 1]) ? ' ' : '', post = v[at] && !/\s/.test(v[at]) ? ' ' : '';
      this.type(at, at, pre + tok + post);
      if (post) return;
    }
    // move on to the next step, so the next press fills the next one
    const { e } = this.line(), v = this.ta.value;
    const m = /^\s+(\S+)/.exec(v.slice(this.ta.selectionStart, e));
    if (m && !m[1].startsWith('//')) {
      let from = this.ta.selectionStart + m[0].length - m[1].length, to = from + m[1].length;
      if (m[1] === '|') { const n = /^\s+(\S+)/.exec(v.slice(to, e)); if (n) { from = to + n[0].length - n[1].length; to = from + n[1].length; } }
      if (!/^(every|hits)$/.test(v.slice(from, to))) this.ta.setSelectionRange(from, to);
    }
    this.sync();
  }
  private mark(ch: string) {
    const k = this.token();
    if (!k || k.first || /^[.~|]$/.test(k.tok)) return;
    this.type(k.from, k.to, k.tok.includes(ch) ? k.tok.replace(ch, '') : k.tok + ch);
    this.ta.setSelectionRange(k.from, k.from); this.sync();
  }
  private insertLine(text: string) {
    const { s, e, text: cur } = this.line();
    const name = text.split(/[: ]/)[0].replace('.', '\\.');
    if (!cur.trim() || new RegExp(`^\\s*${name}(?![\\w.])`, 'i').test(cur)) this.type(s, e, text); else this.type(e, e, '\n' + text);
    this.key = ''; this.sync();
  }
  private setArg(n: number, value: string) {
    const { s, e, text } = this.line(), w = text.split('//')[0].trim().split(/\s+/);
    if (w[0].toLowerCase() === 'scale') { w[1] ??= 'a'; w[2] ??= 'minor'; }
    w[n] = value;
    this.type(s, e, w.join(' '));
    this.key = ''; this.sync();
  }
}
