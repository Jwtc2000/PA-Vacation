// Runs the real server on a spare port and talks to it with real sockets.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { io } from 'socket.io-client';
import { createServer } from '../server/index.js';
import { PAPERS } from './papers.mjs';
import { GATES } from '../server/race.js';
import { course } from '../server/courses.js';
import { network } from '../server/address.js';
import { cleanChat, cleanLook, cleanName, STATE } from '../server/validate.js';
import { GUBBY, SCOPE, WELLS, rockAt, STALL, FALL_MS, RUN_MS, hotdogs } from '../server/mission.js';
import { Referee, RULES } from '../server/move.js';
import { ground } from '../server/ground.js';
import { BOOTH, GOALS, MOMENT_MS, PULL_GAP_MS, REACH_MS } from '../server/pilchuck.js';
import { HER, LEADS, LIB, SEAT, STOREY } from '../server/ode.js';
import { FERRY } from '../server/ferry.js';

const wait = ms => new Promise(r => setTimeout(r, ms)), ask = (s, ev, d) => new Promise((ok, no) => s.timeout(3000).emit(ev, d, (e, r) => e ? no(e) : ok(r))), next = (s, ev) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('no ' + ev)), 3000); s.once(ev, d => { clearTimeout(t); ok(d); }); });
const look = { shape: 'm0', outfit: 1, hair: 0, skin: 1 }; let pass = 0;
async function test(name, over, fn) {
  const S = createServer({ campus: true, softCap: 3, hardCap: 4, maxServers: 2, graceMs: 400, emptyMs: 300, ...over }), open = []; await new Promise(r => S.server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${S.server.address().port}`;
  const dial = async ip => { const s = io(url, { transports: ['websocket'], reconnection: false, forceNew: true, ...typeof ip === 'string' ? { extraHeaders: { 'x-forwarded-for': ip } } : {} }); open.push(s); await next(s, 'connect'); return s; }, join = async (d = {}) => { const s = await dial(), r = await ask(s, 'join', { ...PAPERS, name: 'Test', look, ...d }); return { s, r }; };
  try { await fn({ S, url, dial, join }); pass++; console.log('ok  ', name); } catch (e) { console.error('FAIL', name, e); process.exitCode = 1; } finally { open.forEach(s => s.disconnect()); S.lobby.close(); S.io.close(); await new Promise(r => S.server.close(r)); }
}
const state = (x, y, z) => { const b = Buffer.alloc(STATE); b.writeFloatLE(x, 0); b.writeFloatLE(y, 4); b.writeFloatLE(z, 8); return b; };

await test('players fill one campus, then a second opens', {}, async ({ join, S }) => { const L = []; for (let i = 0; i < 5; i++) L.push((await join()).r); assert.equal(L[0].code, L[2].code); assert.notEqual(L[0].code, L[3].code); assert.equal(L[3].code, L[4].code); assert.equal(S.lobby.all.size, 2); });
await test('the bare address opens the map the host chose', { homeRegion: 'pa' }, async ({ url }) => { const to = async p => { const r = await fetch(url + p, { redirect: 'manual' }); return r.status === 302 ? r.headers.get('location') : r.status; }; assert.equal(await to('/'), '/?region=pa'); assert.equal(await to('/ABCD?x=1'), '/ABCD?x=1&region=pa'); assert.notEqual(await to('/?region=uw'), '/?region=pa'); assert.ok(!String(await to('/?region=pa')).startsWith('/')); assert.ok(!String(await to('//evil.example/')).includes('evil')); });
await test('a host cannot open on the campus', { homeRegion: 'uw' }, async ({ url }) => { const r = await fetch(url + '/ABCD', { redirect: 'manual' }); assert.ok(!String(r.headers.get('location')).includes('uw')); });
await test('a code gets a friend into a campus that is closed to strangers', {}, async ({ join }) => { const L = []; for (let i = 0; i < 3; i++) L.push((await join()).r); const f = (await join({ code: L[0].code.toLowerCase() })).r; assert.equal(f.code, L[0].code); assert.equal((await join({ code: L[0].code })).r.err, 'full'); assert.equal((await join({ code: 'ZZZZ' })).r.err, 'none'); });
await test('when everything is full people wait in line and get the next seat', {}, async ({ join }) => { const L = []; for (let i = 0; i < 8; i++) { const q = await join(); assert.ok(q.r.ok, 'seat ' + i); L.push(q); } const a = await join(), b = await join(); assert.equal(a.r.err, 'queue'); assert.equal(a.r.pos, 1); assert.equal(b.r.pos, 2); const seat = next(a.s, 'seat'), up = next(b.s, 'queue'); await ask(L[0].s, 'leave'); const w = await seat; assert.equal(w.code, L[0].r.code); assert.equal((await up).pos, 1); });
await test('at the player limit nobody new gets in by any door', { maxPlayers: 3 }, async ({ join }) => { const L = []; for (let i = 0; i < 3; i++) L.push(await join()); assert.ok(L.every(q => q.r.ok)); const a = await join(); assert.equal(a.r.err, 'queue'); for (const d of [{ make: 'open' }, { code: L[0].r.code }, { mode: 'royale' }]) assert.equal((await join(d)).r.err, 'packed'); const seat = next(a.s, 'seat'); await ask(L[0].s, 'leave'); assert.ok((await seat).ok); });
await test('movement reaches everyone else', {}, async ({ join }) => { const a = await join({ name: 'A' }), b = await join({ name: 'B' }), got = next(b.s, 's'); a.s.emit('m', state(-280, 51, 220)); const p = Buffer.from(await got); assert.equal(p.length, 8 + STATE + 1); assert.equal(p.readUInt8(8), a.r.members.find(m => m.pid === a.r.pid).slot); assert.ok(Math.abs(p.readFloatLE(9) + 280) < .01); });
await test('a ragdoll pose reaches people nearby and nobody far away', { softCap: 4 }, async ({ join }) => { const a = await join(), b = await join(), c = await join(); let far = 0; c.s.on('pz', () => far++); b.s.emit('m', state(-280, 51, 220)); c.s.emit('m', state(600, 51, 900)); await wait(80); const pose = (x, n = 176) => { const p = Buffer.alloc(n); p.writeDoubleLE(Date.now(), 0); p.writeFloatLE(x, 8); p.writeFloatLE(51, 12); p.writeFloatLE(220, 16); return p; }; for (const bad of [pose(NaN), pose(9e9), pose(-280, 90), 'x', null]) a.s.emit('pz', bad); const got = next(b.s, 'pz'); a.s.emit('pz', pose(-282)); const g = await got; assert.equal(g.from, a.r.pid); assert.ok(Math.abs(Buffer.from(g.b).readFloatLE(8) + 282) < .01); await wait(80); assert.equal(far, 0); });
await test('nonsense movement is ignored', {}, async ({ join, S }) => { const a = await join(); for (const b of [Buffer.alloc(3), state(NaN, 0, 0), state(9e9, 0, 0), 'x', null, {}]) a.s.emit('m', b); await wait(150); assert.equal([...S.lobby.all.values()][0].members.get(a.r.pid).state, null); });
await test('a dropped player gets the same seat back', {}, async ({ join }) => { const a = await join({ name: 'Ann' }), b = await join({ name: 'Ben' }), off = next(b.s, 'off'); a.s.disconnect(); assert.equal((await off).pid, a.r.pid); const c = await join({ name: 'Ann', token: a.r.token }); assert.equal(c.r.pid, a.r.pid); assert.equal(c.r.code, a.r.code); });
await test('a player who stays away is removed', {}, async ({ join }) => { const a = await join(), b = await join(), out = next(b.s, 'out'); a.s.disconnect(); assert.equal((await out).pid, a.r.pid); });
await test('everyone on a campus shares one Bob and one Husk', {}, async ({ join }) => {
  const a = await join(), b = await join(), c = await join(), pose = (x, z) => [x, 40, z, 0, 0, x + 1, 40, z, 0, 0, 0, 0, 0, 0, 0, 0, 0]; assert.equal(a.r.pals.seed, b.r.pals.seed); assert.equal(a.r.pals.lead, null);
  a.s.emit('m', state(0, 40, 0)); b.s.emit('m', state(5, 40, 0)); c.s.emit('m', state(400, 40, 0)); await wait(60); const got = next(b.s, 'pals'); assert.equal((await ask(a.s, 'pal', { op: 'take' })).ok, true); assert.equal((await got).lead, a.r.pid);
  const p = next(b.s, 'palp'); b.s.emit('palp', pose(900, 900)); a.s.emit('palp', [1, 2]); a.s.emit('palp', pose(2, 2)); assert.deepEqual(await p, pose(2, 2)); const act = next(a.s, 'pala'); assert.equal((await ask(b.s, 'pal', { op: 'act', a: 'pet' })).ok, true); assert.equal((await act).a, 'pet'); assert.equal((await ask(b.s, 'pal', { op: 'act', a: 'x' })).ok, false);
  await wait(2600); assert.equal((await ask(c.s, 'pal', { op: 'take' })).ok, false, 'too far away'); assert.equal((await ask(b.s, 'pal', { op: 'take' })).ok, true); const free = next(a.s, 'pals'); b.s.disconnect(); const f = await free; assert.equal(f.lead, null); assert.deepEqual(f.from, [2, 2]);
});
await test('an empty campus closes', {}, async ({ join, S }) => { const a = await join(); await ask(a.s, 'leave'); await wait(1600); assert.equal(S.lobby.all.size, 0); });
await test('chat is cleaned, shared and limited', {}, async ({ join }) => { const a = await join(), b = await join(); let n = 0; b.s.on('chat', () => n++); const got = next(b.s, 'chat'); a.s.emit('chat', { t: '  hi <b>there</b> ' }); assert.equal((await got).t, 'hi bthere/b'); for (let i = 0; i < 20; i++) a.s.emit('chat', { t: 'spam ' + i }); await wait(200); assert.ok(n <= 6, 'got ' + n); });
const FRAME = 483, sound = (n = FRAME) => Buffer.alloc(n, 7), VOICE = { voiceEnabled: true, softCap: 4 };
/** Seats a player, stands them somewhere and turns their voice on. got counts the packets that arrive. */
const talker = async ({ join, S }, x, d = {}) => { const p = await join(d); p.c = S.lobby.all.get(p.r.code); p.m = p.c.members.get(p.r.pid); p.pid = p.r.pid; p.got = []; p.s.on('vc', b => p.got.push(b)); p.can = []; p.s.on('vn', q => p.can = q.can); p.s.emit('m', state(x, 51, 220)); p.speak = (o = {}) => ask(p.s, 'voice', { on: true, ...o }); assert.deepEqual(await p.speak(), { ok: true }); return p; };
const say = async (p, n = 1) => { for (let i = 0; i < n; i++) p.s.emit('vc', sound()); await wait(120); };
await test('voice is closed unless the server turns it on', {}, async ({ join }) => { const a = await join(), b = await join(); let n = 0; b.s.on('vc', () => n++); assert.equal((await ask(a.s, 'voice', { on: true })).err, 'voice-off'); a.s.emit('vc', sound()); await wait(120); assert.equal(n, 0); assert.equal(a.r.voice, false); });
await test('the server never tells players how to reach each other', VOICE, async t => { const a = await talker(t, 0), b = await talker(t, 5); assert.ok(!('ice' in a.r)); let n = 0; b.s.onAny(ev => { if (ev === 'rtc' || ev === 'vr') n++; }); a.s.emit('rtc', { to: b.pid, d: { c: { candidate: 'candidate:1 1 udp 1 203.0.113.9 5000 typ host' } } }); a.s.emit('vr', { to: [b.pid], b: Buffer.alloc(100) }); await wait(120); assert.equal(n, 0); });
await test('voice needs the age answer', { ...VOICE, ageGate: false }, async ({ join }) => { const a = await join({ adult: false }); assert.equal((await ask(a.s, 'voice', { on: true })).err, 'age'); });
await test('a voice reaches people nearby with voice on, and nobody else', { ...VOICE, hardCap: 6, softCap: 6 }, async t => {
  const a = await talker(t, 0), near = await talker(t, 20), far = await talker(t, 31), off = await talker(t, 3), other = await talker(t, 0, { make: 'open' }); await ask(off.s, 'voice', { on: false }); await say(a);
  assert.equal(near.got.length, 1); assert.equal(near.got[0].length, FRAME + 1); assert.equal(near.got[0][0], a.m.slot); assert.deepEqual([a, far, off, other].map(p => p.got.length), [0, 0, 0, 0]);
  off.s.emit('vc', sound()); await wait(120); assert.equal(near.got.length, 1, 'nobody is heard before turning voice on');
});
await test('players are told who can hear them, also after someone walks up', VOICE, async t => { const a = await talker(t, 0), b = await talker(t, 45); await wait(700); assert.deepEqual(a.can, []); b.m.state = state(12, 51, 220); await wait(700); assert.deepEqual(a.can, [b.pid]); assert.deepEqual(b.can, [a.pid]); b.s.disconnect(); await wait(700); assert.deepEqual(a.can, []); });
await test('mute, block and silence hold on the server', VOICE, async t => {
  const a = await talker(t, 0), b = await talker(t, 5); await b.speak({ mute: [a.pid] }); await say(a); assert.equal(b.got.length, 0); await say(b); assert.equal(a.got.length, 1, 'muting is one way');
  await b.speak(); await say(a); assert.equal(b.got.length, 1); assert.ok(a.c.voice.heard(a.pid, b.pid) < 1000); assert.equal(a.c.voice.heard(a.pid, 'x'), null);
  a.c.voice.block(b.pid, a.pid); a.c.voice.block(a.pid, b.pid); await say(a); await say(b); a.c.voice.block(a.pid, b.pid, false); await say(a); assert.deepEqual([a.got.length, b.got.length], [1, 1], 'a block works both ways until both take it back'); a.c.voice.block(b.pid, a.pid, false);
  a.c.voice.silence(a.pid, 400); await a.speak({ on: false }); await a.speak(); await say(a); assert.equal(b.got.length, 1); await wait(400); await say(a); assert.equal(b.got.length, 2);
});
await test('voice packets are checked and limited', VOICE, async t => { const a = await talker(t, 0), b = await talker(t, 5); for (const bad of [sound(FRAME - 1), sound(FRAME + 1), sound(4096), 'x', null, {}, { to: [b.pid], b: sound() }]) a.s.emit('vc', bad); for (const bad of [{ on: true, mute: 'x' }, { on: true, mute: [1, null, 'y'.repeat(999)] }]) await ask(a.s, 'voice', bad); await say(a); assert.equal(b.got.length, 1); await say(a, 200); assert.ok(b.got.length > 5 && b.got.length < 40, 'got ' + b.got.length); });
await test('all voices together stay under the bandwidth limit', { ...VOICE, voiceMbps: 1 }, async t => { const a = await talker(t, 0), b = await talker(t, 5); t.S.lobby.cfg.voiceOut.left = 1000; t.S.lobby.cfg.voiceOut.rate = 0; await say(a, 5); assert.equal(b.got.length, 2); });
await test('a private campus is not listed or matched', {}, async ({ join, dial }) => { const p = await join({ make: 'private' }), q = await join(); assert.notEqual(p.r.code, q.r.code); const l = await ask(await dial(), 'servers'); assert.deepEqual(l.list.map(e => e.code), [q.r.code]); });
await test('a returning player cannot take over another player\'s name', {}, async ({ join }) => {
  const a = await join({ name: 'Alice' }), b = await join({ name: 'Mallory' }); b.s.disconnect(); await wait(100);
  const c = await join({ name: 'Alice', token: b.r.token }); assert.equal(c.r.pid, b.r.pid, 'same seat back'); assert.notEqual(c.r.name, a.r.name, 'cannot clone the name'); assert.ok(c.r.name.startsWith('Alice'));
});
await test('a socket from another website is refused, and the game\'s own page is let in', {}, async ({ url }) => {
  const { WebSocket } = await import('ws'), wsUrl = url.replace('http', 'ws') + '/socket.io/?EIO=4&transport=websocket', host = new URL(url).host;
  const tryOrigin = origin => new Promise(ok => { const w = new WebSocket(wsUrl, origin === null ? {} : { headers: { Origin: origin } }); const done = v => { try { w.close(); } catch { /* already closed */ } ok(v); }; w.on('open', () => done(true)); w.on('error', () => done(false)); w.on('unexpected-response', () => done(false)); });
  assert.equal(await tryOrigin('https://evil.example'), false, 'a foreign Origin is refused');
  assert.equal(await tryOrigin(`http://${host}`), true, 'the same Origin is allowed');
  assert.equal(await tryOrigin(null), true, 'a client that sends no Origin is allowed');
});
await test('one address, or one browser, cannot take every seat', { maxSeatsPerIp: 3, hardCap: 8, softCap: 8, graceMs: 5000 }, async ({ S, dial }) => {
  const sit = async (ip, bid) => { const s = await dial(ip); return { s, r: await ask(s, 'join', { ...PAPERS, name: 'P', look, region: 'pa', bid: bid.repeat(32) }) }; };
  const a = await sit('203.0.113.1', 'a'); assert.ok((await sit('203.0.113.1', 'a')).r.ok); assert.equal((await sit('203.0.113.1', 'a')).r.err, 'seats', 'two windows, not three'); assert.ok((await sit('203.0.113.1', 'b')).r.ok);
  assert.equal((await sit('203.0.113.1', 'c')).r.err, 'busy'); a.s.disconnect(); await wait(100); assert.equal((await sit('203.0.113.1', 'c')).r.err, 'busy', 'a seat held for someone who dropped still counts');
  const t = await dial('203.0.113.1'); assert.ok((await ask(t, 'join', { ...PAPERS, name: 'P', look, region: 'pa', bid: 'a'.repeat(32), token: a.r.token })).ok, 'and they get their own back'); assert.ok((await sit('203.0.113.2', 'd')).r.ok); assert.equal(S.lobby.players, 4);
});
await test('every address of one IPv6 network counts as the same', { maxPerIp: 3 }, async ({ dial }) => {
  assert.equal(network('2001:db8:1:2:aaaa::1'), network('2001:db8:1:2::ffff')); assert.notEqual(network('2001:db8:1:2::1'), network('2001:db8:1:3::1')); assert.equal(network('::ffff:203.0.113.4'), '203.0.113.4'); assert.equal(network('203.0.113.4'), '203.0.113.4'); assert.equal(network('2001:0db8::1'), network('2001:db8:0:0:1::')); assert.equal(network('nonsense'), 'nonsense');
  for (let i = 1; i < 4; i++) await dial(`2001:db8:1:2::${i}`); await assert.rejects(dial('2001:db8:1:2::9')); await dial('2001:db8:1:3::9');
});
await test('a text is never cut through an emoji', {}, async () => { for (const t of [cleanChat('a'.repeat(139) + '😀'), cleanName('a'.repeat(15) + '😀'), cleanChat('😀'.repeat(80))]) assert.ok(t.isWellFormed(), t); });
await test('raw connections that never join are still counted against the per-address limit', { maxPerIp: 4 }, async ({ url }) => {
  const { WebSocket } = await import('ws'), wsUrl = url.replace('http', 'ws') + '/socket.io/?EIO=4&transport=websocket', open = []; let accepted = 0;
  for (let i = 0; i < 12; i++) { const ok = await new Promise(r => { const w = new WebSocket(wsUrl); w.on('open', () => { open.push(w); r(true); }); w.on('error', () => r(false)); w.on('unexpected-response', () => r(false)); }); if (ok) accepted++; await wait(25); }
  open.forEach(w => w.close()); assert.ok(accepted <= 4, 'opened ' + accepted + ' raw connections, limit was 4');
});
await test('one address cannot make more campuses than its share, and seats are still handed out', { maxRoomsPerIp: 2, maxServers: 6, maxPlayers: 60 }, async ({ join, S }) => {
  const a = await join({ make: 'private' }), b = await join({ make: 'open' }); assert.ok(a.r.ok && b.r.ok, 'first two made');
  assert.equal((await join({ make: 'private' })).r.err, 'max', 'a third from the same address is refused');
  assert.equal((await join({ make: 'open' })).r.err, 'max', 'open rooms are capped too');
  const quick = await join(); assert.ok(quick.r.ok, 'a quick-join seat the server opens itself still works');
  assert.ok(S.lobby.all.size <= S.lobby.cfg.maxServers);
});
await test('an idle player loses the seat only when someone waits', { idleMs: 200, softCap: 2, hardCap: 2, maxServers: 1 }, async ({ join }) => { const a = await join(), b = await join(); await wait(1300); assert.ok(a.s.connected); const ping = setInterval(() => b.s.emit('m', state(Math.random(), 1, 1)), 60), bye = next(a.s, 'bye'), c = await join(); assert.equal(c.r.err, 'queue'); const seat = next(c.s, 'seat'); assert.equal((await bye).why, 'idle'); assert.ok((await seat).ok); clearInterval(ping); });
await test('names, chat and looks are cleaned', {}, async () => { assert.equal(cleanName('  Dubs  W '), 'Dubs W'); assert.match(cleanName('fuckface'), /^Dawg \d+$/); assert.match(cleanName(''), /^Dawg/); assert.equal(cleanChat('this exam is fucking hard'), 'this exam is fucking hard'); assert.ok(cleanChat('you faggot').includes('*')); assert.deepEqual(cleanLook({ shape: 'x', outfit: 1e9, tint: 'url(x)', h: 50 }), { shape: 'f0', outfit: 40, hair: 0, skin: 0, h: 1.1 }); });
await test('older bodies, hats, beards and glasses reach other players, and nothing made up does', {}, async ({ join }) => {
  const a = await join({ look: { shape: 'm2', outfit: 4, hair: 1, skin: 2, h: 1, hat: '#c4532b', x: ['beard', 'cap'] } }), b = await join(), want = { shape: 'm2', outfit: 4, hair: 1, skin: 2, h: 1, hat: '#c4532b', x: ['cap', 'beard'] }; assert.deepEqual(cleanLook({ ...want, hat: 'red', x: ['cap', 'cap', '__proto__', { a: 1 }, 'beard'] }), { shape: 'm2', outfit: 4, hair: 1, skin: 2, h: 1, x: ['cap', 'beard'] }); assert.equal(cleanLook({ x: 'cap' }).x, undefined); assert.equal(cleanLook({ x: ['crown'] }).x, undefined);
  assert.deepEqual(b.r.members.find(m => m.pid === a.r.pid).look, want); const heard = next(b.s, 'look'); a.s.emit('look', { look: { ...want, shape: 'f2', x: ['bucket', 'glasses'] } }); assert.deepEqual((await heard).look, { ...want, shape: 'f2', x: ['bucket', 'glasses'] }); });
