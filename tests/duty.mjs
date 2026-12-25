// Town Roleplay servers: the kinds of server (server/modes.js) and the taxi (server/duty.js), first against a clock of our own, then over real connections.
import assert from 'node:assert/strict';
import { io } from 'socket.io-client';
import { createServer } from '../server/index.js';
import { PAPERS } from './papers.mjs';
import { AGAIN_MS, COME_MS, Duty, SHOW_MS, WAIT_MS, placeName } from '../server/duty.js';
import { BOUNTY, CATCH_MS, FLEE_MS, JOBS, PATROL_NO, price, TICKET, TICKETS, TIP, TRUCK_NO } from '../server/fares.js';
import { TOWN } from '../server/crew.js';
import { SPOT } from '../server/gigs.js';
import { ground } from '../server/ground.js';
import { cleanMode, modesOf } from '../server/modes.js';
import { STATE } from '../server/validate.js';
let pass = 0; const t = async (name, fn) => { try { await fn(); pass++; console.log('ok  ', name); } catch (e) { console.error('FAIL', name, e); process.exitCode = 1; } };
const G = ground('pa'), A = SPOT.veterans, B = SPOT.college, at = (x, z, kind = 'car') => kind === 'patrol' ? { x, z, kind: 'car', car: PATROL_NO } : kind === 'truck' ? { x, z, kind: 'car', car: TRUCK_NO } : { x, z, kind, car: kind === 'car' ? 3 : -1 };
function town() {
  const P = {}, D = new Duty(G), w = { P, D, now: 1e6, apart: () => false, tick(ms = 0) { w.now += ms; return D.tick(w.now, p => P[p] ?? null, (a, b) => w.apart(a, b)); }, put(p, x, z, kind = 'car', ms = 1000) { w.now += ms; P[p] = at(x, z, kind); return D.move(p, P[p], w.now); },
    /** Drives p in a straight line at 20 m/s, then stands there. */ drive(p, x, z) { const a = P[p], d = Math.hypot(x - a.x, z - a.z), n = Math.ceil(d / 20), k = a.car === TRUCK_NO ? 'truck' : a.car === PATROL_NO ? 'patrol' : a.kind; for (let i = 1; i <= n; i++) { w.put(p, a.x + (x - a.x) * i / n, a.z + (z - a.z) * i / n, k); w.tick(); } for (let i = 0; i < 3; i++) { w.put(p, x, z, k); w.tick(); } },
    call: (p, x = B.x, z = B.z) => D.call(p, P[p], x, z, w.now), ride: p => D.mine(p) }; return w;
}
const pair = () => { const w = town(); assert.ok(w.D.start('d', 'taxi').ok); w.put('d', A.x + 200, A.z); w.P.p = at(A.x, A.z, 'foot'); const r = w.call('p'); assert.ok(r.ok, r.err); w.id = r.id; return w; };

