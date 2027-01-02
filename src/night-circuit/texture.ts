// "음색" panel: sliders that change how each track sounds (brightness, ring length, space, echo, volume, pan, waveform).
// Like the piano roll it keeps no state of its own: every change is written into the deck's code as a
// `track.param value` line (for example `pad.cutoff 0.62`) and applied, so the code stays the single score.

import { t as $t } from './i18n';
import { parse, TRACKS, TRACK_KO, takes, type TrackName, type Params } from './lang';
import { readLine, writeLine, toBars, fromBars, splitMark, nextNote, setSlides } from './model';

export interface TextureHost {
  getText(deck: number): string;
  setText(deck: number, text: string): void;
}

type NumParam = 'cutoff' | 'decay' | 'reverb' | 'delay' | 'gain' | 'pan' | 'reso' | 'env' | 'drive' | 'pump' | 'sweep' | 'rumble';
const SLIDERS: { key: NumParam; label: string; hint: string; min: number; max: number; step?: number }[] = [
  { key: 'cutoff', label: $t`밝기`, hint: $t`필터를 열면 고음이 살아나 밝고 날카롭게, 닫으면 어둡고 둥글게`, min: 0, max: 1 },
  { key: 'decay', label: $t`울림 길이`, hint: $t`소리가 사라지기까지 걸리는 시간`, min: 0, max: 1 },
  { key: 'reverb', label: $t`공간감`, hint: $t`큰 방에서 울리는 잔향의 양`, min: 0, max: 1 },
  { key: 'delay', label: $t`메아리`, hint: $t`박자에 맞춰 되풀이되는 메아리의 양`, min: 0, max: 1 },
  { key: 'gain', label: $t`볼륨`, hint: $t`이 트랙의 소리 크기`, min: 0, max: 1.5 },
  { key: 'pan', label: $t`좌우`, hint: $t`왼쪽(-1) ↔ 가운데(0) ↔ 오른쪽(1)`, min: -1, max: 1 },
  { key: 'drive', label: $t`거칠기`, hint: $t`소리를 찌그러뜨려 거칠고 단단하게`, min: 0, max: 1 },
  { key: 'pump', label: $t`킥에 맞춰 숨쉬기`, hint: $t`킥이 칠 때마다 작아졌다가 돌아와서 곡 전체가 출렁여요`, min: 0, max: 1 },
  { key: 'rumble', label: $t`구르는 저음`, hint: $t`킥 뒤를 낮게 우르릉거리는 소리로 채워요. 하드 테크노의 저음이에요`, min: 0, max: 1 },
  { key: 'reso', label: $t`찌르는 소리`, hint: $t`필터가 휘파람처럼 울려서 삐용거려요`, min: 0, max: 1 },
  { key: 'env', label: $t`칠 때마다 열리기`, hint: $t`음을 칠 때마다 밝아졌다가 닫히는 폭. 가운데가 기본이에요`, min: 0, max: 1 },
  { key: 'sweep', label: $t`천천히 열리고 닫히기`, hint: $t`정한 마디 수에 걸쳐 밝아졌다가 다시 어두워져요. 0은 끔이에요`, min: 0, max: 32, step: 1 },
];
const WAVES: Partial<Record<TrackName, { id: string; label: string }[]>> = {
  bass: [{ id: 'round', label: $t`둥근 베이스: 깊고 부드러운 소리` }, { id: 'acid', label: $t`애시드: 꿈틀거리며 삐용거리는 소리` }, { id: 'square', label: $t`네모파: 속이 빈 나무 같은 소리` }, { id: 'reese', label: $t`리스: 여러 겹이 서로 어긋나 으르렁거리는 소리` }],
  perc: [{ id: 'rim', label: $t`림: 북 테두리를 때리는 딱 소리` }, { id: 'tom', label: $t`톰: 둥둥 울리는 작은북` }, { id: 'cowbell', label: $t`카우벨: 땡땡거리는 종` }, { id: 'metal', label: $t`쇠: 쇠파이프를 때리는 소리` }],
  pad: [{ id: 'saw', label: $t`톱니파 — 따뜻하고 두꺼운 신스` }, { id: 'fm', label: $t`FM — 유리처럼 맑은 전자 피아노` }],
  pluck: [{ id: 'string', label: $t`현 — 기타처럼 튕기는 소리` }, { id: 'bell', label: $t`종 — 맑게 울리는 금속 소리` }, { id: 'saw', label: $t`톱니파: 멜로딕 테크노의 밝은 신스` }],
};
// quick looks: several parameters at once
const LOOKS: { id: string; label: string; set: Partial<Record<NumParam, number>> }[] = [
  { id: 'warm', label: $t`따뜻하게`, set: { cutoff: 0.3, decay: 0.55, reverb: 0.35 } },
  { id: 'bright', label: $t`밝게`, set: { cutoff: 0.8, decay: 0.4 } },
  { id: 'far', label: $t`멀리서`, set: { cutoff: 0.35, reverb: 0.85, delay: 0.45 } },
  { id: 'dry', label: $t`바짝 마르게`, set: { reverb: 0.02, delay: 0, decay: 0.2 } },
  { id: 'long', label: $t`길게 퍼지게`, set: { decay: 0.9, reverb: 0.6 } },
  { id: 'rough', label: $t`거칠게`, set: { drive: 0.5 } },
];

