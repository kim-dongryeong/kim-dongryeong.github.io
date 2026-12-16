// Client behaviour for the memorial demo. Static site, no backend: all state lives in localStorage.

const KEY = {
  candles: 'demo-memorial:candles',
  flowers: 'demo-memorial:flowers',
  guest: 'demo-memorial:guestbook',
  petals: 'demo-memorial:petals',
};
// Seed counts so the page does not look empty on a first visit (as if other visitors had come before).
const BASE = { candles: 86, flowers: 143 };

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll(sel)) as T[];
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode or storage full: the demo still works for this visit */ }
}

/* ---------- reveal on scroll + active nav ---------- */
function initReveal() {
  const els = $$('.reveal');
  if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach((e) => io.observe(e));

  const links = $$<HTMLAnchorElement>('.mm-top nav a');
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      links.forEach((a) => a.classList.toggle('on', a.hash === `#${e.target.id}`));
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => spy.observe(s));
}

/* ---------- timeline ---------- */
function initTimeline() {
  const tabs = $$<HTMLButtonElement>('.tl-dot');
  const panels = $$<HTMLElement>('.tl-panel');
  const fill = $('#tl-fill');
  const prev = $<HTMLButtonElement>('#tl-prev');
  const next = $<HTMLButtonElement>('#tl-next');
  const count = $('#tl-count');
  let cur = 0;

  const select = (i: number, focus = false) => {
    cur = Math.max(0, Math.min(tabs.length - 1, i));
    tabs.forEach((t, j) => {
      const on = j === cur;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      t.classList.toggle('past', j < cur);
    });
    panels.forEach((p, j) => (p.hidden = j !== cur));
    fill.style.width = `${(cur / (tabs.length - 1)) * 100}%`;
    prev.disabled = cur === 0;
    next.disabled = cur === tabs.length - 1;
    count.textContent = `${cur + 1} / ${tabs.length}`;
    if (focus) tabs[cur].focus();
    tabs[cur].scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduceMotion() ? 'auto' : 'smooth' });
  };

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      const k = e.key;
      if (k === 'ArrowRight') { e.preventDefault(); select(cur + 1, true); }
      else if (k === 'ArrowLeft') { e.preventDefault(); select(cur - 1, true); }
      else if (k === 'Home') { e.preventDefault(); select(0, true); }
      else if (k === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
    });
  });
  prev.addEventListener('click', () => select(cur - 1));
  next.addEventListener('click', () => select(cur + 1));
  // Initial state without scrolling the page.
  prev.disabled = true;
}

/* ---------- memories lightbox ---------- */
function initMemories() {
  const cards = $$<HTMLButtonElement>('.mem-card');
  const dlg = $<HTMLDialogElement>('#mem-dialog');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const art = $('#mem-d-art');
  let cur = 0;

  const show = (i: number) => {
    cur = (i + cards.length) % cards.length;
    const c = cards[cur];
    art.innerHTML = $('.mem-art', c).innerHTML;
    $('#mem-d-year').textContent = c.dataset.year ?? '';
    $('#mem-d-title').textContent = c.dataset.title ?? '';
    $('#mem-d-body').textContent = c.dataset.long ?? '';
  };
  cards.forEach((c, i) => c.addEventListener('click', () => { show(i); dlg.showModal(); }));
  $('#mem-d-prev').addEventListener('click', () => show(cur - 1));
  $('#mem-d-next').addEventListener('click', () => show(cur + 1));
  $('#mem-d-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(cur + 1);
    if (e.key === 'ArrowLeft') show(cur - 1);
  });
  dlg.addEventListener('close', () => cards[cur]?.focus());
}

