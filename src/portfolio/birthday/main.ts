// Client behaviour for the birthday demo. Static site, no backend: everything is kept in localStorage.

const KEY = {
  notes: 'demo-birthday:notes',
  hearts: 'demo-birthday:hearts',
  wishes: 'demo-birthday:wishes',
  rsvp: 'demo-birthday:rsvp',
};

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll(sel)) as T[];
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function load<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
}
function save(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage unavailable: works for this visit only */ } }

/* ---------- reveal on scroll (only for things not already on screen, so nothing flashes) ---------- */
function initReveal() {
  if (!('IntersectionObserver' in window) || reduceMotion()) return;
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const el of $$('.sec-head, .cake-stage, .wall, .note-form, .strip-wrap, .party, .wishes, .wish-progress')) {
    if (el.getBoundingClientRect().top < window.innerHeight) continue;
    el.classList.add('rv');
    io.observe(el);
  }
}

/* ---------- confetti ---------- */
type Bit = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; shape: number; life: number };
function makeConfetti() {
  const canvas = $<HTMLCanvasElement>('#confetti');
  const ctx = canvas.getContext('2d');
  const colours = ['#ff6f61', '#ffc845', '#34c3a0', '#5aa9ff', '#b28dff', '#ff9ec7'];
  let bits: Bit[] = [];
  let raf = 0;
  let w = 0, h = 0;
  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const tick = () => {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    bits = bits.filter((b) => b.y < h + 40 && b.life > 0);
    for (const b of bits) {
      b.vy += 0.18; b.vx *= 0.985; b.vy *= 0.985;
      b.x += b.vx; b.y += b.vy; b.r += b.vr; b.life -= 1;
      ctx.save();
      ctx.translate(b.x, b.y); ctx.rotate(b.r);
      ctx.scale(1, Math.cos(b.r * 1.7));
      ctx.fillStyle = b.c;
      ctx.globalAlpha = Math.min(1, b.life / 40);
      if (b.shape === 0) ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      else if (b.shape === 1) { ctx.beginPath(); ctx.arc(0, 0, b.w / 2.4, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.beginPath(); ctx.moveTo(0, -b.w / 2); ctx.lineTo(b.w / 2, b.w / 2); ctx.lineTo(-b.w / 2, b.w / 2); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    raf = bits.length ? requestAnimationFrame(tick) : 0;
    if (!bits.length) ctx.clearRect(0, 0, w, h);
  };
  window.addEventListener('resize', resize);
  return (ox: number, oy: number, n = 160) => {
    if (!ctx || reduceMotion()) return;
    resize();
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.2;
      const sp = 6 + Math.random() * 10;
      bits.push({
        x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
        w: 7 + Math.random() * 7, h: 4 + Math.random() * 4, c: colours[i % colours.length], shape: i % 3, life: 160 + Math.random() * 80,
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  };
}

/* ---------- cake: tap or blow out each candle ---------- */
function initCake(burst: (x: number, y: number, n?: number) => void) {
  const candles = $$<SVGGElement>('.candle');
  const status = $('#cake-status');
  const bar = $('#cake-bar');
  const stage = $('.cake-stage');
  const wish = $('#wish-made');
  const svg = $<SVGSVGElement>('#cake-svg');
  let celebrated = false;

  const lit = () => candles.filter((c) => c.classList.contains('lit'));
  const update = () => {
    const n = lit().length;
    bar.style.width = `${((candles.length - n) / candles.length) * 100}%`;
    stage.classList.toggle('dark', n === 0);
    if (n === 0) {
      status.textContent = '모든 촛불을 껐어요! 생일 축하해!';
      if (!celebrated) {
        celebrated = true;
        wish.hidden = false;
        const r = svg.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height * 0.3, 200);
        setTimeout(() => burst(r.left + r.width * 0.15, r.top + r.height * 0.5, 80), 250);
        setTimeout(() => burst(r.left + r.width * 0.85, r.top + r.height * 0.5, 80), 420);
        stopMic('모든 촛불이 꺼져서 마이크를 껐어요.');
      }
    } else {
      status.innerHTML = '';
      status.append('촛불 ');
      const b = document.createElement('b'); b.id = 'lit-count'; b.textContent = String(n);
      status.append(b, n === candles.length ? '개가 켜져 있어요' : '개 남았어요. 조금만 더!');
    }
  };
  const blow = (c: SVGGElement) => {
    if (!c.classList.contains('lit')) return;
    c.classList.remove('lit');
    c.classList.add('out');
    c.setAttribute('aria-pressed', 'true');
    c.setAttribute('aria-label', `${Number(c.dataset.i) + 1}번째 촛불 (꺼짐)`);
    update();
  };
  candles.forEach((c) => {
    c.addEventListener('click', () => blow(c));
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); blow(c); } });
  });
  $('#relight').addEventListener('click', () => {
    candles.forEach((c, i) => {
      c.classList.remove('out'); c.classList.add('lit');
      c.setAttribute('aria-pressed', 'false'); c.setAttribute('aria-label', `${i + 1}번째 촛불 끄기`);
    });
    celebrated = false; wish.hidden = true; update();
  });

  /* microphone: only after the visitor presses the button */
  const micBtn = $<HTMLButtonElement>('#mic-btn');
  const micLabel = $('span', micBtn);
  const meter = $('#mic-meter');
  const level = $('#mic-level');
  const note = $('#mic-note');
  const defaultNote = note.textContent ?? '';
  let stream: MediaStream | null = null;
  let actx: AudioContext | null = null;
  let raf = 0;

  function stopMic(msg?: string) {
    cancelAnimationFrame(raf);
    stream?.getTracks().forEach((t) => t.stop());
    actx?.close().catch(() => {});
    stream = null; actx = null;
    micBtn.setAttribute('aria-pressed', 'false');
    micLabel.textContent = '마이크에 대고 후~ 불기';
    meter.hidden = true;
    if (msg) { note.textContent = msg; note.classList.remove('warn'); }
  }
  const fail = (msg: string) => { stopMic(); note.textContent = msg; note.classList.add('warn'); };

  micBtn.addEventListener('click', async () => {
    if (stream) { stopMic(defaultNote); return; }
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      fail('이 브라우저에서는 마이크를 쓸 수 없어요. 촛불을 직접 눌러서 꺼 주세요.');
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (err) {
      const name = (err as DOMException)?.name;
      fail(name === 'NotAllowedError' || name === 'SecurityError'
        ? '마이크 권한이 허용되지 않았어요. 괜찮아요, 촛불을 눌러서 꺼도 돼요.'
        : '마이크를 찾지 못했어요. 촛불을 직접 눌러서 꺼 주세요.');
      return;
    }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    actx = new Ctx();
    const an = actx.createAnalyser();
    an.fftSize = 1024;
    actx.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize);
    micBtn.setAttribute('aria-pressed', 'true');
    micLabel.textContent = '듣는 중… (다시 누르면 꺼져요)';
    meter.hidden = false;
    note.classList.remove('warn');
    note.textContent = '마이크 가까이에서 "후~" 하고 길게 불어 보세요.';
    let loud = 0;
    let last = 0;
    const listen = (t: number) => {
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      level.style.width = `${Math.min(100, rms * 400)}%`;
      // Blowing is a loud, sustained noise: require a few consecutive loud frames, then put out one candle at a time.
      loud = rms > 0.12 ? loud + 1 : Math.max(0, loud - 1);
      if (loud > 4 && t - last > 220) {
        const remaining = lit();
        if (remaining.length) blow(remaining[Math.floor(Math.random() * remaining.length)]);
        last = t;
      }
      raf = requestAnimationFrame(listen);
    };
    raf = requestAnimationFrame(listen);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && stream) stopMic(defaultNote); });
  update();
}

