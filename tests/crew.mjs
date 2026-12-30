// Port Angeles online: races and odd jobs that players do together (server/crew.js), first against a clock of our own, then over real connections.
import assert from 'node:assert/strict';
import { io } from 'socket.io-client';
import { createServer } from '../server/index.js';
import { PAPERS } from './papers.mjs';
import { AGAIN_MS, Crews, LINGER_MS, SHOW_MS, TOWN, stops } from '../server/crew.js';
import { COUNT_MS, FIELD, HIKE, JOBS, OPEN_MS } from '../server/gigs.js';
import { AIR, HIKES, airStops, rests } from '../server/rules.gen.js';
import { ground } from '../server/ground.js';
import { STATE } from '../server/validate.js';
let pass = 0; const t = async (name, fn) => { try { await fn(); pass++; console.log('ok  ', name); } catch (e) { console.error('FAIL', name, e); process.exitCode = 1; } };
const G = ground('pa'), LOOP = TOWN.courses['pa-loop'], [SX, SZ] = LOOP[0], at = (x, z, kind = 'car') => ({ x, z, kind });
/** A town with players standing where P says, and a clock. */
function town(...ids) { const P = Object.fromEntries(ids.map(i => [i, at(SX, SZ)])), c = new Crews(G), w = { P, c, now: 1e6, see: p => P[p] ?? null, tick(ms) { w.now += ms; return c.tick(w.now, w.see); }, open: (p, k = 'race', on = 'pa-loop') => c.open(p, k, on, P[p], w.now), join: (p, id) => c.join(p, id, P[p], w.now), to(p, x, z, ms = 0, kind = P[p].kind) { w.now += ms; P[p] = at(x, z, kind); return c.move(p, P[p], w.now); }, hand: (p, i) => c.hand(p, i, w.now), me: (p, q = p) => c.view(p).find(g => g.who.some(m => m.pid === q)), /** Drives a racer along the course at a speed in m/s. */ drive(p, from, upto, v = 30) { for (let i = from; i < upto; i++) { const [ax, az] = LOOP[i], [bx, bz] = LOOP[i + 1], d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / v / .1); for (let k = 1; k <= n; k++) w.to(p, ax + (bx - ax) * k / n, az + (bz - az) * k / n, 100); } } }; return w; }
const race = (...ids) => { const w = town(...ids), r = w.open(ids[0]); assert.ok(r.ok, r.err); for (const i of ids.slice(1)) assert.ok(w.join(i, r.id).ok); assert.ok(w.c.go(ids[0], w.now)); w.tick(1); assert.equal(w.me(ids[0]).phase, 'count'); w.tick(COUNT_MS); assert.equal(w.me(ids[0]).phase, 'run'); return w; };