await test('two players race the loop and only scooters count', { moveCheck: false }, async ({ join, S }) => { const a = await join(), b = await join(), seen = []; b.s.on('race', r => seen.push(r)); a.s.emit('race', { op: 'join' }); await wait(60); b.s.emit('race', { op: 'join' }); await wait(120); assert.deepEqual(seen.at(-1).racers.map(r => r.slot), [0, 1]); const race = [...S.lobby.all.values()][0].race; race.startAt = Date.now(); await wait(400); assert.equal(seen.at(-1).phase, 'run');
  const go = async (who, g, mode) => { const p = state(g.x, 0, g.z); p[16] = mode; who.s.emit('m', p); await wait(110); }, gate = pid => seen.at(-1).racers.find(r => r.id === pid).gate;
  await go(a, GATES[0], 0); assert.equal(gate(a.r.pid), 0, 'on foot'); await go(a, GATES[5], 2); assert.equal(gate(a.r.pid), 0, 'short cut'); for (const g of GATES) await go(a, g, 2); assert.equal(gate(a.r.pid), GATES.length); assert.ok(seen.at(-1).racers[0].time > 0); assert.equal(seen.at(-1).phase, 'run', 'waits for the second rider'); b.s.emit('race', { op: 'quit' }); await wait(200); assert.equal(seen.at(-1).phase, 'over'); });