/* ---------- message wall ---------- */
interface Note { id: string; name: string; msg: string; color: string; hearts: number; mine?: boolean }
const SEED: Note[] = [
  { id: 'n1', name: '다온', color: 'sun', hearts: 12, msg: '봄아 서른 축하해! 스무 살 때 "서른 되면 멋진 어른 돼 있겠지?" 했던 거 기억나? 넌 이미 충분히 멋져.' },
  { id: 'n2', name: '지후', color: 'sky', hearts: 9, msg: '찹쌀이 집사 4년 차, 하프 마라톤 완주자, 그리고 내 최고의 러닝 메이트. 올해도 같이 달리자!' },
  { id: 'n3', name: '서하', color: 'pink', hearts: 15, msg: '수학여행 때 너 따라가다 길 잃은 덕분에 평생 친구가 생겼다. 고마워, 우리 길치 대장.' },
  { id: 'n4', name: '민재', color: 'mint', hearts: 7, msg: '생일 축하해! 파티 끝나고 노래방은 내가 예약해 둘게. 이번엔 반 박자 늦지 말자 ㅋㅋ' },
  { id: 'n5', name: '라희', color: 'lilac', hearts: 11, msg: '네가 보내 준 손편지 아직 냉장고에 붙어 있어. 이번엔 내가 쓸 차례! 사랑해.' },
  { id: 'n6', name: '태오', color: 'sun', hearts: 8, msg: '서른의 봄에게. 좋은 일은 크게, 힘든 일은 우리랑 나눠서 작게. 생일 축하해.' },
];

