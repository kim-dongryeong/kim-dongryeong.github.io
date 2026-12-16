// Client logic for the plant personality test demo.
// Static site, no backend: the visitor's own results are kept in localStorage; the "other participants" numbers are fictional seeds.
import { QUESTIONS, RESULTS, SEED_STATS, TYPE_ORDER, isTypeId, score, type Answer, type TypeId } from './data';
import { icon, plant } from './art';

const KEY = { last: 'demo-quiz:last', points: 'demo-quiz:points', history: 'demo-quiz:history' };
type Mode = 'own' | 'shared' | 'browse';
const BRAND = '잎잎상회';
const TEST_NAME = '나를 닮은 반려식물 테스트';

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll(sel)) as T[];
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, reduceMotion() ? Math.min(ms, 60) : ms));
function load<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
}
function save(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode: this visit only */ } }
const fmt = (n: number) => n.toLocaleString('ko-KR');
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** Korean subject particle 이/가 for the last syllable. */
const iga = (w: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? '이' : '가'; };

type Screen = 'intro' | 'quiz' | 'loading' | 'result' | 'stats';
const state = {
  idx: 0,
  picks: [] as (Answer | undefined)[],
  points: null as Record<TypeId, number> | null,
  result: null as TypeId | null,
  mode: 'own' as Mode, // own result, a result opened from a shared link, or browsing other types
  busy: false,
  cardUrl: '' as string,
  cardBlob: null as Blob | null,
};

/* ---------------- screens ---------------- */
let current: Screen = 'intro';
function show(name: Screen, focus = true) {
  const prev = $(`.screen[data-screen="${current}"]`);
  const next = $(`.screen[data-screen="${name}"]`);
  if (prev && prev !== next) {
    prev.classList.remove('on'); prev.setAttribute('aria-hidden', 'true'); prev.inert = true;
    setTimeout(() => { if (!prev.classList.contains('on')) prev.hidden = true; }, reduceMotion() ? 0 : 460);
  }
  next.hidden = false;
  next.inert = false;
  next.removeAttribute('aria-hidden');
  requestAnimationFrame(() => next.classList.add('on'));
  current = name;
  document.documentElement.dataset.view = name;
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  if (focus) { const h = $('[data-focus]', next); h?.focus({ preventScroll: true }); }
}

/* ---------------- intro ---------------- */
function initIntro() {
  const total = TYPE_ORDER.reduce((s, t) => s + SEED_STATS[t], 0) + load<TypeId[]>(KEY.history, []).length;
  $('#intro-count').textContent = fmt(total);
  const shelf = $('#intro-shelf');
  shelf.innerHTML = TYPE_ORDER.map((t, i) => `<span class="shelf-pot" style="--i:${i}">${plant(t)}</span>`).join('');
  $('#start').addEventListener('click', startQuiz);
  $('#intro-stats').addEventListener('click', () => openStats());
  const last = load<TypeId | null>(KEY.last, null);
  const lastBtn = $<HTMLButtonElement>('#intro-last');
  if (last && isTypeId(last)) {
    lastBtn.hidden = false;
    lastBtn.textContent = `지난 결과 다시 보기 · ${RESULTS[last].plant}`;
    lastBtn.addEventListener('click', () => openResult(last, 'own'));
  }
}

/* ---------------- quiz ---------------- */
function startQuiz() {
  state.idx = 0;
  state.picks = [];
  state.points = null;
  state.result = null;
  history.replaceState(null, '', location.pathname + location.search);
  renderQuestion(0);
  show('quiz');
}

function renderQuestion(i: number, dir: 1 | -1 = 1) {
  const q = QUESTIONS[i];
  const total = QUESTIONS.length;
  const card = $('#q-card');
  $('#q-step').textContent = `${i + 1} / ${total}`;
  const bar = $('#q-bar');
  bar.style.setProperty('--p', String(i / total));
  const pb = $('#q-progress');
  pb.setAttribute('aria-valuenow', String(i + 1));
  pb.setAttribute('aria-valuetext', `${total}개 중 ${i + 1}번째 질문`);
  $<HTMLButtonElement>('#q-back').disabled = false;
  $('#q-back').setAttribute('aria-label', i === 0 ? '처음 화면으로' : '이전 질문으로');

  card.classList.remove('in-l', 'in-r');
  void card.offsetWidth;
  card.classList.add(dir === 1 ? 'in-r' : 'in-l');
  const picked = state.picks[i];
  card.innerHTML = `
    <p class="q-num" aria-hidden="true">Q${i + 1}</p>
    <h2 class="q-text" tabindex="-1" data-focus><span class="sr">질문 ${i + 1}. </span>${esc(q.q).replace(/\n/g, '<br />')}</h2>
    ${q.hint ? `<p class="q-hint">${esc(q.hint)}</p>` : ''}
    <ul class="answers" role="list">
      ${q.answers.map((a, k) => `
        <li style="--k:${k}">
          <button class="answer${picked === a ? ' picked' : ''}" type="button" data-k="${k}" aria-pressed="${picked === a}">
            <span class="a-ico">${icon(a.icon)}</span>
            <span class="a-text">${esc(a.text)}</span>
            <span class="a-key" aria-hidden="true">${k + 1}</span>
          </button>
        </li>`).join('')}
    </ul>`;
}

