// Makes what /joule/ needs from the Joule repository. Run after a Joule release, from this repository's root:
//   node scripts/joule/build.mjs ~/dev/joule
// 1. src/joule/month.json: the example month for the landscape.
// 2. public/joule/try/: Joule's own viewer and menu bar panel, unchanged except for paths, with stand-ins for the local server.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
process.env.TZ = 'UTC';
const app = path.resolve(process.argv[2] ?? '../../joule'), out = path.resolve('public/joule/try');
const { month } = await import('./month.mjs');
const { buildReport } = await import(path.join(app, 'lib/report.js'));
const { analyzeRates } = await import(path.join(app, 'lib/bucketRates.js'));
const { samples, days } = month();

// The landscape: one point every 15 minutes, as [percent, state, watts], and the apps by name.
const apps = [...new Set(days.flat().map(p => p[3]).filter(Boolean))];
fs.writeFileSync('src/joule/month.json', JSON.stringify({ apps, days: days.map(c => c.filter((_, i) => i % 3 === 0).concat([c.at(-1)]).map(p => [p[0], p[1], p[2], apps.indexOf(p[3])])) }));

let icons = null; try { icons = fs.readFileSync(path.join(out, 'data/icons.json'), 'utf8'); } catch { /* first run */ }
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'data'), { recursive: true });
const web = path.join(app, 'web'), at = '/joule/try';
const fix = s => s.replace(/(['"`(])\/(style\.css|main\.js|popover\.css|popover\.js|vendor\/|locales\/|help(?:\.en)?\.html|index\.html|flatViewport\.js|i18n\.js)/g, `$1${at}/$2`)
  .replace(/`\/help\./g, `\`${at}/help.`).replace(/<script src="\/api\/lang\.js"><\/script>/g, `<script src="${at}/standin.js"></script>`);
for (const f of ['index.html', 'help.html', 'help.en.html', 'popover.html', 'style.css', 'popover.css', 'main.js', 'popover.js', 'i18n.js', 'flatViewport.js', 'locales/en.json', 'locales/index.json', 'vendor/OrbitControls.js', 'vendor/three.module.js']) {
  const to = path.join(out, f); fs.mkdirSync(path.dirname(to), { recursive: true });
  let s = fs.readFileSync(path.join(web, f), 'utf8');
  if (!f.startsWith('vendor')) s = fix(s);
  if (f === 'main.js') { if (!s.includes("source: 'real', y:")) throw new Error('main.js: the starting data source moved'); s = s.replace("source: 'real', y:", "source: 'demo2', y:"); }   // open on the example
  if (f === 'index.html') s = s.replace('</head>', '  <style>#exampleBar button, .grp:has([data-group="source"]) { display: none !important }</style>\n</head>');
  if (f.endsWith('.html')) s = s.replace('<head>', '<head>\n  <meta name="robots" content="noindex" />');
  fs.writeFileSync(to, s);
}
fs.copyFileSync('scripts/joule/standin.js', path.join(out, 'standin.js'));
fs.copyFileSync('public/three/LICENSE', path.join(out, 'vendor/LICENSE'));
for (const level of ['rawcap', 'pct']) {
  fs.writeFileSync(path.join(out, `data/report-${level}.json`), JSON.stringify(buildReport(samples, { level })));
  for (const period of ['day', 'week', 'month']) {
    const a = analyzeRates(samples, { level, period, method: 'balance' });
    fs.writeFileSync(path.join(out, `data/rates-${level}-${period}.json`), JSON.stringify({ opt: a.opt, spans: a.spans, atoms: a.atoms, byBand: a.byBand, periods: a.periods, perCell: a.perCell }));
  }
}
fs.writeFileSync(path.join(out, 'data/spark.json'), JSON.stringify(samples.slice(-288).map(s => ({ t: s.t, pct: s.pct, w: s.watts, chg: s.charging }))));
// The menu bar shapes, as Joule draws them. The file comes from Joule on this Mac; keep the last one if it is not here.
const mine = path.join(process.env.HOME, 'Library/Application Support/joule/tray-preview.json');
if (fs.existsSync(mine)) { const j = JSON.parse(fs.readFileSync(mine, 'utf8')); j.glyphs.cur = j.glyphs.chg; j.states.cur = j.states.chg; icons = JSON.stringify(j); }
if (icons) fs.writeFileSync(path.join(out, 'data/icons.json'), icons);
const v = JSON.parse(fs.readFileSync(path.join(app, 'package.json'), 'utf8')).version, hash = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: app, encoding: 'utf8' }).trim();
fs.writeFileSync(path.join(out, 'data/version.json'), JSON.stringify({ version: v, hash }));
console.log(`Joule ${v} (${hash}): ${samples.length} samples, apps ${apps.join(', ')}`);
