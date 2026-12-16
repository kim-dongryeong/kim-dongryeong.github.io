// Client logic for the QR table-order demo: the customer view (table 7) and the kitchen view (#kitchen).
// No backend. Orders and staff calls live in localStorage, and the `storage` event keeps two open tabs in sync,
// which is how a real system would use a websocket. Nothing is sent or paid.
import { MENU, STORE, type MenuItem, type OptionGroup } from './menu';
import { foodArt } from './art';

/* ---------------- types & storage ---------------- */
type Status = 'received' | 'cooking' | 'done' | 'served';
type Sel = Record<string, string | string[]>;
interface Line { key: string; itemId: string; name: string; opts: string[]; unit: number; qty: number; sel: Sel; }
interface Order { id: string; no: number; table: number; lines: Line[]; note: string; total: number; status: Status; createdAt: number; times: Partial<Record<Status, number>>; seeded?: boolean; }
interface Call { id: string; table: number; items: string[]; at: number; ack?: number; }

const NS = 'demo-table-order:';
const K = { orders: NS + 'orders', calls: NS + 'calls', counter: NS + 'counter', auto: NS + 'auto', cart: NS + 'cart', sound: NS + 'sound' };
const AUTO_COOK_AFTER = 6_000; // received → cooking
const AUTO_DONE_AFTER = 14_000; // cooking → done
const AUTO_ACK_AFTER = 7_000; // staff call acknowledged

function load<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
}
function save(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage unavailable */ } }
const getOrders = () => load<Order[]>(K.orders, []);
const setOrders = (o: Order[]) => save(K.orders, o);
const getCalls = () => load<Call[]>(K.calls, []);
const setCalls = (c: Call[]) => save(K.calls, c);
const autoOn = () => load<boolean>(K.auto, true);

/* ---------------- helpers ---------------- */
const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll(sel)) as T[];
const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const byId = (id: string) => MENU.find((m) => m.id === id)!;
const pad = (n: number, w = 4) => String(n).padStart(w, '0');
const hhmm = (t: number) => new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
function ago(t: number) {
  const s = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (s < 60) return `${s}초`;
  const m = Math.floor(s / 60);
  return `${m}분 ${pad(s % 60, 2)}초`;
}
const STATUS_LABEL: Record<Status, string> = { received: '접수', cooking: '조리 중', done: '완료', served: '서빙 완료' };

let toastTimer = 0;
function toast(msg: string, kind: 'ok' | 'info' = 'info') {
  const t = $('#toast');
  // a modal <dialog> sits in the top layer, so the toast has to live inside it to stay visible
  const host = $$<HTMLDialogElement>('dialog[open]').pop() ?? document.body;
  if (t.parentElement !== host) host.appendChild(t);
  t.textContent = msg;
  t.dataset.kind = kind;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove('show'), 2800);
}

/* ---------------- bottom sheets (native <dialog>) ---------------- */
function openSheet(d: HTMLDialogElement) {
  if (d.open) return;
  d.showModal();
  const t = $('#toast');
  if (t.classList.contains('show')) d.appendChild(t); // keep a visible toast above the new sheet
  document.documentElement.classList.add('sheet-open');
  requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('in')));
}
function closeSheet(d: HTMLDialogElement): Promise<void> {
  if (!d.open) return Promise.resolve();
  d.classList.remove('in');
  return new Promise((res) => setTimeout(() => {
    d.close();
    if (!$$<HTMLDialogElement>('dialog[open]').length) document.documentElement.classList.remove('sheet-open');
    res();
  }, reduceMotion() ? 0 : 260));
}
function wireSheet(d: HTMLDialogElement) {
  d.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(d); });
  d.addEventListener('click', (e) => { if (e.target === d) closeSheet(d); });
  $$('[data-close]', d).forEach((b) => b.addEventListener('click', () => closeSheet(d)));
}

/* ======================================================================
   CUSTOMER VIEW
   ====================================================================== */
let cart: Line[] = load<Line[]>(K.cart, []);
const saveCart = () => save(K.cart, cart);

/* ---- options ---- */
function defaultSel(item: MenuItem): Sel {
  const s: Sel = {};
  for (const g of item.options) s[g.id] = g.type === 'single' ? (g.default ?? g.choices[0].id) : [];
  return s;
}
const visible = (g: OptionGroup, sel: Sel) => !g.showIf || sel[g.showIf.group] === g.showIf.choice;
function unitPrice(item: MenuItem, sel: Sel) {
  let p = item.price;
  for (const g of item.options) {
    if (!visible(g, sel)) continue;
    const v = sel[g.id];
    for (const c of g.choices) if ((Array.isArray(v) ? v.includes(c.id) : v === c.id) && c.price) p += c.price;
  }
  return p;
}
function optLabels(item: MenuItem, sel: Sel): string[] {
  const out: string[] = [];
  for (const g of item.options) {
    if (!visible(g, sel)) continue;
    const v = sel[g.id];
    const picked = g.choices.filter((c) => (Array.isArray(v) ? v.includes(c.id) : v === c.id));
    for (const c of picked) {
      const label = g.id === 'ice' ? `얼음 ${c.label}` : g.id === 'sweet' ? `당도 ${c.label}` : g.id === 'syrup' ? `${c.label} 시럽` : g.id === 'dressing' ? `${c.label} 드레싱` : g.id === 'cream' ? `생크림 ${c.label.replace(' 주세요', '')}` : g.id === 'egg' && g.type === 'single' ? `달걀 ${c.label}` : c.label;
      out.push(c.price ? `${label}(+${c.price.toLocaleString('ko-KR')})` : label);
    }
  }
  return out;
}
const lineKey = (itemId: string, sel: Sel) => itemId + '|' + JSON.stringify(Object.keys(sel).sort().map((k) => [k, sel[k]]));

