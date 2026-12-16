import { PROFILES, INTERESTS, VALUES, RHYTHM, OPEN_HEARTED, genderLabel, type Profile } from './data';
import { compatibility, LIKE_BACK_THRESHOLD, type Me, type Score } from './score';
import { avatarSVG } from './avatar';
import { ic } from './icons';

// ================= store (localStorage only) =================
const KEY = 'gyeol-demo-v1';
type Decision = 'like' | 'pass' | 'super';
interface Msg { from: 'me' | 'them' | 'sys'; text: string; at: number }
interface Store {
  onboarded: boolean;
  me: Me;
  decisions: Record<string, Decision>;
  order: string[];
  matches: { id: string; at: number; read: boolean }[];
  chats: Record<string, Msg[]>;
  replyIdx: Record<string, number>;
  blocked: string[];
  reports: { id: string; reason: string; at: number }[];
  hidden: boolean;
  contactGuard: boolean;
}

const fresh = (): Store => ({
  onboarded: false,
  me: { nick: '', interests: [], values: [], rhythm: [3, 3, 3], show: 'all', ageMin: 25, ageMax: 40, maxKm: 20 },
  decisions: {},
  order: [],
  matches: [],
  chats: {},
  replyIdx: {},
  blocked: [],
  reports: [],
  hidden: false,
  contactGuard: true,
});

function load(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...JSON.parse(raw) };
  } catch { /* storage unavailable or corrupt: start fresh */ }
  return fresh();
}
let S = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode: keep in memory */ }
}

// ================= helpers =================
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const byId = (id: string) => PROFILES.find((p) => p.id === id)!;
const scoreOf = (p: Profile): Score => compatibility(S.me, p);
const nick = () => S.me.nick.trim() || '회원';
const avatar = (p: Profile, size: 'card' | 'thumb' = 'thumb') => avatarSVG(p.id, p.name, p.hue, { size });
function meAvatar() {
  return avatarSVG('me-' + nick(), nick(), [8, 340], { size: 'thumb' });
}
function timeLabel(t: number) {
  const d = new Date(t);
  return `${d.getHours() < 12 ? '오전' : '오후'} ${((d.getHours() + 11) % 12) + 1}:${String(d.getMinutes()).padStart(2, '0')}`;
}

let root: HTMLElement;
let viewEl: HTMLElement;
let live: HTMLElement;
const cur = () => (viewEl.lastElementChild as HTMLElement) ?? viewEl;
function announce(msg: string) {
  live.textContent = '';
  requestAnimationFrame(() => (live.textContent = msg));
}
function toast(msg: string) {
  const t = root.querySelector<HTMLElement>('#toast')!;
  t.textContent = msg;
  t.classList.remove('show');
  void t.offsetWidth;
  t.classList.add('show');
  clearTimeout((t as any)._h);
  (t as any)._h = setTimeout(() => t.classList.remove('show'), 2600);
}

// ================= routing =================
type View =
  | { name: 'welcome' }
  | { name: 'ob'; step: 1 | 2 | 3 }
  | { name: 'loading' }
  | { name: 'deck' }
  | { name: 'matches' }
  | { name: 'chat'; id: string }
  | { name: 'settings' };
let view: View = S.onboarded ? { name: 'deck' } : { name: 'welcome' };
let dir: 1 | -1 = 1;

function go(v: View, d: 1 | -1 = 1) {
  closeSheet(true);
  view = v;
  dir = d;
  render();
}

function render() {
  const tabs = ['deck', 'matches', 'settings'].includes(view.name);
  root.querySelector<HTMLElement>('.tabbar')!.hidden = !tabs;
  root.classList.toggle('has-tabs', tabs);
  const html =
    view.name === 'welcome' ? vWelcome()
    : view.name === 'ob' ? vOnboarding(view.step)
    : view.name === 'loading' ? vLoading()
    : view.name === 'deck' ? vDeck()
    : view.name === 'matches' ? vMatches()
    : view.name === 'chat' ? vChat(view.id)
    : vSettings();
  const next = document.createElement('div');
  next.className = 'v';
  next.innerHTML = html;
  const prev = viewEl.firstElementChild as HTMLElement | null;
  viewEl.append(next);
  if (prev && !reduceMotion()) {
    next.classList.add(dir > 0 ? 'in-r' : 'in-l');
    prev.classList.add(dir > 0 ? 'out-l' : 'out-r');
    setTimeout(() => prev.remove(), 320);
  } else prev?.remove();
  updateTabs();
  afterRender();
  const h = next.querySelector<HTMLElement>('[data-focus]');
  if (h && prev) h.focus({ preventScroll: true });
}

function updateTabs() {
  root.querySelectorAll<HTMLButtonElement>('.tabbar button').forEach((b) => {
    const on = b.dataset.go === view.name || (view.name === 'chat' && b.dataset.go === 'matches');
    b.setAttribute('aria-current', on ? 'page' : 'false');
  });
  const unread = S.matches.filter((m) => !m.read && !S.blocked.includes(m.id)).length;
  const badge = root.querySelector<HTMLElement>('#tab-badge')!;
  badge.hidden = !unread;
  badge.textContent = String(unread);
}

// ================= views =================
function vWelcome() {
  return `
  <section class="welcome">
    <div class="wl-art" aria-hidden="true">
      <span class="orb o1"></span><span class="orb o2"></span><span class="orb o3"></span>
      <div class="wl-logo">결</div>
    </div>
    <h1 tabindex="-1" data-focus>결이 맞는 사람을,<br>천천히.</h1>
    <p class="wl-sub">사진보다 취향과 생활 리듬으로 먼저 만나는 매칭 앱, <b>결</b>의 프로토타입입니다.</p>
    <ul class="wl-points">
      <li>${ic('spark')}<span>궁합 점수가 <b>어떻게 계산됐는지</b> 언제든 펼쳐 볼 수 있어요</span></li>
      <li>${ic('shield')}<span>차단·신고·프로필 숨기기를 <b>두 번의 탭</b>으로</span></li>
      <li>${ic('lock')}<span>연락처를 보내기 전에 한 번 더 물어봐요</span></li>
    </ul>
    <div class="grow"></div>
    <button class="btn primary big" data-act="start">시작하기</button>
    <p class="demo-note">${ic('info')}<span>데모입니다. 등장하는 사람은 모두 가상 인물이고, 입력한 내용은 이 브라우저의 localStorage에만 저장되며 어디로도 전송되지 않아요.</span></p>
  </section>`;
}

function progress(step: number) {
  return `<div class="ob-top">
    <button class="icon-btn" data-act="ob-back" aria-label="이전">${ic('back')}</button>
    <div class="prog" role="progressbar" aria-valuemin="1" aria-valuemax="3" aria-valuenow="${step}" aria-label="3단계 중 ${step}단계"><span style="width:${(step / 3) * 100}%"></span></div>
    <span class="prog-n">${step}/3</span>
  </div>`;
}

function chip(label: string, on: boolean, group: string) {
  return `<button type="button" class="chip${on ? ' on' : ''}" data-act="toggle" data-group="${group}" data-val="${esc(label)}" aria-pressed="${on}">${on ? ic('check') : ''}${esc(label)}</button>`;
}