async function choose(k: number) {
  if (state.busy || current !== 'quiz') return;
  const q = QUESTIONS[state.idx];
  const a = q.answers[k];
  if (!a) return;
  state.busy = true;
  state.picks[state.idx] = a;
  const btns = $$<HTMLButtonElement>('#q-card .answer');
  btns.forEach((b, j) => { b.classList.toggle('picked', j === k); b.setAttribute('aria-pressed', String(j === k)); });
  $('#q-bar').style.setProperty('--p', String((state.idx + 1) / QUESTIONS.length));
  await wait(340);
  if (state.idx < QUESTIONS.length - 1) {
    state.idx++;
    renderQuestion(state.idx, 1);
    $<HTMLElement>('#q-card .q-text').focus({ preventScroll: true });
    state.busy = false;
  } else {
    state.busy = false;
    finish();
  }
}

function back() {
  if (state.busy) return;
  if (state.idx === 0) { show('intro'); return; }
  state.idx--;
  renderQuestion(state.idx, -1);
  $<HTMLElement>('#q-card .q-text').focus({ preventScroll: true });
}

async function finish() {
  const { winner, points } = score(state.picks);
  state.points = points;
  save(KEY.last, winner);
  save(KEY.points, points);
  const hist = load<TypeId[]>(KEY.history, []);
  hist.push(winner);
  save(KEY.history, hist.slice(-50));
  show('loading');
  const msgs = ['답변을 흙에 꼭꼭 심는 중…', '물을 주고 햇빛을 비추는 중…', '나를 닮은 잎이 돋아나는 중…'];
  const el = $('#loading-msg');
  for (const m of msgs) { el.textContent = m; await wait(650); }
  openResult(winner, 'own', true);
}