await test('a street race counts cars only, allows cut corners, hands out items and keeps a leaderboard', { moveCheck: false }, async ({ join, S }) => {
  const C = course('ave'), a = await join(), b = await join(), seen = [], ev = []; a.s.on('race', r => { seen.push(r); ev.push(...r.ev); }); a.s.emit('race', { op: 'join', on: 'ave' }); await wait(60); b.s.emit('race', { op: 'join', on: 'lemon' }); await wait(120); assert.equal(seen.at(-1).course, 'ave', 'the first to join picks'); assert.equal(seen.at(-1).racers.length, 2);
  const race = [...S.lobby.all.values()][0].race; race.startAt = Date.now(); await wait(250); const go = async (who, g, mode = 8, yaw = 0) => { const p = state(g.x, 0, g.z); p[16] = mode; p.writeInt16LE(yaw * 10000, 12); who.s.emit('m', p); await wait(110); }, r = pid => seen.at(-1).racers.find(q => q.id === pid);
  await go(a, C.gates[0], 2); assert.equal(r(a.r.pid).gate, 0, 'scooter'); await go(a, C.gates[2]); assert.equal(r(a.r.pid).gate, 3, 'corner cut'); await go(a, C.gates[8]); assert.equal(r(a.r.pid).gate, 3, 'too far');
  await go(a, C.boxes[4]); assert.ok(r(a.r.pid).item, 'took a box'); assert.ok(seen.at(-1).items.off.includes(4)); race.items.has.set(a.r.pid, 'brick'); await go(a, { x: 10, z: 10 }); a.s.emit('race', { op: 'use' }); await wait(150); const k = seen.at(-1).items.bricks[0]; assert.ok(k.z < 10, 'behind'); await go(b, k); assert.ok(ev.some(e => e.k === 'spin' && e.id === b.r.pid)); race.items.has.set(b.r.pid, 'goose'); b.s.emit('race', { op: 'use' }); await wait(150); assert.equal(ev.find(e => e.item === 'goose' && e.k === 'use').to, a.r.pid, 'goes for whoever is ahead');
  for (const g of C.gates.slice(3)) await go(a, g); assert.ok(r(a.r.pid).time > 0); assert.equal(seen.at(-1).boards.ave.length, 1); });
