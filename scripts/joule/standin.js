// Joule's screens normally ask a small server on your Mac. On the web there is none, so this answers instead, from an invented month.
// Nothing about the visitor's own computer is read or sent.
(() => {
  const at = '/joule/try/', q = new URLSearchParams(location.search), lang = q.get('lang') === 'ko' ? 'ko' : 'en';
  window.JOULE_LANG = lang;
  try { localStorage.setItem('battLang', lang); localStorage.setItem('battViewerTheme', localStorage.getItem('battViewerTheme') || 'dark'); if (q.get('theme')) localStorage.setItem('battTheme', q.get('theme')); } catch { /* private window */ }
  // The month is written in UTC. Move it so its clock is the visitor's clock and its last day is the latest Sunday.
  const END = Date.UTC(2026, 10, 30) / 1000, now = new Date(), midnight = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 1000;
  const weeks = Math.round((midnight - END) / 604800) * 604800 - (((midnight - END) % 604800 + 604800) % 604800 >= 302400 ? 604800 : 0);
  const shift = weeks + now.getTimezoneOffset() * 60;
  const KEYS = new Set(['t', 'start', 'end', 'startT', 'endT', 'firstT', 'lastT', 'unplugT', 'asOfT', 't0', 't1']);
  const move = o => { if (Array.isArray(o)) o.forEach(move); else if (o && typeof o === 'object') for (const k in o) { if (typeof o[k] === 'number' && o[k] > 1.7e9 && KEYS.has(k)) o[k] += shift; else if (typeof o[k] === 'object') move(o[k]); } return o; };
  const real = window.fetch.bind(window), json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } });
  const file = async n => json(move(await (await real(`${at}data/${n}.json`)).json()));

  // The live panel: a Mac at work on battery, or charging when the page says so.
  let charging = q.get('power') === 'on', pct = charging ? 46.2 : 48.6, cfg = { lang, info: 4, colorize: true, low_pct: 20, high_pct: 80, widget: 'icon', glyph_xl: false, shortcut: false, digit_deco: true, bolt_style: 'classic', chg_fill: 'swap', small_unit: true, text_pct: true, text_time: false, text_w_sys: true, text_w_bat: false, w7_src: 'bat', text_temp: false, text_adp: false };
  const FULL = 4354, DESIGN = 4629, t0 = Date.now(), measure = { on: 0, off: 0 };
  const live = () => {
    const s = (Date.now() - t0) / 1000, sys = 12.6 + 2.1 * Math.sin(s / 7) + 0.9 * Math.sin(s / 2.3), pw = charging ? 31.5 - sys : -sys, volt = 11.62, p = pct + pw * s / 3600 / 49.6 * 100;
    return { t: Math.floor(Date.now() / 1000), pct: Math.round(p), rawCap: Math.round(FULL * p / 100), rawMax: FULL, design: DESIGN, nominal: 4441, healthPct: 94.1, healthNominalPct: 95.9, voltage: volt, amperage: Math.round(pw / volt * 1000), powerW: +pw.toFixed(2), watts: +Math.abs(pw).toFixed(2), cycles: 142, tempC: +(32.4 + Math.sin(s / 11) * 0.3).toFixed(1), ac: charging, charging, full: false, lowPower: false, timeRemain: Math.round((charging ? (100 - p) : p) / 100 * 49.6 / Math.abs(pw) * 60), loadPct: 38, topProc: 'zoom.us', topProcCpu: 61, systemW: +sys.toFixed(2), adapterW: charging ? 31.5 : 0, dcInV: charging ? 19.8 : 0, dcInA: charging ? 1.59 : 0, ppbrW: charging ? 0 : +(sys - 0.1).toFixed(2), ioregW: +(pw * 1.02).toFixed(2), ioregA: Math.round(pw * 1.02 / volt * 1000), smc: true, batLive: true, recording: true };
  };
  addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.joulePower) { charging = e.data.joulePower === 'on'; } });
  const ko = lang === 'ko';
  window.fetch = async (input, init) => {
    const u = new URL(typeof input === 'string' ? input : input.url, location.origin), p = u.pathname, g = k => u.searchParams.get(k);
    if (!p.startsWith('/api/')) return real(input, init);
    if (init && init.method === 'POST') {
      if (p === '/api/config') { try { Object.assign(cfg, JSON.parse(init.body)); } catch { /* ignore */ } parent.postMessage({ jouleConfig: cfg }, location.origin); }
      if (p === '/api/measure/start') measure.on = Date.now(), measure.off = 0;
      if (p === '/api/measure/stop') measure.off = Date.now();
      if (p === '/api/measure/reset') measure.on = measure.off = 0;
      if (p === '/api/height') { try { parent.postMessage({ jouleHeight: JSON.parse(init.body).h }, location.origin); } catch { /* ignore */ } }
      if (p === '/api/action') parent.postMessage({ jouleAction: init.body }, location.origin);
      return json({ ok: true });
    }
    const level = g('level') === 'pct' ? 'pct' : 'rawcap', period = ['week', 'month'].includes(g('period')) ? g('period') : 'day';
    if (p === '/api/report') return file(`report-${level}`);
    if (p === '/api/rates') return file(`rates-${level}-${period}`);
    if (p === '/api/version') return file('version');
    if (p === '/api/spark') { const all = await (await real(`${at}data/spark.json`)).json(), h = +g('h') || 24, part = all.slice(-h * 12), end = part.at(-1).t; part.forEach(x => { x.t += Math.floor(Date.now() / 1000) - end; }); return json(part); }
    if (p === '/api/live') return json(live());
    if (p === '/api/config') return json(cfg);
    if (p === '/api/procs') return json([['zoom.us', 41], ['Google Chrome', 28], ['WindowServer', 17], ['Slack', 9], ['Mail', 4]].slice(0, +g('n') || 5).map(([name, power], i) => ({ pid: 400 + i, name, power })));
    if (p === '/api/detail') return json({ condition: ko ? '정상' : 'Normal', designCycleCount: 1000, adapterWatts: charging ? 35 : null, adapterName: charging ? '35W USB-C Power Adapter' : null, adapterVoltage: charging ? 20 : null, adapter: charging ? { watts: 35, voltage: 20, current: 1.75, tech: 'usbc-pd', hvcMenu: [{ v: 5, a: 3 }, { v: 9, a: 3 }, { v: 15, a: 2.33 }, { v: 20, a: 1.75 }] } : null });
    if (p === '/api/measure') {
      if (!measure.on) return json({ state: 'idle' });
      const sec = Math.round(((measure.off || Date.now()) - measure.on) / 1000), adp = charging ? 31.5 : 0, sys = 12.6, wh = w => +(w * sec / 3600).toFixed(3), bal = adp - sys;
      return json({ state: measure.off ? 'stopped' : 'running', durSec: sec, gapSec: 0, adapterWh: wh(adp), systemWh: wh(sys), avgAdapterW: adp, avgSystemW: sys, balanceWh: wh(bal), balanceChgWh: wh(Math.max(0, bal)), balanceDisWh: wh(Math.max(0, -bal)), gaugeDeltaWh: wh(bal * 0.97), gaugeDeltaMah: Math.round(bal * 0.97 * sec / 3600 / 11.62 * 1000), differenceWh: wh(bal * 0.03), differencePct: null, peakSystemW: 15.6 });
    }
    if (p === '/api/tray-preview') return real(`${at}data/icons.json`);
    return json(null, 404);
  };
  // The viewer opens on the reader's own data; here that is the example.
  if (!/popover/.test(location.pathname)) document.addEventListener('DOMContentLoaded', () => { document.title = ko ? 'Joule 써 보기: 예시 한 달' : 'Try Joule: an example month'; });
})();
