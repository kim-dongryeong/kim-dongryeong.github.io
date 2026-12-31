// One invented month of a MacBook's battery, in the format Joule records. Times are UTC and stand for the local clock.
// Used twice: the landscape on /joule/ and the example data in /joule/try/. Seeded, so every run gives the same month.
let seed = 20261;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const r = (a, b) => a + rnd() * (b - a);
const STEP = 300, HOUR = 3600, DAY = 86400;
export const START = Date.UTC(2026, 10, 2) / 1000;            // a Monday
export const DAYS = 28;
const DESIGN = 4629, V = 11.4;

// Each day: [from hour, what, watts, busiest app]. bat = on battery, chg = charging, off = asleep on battery, ac = asleep plugged in.
function plan(d) {
  const dow = d % 7, j = () => r(-0.35, 0.35);
  if (d === 17) return [[0, 'ac'], [8.2, 'bat', 6, 'Safari'], [9.3, 'bat', 25, 'Final Cut Pro'], [11, 'chg', 32], [13.1, 'bat', 21, 'Final Cut Pro'], [14.7, 'bat', 7, 'Mail'], [16.2, 'chg', 32], [18.4, 'bat', 5.5, 'Safari'], [21.5, 'chg', 20], [23.2, 'ac']];
  if (d === 10) return [[0, 'ac'], [6.5, 'bat', 3.6, 'Pages'], [12, 'bat', 3.2, 'Books'], [15.5, 'off'], [17, 'bat', 4, 'Pages'], [20.4, 'chg', 28], [23, 'ac']];
  if (dow >= 5) {
    const s = r(9.5, 11.5);
    return [[0, rnd() < 0.5 ? 'ac' : 'off'], [s, 'bat', r(4, 6), 'Safari'], [s + r(1.5, 2.5), 'off'], [14.5 + j(), 'bat', r(4.5, 7), 'Photos'], [17 + j(), 'off'], [19.5 + j(), 'bat', r(5, 6.5), 'TV'], [22 + j(), 'chg', 28], [23.6, 'ac']];
  }
  const out = [[0, 'ac'], [8.6 + j(), 'bat', r(4, 5.5), 'Safari']];
  const call = rnd() < 0.7;
  out.push([10 + j(), 'bat', call ? r(9.5, 11.5) : r(5, 7), call ? 'zoom.us' : 'Xcode']);
  out.push([11.3 + j(), 'bat', r(4.5, 6), 'Slack']);
  out.push([12.6 + j(), rnd() < 0.55 ? 'chg' : 'off', 30]);
  out.push([13.8 + j(), 'bat', r(4.5, 7), rnd() < 0.5 ? 'Xcode' : 'Google Chrome']);
  out.push([16 + j(), 'bat', r(4, 8), rnd() < 0.4 ? 'zoom.us' : 'Figma']);
  out.push([17.7 + j(), 'chg', r(26, 32)]);
  out.push([19.4 + j(), 'off']);
  out.push([20.5 + j(), 'bat', r(4.5, 6.5), 'TV']);
  out.push([22.7 + j(), 'chg', r(24, 30)]);
  out.push([23.7, 'ac']);
  return out;
}

export function month() {
  seed = 20261;
  const samples = [], days = [];
  let pct = 100;
  for (let d = 0; d < DAYS; d++) {
    const p = plan(d), full = DESIGN * (0.941 - d * 0.0006), wh = full * V / 1000, cycles = 118 + Math.round(d * 0.9), curve = [];
    let wob = 0;
    for (let s = 0; s < DAY; s += STEP) {
      const h = s / HOUR; let k = 0; while (k + 1 < p.length && p[k + 1][0] <= h) k++;
      let [, what, w = 0, app] = p[k];
      wob = wob * 0.8 + r(-0.5, 0.5);
      if (what === 'bat' && pct <= 4) what = 'chg', w = 30;
      const was = pct;
      if (what === 'bat') { w = Math.max(2.4, w * (1 + wob * 0.22)); pct -= w * STEP / HOUR / wh * 100; }
      else if (what === 'off') { w = 0.25; pct -= w * STEP / HOUR / wh * 100; }
      else if (what === 'chg') { w = (w || 30) * (pct > 80 ? Math.max(0.12, (101 - pct) / 21) : 1) * (1 + wob * 0.03); pct = Math.min(100, pct + w * STEP / HOUR / wh * 100); if (pct > 99.6) what = 'ac'; }
      else { w = 0; pct = Math.min(100, pct + (pct < 99.9 ? 18 * STEP / HOUR / wh * 100 : 0)); }
      pct = Math.max(1, pct);
      const st = what === 'bat' ? 1 : what === 'chg' || pct > was + 0.05 ? 2 : 0;
      curve.push([+pct.toFixed(1), st, +w.toFixed(1), what === 'bat' ? app : '']);
      if (what === 'off' || (what === 'ac' && h < 8 && pct > 99)) continue;                      // a sleeping Mac records nothing
      const t = START + d * DAY + s, chg = st === 2, volt = +(11 + pct / 100 * 1.25 + (chg ? 0.3 : 0)).toFixed(3), sys = what === 'bat' ? w : r(5, 8), pw = what === 'bat' ? -w : chg ? w : 0;
      samples.push({ t, iso: new Date(t * 1000).toISOString(), pct: Math.round(pct), rawCap: Math.round(full * pct / 100), rawMax: Math.round(full), design: DESIGN, nominal: Math.round(full * 1.02), healthPct: +(full / DESIGN * 100).toFixed(1), healthNominalPct: +(full * 1.02 / DESIGN * 100).toFixed(1), voltage: volt, amperage: Math.round(pw / volt * 1000), powerW: +pw.toFixed(2), watts: +Math.abs(pw).toFixed(2), cycles, tempC: +(27 + w * 0.42 + (chg ? 1.5 : 0) + r(-0.4, 0.4)).toFixed(1), ac: what !== 'bat', charging: chg, full: what === 'ac', timeRemain: what === 'bat' ? Math.round(pct / 100 * wh / w * 60) : null, loadPct: +Math.min(100, sys / 26 * 100 + r(0, 6)).toFixed(1), topProc: app || 'WindowServer', topProcCpu: +Math.min(400, sys * 9 + r(0, 12)).toFixed(1), systemW: +sys.toFixed(2), adapterW: what === 'bat' ? 0 : +(sys + Math.max(0, pw)).toFixed(2) });
    }
    days.push(curve);
  }
  return { samples, days };
}