function vOnboarding(step: 1 | 2 | 3) {
  const me = S.me;
  if (step === 1) {
    const n = me.interests.length;
    return `<section class="ob">
      ${progress(1)}
      <h1 tabindex="-1" data-focus>무엇을 좋아하세요?</h1>
      <p class="ob-sub">관심사를 3개 이상 골라 주세요. 겹치는 관심사가 궁합 점수의 35%를 차지해요.</p>
      <label class="field"><span>부를 이름 (선택)</span><input id="nick" type="text" maxlength="10" autocomplete="off" placeholder="예: 하늘" value="${esc(me.nick)}"></label>
      <div class="chips" role="group" aria-label="관심사">${INTERESTS.map((i) => chip(i, me.interests.includes(i), 'interests')).join('')}</div>
      <div class="ob-foot"><span class="count" aria-live="polite">${n}개 선택${n > 8 ? ' · 8개까지 고를 수 있어요' : ''}</span>
        <button class="btn primary" data-act="ob-next" ${n < 3 ? 'disabled' : ''}>다음</button></div>
    </section>`;
  }
  if (step === 2) {
    return `<section class="ob">
      ${progress(2)}
      <h1 tabindex="-1" data-focus>나에게 중요한 것</h1>
      <p class="ob-sub">가장 중요하게 여기는 가치를 3개까지 골라 주세요.</p>
      <div class="chips" role="group" aria-label="가치">${VALUES.map((v) => chip(v, me.values.includes(v), 'values')).join('')}</div>
      <h2 class="ob-h2">생활 리듬</h2>
      <div class="sliders">
      ${RHYTHM.map((r, k) => `
        <div class="slider">
          <label for="rh-${k}">${r.label}</label>
          <input id="rh-${k}" type="range" min="1" max="5" step="1" value="${me.rhythm[k]}" data-rh="${k}" aria-valuetext="${rhythmText(k, me.rhythm[k])}">
          <div class="ends"><span>${r.lo}</span><span>${r.hi}</span></div>
        </div>`).join('')}
      </div>
      <div class="ob-foot"><span class="count">${me.values.length}/3 선택</span>
        <button class="btn primary" data-act="ob-next" ${me.values.length < 1 ? 'disabled' : ''}>다음</button></div>
    </section>`;
  }
  return `<section class="ob">
    ${progress(3)}
    <h1 tabindex="-1" data-focus>어떤 분을 만나고 싶나요?</h1>
    <p class="ob-sub">언제든 설정에서 바꿀 수 있어요.</p>
    <fieldset class="seg"><legend>추천받을 사람</legend>
      ${(['all', 'f', 'm'] as const).map((v) => `<label><input type="radio" name="show" value="${v}" ${me.show === v ? 'checked' : ''}><span>${v === 'all' ? '모두' : v === 'f' ? '여성' : '남성'}</span></label>`).join('')}
    </fieldset>
    <div class="slider">
      <div class="lbl-row"><label for="age-min">나이</label><output id="age-out">${me.ageMin}~${me.ageMax}세</output></div>
      <div class="dual">
        <input id="age-min" type="range" min="20" max="60" value="${me.ageMin}" data-age="min" aria-label="최소 나이">
        <input id="age-max" type="range" min="20" max="60" value="${me.ageMax}" data-age="max" aria-label="최대 나이">
      </div>
    </div>
    <div class="slider">
      <div class="lbl-row"><label for="km">거리</label><output id="km-out">${me.maxKm}km 이내</output></div>
      <input id="km" type="range" min="2" max="100" value="${me.maxKm}" data-km>
    </div>
    <div class="ob-foot"><span class="count"></span><button class="btn primary" data-act="ob-finish">추천 받기</button></div>
  </section>`;
}
function rhythmText(k: number, v: number) {
  const r = RHYTHM[k];
  return v === 3 ? '중간' : v < 3 ? `${r.lo} 쪽 ${3 - v}칸` : `${r.hi} 쪽 ${v - 3}칸`;
}

function vLoading() {
  const n = candidates().length;
  return `<section class="loading" aria-live="polite">
    <div class="pulse" aria-hidden="true"><span></span><span></span><span></span><b>결</b></div>
    <h1 tabindex="-1" data-focus>${n}명과의 궁합을 계산하고 있어요</h1>
    <p>관심사 · 가치 · 생활 리듬 · 거리 · 나이</p>
  </section>`;
}

function candidates() {
  return PROFILES.filter(
    (p) => !S.blocked.includes(p.id) && !S.decisions[p.id] && (S.me.show === 'all' || p.gender === S.me.show),
  ).sort((a, b) => scoreOf(b).total - scoreOf(a).total);
}

function vDeck() {
  const list = candidates();
  return `<section class="deck-view">
    <header class="topbar">
      <span class="logo-s" aria-hidden="true">결</span>
      <h1 tabindex="-1" data-focus class="tb-title">오늘의 추천 <span class="muted">${list.length}명</span></h1>
      <button class="icon-btn" data-act="edit-prefs" aria-label="취향 다시 설정">${ic('sliders')}</button>
    </header>
    ${S.hidden ? `<button class="banner" data-go="settings">${ic('eyeOff')}<span>프로필이 숨겨져 있어요. 새로운 사람에게 내 프로필이 보이지 않아요.</span></button>` : ''}
    <div class="deck" id="deck" tabindex="0" aria-label="추천 카드. 왼쪽 화살표는 넘기기, 오른쪽 화살표는 좋아요, 위쪽 화살표는 슈퍼 좋아요">
      ${list.length ? list.slice(0, 3).map((p, i) => cardHTML(p, i)).reverse().join('') : deckEmpty()}
    </div>
    <div class="actions" ${list.length ? '' : 'hidden'}>
      <button class="act undo" data-act="undo" aria-label="방금 넘긴 사람 되돌리기" ${lastPass() ? '' : 'disabled'}>${ic('undo')}</button>
      <button class="act nope" data-act="pass" aria-label="넘기기">${ic('x')}</button>
      <button class="act super" data-act="super" aria-label="슈퍼 좋아요">${ic('star')}</button>
      <button class="act like" data-act="like" aria-label="좋아요">${ic('heart')}</button>
    </div>
  </section>`;
}
function lastPass() {
  const id = S.order[S.order.length - 1];
  return id && S.decisions[id] === 'pass' ? id : null;
}

function cardHTML(p: Profile, depth: number) {
  const sc = scoreOf(p);
  return `<article class="card" data-id="${p.id}" style="--d:${depth}" ${depth ? 'aria-hidden="true"' : ''} aria-label="${esc(`${p.name}, ${p.age}세, ${p.job}, 궁합 ${sc.total}점`)}">
    <div class="card-art">${avatar(p, 'card')}</div>
    <div class="stamp like" aria-hidden="true">좋아요</div>
    <div class="stamp nope" aria-hidden="true">넘기기</div>
    <div class="stamp super" aria-hidden="true">슈퍼 좋아요</div>
    <button class="score" data-act="why" data-id="${p.id}" ${depth ? 'tabindex="-1"' : ''}>
      <span class="ring" style="--p:${sc.total}"><b>${sc.total}</b></span><span class="score-t">궁합<small>왜 이 점수?</small></span>
    </button>
    <div class="card-info">
      <h2>${esc(p.name)} <span class="age">${p.age}</span></h2>
      <p class="meta">${esc(p.job)} · ${ic('pin')}${esc(p.area)} ${p.km}km</p>
      <p class="bio">${esc(p.bio)}</p>
      <ul class="tags">${p.interests.map((i) => `<li class="${sc.sharedInterests.includes(i) ? 'shared' : ''}">${esc(i)}</li>`).join('')}</ul>
      <button class="more" data-act="profile" data-id="${p.id}" ${depth ? 'tabindex="-1"' : ''}>프로필 자세히 보기</button>
    </div>
  </article>`;
}