await t('kinds of server: roleplay only in Port Angeles, anything odd is the usual kind', () => {
  assert.deepEqual(modesOf('pa'), ['hang', 'roleplay']); assert.deepEqual(modesOf('edmonds'), ['hang']); assert.equal(cleanMode('roleplay', 'pa'), 'roleplay'); for (const m of ['roleplay', '__proto__', null, {}, 'royale']) assert.equal(cleanMode(m, 'edmonds'), 'hang'); assert.equal(cleanMode('constructor', 'pa'), 'hang');
});
await t('a ride: called, taken, picked up, dropped off, and paid by the way driven', () => {
  const w = pair(), { D } = w; assert.equal(D.view('d').rides.length, 1); assert.equal(D.view('d').rides[0].to.n, 'Peninsula College'); assert.ok(D.take('d', w.id, w.now).ok); assert.equal(D.hop('p', w.P.p, w.now).err, 'far'); w.drive('d', A.x + 4, A.z); assert.ok(D.hop('p', w.P.p, w.now).ok); assert.equal(w.ride('d').phase, 'ride');
  w.drive('d', B.x, B.z); const [r] = D.due.splice(0), far = Math.hypot(B.x - A.x - 4, B.z - A.z); assert.ok(r?.res.done, 'not finished'); assert.ok(Math.abs(r.res.fare - price(far)) <= 1, `${r.res.fare} for ${far} m`); assert.equal(r.res.tip, Math.round(r.res.fare * TIP)); assert.equal(D.mine('p'), null); w.tick(SHOW_MS + 1); assert.equal(D.all.size, 0);
});
await t('circles earn no more, and a teleport counts for nothing', () => {
  let w = pair(); w.D.take('d', w.id, w.now); w.drive('d', A.x + 4, A.z); w.D.hop('p', w.P.p, w.now); for (let i = 0; i < 20; i++) { w.drive('d', A.x + 600, A.z); w.drive('d', A.x + 4, A.z); } w.drive('d', B.x, B.z); const r = w.D.due[0].res; assert.ok(r.fare <= price(Math.hypot(B.x - A.x, B.z - A.z) * 1.81), `${r.fare}`);
  w = pair(); w.D.take('d', w.id, w.now); w.drive('d', A.x + 4, A.z); w.D.hop('p', w.P.p, w.now); w.put('d', B.x, B.z); w.tick(5000); assert.deepEqual([w.D.due[0].res.fare, w.D.due[0].res.tip], [0, 0]);
});
await t('getting out early pays the way so far without a tip; a driver who leaves the car ends it', () => {
  const go = () => { const w = pair(); w.D.take('d', w.id, w.now); w.drive('d', A.x + 4, A.z); w.D.hop('p', w.P.p, w.now); w.drive('d', A.x + 700, A.z); return w; }; let w = go(); assert.ok(w.D.quit('p', w.now).ok); let r = w.D.due[0].res; assert.ok(r.fare > 5 && r.tip === 0 && !r.done);
  w = go(); w.put('d', A.x + 720, A.z); assert.equal(w.D.quit('p', w.now).err, 'moving'); w.put('d', A.x + 720, A.z, 'foot'); assert.equal(w.D.due[0].res.done, false); w = go(); w.tick(20000); assert.equal(w.D.due.length, 1, 'a driver whose line went quiet'); w = go(); w.D.gone('p', w.now); assert.equal(w.D.due.length, 1);
});
await t('bumps take from the tip', () => { const w = pair(); w.D.take('d', w.id, w.now); assert.equal(w.D.bump('d'), false); w.drive('d', A.x + 4, A.z); w.D.hop('p', w.P.p, w.now); assert.equal(w.D.bump('p'), false); w.D.bump('d'); w.drive('d', B.x, B.z); const r = w.D.due[0].res; assert.equal(r.tip, Math.round(r.fare * TIP * .75)); });
await t('what is refused: no driver, water, too near, on wheels, two at once, a full job', () => {
  const w = town(); w.P.p = at(A.x, A.z, 'foot'); assert.equal(w.call('p').err, 'none'); w.D.start('d', 'taxi'); assert.equal(w.call('p', A.x + 50, A.z).err, 'near'); assert.equal(w.call('p', 400, -1500).err, 'where', 'the harbor'); assert.equal(w.call('p', NaN, 0).err, 'where'); assert.equal(w.call('p', 9e7, 0).err, 'where'); w.P.p = at(A.x, A.z, 'car'); assert.equal(w.call('p').err, 'none', 'in a car that is a tow, and nobody tows'); w.P.p = at(A.x, A.z, 'bike'); assert.equal(w.call('p').err, 'foot'); w.P.p = null; assert.equal(w.call('p').err, 'foot');
  w.P.p = at(A.x, A.z, 'foot'); assert.ok(w.call('p').ok); assert.equal(w.call('p').err, 'busy'); assert.equal(w.D.start('p', 'taxi').err, 'busy'); assert.ok(w.D.quit('p', w.now).ok); assert.equal(w.call('p').err, 'slow'); w.now += AGAIN_MS; assert.ok(w.call('p').ok); for (const j of ['constructor', null, 'mayor']) assert.equal(w.D.start('x', j).err, 'bad'); for (let i = 1; i < JOBS.taxi.most; i++) assert.ok(w.D.start('d' + i, 'taxi').ok); assert.equal(w.D.start('z', 'taxi').err, 'full');
});
await t('nobody waits for ever, and a driver who drops a call is not offered it again', () => {
  let w = pair(); w.D.start('e', 'taxi'); w.put('e', A.x, A.z + 50); w.D.take('d', w.id, w.now); assert.equal(w.D.take('e', w.id, w.now).err, 'gone'); w.D.quit('d', w.now); assert.equal(w.D.view('d').rides.length, 0); assert.equal(w.D.view('e').rides.length, 1); w.D.take('e', w.id, w.now); w.tick(COME_MS + 1); assert.equal(w.ride('p').phase, 'wait'); w.tick(WAIT_MS + 1); assert.equal(w.ride('p'), null);
  w = pair(); w.D.stop('d', w.now); w.tick(); assert.equal(w.D.all.size, 0, 'the last driver went home'); w = pair(); w.D.take('d', w.id, w.now); w.P.p = at(A.x + 60, A.z, 'foot'); assert.ok(w.tick()); assert.equal(w.ride('d').from.x, A.x + 60, 'walked on');
});
await t('someone blocked is neither shown nor driven', () => { const w = pair(); assert.equal(w.D.view('d', p => p === 'p').rides.length, 0); w.D.take('d', w.id, w.now); w.apart = () => true; w.tick(); assert.equal(w.ride('d'), null); });
await t('a tow: only from a car, only by a tow truck, and paid by its own prices', () => {
  const w = town(); w.D.start('d', 'tow'); w.D.start('x', 'taxi'); w.put('d', A.x + 200, A.z, 'car'); w.P.p = at(A.x, A.z, 'truck'); assert.equal(w.call('p').err, 'foot', 'a truck on a truck'); w.P.p = at(A.x, A.z, 'car'); const c = w.call('p'); assert.ok(c.ok, c.err); assert.equal(w.D.view('x').rides.length, 0, 'a taxi hears of it'); assert.equal(w.D.view('d').rides[0].job, 'tow'); assert.equal(w.D.take('x', c.id, w.now).err, 'gone'); assert.ok(w.D.take('d', c.id, w.now).ok);
  w.drive('d', A.x + 6, A.z); assert.equal(w.D.hop('p', w.P.p, w.now).err, 'far', 'loaded on a plain car'); w.put('d', A.x + 6, A.z, 'truck'); w.put('d', A.x + 6, A.z, 'truck'); assert.equal(w.D.hop('p', at(A.x, A.z, 'foot'), w.now).err, 'far', 'without their car'); assert.ok(w.D.hop('p', w.P.p, w.now).ok); assert.deepEqual(w.D.view('x').up, [['p', 'd']]);
  w.drive('d', B.x, B.z); const [r] = w.D.due; assert.ok(r.res.done); assert.ok(Math.abs(r.res.fare - price(Math.hypot(B.x - A.x - 6, B.z - A.z), 'tow')) <= 1); assert.ok(r.res.fare > price(500)); assert.deepEqual(w.D.view('x').up, []);
});
await t('a tow driver finds a broken-down car, and swapping the truck ends the ride', () => {
  const w = town(), h = TOWN.houses[50]; w.D.start('d', 'tow'); w.put('d', h[0], h[1], 'car'); assert.equal(w.D.town('d', w.now).err, 'truck'); w.put('d', h[0], h[1], 'truck'); assert.ok(w.D.town('d', w.now).ok); const q = w.ride('d'); w.drive('d', q.from.x, q.from.z); assert.equal(q.phase, 'ride'); w.put('d', q.from.x, q.from.z, 'car'); assert.equal(q.res.done, false);
});
/** s speeds east for a few seconds at v m/s; the officer o, if any, keeps this far behind. */
const speed = (w, s, v, secs, o, back = 8) => { let got = false; for (let i = 0; i < secs * 4; i++) { w.now += 250; const p = w.P[s]; w.P[s] = { ...p, x: p.x + v / 4 }; if (w.D.watch(s, w.P[s], w.now)) got = true; if (o) { w.P[o] = at(w.P[s].x - back, w.P[s].z, 'patrol'); w.D.move(o, w.P[o], w.now); } w.tick(); } return got; };
await t('speeding: seen only with an officer on duty, caught by a patrol car that keeps close, and let go after a minute', () => {
  let w = town(); w.P.s = at(A.x, A.z); assert.equal(speed(w, 's', 30, 6), false, 'nobody on duty'); w.D.start('o', 'police'); assert.equal(w.D.start('o2', 'police').ok, true); assert.equal(w.D.start('o3', 'police').err, 'full');
  assert.equal(speed(w, 's', 15, 8), false, 'within the limit'); w.P.b = at(A.x, A.z, 'bike'); assert.equal(speed(w, 'b', 30, 6), false, 'not a car'); w.P.j = at(A.x, A.z); w.D.watch('j', w.P.j, w.now); w.now += 600; w.P.j = at(A.x + 900, A.z); assert.equal(w.D.watch('j', w.P.j, w.now), false, 'a jump is not speed'); w.P.o = at(A.x, A.z, 'patrol'); assert.equal(speed(w, 'o', 30, 6), false, 'the officer');
  assert.equal(speed(w, 's', 30, 4), true); assert.deepEqual(w.D.view('o').wanted, ['s']); assert.ok(w.D.view('s').chase > w.now); assert.deepEqual(w.D.view('s').wanted, [], 'only officers see who'); assert.deepEqual(w.D.view('o', p => p === 's').wanted, []);
  w.P.o = at(w.P.s.x - 8, A.z, 'car'); w.D.move('o', w.P.o, w.now); w.tick(CATCH_MS + 500); w.tick(500); assert.equal(w.D.fines.length, 0, 'not in a patrol car'); speed(w, 's', 30, CATCH_MS / 1000 + 1, 'o'); assert.deepEqual(w.D.fines.map(f => [f.who, f.by]), [['s', 'o']]); assert.equal(w.D.view('s').chase, 0); assert.equal(speed(w, 's', 30, 6, 'o'), false, 'left in peace for a while');
  w = town(); w.D.start('o', 'police'); w.P.s = at(A.x, A.z); assert.equal(speed(w, 's', 30, 4), true); w.tick(FLEE_MS + 1); assert.equal(w.D.view('s').chase, 0, 'got away'); assert.equal(w.D.fines.length, 0);
  w = town(); w.D.start('o', 'police'); w.P.s = at(A.x, A.z); speed(w, 's', 30, 4); w.apart = () => true; speed(w, 's', 30, 6, 'o'); assert.equal(w.D.fines.length, 0, 'blocked'); w.D.stop('o', w.now); w.tick(); assert.equal(w.D.wanted.size, 0, 'the last officer went home');
});
await t('an officer answers a call from town by going there', () => { const w = town(), h = TOWN.houses[80]; w.D.start('o', 'police'); w.put('o', h[0], h[1], 'car'); assert.equal(w.D.town('o', w.now).err, 'patrol'); w.put('o', h[0], h[1], 'patrol'); assert.ok(w.D.town('o', w.now).ok); const q = w.ride('o'); assert.equal(q.job, 'police'); w.drive('o', q.from.x, q.from.z); assert.deepEqual([q.phase, q.res.fare, q.res.done], ['over', JOBS.police.base, true]); w.P.p = at(A.x, A.z, 'foot'); w.D.start('x', 'taxi'); assert.ok(w.call('p').ok); assert.equal(w.D.view('o').rides.filter(r => r.phase === 'wait').length, 0, 'taxi calls are not for the police'); });
await t('somebody from town: picked up and dropped off by stopping there', () => {
  for (let i = 0; i < 25; i++) { const w = town(); w.D.start('d', 'taxi'); assert.equal(w.D.town('d', w.now).err, 'car'); const h = TOWN.houses[i * 7 % TOWN.houses.length]; w.put('d', h[0], h[1]); const r = w.D.town('d', w.now); assert.ok(r.ok, r.err); const q = w.ride('d'); assert.ok(q.wait && q.off && q.from.n && q.to.n); w.drive('d', q.from.x, q.from.z); assert.equal(q.phase, 'ride'); w.drive('d', q.to.x, q.to.z); assert.ok(q.res.done && q.res.fare >= 7, JSON.stringify(q.res)); }
  assert.equal(placeName(B.x, B.z), 'Peninsula College'); assert.equal(typeof placeName(1e6, 1e6), 'string');
});