await t('a race: open, join, count, run, and the first to the flag is first', () => {
  const w = race('a', 'b'); w.drive('a', 0, LOOP.length - 1); const q = w.me('b').who, A = q.find(m => m.pid === 'a'), B = q.find(m => m.pid === 'b'); assert.ok(A.time > 60000 && A.gate === LOOP.length - 1, JSON.stringify(A)); assert.deepEqual([B.time, B.gate], [0, 0]); assert.equal(w.me('a').n, 2);
  w.tick(LINGER_MS); assert.equal(w.me('b').phase, 'over'); w.P.a = at(SX, SZ); assert.ok(w.open('a').ok, 'opening another after a result'); w.tick(SHOW_MS); assert.equal(w.c.of.has('b'), false);
});
await t('nothing counts before the start, and checkpoints only count in order', () => {
  const w = town('a', 'b'), r = w.open('a'); w.join('b', r.id); w.c.go('a', w.now); w.tick(1); w.to('a', ...LOOP[1], 50); assert.equal(w.me('a').who[0].gate, 0); w.to('a', SX, SZ, 50); w.tick(COUNT_MS);
  w.drive('a', 0, 2); assert.equal(w.me('a').who[0].gate, 2); const [x, z] = LOOP[2]; for (let k = 0; k <= 40; k++) w.to('a', x + (LOOP[25][0] - x) * k / 40, z + (LOOP[25][1] - z) * k / 40, 1000); assert.ok(w.me('a').who[0].gate < 25, `cut across to ${w.me('a').who[0].gate}`);
});
await t('a teleport, other wheels or getting off takes a racer out; a gap in the line does not', () => {
  let w = race('a', 'b', 'c', 'd'); w.to('a', ...LOOP[8], 100); assert.equal(w.me('b', 'a'), undefined, 'teleported'); w.to('b', SX, SZ, 100, 'scooter'); assert.equal(w.c.of.has('b'), false, 'changed wheels'); w.to('c', SX, SZ, 100, ''); assert.equal(w.c.of.has('c'), false, 'flew'); assert.ok(w.c.of.has('d'));
  w = race('a', 'b'); w.drive('a', 0, 1); w.to('a', ...LOOP[4], 12000); assert.equal(w.me('a').who[0].gate, 4, 'lag'); assert.ok(w.c.leave('b', w.now)); w.drive('a', 4, LOOP.length - 1); assert.ok(w.me('a').who[0].time);
});
await t('a hike with friends: everybody waits for everybody, and each is paid the same', () => {
  const H = HIKES.find(h => h.id === 'high'), R = rests('high', HIKE.rests), w = town('a', 'b', 'c'); for (const p of 'abc') w.P[p] = at(H.p[0], H.p[1], 'foot'); w.P.c = at(SX, SZ, 'foot'); const walk = (p, i) => { const q = w.P[p], n = Math.ceil(Math.hypot(R[i].x - q.x, R[i].z - q.z) / 5); for (let k = 1; k <= n; k++) w.to(p, q.x + (R[i].x - q.x) * k / n, q.z + (R[i].z - q.z) * k / n, 1000, 'foot'); };
  assert.equal(w.open('c', 'hike', 'high').err, 'far'); w.now += AGAIN_MS; const r = w.open('a', 'hike', 'high'); assert.ok(r.ok, r.err); assert.ok(w.join('b', r.id).ok); assert.ok(w.c.go('a', w.now)); w.tick(1); assert.equal(w.me('a').phase, 'run'); const cur = () => w.me('a').stops.findIndex(s => !s.done);
  assert.equal(cur(), 1); walk('a', 1); assert.equal(cur(), 1, 'did not wait'); assert.ok(w.me('b').who.find(m => m.pid === 'a').here); walk('b', 1); assert.equal(cur(), 2); w.to('a', R[4].x, R[4].z, 100, 'foot'); w.to('b', R[2].x, R[2].z, 100, 'foot'); w.to('a', R[2].x, R[2].z, 100, 'foot'); assert.equal(cur(), 2, 'a teleport counted');
  w.now += 30000; for (let i = 2; i < R.length; i++) { w.to('a', w.P.a.x, w.P.a.z, 1000, 'foot'); walk('a', i); if (i === 3) { w.tick(HIKE.wait * 1000 + 1000); assert.equal(cur(), 4, 'waited for ever'); w.now += 1; w.P.b = { ...w.P.a }; w.c.mine('b').who.get('b').at = null; } w.to('b', w.P.b.x, w.P.b.z, 1000, 'foot'); if (i !== 3) walk('b', i); }
  const g = w.me('a'); assert.equal(g.phase, 'over', JSON.stringify(g.stops)); assert.equal(g.res.n, 2); const pay = w.c.wage('a', 'high'); assert.ok(pay > 25 && pay < 200, `$${pay}`); assert.equal(w.c.wage('b', 'high'), pay); assert.equal(w.c.wage('a', 'high'), 0, 'paid twice');
});
await t('the dash is run on foot, the others are not', () => {
  const D = TOWN.courses['pa-dash'], w = town('a', 'b'); w.P.a = at(...D[0]); assert.equal(w.open('a', 'race', 'pa-dash').err, 'kind'); w.P.a = at(...D[0], 'foot'); w.P.b = at(...D[0], 'foot'); const r = w.open('a', 'race', 'pa-dash'); assert.ok(r.ok, r.err); assert.ok(w.join('b', r.id).ok); w.c.go('a', w.now); w.tick(1); w.tick(COUNT_MS); for (let i = 1; i < D.length; i++) w.to('a', ...D[i], 19000); assert.ok(w.me('a').who[0].time > 1000, JSON.stringify(w.me('a').who)); w.P.a = at(SX, SZ, 'foot'); assert.equal(w.c.leave('a', w.now), true); w.now += AGAIN_MS; assert.equal(w.open('a').err, 'kind', 'ran a car race');
});
await t('only those at the line race; one alone has no race', () => {
  const w = town('a', 'b', 'c'), r = w.open('a'); w.join('b', r.id); w.join('c', r.id); w.P.c = at(0, 900); w.tick(OPEN_MS); assert.deepEqual(w.me('a').who.map(m => m.pid), ['a', 'b']); assert.equal(w.c.of.has('c'), false);
  const q = town('a', 'b'), s = q.open('a'); assert.equal(q.c.go('a', q.now), false, 'began alone'); q.join('b', s.id); assert.equal(q.c.go('b', q.now), false, 'a guest began it'); q.P.b = at(SX, SZ, 'scooter'); q.tick(OPEN_MS); assert.equal(q.c.all.size, 0);
});
await t('opening needs the right place, wheels and a little patience', () => {
  const w = town('a'); w.P.a = at(SX + 80, SZ); assert.equal(w.open('a').err, 'far'); w.P.a = at(SX, SZ, 'foot'); assert.equal(w.open('a').err, 'kind'); w.P.a = at(SX, SZ, ''); assert.equal(w.open('a').err, 'kind'); w.P.a = null; assert.equal(w.open('a').err, 'far'); w.P.a = at(SX, SZ); for (const on of ['constructor', 'nope', null, {}, 7]) assert.equal(w.open('a', 'race', on).err, 'bad'); assert.equal(w.open('a', 'x').err, 'bad');
  assert.ok(w.open('a').ok); assert.equal(w.open('a').err, 'busy'); w.c.leave('a', w.now); assert.equal(w.open('a').err, 'slow'); w.now += AGAIN_MS; assert.ok(w.open('a').ok); const ids = Array.from({ length: FIELD }, (_, i) => 'p' + i), v = town('z', ...ids), r = v.open('z'); assert.deepEqual(ids.map(i => v.join(i, r.id).err).filter(Boolean), ['full']);
});
await t('stops: enough for everyone, on real streets and dry sand', () => {
  for (let n = 1; n <= 4; n++) for (const on of Object.keys(JOBS)) for (let i = 0; i < 5; i++) { const L = stops(on, n, G); assert.ok(L.length >= Math.min(n, JOBS[on].most) && new Set(L.map(s => `${s.x},${s.z}`)).size === L.length, `${on} for ${n}: ${L.length}`); if (on === 'pizza') assert.equal(L.length, 1 + 2 * n); if (on === 'beach') { assert.equal(L.length, Math.min(24, 6 + 6 * n)); for (const s of L) assert.ok(G.at(s.x, s.z) > G.m.lake + .3); } }
});
/** Goes to a stop and stands there. */
const visit = (w, p, i) => { const s = w.me(p).stops[i]; w.to(p, s.x + 1, s.z, 200000); w.to(p, s.x + 1, s.z, 500); return w.hand(p, i); };
await t('a job shared by two: split up, paid the same, and no share without a stop', () => {
  const w = town('a', 'b', 'c'), [x, z] = JOBS.pizza.at; for (const p of 'abc') w.P[p] = at(x, z); const r = w.open('a', 'job', 'pizza'); w.join('b', r.id); w.c.go('a', w.now); w.tick(1); let g = w.me('a'); assert.deepEqual([g.phase, g.stops.length, g.n], ['run', 5, 2]); assert.ok(g.T > 60, `limit ${g.T}`); assert.equal(w.c.view('c')[0].stops.length, 0, 'strangers see no stops'); assert.ok(w.join('c', r.id).ok, 'joined late');
  assert.equal(w.hand('a', 0), false, 'from afar'); const s = g.stops[0]; w.to('a', s.x, s.z, 50); assert.equal(w.hand('a', 0), false, 'teleported there'); w.to('a', x, z, 50); assert.ok(visit(w, 'a', 0)); assert.equal(visit(w, 'b', 0), false, 'twice'); for (const i of [9, -1, .5, '1', null]) assert.equal(w.hand('a', i), false);
  assert.ok(visit(w, 'b', 1) && visit(w, 'a', 2) && visit(w, 'a', 3)); const q = w.me('b').stops[4]; w.to('b', q.x - 5, q.z, 200000); w.to('b', q.x, q.z, 200); assert.equal(w.hand('b', 4), false, 'driving past'); w.to('b', q.x, q.z, 500); assert.ok(w.hand('b', 4)); g = w.me('a'); assert.equal(g.phase, 'over'); assert.equal(g.res.n, 2); assert.deepEqual(g.who.map(m => m.done), [3, 2, 0]); assert.ok(g.res.base > 30 && g.res.tip === 0 && g.res.late, JSON.stringify(g.res));
});
await t('a ride each: only your own passenger, and theirs goes with whoever leaves', () => {
  const w = town('a', 'b', 'c'), [x, z] = JOBS.ride.at; for (const p of 'abc') w.P[p] = at(x, z); const r = w.open('a', 'job', 'ride'); w.join('b', r.id); w.c.go('a', w.now); w.tick(1); const g = w.me('a'), mine = g.stops.findIndex(s => s.by === 'a'), other = 1 - mine; assert.equal(g.stops.length, 2); assert.equal(w.join('c', r.id).err, 'gone'); assert.equal(visit(w, 'a', other), false); assert.ok(visit(w, 'a', mine)); assert.equal(w.me('a').phase, 'run'); w.c.leave('b', w.now); assert.equal(w.me('a').phase, 'over'); assert.equal(w.me('a').res.n, 1);
});
/** Someone in a plane at a spot, up in the air or on the ground, getting there in ms. */
const fly = (w, p, x, z, y, ms = 400000, ground = false) => { w.now += ms; w.P[p] = { x, y, z, ground, kind: 'plane' }; w.c.move(p, w.P[p], w.now); }, flight = (on, ...ids) => { const w = town(...ids), [x, z] = AIR.find(j => j.id === on).board; for (const p of ids) w.P[p] = { x, y: 88, z, ground: true, kind: 'foot' }; const r = w.open(ids[0], 'air', on); assert.ok(r.ok, r.err); for (const p of ids.slice(1)) assert.ok(w.join(p, r.id).ok); w.c.go(ids[0], w.now); w.tick(1); assert.equal(w.me(ids[0]).phase, 'run'); return w; };
await t('a sightseeing flight shared: rings only count in a plane, in the air and at their height', () => {
  const w = flight('tour', 'a', 'b'), S = w.me('a').stops, up = s => .96 + s.h; assert.deepEqual(S.map(s => s.k), ['ring', 'ring', 'ring', 'ring']); assert.ok(w.me('a').T > 200 && w.me('a').T < 900, `limit ${w.me('a').T}`);
  fly(w, 'a', S[0].x, S[0].z, up(S[0]) + 200); assert.equal(w.hand('a', 0), false, 'far above'); fly(w, 'a', S[0].x, S[0].z, up(S[0]), 5000, true); assert.equal(w.hand('a', 0), false, 'on the ground'); w.to('a', S[0].x, S[0].z, 5000, 'car'); assert.equal(w.hand('a', 0), false, 'in a car');
  fly(w, 'a', S[0].x + 60, S[0].z, up(S[0]) + 20, 5000); assert.ok(w.hand('a', 0)); assert.equal(w.hand('a', 0), false, 'twice'); fly(w, 'a', S[1].x, S[1].z, up(S[1]), 3000); assert.equal(w.hand('a', 1), false, 'faster than a plane'); fly(w, 'b', S[1].x, S[1].z, up(S[1])); assert.ok(w.hand('b', 1)); for (const i of [2, 3]) { fly(w, 'a', S[i].x, S[i].z, up(S[i])); assert.ok(w.hand('a', i)); }
  const g = w.me('b'), pay = AIR.find(j => j.id === 'tour').pay; assert.equal(g.phase, 'over'); assert.equal(g.res.n, 2); assert.equal(g.res.base, Math.round(pay * 1.25 / 2)); assert.equal(w.c.wage('b', 'tour'), g.res.base + g.res.tip); assert.equal(w.c.wage('b', 'tour'), 0, 'paid twice');
});
await t('a mail flight shared: down on the field and standing still', () => {
  const w = flight('mail', 'a', 'b'), S = w.me('a').stops; assert.equal(S.length, 2); fly(w, 'a', S[0].x, S[0].z, 90); assert.equal(w.hand('a', 0), false, 'flew over'); fly(w, 'a', S[0].x + 20, S[0].z, 80, 500, true); assert.equal(w.hand('a', 0), false, 'still rolling'); fly(w, 'a', S[0].x + 20, S[0].z, 80, 2000, true); assert.ok(w.hand('a', 0)); fly(w, 'b', S[1].x, S[1].z, 3, 400000, true); fly(w, 'b', S[1].x, S[1].z, 3, 500, true); assert.ok(w.hand('b', 1)); assert.equal(w.me('a').phase, 'over');
});
await t('a supply drop shared: a crate counts after flying over the spot, for a while; opening one needs the board and room', () => {
  const w = flight('drop', 'a', 'b', 'c'), S = w.me('a').stops; fly(w, 'a', S[0].x + 1000, S[0].z, 900); assert.equal(w.hand('a', 0), false, 'never over it'); fly(w, 'a', S[0].x + 100, S[0].z, 900, 20000); fly(w, 'a', S[0].x + 2500, S[0].z, 900, 40000); assert.ok(w.hand('a', 0), 'landed after the plane had gone on'); fly(w, 'b', S[1].x, S[1].z, 1500); w.now += 200000; assert.equal(w.hand('b', 1), false, 'long ago');
  const q = town('a', 'b', 'c', 'd'), [x, z] = AIR[0].board; q.P.a = { x: x + 200, y: 88, z, ground: true, kind: 'plane' }; assert.equal(q.open('a', 'air', 'mail').err, 'far'); q.P.a = { x, y: 88, z, ground: true, kind: 'car' }; assert.equal(q.open('a', 'air', 'mail').err, 'kind'); assert.equal(q.open('a', 'air', 'constructor').err, 'bad'); q.P.a = { x: x + 30, y: 88, z, ground: true, kind: 'plane' }; const r = q.open('a', 'air', 'mail'); assert.ok(r.ok, r.err); assert.ok(q.join('b', r.id).ok); assert.equal(q.join('c', r.id).err, 'full'); assert.equal(airStops(AIR[0]).length, 2);
});