function deckEmpty() {
  const passes = Object.values(S.decisions).filter((d) => d === 'pass').length;
  return `<div class="empty">
    <div class="empty-art" aria-hidden="true">${ic('cards')}</div>
    <h2>오늘의 추천을 모두 봤어요</h2>
    <p>천천히 알아가는 게 결의 방식이에요. 매치된 사람과 대화를 이어가 보세요.</p>
    <div class="empty-btns">
      <button class="btn primary" data-go="matches">매치 보러 가기</button>
      ${passes ? `<button class="btn ghost" data-act="replay">넘긴 ${passes}명 다시 보기</button>` : ''}
      <button class="btn ghost" data-act="edit-prefs">취향 바꿔 보기</button>
    </div>
  </div>`;
}

function vMatches() {
  const ms = S.matches.filter((m) => !S.blocked.includes(m.id));
  const fresh = ms.filter((m) => !(S.chats[m.id] || []).some((x) => x.from !== 'sys'));
  const talks = ms
    .filter((m) => (S.chats[m.id] || []).some((x) => x.from !== 'sys'))
    .sort((a, b) => lastAt(b.id) - lastAt(a.id));
  return `<section class="matches">
    <header class="topbar"><span class="logo-s" aria-hidden="true">결</span><h1 tabindex="-1" data-focus class="tb-title">매치 <span class="muted">${ms.length}</span></h1><span class="tb-sp"></span></header>
    ${!ms.length ? `<div class="empty"><div class="empty-art" aria-hidden="true">${ic('heart')}</div><h2>아직 매치가 없어요</h2><p>추천 카드에서 마음에 드는 사람에게 좋아요를 보내 보세요. 상대도 좋아하면 여기에 나타나요.</p><button class="btn primary" data-go="deck">추천 보러 가기</button></div>` : ''}
    ${fresh.length ? `<h2 class="sec-t">새로운 매치</h2><div class="new-row">${fresh.map((m) => { const p = byId(m.id); return `<button class="new-m" data-act="open-chat" data-id="${p.id}"><span class="av${m.read ? '' : ' unread'}">${avatar(p)}</span><span>${esc(p.name)}</span></button>`; }).join('')}</div>` : ''}
    ${talks.length ? `<h2 class="sec-t">대화</h2><ul class="convos">${talks.map((m) => {
      const p = byId(m.id);
      const msgs = (S.chats[p.id] || []).filter((x) => x.from !== 'sys');
      const last = msgs[msgs.length - 1];
      return `<li><button class="convo" data-act="open-chat" data-id="${p.id}"><span class="av">${avatar(p)}</span><span class="c-body"><b>${esc(p.name)}</b><span class="c-last">${last.from === 'me' ? '나: ' : ''}${esc(last.text)}</span></span><span class="c-time">${timeLabel(last.at)}</span>${!m.read ? '<span class="dot" aria-label="읽지 않음"></span>' : ''}</button></li>`;
    }).join('')}</ul>` : ''}
  </section>`;
}
const lastAt = (id: string) => { const c = S.chats[id] || []; return c.length ? c[c.length - 1].at : 0; };

function vChat(id: string) {
  const p = byId(id);
  const sc = scoreOf(p);
  const msgs = S.chats[id] || [];
  const mine = msgs.some((m) => m.from === 'me');
  const icebreakers = [
    ...sc.sharedInterests.slice(0, 2).map((i) => `${i} 좋아하신다고 해서 반가웠어요! 요즘도 자주 하세요?`),
    `"${p.prompts[0][1]}" 이야기 더 듣고 싶어요`,
    '안녕하세요, 프로필 보고 인사드려요 :)',
  ];
  return `<section class="chat">
    <header class="chat-top">
      <button class="icon-btn" data-act="back-matches" aria-label="매치 목록으로">${ic('back')}</button>
      <button class="chat-who" data-act="profile" data-id="${p.id}"><span class="av sm">${avatar(p)}</span><span><b tabindex="-1" data-focus>${esc(p.name)}</b><small>궁합 ${sc.total} · ${esc(p.area)}</small></span></button>
      <button class="icon-btn" data-act="chat-menu" data-id="${p.id}" aria-label="더보기: 차단, 신고">${ic('more')}</button>
    </header>
    <div class="msgs" id="msgs" role="log" aria-live="polite" aria-label="${esc(p.name)}님과의 대화">
      ${msgs.map((m) => msgHTML(m, p)).join('')}
    </div>
    ${mine ? '' : `<div class="ice" role="group" aria-label="대화 시작 문장 추천">${icebreakers.map((t) => `<button class="chip sm" data-act="ice" data-text="${esc(t)}">${esc(t)}</button>`).join('')}</div>`}
    <div class="guard" id="guard" hidden></div>
    <form class="composer" id="composer" autocomplete="off">
      <label class="sr" for="msg-in">메시지</label>
      <input id="msg-in" type="text" placeholder="메시지 보내기" maxlength="300" enterkeyhint="send">
      <button class="send" type="submit" aria-label="보내기">${ic('send')}</button>
    </form>
  </section>`;
}
function msgHTML(m: Msg, p: Profile) {
  if (m.from === 'sys') return `<p class="sys">${esc(m.text)}</p>`;
  return `<div class="msg ${m.from}">${m.from === 'them' ? `<span class="av xs">${avatar(p)}</span>` : ''}<p>${esc(m.text)}</p><time>${timeLabel(m.at)}</time></div>`;
}