/* ---------------- result ---------------- */
function openResult(id: TypeId, mode: Mode, fresh = false) {
  state.result = id;
  state.mode = mode;
  const own = mode === 'own';
  if (own && !state.points) state.points = load<Record<TypeId, number> | null>(KEY.points, null);
  const last = load<TypeId | null>(KEY.last, null);
  const r = RESULTS[id];
  const root = document.documentElement;
  root.style.setProperty('--res-bg', r.bg);
  root.style.setProperty('--res-accent', r.accent);
  root.style.setProperty('--res-soft', r.soft);
  history.replaceState(null, '', `#result/${id}`);

  $('#r-banner').hidden = own;
  $('#r-banner-text').textContent = mode === 'shared' ? '친구가 공유한 결과예요. 나는 어떤 식물일까?' : '다른 유형을 구경하는 중이에요.';
  const bb = $<HTMLButtonElement>('#r-banner-btn');
  const goMine = mode === 'browse' && last && isTypeId(last);
  bb.textContent = goMine ? '내 결과로' : '나도 해 보기';
  bb.onclick = () => (goMine ? openResult(last!, 'own') : startQuiz());
  $('#r-eyebrow').textContent = own ? '나를 닮은 반려식물은' : mode === 'shared' ? '친구를 닮은 반려식물은' : `${TYPE_ORDER.indexOf(id) + 1}번째 유형`;
  $('#r-share-title').textContent = own ? '내 결과 공유하기' : '이 결과 공유하기';
  $('#r-art').innerHTML = plant(id, { bg: 'rgba(255,255,255,.65)', label: `${r.plant} 일러스트` });
  $('#r-plant').textContent = r.plant;
  $('#r-title').textContent = r.title;
  $('#r-tagline').textContent = r.tagline;
  $('#r-tags').innerHTML = r.tags.map((t) => `<li>${esc(t)}</li>`).join('');
  $('#r-desc').innerHTML = r.desc.map((p) => `<p>${esc(p)}</p>`).join('');
  $('#r-good').innerHTML = r.good.map((g) => `<li>${esc(g)}</li>`).join('');
  $('#r-watch').textContent = r.watch;
  $('#r-care').textContent = r.care;

  const match = (t: TypeId, kind: 'best' | 'worst') => {
    const m = RESULTS[t];
    return `<button class="match ${kind}" type="button" data-type="${t}">
      <span class="m-label">${kind === 'best' ? '찰떡궁합' : '조금 어려운 사이'}</span>
      <span class="m-art" style="background:${m.bg}">${plant(t)}</span>
      <span class="m-name">${m.plant}</span>
      <span class="m-title">${esc(m.title)}</span>
    </button>`;
  };
  $('#r-matches').innerHTML = match(r.best, 'best') + match(r.worst, 'worst');

  // transparent scoring: show the visitor's own points per type
  const pts = $('#r-points');
  if (state.points && own) {
    const max = Math.max(...TYPE_ORDER.map((t) => state.points![t]), 1);
    const sorted = [...TYPE_ORDER].sort((a, b) => state.points![b] - state.points![a]);
    pts.hidden = false;
    $('#r-points-list').innerHTML = sorted.map((t) => `
      <li class="${t === id ? 'me' : ''}">
        <span class="pt-name">${RESULTS[t].plant}</span>
        <span class="pt-track"><span class="pt-fill" style="--w:${state.points![t] / max};--c:${RESULTS[t].accent}"></span></span>
        <span class="pt-val">${state.points![t]}점</span>
      </li>`).join('');
  } else pts.hidden = true;

  $('#r-all').innerHTML = TYPE_ORDER.map((t) => `<li><button type="button" class="all-item${t === id ? ' cur' : ''}" data-type="${t}" aria-current="${t === id ? 'true' : 'false'}" style="--bg:${RESULTS[t].bg}">
      <span class="all-art">${plant(t)}</span><span>${RESULTS[t].plant}</span></button></li>`).join('');

  show('result');
  const art = $('#r-art');
  art.classList.remove('pop'); void art.offsetWidth; art.classList.add('pop');
  if (fresh && !reduceMotion()) burst();
  buildCard(id);
}

/* ---------------- share card (canvas → PNG) ---------------- */
function svgImage(svg: string, w: number, h: number): Promise<HTMLImageElement> {
  const sized = svg.replace('<svg ', `<svg width="${w}" height="${h}" `);
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sized);
  });
}
function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
const FONT = `-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif`;

let cardToken = 0;
async function buildCard(id: TypeId) {
  const token = ++cardToken;
  const img = $<HTMLImageElement>('#card-img');
  const box = $('#card-preview');
  box.classList.add('loading');
  img.removeAttribute('src');
  try {
    const blob = await drawCard(id);
    if (token !== cardToken) return;
    if (state.cardUrl) URL.revokeObjectURL(state.cardUrl);
    state.cardBlob = blob;
    state.cardUrl = URL.createObjectURL(blob);
    img.src = state.cardUrl;
    img.alt = `${RESULTS[id].plant} 결과 공유 카드 미리보기`;
  } catch {
    $('#share-status').textContent = '이 브라우저에서는 카드 이미지를 만들 수 없어요.';
  } finally {
    box.classList.remove('loading');
  }
}