await test('football with friends: sign-up, votes, kick-off, positions, input, strangers, late arrivals and dropping out', { moveCheck: false, softCap: 4 }, async ({ join, S }) => {
  const a = await join({ name: 'Ana' }), b = await join({ name: 'Bo' }), c = await join({ name: 'Cy' }), L = { a: [], b: [], c: [] }, fs = { a: [], c: [] }, A = a.r.pid, B = b.r.pid; for (const [k, w] of [['a', a], ['b', b], ['c', c]]) w.s.on('foot', v => L[k].push(v)); a.s.on('fs', u => fs.a.push(u)); c.s.on('fs', u => fs.c.push(u));
  const say = async (w, d, e = 'foot') => { w.s.emit(e, d); await wait(80); }, g = () => L.a.at(-1).g; await say(a, { op: 'open' }); assert.deepEqual(g().crew, [A]); assert.equal(L.c.at(-1).g.ph, 'lobby', 'everybody hears about the sign-up'); await say(b, { op: 'join' }); await say(a, { op: 'wish', p: 'QB' }); await say(b, { op: 'wish', p: 'QB' });
  await say(a, { op: 'vote', p: 'QB', who: B }); assert.equal(g().votes[A].QB, B); for (const d of [null, 5, { op: 'wish', p: '__proto__' }, { op: 'vote', p: 'QB', who: 'nobody' }, { op: 'go' }]) await say(b, d); assert.equal(g().ph, 'lobby'); await say(a, { op: 'go' }); assert.equal(g().ph, 'intro'); assert.equal(g().who[6], B, 'votes pick the quarterback'); assert.ok(g().who.includes(A));
  await wait(400); assert.ok(fs.a.length > 4, 'positions arrive'); assert.equal(fs.a.at(-1).byteLength ?? fs.a.at(-1).length, 150); assert.equal(fs.c.length, 0, 'somebody far away is not sent them'); for (const d of [null, { x: 'a', y: {} }, { x: 1e9, y: NaN }, { x: 1, y: 0, s: 1 }]) await say(a, d, 'footin'); const F = [...S.lobby.all.values()][0].foot; assert.ok(F.g.men.every(m => Number.isFinite(m.x + m.y)));
  await say(c, { op: 'act' }); await say(c, { op: 'pick', p: 'slants' }); const d = await join(); assert.equal(d.r.foot.ph, 'intro', 'somebody who arrives late is told about the match'); await say(d, { op: 'join' }); assert.equal(g().crew.length, 3, 'and can take a place'); b.s.disconnect(); await wait(150); assert.ok(!g().crew.includes(B)); assert.equal(g().who[6] === B, false); await say(a, { op: 'quit' }); await say(d, { op: 'quit' }); assert.equal(g(), null, 'nobody left, match over');
});
await test('a kitchen shift with friends: joining, sharing food, orders, strangers and dropping out', { moveCheck: false, softCap: 4 }, async ({ join, S }) => {
  const a = await join({ name: 'Ana' }), b = await join({ name: 'Bo' }), c = await join(), L = { a: [], b: [], c: [] }, rows = [], pos = []; a.s.on('kit', v => L.a.push(v)); b.s.on('kit', v => L.b.push(v)); c.s.on('kit', v => L.c.push(v)); c.s.on('kits', l => rows.push(l)); b.s.on('kitp', d => pos.push(d)); c.s.on('kitp', () => L.c.push('leak'));
  const say = async (w, d, e = 'kit') => { w.s.emit(e, d); await wait(90); }; await say(a, { op: 'join', place: 'burger' }); assert.deepEqual(rows.at(-1)[0].crew, [a.r.pid]); await say(b, { op: 'join', place: 'burger' }); assert.deepEqual(L.a.at(-1).crew, [a.r.pid, b.r.pid]); await say(a, { op: 'go' }); assert.equal(L.b.at(-1).ph, 'count');
  await say(a, [4.5, 1.5, 0], 'kitp'); assert.deepEqual(pos.at(-1), { p: a.r.pid, m: [4.5, 1.5, 0] }); for (const d of [[1], 'x', null, [NaN, 1, 2], { op: 'use' }]) await say(a, d, 'kitp'); for (const d of [null, 5, { op: 'use', i: 'x' }, { op: 'join', place: '__proto__' }, { op: 'work', i: 1e9 }]) await say(a, d);
  await wait(3300); assert.equal(L.b.at(-1).ph, 'play'); assert.equal(L.b.at(-1).orders.length, 1); await say(a, { op: 'use', i: 11, x: 1.4, z: 1.5 }); assert.equal(L.b.at(-1).hands[a.r.pid].k, 'bun', 'Bo sees what Ana picked up'); await say(a, { op: 'use', i: 22, x: 1.4, z: 1.5 }); assert.equal(L.b.at(-1).hands[a.r.pid], null);
  await say(a, { op: 'use', i: 11, x: 1.4, z: 1.5 }); await say(a, { op: 'use', i: 28, x: 5.5, z: 1.6 }); assert.equal(L.b.at(-1).cells[28].it.k, 'bun'); await say(b, { op: 'use', i: 28, x: 5.5, z: 1.6 }); assert.equal(L.a.at(-1).hands[b.r.pid].k, 'bun', 'Bo takes what Ana put down'); await say(b, { op: 'use', i: 33, x: 5.5, z: 1.6 }); assert.equal(L.a.at(-1).hands[b.r.pid].k, 'bun', 'nothing happens out of reach');
  const d = await join(); assert.equal(d.r.kits.length, 1, 'someone who arrives late knows there is a kitchen to join'); assert.equal(L.c.length, 0, 'only the cooks hear about it'); b.s.disconnect(); await wait(150); assert.deepEqual(L.a.at(-1).crew, [a.r.pid]); await say(a, { op: 'leave' }); assert.equal(rows.at(-1).length, 0); assert.equal([...S.lobby.all.values()][0].kit.rooms.length, 0);
});
await test('the barbershop: sitting, cutting, a student at the chair, leaving and dropping', { moveCheck: false, softCap: 4 }, async ({ join }) => {
  const a = await join(), b = await join(), c = await join(), seen = [], ev = [], snips = []; c.s.on('barber', d => { seen.push(d.ch); ev.push(...d.ev); }); c.s.on('snip', d => snips.push(d)); const say = async (w, d, e = 'barber') => { w.s.emit(e, d); await wait(120); }, last = () => seen.at(-1);
  await say(a, { op: 'sit', i: 2, cut: 'not a haircut' }); assert.equal(last()[2].c, a.r.pid); await say(b, { op: 'sit', i: 2 }); assert.equal(last()[2].c, a.r.pid); await say(b, new Uint8Array([5, 0, 2]), 'snip'); assert.equal(snips.length, 0, 'nobody cuts from across the lawn');
  await say(b, { op: 'barb', i: 2 }); assert.equal(last()[2].b, b.r.pid); await say(b, new Uint8Array([5, 0, 2, 44, 1, 35]), 'snip'); assert.equal(snips.length, 1); assert.equal(snips[0].i, 2); await say(b, new Uint8Array([5, 0]), 'snip'); await say(b, 'hello', 'snip'); await say(a, new Uint8Array([6, 0, 2]), 'snip'); assert.equal(snips.length, 1, 'bad data and the customer are ignored');
  const d = await join(); const cut = Buffer.from(d.r.barber[2].cut, 'base64'); assert.equal(cut[5], 2); assert.equal(cut[300], 35); assert.equal(cut[6], 15, 'someone who arrives late sees the hair as it is');
  await say(b, { op: 'done' }); const e = ev.at(-1); assert.deepEqual([e.k, e.c, e.b], ['done', a.r.pid, b.r.pid]); assert.equal(Buffer.from(e.cut, 'base64')[5], 2); assert.equal(last()[2].c, ''); assert.equal(last()[2].b, b.r.pid);
  await wait(5200); assert.ok(last()[2].npc > 0, 'a student walks up'); const n = ev.length; b.s.disconnect(); await wait(1200); assert.equal(last()[2].b, ''); assert.equal(ev.length, n + 1);
  await say(a, { op: 'sit', i: 0 }); await say(a, { op: 'house' }); assert.equal(last()[0].b, 'house'); await say(a, new Uint8Array([9, 0, 0]), 'snip'); assert.equal(snips.length, 2); await say(c, { op: 'barb', i: 0 }); assert.equal(last()[0].b, 'house'); await say(a, { op: 'leave' }); assert.deepEqual([last()[0].c, last()[0].b], ['', '']);
});
await test('a pizza run: a driver, a friend on the roof, hits, misses and the end', { moveCheck: false }, async ({ join }) => { const a = await join(), b = await join(), c = await join(), seen = [], ev = []; c.s.on('pizza', d => { seen.push(d.runs); ev.push(...d.ev); }); const say = async (w, d) => { w.s.emit('pizza', d); await wait(120); }; for (const w of [a, b, c]) w.s.emit('m', state(-566, 20, -100)); await wait(150);
  await say(a, { op: 'start' }); const n = seen.at(-1)[0].n; await say(b, { op: 'join', n }); await say(c, { op: 'join', n }); assert.deepEqual(seen.at(-1)[0].crew, [a.r.pid, b.r.pid]); const S = seen.at(-1)[0].stops[0]; b.s.emit('m', state(S.x - 8, 20, S.z)); await wait(120); await say(b, { op: 'land', x: S.x + 1, z: S.z }); assert.equal(seen.at(-1)[0].stops[0].by, b.r.pid); await say(b, { op: 'land', x: S.x, z: S.z + 20 }); assert.equal(ev.at(-1).k, 'miss'); await say(c, { op: 'land', x: S.x, z: S.z }); assert.equal(seen.at(-1)[0].left, 7); await say(b, { op: 'quit' }); assert.equal(seen.at(-1)[0].crew.length, 1); await say(a, { op: 'quit' }); assert.equal(seen.at(-1).length, 0); });
await test('lifts and throws are passed on, and nonsense is not', { moveCheck: false }, async ({ join }) => { const a = await join(), b = await join(), got = []; b.s.on('toss', d => got.push(d)); a.s.emit('m', state(0, 0, 0)); await wait(120); const t = async d => { a.s.emit('toss', d); await wait(90); }; await t({ op: 'lift', k: 'rocket' }); await t({ op: 'throw', p: [0, 1, 0], v: [0, 5, 9] }); assert.equal(got.length, 0); await t({ op: 'lift', k: 'bench', h: [1, 1] }); await t({ op: 'throw', p: [0, 1, 1], v: [0, 0, 900], yaw: 1 }); await t({ op: 'rest', p: [500, 0, 1], yaw: 1 }); await t({ op: 'rest', p: [9, 0, 1], yaw: 1 });
  assert.deepEqual(got.map(g => g.op), ['lift', 'throw', 'rest']); assert.equal(Math.round(got[1].v[2]), 22, 'speed capped'); assert.equal(got[0].from, a.r.pid);
  const mine = []; b.s.on('toss', d => mine.push(d.op)); b.s.emit('m', state(0, 0, 0)); await wait(120); await t({ op: 'lift', k: 'bin', h: [1, 1] }); b.s.emit('toss', { op: 'lift', k: 'bin', h: [1.2, 1] }); await wait(90); assert.deepEqual(mine, ['lift', 'taken'], 'the second hand comes too late'); b.s.emit('toss', { op: 'lift', k: 'bin', h: [4, 1] }); await wait(90); assert.equal(mine.length, 2, 'another bin is free'); });