function vSettings() {
  const me = S.me;
  const blocked = S.blocked.map(byId);
  return `<section class="settings">
    <header class="topbar"><span class="logo-s" aria-hidden="true">결</span><h1 tabindex="-1" data-focus class="tb-title">설정</h1><span class="tb-sp"></span></header>
    <div class="me-card">
      <span class="av lg">${meAvatar()}</span>
      <div><b>${esc(nick())}</b><p>${me.interests.slice(0, 4).map(esc).join(' · ')}${me.interests.length > 4 ? ` 외 ${me.interests.length - 4}개` : ''}</p>
      <p class="muted">${me.show === 'all' ? '모두' : me.show === 'f' ? '여성' : '남성'} · ${me.ageMin}~${me.ageMax}세 · ${me.maxKm}km 이내</p></div>
      <button class="btn ghost sm" data-act="edit-prefs">수정</button>
    </div>

    <h2 class="sec-t">${ic('shield')}안전과 개인정보</h2>
    <div class="group">
      <div class="row">
        <div><b id="hide-l">프로필 숨기기</b><p id="hide-d">켜면 새로운 사람의 추천에 내가 나타나지 않아요. 이미 매치된 대화는 그대로예요.</p></div>
        <button class="switch" role="switch" aria-checked="${S.hidden}" aria-labelledby="hide-l" aria-describedby="hide-d" data-act="toggle-hidden"><span></span></button>
      </div>
      <div class="row">
        <div><b id="guard-l">연락처 보내기 전 확인</b><p id="guard-d">전화번호·메신저 아이디·계좌번호처럼 보이는 내용을 보내기 전에 한 번 더 물어봐요.</p></div>
        <button class="switch" role="switch" aria-checked="${S.contactGuard}" aria-labelledby="guard-l" aria-describedby="guard-d" data-act="toggle-guard"><span></span></button>
      </div>
      <div class="row col">
        <b>차단한 사람 <span class="muted">${blocked.length}</span></b>
        ${blocked.length ? `<ul class="blocked">${blocked.map((p) => `<li><span class="av xs">${avatar(p)}</span>${esc(p.name)}<button class="btn ghost sm" data-act="unblock" data-id="${p.id}">차단 해제</button></li>`).join('')}</ul>` : '<p>차단한 사람이 없어요. 프로필이나 대화방의 더보기 메뉴에서 차단할 수 있어요.</p>'}
      </div>
      ${S.reports.length ? `<div class="row col"><b>신고 내역</b><ul class="reports">${S.reports.map((r) => `<li>${esc(byId(r.id).name)} · ${esc(r.reason)} <span class="muted">· 데모라 실제로 전송되지 않음</span></li>`).join('')}</ul></div>` : ''}
    </div>

    <h2 class="sec-t">${ic('info')}처음 만날 때</h2>
    <div class="group tips">
      <details><summary>만나기 전에 영상 통화로 먼저 인사해요</summary><p>프로필과 같은 사람인지 확인하고, 서로 편안한지 가늠할 수 있어요.</p></details>
      <details><summary>첫 만남은 사람이 많은 공공장소에서</summary><p>집이나 외진 곳보다 카페·전시장처럼 열린 곳이 좋아요. 귀가 수단도 미리 정해 두세요.</p></details>
      <details><summary>친구에게 일정과 장소를 알려 두세요</summary><p>누구를 어디서 언제 만나는지 한 사람에게라도 공유해 두면 든든해요.</p></details>
      <details><summary>돈 이야기가 나오면 멈추세요</summary><p>투자 권유, 급한 송금 부탁은 사기일 가능성이 높아요. 바로 신고해 주세요.</p></details>
    </div>

    <h2 class="sec-t">${ic('lock')}이 데모의 데이터</h2>
    <div class="group">
      <div class="row col"><p>입력한 관심사, 좋아요, 대화는 모두 이 브라우저의 localStorage에만 저장돼요. 서버가 없고, 어떤 데이터도 외부로 나가지 않아요. 상대방의 답장과 반응은 미리 정해 둔 규칙으로 흉내 낸 것이에요(궁합 ${LIKE_BACK_THRESHOLD}점 이상이거나 일부 프로필이면 좋아요에 응답).</p>
      <button class="btn danger" data-act="reset">데모 초기화</button></div>
    </div>
    <p class="foot">결 · 포트폴리오용 프로토타입 · 등장인물은 모두 가상입니다</p>
  </section>`;
}

// ================= sheets & dialogs =================
let sheetReturn: HTMLElement | null = null;
function openSheet(html: string, label: string) {
  const host = root.querySelector<HTMLElement>('#sheet')!;
  sheetReturn = document.activeElement as HTMLElement;
  host.innerHTML = `<div class="backdrop" data-act="close-sheet"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}" tabindex="-1">
      <div class="grab" aria-hidden="true"></div>
      <button class="icon-btn sheet-x" data-act="close-sheet" aria-label="닫기">${ic('close')}</button>
      <div class="sheet-body">${html}</div>
    </div>`;
  host.hidden = false;
  requestAnimationFrame(() => host.classList.add('open'));
  const sh = host.querySelector<HTMLElement>('.sheet')!;
  sh.focus();
  bindSheetDrag(sh);
}
function closeSheet(instant = false) {
  const host = root?.querySelector<HTMLElement>('#sheet');
  if (!host || host.hidden) return;
  host.classList.remove('open');
  const done = () => { host.hidden = true; host.innerHTML = ''; };
  if (instant || reduceMotion()) done();
  else setTimeout(done, 260);
  if (!instant && sheetReturn?.isConnected) sheetReturn.focus({ preventScroll: true });
  sheetReturn = null;
}
function bindSheetDrag(sh: HTMLElement) {
  const grab = sh.querySelector<HTMLElement>('.grab')!;
  let y0 = 0, dy = 0, on = false;
  grab.addEventListener('pointerdown', (e) => { on = true; y0 = e.clientY; grab.setPointerCapture(e.pointerId); sh.style.transition = 'none'; });
  grab.addEventListener('pointermove', (e) => { if (!on) return; dy = Math.max(0, e.clientY - y0); sh.style.transform = `translateY(${dy}px)`; });
  grab.addEventListener('pointerup', () => {
    on = false; sh.style.transition = ''; sh.style.transform = '';
    if (dy > 90) closeSheet();
    dy = 0;
  });
}

function whySheet(p: Profile) {
  const sc = scoreOf(p);
  return `<h2 class="sh-t">왜 ${sc.total}점일까요?</h2>
    <p class="sh-sub">${esc(nick())}님의 답과 ${esc(p.name)}님의 프로필만으로 계산했어요. 사진, 외모, 앱 사용량은 점수에 쓰지 않아요.</p>
    <div class="why-top"><span class="ring big" style="--p:${sc.total}"><b>${sc.total}</b><small>/100</small></span>
      <ul class="why-mini">${sc.parts.map((pt) => `<li><span>${pt.label}</span><b>${Math.round(pt.pts)}<small>/${pt.max}</small></b></li>`).join('')}</ul></div>
    <ol class="why">${sc.parts.map((pt) => `
      <li>
        <div class="why-h"><b>${pt.label}</b><span>${(Math.round(pt.pts * 10) / 10).toString()} / ${pt.max}점</span></div>
        <div class="bar" role="img" aria-label="${pt.max}점 중 ${Math.round(pt.pts)}점"><span style="width:${(pt.pts / pt.max) * 100}%"></span></div>
        <p>${esc(pt.detail)}</p>
        <p class="rule">규칙: ${esc(pt.rule)}</p>
      </li>`).join('')}</ol>
    <p class="fine">데모 규칙: 상대방의 반응은 미리 정해 두었어요. 궁합이 ${LIKE_BACK_THRESHOLD}점 이상이면 좋아요에 응답하고, 슈퍼 좋아요에는 항상 응답해요.</p>`;
}

