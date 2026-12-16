import { randomSeed } from './rng';
import { PALETTES, paletteById } from './palettes';
import { ALGOS, algoById, buildScene, H, W, type Params, type Scene, type Layout, type Font } from './scene';
import { renderCanvas, renderSvg, type CanvasTarget, type RasterCache } from './render';
import { exportPng } from './png';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const SIZES: Record<string, { w: number; label: string }> = {
  A4: { w: 2480, label: 'A4 · 2480 × 3508 px' },
  A3: { w: 3508, label: 'A3 · 3508 × 4961 px' },
  A2: { w: 4961, label: 'A2 · 4961 × 7016 px' },
};

const ICONS: Record<string, string> = {
  flow: '<path d="M4 12c6-8 12 6 18-2s10 2 12 0M4 20c6-8 12 6 18-2s10 2 12 0M4 28c6-8 12 6 18-2s10 2 12 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  circles: '<circle cx="14" cy="15" r="9" fill="currentColor"/><circle cx="28" cy="10" r="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="27" cy="25" r="7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="30" r="3.5" fill="currentColor"/>',
  grid: '<rect x="4" y="4" width="16" height="20" fill="currentColor"/><rect x="22" y="4" width="12" height="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M22 34V16h12a12 12 0 0 1-12 18z" fill="currentColor"/><rect x="4" y="26" width="16" height="8" fill="none" stroke="currentColor" stroke-width="2"/>',
  mountains: '<circle cx="26" cy="11" r="5" fill="currentColor"/><path d="M2 30l9-12 6 7 7-10 12 15z" fill="currentColor" opacity=".45"/><path d="M2 34l11-9 7 4 8-6 8 11z" fill="currentColor"/>',
  ridges: '<path d="M4 12h9l3-6 3 6h15M4 20h8l4-9 4 9h14M4 28h10l3-5 3 5h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
  marble: '<path d="M3 9c8-6 14 6 22 0s9 2 9 2v6c-6 5-12-5-20 1S3 19 3 19zM3 25c7-4 12 4 19 0s12-1 12-1v8H3z" fill="currentColor"/>',
};

const DEFAULTS: Omit<Params, 'seed'> = {
  algo: 'flow', palette: 'dancheong', density: 0.55, stroke: 0.4, grain: 0.35, title: '', subtitle: '', layout: 'caption', font: 'sans',
};

interface HistoryEntry { p: Params; thumb: string }
const HKEY = 'seed-studio-history-v1';
const hkey = (p: Params) => `${p.algo}|${p.seed}`;

// ---------- URL ----------
function toHash(p: Params, frame: string) {
  const q = new URLSearchParams();
  q.set('a', p.algo); q.set('s', p.seed); q.set('p', p.palette);
  q.set('d', String(Math.round(p.density * 100))); q.set('w', String(Math.round(p.stroke * 100))); q.set('g', String(Math.round(p.grain * 100)));
  q.set('l', p.layout); q.set('f', p.font); q.set('fr', frame);
  if (p.title) q.set('t', p.title);
  if (p.subtitle) q.set('st', p.subtitle);
  return '#' + q.toString();
}
function fromHash(): { p: Params; frame?: string } | null {
  const q = new URLSearchParams(location.hash.slice(1));
  const seed = q.get('s');
  if (!seed) return null;
  const num = (k: string, def: number) => { const v = Number(q.get(k)); return q.has(k) && Number.isFinite(v) ? Math.min(1, Math.max(0, v / 100)) : def; };
  const layout = q.get('l');
  return {
    p: {
      algo: algoById(q.get('a') ?? '').id,
      seed: seed.slice(0, 40),
      palette: paletteById(q.get('p') ?? '').id,
      density: num('d', DEFAULTS.density), stroke: num('w', DEFAULTS.stroke), grain: num('g', DEFAULTS.grain),
      title: (q.get('t') ?? '').slice(0, 40), subtitle: (q.get('st') ?? '').slice(0, 60),
      layout: (layout === 'bleed' || layout === 'plain' ? layout : 'caption') as Layout,
      font: (q.get('f') === 'serif' ? 'serif' : 'sans') as Font,
    },
    frame: q.get('fr') ?? undefined,
  };
}

