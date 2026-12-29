// The play test: opens the built game in a real browser and plays it, as a new player would. Run it with `npm run play` after a build; `npm run play ferry` plays one part.
//   ferry  a new player goes online in Edmonds, walks from the street through the waiting hall onto the boat, sails, skips ahead, steps off the bus in
//          Port Angeles, turns down the tour, walks a block, takes a parked car and drives it; then comes back later and uses the title screen's shortcut to Port Angeles
//   reload the same crossing alone, on a tablet that is short of memory: the page reloads while Port Angeles loads
// It fails when a step takes too long, the player stops getting anywhere, or the page reports an error. A failure leaves a picture and a log in play-results/.
// The picture is not drawn while it plays (a machine without a graphics card needs a second for each), except for one at the end of each part, which must not be blank.
import fs from 'node:fs'; import path from 'node:path';
import sharp from 'sharp'; import { chromium } from 'playwright-core';
import { createServer } from '../../server/index.js';
import { BERTH, CABS, GATE, HALL, WALK, world } from '../../src/regions/edmonds/dock.ts';

const OUT = 'play-results', only = process.argv[2], T0 = Date.now(), clock = () => `${((Date.now() - T0) / 1000).toFixed(0).padStart(4)}s`;
if (!fs.existsSync('dist/index.html')) { console.error('Nothing to play: run npm run build first'); process.exit(1); }
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const { server, io, lobby } = createServer({ host: '127.0.0.1' }); await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const SITE = `http://127.0.0.1:${server.address().port}/`;
const here = '/opt/pw-browsers/chromium', exe = process.env.CHROME || (fs.existsSync(here) ? here : undefined);
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : { channel: 'chrome' }), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });

/** Runs in the page before the game does. The game shows its insides (G, D) to an address with ?debug; trips between maps drop that, so the page is told it is always there. */
function inside() {
  const has = URLSearchParams.prototype.has; URLSearchParams.prototype.has = function (k, ...a) { return k === 'debug' || has.call(this, k, ...a); };
  // the sky's clouds are marched a tile a frame whether or not the picture is drawn, which without a graphics card piles up minutes of work; they wait for a picture too, and then the whole sky is drawn at once
  const sky = setInterval(() => { const c = window.G?.world?.sky?.clouds; if (!c) return; clearInterval(sky); const draw = c.draw.bind(c); let first = true; c.draw = t => { if (first || window.drawOne) { first = false; draw(t); } }; window.skyNow = () => { c.c = -1; }; }, 20);
  let D; Object.defineProperty(window, 'D', { configurable: true, get: () => D, set: v => { D = v; const P = v.post, draw = P.render; P.render = (...a) => { if (!window.drawOne) return; window.drawOne = false; draw.apply(P, a); window.drawn = true; }; } });
  /** The ways from here to a place ahead, to either side and behind (turns, in radians). For a car they start with the one that needs the least steering. */
  window.waysOut = (p, yaw, roads, enough, turns) => {
    const G = window.G, net = G.game[roads ? 'gps' : 'ped'], ways = turns.map(turn => {
      let x = p.x + Math.sin(yaw + turn) * enough * 2, z = p.z + Math.cos(yaw + turn) * enough * 2; if (roads) [x, z] = net.snap(x, z); /* on a street, not in the harbor beside it */
      const way = net.find(p.x, p.z, x, z)?.p.slice(1) ?? []; while (roads && way.length > 1 && Math.hypot(way[0][0] - p.x, way[0][1] - p.z) < 14) way.shift(); /* a car cannot turn onto a point beside it */
      const a = way.length ? Math.atan2(way[0][0] - p.x, way[0][1] - p.z) - yaw : 0; return { turn, way, off: way.length ? Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) : 9 };
    }); return roads ? ways.sort((a, b) => a.off - b.off) : ways;
  };
  /** Walks (or drives) through a list of points with the keys a player has. Stops with a reason when no headway is made for a while. */
  window.goThrough = async (way, near, patience, enough = Infinity) => {
    const G = window.G, I = G.input, K = I.keys, car = () => G.veh.cur, at = () => car()?.pos ?? G.player.p, start = at().clone(), keys = [K.fwd, K.back, K.left, K.right, K.sprint]; let gone = 0;
    const press = on => { for (const k of keys) if (on.includes(k)) I.down.add(k); else I.down.delete(k); };
    try {
      const drove = !!car(); for (const [x, z] of way) { let best = Infinity, since = G.t; for (; ;) {
        if (drove && !car()) return { ok: false, why: 'thrown out of the car' };
        const p = at(), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz); gone = Math.hypot(p.x - start.x, p.z - start.z); if (gone >= enough) return { ok: true, gone: Math.round(gone) }; if (d < near) break;
        if (d < best - .4) { best = d; since = G.t; } else if (G.t - since > patience) return { ok: false, why: `stuck at ${p.toArray().map(v => v.toFixed(1))}, ${d.toFixed(1)} m short of ${x.toFixed(1)}, ${z.toFixed(1)}` };
        if (car()) { const a = Math.atan2(Math.sin(to - car().yaw), Math.cos(to - car().yaw)), v = car().speed, lost = G.t - since > 2.5 && Math.floor((G.t - since) / 2) % 2; press([lost || v > 9 || Math.abs(a) > .5 && v > 5 ? K.back : K.fwd, ...Math.abs(a) < .06 ? [] : [(a > 0) !== !!lost ? K.left : K.right]]); }
        else { G.player.cy = to + Math.PI; press(d > 3 ? [K.fwd, K.sprint] : [K.fwd]); }
        await new Promise(r => requestAnimationFrame(r));
      } } return { ok: true, gone: Math.round(gone) };
    } finally { press([]); }
  };
}
/** Errors that say nothing about the game: the weather services are out of reach on purpose. */
const FINE = [/api\.weather\.gov|open-meteo/, /GPU stall|GroupMarkerNotSet|swiftshader/i];

