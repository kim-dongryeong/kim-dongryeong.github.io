// Pictures for /joule/: the landscape without WebGL, the viewer before it is opened, and the two link previews.
// Start the site (npx astro dev --port 4745), then: PLAYWRIGHT=/path/to/playwright-core CHROME=/path/to/chrome node scripts/joule/shots.mjs
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright-core');
const base = process.env.BASE || 'http://localhost:4745', out = new URL('../../public/joule/img/', import.meta.url).pathname;
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = async (path, o) => { const p = await (await b.newContext(o)).newPage(); await p.goto(base + path); return p; };
const webp = (name, q = 82) => { execFileSync('cwebp', ['-quiet', '-q', String(q), `${out}${name}.png`, '-o', `${out}${name}.webp`]); rmSync(`${out}${name}.png`); };
const still = async () => {
  const p = await page('/joule/', { viewport: { width: 1440, height: 1020 }, reducedMotion: 'reduce' });
  await p.addStyleTag({ content: '.stage{height:600px!important}.marks{display:none}astro-dev-toolbar{display:none}' }); await p.waitForTimeout(3500);
  await p.locator('#stage').screenshot({ path: `${out}still.png` }); webp('still');
};
const viewer = async l => {
  const p = await page(`/joule/try/index.html?lang=${l}`, { viewport: { width: 1440, height: 810 }, locale: l === 'ko' ? 'ko-KR' : 'en-US' });
  await p.waitForTimeout(6000); await p.screenshot({ path: `${out}viewer-${l}.png` }); webp(`viewer-${l}`);
};
const og = async l => {
  const p = await page(l === 'ko' ? '/joule/ko/' : '/joule/', { viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
  await p.addStyleTag({ content: 'astro-dev-toolbar,.lead,.deck,.cap,.marks,.lang,.chip,.get,.nav nav{display:none!important}.hero{position:relative;min-height:630px!important;padding:0!important}.film{position:static!important}.stage{position:absolute!important;left:240px;right:-60px;bottom:-40px;height:560px!important}.nav,h1{position:relative;z-index:2;background:none!important}.hero h1{font-size:88px!important;padding-top:4px!important}.nav{padding-block:18px 0!important}.brand{font-size:34px!important}.brand img{width:48px!important;height:48px!important}' });
  await p.waitForTimeout(3500); await p.screenshot({ path: `${out}og-${l}.jpg`, type: 'jpeg', quality: 88 });
};
await Promise.all([still(), viewer('en'), viewer('ko'), og('en'), og('ko')]);
await b.close();