export class TexturePanel {
  deck = 0;
  track: TrackName = 'pad';
  private inputs = new Map<NumParam, HTMLInputElement>();
  private outs = new Map<NumParam, HTMLOutputElement>();
  private waveSel: HTMLSelectElement;
  private waveRow: HTMLElement;
  private slideRow: HTMLElement;
  private msg: HTMLElement;
  private timer = 0;

  constructor(private root: HTMLElement, private host: TextureHost) {
    const trackSel = root.querySelector<HTMLSelectElement>('[name="ttrack"]')!;
    trackSel.innerHTML = TRACKS.map((t) => `<option value="${t}"${t === 'pad' ? ' selected' : ''}>${TRACK_KO[t]} (${t})</option>`).join('');
    trackSel.addEventListener('change', () => { this.track = trackSel.value as TrackName; this.sync(); });
    root.querySelectorAll<HTMLInputElement>('input[name="tdeck"]').forEach((el) => el.addEventListener('change', () => { this.deck = Number(el.value); this.sync(); }));

    const grid = root.querySelector('.tsliders')!;
    grid.innerHTML = SLIDERS.map((s) => `
      <label class="tsl" title="${s.hint}">
        <span class="tl">${s.label}<small>${s.key}</small></span>
        <input type="range" min="${s.min}" max="${s.max}" step="${s.step ?? 0.01}" data-p="${s.key}" aria-describedby="th-${s.key}" />
        <output></output>
        <small class="th" id="th-${s.key}">${s.hint}</small>
      </label>`).join('');
    grid.querySelectorAll<HTMLInputElement>('input[data-p]').forEach((el) => {
      const key = el.dataset.p as NumParam;
      this.inputs.set(key, el);
      this.outs.set(key, el.parentElement!.querySelector('output')!);
      el.addEventListener('input', () => { this.outs.get(key)!.textContent = show(key, Number(el.value)); this.write({ [key]: Number(el.value) }); });
    });
    this.waveRow = root.querySelector('.twave')!;
    this.waveSel = this.waveRow.querySelector('select')!;
    this.waveSel.addEventListener('change', () => this.write({ wave: this.waveSel.value }));
    this.slideRow = document.createElement('div');
    this.slideRow.className = 'tslide';
    this.slideRow.innerHTML = `<span>${$t`미끄러지는 음`}</span><div class="seg2">${[$t`없음`, $t`군데군데`, $t`모두`].map((l, i) => `<button type="button" data-v="${i}">${l}</button>`).join('')}</div><small></small>`;
    this.waveRow.after(this.slideRow);
    this.slideRow.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-v]');
      const src = this.host.getText(this.deck), l = readLine(src, this.track);
      if (!b || !l) return;
      this.host.setText(this.deck, writeLine(src, this.track, fromBars(setSlides(toBars(l.body), Number(b.dataset.v) as 0 | 1 | 2))));
      this.sync();
    });
    this.msg = root.querySelector('.tmsg')!;

    const looks = root.querySelector('.tlooks')!;
    looks.innerHTML = LOOKS.map((l) => `<button type="button" data-look="${l.id}">${l.label}</button>`).join('') + `<button type="button" data-look="reset" class="treset">${$t`기본값으로`}</button>`;
    looks.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-look]');
      if (!b) return;
      if (b.dataset.look === 'reset') { this.reset(); return; }
      const look = LOOKS.find((l) => l.id === b.dataset.look)!;
      this.write(look.set, true);
    });
  }

  /** read the current values of the chosen deck and track from its code */
  sync() {
    const r = parse(this.host.getText(this.deck));
    if (!r.program) { this.say($t`코드에 오류가 있어서 지금 값을 읽을 수 없어요. 위 편집기의 빨간 줄을 먼저 고쳐 주세요.`, true); return; }
    const p: Params = r.program.params[this.track];
    for (const s of SLIDERS) {
      const v = p[s.key];
      this.inputs.get(s.key)!.value = String(v);
      this.outs.get(s.key)!.textContent = show(s.key, v);
      // only what this instrument (and this kind of sound) has
      this.inputs.get(s.key)!.closest<HTMLElement>('.tsl')!.hidden = !takes(this.track, s.key, p.wave);
    }
    this.syncSlides();
    const waves = WAVES[this.track];
    this.waveRow.hidden = !waves;
    if (waves) {
      this.waveSel.innerHTML = waves.map((w) => `<option value="${w.id}">${w.label}</option>`).join('');
      this.waveSel.value = p.wave || waves[0].id;
    }
    const used = r.program.tracks[this.track];
    this.say(used ? $t`덱 ${'AB'[this.deck]}의 ${TRACK_KO[this.track]} 음색이에요. 바꾸면 바로 들리고, 코드에도 '${this.track}.설정 값' 줄로 써져요.` : $t`덱 ${'AB'[this.deck]}에는 지금 ${TRACK_KO[this.track]} 줄이 없어서, 바꿔도 소리는 나지 않아요.`);
  }

  private syncSlides() {
    const l = this.track === 'bass' || this.track === 'pluck' ? readLine(this.host.getText(this.deck), this.track) : null;
    this.slideRow.hidden = !l || /^arp\b/.test(l.body);
    if (this.slideRow.hidden) return;
    const bars = toBars(l!.body);
    let touching = 0, on = 0;
    bars.forEach((bar, b) => bar.forEach((tok, i) => { if (!/^[.~_]$/.test(tok) && nextNote(bars, b, i)) { touching++; if (splitMark(tok).slide) on++; } }));
    const now = on === 0 ? 0 : on === touching ? 2 : 1;
    for (const b of this.slideRow.querySelectorAll<HTMLButtonElement>('button')) { b.setAttribute('aria-pressed', String(Number(b.dataset.v) === now)); b.disabled = !touching; }
    this.slideRow.querySelector('small')!.textContent = touching ? $t`끊지 않고 다음 음으로 높이만 옮겨 가요. 음 하나씩은 덱에서 음을 눌러 정해요.` : $t`붙어 있는 음이 없어서 미끄러질 수 없어요. 덱에서 음의 길이를 늘려 다음 음에 붙여 보세요.`;
  }

  private say(t: string, err = false) {
    this.msg.textContent = t;
    this.msg.className = `tmsg${err ? ' err' : ''}`;
  }

  /** write parameter lines into the code; slider drags are applied a moment after they stop */
  private write(values: Partial<Record<NumParam | 'wave', number | string>>, now = false) {
    let src = this.host.getText(this.deck);
    for (const [k, v] of Object.entries(values)) src = setParamLine(src, this.track, k, typeof v === 'number' ? fmt(v) : v);
    clearTimeout(this.timer);
    const go = () => { this.host.setText(this.deck, src); this.sync(); };
    if (now) go(); else this.timer = window.setTimeout(go, 25);
  }

  private reset() {
    let src = this.host.getText(this.deck);
    const re = new RegExp(`^\\s*${this.track}\\.(${[...SLIDERS.map((s) => s.key), 'wave'].join('|')})\\b.*\\n?`, 'gm');
    src = src.replace(re, '');
    this.host.setText(this.deck, src);
    this.sync();
    this.say($t`${TRACK_KO[this.track]}의 음색 줄을 지워서 기본값으로 돌렸어요.`);
  }
}

const show = (key: NumParam, v: number) => (key === 'sweep' ? (v ? $t`${v}마디` : $t`끔`) : v.toFixed(2));
const fmt = (v: number) => String(Math.round(v * 100) / 100);

/** replace `track.param …` or add it after the last line of settings */
export function setParamLine(src: string, tr: string, param: string, value: string): string {
  const lines = src.split('\n');
  const re = new RegExp(`^(\\s*)${tr}\\.${param}\\b`);
  const i = lines.findIndex((l) => re.test(l));
  const text = `${tr}.${param} ${value}`;
  if (i >= 0) { lines[i] = text; return lines.join('\n'); }
  let at = -1;
  lines.forEach((l, k) => { if (/^\s*\w+\.\w+\s/.test(l)) at = k; });
  if (at < 0) {
    // no settings yet: leave one empty line after the tracks
    while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
    lines.push('', text, '');
    return lines.join('\n');
  }
  lines.splice(at + 1, 0, text);
  return lines.join('\n');
}
