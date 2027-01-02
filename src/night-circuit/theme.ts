// Colour themes of the studio and the settings menu that chooses them.
// CSS colours live in studio.css (night) and theme.css (neon). What is drawn on a canvas cannot read CSS cheaply,
// so the same theme also swaps the values inside LAMP and LOOK.
// Studio.astro sets data-theme before the first paint; this file only has to agree with it.

import { LOOK, type Look } from './ring';
import { LAMP } from './model';
import { t } from './i18n';

export interface ThemeHost { /** called after the colours changed, so canvases can redraw */ changed(): void }

type ThemeId = 'night' | 'neon';
const KEY = 'nc-theme';

const NEON_LAMP: Record<string, string> = {
  kick: '#5ef2c9', snare: '#ff6d91', clap: '#ff9ecf', hat: '#ffe3a1', ride: '#c8f58c', perc: '#ff9d6e', bass: '#6cc0ff',
  pad: '#b48cff', pluck: '#ffc46b', air: '#9fb4ff', s1: '#7fe8f5', s2: '#e79bff',
};
const NEON_LOOK: Look = {
  font: "750 1px -apple-system, BlinkMacSystemFont, 'Pretendard', 'Apple SD Gothic Neo', 'Noto Sans KR', 'Segoe UI', sans-serif",
  beam: '178,255,232', beat: '168,176,202', off: '124,132,163',
  head: 'rgba(226,255,246,0.9)', lit: '#f6fffc', name: '#ffffff',
  accent: ['#5ef2c9', '#b48cff'],
  hue: [166, 268], wave: true,
  roll: { head: '#8d93aa', out: '#0c0e15', root: '#171b28', row: '#12151f', keyRoot: '#232a3d', key: '#151824', labelOut: '#7f86a3', labelRoot: '#e9ebf3', label: '#b6bbcf', note: '#868dab', rule: '#1a1e2b', bar: '#3a4157', beat: '#262b3b', step: '#171a25' },
  video: { sky: ['#0b0c13', '#08090e', '#08090e'], glow: ['rgba(94,242,201,0.20)', 'rgba(180,140,255,0.24)'], title: '#ffffff', sub: '#9da3ba', code: '#d5d9e6', link: '#5ef2c9' },
};

const THEMES: Record<ThemeId, { name: () => string; note: () => string; bar: string; lamp: Record<string, string>; look: Look }> = {
  night: { name: () => t`밤하늘`, note: () => t`파란 밤과 노란 가로등`, bar: '#0e1438', lamp: { ...LAMP }, look: { ...LOOK } },
  neon: { name: () => t`네온 (처음 모습)`, note: () => t`검은 바탕에 민트와 보라`, bar: '#08090e', lamp: NEON_LAMP, look: NEON_LOOK },
};
const IDS = Object.keys(THEMES) as ThemeId[];
const current = (): ThemeId => (document.documentElement.dataset.theme === 'neon' ? 'neon' : 'night');
const paintCanvas = (id: ThemeId) => { Object.assign(LAMP, THEMES[id].lamp); Object.assign(LOOK, THEMES[id].look); };
if (typeof document !== 'undefined') paintCanvas(current());

function setTheme(root: HTMLElement, id: ThemeId) {
  const before = { ...LAMP } as Record<string, string>;
  document.documentElement.dataset.theme = id;
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = THEMES[id].bar;
  try { localStorage.setItem(KEY, id); } catch { /* private mode */ }
  paintCanvas(id);
  // rows already on the page carry their lamp colour inline, and are only rebuilt when the music changes
  const rgb = (c: string) => `rgb(${[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join(', ')})`;
  const now = new Map(Object.entries(before).flatMap(([k, v]) => { const to = (LAMP as Record<string, string>)[k]; return [[v, to], [rgb(v), to]] as const; }));
  for (const el of root.querySelectorAll<HTMLElement>('[style]')) {
    for (const p of ['--lamp', 'background-color']) { const to = now.get(el.style.getPropertyValue(p).trim()); if (to) el.style.setProperty(p, to); }
  }
}

/** a tiny studio drawn with the theme's own variables */
function preview(id: ThemeId) {
  const { lamp } = THEMES[id];
  const row = (k: string, on: number[]) => `<span class="lrow8" style="--c:${lamp[k]}">${Array.from({ length: 8 }, (_, i) => `<i${on.includes(i) ? ' class="on"' : ''}></i>`).join('')}</span>`;
  return `<span class="look" data-look="${id}" aria-hidden="true"><span class="lbar"><u></u><s></s><s></s></span><span class="lpan">${row('kick', [0, 4])}${row('clap', [2, 6])}${row('bass', [0, 3, 5])}</span><span class="lchips"><b style="background:var(--home)"></b><b style="background:var(--away)"></b><b style="background:var(--pull)"></b></span></span>`;
}