export function init() {
  const fromUrl = fromHash();
  let p: Params = fromUrl?.p ?? { ...DEFAULTS, seed: randomSeed() };
  let frame = ['black', 'oak', 'white'].includes(fromUrl?.frame ?? '') ? fromUrl!.frame! : 'black';

  const canvases = [$<HTMLCanvasElement>('cv-a'), $<HTMLCanvasElement>('cv-b')];
  let front = 0;
  const artEl = $('art');
  const frameEl = $('frame');

  // ---------- scene cache ----------
  let scene: Scene | null = null;
  let sceneKey = '';
  const sceneKeyOf = (q: Params) => `${q.algo}|${q.seed}|${q.layout}|${q.density.toFixed(2)}|${algoById(q.algo).vector ? q.stroke.toFixed(2) : ''}`;
  const getScene = (q: Params) => {
    const k = sceneKeyOf(q);
    if (k !== sceneKey || !scene) { scene = buildScene(q); sceneKey = k; }
    return scene;
  };
  const rasterCache: { current?: RasterCache; key: string } = { key: '' };

  // ---------- drawing ----------
  function sizeCanvas(c: HTMLCanvasElement) {
    const rect = artEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(100, Math.round(rect.width * dpr));
    const h = Math.round((w * H) / W);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return { w, h };
  }
  function draw(c: HTMLCanvasElement) {
    const { w, h } = sizeCanvas(c);
    const sc = getScene(p);
    rasterCache.key = `${sceneKey}|${w}`;
    const t: CanvasTarget = { ctx: c.getContext('2d')!, scale: w / W, offsetY: 0, pxW: w, pxH: h, rasterCache };
    renderCanvas(t, sc, p);
    const algo = algoById(p.algo);
    c.setAttribute('aria-label', `포스터 「${p.title.trim() || '무제'}」 — ${algo.name}(${algo.en}) 알고리즘, ${paletteById(p.palette).name} 팔레트, 시드 ${p.seed}`);
  }
  let pending = 0;
  function redraw() {
    if (pending) return;
    pending = requestAnimationFrame(() => { pending = 0; draw(canvases[front]); });
  }
  function transitionTo() {
    cancelAnimationFrame(pending); pending = 0;
    const back = 1 - front;
    draw(canvases[back]);
    canvases[back].removeAttribute('aria-hidden');
    canvases[front].setAttribute('aria-hidden', 'true');
    canvases[front].removeAttribute('role');
    canvases[back].setAttribute('role', 'img');
    // let the browser paint the new canvas once before starting the cross-fade
    requestAnimationFrame(() => {
      canvases[back].classList.add('is-front');
      canvases[front].classList.remove('is-front');
      front = back;
    });
  }

  // ---------- controls ----------
  const algosEl = $('algos');
  algosEl.setAttribute('role', 'radiogroup');
  algosEl.setAttribute('aria-label', '알고리즘');
  algosEl.innerHTML = ALGOS.map((a) => `<label><input type="radio" name="algo" value="${a.id}" /><span class="card"><svg viewBox="0 0 38 38" aria-hidden="true">${ICONS[a.id]}</svg>${a.name}<small>${a.en}</small></span></label>`).join('');
  const palsEl = $('pals');
  palsEl.setAttribute('role', 'radiogroup');
  palsEl.setAttribute('aria-label', '팔레트');
  palsEl.innerHTML = PALETTES.map((pl) => `<label><input type="radio" name="palette" value="${pl.id}" /><span class="pal"><span class="chips" aria-hidden="true"><i style="background:${pl.paper}"></i>${pl.accents.map((c) => `<i style="background:${c}"></i>`).join('')}<i style="background:${pl.ink}"></i></span>${pl.name}</span></label>`).join('');

  const radios = (name: string) => [...document.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)];
  const sliders = { density: $<HTMLInputElement>('density'), stroke: $<HTMLInputElement>('stroke'), grain: $<HTMLInputElement>('grain') };
  const seedInput = $<HTMLInputElement>('seed-input');
  const titleIn = $<HTMLInputElement>('title-in');
  const subIn = $<HTMLInputElement>('sub-in');
  const svgBtn = $<HTMLButtonElement>('svg-btn');

  function syncControls() {
    for (const r of radios('algo')) r.checked = r.value === p.algo;
    for (const r of radios('palette')) r.checked = r.value === p.palette;
    for (const r of radios('layout')) r.checked = r.value === p.layout;
    for (const r of radios('font')) r.checked = r.value === p.font;
    for (const r of radios('frame')) r.checked = r.value === frame;
    for (const k of ['density', 'stroke', 'grain'] as const) {
      sliders[k].value = String(Math.round(p[k] * 100));
      $(`${k}-o`).textContent = String(Math.round(p[k] * 100));
    }
    seedInput.value = p.seed;
    if (document.activeElement !== titleIn) titleIn.value = p.title;
    if (document.activeElement !== subIn) subIn.value = p.subtitle;
    frameEl.dataset.frame = frame;
    const algo = algoById(p.algo);
    $('algo-blurb').textContent = algo.blurb;
    svgBtn.disabled = !algo.vector;
    $('svg-note').textContent = algo.vector ? '' : '마블링은 픽셀마다 색을 계산하는 방식이라 SVG(벡터)로는 내보낼 수 없고 PNG만 가능합니다.';
    $('wl-title').textContent = p.title.trim() || '무제';
    $('wl-algo').textContent = `${algo.name} · ${algo.en}`;
    $('wl-seed').textContent = p.seed;
    $('wl-blurb').textContent = `${paletteById(p.palette).name} 팔레트. ${algo.blurb}`;
  }

  let hashTimer = 0;
  function writeHash() {
    clearTimeout(hashTimer);
    hashTimer = window.setTimeout(() => history.replaceState(null, '', toHash(p, frame)), 150);
  }

  // ---------- history strip ----------
  let hist: HistoryEntry[] = [];
  try { hist = JSON.parse(localStorage.getItem(HKEY) || '[]'); } catch { hist = []; }
  hist = hist.filter((e) => e && e.p && typeof e.p.seed === 'string').slice(0, 30);
  const histEl = $('history');
  const saveHist = () => { try { localStorage.setItem(HKEY, JSON.stringify(hist)); } catch { /* storage full or blocked: keep in memory */ } };

  function thumbOf(q: Params): string {
    const c = document.createElement('canvas');
    c.width = 120; c.height = Math.round((120 * H) / W);
    const sc = sceneKeyOf(q) === sceneKey && scene ? scene : buildScene(q);
    renderCanvas({ ctx: c.getContext('2d')!, scale: 120 / W, offsetY: 0, pxW: c.width, pxH: c.height }, sc, q);
    return c.toDataURL('image/jpeg', 0.82);
  }
  function renderHist() {
    const cur = hkey(p);
    histEl.innerHTML = hist.map((e, i) => {
      const a = algoById(e.p.algo);
      const isCur = hkey(e.p) === cur;
      return `<li><button type="button" data-i="${i}" aria-current="${isCur}" aria-label="${a.name}, 시드 ${e.p.seed}${isCur ? ' (지금 걸린 포스터)' : ''}"><img src="${e.thumb}" alt="" width="56" height="79" />${e.p.seed.slice(0, 8)}</button></li>`;
    }).join('');
  }
  let histTimer = 0;
  function remember(immediate = false) {
    const run = () => {
      const snapshot = { ...p };
      const entry: HistoryEntry = { p: snapshot, thumb: thumbOf(snapshot) };
      const i = hist.findIndex((e) => hkey(e.p) === hkey(snapshot));
      if (i >= 0) hist[i] = entry; else hist.unshift(entry);
      hist = hist.slice(0, 30);
      saveHist();
      renderHist();
    };
    clearTimeout(histTimer);
    if (immediate) run(); else histTimer = window.setTimeout(run, 700);
  }
  histEl.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest('button');
    if (!b) return;
    const e = hist[Number(b.dataset.i)];
    if (!e) return;
    p = { ...DEFAULTS, ...e.p };
    syncControls(); writeHash(); renderHist(); transitionTo();
    announce(`시드 ${p.seed} 포스터로 돌아갔습니다`);
  });
  $('clear-history').addEventListener('click', () => { hist = []; saveHist(); remember(true); announce('기록을 비웠습니다'); });

  // ---------- events ----------
  function commit(kind: 'new' | 'tweak' | 'light') {
    syncControls();
    writeHash();
    if (kind === 'new') { transitionTo(); remember(true); }
    else { redraw(); remember(); }
  }
  function newSeed() {
    p = { ...p, seed: randomSeed() };
    commit('new');
  }
  $('new-seed').addEventListener('click', newSeed);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'n' && e.key !== 'N' && e.key !== 'ㅜ') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (t.closest('input, textarea, select, [contenteditable]')) return;
    e.preventDefault();
    newSeed();
  });
  $('seed-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = seedInput.value.trim().slice(0, 40);
    if (!v || v === p.seed) return;
    p = { ...p, seed: v };
    commit('new');
  });
  algosEl.addEventListener('change', (e) => { p = { ...p, algo: (e.target as HTMLInputElement).value }; commit('new'); });
  palsEl.addEventListener('change', (e) => { p = { ...p, palette: (e.target as HTMLInputElement).value }; commit('tweak'); });
  for (const k of ['density', 'stroke', 'grain'] as const) {
    sliders[k].addEventListener('input', () => {
      p = { ...p, [k]: Number(sliders[k].value) / 100 };
      $(`${k}-o`).textContent = sliders[k].value;
      writeHash(); redraw(); remember();
    });
  }
  titleIn.addEventListener('input', () => { p = { ...p, title: titleIn.value }; commit('tweak'); });
  subIn.addEventListener('input', () => { p = { ...p, subtitle: subIn.value }; commit('tweak'); });
  for (const r of radios('layout')) r.addEventListener('change', () => { p = { ...p, layout: r.value as Layout }; commit('tweak'); });
  for (const r of radios('font')) r.addEventListener('change', () => { p = { ...p, font: r.value as Font }; commit('tweak'); });
  for (const r of radios('frame')) r.addEventListener('change', () => { frame = r.value; syncControls(); writeHash(); });

  // ---------- toast / announcements ----------
  const toast = $('toast');
  let toastTimer = 0;
  function announce(msg: string, visible = true) {
    toast.textContent = msg;
    if (!visible) return;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2200);
  }

  // ---------- export ----------
  const download = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };
  const fileBase = () => `seed-studio_${p.algo}_${p.seed.replace(/[^\w가-힣-]+/g, '_')}`;

  const busy = $('busy');
  let abort: AbortController | null = null;
  $('busy-cancel').addEventListener('click', () => abort?.abort());

  $('png-btn').addEventListener('click', async () => {
    if (abort) return;
    const sizeKey = $<HTMLSelectElement>('size').value;
    const size = SIZES[sizeKey] ?? SIZES.A3;
    const pxW = size.w, pxH = Math.round((pxW * H) / W);
    const snapshot = { ...p };
    const sc = buildScene(snapshot);
    abort = new AbortController();
    busy.hidden = false;
    $('busy-label').textContent = `${sizeKey} 인쇄용 PNG를 만드는 중`;
    $('busy-size').textContent = `${pxW} × ${pxH} px · 300 dpi`;
    const bar = $('busy-bar'), pct = $('busy-pct');
    const prog = (f: number) => { bar.style.width = `${(f * 100).toFixed(1)}%`; pct.textContent = `${Math.round(f * 100)}%`; };
    prog(0);
    const btns = document.querySelectorAll<HTMLButtonElement>('#png-btn, #svg-btn');
    btns.forEach((b) => (b.disabled = true));
    try {
      await new Promise((r) => setTimeout(r, 40));
      const blob = await exportPng(pxW, pxH, 300, (ctx, offsetY, stripH) => {
        renderCanvas({ ctx, scale: pxW / W, offsetY, pxW, pxH: stripH }, sc, snapshot);
      }, prog, abort.signal);
      download(blob, `${fileBase()}_${sizeKey}_300dpi.png`);
      announce(`${sizeKey} PNG 저장 완료 (${(blob.size / 1048576).toFixed(1)} MB)`);
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') announce('PNG 만들기를 취소했습니다');
      else { console.error(err); announce('PNG를 만들지 못했습니다. 더 작은 크기로 다시 시도해 주세요.'); }
    } finally {
      abort = null;
      busy.hidden = true;
      btns.forEach((b) => (b.disabled = false));
      syncControls();
    }
  });

  svgBtn.addEventListener('click', () => {
    if (!algoById(p.algo).vector) return;
    const svg = renderSvg(getScene(p), p);
    download(new Blob([svg], { type: 'image/svg+xml' }), `${fileBase()}.svg`);
    announce('SVG 저장 완료');
  });

  $('share-btn').addEventListener('click', async () => {
    history.replaceState(null, '', toHash(p, frame));
    const url = location.href;
    try {
      await navigator.clipboard.writeText(url);
      announce('링크를 복사했습니다. 받은 사람도 같은 포스터를 봅니다.');
    } catch {
      window.prompt('이 링크를 복사하세요', url);
    }
  });

  window.addEventListener('hashchange', () => {
    const r = fromHash();
    if (!r || toHash(r.p, r.frame ?? frame) === toHash(p, frame)) return;
    p = r.p;
    if (r.frame) frame = r.frame;
    syncControls(); transitionTo(); remember(true);
  });

  // ---------- start ----------
  syncControls();
  history.replaceState(null, '', toHash(p, frame));
  draw(canvases[front]);
  remember(true);
  if (reduceMotion) canvases.forEach((c) => (c.style.transition = 'opacity 0.2s linear'));

  let lastW = artEl.getBoundingClientRect().width;
  new ResizeObserver(() => {
    const w = artEl.getBoundingClientRect().width;
    if (Math.abs(w - lastW) < 1) return;
    lastW = w;
    redraw();
  }).observe(artEl);
}