async function player(name, f) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, reducedMotion: 'reduce' }), page = await ctx.newPage(), log = [], bad = [];
  await ctx.addInitScript(inside); await ctx.route(u => !u.href.startsWith(SITE) && /^https?:/.test(u.protocol), r => r.abort());
  const note = (t, s) => { log.push(`${clock()} ${t}: ${s}`); if (t === 'error' && !FINE.some(q => q.test(s))) { bad.push(s); trouble(); } }; let trouble = () => { };
  page.on('console', m => note(m.type(), `${m.text()} ${m.type() === 'error' ? m.location().url : ''}`)); page.on('pageerror', e => note('error', e.stack ?? e.message)); page.on('crash', () => note('error', 'the page crashed')); page.on('framenavigated', q => { if (q === page.mainFrame()) note('page', q.url()); });
  let doing = 'start'; const say = s => { console.log(`${clock()} ${name.padEnd(6)} ${s}`); log.push(`${clock()} ${s}`); };
  const it = {
    page, say, /** One step with a name and a time limit (seconds). */
    async step(what, sec, g) { doing = what; const t = Date.now(); let k; const r = await Promise.race([g(), new Promise((_, no) => { k = setTimeout(() => no(new Error(`took more than ${sec} s`)), sec * 1000); trouble = () => no(new Error(`the page reported an error: ${bad[0]}`)); if (bad.length) trouble(); })]).finally(() => clearTimeout(k)); say(`${what} (${((Date.now() - t) / 1000).toFixed(1)} s)${typeof r === 'string' ? ' ' + r : ''}`); return r; },
    press: t => page.locator('#ui nav button', { has: page.locator('b', { hasText: new RegExp(`^${t}$`) }) }).click(),
    /** The first press on a new player's title screen, a choice, and a name. */
    async enter(choice) { await page.locator('#ui button.open').click(); await it.press(choice); await page.locator('#ui input.fld').first().fill('Tester'); await page.getByRole('button', { name: 'Done', exact: true }).click(); },
    /** Waits until the player can move. A title screen here means that a trip was forgotten. */
    async playing(region, trip) { await page.waitForFunction(([r, trip]) => { if (!location.search.includes(r) || !window.G) return false; if (trip && document.querySelector('.paTitle nav') && !document.querySelector('.paTitle.go')) throw new Error('ended up on the main menu'); const l = document.querySelector('.load'); if (/^Could not|driver reset|could not start/i.test(l?.textContent?.replace(/^.*?(?=Could|The|This)/, '') ?? '')) throw new Error(l.textContent); return G.playing && G.input.enabled && G.player.mode === 'foot'; }, [region, trip], { timeout: 0, polling: 200 }); },
    async go(way, near, patience = 6) { const r = await page.evaluate(([w, n, p]) => goThrough(w, n, p), [way, near, patience]); if (!r.ok) throw new Error(r.why); return `${r.gone} m`; },
    /** Sets off along the paths (or the roads) for one place after another until the player has got this far from the start. One blocked path is the map's business (tests/pa_walks.test.ts and others); four in a row is a player who is stuck. */
    async outing(roads, enough, near, patience) {
      const why = [], left = [0, 1.2, -1.2, 3]; while (left.length) { // ahead, to either side, and last the way it came; a car first takes the way that needs the least turning
        const r = await page.evaluate(async ([roads, left, enough, near, patience]) => {
          const c = G.veh.cur; if (roads && !c) return { turn: left[0], ok: false, why: 'no longer in the car' };
          const { turn, way } = waysOut(c?.pos ?? G.player.p, c?.yaw ?? G.player.yaw, roads, enough, left)[0]; return { turn, ...way.length ? await goThrough(way, near, patience, enough) : { ok: false, why: 'no way there' } };
        }, [roads, left, enough, near, patience]); left.splice(left.indexOf(r.turn), 1);
        if (r.ok && r.gone >= enough) return `${r.gone} m${why.length ? `, after: ${why.join('; ')}` : ''}`; why.push(r.why ?? `only ${r.gone} m`);
      } throw new Error(why.join('; '));
    },
    /** Waits for an action to be offered and presses its key. */
    async offered(label, key) { await page.waitForFunction(l => G.game.prompts.some(p => p.label.startsWith(l)), label, { timeout: 0, polling: 100 }); await page.keyboard.press(key); },
    /** One real picture, which must have something in it. */
    async picture(n) { await page.evaluate(() => { window.drawn = false; window.skyNow?.(); window.drawOne = true; }); await page.waitForFunction(() => window.drawn, null, { timeout: 0 }); const b = await page.locator('#c').screenshot({ path: path.join(OUT, `${name}-${n}.png`), timeout: 60000 }), { channels } = await sharp(b).stats(); if (Math.max(...channels.map(c => c.stdev)) < 12) throw new Error('the picture is blank'); },
  };
  try { await f(it); console.log(`${clock()} ok     ${name}`); return true; }
  catch (e) {
    console.log(`${clock()} FAIL   ${name}, at "${doing}": ${e.message.split('\n')[0]}`); if (process.env.GITHUB_ACTIONS) console.log(`::error title=Play test (${name})::${doing}: ${e.message.split('\n')[0]}`); fs.writeFileSync(path.join(OUT, `${name}.log`), log.join('\n') + `\nFAIL at ${doing}: ${e.stack}\n`);
    const now = await Promise.race([page.evaluate(() => window.G?.player ? JSON.stringify({ at: G.player.p.toArray().map(Math.round), mode: G.player.mode, frozen: G.player.frozen, scene: !!G.game?.scene, dialog: G.ui?.blocking, riding: G.veh?.cur?.type, stars: G.sec?.stars }) : 'no player yet').catch(() => 'unknown'), new Promise(ok => setTimeout(() => ok('no answer from the page'), 5000))]); console.log(`${clock()}        the player then: ${now}`);
    await page.screenshot({ path: path.join(OUT, `${name}-failed.png`), timeout: 20000 }).catch(() => { }); return false;
  } finally { await ctx.close(); }
}