/* ---------- candles and flowers ---------- */
function initTribute() {
  const candleBox = $('#candles');
  const flowerBox = $('#flowers');
  const scene = $('.altar-scene');
  const flowerSvg = $<HTMLTemplateElement>('#flower-svg').innerHTML;
  const note = $('#tribute-note');
  let mine = load(KEY.candles, 0);
  let myFlowers = load(KEY.flowers, 0);

  const MAX_CANDLES = 9;
  const MAX_FLOWERS = 16;
  // Deterministic pseudo-random layout so flowers stay where they were laid on reload.
  const rnd = (i: number) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };

  const addCandle = (i: number, fresh: boolean) => {
    const c = document.createElement('div');
    c.className = 'candle' + (fresh ? ' new' : '');
    c.style.setProperty('--h', `${44 + Math.round(rnd(i + 50) * 28)}px`);
    c.innerHTML = '<span class="flame"></span>';
    c.querySelector<HTMLElement>('.flame')!.style.animationDelay = fresh ? '' : `${-rnd(i) * 1.6}s`;
    // Keep the newest candles in the middle: alternate inserting to the left and right.
    if (i % 2) candleBox.prepend(c); else candleBox.append(c);
    while (candleBox.children.length > MAX_CANDLES) candleBox.removeChild(i % 2 ? candleBox.lastElementChild! : candleBox.firstElementChild!);
  };
  const addFlower = (i: number, fresh: boolean) => {
    const f = document.createElement('div');
    f.className = 'fl' + (fresh ? ' new' : '');
    const side = i % 2 ? 1 : -1;
    const spread = 10 + rnd(i) * 30; // percent from centre
    f.style.left = `calc(${50 + side * spread}% - 17px)`;
    f.style.setProperty('--r', `${side * (8 + rnd(i + 7) * 18)}deg`);
    f.style.zIndex = String(10 + Math.round(rnd(i + 3) * 10));
    f.innerHTML = flowerSvg;
    flowerBox.append(f);
    while (flowerBox.children.length > MAX_FLOWERS) flowerBox.firstElementChild!.remove();
  };

  const render = () => {
    $('#candle-count').textContent = (BASE.candles + mine).toLocaleString('ko-KR');
    $('#flower-count').textContent = (BASE.flowers + myFlowers).toLocaleString('ko-KR');
    scene.style.setProperty('--glow', String(Math.min(candleBox.children.length, MAX_CANDLES)));
  };

  // Three standing candles from earlier visitors, then this visitor's own.
  for (let i = 0; i < 3 + Math.min(mine, MAX_CANDLES - 3); i++) addCandle(i, false);
  for (let i = 0; i < 4 + Math.min(myFlowers, MAX_FLOWERS - 4); i++) addFlower(i, false);
  render();

  const notes = {
    candle: ['따뜻한 촛불이 밝혀졌습니다.', '선생님의 정원에도 이 빛이 닿기를 바랍니다.', '마음이 잘 전해졌습니다.'],
    flower: ['하얀 국화 한 송이를 놓았습니다.', '선생님이 좋아하시던 꽃 곁에 놓였습니다.', '고운 마음 감사합니다.'],
  };
  $('#light-candle').addEventListener('click', () => {
    mine += 1; save(KEY.candles, mine);
    addCandle(candleBox.children.length + mine + 2, true);
    note.textContent = notes.candle[mine % notes.candle.length];
    render();
  });
  $('#lay-flower').addEventListener('click', () => {
    myFlowers += 1; save(KEY.flowers, myFlowers);
    addFlower(myFlowers + 3, true);
    note.textContent = notes.flower[myFlowers % notes.flower.length];
    render();
  });
}

/* ---------- guestbook ---------- */
interface Entry { id: string; name: string; rel: string; msg: string; at: string; mine?: boolean }
const SEED: Entry[] = [
  { id: 's1', name: '김하늘', rel: '제자', at: '2026-12-02', msg: '1979년 솔빛국민학교 3학년 2반이었습니다. 받아쓰기를 틀려도 공책 귀퉁이에 작은 꽃을 그려 주시던 선생님 덕분에 저도 교사가 되었습니다. 이제 제 반 아이들 공책에 꽃을 그립니다. 편히 쉬세요, 선생님.' },
  { id: 's2', name: '최민경', rel: '이웃', at: '2026-12-04', msg: '노란 대문 집에 사는 민경이에요. 해마다 봄이면 담장 너머로 수국 모종을 건네주시던 모습이 눈에 선합니다. 올해 저희 집 마당에 핀 수국은 모두 선생님께 받은 것이에요.' },
  { id: 's3', name: '박서윤', rel: '가족·친척', at: '2026-12-06', msg: '할머니, 유학 시절 받은 편지 서른두 통을 다시 꺼내 읽었어요. 편지마다 붙어 있던 꽃잎이 아직도 그 빛깔 그대로예요. "밥 잘 챙겨 먹어라" 하신 말씀, 오늘도 지킬게요.' },
];

