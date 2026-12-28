// The movement referee on our own maps (server/move.js TOWN): what is refused, and that everything the game itself does online still passes.
import assert from 'node:assert/strict';
import { io } from 'socket.io-client';
import { createServer } from '../server/index.js';
import { PAPERS } from './papers.mjs';
import { ground } from '../server/ground.js';
import { Referee, TOWN } from '../server/move.js';
import { STATE } from '../server/validate.js';

const G = ground('pa'), HZ = 12, MODE = { foot: 0, board: 1, bike: 3, fly: 5, glide: 6, bus: 7, car: 8, transit: 9, plane: 10 }; let pass = 0;
const test = async (name, fn) => { try { await fn(); pass++; console.log('ok  ', name); } catch (e) { console.error('FAIL', name, e); process.exitCode = 1; } };
const at = (x, z, o = {}) => { const b = Buffer.alloc(STATE); b.writeFloatLE(x, 0); b.writeFloatLE((G.at(x, z) ?? 0) + (o.up ?? .1), 4); b.writeFloatLE(z, 8); b[14] = o.car ?? 0; b[16] = MODE[o.mode ?? 'foot']; b[17] = o.air ? 0 : 1; b[25] = o.gear ? 2 : 0; return b; };
// a fresh referee with somebody standing at x, z, and a clock of its own
const stood = (x = -52, z = -165) => { const r = new Referee(G, true); let now = 1e6; const c = { r, get now() { return now; }, wait: s => { now += s * 1000; }, put: (x, z, o) => r.check(at(x, z, o), now), tp: (x, z) => r.teleport(x, G.at(x, z), z, now),
  /** Goes from here at v m/s for s seconds in a straight line. Returns the share of updates accepted. */ go(x, z, v, s, o = {}, dx = 1, dz = 0) { let ok = 0; const n = Math.round(s * HZ); for (let i = 1; i <= n; i++) { now += 1000 / HZ; const l = Math.hypot(dx, dz), d = v * i / HZ; if (r.check(at(x + dx / l * d, z + dz / l * d, o), now)) ok++; } return ok / n; } }; assert.ok(c.put(x, z)); return c; };