function initWall() {
  const list = $('#wall-list');
  const form = $<HTMLFormElement>('#note-form');
  const err = $('#nf-error');
  const count = $('#nf-count');
  const nameEl = form.elements.namedItem('name') as HTMLInputElement;
  const msgEl = form.elements.namedItem('msg') as HTMLTextAreaElement;
  let mine = load<Note[]>(KEY.notes, []);
  const hearted = new Set(load<string[]>(KEY.hearts, []));
  const tilt = (id: string) => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0; return ((Math.abs(h) % 50) - 25) / 10; };

  const heartSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.5-9.3C1 8.3 3.3 5 6.6 5c2 0 3.4 1.1 4.4 2.5C12 6.1 13.4 5 15.4 5 18.7 5 21 8.3 19.5 11.7 17.5 16.4 12 21 12 21z"/></svg>';
  const render = (freshId?: string) => {
    const all = [...[...mine].reverse(), ...SEED];
    list.replaceChildren(...all.map((n) => {
      const el = document.createElement('article');
      el.className = `note c-${n.color}` + (n.id === freshId ? ' new' : '');
      el.style.setProperty('--rot', `${tilt(n.id)}deg`);
      const p = document.createElement('p'); p.textContent = n.msg;
      const foot = document.createElement('footer');
      const av = document.createElement('span'); av.className = 'av'; av.textContent = [...n.name][0] ?? '?'; av.setAttribute('aria-hidden', 'true');
      const who = document.createElement('span'); who.className = 'who'; who.textContent = n.name;
      const heart = document.createElement('button');
      heart.type = 'button'; heart.className = 'heart';
      const on = hearted.has(n.id);
      heart.setAttribute('aria-pressed', String(on));
      heart.setAttribute('aria-label', `${n.name}의 메시지에 하트`);
      heart.innerHTML = heartSvg;
      const num = document.createElement('span'); num.textContent = String(n.hearts + (on ? 1 : 0));
      heart.append(num);
      heart.addEventListener('click', () => {
        const now = !hearted.has(n.id);
        if (now) hearted.add(n.id); else hearted.delete(n.id);
        save(KEY.hearts, [...hearted]);
        heart.setAttribute('aria-pressed', String(now));
        num.textContent = String(n.hearts + (now ? 1 : 0));
      });
      foot.append(av, who, heart);
      el.append(p, foot);
      if (n.mine) {
        const del = document.createElement('button');
        del.type = 'button'; del.className = 'del'; del.textContent = '떼기';
        del.setAttribute('aria-label', '내가 붙인 메시지 떼기');
        del.addEventListener('click', () => { mine = mine.filter((m) => m.id !== n.id); save(KEY.notes, mine); render(); });
        el.append(del);
      }
      return el;
    }));
  };
  render();

  msgEl.addEventListener('input', () => { count.textContent = `${msgEl.value.length} / 140`; msgEl.removeAttribute('aria-invalid'); });
  nameEl.addEventListener('input', () => nameEl.removeAttribute('aria-invalid'));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameEl.value.trim();
    const msg = msgEl.value.trim();
    const errs: string[] = [];
    nameEl.toggleAttribute('aria-invalid', !name);
    msgEl.toggleAttribute('aria-invalid', msg.length < 2);
    if (!name) errs.push('이름을 적어 줘.');
    if (msg.length < 2) errs.push('메시지를 두 글자 이상 적어 줘.');
    if (errs.length) { err.textContent = errs.join(' '); (name ? msgEl : nameEl).focus(); return; }
    err.textContent = '';
    const color = (form.elements.namedItem('color') as RadioNodeList).value || 'sun';
    const n: Note = { id: `u${Date.now()}`, name, msg, color, hearts: 0, mine: true };
    mine.push(n); save(KEY.notes, mine);
    render(n.id);
    form.reset();
    count.textContent = '0 / 140';
    list.firstElementChild?.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' });
  });
}

