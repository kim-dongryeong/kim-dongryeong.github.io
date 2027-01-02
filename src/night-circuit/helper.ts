// The composing helper's screen: shows what advisor.ts found, lets you hear a change and keep it.
//
// Trying an idea is one ordinary edit in the deck's undo history. "The old sound" is an undo and "the new sound" a redo,
// so the undo button, a page reload, loading another song or editing by hand in the middle can never lose the music.
import { TRACK_KO, type Program, type TrackName } from './lang';
import { LAMP } from './model';
import { ideas, explain, chordFacts, arrange, choices, blank, STEPS, Song, type Idea, type Part, type StepId } from './advisor';
import { t, tr as say } from './i18n';

export interface HelperHost {
  /** code of a deck */
  text(d: number): string;
  /** replace a deck's code, apply it and remember it in the undo history */
  edit(d: number, text: string): void;
  /** play this code for a while without writing it into the undo history */
  preview(d: number, text: string): void;
  /** the program built from every line that can be read */
  prog(d: number): Program;
  /** deck you can hear now: 0 or 1 */
  heard(): number;
  /** make this deck the one you hear */
  listen(d: number): void;
  playing(): boolean;
  play(): Promise<void>;
  /** bar that is sounding now, counted from 0; -1 when stopped */
  bar(): number;
  undo(d: number): void;
  redo(d: number): void;
  hearChord(d: number, deg: number, seventh: boolean): void;
  /** saved scenes: their names, or null for an empty slot */
  scenes(): (string | null)[];
  /** is this exact code already in a saved scene for this deck? */
  inScene(d: number, text: string): boolean;
  /** store both decks in an empty scene slot under this name; false when all eight are full */
  saveScene(name: string, a: string, b: string): boolean;
  /** keep this code in the list of named sets, under a free name; returns the name, or '' when the browser has no room */
  shelve(d: number, text: string, name: string): string;
  /** open one of the tool tabs, e.g. 'scenes' */
  openTab(id: string): void;
}

type View = 'next' | 'why' | 'song' | 'guide';
interface Trial { d: number; id: string; before: string; after: string; tracks: TrackName[] }
interface Run { d: number; parts: Part[]; k: number; from: number; before: string; now: string; begun: boolean }
interface Guide { d: number; step: number; started: boolean; mark: string; picked: Partial<Record<StepId, string>> }
const BARS = 8;
/** the first thing to choose at a step of the guide */
const PICK = '[data-k^="p-"], [data-k="main"]';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
// where the browser refuses to store anything, memory keeps the promise at least until the page is closed
const mem = new Map<string, unknown>();
const store = {
  get<T>(k: string): T | null { if (mem.has(k)) return mem.get(k) as T; try { return JSON.parse(localStorage.getItem(k) ?? 'null') as T; } catch { return null; } },
  set(k: string, v: unknown) { mem.delete(k); try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { mem.set(k, v); } },
};
const K = { open: 'nc-helper-open', skip: 'nc-helper-skip', pending: 'nc-helper-pending', stash: 'nc-helper-stash', wrote: 'nc-helper-wrote' };
interface Stash { d: number; code: string }
interface Pending { d: number; before: string; after: string; id: string; tracks: TrackName[]; run?: boolean }
/** is this text what a try or a play-through left behind? The page may have closed just before the newest part was saved. */
const leftBehind = (x: Pending, text: string) => text === x.after || (!!x.run && arrange(x.before).some((p) => p.code === text));
/** a set that was saved in the middle of a try or a play-through, with the real song put back into it */
export function withRealSong<T extends { a: string; b: string }>(set: T): T {
  const x = store.get<Pending>(K.pending), key = x?.d ? 'b' : 'a';
  if (!x || !leftBehind(x, set[key])) return set;
  store.set(K.pending, null);
  return { ...set, [key]: x.before };
}
const ICON = {
  fold: '<svg class="hfold" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.500 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ear: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6.500 4.500v11l9-5.500z" fill="currentColor"/></svg>',
};