function initGuestbook() {
  const form = $<HTMLFormElement>('#gb-form');
  const list = $('#gb-list');
  const err = $('#gb-error');
  const counter = $('#gb-counter');
  const msgEl = form.elements.namedItem('msg') as HTMLTextAreaElement;
  const nameEl = form.elements.namedItem('name') as HTMLInputElement;
  const relEl = form.elements.namedItem('rel') as HTMLSelectElement;
  let mine = load<Entry[]>(KEY.guest, []);

  const fmt = (iso: string) => {
    const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
    return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
  };
  const item = (e: Entry, fresh = false) => {
    const li = document.createElement('li');
    li.className = 'gb-item' + (fresh ? ' new' : '');
    const head = document.createElement('header');
    const strong = document.createElement('strong');
    strong.textContent = e.name;
    head.append(strong);
    if (e.rel) { const r = document.createElement('span'); r.className = 'gb-rel'; r.textContent = e.rel; head.append(r); }
    const t = document.createElement('time');
    t.dateTime = e.at; t.textContent = fmt(e.at);
    head.append(t);
    const p = document.createElement('p');
    p.textContent = e.msg;
    li.append(head, p);
    if (e.mine) {
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'gb-del'; del.textContent = '내가 남긴 글 지우기';
      del.addEventListener('click', () => {
        mine = mine.filter((m) => m.id !== e.id); save(KEY.guest, mine); render();
      });
      li.append(del);
    }
    return li;
  };
  const render = (freshId?: string) => {
    list.replaceChildren(...[...mine].reverse().map((e) => item(e, e.id === freshId)), ...[...SEED].reverse().map((e) => item(e)));
    $('#gb-total').textContent = String(SEED.length + mine.length);
  };
  render();

  msgEl.addEventListener('input', () => { counter.textContent = `${msgEl.value.length} / 400`; msgEl.removeAttribute('aria-invalid'); });
  nameEl.addEventListener('input', () => nameEl.removeAttribute('aria-invalid'));

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const name = nameEl.value.trim();
    const msg = msgEl.value.trim();
    const problems: string[] = [];
    nameEl.toggleAttribute('aria-invalid', !name);
    if (!name) problems.push('성함을 적어 주세요.');
    const short = msg.length < 5;
    msgEl.toggleAttribute('aria-invalid', short);
    if (short) problems.push('남기실 말씀을 다섯 글자 이상 적어 주세요.');
    if (problems.length) {
      err.textContent = problems.join(' ');
      (name ? msgEl : nameEl).focus();
      return;
    }
    err.textContent = '';
    const entry: Entry = { id: `m${Date.now()}`, name, rel: relEl.value, msg, at: new Date().toISOString(), mine: true };
    mine.push(entry); save(KEY.guest, mine);
    render(entry.id);
    form.reset();
    counter.textContent = '0 / 400';
    const first = list.firstElementChild as HTMLElement | null;
    first?.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' });
    const thanks = document.createElement('p');
    thanks.className = 'demo-note';
    thanks.setAttribute('role', 'status');
    thanks.textContent = '말씀이 남겨졌습니다. 따뜻한 마음 감사합니다. (데모이므로 이 브라우저에만 저장되었습니다.)';
    form.querySelector('.gb-thanks')?.remove();
    thanks.classList.add('gb-thanks');
    form.append(thanks);
    setTimeout(() => thanks.remove(), 6000);
  });
}

/* ---------- service info ---------- */
function initService() {
  const toast = $('#svc-toast');
  let timer = 0;
  const say = (t: string) => { toast.textContent = t; clearTimeout(timer); timer = window.setTimeout(() => (toast.textContent = ''), 3500); };
  $('#copy-addr').addEventListener('click', async () => {
    const text = '솔빛 추모정원 별관 쉼의 방, ' + ($('#svc-addr').textContent ?? '');
    try { await navigator.clipboard.writeText(text); say('주소를 복사했습니다.'); }
    catch { say(`복사가 지원되지 않는 환경입니다: ${text}`); }
  });
  $('#add-cal').addEventListener('click', () => {
    // A standard iCalendar file built in the browser, so any calendar app can import it.
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//portfolio demo//memorial//KO', 'BEGIN:VEVENT',
      'UID:memorial-demo-20270115@example.invalid', 'DTSTAMP:20261201T000000Z',
      'DTSTART;TZID=Asia/Seoul:20270115T140000', 'DTEND;TZID=Asia/Seoul:20270115T160000',
      'SUMMARY:故 임채화 선생님 49일 추모 모임 (데모)',
      'LOCATION:솔빛 추모정원 별관 쉼의 방\\, 가람시 숲길로 108 (가상 주소)',
      'DESCRIPTION:포트폴리오 데모용 가상 일정입니다.', 'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'memorial-gathering.ics' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    say('캘린더 파일을 내려받았습니다. 열면 일정에 추가됩니다.');
  });
}

