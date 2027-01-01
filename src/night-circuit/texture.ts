// "음색" panel: sliders that change how each track sounds (brightness, ring length, space, echo, volume, pan, waveform).
// Like the piano roll it keeps no state of its own: every change is written into the deck's code as a
// `track.param value` line (for example `pad.cutoff 0.62`) and applied, so the code stays the single score.

import { t as $t } from './i18n';
import { parse, TRACKS, TRACK_KO, type TrackName, type Params } from './lang';

export interface TextureHost {
  getText(deck: number): string;
  setText(deck: number, text: string): void;
}

type NumParam = 'cutoff' | 'decay' | 'reverb' | 'delay' | 'gain' | 'pan';
const SLIDERS: { key: NumParam; label: string; hint: string; min: number; max: number }[] = [
  { key: 'cutoff', label: $t`밝기`, hint: $t`필터를 열면 고음이 살아나 밝고 날카롭게, 닫으면 어둡고 둥글게`, min: 0, max: 1 },
  { key: 'decay', label: $t`울림 길이`, hint: $t`소리가 사라지기까지 걸리는 시간`, min: 0, max: 1 },
  { key: 'reverb', label: $t`공간감`, hint: $t`큰 방에서 울리는 잔향의 양`, min: 0, max: 1 },
  { key: 'delay', label: $t`메아리`, hint: $t`박자에 맞춰 되풀이되는 메아리의 양`, min: 0, max: 1 },
  { key: 'gain', label: $t`볼륨`, hint: $t`이 트랙의 소리 크기`, min: 0, max: 1.5 },
  { key: 'pan', label: $t`좌우`, hint: $t`왼쪽(-1) ↔ 가운데(0) ↔ 오른쪽(1)`, min: -1, max: 1 },
];
const WAVES: Partial<Record<TrackName, { id: string; label: string }[]>> = {
  pad: [{ id: 'saw', label: $t`톱니파 — 따뜻하고 두꺼운 신스` }, { id: 'fm', label: $t`FM — 유리처럼 맑은 전자 피아노` }],
  pluck: [{ id: 'string', label: $t`현 — 기타처럼 튕기는 소리` }, { id: 'bell', label: $t`종 — 맑게 울리는 금속 소리` }],
};
// quick looks: several parameters at once
const LOOKS: { id: string; label: string; set: Partial<Record<NumParam, number>> }[] = [
  { id: 'warm', label: $t`따뜻하게`, set: { cutoff: 0.3, decay: 0.55, reverb: 0.35 } },
  { id: 'bright', label: $t`밝게`, set: { cutoff: 0.8, decay: 0.4 } },
  { id: 'far', label: $t`멀리서`, set: { cutoff: 0.35, reverb: 0.85, delay: 0.45 } },
  { id: 'dry', label: $t`바짝 마르게`, set: { reverb: 0.02, delay: 0, decay: 0.2 } },
  { id: 'long', label: $t`길게 퍼지게`, set: { decay: 0.9, reverb: 0.6 } },
];

export class TexturePanel {
  deck = 0;
  track: TrackName = 'pad';
  private inputs = new Map<NumParam, HTMLInputElement>();
  private outs = new Map<NumParam, HTMLOutputElement>();
  private waveSel: HTMLSelectElement;
  private waveRow: HTMLElement;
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
        <input type="range" min="${s.min}" max="${s.max}" step="0.01" data-p="${s.key}" aria-describedby="th-${s.key}" />
        <output></output>
        <small class="th" id="th-${s.key}">${s.hint}</small>
      </label>`).join('');
    grid.querySelectorAll<HTMLInputElement>('input[data-p]').forEach((el) => {
      const key = el.dataset.p as NumParam;
      this.inputs.set(key, el);
      this.outs.set(key, el.parentElement!.querySelector('output')!);
      el.addEventListener('input', () => { this.outs.get(key)!.textContent = Number(el.value).toFixed(2); this.write({ [key]: Number(el.value) }); });
    });
    this.waveRow = root.querySelector('.twave')!;
    this.waveSel = this.waveRow.querySelector('select')!;
    this.waveSel.addEventListener('change', () => this.write({ wave: this.waveSel.value }));
    this.msg = root.querySelector('.tmsg')!;

    const looks = root.querySelector('.tlooks')!;
    looks.innerHTML = LOOKS.map((l) => `<button type="button" data-look="${l.id}">${l.label}</button>`).join('') + $t`<button type="button" data-look="reset" class="treset">기본값으로</button>`;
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
      this.outs.get(s.key)!.textContent = v.toFixed(2);
    }
    const waves = WAVES[this.track];
    this.waveRow.hidden = !waves;
    if (waves) {
      this.waveSel.innerHTML = waves.map((w) => `<option value="${w.id}">${w.label}</option>`).join('');
      this.waveSel.value = p.wave || waves[0].id;
    }
    const used = r.program.tracks[this.track];
    this.say(used ? $t`덱 ${'AB'[this.deck]}의 ${TRACK_KO[this.track]} 음색이에요. 바꾸면 바로 들리고, 코드에도 '${this.track}.설정 값' 줄로 써져요.` : $t`덱 ${'AB'[this.deck]}에는 지금 ${TRACK_KO[this.track]} 줄이 없어서, 바꿔도 소리는 나지 않아요.`);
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
    const re = new RegExp(`^\\s*${this.track}\\.(gain|pan|reverb|delay|cutoff|decay|wave)\\b.*\\n?`, 'gm');
    src = src.replace(re, '');
    this.host.setText(this.deck, src);
    this.sync();
    this.say($t`${TRACK_KO[this.track]}의 음색 줄을 지워서 기본값으로 돌렸어요.`);
  }
}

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