/* ---------- photo strip: buttons, keyboard and mouse drag ---------- */
function initStrip() {
  const strip = $('#strip');
  const prev = $<HTMLButtonElement>('#strip-prev');
  const next = $<HTMLButtonElement>('#strip-next');
  const step = () => (strip.querySelector('.polaroid') as HTMLElement).offsetWidth + 26;
  const sync = () => {
    prev.disabled = strip.scrollLeft < 8;
    next.disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 8;
  };
  const go = (d: number) => strip.scrollBy({ left: d * step(), behavior: reduceMotion() ? 'auto' : 'smooth' });
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  strip.addEventListener('scroll', sync, { passive: true });
  strip.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });
  window.addEventListener('resize', sync);
  sync();

  // Mouse drag (touch already scrolls natively).
  let down = false, startX = 0, startLeft = 0, moved = 0;
  strip.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true; moved = 0; startX = e.clientX; startLeft = strip.scrollLeft;
  });
  window.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - startX;
    moved = Math.max(moved, Math.abs(dx));
    if (moved > 4) strip.classList.add('dragging');
    strip.scrollLeft = startLeft - dx;
  });
  const end = () => {
    if (!down) return;
    down = false;
    if (strip.classList.contains('dragging')) {
      strip.classList.remove('dragging');
      // Snap to the nearest card after a drag.
      const s = step();
      strip.scrollTo({ left: Math.round(strip.scrollLeft / s) * s, behavior: reduceMotion() ? 'auto' : 'smooth' });
    }
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}

