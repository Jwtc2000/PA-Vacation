// Port Angeles online: the van bash, run by the server (server/bash.js) over real connections.
import assert from 'node:assert/strict';
import { io } from 'socket.io-client';
import { createServer } from '../server/index.js';
import { PAPERS } from './papers.mjs';
import { LOT, along, toMap } from '../server/bash.js';
import { ground } from '../server/ground.js';
import { STATE } from '../server/validate.js';
const G = ground('pa'), wait = ms => new Promise(r => setTimeout(r, ms)), look = { shape: 'm0', outfit: 1, hair: 0, skin: 1 }, until = async (fn, ms = 9000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) throw new Error('waited too long'); await wait(40); } };
const S = createServer({ softCap: 12, hardCap: 12, maxServers: 2, maxPerIp: 20, graceMs: 5000 }), open = []; await new Promise(r => S.server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${S.server.address().port}`;
async function join(n, d = {}) {
  const s = io(url, { transports: ['websocket'], reconnection: false, forceNew: true }), got = { s: null, full: null, ev: [] }; open.push(s); s.on('bash', q => { got.s = q.s; if (q.s.hits) got.full = q.s; got.ev.push(...q.ev); }); await new Promise((ok, no) => { s.on('connect', ok); s.on('connect_error', no); }); const r = await new Promise((ok, no) => s.timeout(3000).emit('join', { ...PAPERS, name: n, look, bid: n.repeat(32).slice(0, 32), region: 'pa', ...d }, (e, r) => e ? no(e) : ok(r))); assert.ok(r.ok, r.err);
  const p = { got, pid: r.pid, code: r.code, s, x: 0, z: 0, ask: q => new Promise(ok => s.timeout(3000).emit('bash', q, (e, r) => ok(!e && r.ok))), stand(x, z, mode = 0) { if (Math.hypot(x - p.x, z - p.z) > 8) s.emit('tp', { x, y: (G.at(x, z) ?? 0) + .05, z }); p.x = x; p.z = z; const b = Buffer.alloc(STATE); b.writeFloatLE(x, 0); b.writeFloatLE((G.at(x, z) ?? 0) + .05, 4); b.writeFloatLE(z, 8); b[16] = mode; b[17] = 1; s.emit('m', b); } }; return p;
}
let bad = 0; try {
  const a = await join('a'), b = await join('b', { code: a.code }); a.stand(LOT.x + 60, LOT.z); b.stand(...toMap(1.9, .4)); await wait(300);
  assert.ok(!await a.ask({ op: 'buy', n: 2 }), 'buying takes being there'); assert.ok(!await b.ask({ op: 'hit', a: .5, t: .5, p: 1 }), 'hitting takes paying'); assert.ok(!await b.ask({ op: 'buy', n: '__proto__' })); assert.ok(await b.ask({ op: 'buy', n: 3 })); await until(() => a.got.s?.raised >= 7);
  assert.ok(!await b.ask({ op: 'hit', a: .5, t: -.9, p: 1 }), 'not through the van'); assert.ok(!await b.ask({ op: 'hit', a: 'x', t: {}, p: 1 })); assert.ok(await b.ask({ op: 'hit', a: along(.4), t: .8, p: 1 })); await until(() => a.got.ev.some(e => e.k === 'hit' && e.by === b.pid)); console.log('ok   everybody near sees a hit that was paid for, and only from within reach');
  b.stand(...toMap(1.9, .4), 8); await wait(200); assert.ok(!await b.ask({ op: 'hit', a: along(.4), t: .8, p: 1 }), 'not from a car'); b.stand(...toMap(1.9, .4)); a.stand(...toMap(-1.9, .4)); await wait(300);
  assert.ok(await b.ask({ op: 'go' })); assert.ok(await a.ask({ op: 'go' }), 'a second player joins the same round'); await until(() => a.got.s.phase === 'run'); assert.equal(b.got.s.who.filter(w => w.in).length, 2); assert.ok(await a.ask({ op: 'hit', a: along(.4), t: -.8, p: 1 })); await until(() => b.got.s.who.find(w => w.id === a.pid)?.cash > 0); console.log('ok   two players in one round');
  await until(() => a.got.ev.some(e => e.k === 'hit' && e.n !== undefined)); const c = await join('c', { code: a.code }); c.stand(...toMap(3, 0)); await wait(200); assert.ok(await c.ask({ op: 'state' })); await until(() => c.got.full); assert.ok(c.got.full.hits.length >= 3 && c.got.full.panes.length === 8, 'a newcomer gets every dent'); b.s.disconnect(); await until(() => !a.got.s.who.some(w => w.id === b.pid)); console.log('ok   newcomers see the same van, and hanging up leaves the round');
} catch (e) { bad = 1; console.error('FAIL', e); } open.forEach(s => s.disconnect()); S.lobby.close(); S.io.close(); S.server.close(); console.log(bad ? 'bash: failed' : 'bash: 3 passed'); process.exit(bad);