/* ---- item sheet ---- */
let sheetItem: MenuItem | null = null;
let sheetSel: Sel = {};
let sheetQty = 1;
function openItem(id: string) {
  const item = byId(id);
  if (!item || item.soldOut) return;
  sheetItem = item;
  sheetSel = defaultSel(item);
  sheetQty = 1;
  const d = $<HTMLDialogElement>('#item-sheet');
  $('#is-art').style.background = item.art.bg;
  $('#is-name').textContent = item.name;
  $('#is-desc').textContent = item.desc;
  $('#is-meta').textContent = item.kcal ? `${item.kcal}kcal · 기본 ${won(item.price)}` : `기본 ${won(item.price)}`;
  const badge = $('#is-badge');
  badge.hidden = !item.badge;
  badge.textContent = item.badge ?? '';
  renderItemSheet(true);
  d.querySelector<HTMLElement>('.sheet-body')!.scrollTop = 0;
  openSheet(d);
}
function renderItemSheet(full = false) {
  const item = sheetItem!;
  const iced = item.options.some((g) => g.id === 'temp') ? sheetSel.temp === 'ice' : undefined;
  const art = $('#is-art');
  const artHtml = foodArt(item.art, { iced, label: `${item.name}${iced === undefined ? '' : iced ? ' 아이스' : ' 따뜻한'} 일러스트` });
  if (full || art.dataset.v !== String(iced)) {
    art.dataset.v = String(iced);
    art.innerHTML = artHtml;
    if (!full) { art.classList.remove('swap'); void art.offsetWidth; art.classList.add('swap'); }
  }
  if (full) {
    $('#is-options').innerHTML = item.options.map((g) => `
      <fieldset class="og" data-g="${g.id}" ${visible(g, sheetSel) ? '' : 'hidden'}>
        <legend><span>${esc(g.label)}</span>${g.type === 'single' ? '<em class="req">필수</em>' : `<em>선택 · 최대 ${g.max ?? g.choices.length}개</em>`}</legend>
        <div class="chips ${g.choices.length > 3 ? 'wrap' : ''}">
          ${g.choices.map((c) => `
            <label class="chip">
              <input type="${g.type === 'single' ? 'radio' : 'checkbox'}" name="opt-${g.id}" value="${c.id}" ${(g.type === 'single' ? sheetSel[g.id] === c.id : (sheetSel[g.id] as string[]).includes(c.id)) ? 'checked' : ''} />
              <span><b>${esc(c.label)}</b>${c.price ? `<small>+${c.price.toLocaleString('ko-KR')}원</small>` : ''}</span>
            </label>`).join('')}
        </div>
      </fieldset>`).join('') || '<p class="no-opt">선택할 옵션이 없는 메뉴예요.</p>';
  } else {
    for (const g of item.options) {
      const fs = $<HTMLFieldSetElement>(`#is-options [data-g="${g.id}"]`);
      const show = visible(g, sheetSel);
      if (fs.hidden === show) { fs.hidden = !show; if (show && !reduceMotion()) fs.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); }
    }
  }
  $('#is-qty').textContent = String(sheetQty);
  $<HTMLButtonElement>('#is-minus').disabled = sheetQty <= 1;
  const total = unitPrice(item, sheetSel) * sheetQty;
  const priceEl = $('#is-total');
  if (priceEl.textContent !== won(total) && !full && !reduceMotion()) priceEl.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 220 });
  priceEl.textContent = won(total);
  $('#is-summary').textContent = optLabels(item, sheetSel).map((s) => s.replace(/\(\+[\d,]+\)/, '')).join(' · ') || '기본';
}
function onOptionChange(e: Event) {
  const inp = e.target as HTMLInputElement;
  const g = sheetItem!.options.find((o) => `opt-${o.id}` === inp.name);
  if (!g) return;
  if (g.type === 'single') sheetSel[g.id] = inp.value;
  else {
    const arr = new Set(sheetSel[g.id] as string[]);
    if (inp.checked) {
      if (g.max && arr.size >= g.max) { inp.checked = false; toast(`${g.label}은 최대 ${g.max}개까지 고를 수 있어요`); return; }
      arr.add(inp.value);
    } else arr.delete(inp.value);
    sheetSel[g.id] = [...arr];
  }
  renderItemSheet();
}
async function addToCart() {
  const item = sheetItem!;
  // drop hidden-group values so identical visible choices merge into one cart line
  const sel: Sel = {};
  for (const g of item.options) if (visible(g, sheetSel)) sel[g.id] = Array.isArray(sheetSel[g.id]) ? [...(sheetSel[g.id] as string[])].sort() : sheetSel[g.id];
  const key = lineKey(item.id, sel);
  const ex = cart.find((l) => l.key === key);
  if (ex) ex.qty += sheetQty;
  else cart.push({ key, itemId: item.id, name: item.name, opts: optLabels(item, sel), unit: unitPrice(item, sel), qty: sheetQty, sel });
  saveCart();
  const from = $('#is-art').getBoundingClientRect();
  const artHtml = $('#is-art').innerHTML;
  await closeSheet($<HTMLDialogElement>('#item-sheet'));
  renderCartBar(true);
  flyToCart(from, artHtml, item.art.bg);
  toast(`${item.name} ${sheetQty}개를 담았어요`, 'ok');
}
function flyToCart(from: DOMRect, html: string, bg: string) {
  if (reduceMotion()) return;
  const target = $('#cart-count').getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'fly';
  el.innerHTML = html;
  el.style.background = bg;
  const size = 72;
  el.style.cssText += `left:${from.left + from.width / 2 - size / 2}px;top:${from.top + from.height / 2 - size / 2}px;width:${size}px;height:${size}px`;
  document.body.appendChild(el);
  const dx = target.left + target.width / 2 - (from.left + from.width / 2);
  const dy = target.top + target.height / 2 - (from.top + from.height / 2);
  el.animate([
    { transform: 'translate(0,0) scale(1)', opacity: 1 },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 80}px) scale(.7)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) scale(.2)`, opacity: 0.4 },
  ], { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => {
    el.remove();
    $('#cart-bar').animate([{ scale: '1' }, { scale: '1.06' }, { scale: '1' }], { duration: 300 });
  };
}

/* ---- cart bar & sheet ---- */
const cartCount = () => cart.reduce((s, l) => s + l.qty, 0);
const cartTotal = () => cart.reduce((s, l) => s + l.unit * l.qty, 0);
function renderCartBar(bump = false) {
  const bar = $('#cart-bar');
  const n = cartCount();
  bar.classList.toggle('show', n > 0);
  bar.setAttribute('aria-hidden', String(n === 0));
  $<HTMLButtonElement>('#cart-bar').tabIndex = n ? 0 : -1;
  $('#cart-count').textContent = String(n);
  $('#cart-sum').textContent = won(cartTotal());
  if (bump && !reduceMotion()) $('#cart-count').animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.3,1.6,.5,1)' });
}
function renderCart() {
  const list = $('#cart-list');
  if (!cart.length) {
    list.innerHTML = `<li class="empty"><p>장바구니가 비어 있어요.</p><button class="btn btn-soft" type="button" data-close>메뉴 보러 가기</button></li>`;
    $$('[data-close]', list).forEach((b) => b.addEventListener('click', () => closeSheet($<HTMLDialogElement>('#cart-sheet'))));
  } else {
    list.innerHTML = cart.map((l, i) => {
      const item = byId(l.itemId);
      const iced = l.sel.temp === undefined ? undefined : l.sel.temp === 'ice';
      return `<li class="cl" data-i="${i}">
        <span class="cl-art" style="background:${item.art.bg}">${foodArt(item.art, { iced })}</span>
        <div class="cl-main">
          <p class="cl-name">${esc(l.name)}</p>
          ${l.opts.length ? `<p class="cl-opts">${esc(l.opts.join(' · '))}</p>` : ''}
          <div class="cl-row">
            <strong>${won(l.unit * l.qty)}</strong>
            <div class="stepper small" role="group" aria-label="${esc(l.name)} 수량">
              <button type="button" data-act="dec" aria-label="${l.qty === 1 ? '삭제' : '한 개 빼기'}">${l.qty === 1 ? TRASH : MINUS}</button>
              <output aria-live="polite">${l.qty}</output>
              <button type="button" data-act="inc" aria-label="한 개 더하기">${PLUS}</button>
            </div>
          </div>
        </div>
      </li>`;
    }).join('');
  }
  $('#cart-total').textContent = won(cartTotal());
  $('#cart-items-n').textContent = `${cartCount()}개`;
  const submit = $<HTMLButtonElement>('#cart-submit');
  submit.disabled = !cart.length;
  $('#cart-submit-label').textContent = cart.length ? `${won(cartTotal())} 주문하기` : '주문하기';
}
const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const MINUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function onCartClick(e: Event) {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-act]');
  if (!b) return;
  const li = b.closest<HTMLElement>('.cl')!;
  const i = Number(li.dataset.i);
  const l = cart[i];
  if (b.dataset.act === 'inc') l.qty = Math.min(20, l.qty + 1);
  else l.qty--;
  if (l.qty <= 0) {
    cart.splice(i, 1);
    toast(`${l.name}을(를) 뺐어요`);
  }
  saveCart();
  renderCart();
  renderCartBar();
  // keep focus on a sensible control after re-render
  const again = $(`#cart-list .cl[data-i="${Math.min(i, cart.length - 1)}"] [data-act="${b.dataset.act}"]`) ?? $('#cart-list .cl [data-act]') ?? $('#cart-submit');
  (again as HTMLElement | null)?.focus();
}
function noteText() {
  const chips = $$<HTMLInputElement>('#note-chips input:checked').map((i) => i.value);
  const free = $<HTMLTextAreaElement>('#note').value.trim();
  return [...chips, free].filter(Boolean).join(' / ');
}
async function submitOrder() {
  if (!cart.length) return;
  const btn = $<HTMLButtonElement>('#cart-submit');
  btn.disabled = true;
  btn.classList.add('loading');
  await new Promise((r) => setTimeout(r, reduceMotion() ? 100 : 900));
  const no = load<number>(K.counter, 23) + 1;
  save(K.counter, no);
  const now = Date.now();
  const order: Order = { id: uid(), no, table: STORE.table, lines: cart, note: noteText(), total: cartTotal(), status: 'received', createdAt: now, times: { received: now } };
  setOrders([...getOrders(), order]);
  cart = [];
  saveCart();
  $<HTMLTextAreaElement>('#note').value = '';
  $$<HTMLInputElement>('#note-chips input').forEach((i) => (i.checked = false));
  updateNoteCount();
  btn.classList.remove('loading');
  await closeSheet($<HTMLDialogElement>('#cart-sheet'));
  renderCartBar();
  renderCustomerOrders();
  openStatus(order.id);
}