await test('running, riding, driving and flying with S.S. at the speeds the game has are fine', () => {
  for (const [v, s, o] of [[6.6, 120, {}], [7.4, 60, {}], [13, 25, {}], [20, 60, { mode: 'board' }], [13, 90, { mode: 'bike' }], [67.05, 40, { mode: 'car' }], [16, 90, { mode: 'transit' }], [130, 12, { mode: 'fly', up: 150, air: true }]]) { const c = stood(-900, 600); if (o.mode === 'fly') for (let y = 0; y <= 150; y += 5) { c.wait(1 / HZ); assert.ok(c.put(-900, 600, { ...o, up: y })); } assert.equal(c.go(-900, 600, v, s, o), 1, `${JSON.stringify(o)} ${v} m/s`); }
});
await test('being quick on foot for a moment is fine, and keeping it up is not', () => { const c = stood(-1500, 600); assert.equal(c.go(-1500, 600, 18, 8), 1); const d = stood(-1500, 600); d.go(-1500, 600, 18, 120); const far = d.r.home.x + 1500; assert.ok(far > 300 && far < 120 * TOWN.pace + TOWN.ahead + 1, `${far} m, not 2160`); });
await test('refused updates do not add up to extra speed', () => { const c = stood(-1500, 600); c.go(-1500, 600, 75, 20); const far = c.r.home.x + 1500; assert.ok(far <= 20 * 20 + 46, `${far} m in 20 s on foot`); });
await test('a quiet line of a minute does not count against a runner', () => { const c = stood(-900, 600); c.wait(60); assert.ok(c.put(-900 + 390, 600)); });
await test('gear, the glider, the Royale bus and the secret car give nothing in town', () => {
  for (const o of [{ gear: true, up: 40, air: true }, { mode: 'glide', up: 40, air: true }, { mode: 'bus' }]) assert.ok(stood(-900, 600).go(-900, 600, 60, 20, o) < .4, JSON.stringify(o)); assert.ok(stood(-900, 600).go(-900, 600, 140, 20, { mode: 'car', car: 35 }) < .6);
});
await test('a plane may dive as fast as it can and stay up, no faster, and is no way to win a job on foot', () => { const c = stood(-900, 600), t = c.now; c.wait(1); assert.equal(c.go(-900, 600, 94, 40, { mode: 'plane', up: 100, air: true }), 1); assert.ok(!c.r.straight(t)); assert.ok(stood(-900, 600).go(-900, 600, 200, 20, { mode: 'plane', up: 150, air: true }) < .7); });
await test('flying is held to the speed S.S. has', () => { assert.ok(stood(-900, 600).go(-900, 600, 300, 10, { mode: 'fly', up: 150, air: true }) < .6); });
await test('hidden in a chess or mog battle is fine for as long as it takes, but not up in the sky', () => { const c = stood(); assert.equal(c.go(-52, -165, 0, 120, { mode: 'bus', air: true }), 1); assert.equal(c.put(-52, -165, { mode: 'bus', up: 25 }), true); assert.equal(c.put(-52, -165, { mode: 'bus', up: 90 }), false); });
await test('standing on a roof or a bridge is fine, on nothing far above it is not', () => { assert.ok(new Referee(G, true).check(at(-52, -165, { up: 40 }), 1)); assert.equal(new Referee(G, true).check(at(-52, -165, { up: 90 }), 1), false); });
await test('a few trips in a row are fine, then they wait, without counting as cheating', () => {
  const c = stood(), P = [[128, -217], [-554, -441], [950, 202], [-52, -165], [253, 51]]; let n = 0, i = 0; for (; i < 5; i++) { c.wait(3); c.tp(...P[i]); if (c.put(...P[i])) n++; else break; }
  assert.equal(n, TOWN.trips - 1, 'arriving took the first'); assert.equal(c.r.why, 'trips'); assert.equal(c.r.bad.length, 0); assert.ok(c.put(...P[i - 1]), 'still where they were'); assert.equal(c.r.why, '');
});
await test('short hops, such as getting off a bus or into a home, are not trips', () => { const c = stood(); for (let i = 0; i < 12; i++) { const x = i % 2 ? -52 : 40; c.wait(1); c.tp(x, -165); assert.ok(c.put(x, -165)); } });
await test('a trip cannot end off the map', () => { const c = stood(); c.r.teleport(60000, 5, 60000, c.now); assert.equal(c.r.check(at(60000, 60000), c.now), false); assert.equal(c.r.bad.length, 1); });
await test('straight() tells a run from a shortcut', () => {
  const c = stood(-900, 600), t = c.now; c.wait(1); assert.equal(c.go(-900, 600, 6, 5), 1); assert.ok(c.r.straight(t)); c.wait(1); assert.ok(c.put(-870, 600, { mode: 'fly', up: 20, air: true })); assert.ok(!c.r.straight(t)); c.wait(1); const u = c.now; c.wait(1); c.tp(128, -217); assert.ok(c.put(128, -217)); assert.ok(!c.r.straight(u)); assert.ok(c.r.straight(c.now));
});
await test('the campus tests keep the original rules', () => { const r = new Referee(ground('uw'), false); assert.ok(r.straight(1)); for (let i = 0; i < 9; i++) assert.ok(r.trip(0, 0, 1)); });