function profileSheet(p: Profile) {
  const sc = scoreOf(p);
  return `<div class="pf-hero">${avatar(p, 'card')}<div class="pf-name"><h2 class="sh-t">${esc(p.name)} <span>${p.age}</span></h2><p>${esc(genderLabel(p))} · ${esc(p.job)} · ${esc(p.area)} ${p.km}km</p></div></div>
    <p class="pf-bio">${esc(p.bio)}</p>
    ${p.prompts.map(([q, a]) => `<div class="prompt"><small>${esc(q)}</small><p>${esc(a)}</p></div>`).join('')}
    <h3 class="sh-h">관심사</h3><ul class="tags light">${p.interests.map((i) => `<li class="${sc.sharedInterests.includes(i) ? 'shared' : ''}">${esc(i)}</li>`).join('')}</ul>
    <h3 class="sh-h">중요하게 여기는 것</h3><ul class="tags light">${p.values.map((v) => `<li class="${sc.sharedValues.includes(v) ? 'shared' : ''}">${esc(v)}</li>`).join('')}</ul>
    <h3 class="sh-h">생활 리듬 비교</h3>
    <div class="rh-cmp">${RHYTHM.map((r, k) => `<div class="rh">
      <span class="rh-l">${r.label}</span>
      <div class="rh-track${S.me.rhythm[k] === p.rhythm[k] ? ' same' : ''}" role="img" aria-label="${r.label}: 나 ${S.me.rhythm[k]}, ${esc(p.name)} ${p.rhythm[k]} (1은 ${r.lo}, 5는 ${r.hi})">
        <span class="rh-me" style="--v:${S.me.rhythm[k]}">나</span><span class="rh-them" style="--v:${p.rhythm[k]}">${esc(p.name.slice(0, 1))}</span>
      </div>
      <div class="ends"><span>${r.lo}</span><span>${r.hi}</span></div></div>`).join('')}</div>
    <button class="btn soft full" data-act="why" data-id="${p.id}">${ic('spark')}궁합 ${sc.total}점 — 계산 근거 보기</button>
    <div class="safety-row">
      <button class="btn ghost sm" data-act="block" data-id="${p.id}">${ic('block')}차단</button>
      <button class="btn ghost sm" data-act="report" data-id="${p.id}">${ic('flag')}신고</button>
    </div>`;
}

const REASONS = ['불쾌하거나 공격적인 메시지', '다른 사람을 사칭하는 것 같아요', '돈이나 투자를 요구해요', '미성년자로 보여요', '스팸 또는 광고', '기타'];
function reportSheet(p: Profile) {
  return `<h2 class="sh-t">${esc(p.name)}님 신고하기</h2>
    <p class="sh-sub">신고한 사실은 상대방에게 알려지지 않아요.</p>
    <form id="report-form" data-id="${p.id}">
      <fieldset class="reasons"><legend class="sr">신고 사유</legend>
        ${REASONS.map((r, i) => `<label><input type="radio" name="reason" value="${esc(r)}" ${i === 0 ? 'required' : ''}><span>${esc(r)}</span></label>`).join('')}
      </fieldset>
      <label class="field"><span>자세한 내용 (선택)</span><textarea name="detail" rows="2" maxlength="200" placeholder="어떤 일이 있었는지 알려 주시면 검토에 도움이 돼요"></textarea></label>
      <label class="check"><input type="checkbox" name="alsoBlock" checked><span>신고하면서 차단도 할게요</span></label>
      <button class="btn danger full" type="submit">신고 접수</button>
      <p class="fine">데모이므로 실제로 전송되지는 않고, 이 브라우저에만 기록돼요.</p>
    </form>`;
}
function blockSheet(p: Profile) {
  return `<h2 class="sh-t">${esc(p.name)}님을 차단할까요?</h2>
    <p class="sh-sub">서로의 추천과 매치 목록에서 사라지고 대화도 닫혀요. 상대방에게는 알림이 가지 않아요. 설정에서 언제든 해제할 수 있어요.</p>
    <div class="sh-btns"><button class="btn danger" data-act="block-confirm" data-id="${p.id}">차단하기</button><button class="btn ghost" data-act="close-sheet">취소</button></div>`;
}
function chatMenuSheet(p: Profile) {
  return `<h2 class="sh-t">${esc(p.name)}</h2>
    <div class="menu">
      <button data-act="profile" data-id="${p.id}">${ic('info')}프로필 보기</button>
      <button data-act="block" data-id="${p.id}">${ic('block')}차단하기</button>
      <button data-act="report" data-id="${p.id}" class="danger-t">${ic('flag')}신고하기</button>
    </div>`;
}
function resetSheet() {
  return `<h2 class="sh-t">데모를 처음 상태로 돌릴까요?</h2>
    <p class="sh-sub">관심사, 좋아요, 매치, 대화, 차단 목록이 모두 지워져요.</p>
    <div class="sh-btns"><button class="btn danger" data-act="reset-confirm">초기화</button><button class="btn ghost" data-act="close-sheet">취소</button></div>`;
}

