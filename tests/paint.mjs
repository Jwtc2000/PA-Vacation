// Port Angeles online: paintball at Splat Creek, run by the server (server/paint.js) over real connections.
import assert from 'node:assert/strict';
import { io } from 'socket.io-client';
import { createServer } from '../server/index.js';
import { PAPERS } from './papers.mjs';
import { COUNT_MS, FIELD, HOPPER, spawn } from '../server/paint.js';
import { ground } from '../server/ground.js';
import { STATE } from '../server/validate.js';
let pass = 0; const t = async (name, fn) => { try { await fn(); pass++; console.log('ok  ', name); } catch (e) { console.error('FAIL', name, e); process.exitCode = 1; } };
const G = ground('pa'), wait = ms => new Promise(r => setTimeout(r, ms)), look = { shape: 'm0', outfit: 1, hair: 0, skin: 1 }, until = async (fn, ms = 9000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) throw new Error('waited too long'); await wait(40); } };
async function live(name, fn) {
  await t(name, async () => {
    const S = createServer({ softCap: 12, hardCap: 12, maxServers: 2, maxPerIp: 20, graceMs: 5000 }), open = []; await new Promise(r => S.server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${S.server.address().port}`;
    const join = async (n, d = {}) => { const s = io(url, { transports: ['websocket'], reconnection: false, forceNew: true }), got = { s: null, ev: [] }; open.push(s); s.on('paint', q => { got.s = q.s; got.ev.push(...q.ev); }); await new Promise((ok, no) => { s.on('connect', ok); s.on('connect_error', no); }); const r = await new Promise((ok, no) => s.timeout(3000).emit('join', { ...PAPERS, name: n, look, bid: n.repeat(32).slice(0, 32), region: 'pa', ...d }, (e, r) => e ? no(e) : ok(r))); assert.ok(r.ok, r.err); assert.equal(r.paint?.phase ?? 'idle', r.paint ? r.paint.phase : 'none', 'a newcomer is told of the match');
      const p = { s, got, pid: r.pid, code: r.code, x: 0, z: 0, y: 0, me: () => got.s?.who.find(w => w.id === r.pid), op: q => s.emit('paint', q), /** A movement update, as a browser sends it. */ stand(x, z, mode = 0) { if (Math.hypot(x - p.x, z - p.z) > 8) s.emit('tp', { x, y: (G.at(x, z) ?? 0) + .05, z }); p.x = x; p.z = z; p.y = (G.at(x, z) ?? 0) + .05; const b = Buffer.alloc(STATE); b.writeFloatLE(x, 0); b.writeFloatLE(p.y, 4); b.writeFloatLE(z, 8); b[16] = mode; b[17] = 1; s.emit('m', b); } }; return p; };
    try { await fn({ S, join }); } finally { open.forEach(s => s.disconnect()); S.lobby.close(); S.io.close(); await new Promise(r => S.server.close(r)); }
  });
}
/** Two players in one town, one on each team, standing at their ends as the round starts. */
async function match(join) {
  const a = await join('a'), b = await join('b', { code: a.code }); a.stand(FIELD.x + 30, FIELD.z); b.stand(FIELD.x + 30, FIELD.z); await wait(250);
  a.op({ op: 'join', team: 0 }); await until(() => a.got.s?.phase === 'open'); b.op({ op: 'join' }); await until(() => b.me()); assert.equal(b.me().team, 1, 'the second player goes to the smaller team');
  b.op({ op: 'go' }); await wait(200); assert.equal(a.got.s.phase, 'open', 'only whoever opened it starts it'); a.op({ op: 'go' }); await until(() => a.got.s.phase === 'count');
  for (const p of [a, b]) { const [x, z] = spawn(p.me().team, p.me().slot); p.stand(x, z); } await until(() => a.got.s.phase === 'run', COUNT_MS + 3000); return [a, b];
}
const aim = (p, q) => { const o = [p.x, p.y + 1.4, p.z], d = [q.x - p.x, 0, q.z - p.z], l = Math.hypot(...d); return { o, d: d.map(v => v / l) }; };

await Promise.all([
  live('a match between two players: one hit puts the other out and wins the round', async ({ join }) => {
    const [a, b] = await match(join); // across 46 m of bunkers nothing gets through, so b walks up to a
    b.stand(a.x + (b.x - a.x) * .15, a.z + (b.z - a.z) * .15); await wait(300); const shot = aim(b, a); shot.o[1] = b.y + 1.2; shot.d[1] = .02; const l = Math.hypot(...shot.d); shot.d = shot.d.map(v => v / l); b.op({ op: 'shoot', ...shot });
    await until(() => a.got.ev.some(e => e.k === 'out')); const out = a.got.ev.find(e => e.k === 'out'); assert.deepEqual([out.id, out.by], [a.pid, b.pid]); await until(() => a.got.s.phase === 'rest'); assert.deepEqual(a.got.s.score, [0, 1]); assert.equal(b.me().balls, HOPPER - 1); assert.ok(b.got.ev.some(e => e.k === 'shot' && e.by === b.pid), 'everybody is told of a shot');
  }),
  live('shots from somewhere else, from a car, or faster than a marker fires are not shots', async ({ join }) => {
    const [a, b] = await match(join); const shot = aim(a, b); a.op({ op: 'shoot', o: [b.x, b.y + 1.4, b.z + 1], d: [0, 0, -1] }); a.op({ op: 'shoot', ...shot, d: [5, 0, 0] }); a.op({ op: 'shoot', o: 'x', d: null }); await wait(300); assert.equal(a.me().balls, HOPPER, 'a shot has to start at the shooter');
    for (let i = 0; i < 6; i++) a.op({ op: 'shoot', ...shot }); await wait(300); assert.equal(a.me().balls, HOPPER - 1, 'one ball at a time');
    a.stand(a.x, a.z, 8); await until(() => a.me().out); assert.equal(b.got.s.phase !== 'run' || a.me().out, true, 'getting into a car takes you out of the round');
  }),
  live('joining takes being at the field, and hanging up leaves the match', async ({ join }) => {
    const a = await join('a'), b = await join('b', { code: a.code }), c = await join('c', { code: a.code }); c.stand(FIELD.x + 400, FIELD.z); b.stand(FIELD.x + 20, FIELD.z); a.stand(FIELD.x + 20, FIELD.z); await wait(250); c.op({ op: 'join' }); b.op({ op: 'join' }); await until(() => b.me()); await wait(200); assert.equal(b.got.s.who.length, 1); assert.equal(b.got.s.host, b.pid);
    a.op({ op: 'join' }); await until(() => b.got.s.who.length === 2); b.s.disconnect(); await until(() => a.got.s.who.length === 1 && a.got.s.host === a.pid); a.op({ op: 'quit' }); await until(() => a.got.s.phase === 'idle');
  }),
]);
console.log(`paint: ${pass} passed`);
