// The film rig: opens the game in a headless browser, stops its clock and steps it one picture at a time, so a film comes out smooth however slow the machine is.
// Used by film.mjs. Needs the dev server (NO_HMR=1 npm run dev), because it reaches into the source's own modules.
import fs from 'node:fs'; import { chromium } from 'playwright-core';
const exe = process.env.CHROME || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const SOFT = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

/** Runs before the game does. The page's clock follows the real one until window.VT is set; from then on only the film moves it. */
function clock(at) {
  const D0 = Date.now(), P0 = performance.now(), now = performance.now.bind(performance), RealDate = Date, off = at - D0; window.VT = null; window.vtBase = 0;
  const ms = () => window.VT === null ? now() : window.VT; performance.now = ms; let k = D0 + off - P0; const wall = () => k + ms(); window.setWall = t => { k = t - ms(); }; // setWall: what time it is in town right now
  window.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(wall()); } static now() { return wall(); } };
  Element.prototype.requestPointerLock = () => Promise.resolve(); window.realNow = now;
  let r = 7; Math.random = () => { r = r + 0x6d2b79f5 | 0; let t = Math.imul(r ^ r >>> 15, 1 | r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; // the same crowd every time
}
export async function open({ site = 'http://127.0.0.1:5199', when, w = 1280, h = 720, quality = 'high', gpu = false, view = 1400 }) {
  const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : { channel: 'chrome' }), args: [...gpu ? [] : SOFT, '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--js-flags=--max-old-space-size=6000'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }), page = await ctx.newPage(); page.setDefaultTimeout(0);
  await ctx.route(u => !u.href.startsWith(site) && /^https?:/.test(u.protocol), r => r.abort());
  page.on('pageerror', e => console.log('page error:', e.message.slice(0, 300))); page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|weather/.test(m.text())) console.log('page:', m.text().slice(0, 300)); });
  await page.addInitScript(clock, new Date(when).getTime());
  await page.addInitScript(({ quality, view }) => { try { const s = JSON.parse(localStorage.getItem('uwsim.settings') ?? '{}'); localStorage.setItem('uwsim.settings', JSON.stringify({ ...s, quality, auto: false, tags: false, live: false, view })); localStorage.setItem('uwsim.age', 'yes'); } catch { } }, { quality, view });
  // nothing is drawn before the film starts
  await page.addInitScript(() => { let D; Object.defineProperty(window, 'D', { configurable: true, get: () => D, set: v => { D = v; const P = v.post, draw = P.render.bind(P); P.render = (...a) => { if (window.shoot) { window.shoot = false; draw(...a); window.shot?.(); } }; } }); });
  await page.goto(`${site}/?region=pa&debug`, { waitUntil: 'commit' });
  await page.locator('#ui button.open').click(); await page.locator('#ui nav button', { hasText: /Play alone|Port Angeles/ }).first().waitFor();
  const names = await page.locator('#ui nav button').allTextContents(); console.log('menu', names.join(' | '));
  await page.locator('#ui nav button', { has: page.locator('b', { hasText: /^Play alone$/ }) }).click();
  const f = page.locator('#ui input.fld').first(); await Promise.race([f.waitFor(), page.waitForFunction(() => window.G?.playing)]); if (await f.count()) { await f.fill('Camera'); await page.getByRole('button', { name: 'Done', exact: true }).click(); }
  await page.waitForFunction(() => window.G?.playing && G.input.enabled, null, { polling: 500 });
  await page.evaluate(() => { G.s.stats.guide = 8; G.r.setAnimationLoop(null); window.VT = window.realNow(); document.getElementById('ui').style.display = 'none'; });
  return { browser, page };
}