// ================= match overlay =================
function showMatch(p: Profile, superLike: boolean) {
  const o = root.querySelector<HTMLElement>('#match')!;
  const sc = scoreOf(p);
  o.innerHTML = `<canvas class="confetti" aria-hidden="true"></canvas>
    <div class="m-in" role="dialog" aria-modal="true" aria-labelledby="m-title" tabindex="-1">
      <p class="m-kicker">${superLike ? '슈퍼 좋아요가 통했어요' : '서로 좋아요'}</p>
      <h2 id="m-title">결이 맞았어요!</h2>
      <div class="m-pair" aria-hidden="true"><span class="av m-l">${meAvatar()}</span><span class="m-heart">${ic('heart')}</span><span class="av m-r">${avatar(p)}</span></div>
      <p class="m-sub">${esc(p.name)}님도 ${esc(nick())}님을 좋아했어요.${sc.sharedInterests.length ? `<br>공통 관심사: <b>${sc.sharedInterests.map(esc).join(', ')}</b>` : ''}</p>
      <button class="btn white big" data-act="match-chat" data-id="${p.id}">메시지 보내기</button>
      <button class="btn link" data-act="match-close">계속 둘러보기</button>
    </div>`;
  o.hidden = false;
  requestAnimationFrame(() => o.classList.add('open'));
  o.querySelector<HTMLElement>('.m-in')!.focus();
  if (!reduceMotion()) confetti(o.querySelector('canvas')!);
  announce(`${p.name}님과 매치됐어요`);
}
function closeMatch() {
  const o = root.querySelector<HTMLElement>('#match')!;
  o.classList.remove('open');
  setTimeout(() => { o.hidden = true; o.innerHTML = ''; }, 250);
}
function confetti(cv: HTMLCanvasElement) {
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const ctx = cv.getContext('2d')!;
  ctx.scale(dpr, dpr);
  const colors = ['#ff5a7a', '#ffb36b', '#ffd36e', '#ffffff', '#c9a7ff'];
  const parts = Array.from({ length: 70 }, () => ({
    x: r.width / 2, y: r.height * 0.42,
    vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 9 - 3,
    s: 5 + Math.random() * 7, c: colors[(Math.random() * colors.length) | 0], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
    heart: Math.random() < 0.45,
  }));
  const t0 = performance.now();
  const frame = (t: number) => {
    if (!cv.isConnected) return;
    ctx.clearRect(0, 0, r.width, r.height);
    for (const p of parts) {
      p.vy += 0.22; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
      ctx.globalAlpha = Math.max(0, 1 - (t - t0) / 2600);
      if (p.heart) {
        const s = p.s / 10;
        ctx.scale(s, s);
        ctx.beginPath(); ctx.moveTo(0, 3);
        ctx.bezierCurveTo(-10, -4, -4, -11, 0, -5); ctx.bezierCurveTo(4, -11, 10, -4, 0, 3); ctx.fill();
      } else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    }
    if (t - t0 < 2600) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// ================= decisions =================
function decide(id: string, d: Decision) {
  const p = byId(id);
  S.decisions[id] = d;
  S.order.push(id);
  let matched = false;
  if (d !== 'pass') {
    const sc = scoreOf(p);
    matched = d === 'super' || sc.total >= LIKE_BACK_THRESHOLD || OPEN_HEARTED.has(id);
    if (matched && !S.matches.some((m) => m.id === id)) {
      const at = Date.now();
      S.matches.push({ id, at, read: false });
      const d0 = new Date(at);
      S.chats[id] = [{ from: 'sys', text: `${d0.getMonth() + 1}월 ${d0.getDate()}일 매치됨${sc.sharedInterests.length ? ` · 공통 관심사 ${sc.sharedInterests.join(', ')}` : ''}`, at }];
    }
  }
  save();
  announce(d === 'pass' ? `${p.name}님을 넘겼어요` : d === 'super' ? `${p.name}님에게 슈퍼 좋아요를 보냈어요` : `${p.name}님에게 좋아요를 보냈어요`);
  if (matched) setTimeout(() => showMatch(p, d === 'super'), reduceMotion() ? 0 : 120);
  else if (d !== 'pass') toast(`${p.name}님에게 좋아요를 보냈어요. 상대가 응답하면 알려 드릴게요.`);
  refreshDeck();
}

/** Re-render deck cards in place (keeps the rest of the view) and promote the next card. */
function refreshDeck() {
  if (view.name !== 'deck') return;
  const deck = cur().querySelector<HTMLElement>('#deck');
  if (!deck) return;
  const list = candidates();
  deck.innerHTML = list.length ? list.slice(0, 3).map((p, i) => cardHTML(p, i)).reverse().join('') : deckEmpty();
  if (!reduceMotion()) deck.querySelectorAll<HTMLElement>('.card').forEach((c) => c.classList.add('promote'));
  const acts = cur().querySelector<HTMLElement>('.actions')!;
  acts.hidden = !list.length;
  acts.querySelector<HTMLButtonElement>('.undo')!.disabled = !lastPass();
  const cnt = cur().querySelector('.tb-title .muted');
  if (cnt) cnt.textContent = `${list.length}명`;
  updateTabs();
  bindTopCard();
}

// ---- swipe with spring physics ----
interface Drag { el: HTMLElement; id: string; x: number; y: number; vx: number; vy: number; raf: number; busy: boolean }
let drag: Drag | null = null;

function topCard() {
  const cards = cur().querySelectorAll<HTMLElement>('#deck .card');
  return cards[cards.length - 1] ?? null;
}

function paint(d: Drag) {
  const w = d.el.offsetWidth || 340;
  const rot = (d.x / w) * 16;
  d.el.style.transform = `translate3d(${d.x}px, ${d.y}px, 0) rotate(${rot}deg)`;
  const like = Math.max(0, Math.min(1, d.x / 110));
  const nope = Math.max(0, Math.min(1, -d.x / 110));
  const sup = Math.max(0, Math.min(1, -d.y / 130)) * (1 - Math.min(1, Math.abs(d.x) / 90));
  d.el.style.setProperty('--like', like.toFixed(3));
  d.el.style.setProperty('--nope', nope.toFixed(3));
  d.el.style.setProperty('--super', sup.toFixed(3));
  // the card underneath grows as the top card leaves
  const under = d.el.previousElementSibling as HTMLElement | null;
  if (under) under.style.setProperty('--lift', Math.min(1, Math.hypot(d.x, d.y) / 160).toFixed(3));
}

function bindTopCard() {
  const el = topCard();
  if (!el) return;
  el.removeAttribute('aria-hidden');
  const id = el.dataset.id!;
  const d: Drag = { el, id, x: 0, y: 0, vx: 0, vy: 0, raf: 0, busy: false };
  drag = d;
  let startX = 0, startY = 0, pid = -1, moved = false;
  const samples: { t: number; x: number; y: number }[] = [];
  el.addEventListener('pointerdown', (e) => {
    if (d.busy || (e.button !== 0 && e.pointerType === 'mouse')) return;
    if ((e.target as Element).closest('button')) return; // let buttons inside the card work as taps
    cancelAnimationFrame(d.raf);
    pid = e.pointerId;
    startX = e.clientX - d.x;
    startY = e.clientY - d.y;
    moved = false;
    samples.length = 0;
    el.setPointerCapture(pid);
    el.classList.add('dragging');
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    d.x = e.clientX - startX;
    d.y = e.clientY - startY;
    if (Math.hypot(d.x, d.y) > 4) moved = true;
    const t = performance.now();
    samples.push({ t, x: d.x, y: d.y });
    while (samples.length > 2 && t - samples[0].t > 90) samples.shift();
    paint(d);
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== pid) return;
    pid = -1;
    el.classList.remove('dragging');
    if (!moved) { d.x = 0; d.y = 0; paint(d); return; }
    const a = samples[0], b = samples[samples.length - 1];
    const dt = a && b && b.t > a.t ? b.t - a.t : 16;
    d.vx = a && b ? (b.x - a.x) / dt : 0; // px per ms
    d.vy = a && b ? (b.y - a.y) / dt : 0;
    const w = el.offsetWidth;
    if (d.x > w * 0.32 || (d.vx > 0.55 && d.x > 30)) fling(d, 'like');
    else if (d.x < -w * 0.32 || (d.vx < -0.55 && d.x < -30)) fling(d, 'pass');
    else if (d.y < -140 && Math.abs(d.x) < 90) fling(d, 'super');
    else springBack(d);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

/** Damped spring back to rest: a = −k·x − c·v (semi-implicit Euler). */
function springBack(d: Drag) {
  const k = 260, c = 22; // stiffness, damping (per second)
  let vx = d.vx * 1000, vy = d.vy * 1000, last = performance.now();
  if (reduceMotion()) { d.x = d.y = 0; paint(d); return; }
  const step = (t: number) => {
    const dt = Math.min(0.032, (t - last) / 1000);
    last = t;
    vx += (-k * d.x - c * vx) * dt;
    vy += (-k * d.y - c * vy) * dt;
    d.x += vx * dt;
    d.y += vy * dt;
    paint(d);
    if (Math.abs(d.x) + Math.abs(d.y) < 0.3 && Math.abs(vx) + Math.abs(vy) < 8) {
      d.x = d.y = 0;
      paint(d);
      return;
    }
    d.raf = requestAnimationFrame(step);
  };
  d.raf = requestAnimationFrame(step);
}

/** Throw the card off screen keeping the release velocity (minimum speed enforced). */
function fling(d: Drag, decision: Decision) {
  d.busy = true;
  cancelAnimationFrame(d.raf);
  const W = viewEl.offsetWidth;
  if (reduceMotion()) { decide(d.id, decision); return; }
  let vx: number, vy: number;
  if (decision === 'super') { vx = d.vx * 1000 * 0.3; vy = Math.min(-1600, d.vy * 1000); }
  else {
    const sgn = decision === 'like' ? 1 : -1;
    vx = sgn * Math.max(1500, Math.abs(d.vx * 1000));
    vy = d.vy * 1000 * 0.6;
  }
  let last = performance.now();
  const step = (t: number) => {
    const dt = Math.min(0.032, (t - last) / 1000);
    last = t;
    d.x += vx * dt;
    d.y += vy * dt;
    paint(d);
    if (Math.abs(d.x) > W * 1.4 || d.y < -900) { decide(d.id, decision); return; }
    d.raf = requestAnimationFrame(step);
  };
  d.raf = requestAnimationFrame(step);
}

function buttonDecision(decision: Decision) {
  const d = drag;
  if (!d || d.busy || !d.el.isConnected) return;
  // a little anticipation, then the throw
  d.vx = decision === 'like' ? 0.4 : decision === 'pass' ? -0.4 : 0;
  d.vy = decision === 'super' ? -0.8 : -0.1;
  fling(d, decision);
}

// ================= chat =================
const CONTACT_RE = /(01[016789][-.\s]?\d{3,4}[-.\s]?\d{4})|(카톡|카카오톡|오픈채팅|인스타|아이디|계좌|송금|입금|\bid\b)|(\d{2,6}-\d{2,6}-\d{2,8})/i;
let pendingText: string | null = null;

function sendMessage(text: string, force = false) {
  if (view.name !== 'chat') return;
  const id = view.id;
  text = text.trim();
  if (!text) return;
  const guard = cur().querySelector<HTMLElement>('#guard')!;
  if (S.contactGuard && !force && CONTACT_RE.test(text)) {
    pendingText = text;
    guard.innerHTML = `${ic('shield')}<div><b>연락처나 계좌 정보처럼 보여요</b><p>충분히 알아간 뒤에 공유해도 늦지 않아요. 그래도 보낼까요?</p>
      <div class="g-btns"><button class="btn white sm" data-act="guard-send">그래도 보내기</button><button class="btn link sm" data-act="guard-edit">수정하기</button></div></div>`;
    guard.hidden = false;
    guard.querySelector<HTMLButtonElement>('[data-act="guard-send"]')!.focus();
    return;
  }
  guard.hidden = true;
  pendingText = null;
  const msgs = (S.chats[id] ||= []);
  const m: Msg = { from: 'me', text, at: Date.now() };
  msgs.push(m);
  save();
  appendMsg(m, byId(id));
  cur().querySelector('.ice')?.remove();
  scheduleReply(id);
}
function appendMsg(m: Msg, p: Profile) {
  const box = cur().querySelector<HTMLElement>('#msgs');
  if (!box) return;
  box.querySelector('.typing')?.remove();
  box.insertAdjacentHTML('beforeend', msgHTML(m, p));
  const last = box.lastElementChild as HTMLElement;
  if (!reduceMotion()) last.classList.add('pop');
  box.scrollTop = box.scrollHeight;
}
const replyTimers = new Map<string, number[]>();
function scheduleReply(id: string) {
  if (replyTimers.has(id)) return; // one reply at a time
  const p = byId(id);
  const t1 = window.setTimeout(() => {
    const box = view.name === 'chat' && view.id === id ? cur().querySelector<HTMLElement>('#msgs') : null;
    if (box && !box.querySelector('.typing')) {
      box.insertAdjacentHTML('beforeend', `<div class="msg them typing" aria-label="${esc(p.name)}님이 입력 중"><span class="av xs">${avatar(p)}</span><p><i></i><i></i><i></i></p></div>`);
      box.scrollTop = box.scrollHeight;
    }
  }, 600);
  const t2 = window.setTimeout(() => {
    replyTimers.delete(id);
    if (S.blocked.includes(id)) return;
    const i = S.replyIdx[id] ?? 0;
    const text = i < p.replies.length ? p.replies[i] : 'ㅎㅎ 좋아요! (데모라서 준비된 답장은 여기까지예요)';
    S.replyIdx[id] = i + 1;
    const m: Msg = { from: 'them', text, at: Date.now() };
    (S.chats[id] ||= []).push(m);
    const viewing = view.name === 'chat' && view.id === id;
    const match = S.matches.find((x) => x.id === id);
    if (match) match.read = viewing;
    save();
    if (viewing) appendMsg(m, p);
    else toast(`${p.name}: ${text}`);
    updateTabs();
  }, 1600 + Math.random() * 1200);
  replyTimers.set(id, [t1, t2]);
}

// ================= events =================
function block(id: string) {
  if (!S.blocked.includes(id)) S.blocked.push(id);
  const t = replyTimers.get(id);
  t?.forEach(clearTimeout);
  replyTimers.delete(id);
  save();
}

function onClick(e: MouseEvent) {
  const t = (e.target as Element).closest<HTMLElement>('[data-act],[data-go]');
  if (!t || !root.contains(t)) return;
  if (t.dataset.go) {
    const order = ['deck', 'matches', 'settings'];
    const from = order.indexOf(view.name === 'chat' ? 'matches' : view.name);
    const to = order.indexOf(t.dataset.go);
    if (view.name !== t.dataset.go) go({ name: t.dataset.go } as View, to >= from ? 1 : -1);
    return;
  }
  const id = t.dataset.id ?? '';
  switch (t.dataset.act) {
    case 'start': go({ name: 'ob', step: 1 }); break;
    case 'ob-back':
      if (view.name === 'ob') go(view.step === 1 ? (S.onboarded ? { name: 'settings' } : { name: 'welcome' }) : { name: 'ob', step: (view.step - 1) as 1 | 2 }, -1);
      break;
    case 'ob-next':
      if (view.name === 'ob') go({ name: 'ob', step: (view.step + 1) as 2 | 3 });
      break;
    case 'ob-finish':
      S.onboarded = true;
      save();
      go({ name: 'loading' });
      setTimeout(() => go({ name: 'deck' }), reduceMotion() ? 300 : 1500);
      break;
    case 'toggle': {
      const g = t.dataset.group as 'interests' | 'values';
      const v = t.dataset.val!;
      const arr = S.me[g];
      const max = g === 'interests' ? 8 : 3;
      const on = arr.includes(v);
      if (on) arr.splice(arr.indexOf(v), 1);
      else if (arr.length < max) arr.push(v);
      else { toast(g === 'interests' ? '관심사는 8개까지 고를 수 있어요' : '가치는 3개까지 고를 수 있어요'); break; }
      save();
      t.classList.toggle('on', !on);
      t.setAttribute('aria-pressed', String(!on));
      t.innerHTML = (!on ? ic('check') : '') + esc(v);
      const n = arr.length;
      const foot = cur().querySelector('.ob-foot')!;
      foot.querySelector('.count')!.textContent = g === 'interests' ? `${n}개 선택` : `${n}/3 선택`;
      (foot.querySelector('[data-act="ob-next"]') as HTMLButtonElement).disabled = g === 'interests' ? n < 3 : n < 1;
      break;
    }
    case 'edit-prefs': go({ name: 'ob', step: 1 }); break;
    case 'why': openSheet(whySheet(byId(id)), '궁합 점수 계산 근거'); break;
    case 'profile': openSheet(profileSheet(byId(id)), `${byId(id).name} 프로필`); break;
    case 'close-sheet': closeSheet(); break;
    case 'like': case 'pass': case 'super': buttonDecision(t.dataset.act as Decision); break;
    case 'undo': {
      const pid = lastPass();
      if (!pid) break;
      delete S.decisions[pid];
      S.order.pop();
      save();
      refreshDeck();
      announce(`${byId(pid).name}님을 다시 불러왔어요`);
      break;
    }
    case 'replay':
      for (const [k, v] of Object.entries(S.decisions)) if (v === 'pass') delete S.decisions[k];
      S.order = S.order.filter((k) => S.decisions[k]);
      save();
      go({ name: 'deck' });
      break;
    case 'match-chat': closeMatch(); openChat(id); break;
    case 'match-close': closeMatch(); cur().querySelector<HTMLElement>('#deck')?.focus(); break;
    case 'open-chat': openChat(id); break;
    case 'back-matches': go({ name: 'matches' }, -1); break;
    case 'chat-menu': openSheet(chatMenuSheet(byId(id)), '대화 메뉴'); break;
    case 'ice': {
      const inp = cur().querySelector<HTMLInputElement>('#msg-in')!;
      inp.value = t.dataset.text!;
      inp.focus();
      break;
    }
    case 'guard-send': if (pendingText) sendMessage(pendingText, true); cur().querySelector<HTMLInputElement>('#msg-in')!.value = ''; break;
    case 'guard-edit': cur().querySelector<HTMLElement>('#guard')!.hidden = true; cur().querySelector<HTMLInputElement>('#msg-in')!.focus(); break;
    case 'block': openSheet(blockSheet(byId(id)), '차단 확인'); break;
    case 'block-confirm': {
      block(id);
      closeSheet(true);
      toast(`${byId(id).name}님을 차단했어요`);
      if (view.name === 'chat') go({ name: 'matches' }, -1);
      else if (view.name === 'deck') refreshDeck();
      else render();
      break;
    }
    case 'report': openSheet(reportSheet(byId(id)), '신고'); break;
    case 'unblock':
      S.blocked = S.blocked.filter((b) => b !== id);
      save();
      toast(`${byId(id).name}님 차단을 해제했어요`);
      render();
      break;
    case 'toggle-hidden':
      S.hidden = !S.hidden;
      save();
      t.setAttribute('aria-checked', String(S.hidden));
      toast(S.hidden ? '프로필을 숨겼어요' : '프로필이 다시 보여요');
      break;
    case 'toggle-guard':
      S.contactGuard = !S.contactGuard;
      save();
      t.setAttribute('aria-checked', String(S.contactGuard));
      break;
    case 'reset': openSheet(resetSheet(), '데모 초기화'); break;
    case 'reset-confirm':
      replyTimers.forEach((ts) => ts.forEach(clearTimeout));
      replyTimers.clear();
      try { localStorage.removeItem(KEY); } catch { /* ignore */ }
      S = fresh();
      closeSheet(true);
      go({ name: 'welcome' }, -1);
      toast('데모를 초기화했어요');
      break;
  }
}

function openChat(id: string) {
  const m = S.matches.find((x) => x.id === id);
  if (m) { m.read = true; save(); }
  go({ name: 'chat', id });
}

function onInput(e: Event) {
  const t = e.target as HTMLInputElement;
  if (t.id === 'nick') { S.me.nick = t.value.slice(0, 10); save(); return; }
  if (t.dataset.rh !== undefined) {
    const k = Number(t.dataset.rh);
    S.me.rhythm[k] = Number(t.value);
    t.setAttribute('aria-valuetext', rhythmText(k, S.me.rhythm[k]));
    save();
    return;
  }
  if (t.dataset.age) {
    const v = Number(t.value);
    if (t.dataset.age === 'min') S.me.ageMin = Math.min(v, S.me.ageMax - 1);
    else S.me.ageMax = Math.max(v, S.me.ageMin + 1);
    t.value = String(t.dataset.age === 'min' ? S.me.ageMin : S.me.ageMax);
    cur().querySelector('#age-out')!.textContent = `${S.me.ageMin}~${S.me.ageMax}세`;
    save();
    return;
  }
  if (t.dataset.km !== undefined) {
    S.me.maxKm = Number(t.value);
    cur().querySelector('#km-out')!.textContent = `${S.me.maxKm}km 이내`;
    save();
    return;
  }
  if (t.name === 'show') { S.me.show = t.value as Me['show']; save(); }
}

function onSubmit(e: SubmitEvent) {
  const f = e.target as HTMLFormElement;
  if (f.id === 'composer') {
    e.preventDefault();
    const inp = f.querySelector<HTMLInputElement>('#msg-in')!;
    const v = inp.value;
    sendMessage(v);
    if (!pendingText) inp.value = '';
  }
  if (f.id === 'report-form') {
    e.preventDefault();
    const fd = new FormData(f);
    const id = f.dataset.id!;
    S.reports.push({ id, reason: String(fd.get('reason')), at: Date.now() });
    if (fd.get('alsoBlock')) block(id);
    save();
    closeSheet(true);
    toast('신고가 접수됐어요. (데모라 실제로 전송되지 않아요)');
    if (S.blocked.includes(id)) {
      if (view.name === 'chat') go({ name: 'matches' }, -1);
      else if (view.name === 'deck') refreshDeck();
      else render();
    }
  }
}

function onKey(e: KeyboardEvent) {
  const sheetOpen = !root.querySelector<HTMLElement>('#sheet')!.hidden;
  const matchOpen = !root.querySelector<HTMLElement>('#match')!.hidden;
  if (e.key === 'Escape') {
    if (sheetOpen) { closeSheet(); e.preventDefault(); }
    else if (matchOpen) { closeMatch(); e.preventDefault(); }
    return;
  }
  if (e.key === 'Tab' && (sheetOpen || matchOpen)) {
    // keep focus inside the open dialog
    const box = root.querySelector<HTMLElement>(sheetOpen ? '#sheet .sheet' : '#match .m-in')!;
    const f = [...box.querySelectorAll<HTMLElement>('button, input, textarea, select, summary, [tabindex="0"]')].filter((x) => !x.hasAttribute('disabled'));
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === box)) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
    return;
  }
  if (view.name === 'deck' && !sheetOpen && !matchOpen) {
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    if (!root.contains(document.activeElement) && document.activeElement !== document.body) return;
    const map: Record<string, Decision> = { ArrowRight: 'like', ArrowLeft: 'pass', ArrowUp: 'super' };
    if (map[e.key]) { e.preventDefault(); buttonDecision(map[e.key]); }
  }
}

function afterRender() {
  if (view.name === 'deck') bindTopCard();
  if (view.name === 'chat') {
    const box = cur().querySelector<HTMLElement>('#msgs');
    if (box) box.scrollTop = box.scrollHeight;
  }
}

export function init(el: HTMLElement) {
  root = el;
  viewEl = el.querySelector<HTMLElement>('#view')!;
  live = el.querySelector<HTMLElement>('#live')!;
  root.querySelector('.tabbar')!.innerHTML = `
    <button data-go="deck" aria-label="추천">${ic('cards')}<span>추천</span></button>
    <button data-go="matches" aria-label="매치">${ic('chat')}<span>매치</span><b id="tab-badge" class="badge" hidden></b></button>
    <button data-go="settings" aria-label="설정">${ic('gear')}<span>설정</span></button>`;
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  root.addEventListener('change', onInput);
  root.addEventListener('submit', onSubmit as EventListener);
  document.addEventListener('keydown', onKey);
  // fake status-bar clock (only visible in the desktop phone frame)
  const clock = root.querySelector<HTMLElement>('#sb-time');
  const tick = () => { if (clock) { const d = new Date(); clock.textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; } };
  tick();
  setInterval(tick, 20_000);
  render();
}