await test('a UW Royale match keeps its own campus and only opens the vault for the right player', { moveCheck: false, royaleMin: 2, royaleLobbyMs: 250, royaleCap: 31 }, async ({ join, S }) => {
  const h = await join(), a = await join({ mode: 'royale' }), seen = []; a.s.on('roy', r => seen.push(r)); const b = await join({ mode: 'royale' });
  assert.equal(a.r.mode, 'royale'); assert.equal(a.r.code, b.r.code); assert.notEqual(a.r.code, h.r.code); assert.notEqual((await join()).r.code, a.r.code, 'plain play stays out of the match');
  await wait(900); assert.equal(seen.at(-1).phase, 'run'); const R = S.lobby.all.get(a.r.code).roy, v = R.plan.vault, code = R.plan.code, claim = () => ask(a.s, 'roy', { op: 'claim', code }), at = async (x, z) => { a.s.emit('m', state(x, 40, z)); await wait(120); };
  await at(v.x, v.z); assert.equal((await claim()).ok, false, 'no stones yet');
  const mine = () => seen.at(-1).players.find(p => p.id === a.r.pid);
  for (const n of [1, 2, 3]) await ask(a.s, 'roy', { op: 'step', n }); assert.equal(mine().step, 0, 'stones cannot be ticked off from the vault, away from the stone');
  for (const n of [1, 2, 3]) { const st = R.plan.stones[n - 1]; await at(st.x, st.z); await ask(a.s, 'roy', { op: 'step', n }); } assert.equal(mine().step, 3, 'each stone counts once the player is standing on it');
  await at(v.x + 60, v.z); assert.equal((await claim()).ok, false, 'too far'); await at(v.x + 1, v.z); assert.equal((await ask(a.s, 'roy', { op: 'claim', code: code.map(n => n % 9 + 1) })).ok, false, 'wrong numbers');
  assert.equal((await claim()).ok, true); await wait(80); assert.equal(seen.at(-1).phase, 'over'); assert.equal(seen.at(-1).winner.id, a.r.pid);
  assert.notEqual((await join({ mode: 'royale' })).r.code, a.r.code, 'a finished match takes nobody new');
});
await test('a challenge is asked, answered, relayed and ended', {}, async ({ join }) => {
  const a = await join({ name: 'Ann' }), b = await join({ name: 'Ben' }), c = await join({ name: 'Cy' });
  assert.equal((await ask(a.s, 'duel', { op: 'ask', to: a.r.pid, game: 'chess' })).ok, false, 'not yourself'); assert.equal((await ask(a.s, 'duel', { op: 'ask', to: b.r.pid, game: 'poker' })).ok, false, 'only known games');
  const got = next(b.s, 'duel'), q = await ask(a.s, 'duel', { op: 'ask', to: b.r.pid, game: 'chess' }); assert.ok(q.ok); const m = await got; assert.equal(m.op, 'ask'); assert.equal(m.from, a.r.pid); assert.equal(m.game, 'chess');
  assert.equal((await ask(c.s, 'duel', { op: 'ask', to: b.r.pid, game: 'mog' })).err, 'busy', 'someone with a question open is busy'); assert.equal((await ask(b.s, 'duel', { op: 'yes', id: 'nope' })).ok, false);
  const sa = next(a.s, 'duel'), sb = next(b.s, 'duel'); assert.ok((await ask(b.s, 'duel', { op: 'yes', id: q.id })).ok); const [x, y] = [await sa, await sb]; assert.equal(x.op, 'start'); assert.equal(y.op, 'start'); assert.equal(x.slot, 0); assert.equal(y.slot, 1); assert.notEqual(x.white, y.white); assert.equal(x.seed, y.seed); assert.equal(x.with, b.r.pid);
  assert.equal((await ask(c.s, 'duel', { op: 'ask', to: a.r.pid, game: 'chess' })).err, 'busy', 'players in a game are busy');
  const mv = next(b.s, 'duel'); assert.ok((await ask(a.s, 'duel', { op: 'msg', id: q.id, t: 'mv', n: 1234 })).ok); assert.deepEqual(await mv, { op: 'msg', id: q.id, t: 'mv', n: 1234 });
  for (const bad of [{ t: 'mv', n: -1 }, { t: 'mv', n: 1.5 }, { t: 'mv', n: 1 << 30 }, { t: 'sy', k: 'Not ok!' }, { t: 'sy', k: 'ok', v: NaN }, { t: 'eval', n: 1 }]) assert.equal((await ask(a.s, 'duel', { op: 'msg', id: q.id, ...bad })).ok, false, JSON.stringify(bad));
  assert.equal((await ask(c.s, 'duel', { op: 'msg', id: q.id, t: 'mv', n: 5 })).ok, false, 'outsiders cannot talk into a game');
  const sy = next(a.s, 'duel'); await ask(b.s, 'duel', { op: 'msg', id: q.id, t: 'sy', k: 'r1', v: 61 }); assert.deepEqual(await sy, { op: 'msg', id: q.id, t: 'sy', k: 'r1', v: 61 });
  const r1 = next(a.s, 'duel'), r2 = next(b.s, 'duel'); await ask(a.s, 'duel', { op: 'again', id: q.id }); assert.equal((await r2).k, 'again'); const n1 = next(a.s, 'duel'); await ask(b.s, 'duel', { op: 'again', id: q.id }); const s2 = await n1; assert.equal(s2.op, 'start'); assert.equal(s2.white, !x.white, 'colors swap for the rematch'); void r1;
  const end = next(b.s, 'duel'); a.s.disconnect(); assert.deepEqual(await end, { op: 'end', id: q.id, why: 'left' }); assert.ok((await ask(c.s, 'duel', { op: 'ask', to: b.r.pid, game: 'mog' })).ok, 'the survivor is free again');
});
await test('a challenge nobody answers runs out, and a decline is told', { }, async ({ join }) => {
  const a = await join(), b = await join(), no = next(a.s, 'duel'), q = await ask(a.s, 'duel', { op: 'ask', to: b.r.pid, game: 'mog' }); await ask(b.s, 'duel', { op: 'no', id: q.id }); assert.deepEqual(await no, { op: 'no', id: q.id, why: 'no' });
  await wait(2600); const cancel = next(b.s, 'duel'), q2 = await ask(a.s, 'duel', { op: 'ask', to: b.r.pid, game: 'chess' }); assert.ok(q2.ok); await cancel; await ask(a.s, 'duel', { op: 'no', id: q2.id });
});
await test('Gubby: one player starts, another joins, and they fill 20 cups between them', { moveCheck: false }, async ({ join }) => {
  const a = await join({ name: 'Ann' }), b = await join({ name: 'Ben' }), at = async (q, p) => { q.s.emit('m', state(p.x, 50, p.z)); await wait(60); }, op = (q, o) => ask(q.s, 'mis', { k: 'gubby', ...o });
  assert.equal((await op(a, { op: 'start' })).ok, false, 'too far away to start'); await at(a, GUBBY); let seen = null; b.s.on('mis', m => { seen = m; }); assert.ok((await op(a, { op: 'start' })).ok); await wait(60); assert.equal(seen.gubby.by, 'Ann'); assert.ok((await op(b, { op: 'join' })).ok); assert.equal((await op(b, { op: 'join' })).ok, false, 'nobody joins twice');
  const c = await join({ name: 'Cat' }); assert.equal(c.r.mis.gubby.team.length, 2, 'a newcomer hears about it'); assert.equal((await op(a, { op: 'fill', i: 0 })).ok, false, 'no fountain here');
  for (const [q, w] of [[a, 1], [b, 2], [a, 3], [b, 4], [a, 0]]) { await at(q, WELLS[w]); for (let i = 0; i < 4; i++) assert.ok((await op(q, { op: 'fill', i: w })).ok); assert.equal((await op(q, { op: 'fill', i: w })).ok, false, 'the tray is full'); if (w === 1) { assert.ok((await op(q, { op: 'spill', n: 1 })).ok); await wait(40); assert.equal(seen.gubby.team[0].c, 3); } await at(q, GUBBY); assert.ok((await op(q, { op: 'give' })).ok); }
  await wait(60); assert.equal(seen.gubby.cups, 19); await at(b, WELLS[1]); assert.equal((await op(b, { op: 'fill', i: 1 })).ok, false, 'that fountain is empty for a while');
});
await test('Rainier: more than half must vote to skip the opening, beams break rocks, and damage is limited by time', { moveCheck: false }, async ({ join, S }) => {
  const a = await join({ name: 'Ann' }), b = await join({ name: 'Ben' }), op = (q, o) => ask(q.s, 'mis', { k: 'rainier', ...o }); a.s.emit('m', state(SCOPE.x, 50, SCOPE.z)); b.s.emit('m', state(SCOPE.x, 50, SCOPE.z)); await wait(60); let m = null; b.s.on('mis', q => { m = q.rainier; });
  assert.ok((await op(a, { op: 'start' })).ok); assert.ok((await op(b, { op: 'join' })).ok); await op(a, { op: 'skip' }); await wait(60); assert.equal(m.phase, 'intro'); await op(b, { op: 'skip' }); await wait(60); assert.equal(m.phase, 'run');
  const M = [...S.lobby.all.values()][0].mis, r = M.plan[0]; M.m.rainier.runAt = Date.now() - r.at - r.fly * .75; const p = rockAt(r, .75); a.s.emit('m', state(p[0], p[1] - 40, p[2])); await wait(60); await op(a, { op: 'zap', r: 0, ms: 600 }); await op(a, { op: 'zap', r: 0, ms: 9999 }); assert.ok(!M.m.rainier.gone[0], 'asking for more does not help'); for (let i = 0; i < 40 && !M.m.rainier.gone[0]; i++) { await wait(130); await op(a, { op: 'zap', r: 0, ms: 130 }); } assert.equal(M.m.rainier.gone[0], 1); assert.equal(M.m.rainier.team[0].c, 1);
  const beam = next(b.s, 'misb'); a.s.emit('misb', [1, 2, 3]); assert.deepEqual(await beam, { from: a.r.pid, b: [1, 2, 3] }); M.m.rainier.runAt = Date.now() - 400000; await wait(700); assert.equal(m.phase, 'lose'); assert.ok((await op(a, { op: 'leave' })).ok); assert.ok((await op(a, { op: 'start', again: true })).ok, 'another try from anywhere');
});
await test('Costco: hot dogs go to whoever stands on them first, thieves take the rest, and the drop ends', { moveCheck: false }, async ({ join, S }) => {
  const a = await join({ name: 'Ann' }), b = await join({ name: 'Ben' }), at = async (q, x, z) => { q.s.emit('m', state(x, 50, z)); await wait(60); }, op = (q, o) => ask(q.s, 'mis', { k: 'costco', ...o }); let m = null; b.s.on('mis', q => { m = q.costco; });
  assert.equal((await op(a, { op: 'start' })).ok, false, 'start at the table'); await at(a, STALL.x, STALL.z); assert.ok((await op(a, { op: 'start' })).ok); assert.ok((await op(b, { op: 'join' })).ok); await op(a, { op: 'skip' }); await op(b, { op: 'skip' }); await wait(60); assert.equal(m.phase, 'run');
  const M = [...S.lobby.all.values()][0].mis, D = hotdogs(m.seed), h = D[0]; assert.equal(JSON.stringify(D), JSON.stringify(M.dogs), 'everyone works out the same hot dogs');
  await at(a, h.x, h.z); assert.equal((await op(a, { op: 'grab', i: 0 })).ok, false, 'still on the roof'); M.m.costco.runAt = Date.now() - h.at - FALL_MS; await at(b, h.x + 40, h.z); assert.equal((await op(b, { op: 'grab', i: 0 })).ok, false, 'too far away');
  assert.ok((await op(a, { op: 'grab', i: 0 })).ok); assert.equal((await op(a, { op: 'grab', i: 0 })).ok, false, 'one hot dog, one catch'); await wait(60); assert.equal(m.team[0].c, 1);
  const th = D.find(q => q.th && q.id > 0); M.m.costco.runAt = Date.now() - th.at - FALL_MS - th.steal - 50; await wait(700); assert.ok(m.got[th.id].startsWith('#'), 'a thief got there first'); assert.ok(m.lost >= 1);
  M.m.costco.runAt = Date.now() - RUN_MS - 10; await wait(700); assert.equal(m.phase, 'win'); assert.equal(Object.keys(m.got).length, D.length, 'every hot dog is accounted for');
});
await test('Pilchuck: a team meets every moment on the trail in order, and only hands that hold on pull the professor up', { moveCheck: false }, async ({ join, S }) => {
  const a = await join({ name: 'Ann' }), b = await join({ name: 'Ben' }), at = async (q, p, off = 0) => { q.s.emit('m', state(p.x + off, 1200, p.z)); await wait(60); }, op = (q, o) => ask(q.s, 'mis', { k: 'pilchuck', ...o }); let m = null; b.s.on('mis', q => { m = q.pilchuck; });
  assert.equal((await op(a, { op: 'start' })).ok, false, 'start at the booth'); await at(a, BOOTH); assert.ok((await op(a, { op: 'start' })).ok); assert.ok((await op(b, { op: 'join' })).ok); const M = [...S.lobby.all.values()][0].mis.m.pilchuck;
  await op(a, { op: 'skip' }); await wait(60); assert.equal(m.phase, 'intro', 'one of two is not enough'); await op(b, { op: 'skip' }); await wait(60); assert.equal(m.phase, 'hike');
  assert.equal((await op(a, { op: 'reach', i: 1 })).ok, false, 'nobody has signed the register'); assert.equal((await op(a, { op: 'sign' })).ok, false, 'too far from the register'); await at(a, GOALS[0]); assert.ok((await op(a, { op: 'sign' })).ok); await wait(60); assert.equal(m.step, 1); assert.equal(m.signed[0][1], 'Ann');
  await at(b, GOALS[2]); assert.equal((await op(b, { op: 'reach', i: 2 })).ok, false, 'no walking past the old trees');
  for (const i of [1, 2]) { await at(b, GOALS[i], 90); assert.equal((await op(b, { op: 'reach', i })).ok, false, 'not there yet'); await at(b, GOALS[i]); assert.ok((await op(b, { op: 'reach', i })).ok); await wait(60); assert.equal(m.phase, 'moment'); assert.equal((await op(b, { op: 'reach', i: i + 1 })).ok, false, 'the moment is still playing'); M.beatAt -= MOMENT_MS[GOALS[i].n]; await wait(700); assert.equal(m.phase, 'hike'); assert.equal(m.step, i + 1); }
  await at(a, GOALS[3]); assert.ok((await op(a, { op: 'reach', i: 3 })).ok); await wait(60); assert.equal(m.phase, 'catch'); assert.equal((await op(a, { op: 'grab' })).ok, false, 'he has not slipped yet'); M.beatAt -= REACH_MS; assert.equal((await op(a, { op: 'pull' })).ok, false, 'pulling takes a hand on him'); assert.ok((await op(a, { op: 'grab' })).ok); assert.ok((await op(b, { op: 'grab' })).ok); assert.equal((await op(b, { op: 'grab' })).ok, false, 'one hand each');
  await op(a, { op: 'pull' }); const one = M.pull; await op(a, { op: 'pull' }); assert.ok(M.pull <= one, 'a key held down is one pull'); for (let i = 0; i < 90 && !M.upAt; i++) { await Promise.all([op(a, { op: 'pull' }), op(b, { op: 'pull' })]); await wait(PULL_GAP_MS + 10); } assert.ok(M.upAt, 'two people pull him up'); M.upAt -= MOMENT_MS.ledge; await wait(700); assert.equal(m.phase, 'hike'); assert.equal(m.step, 4);
  await at(a, GOALS[4]); assert.ok((await op(a, { op: 'reach', i: 4 })).ok); M.beatAt -= MOMENT_MS.view; await wait(700); await at(b, GOALS[5]); assert.ok((await op(b, { op: 'reach', i: 5 })).ok); await wait(60); assert.equal(m.phase, 'win'); assert.equal((await op(a, { op: 'start' })).ok, false, 'already on it');
});
await test('A seat in Odegaard: two players share the leads and whispers, and positions are checked', { moveCheck: false }, async ({ join, S }) => {
  const a = await join({ name: 'Ann' }), b = await join({ name: 'Ben' }), at = async (q, x, h, z) => { q.s.emit('m', state(LIB.x + x, LIB.y + h, LIB.z + z)); await wait(60); }, op = (q, o) => ask(q.s, 'mis', { k: 'ode', ...o }); let m = null; b.s.on('mis', q => { m = q.ode; });
  assert.equal((await op(a, { op: 'start' })).ok, false, 'start next to her'); await at(a, HER[0], 0, HER[1]); assert.ok((await op(a, { op: 'start' })).ok); assert.ok((await op(b, { op: 'join' })).ok);
  for (const [i, [f, x, z]] of LEADS.entries()) { const q = i % 2 ? b : a; await at(q, x, STOREY[f], z); assert.ok((await op(q, { op: 'look', i })).ok, 'lead ' + i); } await wait(60); assert.equal(m.phase, 'rumor'); assert.equal(new Set(Object.values(m.seen)).size, 2, 'both found some');
  for (const q of [a, b]) await at(q, 40, STOREY[2], 50); for (let i = 0; i < 30 && m.phase === 'rumor'; i++) { await op(a, { op: 'whisper', i: i * 2 }); await op(b, { op: 'whisper', i: i * 2 + 1 }); await wait(760); } assert.equal(m.phase, 'run');
  await at(a, SEAT[0], STOREY[2], SEAT[1]); assert.ok((await op(a, { op: 'hold' })).ok); await at(b, HER[0], 0, HER[1]); await op(b, { op: 'lead' }); const M = [...S.lobby.all.values()][0].mis; await wait(700); assert.ok(M.m.ode.s > 0, 'she follows Ben while Ann keeps the seat');
});
// ---------------- security: movement, codes, floods, headers
const G0 = ground(), floor = (x, z) => G0.at(x, z) ?? 40, stand = (x, z, mode = 0, flags = 0) => { const b = state(x, floor(x, z) + 1, z); b[16] = mode; b[17] = 1; b[25] = flags; return b; };
const seat = (S, r) => [...S.lobby.all.values()].flatMap(c => [...c.members.values()]).find(m => m.pid === r.pid);
await test('the ground grid is loaded for the movement checks', {}, async () => { assert.ok(G0.m, 'world.json, terrain.bin and outer.bin found'); const y = G0.at(0, 0); assert.ok(y > 0 && y < 200, 'campus ground height ' + y); assert.equal(G0.at(90000, 90000), null, 'nothing known far away'); });
await test('a speed hack is refused and the player is sent back', {}, async ({ join, S }) => {
  const a = await join(), b = await join(); a.s.emit('m', stand(0, 0)); await wait(120); const fix = next(a.s, 'fix'); let seen = 0; b.s.on('s', p => { if (Buffer.from(p).readFloatLE(9) > 150) seen++; });
  a.s.emit('m', stand(200, 0)); const f = await fix; assert.ok(Math.abs(f.x) < .01, 'back to the last good spot'); await wait(200); assert.equal(seen, 0, 'nobody saw the jump'); assert.ok(Math.abs(seat(S, a.r).state.readFloatLE(0)) < .01);
  a.s.emit('m', stand(15, 0)); await wait(120); assert.ok(Math.abs(seat(S, a.r).state.readFloatLE(0) - 15) < .01, 'running speed is fine');
  await wait(1000); const fix2 = next(a.s, 'fix'); a.s.emit('m', stand(150, 0)); assert.ok(Math.abs((await fix2).x - 15) < .01, '135 m in a second is too fast on foot'); await wait(450); a.s.emit('m', stand(150, 0, 0, 2)); await wait(120); assert.ok(Math.abs(seat(S, a.r).state.readFloatLE(0) - 150) < .01, 'but not on ODM gear');
});
await test('a ride on the Loop is not too fast, running that fast is', {}, async () => {
  const ride = mode => { const r = new Referee(null); for (let i = 0; i <= 900; i++) { const b = stand(0, 0); b.writeFloatLE(i * 2.46, 8); b[16] = mode; if (!r.check(b, 1e6 + i * 100)) return i; } return -1; };
  assert.equal(ride(4), -1, 'aboard at 24.6 m/s for a minute and a half'); assert.ok(ride(0) > 0, 'on foot that is refused');
});
await test('an announced teleport is allowed once, and takes the player out of a race', {}, async ({ join, S }) => {
  const a = await join(), b = await join(), seen = []; a.s.on('race', r => seen.push(r)); a.s.emit('m', stand(0, 0)); await wait(100); a.s.emit('race', { op: 'join' }); b.s.emit('race', { op: 'join' }); await wait(150); assert.equal(seen.at(-1).racers.length, 2);
  a.s.emit('tp', { x: 500, y: floor(500, 0), z: 0 }); a.s.emit('m', stand(500, 0)); await wait(150); assert.ok(Math.abs(seat(S, a.r).state.readFloatLE(0) - 500) < .01, 'teleported'); assert.equal(seen.at(-1).racers.length, 1, 'out of the race');
  const fix = next(a.s, 'fix'); a.s.emit('m', stand(-300, 0)); assert.ok(Math.abs((await fix).x - 500) < .01, 'a second jump needs a second announcement');
  await wait(450); a.s.emit('tp', { x: 2000, y: 0, z: 0 }); const fix2 = next(a.s, 'fix'); a.s.emit('m', stand(900, 0)); assert.ok(Math.abs((await fix2).x - 500) < .01, 'only to the announced spot');
});
await test('flying is refused outside flying modes', {}, async ({ join, S }) => {
  const a = await join(), keep = RULES.hoverMs; RULES.hoverMs = 400; try {
    a.s.emit('m', stand(0, 0)); await wait(100); a.s.emit('tp', { x: 300, y: 0, z: 0 }); const high = stand(300, 0); high.writeFloatLE(floor(300, 0) + 400, 4); const fix = next(a.s, 'fix'); a.s.emit('m', high); await fix; assert.ok(Math.abs(seat(S, a.r).state.readFloatLE(0)) < .01, 'far above every roof');
    const fly = Buffer.from(high); fly[16] = 5; a.s.emit('m', fly); await wait(120); assert.ok(Math.abs(seat(S, a.r).state.readFloatLE(0) - 300) < .01, 'flying with S.S. is fine');
    const hover = stand(10, 0); hover.writeFloatLE(floor(10, 0) + 20, 4); hover[17] = 0; const T = Date.now(); let fixed = false; a.s.on('fix', () => { fixed = true; }); a.s.emit('tp', { x: 10, y: 0, z: 0 });
    while (Date.now() - T < 1200 && !fixed) { a.s.emit('m', hover); await wait(90); } assert.ok(fixed, 'hovering without coming down');
  } finally { RULES.hoverMs = keep; }
});
await test('a player cannot stand underground', {}, async ({ join, S }) => {
  const a = await join(); a.s.emit('m', stand(0, 0)); await wait(120); assert.ok(Math.abs(seat(S, a.r).state.readFloatLE(4) - (floor(0, 0) + 1)) < .5, 'on the ground to start');
  const under = stand(0, 0); under.writeFloatLE(floor(0, 0) - 19, 4); const fix = next(a.s, 'fix'); a.s.emit('m', under); await fix;
  assert.ok(seat(S, a.r).state.readFloatLE(4) > floor(0, 0) - 1, 'the underground position was refused and the player stayed on the surface');
});
await test('a player who keeps cheating is removed', {}, async ({ join }) => { const a = await join(); a.s.emit('m', stand(0, 0)); await wait(80); const bye = next(a.s, 'bye'); for (let i = 0; i < RULES.strikes + 2; i++) a.s.emit('m', stand(i % 2 ? 900 : -900, 0)); assert.equal((await bye).why, 'cheat'); });
await test('private codes are six letters, and an address that guesses wrong too often is slowed without holding up anyone else', {}, async ({ join, dial }) => {
  const p = await join({ make: 'private' }), o = await join({ make: 'open' }); assert.equal(p.r.code.length, 6); assert.equal(o.r.code.length, 4);
  const guess = async code => ask(await dial(), 'join', { ...PAPERS, name: 'G', look, code });
  for (let i = 0; i < 8; i++) assert.equal((await guess('ZZZZZZ')).err, 'none');
  assert.equal((await guess('ZZZZZZ')).err, 'slow', 'wrong guesses are slowed once the budget is spent');
  assert.equal((await guess(p.r.code)).err, 'slow', 'whoever is out of guesses is not told that this one was right');
  assert.equal((await ask(await dial('203.0.113.9'), 'join', { ...PAPERS, name: 'F', look, code: p.r.code })).code, p.r.code, 'a friend elsewhere never feels it');
});
await test('models are sent compressed, as models', {}, async ({ url }) => {
  if (!fs.existsSync(new URL('../dist/assets/chars/ss.glb.br', import.meta.url))) return console.log('     (no compressed models in dist: run npm run build first. Skipped)');
  for (const enc of ['br', 'gzip']) { const r = await fetch(`${url}/assets/chars/ss.glb`, { headers: { 'accept-encoding': enc } }); assert.equal(r.status, 200); assert.equal(r.headers.get('content-encoding'), enc); assert.equal(r.headers.get('content-type'), 'model/gltf-binary'); assert.equal(new TextDecoder().decode(new Uint8Array(await r.arrayBuffer()).subarray(0, 4)), 'glTF'); }
  const r = await fetch(`${url}/assets/chars/ss.glb`, { headers: { 'accept-encoding': 'identity' } }); assert.equal(r.headers.get('content-encoding'), null); assert.equal(r.headers.get('content-type'), 'model/gltf-binary');
});
await test('floods from one connection are dropped', {}, async ({ dial }) => { const s = await dial(); let n = 0; for (let i = 0; i < 1200; i++) s.emit('ping2', null, () => n++); await wait(600); assert.ok(n > 0 && n <= 420, 'answered ' + n); });
await test('an oversized message closes the connection', {}, async ({ dial }) => { const s = await dial(), gone = next(s, 'disconnect'); s.emit('chat', { t: 'x'.repeat(100000) }); await gone; });
await test('one address cannot open connections without end', {}, async ({ url }) => { let ok = 0, no = 0; const L = []; for (let i = 0; i < 30; i++) { const s = io(url, { transports: ['websocket'], reconnection: false, forceNew: true }); L.push(s); s.on('connect', () => ok++); s.on('connect_error', () => no++); } await wait(800); L.forEach(s => s.disconnect()); assert.ok(ok <= 21 && no >= 9, `${ok} in, ${no} refused`); });
await test('one address can fetch only so much in an hour, and still see the server is up', { httpMb: .0001, trustProxy: 1 }, async ({ url }) => {
  const get = (p, ip = '9.9.9.9', method = 'GET') => fetch(url + p, { method, headers: { 'X-Forwarded-For': ip } }).then(async r => { await r.text(); return r; }); for (let i = 0; i < 30; i++) await get('/nothing', '7.7.7.7', 'HEAD'); assert.equal((await get('/nothing', '7.7.7.7')).status, 404, 'only asking about a file counted'); const L = []; for (let i = 0; i < 12; i++) L.push((await get('/nothing')).status); assert.equal(L[0], 404); assert.equal(L.at(-1), 429, L.join()); assert.equal((await get('/nothing')).headers.get('retry-after'), '60'); assert.equal((await get('/health')).status, 200); assert.equal((await get('/nothing', '8.8.8.8')).status, 404, 'someone else is held up too');
});
await test('web answers carry security headers and floods get 429', { httpRate: 1, httpBurst: 3 }, async ({ url }) => {
  const r = await fetch(url + '/health'), h = k => r.headers.get(k); assert.match(h('content-security-policy'), /frame-ancestors 'none'/); assert.match(h('content-security-policy'), /script-src 'self' 'wasm-unsafe-eval'/); assert.equal(h('x-frame-options'), 'DENY'); assert.equal(h('x-content-type-options'), 'nosniff'); assert.ok(h('referrer-policy')); assert.match(h('permissions-policy'), /microphone=\(self\)/); assert.equal(h('x-powered-by'), null);
  const codes = []; for (let i = 0; i < 6; i++) codes.push((await fetch(url + '/health')).status); assert.ok(codes.includes(429), codes.join());
});
await test('hashed scripts stay cached forever, whichever compression is sent', {}, async ({ url }) => {
  const dir = new URL('../dist/assets/', import.meta.url), js = fs.existsSync(dir) && fs.readdirSync(dir).find(f => /^index-[\w-]{8}\.js$/.test(f) && fs.existsSync(new URL(f + '.br', dir)) && fs.existsSync(new URL(f + '.gz', dir))); if (!js) return console.log('     (no build in dist: run npm run build first. Skipped)');
  for (const enc of ['br', 'gzip', 'identity']) {
    const headers = { 'accept-encoding': enc }, r = await fetch(`${url}/assets/${js}`, { headers });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('content-encoding') ?? 'identity', enc);
    assert.match(r.headers.get('cache-control'), /immutable/, enc);
    assert.equal(r.headers.get('vary'), 'Accept-Encoding', enc);
    await r.arrayBuffer();
    const cached = await fetch(`${url}/assets/${js}`, { headers: { ...headers, 'cache-control': 'max-age=0', 'if-none-match': r.headers.get('etag') } });
    assert.equal(cached.status, 304, enc);
    assert.equal(cached.headers.get('vary'), 'Accept-Encoding', enc);
  }
});