const GEAR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h6m4 0h4M3 14h3m4 0h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="11" cy="6" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="8" cy="14" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';

export function mountSettings(root: HTMLElement, host: ThemeHost) {
  const box = root.querySelector<HTMLElement>('#settings')!;
  box.innerHTML = `<button type="button" class="tbtn setbtn" aria-haspopup="dialog" aria-expanded="false" aria-controls="setpop" aria-label="${t`설정`}">${GEAR}<span>${t`설정`}</span></button>
    <div class="setpop" id="setpop" role="dialog" aria-label="${t`설정`}" hidden>
      <h3 id="look-h">${t`화면 색`}</h3>
      <div class="looks" role="radiogroup" aria-labelledby="look-h">${IDS.map((id) => `<button type="button" role="radio" data-pick="${id}">${preview(id)}<b>${THEMES[id].name()}</b><small>${THEMES[id].note()}</small></button>`).join('')}</div>
      <div class="setmore">
        <h3>${t`연주할 때`}</h3>
        <div class="m-feel" role="group" aria-label="${t`귀로 박자 맞추기`}"><button type="button" data-tap>${t`박자에 맞춰 두드리기`}<small>${t`3번 이상 누르면 템포가 정해져요`}</small></button><button type="button" data-bend="-1">${t`느리게`}<small>${t`누르는 동안만`}</small></button><button type="button" data-bend="1">${t`빠르게`}<small>${t`누르는 동안만`}</small></button></div>
        <label class="m-stage"><span><b>${t`공연 모드`}</b><small>${t`페이지가 잠깐 멈춰도 소리가 끊기지 않게 0.8초 앞까지 미리 준비하고, 재생 중에 탭을 닫으려 하면 먼저 물어봐요. 대신 컴퓨터가 일을 더 하고, 연결한 MIDI 장비는 템포 변화를 최대 1초 늦게 따라와요.`}</small></span><input type="checkbox" role="switch" id="stage" /></label>
        <label class="m-rec"><span><b>${t`REC 파일`}</b><small id="recfmt-note"></small></span><select id="recfmt"><option value="24">${t`WAV 24비트`}</option><option value="16">${t`WAV 16비트`}</option><option value="small">${t`작은 파일`}</option></select></label>
        <label class="m-launch"><span>${t`곡과 장면이 바뀌는 때`}</span><select data-for="launch"></select></label>
        <label class="m-metro"><span>${t`메트로놈 (박자를 세어 주는 소리)`}</span><input type="checkbox" data-for="metro" /></label>
        <label class="m-msq"><span>${t`악기를 끄고 켤 때 다음 마디에 맞추기`}</span><input type="checkbox" data-for="msq" /></label>
      </div>
    </div>`;
  const btn = box.querySelector<HTMLButtonElement>('.setbtn')!, pop = box.querySelector<HTMLElement>('.setpop')!;
  const picks = [...box.querySelectorAll<HTMLElement>('[data-pick]')];
  const mark = () => { for (const b of picks) { const on = b.dataset.pick === current(); b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; } };

  // narrow screens have no room for these in the top bar, so the menu carries a second handle on the same control
  const twins = [...box.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-for]')].map((el) => ({ el, real: root.querySelector<HTMLInputElement | HTMLSelectElement>(`#${el.dataset.for}`)! }));
  const pull = () => { for (const { el, real } of twins) { if (el instanceof HTMLInputElement) el.checked = (real as HTMLInputElement).checked; else { if (!el.options.length) el.innerHTML = real.innerHTML; el.value = real.value; } } };
  for (const { el, real } of twins) {
    el.addEventListener('change', () => {
      if (el instanceof HTMLInputElement) (real as HTMLInputElement).checked = el.checked; else real.value = el.value;
      real.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  const open = (on: boolean, refocus = false) => {
    if (on === !pop.hidden) return;
    pop.hidden = !on;
    btn.setAttribute('aria-expanded', String(on));
    if (on) { pull(); picks.find((b) => b.tabIndex === 0)?.focus({ preventScroll: true }); } else if (refocus) btn.focus({ preventScroll: true });
  };
  const pick = (id: ThemeId) => { if (id === current()) return; setTheme(root, id); mark(); host.changed(); };
  btn.addEventListener('click', () => open(pop.hidden));
  box.querySelector('.looks')!.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-pick]'); if (b) pick(b.dataset.pick as ThemeId); });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !pop.hidden) { e.stopPropagation(); open(false, true); return; }
    const i = picks.indexOf(e.target as HTMLElement), d = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (i < 0 || !d) return;
    e.preventDefault(); e.stopPropagation();
    const b = picks[(i + d + picks.length) % picks.length];
    pick(b.dataset.pick as ThemeId); b.focus();
  });
  document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target as Node)) open(false); }, true);
  box.addEventListener('focusout', (e) => { const to = e.relatedTarget as Node | null; if (to && !box.contains(to)) open(false); });
  mark();
}