async function drawCard(id: TypeId): Promise<Blob> {
  const r = RESULTS[id];
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const [hero, best, worst] = await Promise.all([
    svgImage(plant(id, { bg: '#ffffff' }), 560, 616),
    svgImage(plant(r.best), 150, 165),
    svgImage(plant(r.worst), 150, 165),
  ]);

  // background + confetti dots
  ctx.fillStyle = r.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = r.soft;
  for (const [x, y, s] of [[90, 180, 70], [990, 260, 50], [960, 900, 90], [120, 820, 46], [540, 120, 26]] as const) {
    ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
  }

  // brand pill
  ctx.font = `700 30px ${FONT}`;
  const pill = `${BRAND} · 반려식물 테스트`;
  const pw = ctx.measureText(pill).width + 56;
  ctx.fillStyle = '#ffffff'; rr(ctx, (W - pw) / 2, 64, pw, 62, 31); ctx.fill();
  ctx.fillStyle = r.accent; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(pill, W / 2, 96);

  ctx.fillStyle = '#24352b'; ctx.font = `600 40px ${FONT}`;
  ctx.fillText('나를 닮은 반려식물은', W / 2, 186);

  ctx.drawImage(hero, (W - 560) / 2, 214, 560, 616);

  ctx.fillStyle = r.accent; ctx.font = `800 104px ${FONT}`;
  ctx.fillText(r.plant, W / 2, 880);
  ctx.fillStyle = '#24352b'; ctx.font = `700 44px ${FONT}`;
  ctx.fillText(r.title, W / 2, 966);

  // tags
  ctx.font = `600 32px ${FONT}`;
  const gaps = 16;
  const widths = r.tags.map((t) => ctx.measureText(t).width + 44);
  let x = (W - widths.reduce((a, b) => a + b, 0) - gaps * (widths.length - 1)) / 2;
  r.tags.forEach((t, i) => {
    ctx.fillStyle = 'rgba(255,255,255,.75)'; rr(ctx, x, 1012, widths[i], 58, 29); ctx.fill();
    ctx.fillStyle = r.accent; ctx.fillText(t, x + widths[i] / 2, 1042);
    x += widths[i] + gaps;
  });

  // matches
  const mbox = (bx: number, label: string, img: HTMLImageElement, name: string) => {
    ctx.fillStyle = '#ffffff'; rr(ctx, bx, 1110, 440, 150, 28); ctx.fill();
    ctx.drawImage(img, bx + 18, 1104, 140, 154);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6b7a70'; ctx.font = `600 28px ${FONT}`; ctx.fillText(label, bx + 172, 1160);
    ctx.fillStyle = '#24352b'; ctx.font = `800 40px ${FONT}`; ctx.fillText(name, bx + 172, 1212);
    ctx.textAlign = 'center';
  };
  mbox(80, '찰떡궁합', best, RESULTS[r.best].plant);
  mbox(560, '조금 어려운 사이', worst, RESULTS[r.worst].plant);

  ctx.fillStyle = 'rgba(36,53,43,.55)'; ctx.font = `500 26px ${FONT}`;
  ctx.fillText('kimdongryeong.kr/portfolio/quiz · 가상 브랜드 데모', W / 2, 1306);

  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), 'image/png'));
}

function fileName() { return `반려식물테스트-${state.result ? RESULTS[state.result].plant : '결과'}.png`; }
function downloadCard() {
  if (!state.cardUrl) return;
  const a = document.createElement('a');
  a.href = state.cardUrl; a.download = fileName();
  document.body.appendChild(a); a.click(); a.remove();
  toast('이미지를 저장했어요. 인스타그램 스토리에 올려 보세요!');
}
async function shareCard() {
  const url = shareUrl();
  const r = state.result ? RESULTS[state.result] : null;
  const text = r ? `나를 닮은 반려식물은 ${r.plant}! "${r.title}" 너는 어떤 식물일까?` : TEST_NAME;
  try {
    if (state.cardBlob && navigator.canShare) {
      const file = new File([state.cardBlob], fileName(), { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: TEST_NAME, text }); return; }
    }
    if (navigator.share) { await navigator.share({ title: TEST_NAME, text, url }); return; }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return;
  }
  copyLink();
}
const shareUrl = () => `${location.origin}${location.pathname}#result/${state.result}`;
async function copyLink() {
  const url = shareUrl();
  try { await navigator.clipboard.writeText(url); toast('결과 링크를 복사했어요. 친구에게 보내 보세요!'); }
  catch {
    const inp = $<HTMLInputElement>('#link-fallback');
    inp.hidden = false; inp.value = url; inp.focus(); inp.select();
    toast('링크를 길게 눌러 복사해 주세요.');
  }
}