const wait = ms => new Promise(r => setTimeout(r, ms)), look = { shape: 'm0', outfit: 1, hair: 0, skin: 1 }, ask = (s, ev, d) => new Promise((ok, no) => s.timeout(3000).emit(ev, d, (e, r) => e ? no(e) : ok(r)));
async function live(name, fn) {
  await t(name, async () => {
    const S = createServer({ softCap: 12, hardCap: 12, maxServers: 4, maxPerIp: 20, graceMs: 5000, moveCheck: false }), open = []; await new Promise(r => S.server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${S.server.address().port}`;
    const join = async (n, d = {}) => { const s = io(url, { transports: ['websocket'], reconnection: false, forceNew: true }), got = { v: null, money: null }; open.push(s); s.on('duty', v => { got.v = v; }); s.on('book', q => { if (q.p?.money !== undefined) got.money = q.p.money; }); await new Promise((ok, no) => { s.on('connect', ok); s.on('connect_error', no); }); const r = await ask(s, 'join', { ...PAPERS, name: n, look, bid: n.repeat(32).slice(0, 32), region: 'pa', mode: 'roleplay', ...d }); assert.ok(r.ok, r.err);
      return { s, got, r, pid: r.pid, op: q => ask(s, 'duty', q), stand(x, z, mode = 8) { const b = Buffer.alloc(STATE); b.writeFloatLE(x, 0); b.writeFloatLE((G.at(x, z) ?? 0) + .2, 4); b.writeFloatLE(z, 8); b[16] = mode; b[17] = 1; s.emit('m', b); } }; };
    try { await fn({ S, join, ask }); } finally { open.forEach(s => s.disconnect()); S.lobby.close(); S.io.close(); await new Promise(r => S.server.close(r)); }
  });
}
await Promise.all([
live('servers of each kind are kept apart, listed as what they are, and a reload finds the old seat', async ({ S, join }) => {
  const a = await join('Ann'), b = await join('Bob'), c = await join('Cid', { mode: undefined }), d = await join('Dee', { mode: 'nope' }); assert.equal(a.r.code, b.r.code); assert.equal(a.r.mode, 'roleplay'); assert.equal(c.r.mode, 'hang'); assert.equal(c.r.code, d.r.code); assert.notEqual(a.r.code, c.r.code); assert.deepEqual((await ask(a.s, 'servers', { region: 'pa' })).list.map(q => q.mode).sort(), ['hang', 'roleplay']);
  assert.equal((await c.op({ op: 'state' })).ok, false, 'jobs elsewhere'); const p = await join('Eve', { make: 'private' }); assert.deepEqual([p.r.mode, p.r.open], ['roleplay', false]); assert.equal((await join('Fay', { region: 'edmonds' })).r.mode, 'hang'); const again = await join('Ann', { token: a.r.token, mode: undefined }); assert.equal(again.r.pid, a.pid); const other = await join('Bob', { token: b.r.token, mode: 'hang' }); assert.equal(other.r.mode, 'hang'); void S;
}),
live('over the line: a call reaches the driver, and the money changes hands on the server', async ({ S, join }) => {
  const d = await join('Dan'), p = await join('Pia'), m = S.lobby.all.get(d.r.code), [M, Q] = [d, p].map(q => m.members.get(q.pid)); d.stand(A.x + 5, A.z); p.stand(A.x, A.z, 0); await wait(150); assert.equal((await p.op({ op: 'call', x: B.x, z: B.z })).err, 'none'); assert.ok((await d.op({ op: 'start', job: 'taxi' })).ok); d.stand(A.x + 5, A.z); await wait(150); assert.equal(p.got.v.n.taxi, 1);
  const c = await p.op({ op: 'call', x: B.x, z: B.z }); assert.ok(c.ok, c.err); await wait(50); assert.equal(d.got.v.rides[0].who, p.pid); assert.ok((await d.op({ op: 'take', id: c.id })).ok); assert.ok((await p.op({ op: 'hop' })).ok); m.duty.mine(d.pid).m = 4000; m.duty.on.get(d.pid).at = { x: B.x, z: B.z, t: Date.now() }; d.stand(B.x, B.z); await wait(200); d.stand(B.x, B.z); await wait(1300);
  const r = p.got.v.rides[0]; assert.equal(r.phase, 'over'); assert.ok(r.res.done && r.res.fare > 10, JSON.stringify(r.res)); assert.equal(r.res.paid, r.res.fare); assert.equal(r.res.got, r.res.fare + r.res.tip); assert.equal(Q.book.d.money, 60 - r.res.fare); assert.equal(M.book.d.money, 60 + r.res.got); assert.equal(p.got.money, 60 - r.res.fare);
}),
live('a passenger with little money pays what they have, and the town adds only so many a day', async ({ S, join }) => { const d = await join('Dan'), p = await join('Pia'), m = S.lobby.all.get(d.r.code), [M, Q] = [d, p].map(q => m.members.get(q.pid)); await wait(100); Q.book.d.money = 4; assert.deepEqual(S.books.fare(M, Q, 20, 10), { paid: 4, got: 30 }); assert.equal(Q.book.d.money, 0); for (let i = 1; i < 60; i++) S.books.fare(M, undefined, 1, 0); assert.deepEqual(S.books.fare(M, Q, 20, 10), { paid: 0, got: 0 }); Q.book.d.money = 50; assert.deepEqual(S.books.fare(M, Q, 20, 10), { paid: 20, got: 20 }); assert.deepEqual(S.books.fare(M, M, 20, 10), { paid: 0, got: 0 }); }),
live('a ticket is small, only so many a day, and pays the officer the same every time', async ({ S, join }) => { const o = await join('Ola'), p = await join('Pia'), m = S.lobby.all.get(o.r.code), [O, Q] = [o, p].map(q => m.members.get(q.pid)); await wait(100); assert.deepEqual(S.books.fine(O, Q), { paid: TICKET, got: BOUNTY }); assert.equal(Q.book.d.money, 60 - TICKET); assert.equal(O.book.d.money, 60 + BOUNTY); Q.book.d.money = 3; assert.deepEqual(S.books.fine(O, Q), { paid: 3, got: BOUNTY }); for (let i = 2; i < TICKETS; i++) S.books.fine(O, Q); Q.book.d.money = 50; assert.deepEqual(S.books.fine(O, Q), { paid: 0, got: BOUNTY }, 'a warning'); assert.equal(Q.book.d.money, 50); assert.deepEqual(S.books.fine(O, O), { paid: 0, got: 0 }); assert.deepEqual(S.books.fine(undefined, Q), { paid: 0, got: 0 }); assert.deepEqual(S.books.fine(O, undefined), { paid: 0, got: 0 }); }),
live('odd requests are refused', async ({ join }) => { const a = await join('Ann'); for (const d of [null, 'x', [], {}, { op: 'nope' }, { op: 'start', job: '__proto__' }, { op: 'take' }, { op: 'take', id: '__proto__' }, { op: 'take', id: 5 }, { op: 'town' }, { op: 'hop' }, { op: 'quit' }, { op: 'bump' }, { op: 'call' }, { op: 'call', x: {}, z: 1 }]) assert.equal((await a.op(d)).ok, false, JSON.stringify(d)); }),
]);
console.log(`duty: ${pass} passed`);