// ---------------- through the real server
const wait = ms => new Promise(r => setTimeout(r, ms)), S = createServer({ graceMs: 400 }), open = []; await new Promise(r => S.server.listen(0, '127.0.0.1', r));
const join = async (d = {}) => { const s = io(`http://127.0.0.1:${S.server.address().port}`, { transports: ['websocket'], reconnection: false, forceNew: true }); open.push(s); await new Promise(r => s.once('connect', r)); const r = await s.timeout(3000).emitWithAck('join', { ...PAPERS, name: 'T', look: { shape: 'm0', outfit: 1, hair: 0, skin: 1 }, region: 'pa', ...d }); return { s, r, m: () => S.lobby.find(r.token)?.member }; };
await test('leaving and joining again does not give more trips, and nobody is thrown out for it', async () => {
  let n = 0, a; const spots = [[-52, -165], [950, 202], [-554, -441], [253, 51], [128, -217], [-52, -165]];
  for (const p of spots) { a = await join(); assert.ok(a.r.ok, a.r.err); a.s.emit('m', at(...p)); await wait(60); if (a.m().state) n++; if (p !== spots.at(-1)) { a.s.emit('leave'); await wait(20); } }
  assert.equal(n, TOWN.trips); assert.ok(a.s.connected); S.lobby.trips.clear();
});
await test('the browser hears why a trip did not happen', async () => { const a = await join(); a.s.emit('m', at(-52, -165)); await wait(60); const ref = a.m().ref; while (ref.trips.take()); const f = new Promise(r => a.s.once('fix', r)); a.s.emit('tp', { x: 950, y: G.at(950, 202), z: 202 }); a.s.emit('m', at(950, 202)); const d = await f; assert.equal(d.why, 'trips'); assert.ok(Math.abs(d.x + 52) < .1); S.lobby.trips.clear(); });
await test('a body cannot be drawn across town from its player', async () => {
  const a = await join(), b = await join(); b.s.emit('m', at(950, 202)); a.s.emit('m', at(-52, -165)); await wait(80); let n = 0; b.s.on('pz', () => n++); const pose = (x, z) => { const p = Buffer.alloc(176); p.writeDoubleLE(Date.now(), 0); p.writeFloatLE(x, 8); p.writeFloatLE(5, 12); p.writeFloatLE(z, 16); return p; };
  a.s.emit('pz', pose(950, 202)); await wait(80); assert.equal(n, 0); a.s.emit('tp', { x: 940, y: G.at(940, 202), z: 202 }); a.s.emit('m', at(940, 202)); a.s.emit('pz', pose(941, 202)); await wait(120); assert.equal(n, 1);
});
open.forEach(s => s.disconnect()); S.lobby.close(); S.io.close(); S.server.close();
await test('standing on the mountain road and at its lots is fine: the server has the ground the game draws there', () => {
  assert.ok(Math.abs(G.at(-5148, 16509) - 1592) < .5, `the lot at Hurricane Ridge: ${G.at(-5148, 16509)}`); const m = G.m.ridge; let n = 0; for (const [i, [cx, cz]] of m.k.entries()) { const y = G.at(cx * 128 + 64, cz * 128 + 64), [lo, s] = m.b[i]; if (!G.tile(cx * 128 + 64, cz * 128 + 64)) continue; if (y >= lo - .1 && y <= lo + s * 65535) n++; } assert.ok(n > m.k.length * .9, `${n} of ${m.k.length} tiles`);
});
await test('somebody put out of a plane in the air by a slow line may fall, but not stay up there', () => {
  const fly = () => { const c = stood(-900, 600); c.wait(1); assert.ok(c.go(-900, 600, 0, 20, { mode: 'plane', up: 390, air: true }) > .5); return c; }, x = -900;
  const c = fly(); let ok = 0; for (let i = 0; i < 60; i++) { c.wait(1 / HZ); if (c.put(x, 600, { up: 389 - i * 4, air: true })) ok++; } assert.equal(ok, 60);
  const d = fly(); let last = true; for (let i = 0; i < 40 * HZ; i++) { d.wait(1 / HZ); last = d.put(x, 600, { up: 389, air: true }); } assert.equal(last, false); assert.equal(fly().put(x, 600, { up: 389 }), false);
});
console.log(`${pass} movement checks passed`); setTimeout(() => process.exit(process.exitCode ?? 0), 50);