/* ---- order status ---- */
let celebrate: string | null = null;
const myOrders = () => getOrders().filter((o) => o.table === STORE.table);
function openStatus(newId?: string) {
  celebrate = newId ?? null;
  renderStatus();
  openSheet($<HTMLDialogElement>('#status-sheet'));
}
function stepIndex(s: Status) { return s === 'received' ? 0 : s === 'cooking' ? 1 : 2; }
function statusMsg(o: Order) {
  if (o.status === 'received') return { t: '주문이 접수됐어요', d: '주방에서 주문을 확인하고 있어요.' };
  if (o.status === 'cooking') {
    const mins = Math.max(1, Math.round((o.lines.some((l) => byId(l.itemId).cat === 'brunch') ? 12 : 5) - (Date.now() - (o.times.cooking ?? Date.now())) / 60000));
    return { t: '맛있게 만들고 있어요', d: `예상 대기 약 ${mins}분 · 완성되면 알려 드릴게요.` };
  }
  return { t: '메뉴가 준비됐어요!', d: o.status === 'served' ? '자리로 가져다 드렸어요. 맛있게 드세요.' : '직원이 곧 자리로 가져다 드릴게요.' };
}
function renderStatus() {
  const orders = myOrders().slice().reverse();
  const box = $('#status-list');
  if (!orders.length) {
    box.innerHTML = `<div class="empty"><p>아직 주문한 메뉴가 없어요.</p><button class="btn btn-soft" type="button" data-close>메뉴 보러 가기</button></div>`;
    $$('[data-close]', box).forEach((b) => b.addEventListener('click', () => closeSheet($<HTMLDialogElement>('#status-sheet'))));
  } else {
    box.innerHTML = orders.map((o) => {
      const si = stepIndex(o.status);
      const m = statusMsg(o);
      return `<article class="ord ${o.id === celebrate ? 'fresh' : ''} st-${o.status}" data-id="${o.id}">
        ${o.id === celebrate ? `<div class="ord-ok" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></div>` : ''}
        <header class="ord-h">
          <span class="ord-no">주문 #${pad(o.no)}</span>
          <span class="ord-time">${hhmm(o.createdAt)}</span>
        </header>
        <h3 class="ord-t">${m.t}</h3>
        <p class="ord-d">${m.d}</p>
        <ol class="steps" aria-label="진행 상태: ${STATUS_LABEL[o.status]}">
          ${['접수', '조리 중', '완료'].map((s, i) => `<li class="${i < si ? 'past' : i === si ? 'now' : ''}" ${i === si ? 'aria-current="step"' : ''}><span class="dot">${i < si || (i === si && si === 2) ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' : i + 1}</span><span class="lbl">${s}</span></li>`).join('')}
          <span class="track" style="--p:${si / 2}" aria-hidden="true"></span>
        </ol>
        <details class="ord-items">
          <summary>${esc(o.lines[0].name)}${o.lines.length > 1 ? ` 외 ${o.lines.length - 1}개` : ''} · ${won(o.total)}</summary>
          <ul>${o.lines.map((l) => `<li><span>${esc(l.name)} × ${l.qty}${l.opts.length ? `<small>${esc(l.opts.join(' · '))}</small>` : ''}</span><b>${won(l.unit * l.qty)}</b></li>`).join('')}</ul>
          ${o.note ? `<p class="ord-note">요청사항: ${esc(o.note)}</p>` : ''}
        </details>
      </article>`;
    }).join('');
  }
  const total = orders.reduce((s, o) => s + o.total, 0);
  $('#status-total').textContent = won(total);
  $<HTMLButtonElement>('#open-split').disabled = !orders.length;
  $<HTMLInputElement>('#auto-toggle').checked = autoOn();
  celebrate = null;
}
function renderCustomerOrders() {
  const orders = myOrders();
  const n = orders.filter((o) => o.status !== 'served').length;
  const btn = $('#orders-btn');
  btn.hidden = !orders.length;
  const live = orders.filter((o) => o.status === 'received' || o.status === 'cooking').length;
  $('#orders-badge').textContent = String(live || n || orders.length);
  $('#orders-badge').classList.toggle('done', !live);
  btn.setAttribute('aria-label', `주문 현황, ${live ? `진행 중 ${live}건` : `${orders.length}건 완료`}`);
}

/* ---- staff call ---- */
function submitCall() {
  const items = $$<HTMLInputElement>('#call-chips input:checked').map((i) => i.value);
  const etc = $<HTMLInputElement>('#call-etc').value.trim();
  if (etc) items.push(etc);
  if (!items.length) items.push('직원 호출');
  setCalls([...getCalls(), { id: uid(), table: STORE.table, items, at: Date.now() }]);
  $$<HTMLInputElement>('#call-chips input').forEach((i) => (i.checked = false));
  $<HTMLInputElement>('#call-etc').value = '';
  closeSheet($<HTMLDialogElement>('#call-sheet'));
  renderCallState();
  toast('직원을 불렀어요. 잠시만 기다려 주세요.', 'ok');
  if (navigator.vibrate) navigator.vibrate(30);
}
let knownAcks = new Set(getCalls().filter((c) => c.ack).map((c) => c.id));
function renderCallState() {
  const calls = getCalls().filter((c) => c.table === STORE.table);
  const pending = calls.some((c) => !c.ack);
  const b = $('#call-btn');
  b.classList.toggle('pending', pending);
  $('#call-label').textContent = pending ? '호출 중…' : '직원 호출';
  for (const c of calls) if (c.ack && !knownAcks.has(c.id)) { knownAcks.add(c.id); toast('직원이 호출을 확인했어요. 곧 갈게요!', 'ok'); }
}

/* ---- split bill ---- */
const split = { people: 2, unit: 100, mode: 'even' as 'even' | 'item', assign: {} as Record<string, number> };
function splitUnits() {
  const units: { id: string; name: string; price: number }[] = [];
  for (const o of myOrders()) o.lines.forEach((l, li) => { for (let q = 0; q < l.qty; q++) units.push({ id: `${o.id}-${li}-${q}`, name: l.name, price: l.unit }); });
  return units;
}
function renderSplit() {
  const total = myOrders().reduce((s, o) => s + o.total, 0);
  const n = split.people;
  $('#sp-total').textContent = won(total);
  $('#sp-people').textContent = `${n}명`;
  $<HTMLButtonElement>('#sp-minus').disabled = n <= 2;
  $<HTMLButtonElement>('#sp-plus').disabled = n >= 10;
  $$<HTMLButtonElement>('[data-mode]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mode === split.mode)));
  $('#sp-even').hidden = split.mode !== 'even';
  $('#sp-item').hidden = split.mode !== 'item';
  let lines: string[] = [];
  if (split.mode === 'even') {
    $$<HTMLInputElement>('input[name="sp-unit"]').forEach((i) => (i.checked = Number(i.value) === split.unit));
    const base = Math.floor(total / n / split.unit) * split.unit;
    const rest = total - base * n;
    $('#sp-each').textContent = won(base);
    $('#sp-rest').textContent = rest ? `대표 1명은 ${won(base + rest)}을 내면 딱 맞아요 (+${won(rest)})` : '모두 똑같이 내면 딱 맞아요';
    $('#sp-people-list').innerHTML = Array.from({ length: n }, (_, i) => `<li><span class="pav" style="--h:${(i * 47) % 360}">${i + 1}</span>${i === 0 && rest ? '대표' : `${i + 1}번`}<b>${won(i === 0 ? base + rest : base)}</b></li>`).join('');
    lines = Array.from({ length: n }, (_, i) => `${i + 1}번: ${won(i === 0 ? base + rest : base)}`);
  } else {
    const units = splitUnits();
    for (const u of units) if (split.assign[u.id] === undefined || split.assign[u.id] > n) split.assign[u.id] = 0; // 0 = shared
    const sums = Array(n).fill(0) as number[];
    let shared = 0;
    for (const u of units) { const a = split.assign[u.id]; if (a === 0) shared += u.price; else sums[a - 1] += u.price; }
    const share = Math.floor(shared / n / 10) * 10;
    const rest = shared - share * n;
    const final = sums.map((s, i) => s + share + (i === 0 ? rest : 0));
    $('#sp-units').innerHTML = units.map((u) => {
      const a = split.assign[u.id];
      return `<li><span>${esc(u.name)}<small>${won(u.price)}</small></span>
        <button type="button" class="who ${a ? '' : 'shared'}" data-unit="${u.id}" style="--h:${a ? ((a - 1) * 47) % 360 : 0}" aria-label="${esc(u.name)}: ${a ? `${a}번이 계산` : '같이 나눔'}. 눌러서 바꾸기">${a ? `${a}번` : '같이'}</button></li>`;
    }).join('');
    $('#sp-item-sum').innerHTML = final.map((v, i) => `<li><span class="pav" style="--h:${(i * 47) % 360}">${i + 1}</span>${i + 1}번<b>${won(v)}</b></li>`).join('');
    $('#sp-shared').textContent = shared ? `‘같이’ 메뉴 ${won(shared)}은 ${n}명이 나눠요${rest ? ` (남는 ${won(rest)}은 1번)` : ''}` : '메뉴 옆 버튼을 눌러 누가 먹었는지 정해 주세요';
    lines = final.map((v, i) => `${i + 1}번: ${won(v)}`);
  }
  $('#sp-copy').dataset.text = `[${STORE.full} ${STORE.table}번 테이블]\n합계 ${won(total)} · ${n}명\n${lines.join('\n')}`;
}
function cycleWho(id: string) {
  const cur = split.assign[id] ?? 0;
  split.assign[id] = (cur + 1) % (split.people + 1);
  renderSplit();
  $<HTMLButtonElement>(`[data-unit="${id}"]`)?.focus();
}

/* ---- menu scroll spy ---- */
function initTabs() {
  const tabs = $$<HTMLAnchorElement>('#cat-tabs a');
  const sections = $$<HTMLElement>('.cat');
  const setActive = (id: string, scrollTab = true) => {
    tabs.forEach((t) => {
      const on = t.hash === '#' + id;
      t.classList.toggle('on', on);
      if (on) {
        t.setAttribute('aria-current', 'true');
        const ink = $('#tab-ink');
        ink.style.width = `${t.offsetWidth}px`;
        ink.style.transform = `translateX(${t.offsetLeft}px)`;
        if (scrollTab) { const bar = $('#cat-tabs'); bar.scrollTo({ left: t.offsetLeft - bar.clientWidth / 2 + t.offsetWidth / 2, behavior: reduceMotion() ? 'auto' : 'smooth' }); }
      } else t.removeAttribute('aria-current');
    });
  };
  let lock = 0;
  tabs.forEach((t) => t.addEventListener('click', (e) => {
    e.preventDefault();
    const sec = $(t.hash);
    const offset = $('.tabs-wrap').offsetHeight + 8;
    lock = Date.now();
    setActive(sec.id);
    window.scrollTo({ top: sec.getBoundingClientRect().top + window.scrollY - offset, behavior: reduceMotion() ? 'auto' : 'smooth' });
    $<HTMLElement>('h2', sec).focus({ preventScroll: true });
  }));
  const onScroll = () => {
    if (Date.now() - lock < 700) return;
    const offset = $('.tabs-wrap').offsetHeight + 24;
    let cur = sections[0].id;
    for (const s of sections) if (s.getBoundingClientRect().top - offset <= 0) cur = s.id;
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = sections[sections.length - 1].id;
    setActive(cur);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  const wrap = $('.tabs-wrap');
  new IntersectionObserver(([e]) => wrap.classList.toggle('stuck', e.intersectionRatio < 1), { threshold: [1], rootMargin: '-1px 0px 0px 0px' }).observe(wrap);
  setActive(sections[0].id, false);
  // Tab widths change once web fonts load and when the window is resized, so measure the underline again.
  const remeasure = () => { const on = tabs.find((t) => t.classList.contains('on')); if (on) setActive(on.hash.slice(1), false); };
  document.fonts?.ready.then(remeasure);
  window.addEventListener('resize', remeasure);
}

function initCustomer() {
  initTabs();
  $('#customer').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-item]');
    if (b) openItem(b.dataset.item!);
  });
  const is = $<HTMLDialogElement>('#item-sheet');
  wireSheet(is);
  $('#is-options').addEventListener('change', onOptionChange);
  $('#is-minus').addEventListener('click', () => { sheetQty = Math.max(1, sheetQty - 1); renderItemSheet(); });
  $('#is-plus').addEventListener('click', () => { sheetQty = Math.min(20, sheetQty + 1); renderItemSheet(); });
  $('#is-add').addEventListener('click', addToCart);

  const cs = $<HTMLDialogElement>('#cart-sheet');
  wireSheet(cs);
  $('#cart-bar').addEventListener('click', () => { renderCart(); openSheet(cs); });
  $('#cart-list').addEventListener('click', onCartClick);
  $('#cart-submit').addEventListener('click', submitOrder);
  $('#note').addEventListener('input', updateNoteCount);

  const ss = $<HTMLDialogElement>('#status-sheet');
  wireSheet(ss);
  $('#orders-btn').addEventListener('click', () => openStatus());
  $('#auto-toggle').addEventListener('change', (e) => { save(K.auto, (e.target as HTMLInputElement).checked); });
  $('#more-menu').addEventListener('click', () => closeSheet(ss));

  const call = $<HTMLDialogElement>('#call-sheet');
  wireSheet(call);
  $('#call-btn').addEventListener('click', () => openSheet(call));
  $('#call-submit').addEventListener('click', submitCall);

  const sp = $<HTMLDialogElement>('#split-sheet');
  wireSheet(sp);
  $('#open-split').addEventListener('click', () => { renderSplit(); openSheet(sp); });
  $('#sp-minus').addEventListener('click', () => { split.people = Math.max(2, split.people - 1); renderSplit(); });
  $('#sp-plus').addEventListener('click', () => { split.people = Math.min(10, split.people + 1); renderSplit(); });
  $$<HTMLButtonElement>('[data-mode]').forEach((b) => b.addEventListener('click', () => { split.mode = b.dataset.mode as 'even' | 'item'; renderSplit(); }));
  $$<HTMLInputElement>('input[name="sp-unit"]').forEach((i) => i.addEventListener('change', () => { split.unit = Number(i.value); renderSplit(); }));
  $('#sp-units').addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLButtonElement>('[data-unit]'); if (b) cycleWho(b.dataset.unit!); });
  $('#sp-copy').addEventListener('click', async (e) => {
    const text = (e.currentTarget as HTMLElement).dataset.text ?? '';
    try { await navigator.clipboard.writeText(text); toast('정산 내용을 복사했어요. 단톡방에 붙여 넣어 보세요!', 'ok'); }
    catch { toast('복사할 수 없는 환경이에요.'); }
  });

  renderCartBar();
  renderCustomerOrders();
  renderCallState();
}
function updateNoteCount() { $('#note-count').textContent = `${$<HTMLTextAreaElement>('#note').value.length}/80`; }

/* ======================================================================
   KITCHEN VIEW
   ====================================================================== */
let kitchenTab: 'received' | 'cooking' | 'done' = 'received';
let knownOrderIds = new Set<string>();
let audioCtx: AudioContext | null = null;
function beep() {
  if (!load<boolean>(K.sound, false)) return;
  try {
    audioCtx ??= new AudioContext();
    const t = audioCtx.currentTime;
    for (const [i, f] of [880, 1320].entries()) {
      const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
      o.frequency.value = f; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, t + i * 0.16); g.gain.exponentialRampToValueAtTime(0.2, t + i * 0.16 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.16 + 0.15);
      o.connect(g).connect(audioCtx.destination); o.start(t + i * 0.16); o.stop(t + i * 0.16 + 0.16);
    }
  } catch { /* audio not available */ }
}
function seedKitchen() {
  if (getOrders().some((o) => o.seeded)) return;
  const now = Date.now();
  const mk = (table: number, no: number, mins: number, status: Status, items: [string, number, Sel][], note = ''): Order => {
    const lines: Line[] = items.map(([id, qty, sel]) => { const it = byId(id); const full = { ...defaultSel(it), ...sel }; return { key: lineKey(id, full), itemId: id, name: it.name, opts: optLabels(it, full), unit: unitPrice(it, full), qty, sel: full }; });
    const created = now - mins * 60_000;
    return { id: uid(), no, table, lines, note, total: lines.reduce((s, l) => s + l.unit * l.qty, 0), status, createdAt: created, times: { received: created, ...(status !== 'received' ? { cooking: created + 60_000 } : {}) }, seeded: true };
  };
  const seeded = [
    mk(12, 21, 9, 'cooking', [['brunch-plate', 1, { egg: 'sunny' }], ['americano', 2, { temp: 'ice', ice: 'less' }]], '포크 하나 더 주세요'),
    mk(3, 22, 3, 'received', [['souffle', 1, { syrup: 'berry' }], ['matcha-latte', 1, { temp: 'hot', sweet: '30' }]]),
    mk(5, 23, 1, 'received', [['basque', 2, {}], ['grapefruit-ade', 1, { size: 'l' }]], '생일이라 초 하나 꽂아 주세요'),
  ];
  setOrders([...seeded, ...getOrders()]);
  if (load<number>(K.counter, 0) < 23) save(K.counter, 23);
}
function advance(id: string) {
  const orders = getOrders();
  const o = orders.find((x) => x.id === id);
  if (!o) return;
  const next: Record<Status, Status> = { received: 'cooking', cooking: 'done', done: 'served', served: 'served' };
  o.status = next[o.status];
  o.times[o.status] = Date.now();
  setOrders(orders);
  renderKitchen();
}
function renderKitchen() {
  const orders = getOrders();
  const calls = getCalls().filter((c) => !c.ack);
  const by = (s: Status) => orders.filter((o) => o.status === s).sort((a, b) => a.createdAt - b.createdAt);
  const cols: { s: 'received' | 'cooking' | 'done'; title: string; btn: string }[] = [
    { s: 'received', title: '신규 주문', btn: '조리 시작' },
    { s: 'cooking', title: '조리 중', btn: '조리 완료' },
    { s: 'done', title: '완료 · 서빙 대기', btn: '서빙 완료' },
  ];
  const fresh = orders.filter((o) => !knownOrderIds.has(o.id));
  const firstRender = knownOrderIds.size === 0;
  knownOrderIds = new Set(orders.map((o) => o.id));
  if (!firstRender && fresh.some((o) => o.status === 'received')) { beep(); document.title = `[새 주문] ${STORE.name} 주방`; setTimeout(() => (document.title = `${STORE.name} 주방 화면 · Demo`), 4000); }

  $('#k-counts').innerHTML = cols.map((c) => `<span class="kc kc-${c.s}">${c.title.split(' ')[0]} <b>${by(c.s).length}</b></span>`).join('') + `<span class="kc">서빙 완료 <b>${by('served').length}</b></span>`;
  $('#k-tabs').innerHTML = cols.map((c) => `<button type="button" role="tab" aria-selected="${kitchenTab === c.s}" data-ktab="${c.s}">${c.title.split(' ')[0]} <b>${by(c.s).length}</b></button>`).join('');
  $('#k-calls').innerHTML = calls.map((c) => `<div class="kcall" data-call="${c.id}">
      <span class="kcall-bell" aria-hidden="true">${BELL}</span>
      <span class="kcall-main"><b>${c.table}번 테이블 직원 호출</b><span>${esc(c.items.join(', '))} · <time data-since="${c.at}">${ago(c.at)}</time> 전</span></span>
      <button type="button" class="kbtn" data-ack="${c.id}">확인</button></div>`).join('');
  $('#k-board').innerHTML = cols.map((c) => {
    const list = by(c.s);
    return `<section class="kcol kcol-${c.s} ${kitchenTab === c.s ? 'cur' : ''}" aria-label="${c.title} ${list.length}건">
      <h2>${c.title}<span>${list.length}</span></h2>
      ${list.length ? list.map((o) => {
        const since = o.times[o.status] ?? o.createdAt;
        const late = c.s !== 'done' && Date.now() - o.createdAt > 10 * 60_000;
        return `<article class="tk ${fresh.some((f) => f.id === o.id) && !firstRender ? 'new' : ''} ${late ? 'late' : ''} ${o.table === STORE.table ? 'mine' : ''}">
          <header><span class="tk-table">${o.table}<small>번</small></span><span class="tk-no">#${pad(o.no)}<small>${hhmm(o.createdAt)} 주문</small></span><span class="tk-age"><time data-since="${o.createdAt}">${ago(o.createdAt)}</time></span></header>
          <ul>${o.lines.map((l) => `<li><b>${l.qty}</b><span>${esc(l.name)}${l.opts.length ? `<small>${esc(l.opts.map((s) => s.replace(/\(\+[\d,]+\)/, '')).join(' · '))}</small>` : ''}</span></li>`).join('')}</ul>
          ${o.note ? `<p class="tk-note">${esc(o.note)}</p>` : ''}
          <footer><span>${STATUS_LABEL[o.status]} · <time data-since="${since}">${ago(since)}</time></span><button type="button" class="kbtn ${c.s}" data-adv="${o.id}">${c.btn}</button></footer>
        </article>`;
      }).join('') : `<p class="k-empty">${c.s === 'received' ? '새 주문을 기다리는 중이에요' : '비어 있어요'}</p>`}
    </section>`;
  }).join('');
  $<HTMLInputElement>('#k-auto').checked = autoOn();
  $<HTMLInputElement>('#k-sound').checked = load<boolean>(K.sound, false);
}
const BELL = '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function initKitchen() {
  $('#k-board').addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLButtonElement>('[data-adv]'); if (b) advance(b.dataset.adv!); });
  $('#k-calls').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-ack]');
    if (!b) return;
    const calls = getCalls(); const c = calls.find((x) => x.id === b.dataset.ack); if (c) c.ack = Date.now();
    setCalls(calls); renderKitchen();
  });
  $('#k-tabs').addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLButtonElement>('[data-ktab]'); if (b) { kitchenTab = b.dataset.ktab as typeof kitchenTab; renderKitchen(); } });
  $('#k-auto').addEventListener('change', (e) => save(K.auto, (e.target as HTMLInputElement).checked));
  $('#k-sound').addEventListener('change', (e) => { const on = (e.target as HTMLInputElement).checked; save(K.sound, on); if (on) { audioCtx ??= new AudioContext(); audioCtx.resume(); beep(); } });
  $('#k-reset').addEventListener('click', () => {
    if (!confirm('데모 주문과 호출 기록을 모두 지울까요?')) return;
    for (const k of [K.orders, K.calls, K.counter, K.cart]) localStorage.removeItem(k);
    cart = [];
    knownOrderIds = new Set();
    seedKitchen();
    renderKitchen();
    toast('데모 데이터를 처음 상태로 되돌렸어요');
  });
}

/* ======================================================================
   SHARED: auto-advance ticker, sync, routing
   ====================================================================== */
function tick() {
  // demo automation: without anyone at the kitchen screen, table 7's orders move on by themselves
  if (autoOn()) {
    const orders = getOrders();
    let changed = false;
    const now = Date.now();
    for (const o of orders) {
      if (o.table !== STORE.table) continue;
      if (o.status === 'received' && now - (o.times.received ?? o.createdAt) > AUTO_COOK_AFTER) { o.status = 'cooking'; o.times.cooking = now; changed = true; }
      else if (o.status === 'cooking' && now - (o.times.cooking ?? now) > AUTO_DONE_AFTER) { o.status = 'done'; o.times.done = now; changed = true; }
    }
    if (changed) { setOrders(orders); onData(true); }
    const calls = getCalls();
    let cc = false;
    for (const c of calls) if (!c.ack && c.table === STORE.table && now - c.at > AUTO_ACK_AFTER) { c.ack = now; cc = true; }
    if (cc) { setCalls(calls); onData(true); }
  }
  // refresh relative times
  for (const t of $$<HTMLTimeElement>('time[data-since]')) t.textContent = ago(Number(t.dataset.since));
  const clock = $('#k-clock');
  if (clock) clock.textContent = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
let lastStatuses = new Map(myOrders().map((o) => [o.id, o.status]));
function onData(_local = false) {
  if (view === 'kitchen') { renderKitchen(); return; }
  // customer: notify when an order changes state
  for (const o of myOrders()) {
    const prev = lastStatuses.get(o.id);
    if (prev && prev !== o.status) {
      if (o.status === 'cooking') toast(`주문 #${pad(o.no)} 조리를 시작했어요`);
      if (o.status === 'done') { toast(`주문 #${pad(o.no)} 메뉴가 준비됐어요!`, 'ok'); if (navigator.vibrate) navigator.vibrate([60, 40, 60]); }
    }
  }
  lastStatuses = new Map(myOrders().map((o) => [o.id, o.status]));
  renderCustomerOrders();
  renderCallState();
  if ($<HTMLDialogElement>('#status-sheet').open) renderStatus();
  if ($<HTMLDialogElement>('#split-sheet').open) renderSplit();
}

let view: 'customer' | 'kitchen' = 'customer';
function route() {
  view = location.hash === '#kitchen' ? 'kitchen' : 'customer';
  const k = view === 'kitchen';
  document.documentElement.dataset.view = view;
  $('#customer').hidden = k;
  $('#kitchen').hidden = !k;
  $<HTMLElement>('#customer').inert = k;
  document.title = k ? `${STORE.name} 주방 화면 · Demo` : `${STORE.full} · ${STORE.table}번 테이블 · Demo`;
  if (k) {
    $$<HTMLDialogElement>('dialog[open]').forEach((d) => { d.classList.remove('in'); d.close(); });
    document.documentElement.classList.remove('sheet-open');
    seedKitchen();
    renderKitchen();
    $('#k-title').focus({ preventScroll: true });
  } else {
    onData();
  }
  window.scrollTo(0, 0);
}

export function initTableOrder() {
  initCustomer();
  initKitchen();
  window.addEventListener('storage', (e) => {
    if (!e.key || !e.key.startsWith(NS)) return;
    if (e.key === K.cart) { cart = load<Line[]>(K.cart, []); renderCartBar(); return; }
    onData();
  });
  window.addEventListener('hashchange', route);
  route();
  setInterval(tick, 1000);
}