export class Helper {
  private view: View = 'next';
  private open: boolean;
  private trial: Trial | null = null;
  private run: Run | null = null;
  private guide: Guide | null = null;
  private chosen = '';
  private page = 0;
  private note = '';
  /** an edit to offer undoing right after an idea was kept */
  private kept: { d: number; text: string } | null = null;
  private busy = false;
  /** where the keyboard goes after the next redraw */
  private aim = '';
  private html = '';
  private timer = 0;
  private seen = '';
  private memo = { key: '', list: [] as Idea[] };
  private narrow = window.matchMedia('(max-width: 760px)');
  private body: HTMLElement;
  private peek: HTMLElement;

  constructor(private el: HTMLElement, private host: HelperHost) {
    this.open = store.get<boolean>(K.open) ?? !this.narrow.matches;
    el.innerHTML = `<header class="hbar">
        <button type="button" class="htoggle" aria-controls="helper-body">${ICON.fold}<b>${t`작곡 도우미`}</b><span class="hpeek"></span></button>
        <div class="htabs" role="group" aria-label="${t`도우미가 해 줄 일`}">
          <button type="button" data-view="next">${t`다음에 뭘 할까`}</button><button type="button" data-view="why">${t`왜 이렇게 들릴까`}</button><button type="button" data-view="song">${t`곡으로 펼치기`}</button><button type="button" data-view="guide">${t`처음부터 같이 만들기`}</button>
        </div>
      </header><div class="hbody" id="helper-body"></div>`;
    this.body = el.querySelector('.hbody')!;
    this.peek = el.querySelector('.hpeek')!;
    el.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (b && !(b as HTMLButtonElement).disabled) this.press(b); });
    // on a phone the decks are taller than the screen, so the helper waits above them as one line
    const home = el.nextElementSibling, sides = el.parentElement!.querySelector('.sides');
    const place = () => { if (this.narrow.matches && sides) sides.before(el); else home?.before(el); };
    place(); this.narrow.addEventListener('change', place);
    window.setInterval(() => this.tick(), 180);
    this.draw();
  }

  /** called whenever a deck's code, the heard deck or playback changed */
  sync() {
    if (this.busy) return;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => { this.settle(); this.draw(); }, 60);
  }

  /** the song itself while something is only being tried or played through on this deck; null otherwise */
  real(d: number): string | null {
    const now = this.host.text(d), r = this.run, x = this.trial;
    return r?.d === d && now === r.now ? r.before : x?.d === d && now === x.after ? x.before : null;
  }
  /** undo during a play-through means: give me my song back */
  endRun(d: number): boolean {
    if (this.run?.d !== d) return false;
    this.stopRun(true); this.note = t`펼쳐 듣기를 멈추고 원래 곡으로 돌아왔어요.`; this.draw();
    return true;
  }

  // ------------------------------------------------------------------ keeping every state sane
  /** the song may have been changed by anybody since the last look: undo, hand edits, another song, another deck */
  private settle() {
    const left = this.trial || this.run ? null : store.get<Pending>(K.pending);
    // the page was closed in the middle of a try or a play-through: pick it up, or bring the whole song back
    if (left && leftBehind(left, this.host.text(left.d))) {
      if (left.run) { store.set(K.pending, null); this.quiet(() => this.host.edit(left.d, left.before)); }
      else this.trial = { ...left };
    }
    const tr = this.trial;
    if (tr) {
      const now = this.host.text(tr.d);
      if (now !== tr.before && now !== tr.after) this.endTrial(t`직접 바꾼 내용을 그대로 두었어요.`);
      else if (this.host.heard() !== tr.d) { this.toOld(); this.endTrial(t`다른 덱으로 넘어가서, 들어 보던 것은 원래대로 돌려놓았어요.`); }
    }
    const r = this.run;
    if (r && (this.host.text(r.d) !== r.now || this.host.heard() !== r.d)) this.stopRun(this.host.text(r.d) === r.now);
    const g = this.guide;
    if (g?.started && !this.host.text(g.d).startsWith(g.mark)) {
      // undo went back past the first step, or another song was loaded here
      const stash = store.get<Stash>(K.stash);
      if (stash && stash.code === this.host.text(g.d)) { g.started = false; g.step = 0; g.picked = {}; } else { this.guide = null; if (this.view === 'guide') this.view = 'next'; }
    }
    if (this.kept && this.host.text(this.kept.d) !== this.kept.text) { this.kept = null; this.note = ''; }
  }
  /** changes made by the helper itself must not look like somebody else's */
  private quiet(fn: () => void) { this.busy = true; try { fn(); } finally { this.busy = false; } }
  private hint(d: number | null, tracks: TrackName[] = []) {
    for (const el of document.querySelectorAll<HTMLElement>('.nc .deck')) { if (d !== null && Number(el.dataset.deck) === d && tracks.length) el.dataset.hint = tracks.join(' '); else delete el.dataset.hint; }
  }
  private tick() {
    const d = this.host.heard(), b = this.host.bar(), r = this.run;
    if (r) this.step(b);
    // typing in the code view does not go through apply, so look at the text itself
    if (this.host.text(d) !== this.seen || (this.trial && this.trial.d !== d) || (this.run && this.run.d !== d)) { this.settle(); this.draw(); }
    else if (this.el.dataset.deck !== String(d) || this.el.dataset.playing !== String(this.host.playing())) this.draw();
    if (this.open && this.view === 'why') for (const c of this.body.querySelectorAll<HTMLElement>('.hchord')) {
      const n = Number(c.dataset.loop), at = b < 0 ? -1 : b % n, from = Number(c.dataset.from);
      c.classList.toggle('now', at >= from && at < from + Number(c.dataset.bars));
    }
  }

  // ------------------------------------------------------------------ try, compare, keep
  private startTrial(x: Idea, d: number) {
    const before = this.host.text(d);
    this.trial = { d, id: x.id, before, after: x.code, tracks: x.tracks };
    this.note = ''; this.kept = null;
    store.set(K.pending, this.trial);
    this.quiet(() => this.host.edit(d, x.code));
    void this.host.play();
  }
  private toOld() { const x = this.trial!; if (this.host.text(x.d) === x.before) return; this.quiet(() => { this.host.undo(x.d); if (this.host.text(x.d) !== x.before) this.host.edit(x.d, x.before); }); }
  private toNew() { const x = this.trial!; if (this.host.text(x.d) === x.after) return; this.quiet(() => { this.host.redo(x.d); if (this.host.text(x.d) !== x.after) this.host.edit(x.d, x.after); }); }
  private endTrial(note = '') { this.trial = null; this.note = note; store.set(K.pending, null); this.page = 0; }
  private keep(x: Idea, d: number) {
    if (this.trial) { this.toNew(); this.endTrial(); } else this.quiet(() => this.host.edit(d, x.code));
    this.kept = { d, text: this.host.text(d) }; this.note = t`넣었어요: ${x.title}`; this.page = 0; this.chosen = '';
  }

  // ------------------------------------------------------------------ dismissed ideas, remembered per song
  private songKey(src: string) { return (/^\s*\/\/\s*(.+)$/m.exec(src)?.[1] ?? '').slice(0, 60); }
  private skipped(src: string) { const k = this.songKey(src) + '|'; return new Set((store.get<string[]>(K.skip) ?? []).filter((x) => x.startsWith(k)).map((x) => x.slice(k.length))); }
  private skip(src: string, id: string) { store.set(K.skip, [...(store.get<string[]>(K.skip) ?? []), `${this.songKey(src)}|${id}`].slice(-200)); }
  private unskip(src: string) { const k = this.songKey(src) + '|'; store.set(K.skip, (store.get<string[]>(K.skip) ?? []).filter((x) => !x.startsWith(k))); }
  /** while something is being tried, the list stays the one of the original song */
  private list(d: number): Idea[] {
    const src = this.trial?.d === d ? this.trial.before : this.run?.d === d ? this.run.before : this.host.text(d);
    const skip = this.skipped(src), hasScenes = this.host.scenes().filter(Boolean).length >= 3, key = JSON.stringify([src, [...skip], hasScenes]);
    if (this.memo.key !== key) { this.memo = { key, list: ideas(src, { skip, hasScenes }) }; if (!this.trial) this.page = 0; }
    return this.memo.list;
  }
  private hand(list: Idea[]) { const from = this.page * 3 >= list.length ? 0 : this.page * 3; return list.slice(from, from + 3); }

  // ------------------------------------------------------------------ playing the whole arrangement
  private startRun(d: number) {
    const before = this.host.text(d), parts = arrange(before);
    if (!parts.length) return;
    this.run = { d, parts, k: -1, from: 0, before, now: before, begun: this.host.playing() };
    const b = this.host.bar();
    this.run.from = b < 0 ? 0 : b + 1;
    this.part(0);
    void this.host.play();
  }
  private part(k: number) {
    const r = this.run!;
    r.k = k; r.now = r.parts[k].code;
    store.set(K.pending, { d: r.d, before: r.before, after: r.now, run: true, id: '', tracks: [] });
    this.quiet(() => this.host.preview(r.d, r.now));
    this.draw();
  }
  private step(b: number) {
    const r = this.run!;
    if (b < 0) { if (r.begun) { this.stopRun(true); this.draw(); } return; }
    r.begun = true;
    // code changes on the next bar line, so the next part is handed over during the last bar of this one
    const k = Math.floor((b + 1 - r.from) / BARS);
    if (k >= r.parts.length) { if (b >= r.from + r.parts.length * BARS) { this.stopRun(true); this.draw(); } } else if (k > r.k) this.part(k);
    const bar = Math.min(BARS, Math.max(1, b - r.from - Math.max(0, r.k) * BARS + 1)), out = this.body.querySelector('.hcount');
    if (out) out.textContent = t`${r.parts[r.k].name} ${bar} / ${BARS}마디`;
  }
  private stopRun(restore: boolean) {
    const r = this.run!; this.run = null; store.set(K.pending, null);
    if (restore) this.quiet(() => this.host.preview(r.d, r.before)); else this.note = t`펼쳐 듣던 중에 곡을 바꿔서, 바꾼 곡을 그대로 두었어요. 되돌리기를 누르면 원래 곡이 나와요.`;
  }
  private saveParts(d: number) {
    const src = this.run ? this.run.before : this.host.text(d), parts = arrange(src), free = this.host.scenes().filter((x) => !x).length, other = this.host.text(1 - d);
    if (free < parts.length) { this.note = t`장면 칸이 ${parts.length}개 필요한데 ${free}개만 비어 있어요. 이미 있는 장면은 지우지 않았어요.`; return; }
    for (const p of parts) this.host.saveScene(p.name, d ? other : p.code, d ? p.code : other);
    this.note = t`장면 ${parts.length}개로 저장했어요. 장면 탭에서 하나씩 눌러 공연하듯 바꿀 수 있어요.`;
  }

  // ------------------------------------------------------------------ the guided path
  private enterGuide() {
    const d = this.host.heard();
    if (!this.guide) this.guide = { d, step: 0, started: false, mark: '', picked: {} };
    else if (!this.guide.started) this.guide.d = d;
  }
  private title(src: string) { return this.songKey(src).split(':')[0].slice(0, 28) || t`제목 없는 곡`; }
  /** put the song on the deck away. Nothing is ever pushed out: whatever does not fit the one drawer becomes a named set */
  private putAway(d: number, src: string) {
    const old = store.get<Stash>(K.stash), now: Stash = { d, code: src };
    if (!old || old.code === src) { store.set(K.stash, now); return; }
    // a guided song nobody touched since is the less precious of the two
    const plain = src === store.get<string>(K.wrote), name = this.host.shelve((plain ? now : old).d, (plain ? now : old).code, t`보관한 곡: ${this.title((plain ? now : old).code)}`);
    if (!name) { this.note = t`저장 공간이 꽉 차서 하던 곡을 보관하지 못했어요. 이 페이지를 닫기 전까지는 덱의 되돌리기 단추로 돌아갈 수 있어요.`; return; }
    if (!plain) store.set(K.stash, now);
    this.note = plain ? t`하던 곡은 '저장 · 내보내기' 탭에 '${name}'(으)로 저장해 두었어요.` : t`하던 곡을 보관했어요. 그 전에 보관했던 곡은 '저장 · 내보내기' 탭에 '${name}'(으)로 옮겨 두었어요.`;
  }
  private pick(id: string) {
    const g = this.guide!, step = STEPS[g.step]; let src = this.host.text(g.d);
    if (!g.started) {
      this.note = '';
      if (src.trim()) this.putAway(g.d, src);
      src = blank(t`도우미와 같이 만든 곡`); g.mark = src.trimEnd(); g.started = true;
    }
    const c = choices(step, src).find((x) => x.id === id); if (!c) return;
    g.picked[step] = id;
    this.quiet(() => this.host.edit(g.d, c.apply(src)));
    store.set(K.wrote, this.host.text(g.d));
    void this.host.play();
  }
  private restoreStash() {
    const st = store.get<Stash>(K.stash); if (!st) return;
    const now = this.host.text(st.d), dropped = !!this.guide?.started && now === store.get<string>(K.wrote);
    const name = now.trim() && now !== st.code && !dropped ? this.host.shelve(st.d, now, t`보관한 곡: ${this.title(now)}`) : '';
    this.guide = null; this.view = 'next'; store.set(K.stash, null);
    this.quiet(() => this.host.edit(st.d, st.code)); this.host.listen(st.d);
    this.note = name ? t`하던 곡을 다시 꺼냈어요. 방금 있던 곡은 '저장 · 내보내기' 탭에 '${name}'(으)로 저장해 두었어요.` : t`하던 곡을 다시 꺼냈어요.`;
  }

  // ------------------------------------------------------------------ buttons
  private setOpen(on: boolean) { this.open = on; store.set(K.open, on); }
  private press(b: HTMLElement) {
    const d = this.host.heard(), act = b.dataset.act ?? '';
    if (b.classList.contains('htoggle')) {
      if (this.open && this.trial) { this.toOld(); this.endTrial(); }
      this.setOpen(!this.open);
    } else if (b.dataset.view) {
      const v = b.dataset.view as View;
      if (this.trial && v !== 'next') { this.toOld(); this.endTrial(); }
      if (this.run && v !== 'song') this.stopRun(true);
      if (v !== this.view || this.open) this.note = '';
      this.view = v; this.kept = null; if (v === 'guide') this.enterGuide(); if (!this.open) this.setOpen(true);
    } else if (b.dataset.idea) {
      if (this.trial && this.trial.id !== b.dataset.idea) { this.toOld(); const p = this.page; this.endTrial(); this.page = p; }
      this.chosen = b.dataset.idea; this.note = ''; this.kept = null;
    } else if (b.dataset.chord) { const [deg, sev] = b.dataset.chord.split(','); this.host.hearChord(d, Number(deg), sev === '1');
    } else if (b.dataset.pick) this.pick(b.dataset.pick);
    else if (b.dataset.step) { this.guide!.step = Number(b.dataset.step); this.note = ''; }
    else {
      const list = this.list(d), x = list.find((i) => i.id === (this.trial?.id ?? this.chosen)) ?? this.hand(list)[0], src = this.trial?.before ?? this.host.text(d), st = this.guide;
      const go: Record<string, () => void> = {
        hear: () => { this.startTrial(x, d); this.aim = '[data-k="new"]'; }, old: () => this.toOld(), new: () => this.toNew(), keep: () => this.keep(x, d),
        drop: () => { this.toOld(); const p = this.page; this.endTrial(); this.page = p; },
        skip: () => { const p = this.page; if (this.trial) { this.toOld(); this.endTrial(); } this.skip(src, x.id); this.chosen = ''; this.note = ''; this.list(d); this.page = p * 3 < this.memo.list.length ? p : 0; },
        unskip: () => { this.unskip(src); this.page = 0; },
        more: () => { if (this.trial) { const p = this.page; this.toOld(); this.endTrial(); this.page = p; } this.page = (this.page + 1) * 3 < list.length ? this.page + 1 : 0; this.chosen = ''; this.note = ''; this.kept = null; },
        undo: () => { const k = this.kept; if (k) { this.quiet(() => this.host.undo(k.d)); this.kept = null; this.note = t`되돌렸어요.`; } },
        song: () => { this.view = 'song'; this.note = ''; this.kept = null; },
        run: () => { this.note = ''; this.startRun(d); }, stop: () => this.stopRun(true),
        save: () => this.saveParts(d), scenes: () => { this.host.openTab('scenes'); document.getElementById('panel-scenes')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
        back: () => { st!.step--; this.note = ''; this.aim = PICK; }, next: () => { st!.step++; this.note = ''; this.aim = PICK; },
        quit: () => { this.guide = null; this.view = 'next'; this.note = st!.started ? t`여기까지 만든 곡을 그대로 두었어요. 이제 하나씩 다듬어 볼까요?` + (store.get(K.stash) ? ' ' + t`하던 곡은 '처음부터 같이 만들기'에서 언제든 꺼낼 수 있어요.` : '') : ''; },
        listen: () => this.host.listen(st!.d), stash: () => this.restoreStash(),
      };
      go[act]?.();
    }
    this.draw();
  }

  // ------------------------------------------------------------------ drawing
  private draw() {
    const d = this.host.heard(), src = this.host.text(d), list = this.list(d);
    this.seen = src;
    this.el.dataset.deck = String(d); this.el.dataset.playing = String(this.host.playing());
    this.el.classList.toggle('open', this.open);
    this.el.querySelector('.htoggle')!.setAttribute('aria-expanded', String(this.open));
    for (const b of this.el.querySelectorAll<HTMLElement>('[data-view]')) b.setAttribute('aria-pressed', String(this.open && b.dataset.view === this.view));
    this.body.hidden = !this.open;
    this.peek.textContent = this.open || !list.length ? '' : list[0].title;
    this.hint(this.open && this.trial ? this.trial.d : null, this.trial?.tracks);
    if (!this.open) return;
    const html = this.view === 'next' ? this.drawNext(d, src, list) : this.view === 'why' ? this.drawWhy(src) : this.view === 'song' ? this.drawSong(d, src) : this.drawGuide();
    if (html === this.html) return;
    const aim = this.aim; this.aim = '';
    const f = document.activeElement as HTMLElement | null, key = f && this.body.contains(f) ? f.dataset.k : undefined;
    this.html = html; this.body.innerHTML = html;
    if (key) ((aim ? this.body.querySelector<HTMLElement>(aim) : null) ?? this.body.querySelector<HTMLElement>(`[data-k="${key}"]`) ?? this.body.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
  }
  private noteHtml() {
    return `<p class="hnote" role="status">${esc(this.note)}${this.kept ? ` <button type="button" class="hlink" data-act="undo" data-k="undo">${t`되돌리기`}</button>` : ''}</p>`;
  }
  private dots(tracks: TrackName[]) { return `<span class="hdots" aria-hidden="true">${(tracks.length ? tracks : ['' as TrackName]).map((x) => `<i style="background:${LAMP[x] ?? 'var(--flash)'}"></i>`).join('')}</span>`; }
  private drawNext(d: number, src: string, list: Idea[]): string {
    const gone = this.skipped(this.trial?.before ?? src).size;
    const again = gone ? `<button type="button" class="hlink" data-act="unskip" data-k="unskip">${t`치운 제안 ${gone}개 다시 보기`}</button>` : '';
    if (!new Song(src).ok && !this.trial) return `<p class="hbig">${t`코드에 읽지 못한 줄이 있어요. 그 줄을 고치면 다시 제안해 드릴게요.`}</p>`;
    if (!list.length) return `${this.noteHtml()}<p class="hbig">${t`지금은 더 권할 것이 없어요. 이대로 좋아요.`}</p><div class="hmore"><button type="button" class="tbtn" data-act="song" data-k="song">${t`곡으로 펼치기`}</button>${again}</div>`;
    const tr = this.trial, hand = this.hand(list), x = list.find((i) => i.id === (tr?.id ?? this.chosen) && hand.includes(i)) ?? hand[0], isOld = tr && src === tr.before;
    const items = hand.map((i) => `<li><button type="button" data-idea="${i.id}" data-k="i-${i.id}" aria-pressed="${i === x}">${this.dots(i.tracks.slice(0, 1))}<span>${esc(i.title)}</span></button></li>`).join('');
    const acts = x.special ? `<button type="button" class="hmain" data-act="song" data-k="main">${t`어떻게 펼칠지 보기`}</button>`
      : tr ? `<div class="hab" role="group" aria-label="${t`번갈아 들어 보기`}"><button type="button" data-act="old" data-k="old" aria-pressed="${!!isOld}">${t`원래 소리`}</button><button type="button" data-act="new" data-k="new" aria-pressed="${!isOld}">${t`바꾼 소리`}</button></div><button type="button" class="hmain" data-act="keep" data-k="keep">${t`쓰기`}</button><button type="button" class="tbtn" data-act="drop" data-k="drop">${t`그만 듣기`}</button>`
      : `<button type="button" class="hmain" data-act="hear" data-k="main">${ICON.ear}${t`들어 보기`}</button><button type="button" class="tbtn" data-act="keep" data-k="keep">${t`쓰기`}</button>`;
    const tip = tr ? `<p class="htip">${t`다음 마디부터 바뀌어요. 두 소리를 번갈아 눌러 비교해 보세요.`}</p>` : '';
    return `${this.noteHtml()}<div class="hnext"><div class="hlist"><ol>${items}</ol><div class="hmore">${list.length > 3 ? `<button type="button" class="hlink" data-act="more" data-k="more">${t`다른 제안 보기`}</button>` : ''}${again}</div></div>
      <div class="hone"><h3>${esc(x.title)}</h3><p>${esc(x.why)}</p><div class="hacts">${acts}<button type="button" class="hlink" data-act="skip" data-k="skip">${t`이 제안 치우기`}</button></div>${tip}</div></div>`;
  }
  private drawWhy(src: string): string {
    const ch = chordFacts(src), facts = explain(src), loop = ch.reduce((n, c) => n + c.bars, 0);
    if (!facts.length) return `<p class="hbig">${t`아직 소리가 없어요. 무언가 켜면 왜 그렇게 들리는지 알려 드릴게요.`}</p>`;
    const pills = ch.length ? `<div class="hchords">${ch.map((c, i) => `<button type="button" class="hchord ${c.rest ? 'rest' : c.role}" data-loop="${loop}" data-from="${c.from}" data-bars="${c.bars}" data-k="c${i}" ${c.rest ? 'disabled' : `data-chord="${c.deg},${c.seventh ? 1 : 0}"`}><b>${esc(c.name)}</b><small>${c.word}</small></button>`).join('')}</div>` : '';
    return `${pills}<dl class="hfacts">${facts.map((f) => `<div><dt>${this.dots(f.tracks)}${esc(f.title)}</dt><dd>${esc(f.text)}</dd></div>`).join('')}</dl>`;
  }
  private drawSong(d: number, src: string): string {
    const r = this.run, parts = arrange(r ? r.before : src);
    if (!parts.length) return `<p class="hbig">${t`곡으로 펼치려면 악기가 적어도 세 가지는 있어야 해요. 지금은 조금 모자라요.`}</p><div class="hmore"><button type="button" class="tbtn" data-view="next" data-k="next">${t`무엇을 더할지 보기`}</button></div>`;
    const cells = parts.map((p, i) => {
      const on = (Object.keys(new Song(p.code).p.tracks) as TrackName[]);
      return `<li class="${r ? (i === r.k ? 'now' : i < r.k ? 'past' : '') : ''}"><b>${esc(p.name)}</b><p>${esc(p.why)}</p><span class="hdots" role="img" aria-label="${esc(on.map((x) => say(TRACK_KO[x])).join(', '))}">${on.map((x) => `<i style="background:${LAMP[x]}"></i>`).join('')}</span></li>`;
    }).join('');
    const secs = Math.round((parts.length * BARS * 240) / (this.host.prog(d).tempo ?? 120)), saved = parts.every((p) => this.host.inScene(d, p.code));
    const acts = r ? `<button type="button" class="hmain" data-act="stop" data-k="main">${t`그만 듣기`}</button><span class="hcount"></span>`
      : `<button type="button" class="hmain" data-act="run" data-k="main">${ICON.ear}${t`처음부터 끝까지 듣기`}</button><span class="hcount">${t`${Math.floor(secs / 60)}분 ${secs % 60}초`}</span>`;
    return `<p class="hlead">${t`지금 도는 부분에서 악기를 빼고 더해, 처음과 끝이 있는 곡으로 만들었어요. 한 부분은 ${BARS}마디예요.`}</p><ol class="hparts">${cells}</ol>${this.noteHtml()}<div class="hacts">${acts}${saved ? '' : `<button type="button" class="tbtn" data-act="save" data-k="save">${t`장면으로 저장하기`}</button>`}<button type="button" class="hlink" data-act="scenes" data-k="scenes">${t`장면 탭 열기`}</button></div>`;
  }
  private drawGuide(): string {
    if (!this.guide) this.enterGuide();
    const g = this.guide!, step = STEPS[g.step], src = this.host.text(g.d), stash = store.get<Stash>(K.stash);
    const NAME: Record<StepId, string> = { feel: t`느낌`, beat: t`박자`, bass: t`베이스`, chords: t`화음`, melody: t`멜로디`, song: t`한 곡` };
    const ASK: Record<StepId, string> = {
      feel: t`어떤 느낌으로 만들까요?`, beat: t`발이 따라갈 박자를 골라요`, bass: t`바닥을 받쳐 줄 낮은 소리를 골라요`, chords: t`화음이 어떻게 흘러가면 좋을까요?`, melody: t`그 위에 얹을 가락을 골라요`, song: t`다 됐어요. 직접 만든 음악이에요`,
    };
    const bar = `<ol class="hsteps">${STEPS.map((x, i) => `<li><button type="button" data-step="${i}" data-k="s${i}" aria-current="${i === g.step ? 'step' : 'false'}" ${i && !g.started ? 'disabled' : ''}>${NAME[x]}</button></li>`).join('')}</ol>`;
    const away = g.started && this.host.heard() !== g.d ? `<p class="hnote">${t`지금은 다른 덱이 들려요.`} <button type="button" class="hlink" data-act="listen" data-k="listen">${t`만들던 덱 ${'AB'[g.d]} 듣기`}</button></p>` : '';
    const back = stash && stash.code !== this.host.text(stash.d) ? `<button type="button" class="hlink" data-act="stash" data-k="stash">${g.started ? t`버리고 하던 곡으로 돌아가기` : t`보관해 둔 곡 꺼내기: ${esc(this.title(stash.code))}`}</button>` : '';
    const note = this.note ? this.noteHtml() : '';
    const stop = `<button type="button" class="hlink" data-act="quit" data-k="quit">${g.started ? t`그만하고 이대로 두기` : t`그만두기`}</button>`;
    if (step === 'song') return `${bar}${away}${note}<h3>${ASK.song}</h3><p class="hlead">${t`이제 부분을 나눠 처음과 끝을 만들거나, 하나씩 더 다듬을 수 있어요.`}</p><div class="hacts"><button type="button" class="hmain" data-view="song" data-k="main">${t`곡으로 펼치기`}</button><button type="button" class="tbtn" data-act="quit" data-k="polish">${t`하나씩 다듬기`}</button><button type="button" class="tbtn" data-act="back" data-k="back">${t`이전`}</button>${back}</div>`;
    const list = choices(step, g.started ? src : ''), on = g.started ? list.find((x) => x.apply(src) === src)?.id ?? g.picked[step] : undefined;
    const safe = !g.started && src.trim() ? t`누르면 덱 ${'AB'[g.d]}에서 새 곡이 시작돼요. 하던 곡은 보관해 두니 언제든 돌아올 수 있어요.` : t`눌러서 들어 보세요. 몇 번이든 바꿔도 돼요.`;
    return `${bar}${away}${note}<h3>${ASK[step]}</h3><p class="hlead">${safe}</p><div class="hpicks">${list.map((x) => `<button type="button" data-pick="${x.id}" data-k="p-${x.id}" aria-pressed="${x.id === on}"><b>${esc(x.title)}</b><span>${esc(x.why)}</span></button>`).join('')}</div>
      <div class="hacts">${g.step ? `<button type="button" class="tbtn" data-act="back" data-k="back">${t`이전`}</button>` : ''}${g.started ? `<button type="button" class="${on ? 'hmain' : 'tbtn'}" data-act="next" data-k="next">${on ? t`다음` : t`건너뛰기`}</button>` : ''}${stop}${back}</div>`;
  }
}