/* ---------- falling petals (off by default, opt-in) ---------- */
function initPetals() {
  const btn = $<HTMLButtonElement>('#petal-toggle');
  const label = $('span', btn);
  const canvas = $<HTMLCanvasElement>('#petals');
  const ctx = canvas.getContext('2d');
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!ctx) { btn.hidden = true; return; }

  type Petal = { x: number; y: number; s: number; vy: number; sway: number; ph: number; rot: number; vr: number; hue: number };
  let petals: Petal[] = [];
  let raf = 0;
  let on = false;
  let w = 0, h = 0, dpr = 1;

  const resize = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const spawn = (top = false): Petal => ({
    x: Math.random() * w, y: top ? -20 : Math.random() * h, s: 5 + Math.random() * 7,
    vy: 0.25 + Math.random() * 0.45, sway: 0.4 + Math.random() * 0.8, ph: Math.random() * Math.PI * 2,
    rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.02, hue: Math.random(),
  });
  const colours = ['rgba(214, 170, 160, .55)', 'rgba(232, 205, 196, .6)', 'rgba(245, 236, 226, .75)', 'rgba(196, 160, 170, .45)'];
  const frame = (t: number) => {
    ctx.clearRect(0, 0, w, h);
    for (const p of petals) {
      p.y += p.vy; p.ph += 0.012; p.rot += p.vr;
      p.x += Math.sin(p.ph) * p.sway * 0.5;
      if (p.y > h + 20) Object.assign(p, spawn(true));
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, 0.6 + 0.4 * Math.abs(Math.sin(p.ph + t * 0.0004)));
      ctx.fillStyle = colours[Math.floor(p.hue * colours.length)];
      ctx.beginPath();
      ctx.moveTo(0, -p.s);
      ctx.bezierCurveTo(p.s * 0.9, -p.s * 0.6, p.s * 0.7, p.s * 0.7, 0, p.s);
      ctx.bezierCurveTo(-p.s * 0.7, p.s * 0.7, -p.s * 0.9, -p.s * 0.6, 0, -p.s);
      ctx.fill();
      ctx.restore();
    }
    raf = requestAnimationFrame(frame);
  };
  const start = () => {
    resize();
    const n = Math.round(Math.min(32, Math.max(14, w / 45)));
    petals = Array.from({ length: n }, () => spawn());
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  };
  const stop = () => { cancelAnimationFrame(raf); ctx.clearRect(0, 0, w, h); };
  const set = (v: boolean, persist = true) => {
    on = v;
    btn.setAttribute('aria-pressed', String(v));
    label.textContent = v ? '꽃잎 멈추기' : '꽃잎 내리기';
    if (persist) save(KEY.petals, v);
    if (v) start(); else stop();
  };
  const applyMotionPref = () => {
    if (mq.matches) {
      set(false, false);
      btn.disabled = true;
      btn.title = '기기에서 "동작 줄이기"가 켜져 있어 꽃잎 효과를 표시하지 않습니다.';
      label.textContent = '꽃잎 효과 꺼짐';
    } else {
      btn.disabled = false;
      btn.title = '화면에 꽃잎이 천천히 떨어지는 효과를 켜거나 끕니다.';
      set(load(KEY.petals, false), false);
    }
  };
  btn.addEventListener('click', () => set(!on));
  mq.addEventListener?.('change', applyMotionPref);
  window.addEventListener('resize', () => { if (on) resize(); });
  document.addEventListener('visibilitychange', () => {
    if (!on) return;
    if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(frame);
  });
  applyMotionPref();
}

export function initMemorial() {
  initReveal();
  initTimeline();
  initMemories();
  initTribute();
  initGuestbook();
  initService();
  initPetals();
}