const wait = ms => new Promise(r => setTimeout(r, ms)), ask = (s, d) => new Promise((ok, no) => s.timeout(3000).emit('crew', d, (e, r) => e ? no(e) : ok(r))), look = { shape: 'm0', outfit: 1, hair: 0, skin: 1 };
async function live(name, fn) {
  await t(name, async () => {
    const S = createServer({ softCap: 12, hardCap: 12, maxServers: 2, maxPerIp: 20, graceMs: 5000 }), open = []; await new Promise(r => S.server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${S.server.address().port}`;
    const join = async (n, d = {}) => { const s = io(url, { transports: ['websocket'], reconnection: false, forceNew: true }), got = { list: null, n: 0 }; open.push(s); s.on('crew', q => { got.list = q; got.n++; }); await new Promise((ok, no) => { s.on('connect', ok); s.on('connect_error', no); }); const r = await new Promise((ok, no) => s.timeout(3000).emit('join', { ...PAPERS, name: n, look, bid: n.repeat(32).slice(0, 32), region: 'pa', ...d }, (e, r) => e ? no(e) : ok(r))); assert.ok(r.ok, r.err); const p = { s, got, pid: r.pid, op: q => ask(s, q), /** A movement update, as a browser sends it. */ stand(x, z, mode = 8) { const b = Buffer.alloc(STATE); b.writeFloatLE(x, 0); b.writeFloatLE((G.at(x, z) ?? 0) + .2, 4); b.writeFloatLE(z, 8); b[16] = mode; b[17] = 1; s.emit('m', b); } }; return p; };
    try { await fn({ S, join }); } finally { open.forEach(s => s.disconnect()); S.lobby.close(); S.io.close(); await new Promise(r => S.server.close(r)); }
  });
}
await Promise.all([
live('over the line: everybody hears of a race, joins it and starts together', async ({ join }) => {
  const a = await join('Ann'), b = await join('Bob'); a.stand(SX, SZ); b.stand(SX, SZ); await wait(60); const r = await a.op({ op: 'open', k: 'race', on: 'pa-loop' }); assert.ok(r.ok, r.err); await wait(60); assert.equal(b.got.list[0].host, a.pid); assert.ok((await b.op({ op: 'join', id: r.id })).ok); assert.ok((await a.op({ op: 'go' })).ok); await wait(250); assert.deepEqual([a.got.list[0].phase, b.got.list[0].phase], ['count', 'count']); assert.equal(a.got.list[0].startAt, b.got.list[0].startAt);
  await wait(COUNT_MS + 200); assert.equal(b.got.list[0].phase, 'run'); const c = await join('Cid'); assert.equal((await c.op({ op: 'state' })).list[0].phase, 'run'); assert.equal((await c.op({ op: 'join', id: r.id })).err, 'gone'); b.s.disconnect(); await wait(400); assert.equal(a.got.list[0].who.length, 2, 'the seat is kept for a while'); await a.op({ op: 'quit' }); await wait(60); assert.equal(a.got.list[0].who.length, 1);
}),
live('over the line: a flying job begins for a player in a plane', async ({ join }) => {
  const a = await join('Ann'), [x, z] = AIR[0].board; a.stand(x + 20, z, 10); await wait(60); assert.equal((await a.op({ op: 'open', k: 'race', on: 'pa-loop' })).ok, false); const r = await a.op({ op: 'open', k: 'air', on: 'mail' }); assert.ok(r.ok, r.err); assert.ok((await a.op({ op: 'go' })).ok); await wait(250); assert.deepEqual([a.got.list[0].phase, a.got.list[0].stops.map(s => s.k).join()], ['run', 'land,land']);
}),
live('someone blocked neither hears of it nor gets in', async ({ join }) => {
  const a = await join('Ann'), b = await join('Bob'), c = await join('Cid'); const k = await new Promise(ok => a.s.emit('social', { op: 'block', pid: b.pid }, ok)); assert.ok(k.ok, JSON.stringify(k)); a.stand(SX, SZ); await wait(60); const r = await a.op({ op: 'open', k: 'race', on: 'pa-loop' }); assert.ok(r.ok, r.err); await wait(60); assert.equal(c.got.list.length, 1); assert.deepEqual(b.got.list, []); assert.deepEqual((await b.op({ op: 'state' })).list, []); assert.equal((await b.op({ op: 'join', id: r.id })).err, 'gone');
}),
live('odd requests are refused, and only Port Angeles has any of this', async ({ join }) => { const a = await join('Ann'); for (const d of [null, 'x', [], {}, { op: 'nope' }, { op: 'join' }, { op: 'join', id: 1e9 }, { op: 'join', id: '__proto__' }, { op: 'go' }, { op: 'hand', i: 0 }, { op: 'bump' }, { op: 'open', k: '__proto__', on: '__proto__' }]) assert.equal((await a.op(d)).ok, false, JSON.stringify(d)); const e = await join('Eve', { region: 'edmonds' }); assert.equal((await e.op({ op: 'state' })).ok, false); }),
]);
console.log(`crew: ${pass} passed`);