/* ---------- party countdown, RSVP, calendar ---------- */
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
function partyWindow() {
  // The party is on her birthday, 23 January at 7 p.m., and runs about five hours. Always count to the next one.
  const now = new Date();
  let start = new Date(now.getFullYear(), 0, 23, 19, 0, 0);
  if (now.getTime() > start.getTime() + 5 * 3600e3) start = new Date(now.getFullYear() + 1, 0, 23, 19, 0, 0);
  return { start, end: new Date(start.getTime() + 5 * 3600e3) };
}
function initParty() {
  const { start, end } = partyWindow();
  const y = start.getFullYear();
  $('#party-date').innerHTML = '';
  $('#party-date').append(`${y}년 1월 23일 (${WEEK[start.getDay()]}) 저녁 7시`);
  const small = document.createElement('small'); small.textContent = '밤 12시까지, 늦어도 괜찮아요';
  $('#party-date').append(small);
  $('#pill-date').textContent = `${y}. 1. 23.`;

  const cells = Object.fromEntries($$<HTMLElement>('#countdown b').map((b) => [b.dataset.u!, b]));
  const msg = $('#count-msg');
  const set = (u: string, v: number) => {
    const s = String(v).padStart(2, '0');
    if (cells[u].textContent !== s) {
      cells[u].textContent = s;
      cells[u].classList.remove('tick'); void cells[u].offsetWidth; cells[u].classList.add('tick');
    }
  };
  const tick = () => {
    const now = Date.now();
    let ms = start.getTime() - now;
    if (ms <= 0) {
      ['d', 'h', 'm', 's'].forEach((u) => set(u, 0));
      $('#party-title').textContent = now < end.getTime() ? '지금 파티 중!' : '파티 끝! 다음 생일에 또 만나';
      msg.textContent = '작은 별 루프탑으로 바로 오세요. 노란색 잊지 말고!';
      return;
    }
    const d = Math.floor(ms / 864e5); ms -= d * 864e5;
    const h = Math.floor(ms / 36e5); ms -= h * 36e5;
    const m = Math.floor(ms / 6e4); ms -= m * 6e4;
    set('d', d); set('h', h); set('m', m); set('s', Math.floor(ms / 1000));
    msg.textContent = d === 0 ? '오늘이에요! 노란색 하나 꼭 챙기기.' : d < 7 ? '이번 주예요! 봄이한테 할 말 생각해 두기.' : '봄이한테는 비밀이에요. 쉿!';
  };
  tick();
  setInterval(tick, 1000);

  // RSVP: seed numbers from friends who already answered, plus this visitor's choice.
  const base = { yes: 14, maybe: 3, no: 2 } as Record<string, number>;
  const btns = $$<HTMLButtonElement>('[data-rsvp]');
  const out = $('#rsvp-count');
  let choice = load<string>(KEY.rsvp, '');
  const render = () => {
    btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.rsvp === choice)));
    const c = (k: string) => base[k] + (choice === k ? 1 : 0);
    out.textContent = `${c('yes')}명이 온대요 · ${c('maybe')}명은 고민 중` + (choice === 'yes' ? ' · 너도 온다니 신난다!' : choice === 'no' ? ' · 아쉽지만 메시지로 마음 전해 줘!' : '');
  };
  btns.forEach((b) => b.addEventListener('click', () => { choice = choice === b.dataset.rsvp ? '' : b.dataset.rsvp!; save(KEY.rsvp, choice); render(); }));
  render();

  $('#party-cal').addEventListener('click', () => {
    const fmt = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}0000`;
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//portfolio demo//birthday//KO', 'BEGIN:VEVENT',
      `UID:bom-30-${y}@example.invalid`, `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
      'SUMMARY:윤봄 서른 번째 생일 파티 (데모)',
      'LOCATION:루프탑 라운지 작은 별\\, 가상시 반짝로 30 (가상 주소)',
      'DESCRIPTION:드레스 코드: 노란색 하나. 포트폴리오 데모용 가상 일정입니다.', 'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'bom-birthday-party.ics' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}

/* ---------- wishlist ---------- */
function initWishes(burst: (x: number, y: number, n?: number) => void) {
  const items = $$<HTMLElement>('.wish');
  const mine = new Set(load<string[]>(KEY.wishes, []));
  const done = $('#wish-done');
  const bar = $('#wish-bar');
  const render = () => {
    let n = 0;
    for (const li of items) {
      const taken = !!li.dataset.claimed;
      const on = mine.has(li.dataset.id!);
      if (taken || on) n++;
      li.classList.toggle('is-mine', on);
      const b = li.querySelector('button');
      if (b) { b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '내가 준비할게' : '내가 살게'; }
    }
    done.textContent = String(n);
    bar.style.width = `${(n / items.length) * 100}%`;
  };
  for (const li of items) {
    const b = li.querySelector('button');
    b?.addEventListener('click', () => {
      const id = li.dataset.id!;
      if (mine.has(id)) mine.delete(id);
      else {
        mine.add(id);
        const r = b.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top, 40);
      }
      save(KEY.wishes, [...mine]);
      render();
    });
  }
  render();
}

export function initBirthday() {
  const burst = makeConfetti();
  initReveal();
  initCake(burst);
  initWall();
  initStrip();
  initParty();
  initWishes(burst);
}
