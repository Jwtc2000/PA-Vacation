// The door to online play, friends, blocks, reports, what chat may carry, and the owner's tools (server/social.js, filter.js, store.js).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { io } from 'socket.io-client';
import { createServer } from '../server/index.js';
import { PAPERS } from './papers.mjs';
import { contacts, mild, young } from '../server/filter.js';
import { Store } from '../server/store.js';

const wait = ms => new Promise(r => setTimeout(r, ms)), ask = (s, ev, d) => new Promise((ok, no) => s.timeout(3000).emit(ev, d, (e, r) => e ? no(e) : ok(r))), next = (s, ev) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('no ' + ev)), 3000); s.once(ev, d => { clearTimeout(t); ok(d); }); });
const look = { shape: 'm0', outfit: 1, hair: 0, skin: 1 }, bid = n => n.repeat(32).slice(0, 32), TOKEN = 'test-token-test-token-test-token'; let pass = 0;
async function test(name, over, fn) {
  const S = createServer({ campus: true, softCap: 6, hardCap: 6, maxServers: 2, ...over }), open = []; await new Promise(r => S.server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${S.server.address().port}`;
  const dial = async () => { const s = io(url, { transports: ['websocket'], reconnection: false, forceNew: true }); open.push(s); await next(s, 'connect'); return s; };
  const join = async (n, d = {}) => { const s = await dial(), log = [], said = []; s.on('social', q => log.push(q)); s.on('chat', q => said.push(q)); const r = await ask(s, 'join', { ...PAPERS, name: n, look, bid: bid(n), ...d }); await wait(30); return { s, r, log, said, op: q => ask(s, 'social', q) }; };
  const owner = (p, body, token = TOKEN) => fetch(url + '/owner/' + p, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  try { await fn({ S, dial, join, owner }); pass++; console.log('ok  ', name); } catch (e) { console.error('FAIL', name, e); process.exitCode = 1; } finally { open.forEach(s => s.disconnect()); S.lobby.close(); S.io.close(); await new Promise(r => S.server.close(r)); }
}
const chat = async (a, t) => { a.s.emit('chat', { t }); await wait(60); };

await test('nobody takes a seat without a yes to the age question', {}, async ({ join }) => { for (const adult of [false, undefined, 'yes', 1]) assert.equal((await join('A', { adult })).r.err, 'age'); assert.ok((await join('A')).r.ok); });
await test('nor without being somewhere online play is offered, and agreeing to the rules as they are now', {}, async ({ join }) => { for (const place of [false, undefined, 'yes', 'Washington']) assert.equal((await join('A', { place })).r.err, 'place'); for (const rules of ['', undefined, true, '2020-01-01']) assert.equal((await join('A', { rules })).r.err, 'rules'); });
await test('two players become friends when both ask, find each other again, and part', {}, async ({ join, S, dial }) => {
  const a = await join('Ann'), b = await join('Ben'); assert.equal((await a.op({ op: 'friend', pid: b.r.pid })).friends, false); assert.deepEqual(b.log, [{ op: 'ask', pid: a.r.pid, name: 'Ann' }]); await a.op({ op: 'friend', pid: b.r.pid }); assert.equal(b.log.length, 1, 'asking again is not told again');
  assert.equal((await b.op({ op: 'friend', pid: a.r.pid })).friends, true); assert.deepEqual(a.log, [{ op: 'friends', name: 'Ben' }]); const L = await a.op({ op: 'list' }); assert.equal(L.friends.length, 1); assert.equal(L.friends[0].pid, b.r.pid); assert.equal(L.friends[0].code, b.r.code); assert.ok(!JSON.stringify(L).includes('b:'), 'keys stay on the server');
  const x = await dial(), H = await ask(x, 'social', { op: 'hello', bid: bid('Ann'), region: 'uw' }); assert.equal(H.friends[0].name, 'Ben'); assert.equal((await ask(await dial(), 'social', { op: 'hello', bid: bid('Ann'), region: 'pa' })).friends[0].code, undefined, 'no code for another map');
  await b.op({ op: 'unfriend', ref: (await b.op({ op: 'list' })).friends[0].ref }); assert.equal((await a.op({ op: 'list' })).friends.length, 0); assert.ok(S);
});
await test('a friend on a private server shows as online, without the code', {}, async ({ join }) => { const a = await join('Ann'), b = await join('Ben'); await a.op({ op: 'friend', pid: b.r.pid }); await b.op({ op: 'friend', pid: a.r.pid }); b.s.disconnect(); await join('Ben', { make: 'private' }); const [f] = (await a.op({ op: 'list' })).friends; assert.equal(f.on, true); assert.equal(f.code, undefined); });
await test('a block works both ways, survives a new visit, ends the friendship and can be lifted', {}, async ({ join }) => {
  const a = await join('Ann'), b = await join('Ben'), c = await join('Cat'); await a.op({ op: 'friend', pid: b.r.pid }); await b.op({ op: 'friend', pid: a.r.pid }); a.log.length = b.log.length = 0; assert.ok((await a.op({ op: 'block', pid: b.r.pid })).ok); assert.deepEqual(a.log, [{ op: 'hide', pid: b.r.pid }]); assert.deepEqual(b.log, [], 'the blocked player is not told'); assert.equal((await a.op({ op: 'list' })).friends.length, 0);
  await chat(b, 'from ben'); await chat(a, 'from ann'); assert.deepEqual(a.said.map(q => q.t), ['from ann']); assert.deepEqual(b.said.map(q => q.t), ['from ben']); assert.equal(c.said.length, 2);
  await b.op({ op: 'friend', pid: a.r.pid }); assert.equal(a.log.length, 1, 'no friend request gets through'); assert.equal((await b.op({ op: 'duel' })).ok, false);
  b.s.emit('leave', null, () => { }); await wait(40); const b2 = await join('Ben'); assert.deepEqual((await a.op({ op: 'list' })).hide, [b2.r.pid]); assert.deepEqual((await b2.op({ op: 'list' })).hide, [], 'the blocked player cannot see it'); await chat(b2, 'again'); assert.ok(!a.said.some(q => q.t === 'again'));
  const L = await a.op({ op: 'list' }); assert.equal(L.blocks[0].name, 'Ben'); await a.op({ op: 'unblock', ref: L.blocks[0].ref }); await chat(b2, 'hello'); assert.ok(a.said.some(q => q.t === 'hello'));
});
await test('swearing is starred only for those who ask, and links, mail and numbers for everyone', {}, async ({ join }) => { const a = await join('Ann'), b = await join('Ben', { strict: true }); await chat(a, 'well shit, see evil.com or 360 555 0142 99'); assert.match(a.said[0].t, /shit, see \[hidden\] or/); assert.doesNotMatch(b.said[0].t, /shit/); assert.match(b.said[0].t, /\*\*\*\*/); await a.op({ op: 'prefs', strict: true }); await chat(b, 'shit'); assert.equal(a.said[1].t, '****'); });
await test('the profanity filter can be turned off and on again, and slurs stay hidden with it off', {}, async ({ join }) => { const a = await join('Ann'), b = await join('Ben', { strict: true }), c = await join('Cat', { strict: true }); await b.op({ op: 'prefs', strict: false }); await chat(a, 'oh shit'); assert.equal(b.said[0].t, 'oh shit'); assert.equal(c.said[0].t, 'oh ****', 'one player changes nothing for another'); await chat(a, 'incest'); assert.equal(b.said[1].t, '******'); await b.op({ op: 'prefs', strict: true }); await chat(a, 'shit again'); assert.equal(b.said[2].t, '**** again'); });
await test('the filters leave ordinary talk alone', {}, async () => {
  for (const t of ['meet at 5.30', 'I got 10,000 on the pier', 'ok.see you there', '$1,234,567 now', 'the 101 to 112', 'press the button', 'Scunthorpe classic assassin']) { assert.equal(contacts(t), t); assert.equal(mild(t), t); }
  for (const t of ['me@mail.com', 'http://a.b/c', 'join discord.gg/abc', '360-555-0142 22', '3605550142']) assert.match(contacts(t), /\[hidden\]/, t);
  for (const t of ["i'm 14", 'im 12 lol', 'I am 15 years old', "I'm only 13.", "i'm in 7th grade", 'im 16 btw']) assert.ok(young(t), t); for (const t of ["I'm 5 minutes away", "i'm 25", "I'm 10 feet up", 'im 12th in the race', "I'm 3 blocks from you", 'my dog is 12', "I'm 1"]) assert.ok(!young(t), t);
});
await test('saying the same line over and over stops being passed on', {}, async ({ join }) => { const a = await join('Ann'); for (let i = 0; i < 5; i++) await chat(a, 'buy now'); assert.equal(a.said.length, 3); });
await test('a report keeps the last lines, and the owner can close the account and open it again', { ownerToken: TOKEN, shutMs: 0 }, async ({ join, owner, S }) => {
  const a = await join('Ann'), b = await join('Ben'); await chat(b, 'something nasty'); assert.ok((await a.op({ op: 'report', pid: b.r.pid, why: 'harassment', note: 'twice now' })).ok); assert.ok((await a.op({ op: 'report', pid: b.r.pid, why: 'harassment' })).ok); assert.equal((await a.op({ op: 'report', pid: b.r.pid, why: 'nonsense' })).ok, false);
  const { reports: R } = await (await owner('reports')).json(); assert.equal(R.length, 1, 'the same report twice counts once'); assert.equal(R[0].name, 'Ben'); assert.equal(R[0].said[0].t, 'something nasty'); assert.equal(R[0].note, 'twice now'); assert.equal((await owner('reports', null, 'wrong')).status, 401);
  const bye = next(b.s, 'bye'); assert.equal((await owner('close', { id: R[0].id, why: 'underage' })).status, 200); assert.equal((await bye).why, 'age', 'the browser is to answer as under 18 from now on'); assert.equal((await join('Ben')).r.err, 'closed'); assert.ok(S.social.store.closed(R[0].who)); assert.equal((await owner('close', { id: 'none' })).status, 404);
  assert.equal((await owner('reopen', { id: R[0].id })).status, 200); assert.ok((await join('Ben')).r.ok);
});
await test('somebody who says they are under 18 is out until the owner has read it', { ownerToken: TOKEN }, async ({ join, owner, S }) => {
  const a = await join('Ann'), b = await join('Ben'), bye = next(a.s, 'bye'); await chat(a, "i'm 14"); assert.deepEqual(await bye, { why: 'closed', for: 'check' }); assert.deepEqual(b.said, [], 'the line goes to nobody'); assert.equal((await join('Ann')).r.for, 'check'); const { reports: R } = await (await owner('reports')).json(); assert.equal(R.length, 1); assert.equal(R[0].why, 'underage'); assert.equal(R[0].by, 'game'); assert.equal(R[0].said[0].t, "i'm 14");
  assert.equal((await owner('dismiss', { id: R[0].id })).status, 200); assert.ok((await join('Ann')).r.ok, 'dismissing the report opens the account'); const { log } = await (await owner('log')).json(); assert.deepEqual(log.map(q => q.op), ['pause', 'dismiss']); assert.ok(S);
});
await test('a warning is shown until it is read, and a mute stops chat and voice until it ends', { ownerToken: TOKEN, voiceEnabled: true }, async ({ join, owner }) => {
  const a = await join('Ann'), b = await join('Ben'); await a.op({ op: 'report', pid: b.r.pid, why: 'harassment' }); await wait(20); const id = (await (await owner('reports')).json()).reports[0].id; b.log.length = 0; assert.equal((await owner('warn', { id })).status, 200); await wait(30); assert.deepEqual(b.log, [{ op: 'warn', why: 'harassment' }]);
  b.s.emit('leave'); await wait(30); const c = await join('Ben'); assert.deepEqual(c.log, [{ op: 'warn', why: 'harassment' }], 'not read yet'); await c.op({ op: 'read' }); c.s.emit('leave'); await wait(30); const d = await join('Ben'); assert.deepEqual(d.log, []);
  const m = await (await owner('mute', { id, ms: 700, why: 'hate' })).json(); await wait(30); assert.deepEqual(d.log, [{ op: 'mute', why: 'hate', till: m.till }]); await chat(d, 'hello'); assert.deepEqual(a.said, []); assert.equal((await ask(d.s, 'voice', { on: true })).err, 'muted'); d.s.emit('leave'); await wait(30); const e = await join('Ben'); assert.equal(e.log[0].op, 'mute', 'coming back does not end it'); await wait(700); await chat(e, 'hello again'); assert.equal(a.said.length, 1); assert.ok((await ask(e.s, 'voice', { on: true })).ok);
  await owner('mute', { id }); await chat(e, 'one'); await owner('reopen', { id }); await wait(20); assert.equal(e.log.at(-1).op, 'unmute'); await chat(e, 'two'); assert.deepEqual(a.said.map(q => q.t), ['hello again', 'two']);
});
await test('a timed closure says what for and until when, ends by itself, and the next report shows it', { ownerToken: TOKEN, shutMs: 0 }, async ({ join, owner }) => {
  const a = await join('Ann'), b = await join('Ben'); await a.op({ op: 'report', pid: b.r.pid, why: 'threats' }); const id = (await (await owner('reports')).json()).reports[0].id, bye = next(b.s, 'bye'), { till } = await (await owner('ban', { id, ms: 500 })).json(); assert.deepEqual(await bye, { why: 'closed', for: 'threats', till }); assert.deepEqual((await join('Ben')).r, { ok: false, err: 'closed', for: 'threats', till }); await wait(500);
  const c = await join('Ben'); assert.ok(c.r.ok); await a.op({ op: 'report', pid: c.r.pid, why: 'private' }); const R = (await (await owner('reports')).json()).reports.find(q => !q.outcome); assert.deepEqual(R.before.map(q => [q.op, q.why, q.report]), [['ban', 'threats', id]]); const week = await (await owner('ban', { id: R.id })).json(); assert.ok(Math.abs(week.till - Date.now() - 7 * 864e5) < 5000, 'seven days when nothing is said');
});
await test('the owner can shut an address after a ban, and open it for somebody else who has it', { ownerToken: TOKEN, shutMs: 0 }, async ({ join, owner }) => {
  const a = await join('Ann'), b = await join('Ben'); await a.op({ op: 'report', pid: b.r.pid, why: 'hate' }); const id = (await (await owner('reports')).json()).reports[0].id; assert.equal((await owner('shut', { id })).status, 409, 'only after a ban'); await owner('ban', { id, ms: 5 * 864e5 });
  const s = await (await owner('shut', { id, ms: 60 * 864e5 })).json(); assert.ok(s.till - Date.now() < 5.1 * 864e5, 'not longer than the ban'); const no = (await join('Cat')).r; assert.equal(no.err, 'address', 'the address they were put out from is known without another try'); assert.equal((await owner('open', { id: 'x' })).status, 409); assert.equal((await owner('open', { id: no.ref })).status, 200); assert.ok((await join('Cat')).r.ok); assert.equal((await join('Ben')).r.err, 'closed');
  await owner('shut', { id }); await join('Ben'); assert.equal((await join('Dan')).r.err, 'address'); await owner('reopen', { id }); assert.ok((await join('Dan')).r.ok, 'it goes with the ban'); const { log } = await (await owner('log')).json(); assert.deepEqual(log.map(q => q.op), ['ban', 'shut', 'unshut', 'shut', 'reopen']); assert.ok(!JSON.stringify(log).includes(no.ref));
});
await test('a report on hold outlives its 90 days and the newest 500', {}, async () => {
  const s = new Store(), day = 864e5, r = (id, ago) => ({ id, at: Date.now() - ago * day }); s.r.push(r('held', 200), r('old', 91)); s.r[0].hold = Date.now() + day; for (let i = 0; i < 600; i++) s.r.push(r('n' + i, 1)); const L = s.reports(); assert.equal(L.length, 501); assert.equal(L[0].id, 'held'); s.hold('held', 0); assert.equal(s.find('held'), null);
});
await test('the owner is told that there are reports, and nothing about anybody', {}, async ({ S, join }) => {
  const got = [], web = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c).on('end', () => { got.push(b); r.end(); }); }); await new Promise(r => web.listen(0, '127.0.0.1', r)); S.social.cfg.alertUrl = `http://127.0.0.1:${web.address().port}`; const a = await join('Ann'), b = await join('Ben'); for (const why of ['hate', 'threats']) await a.op({ op: 'report', pid: b.r.pid, why, note: 'secret' }); await wait(80);
  assert.equal(got.length, 1, 'once a minute'); S.social.alert('', Date.now() + 61000); await wait(80); web.close(); assert.equal(got.length, 2); assert.match(got[1], /1 new report \(threats\)/); assert.ok(!/Ann|Ben|secret|b:/.test(got.join()));
});
await test('a browser that sends no secret can still be blocked, reported and closed', { ownerToken: TOKEN }, async ({ join, owner }) => {
  const a = await join('Ann'), b = await join('Ben', { bid: undefined }); assert.ok((await a.op({ op: 'report', pid: b.r.pid, why: 'harassment' })).ok); assert.ok((await a.op({ op: 'block', pid: b.r.pid })).ok); a.said.length = 0; await chat(b, 'hello'); assert.equal(a.said.length, 0);
  const [q] = (await (await owner('reports')).json()).reports; assert.equal((await owner('close', { id: q.id })).status, 200); await wait(50); assert.equal(b.s.connected, false); assert.equal((await join('Ben', { bid: undefined })).r.err, 'closed');
});
await test('nobody can bury the real reports under made-up ones', {}, async ({ join, S }) => {
  const a = await join('Ann'), L = [await join('Ben'), await join('Cat')]; let slow = 0; for (const o of L) for (const why of ['harassment', 'hate', 'sexual', 'voice', 'cheating', 'other', 'threats']) { const r = await a.op({ op: 'report', pid: o.r.pid, why }); if (r.err === 'slow') slow++; await wait(60); }
  assert.equal(S.social.store.reports().length, 10); assert.ok(slow >= 1); for (let i = 0; i < 2; i++) { const d = await join('Dan'); await chat(d, "i'm 12"); d.s.emit('leave'); await wait(30); } assert.equal(S.social.store.reports().filter(q => q.by === 'game').length, 1, 'coming back and saying it again is not a new report');
});
await test('a guest who keeps coming back as somebody new cannot bury the reports by claiming to be a child', {}, async ({ join, S }) => {
  const a = await join('Ann'); for (let i = 0; i < 14; i++) { S.social.sent.clear(); [...S.social.seated()][0][0].flagged = undefined; S.social.chat(...(([m, c]) => [c, m, `i'm ${4 + i}`])([...S.social.seated()][0])); } await new Promise(r => setTimeout(r, 50)); assert.equal(S.social.store.reports().length, 10); assert.ok(a.r.ok);
});
await test('without a token there are no owner tools', {}, async ({ owner }) => { const r = await owner('reports'); assert.ok(!(r.headers.get('content-type') ?? '').includes('json') || r.status === 404); });
await test('a closed browser cannot come straight back with a new secret', { ownerToken: TOKEN }, async ({ join, S, owner }) => { const a = await join('Ann'); const k = [...S.social.seated()][0][0].key; await S.social.close(k, 'underage'); assert.equal((await join('Zed')).r.err, 'closed'); assert.equal((await owner('reopen', { id: 'b:' })).status, 404); assert.equal((await owner('reopen', { id: k })).status, 200); assert.ok((await join('Zed')).r.ok, 'opening the account opens the address too'); assert.ok(a); });
await test('strangers with wrong tokens are slowed and cannot lock the owner out', { ownerToken: TOKEN }, async ({ owner }) => { const L = []; for (let i = 0; i < 25; i++) L.push((await owner('reports', undefined, 'wrong')).status); assert.equal(L[0], 401); assert.equal(L.at(-1), 429); assert.equal((await owner('reports')).status, 200); });
await test('the file brings it all back, and a damaged one stops the server', {}, async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'social-')), f = path.join(d, 's.json'), a = new Store(f); a.befriend({ key: 'b:1', name: 'A' }, { key: 'b:2', name: 'B' }); a.block('b:1', { key: 'b:3', name: 'C' }); a.close('b:4', 'underage'); a.flush(); const b = new Store(f); assert.equal(b.friends('b:2')[0].name, 'A'); assert.equal(b.blocks('b:1')[0].key, 'b:3'); assert.equal(b.closed('b:4').why, 'underage'); if (process.platform !== 'win32') assert.equal(fs.statSync(f).mode & 0o777, 0o600);
  fs.writeFileSync(f, '{oops'); assert.throws(() => new Store(f)); fs.rmSync(d, { recursive: true });
});
console.log(`${pass} social tests passed`);
