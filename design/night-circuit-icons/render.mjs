// svg → png/512 + contact sheets, drawn by an isolated headless Chrome. Usage: node render.mjs <path to playwright-core>
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.argv[2]);
const b = await chromium.launch({ channel: 'chrome', headless: true }), names = fs.readdirSync('svg').map((f) => f.slice(0, -4)).sort();
fs.mkdirSync('png', { recursive: true });
const uri = (n) => `data:image/svg+xml;base64,${fs.readFileSync(`svg/${n}.svg`).toString('base64')}`;
await Promise.all(names.map(async (n) => { const p = await b.newPage({ viewport: { width: 512, height: 512 } }); await p.setContent(`<body style="margin:0;background:transparent"><img src="${uri(n)}" width=512 height=512>`); await p.waitForFunction(() => document.images[0].complete); await p.screenshot({ path: `png/${n}.png`, omitBackground: true }); await p.close(); }));
for (const g of ['a', 'b']) {
  const p = await b.newPage({ viewport: { width: 1320, height: 780 } }), set = names.filter((n) => n[0] === g);
  await p.setContent(`<!doctype html><body style="margin:0;padding:24px;background:#f3f1f8;font:600 20px system-ui,sans-serif;align-content:start;color:#2a2550;display:grid;grid-template-columns:repeat(3,1fr);gap:16px">${set.map((n) => `<div style="background:#fff;border-radius:18px;padding:10px 14px 14px"><div style="display:flex;align-items:end;gap:10px"><img src="${uri(n)}" width=270><div style="display:grid;justify-items:center;gap:8px;padding-bottom:20px"><img src="${uri(n)}" width=96><img src="${uri(n)}" width=48><img src="${uri(n)}" width=28></div></div><div style="display:flex;justify-content:space-between;align-items:center"><span>${n}</span><span style="background:#20222c;padding:4px 10px;border-radius:10px"><img src="${uri(n)}" width=44 style="display:block"></span></div></div>`).join('')}`);
  await p.waitForFunction(() => [...document.images].every((i) => i.complete)); await p.screenshot({ path: `sheet-${g}.png`, fullPage: true }); await p.close();
}
await b.close();
