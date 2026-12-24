// Port Angeles online: tables at the pier market and visits to open homes (server/market.js), over real connections.
import assert from 'node:assert/strict';
import { io } from 'socket.io-client';
import { createServer } from '../server/index.js';
import { TABLES } from '../server/market.js';
import { STATE } from '../server/validate.js';
const wait = ms => new Promise(r => setTimeout(r, ms)), ask = (s, ev, d) => new Promise((ok, no) => s.timeout(3000).emit(ev, d, (e, r) => e ? no(e) : ok(r))), look = { shape: 'm0', outfit: 1, hair: 0, skin: 1 }; let pass = 0;
async function test(name, over, fn) {
  const S = createServer({ softCap: 12, hardCap: 12, maxServers: 2, maxPerIp: 20, ...over }), open = []; await new Promise(r => S.server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${S.server.address().port}`;
  const join = async (n, d = {}) => { const s = io(url, { transports: ['websocket'], reconnection: false, forceNew: true }), got = { st: null, sold: [] }; open.push(s); s.on('market', q => { got.st = q; }); s.on('sold', q => got.sold.push(q)); await new Promise((ok, no) => { s.on('connect', ok); s.on('connect_error', no); }); const r = await ask(s, 'join', { adult: true, name: n, look, bid: n.repeat(32).slice(0, 32), region: 'pa', ...d }); assert.ok(r.ok, r.err); return { s, r, got, pid: r.pid, op: q => ask(s, 'market', q) }; };
  try { await fn({ S, join }); pass++; console.log('ok  ', name); } catch (e) { console.error('FAIL', name, e); process.exitCode = 1; } finally { open.forEach(s => s.disconnect()); S.lobby.close(); S.io.close(); await new Promise(r => S.server.close(r)); }
}
/** Puts a player's last known place at a table, as the movement messages would. */
const stand = (S, p, x, z) => { const m = [...S.lobby.all.values()].flatMap(c => [...c.members.values()]).find(q => q.pid === p.pid); m.state = Buffer.alloc(STATE); m.state.writeFloatLE(x, 0); m.state.writeFloatLE(z, 8); };
const T = (items, seq = 0) => ({ op: 'table', name: [1, 2], seq, items });

await test('a table is shown to all, sells to those close by, and tells its owner', {}, async ({ S, join }) => {
  const a = await join('Ann'), b = await join('Bob'), r = await a.op(T([{ k: 'coffee', n: 2, p: 9 }, { k: 'print', n: 1, p: 40 }])); assert.deepEqual([r.ok, r.slot, r.seq], [true, 1, 0]); await wait(40); assert.equal(b.got.st.tables[0].pid, a.pid); assert.equal(b.got.st.tables[0].items.length, 2);
  const buy = (k, p, of = a.pid) => b.op({ op: 'buy', of, k, p }); assert.equal((await buy('coffee', 9)).ok, false, 'bought before standing anywhere'); stand(S, b, 0, 0); assert.equal((await buy('coffee', 9)).err, 'far'); stand(S, b, TABLES[1][0] + 2, TABLES[1][1]);
  assert.equal((await buy('coffee', 5)).err, 'price'); assert.equal((await buy('soap', 5)).err, 'out'); assert.equal((await buy('coffee', 9, b.pid)).err, 'gone'); assert.equal((await buy('coffee', 9)).ok, true); await wait(40); assert.deepEqual(a.got.sold, [{ k: 'coffee', p: 9, seq: 1, by: 'Bob' }]); assert.equal(b.got.st.tables[0].items[0].n, 1);
  // the seller's browser may not put stock back before it has heard of the sale
  assert.equal((await a.op(T([{ k: 'coffee', n: 2, p: 9 }], 0))).err, 'stale'); assert.equal((await a.op(T([{ k: 'coffee', n: 1, p: 9 }], 1))).ok, true); assert.equal((await buy('coffee', 9)).ok, true); assert.equal((await buy('coffee', 9)).err, 'out');
  await a.op({ op: 'close' }); await wait(40); assert.equal(b.got.st.tables.length, 0);
});
await test('two buyers and one piece: one gets it', {}, async ({ S, join }) => { const a = await join('Ann'), L = [await join('Bob'), await join('Cid'), await join('Dee')]; await a.op(T([{ k: 'soap', n: 1, p: 8 }])); for (const q of L) stand(S, q, ...TABLES[1]); const r = await Promise.all(L.map(q => q.op({ op: 'buy', of: a.pid, k: 'soap', p: 8 }))); assert.equal(r.filter(q => q.ok).length, 1); await wait(30); assert.equal(a.got.sold.length, 1); });
await test('six tables, then none; leaving frees one', {}, async ({ join }) => { const L = []; for (const n of 'abcdefg') L.push(await join(n + n)); const r = []; for (const q of L) r.push(await q.op(T([]))); assert.deepEqual(r.map(q => q.slot ?? q.err), [1, 2, 3, 4, 5, 6, 'full']); L[2].s.disconnect(); await wait(60); assert.equal((await L[6].op(T([]))).slot, 3); });
await test('odd tables, homes and requests are refused', {}, async ({ join }) => {
  const a = await join('Ann'); for (const items of [null, 'x', [{ k: 'gold', n: 1, p: 1 }], [{ k: 'constructor', n: 1, p: 1 }], [{ k: 'soap', n: 13, p: 1 }], [{ k: 'soap', n: -1, p: 1 }], [{ k: 'soap', n: 1, p: 999 }], [{ k: 'soap', n: 1, p: 1.5 }], [{ k: 'soap', n: 1, p: 1 }, { k: 'soap', n: 1, p: 1 }]]) { assert.equal((await a.op(T(items))).ok, false, JSON.stringify(items)); await wait(340); }
  await wait(3000); for (const d of [null, 'x', {}, { op: 'nope' }, { op: 'table', name: ['<b>', 1], items: [] }, { op: 'home', home: { unit: 9 } }, { op: 'home', home: { unit: 0, wall: 0, floor: 0, items: [{ k: '<img>', x: 0, z: 0, r: 0 }] } }, { op: 'home', home: { unit: 0, wall: 0, floor: 0, items: [{ k: 'bed', x: 1e9, z: 0, r: 0 }] } }, { op: 'in', of: 'nobody' }, { op: 'in', of: { a: 1 } }]) assert.equal((await a.op(d)).ok, false, JSON.stringify(d));
});
await test('only an open home lets others in, and closing it shows them out', {}, async ({ S, join }) => {
  const a = await join('Ann'), b = await join('Bob'), home = (open, items = [{ k: 'bed', x: 1, z: 1, r: 0 }]) => a.op({ op: 'home', home: { unit: 1, wall: 2, floor: 1, open, items } }); assert.ok((await home(false)).ok); await wait(30); assert.equal((await b.op({ op: 'in', of: a.pid })).ok, false); assert.deepEqual((await b.op({ op: 'state' })).homes, []);
  await home(true); assert.ok((await a.op({ op: 'in', of: a.pid })).ok); const r = await b.op({ op: 'in', of: a.pid }); assert.equal(r.home.items[0].k, 'bed'); await wait(30); assert.deepEqual(new Map(a.got.st.in), new Map([[a.pid, a.pid], [b.pid, a.pid]])); const room = p => [...S.lobby.all.values()][0].members.get(p.pid).room; assert.equal(room(a), room(b)); assert.ok(room(a));
  // asking again to see new furniture is not news, or two browsers would keep each other awake for ever
  a.got.st = null; assert.ok((await b.op({ op: 'in', of: a.pid })).ok); await wait(30); assert.equal(a.got.st, null); await home(false); await wait(30); assert.deepEqual(b.got.st.in, [[a.pid, a.pid]]); assert.equal(room(b), undefined);
  await home(true); await b.op({ op: 'in', of: a.pid }); a.s.disconnect(); await wait(60); assert.deepEqual([b.got.st.in, b.got.st.homes], [[], []]);
});
await test('someone blocked can neither buy nor visit', {}, async ({ S, join }) => { const a = await join('Ann'), b = await join('Bob'); await a.op(T([{ k: 'soap', n: 1, p: 8 }])); await a.op({ op: 'home', home: { unit: 0, wall: 0, floor: 0, open: true, items: [] } }); stand(S, b, ...TABLES[1]); const r = await ask(a.s, 'social', { op: 'block', pid: b.pid }); assert.ok(r.ok, JSON.stringify(r)); assert.equal((await b.op({ op: 'buy', of: a.pid, k: 'soap', p: 8 })).err, 'gone'); assert.equal((await b.op({ op: 'in', of: a.pid })).ok, false); });
await test('the campus has no market', {}, async ({ join }) => { const a = await join('Ann', { region: 'uw' }); assert.equal((await a.op({ op: 'state' })).ok, false); });
console.log(`market: ${pass} passed`);
