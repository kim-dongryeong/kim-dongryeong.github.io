// Floor plan viewer: wires the 2D plan, the (lazily loaded) 3D model and the side panel together.
import { FLOORS, TOUR, WALLS, area, fmt, toPyeong } from './plan';
import { buildPlan2D, roomById } from './plan2d';
import type { createPlan3D, Mode } from './plan3d';

type Viewer3D = ReturnType<typeof createPlan3D>;
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const $$ = <T extends HTMLElement = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];

export function initFloorPlan() {
  const viewer = $('#viewer');
  const info = $('#room-info');
  let view: '2d' | '3d' | 'walk' = '2d';
  let selected: string | null = null;
  let hovered: string | null = null;
  let v3: Viewer3D | null = null;
  let v3Loading: Promise<Viewer3D> | null = null;

  // ---------------- 2D plan ----------------
  const plan = buildPlan2D({
    onHover: (id) => setHover(id),
    onSelect: (id) => select(selected === id ? null : id),
  });
  $('#plan2d').appendChild(plan.svg);
  const mini = buildPlan2D({ mini: true });
  $('#minimap').appendChild(mini.svg);

  // ---------------- selection ----------------
  function setHover(id: string | null) {
    hovered = id;
    refresh();
  }
  function select(id: string | null) {
    selected = id;
    refresh();
    if (id && view === 'walk' && v3) v3.focusRoom(id);
  }
  function refresh() {
    const show = hovered ?? selected;
    plan.setActive(show, selected);
    mini.setActive(show);
    v3?.setActive(show);
    $$('.room-row').forEach((r) => {
      r.classList.toggle('hot', r.dataset.id === show);
      r.setAttribute('aria-pressed', String(r.dataset.id === selected));
    });
    if (!show) { info.classList.remove('show'); return; }
    const r = roomById(show);
    const a = area(r);
    info.innerHTML = `
      <span class="dot" style="background:${r.color}"></span>
      <div>
        <h3>${r.name}${r.exclusive ? '' : ' <em>서비스 면적</em>'}</h3>
        <p class="nums"><b>${fmt(a)}㎡</b> · ${fmt(toPyeong(a), 1)}평 <span>${fmt(r.w)} × ${fmt(r.d)} m</span></p>
        <p>${r.note}</p>
      </div>`;
    info.classList.add('show');
  }

  $$('.room-row').forEach((row) => {
    row.addEventListener('mouseenter', () => setHover(row.dataset.id!));
    row.addEventListener('mouseleave', () => setHover(null));
    row.addEventListener('click', () => select(selected === row.dataset.id ? null : row.dataset.id!));
  });
  viewer.addEventListener('keydown', (e) => { if (e.key === 'Escape') select(null); });

  // ---------------- 3D (loaded on first use so the 2D plan appears instantly) ----------------
  async function ensure3D() {
    if (v3) return v3;
    if (!v3Loading) {
      viewer.classList.add('loading3d');
      v3Loading = import('./plan3d').then(({ createPlan3D }) => {
        const inst = createPlan3D($('#view3d'), $<HTMLCanvasElement>('#canvas3d'), $('#labels3d'), {
          onHover: (id) => setHover(id),
          onSelect: (id) => select(id && id === selected && view !== 'walk' ? null : id),
          onTourStep: (i, text, room) => {
            $('#tour-text').textContent = text;
            $('#tour-step').textContent = `${i + 1} / ${TOUR.length}`;
            $('#tour').classList.add('playing');
            $('#tour-play').setAttribute('aria-label', '투어 멈추기');
            selected = room; refresh();
          },
          onTourEnd: () => {
            $('#tour').classList.remove('playing');
            $('#tour-play').setAttribute('aria-label', '투어 재생');
          },
          onPose: (x, y, yaw) => {
            const deg = (Math.atan2(-Math.cos(yaw), -Math.sin(yaw)) * 180) / Math.PI;
            mini.marker!.setAttribute('transform', `translate(${x} ${y}) rotate(${deg})`);
          },
        });
        inst.setFloor(state.floor);
        inst.setWallColor(WALLS.find((w) => w.id === state.wall)!.color);
        inst.setZoneMode(state.zone);
        inst.setCutaway(state.cut);
        v3 = inst;
        viewer.classList.remove('loading3d');
        return inst;
      });
    }
    return v3Loading;
  }

  async function setView(next: typeof view) {
    view = next;
    viewer.dataset.view = next;
    $$('[data-view-btn]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.viewBtn === next)));
    if (next === '2d') { v3?.stop(); return; }
    const inst = await ensure3D();
    if (view !== next) return;
    inst.start();
    const mode: Mode = next === 'walk' ? 'tour' : 'orbit';
    inst.setMode(mode);
    inst.setActive(hovered ?? selected);
  }
  $$('[data-view-btn]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.viewBtn as typeof view)));
  // left/right arrows move between the tabs
  $('#tabs').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const tabs = $$('[data-view-btn]');
    const i = tabs.indexOf(document.activeElement as HTMLElement);
    const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    n.focus(); n.click();
  });

  // tour controls
  $('#tour-play').addEventListener('click', () => {
    if (!v3) return;
    if ($('#tour').classList.contains('playing')) { v3.setMode('walk'); $('#tour').classList.remove('playing'); }
    else v3.setMode('tour');
  });
  $('#tour-next').addEventListener('click', () => v3?.tourNext());
  $('#tour-prev').addEventListener('click', () => v3?.tourPrev());

  // ---------------- finishes & 3D options ----------------
  const state = { floor: 'oak', wall: 'white', zone: false, cut: false };
  const finishLabel = () => {
    $('#sel-floor').textContent = FLOORS.find((f) => f.id === state.floor)!.name;
    $('#sel-wall').textContent = WALLS.find((w) => w.id === state.wall)!.name;
  };
  const goto3DIfNeeded = () => { if (view === '2d') setView('3d'); };
  $$('[data-floor]').forEach((b) => b.addEventListener('click', () => {
    state.floor = b.dataset.floor!;
    $$('[data-floor]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    if (state.zone) { state.zone = false; syncToggles(); v3?.setZoneMode(false); }
    v3?.setFloor(state.floor);
    finishLabel();
    goto3DIfNeeded();
  }));
  $$('[data-wall]').forEach((b) => b.addEventListener('click', () => {
    state.wall = b.dataset.wall!;
    $$('[data-wall]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    v3?.setWallColor(WALLS.find((w) => w.id === state.wall)!.color);
    finishLabel();
    goto3DIfNeeded();
  }));
  function syncToggles() {
    $('#opt-zone').setAttribute('aria-checked', String(state.zone));
    $('#opt-cut').setAttribute('aria-checked', String(state.cut));
  }
  $('#opt-zone').addEventListener('click', () => { state.zone = !state.zone; syncToggles(); v3?.setZoneMode(state.zone); goto3DIfNeeded(); });
  $('#opt-cut').addEventListener('click', () => { state.cut = !state.cut; syncToggles(); v3?.setCutaway(state.cut); goto3DIfNeeded(); });
  $('#btn-home').addEventListener('click', () => v3?.resetOrbit());

  // radio groups: arrow keys
  $$('[role=radiogroup]').forEach((g) => g.addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    const items = [...g.querySelectorAll<HTMLElement>('[role=radio]')];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    e.preventDefault();
    const n = items[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length];
    n.focus(); n.click();
  }));

  finishLabel();
}