/* ---------------- stats ---------------- */
function openStats() {
  const hist = load<TypeId[]>(KEY.history, []);
  const mine = load<TypeId | null>(KEY.last, null);
  const counts = { ...SEED_STATS };
  for (const t of hist) if (isTypeId(t)) counts[t]++;
  const total = TYPE_ORDER.reduce((s, t) => s + counts[t], 0);
  const sorted = [...TYPE_ORDER].sort((a, b) => counts[b] - counts[a]);
  const max = counts[sorted[0]];
  $('#st-total').textContent = fmt(total);
  $('#st-list').innerHTML = sorted.map((t, i) => {
    const pct = (counts[t] / total) * 100;
    const me = t === mine;
    return `<li class="${me ? 'me' : ''}" style="--i:${i}">
      <span class="st-rank">${i + 1}</span>
      <span class="st-art" style="background:${RESULTS[t].bg}">${plant(t)}</span>
      <span class="st-main">
        <span class="st-name">${RESULTS[t].plant}${me ? '<em>나</em>' : ''}</span>
        <span class="st-track"><span class="st-fill" style="--w:${counts[t] / max};--c:${RESULTS[t].accent}"></span></span>
      </span>
      <span class="st-pct">${pct.toFixed(1)}%<small>${fmt(counts[t])}명</small></span>
    </li>`;
  }).join('');
  const sum = $('#st-summary');
  if (mine && isTypeId(mine)) {
    const pct = (counts[mine] / total) * 100;
    const rank = sorted.indexOf(mine) + 1;
    const name = RESULTS[mine].plant;
    sum.innerHTML = `<strong>${name}</strong>${iga(name)} 나온 사람은 전체의 <strong>${pct.toFixed(1)}%</strong>, ${TYPE_ORDER.length}개 유형 중 <strong>${rank}위</strong>예요. ${rank >= 6 ? '꽤 희귀한 식물이네요!' : rank <= 2 ? '가장 많이 나온 식물 중 하나예요.' : '적당히 흔하고 적당히 특별해요.'}`;
  } else {
    sum.textContent = '아직 테스트를 하지 않았어요. 내 결과를 이 그래프에 더해 보세요!';
  }
  $('#st-mine').textContent = hist.length ? `이 기기에서 ${hist.length}번 참여했어요` : '';
  const list = $('#st-list');
  list.classList.remove('grow'); void list.offsetWidth;
  show('stats');
  requestAnimationFrame(() => list.classList.add('grow'));
}

/* ---------------- toast & confetti ---------------- */
let toastT = 0;
function toast(msg: string) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = window.setTimeout(() => t.classList.remove('show'), 2600);
}
function burst() {
  const host = $('#burst');
  host.innerHTML = '';
  const colors = ['#ffc93c', '#ff8fa3', '#7ac7a0', '#9ec9ff', '#b49cf0'];
  for (let i = 0; i < 26; i++) {
    const s = document.createElement('i');
    const a = (i / 26) * Math.PI * 2;
    const d = 90 + Math.random() * 90;
    s.style.cssText = `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 40}px;--r:${Math.random() * 360}deg;background:${colors[i % colors.length]};animation-delay:${Math.random() * 80}ms`;
    if (i % 3 === 0) s.className = 'leafy';
    host.appendChild(s);
  }
  setTimeout(() => (host.innerHTML = ''), 1600);
}

/* ---------------- routing ---------------- */
function route() {
  const m = location.hash.match(/^#result\/([a-z]+)/);
  if (m && isTypeId(m[1])) {
    const last = load<TypeId | null>(KEY.last, null);
    openResult(m[1], last === m[1] ? 'own' : 'shared');
    return true;
  }
  return false;
}

export function initQuiz() {
  // hidden screens are inert until shown
  $$('.screen[data-screen]').forEach((s) => { if (!s.classList.contains('on')) { s.inert = true; s.setAttribute('aria-hidden', 'true'); } });
  initIntro();
  $('#q-back').addEventListener('click', back);
  $('#q-card').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('.answer');
    if (b) choose(Number(b.dataset.k));
  });
  document.addEventListener('keydown', (e) => {
    if (current !== 'quiz' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-4]$/.test(e.key)) { e.preventDefault(); choose(Number(e.key) - 1); }
    else if (e.key === 'Backspace' && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); back(); }
  });
  const pickType = (e: Event) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-type]');
    if (!b) return;
    const t = b.dataset.type!;
    if (isTypeId(t)) openResult(t, t === load<TypeId | null>(KEY.last, null) ? 'own' : 'browse');
  };
  $('#r-matches').addEventListener('click', pickType);
  $('#r-all').addEventListener('click', pickType);
  $('#r-save').addEventListener('click', downloadCard);
  $('#r-share').addEventListener('click', shareCard);
  $('#r-copy').addEventListener('click', copyLink);
  $('#r-stats').addEventListener('click', openStats);
  $$('[data-restart]').forEach((b) => b.addEventListener('click', startQuiz));
  $('#st-back').addEventListener('click', () => {
    const last = load<TypeId | null>(KEY.last, null);
    if (state.result) openResult(state.result, state.mode);
    else if (last && isTypeId(last)) openResult(last, 'own');
    else { history.replaceState(null, '', location.pathname); show('intro'); }
  });
  $('#r-home').addEventListener('click', () => { history.replaceState(null, '', location.pathname); show('intro'); });
  window.addEventListener('hashchange', () => { if (!route()) { /* plain hash: stay */ } });
  if (!route()) show('intro', false);
  document.documentElement.classList.add('ready');
}