// from the street through the hall, up the walkway and across the gate to the passenger deck
const ABOARD = [[HALL.s1 + 3, 60], [HALL.s0 + 2, 60], ...WALK.slice(1, -1).reverse(), [-127, CABS[0][2] + 1.5], [-127, CABS[0][2]] /* the last room's door */, [WALK[0][0], WALK[0][1]], [BERTH.s - GATE.z, BERTH.t + 9], [BERTH.s + 52, BERTH.t + 8.8]].map(p => world(p[0], p[1]));
async function crossing(it, choice, online) {
  const { page, step } = it;
  // the title screen shows before the town behind it has loaded, so a slow machine spends much of its loading time in the second step: the two share 90 seconds evenly
  await step('open the game', 45, async () => { await page.goto(SITE); await page.locator('#ui button.open').waitFor(); });
  await step(`press "${choice}"`, 45, async () => { await it.enter(choice); if (online) { await page.getByLabel('Month').selectOption('5'); await page.getByLabel('Day').fill('4'); await page.getByLabel('Year').fill('1990'); await page.getByLabel('State').selectOption('Washington'); await page.getByRole('button', { name: 'Continue' }).click(); await page.getByRole('button', { name: 'I agree' }).click(); } });
  await step('Edmonds loads', 90, () => it.playing('')); if (online !== await page.evaluate(() => G.net.on)) throw new Error(online ? 'not online' : 'online, though playing alone');
  await step('walk onto the ferry', 120, () => it.go(ABOARD, 1.2));
  await step('sail', 40, async () => { await it.offered('Sail to', 'e'); const x = await page.evaluate(() => G.player.p.x); await page.waitForFunction(x => G.player.p.x < x - 3, x, { timeout: 0 }); /* out to sea, standing still on the deck */ });
  await step('skip ahead', 40, async () => { await it.offered('Skip ahead', 'e'); await page.waitForURL(/region=pa/, { timeout: 0, waitUntil: 'commit' }); });
}
const PLAYS = {
  async ferry(it) {
    const { page, step } = it; await crossing(it, 'Play', true);
    await step('get off the bus in Port Angeles', 120, () => it.playing('region=pa', true)); if (!await page.evaluate(() => G.net.on)) throw new Error('no longer online');
    await step('meet Dot and go alone', 90, async () => { // a new player's guide (src/regions/pa/guide.ts) walks up and offers to show them around
      await page.locator('.dlg').waitFor({ timeout: 0 }); const no = page.locator('.dlg .opt button', { hasText: 'find my own way' }); while (!await no.count()) { await page.locator('.dlg').click(); await page.waitForTimeout(100); } await no.click(); await page.waitForFunction(() => G.s.stats.guide === 8 && !G.ui.blocking, null, { timeout: 0 });
    });
    await step('walk along the street', 100, () => it.outing(false, 25, 1.5, 4));
    // taking a parked car is a crime if an officer happens to see it, and then the police pull the player out in the middle of the drive. This part is about driving, so nobody is looking
    await page.evaluate(() => { G.sec.crime = () => { }; });
    // the game's own fast travel sets the player down beside a parked car next to a street. If it is boxed in, the player tries another, up to three
    for (let n = 0; ; n++) try {
      await step('get in a parked car', 60, async () => {
        const c = await page.evaluate(async nth => { const p = G.player.p, all = []; for (let i = -200; i <= 200; i += 10) for (let j = -200; j <= 200; j += 10) { const c = G.veh.parkedNear(p.x + i, p.z + j, 8); if (c && !all.includes(c)) all.push(c); }
          const off = c => { const [x, z] = G.game.gps.snap(c.x, c.z); return Math.hypot(x - c.x, z - c.z); }, free = c => !all.some(o => { const x = o.x - c.x, z = o.z - c.z, on = x * Math.sin(c.rot) + z * Math.cos(c.rot); return on > 1 && on < 20 && Math.hypot(x, z) ** 2 - on * on < 9; }) && [-1, 0, 1].every(k => !G.phys.castRay(new G.R.Ray({ x: c.x + Math.cos(c.rot) * k, y: c.y + .8, z: c.z - Math.sin(c.rot) * k }, { x: Math.sin(c.rot), y: 0, z: Math.cos(c.rot) }), 18, true, undefined, undefined, c.col)) /* no car and nothing else in front of it */, near = all.filter(free).sort((a, b) => off(a) - off(b)).slice(0, 12), hard = new Map(near.map(c => [c, waysOut(c, c.rot, true, 80, [0, 1.2, -1.2, 3])[0].off])), c = near.sort((a, b) => hard.get(a) - hard.get(b))[nth] /* close to a street that lies ahead of it */; if (!c) return null; await G.game.travel(c.x + Math.cos(c.rot) * 2, c.z - Math.sin(c.rot) * 2); return { type: c.type, at: [c.x, c.z], d: Math.hypot(G.player.p.x - c.x, G.player.p.z - c.z) }; }, n);
        if (!c) throw new Error('no parked car with room to pull out within 200 m'); await page.keyboard.press('f'); await page.waitForFunction(() => G.veh.cur, null, { timeout: 8000 }).catch(() => { throw new Error(`F does nothing ${c.d.toFixed(1)} m from a parked ${c.type}`); }); return `${c.type} at ${c.at.map(Math.round)}`;
      });
      await step('drive', 90, () => it.outing(true, 80, 7, 6)); break;
    } catch (e) { if (n > 1 || !/stuck|only/.test(e.message)) throw e; it.say(`could not drive off: ${e.message}`); }
    await step('get out', 20, async () => { await page.keyboard.press('f'); await page.waitForFunction(() => !G.veh.cur && G.player.mode === 'foot', null); });
    await step('look around', 60, () => it.picture('drove'));
    await step('come back later', 60, async () => { await page.evaluate(() => G.game.save()); await page.goto('about:blank'); await page.goto(SITE); await page.locator('#ui button.open').click(); await page.locator('.paTitle:not(.still) nav').waitFor(); });
    await step('press "Port Angeles" to skip the ferry', 30, async () => { await it.press('Port Angeles'); await page.waitForURL(/region=pa/, { timeout: 0, waitUntil: 'commit' }); });
    await step('back in Port Angeles', 120, () => it.playing('region=pa'));
    if (await page.evaluate(() => G.s.stats.guide) !== 8) throw new Error('Dot has forgotten that the tour was turned down');
  },
  async reload(it) {
    const { page, step } = it; await crossing(it, 'Play alone', false);
    await step('the page reloads on the way', 60, async () => { await page.waitForFunction(() => window.G?.veh, null, { timeout: 0 }); /* past the title screen, with the town half loaded */ await page.reload({ waitUntil: 'commit' }); });
    await step('get off the bus in Port Angeles', 120, () => it.playing('region=pa', true)); await step('look around', 60, () => it.picture('arrived'));
  },
};
const run = Object.entries(PLAYS).filter(([n]) => !only || n === only), ok = await Promise.all(run.map(([n, f]) => player(n, f)));
await browser.close(); lobby.close(); io.close(); server.close(); console.log(`${ok.filter(Boolean).length}/${ok.length} plays finished in ${clock().trim()}`); process.exit(ok.every(Boolean) ? 0 : 1);