// ---------------- regions (PA-Vacation): each map has its own campuses, lists, codes and ground
await test('each map keeps its own campuses, lists and codes', { maxServers: 4 }, async ({ join, dial, S }) => {
  const u = (await join()).r, p = (await join({ region: 'pa' })).r, p2 = (await join({ region: 'pa' })).r, odd = (await join({ region: '../etc' })).r; assert.notEqual(u.code, p.code); assert.equal(p2.code, p.code, 'Port Angeles players meet'); assert.equal(odd.code, u.code, 'an unknown region is the campus');
  assert.equal(S.lobby.all.get(p.code).region, 'pa'); assert.equal(S.lobby.all.get(u.code).region, 'uw');
  assert.deepEqual((await ask(await dial(), 'servers')).list.map(e => e.code), [u.code]); assert.deepEqual((await ask(await dial(), 'servers', { region: 'pa' })).list.map(e => e.code), [p.code]);
  assert.equal((await join({ code: p.code })).r.err, 'region', 'a Port Angeles code from the campus'); assert.equal((await join({ code: u.code, region: 'pa' })).r.err, 'region', 'a campus code from Port Angeles'); assert.equal((await join({ code: p.code.toLowerCase(), region: 'pa' })).r.code, p.code);
  const q = (await join({ make: 'private', region: 'pa' })).r; assert.equal(S.lobby.all.get(q.code).region, 'pa'); assert.equal((await join({ code: q.code })).r.err, 'region'); assert.equal((await join({ code: q.code, region: 'pa' })).r.code, q.code);
});
await test('the game has no campus: asking for it opens Edmonds, and its activities and Royale are refused', { campus: false }, async ({ join, S }) => {
  const u = await join({ region: 'uw' }), n = await join(), p = await join({ region: 'pa' }); for (const q of [u, n]) assert.equal(S.lobby.all.get(q.r.code).region, 'edmonds'); assert.equal(S.lobby.all.get(p.r.code).region, 'pa');
  for (const region of [undefined, 'uw', 'pa', 'edmonds']) assert.equal((await join({ mode: 'royale', region })).r.ok, false, `Royale in ${region}`);
  for (const q of [u, p]) for (const ev of ['foot', 'kit', 'race', 'pizza', 'barber', 'mis', 'pal']) assert.deepEqual(await ask(q.s, ev, {}), { ok: false, err: 'map' }, ev);
  assert.ok([...S.lobby.all.values()].every(c => c.region !== 'uw'));
});
await test('a seat on one map is not taken back from another', {}, async ({ join }) => { const a = (await join({ name: 'Ann' })).r, b = (await join({ name: 'Ann', region: 'pa', token: a.token })).r; assert.ok(b.ok); assert.notEqual(b.pid, a.pid); assert.notEqual(b.code, a.code); });
await test('the movement checks use the ground of the map the campus plays', {}, async ({ join, S }) => {
  const P = ground('pa'); assert.notEqual(P, ground('uw')); assert.equal(ground('uw'), G0); if (!P.m) return console.log('     (no Port Angeles height grids: its height checks are skipped. Skipped)');
  let hill = null; for (let x = -3000; x < 2400 && !hill; x += 50) for (let z = -3000; z < 1800 && !hill; z += 50) { const a = P.at(x, z), b = G0.at(x, z); if (a != null && b != null && a - b > RULES.roof + 4) hill = [x, z, a]; } if (!hill) return console.log('     (no Port Angeles hill above the campus roof line. Skipped)');
  const [x, z, y] = hill, on = () => { const b = state(x, y + 1, z); b[17] = 1; return b; }, a = await join({ region: 'pa' }), u = await join(); a.s.emit('m', on()); u.s.emit('m', on()); await wait(150);
  assert.ok(Math.abs(seat(S, a.r).state?.readFloatLE(0) - x) < .01, 'standing on a Port Angeles hill in Port Angeles'); assert.equal(seat(S, u.r).state, null, 'but far above the ground on the campus');
});
await test('the page may ask the weather services that live regions use', {}, async ({ url }) => { const c = (await fetch(url + '/health')).headers.get('content-security-policy'); assert.match(c, /connect-src [^;]*https:\/\/api\.weather\.gov/); assert.match(c, /connect-src [^;]*https:\/\/api\.open-meteo\.com/); });
// PA-Vacation: the shared ferry (server/ferry.js)
const DOCK = [-193.46, 10, -24.88], aboard = async (join, d = {}) => { const a = await join({ region: 'edmonds', ...d }); a.f = a.r.ferry; a.s.on('ferry', f => { a.f = f; }); a.s.emit('m', state(...DOCK)); await wait(120); return a; }, fast = async fn => { const was = { ...FERRY }; Object.assign(FERRY, { WAIT: 300, ALONE: 50, GAP: 700, TRIP: 1500, LATE: 200 }); try { await fn(); } finally { Object.assign(FERRY, was); } };
await test('the ferry takes everyone aboard, together, to one Port Angeles server', { softCap: 4, maxServers: 4 }, ({ join, S }) => fast(async () => {
  const a = await aboard(join, { name: 'Ann' }), b = await aboard(join, { name: 'Ben' }), c = await join({ region: 'edmonds' }); assert.equal(a.r.code, b.r.code); c.s.emit('m', state(59.6, 6, 85.4)); await wait(120);
  assert.equal((await ask(c.s, 'ferry', { op: 'call' })).ok, false, 'called from the street'); assert.equal((await ask(a.s, 'ferry', { op: 'call' })).ok, true); assert.equal((await ask(b.s, 'ferry', { op: 'call' })).ok, false, 'called twice'); await wait(60); assert.equal(b.f.by, 'Ann'); assert.ok(b.f.at > Date.now()); assert.equal((await ask(a.s, 'ferry', { op: 'land' })).ok, false, 'landed from the dock');
  await wait(500); assert.equal(b.f.at, 0); const id = b.f.out[0][0]; for (const q of [a, b]) assert.equal((await ask(q.s, 'ferry', { op: 'on', id })).ok, true); assert.equal((await ask(c.s, 'ferry', { op: 'on', id })).ok, false, 'aboard from the street'); assert.equal((await ask(a.s, 'ferry', { op: 'on', id: 99 })).ok, false); await wait(60); assert.equal(c.f, undefined); assert.equal(a.f.on[b.r.pid], id);
  const x = await ask(a.s, 'ferry', { op: 'land' }), y = await ask(b.s, 'ferry', { op: 'land' }); assert.ok(x.ok); assert.equal(x.code, y.code); assert.equal(S.lobby.all.get(x.code).region, 'pa'); const n = await join({ region: 'pa', code: x.code }), m = await join({ region: 'pa', code: y.code }); assert.equal(n.r.code, m.r.code); assert.equal(n.r.ferry, null);
  await wait(1900); assert.deepEqual(a.f.out, []); assert.deepEqual(a.f.on, {});
}));
await test('friends from a private server stay private across the water', { maxServers: 4 }, ({ join, S }) => fast(async () => {
  const a = await aboard(join, { make: 'private' }), b = await aboard(join, { code: a.r.code }); await ask(a.s, 'ferry', { op: 'call' }); await wait(500); const id = a.f.out[0][0]; for (const q of [a, b]) await ask(q.s, 'ferry', { op: 'on', id }); const x = await ask(a.s, 'ferry', { op: 'land' }), y = await ask(b.s, 'ferry', { op: 'land' }); assert.equal(x.code, y.code); assert.equal(x.code.length, 6); assert.equal(S.lobby.all.get(x.code).open, false); assert.ok(!S.lobby.list('pa').some(c => c.code === x.code));
}));
await test('the lounge jigsaw is shared, and voices stay on their own boat', { voiceEnabled: true }, ({ join, S }) => fast(async () => {
  const a = await aboard(join, { name: 'Ann' }), b = await aboard(join, { name: 'Ben' }), c = S.lobby.all.get(a.r.code), M = q => c.members.get(q.r.pid); assert.equal((await ask(a.s, 'ferry', { op: 'put', i: 5 })).ok, true); assert.equal((await ask(b.s, 'ferry', { op: 'put', i: 5 })).ok, false); assert.equal((await ask(b.s, 'ferry', { op: 'put', i: 'x' })).ok, false); await wait(60); assert.deepEqual(b.f.jig.on, [5]); assert.deepEqual(b.f.jig.by[a.r.pid], ['Ann', 1]);
  const hand = next(b.s, 'ferryh'); a.s.emit('ferryh', [3, .5, .25]); assert.deepEqual(await hand, { from: a.r.pid, h: [3, .5, .25] }); const none = next(b.s, 'ferryh'); a.s.emit('ferryh', [3, 'x', 9e9]); assert.equal((await none).h, null);
  for (const q of [a, b]) assert.equal((await ask(q.s, 'voice', { on: true })).ok, true); assert.ok(c.voice.near(M(a), M(b))); await ask(a.s, 'ferry', { op: 'call' }); await wait(500); await ask(a.s, 'ferry', { op: 'on', id: a.f.out[0][0] }); assert.equal(c.voice.near(M(a), M(b)), false, 'heard from the dock'); await ask(b.s, 'ferry', { op: 'on', id: a.f.out[0][0] }); assert.ok(c.voice.near(M(a), M(b)));
  const gone = next(b.s, 'ferry'); a.s.disconnect(); assert.equal((await gone).on[a.r.pid], undefined);
}));
await test('other maps have no ferry to ask', {}, async ({ join }) => { const a = await join(); assert.equal(a.r.ferry, null); a.s.emit('m', state(-280, 51, 220)); await wait(60); for (const d of [{ op: 'call' }, { op: 'land' }, null, 'x']) assert.equal((await ask(a.s, 'ferry', d)).ok, false); a.s.emit('ferryh', [1, .5, .5]); await wait(30); assert.ok((await ask(a.s, 'ping2')).ok); });
console.log(`${pass} server tests passed`); process.exit(process.exitCode ?? 0);
