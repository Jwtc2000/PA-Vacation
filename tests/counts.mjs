// Counting how far new players get (server/counts.js): one number a day for each step, and nothing about anybody.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFile } from 'node:child_process';
import { createServer } from '../server/index.js';
import { Counts, KEEP_DAYS } from '../server/counts.js';
import { STEPS } from '../server/steps.js';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'counts-')), file = path.join(dir, 'sub/counts.json'), token = 'x'.repeat(30); let pass = 0;
const test = async (n, f) => { try { await f(); pass++; console.log('ok  ', n); } catch (e) { console.error('FAIL', n, e); process.exitCode = 1; } };
const up = async over => { const S = createServer({ ownerToken: token, countsFile: file, trustProxy: 1, ...over }); await new Promise(ok => S.server.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${S.server.address().port}`; return { url, down: async () => { S.lobby.close(); S.io.close(); await new Promise(ok => S.server.close(ok)); }, post: (step, ip = '9.9.9.9', body) => fetch(url + '/count', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip }, body: body ?? JSON.stringify({ step }) }), get: t => fetch(url + '/owner/counts', { headers: { authorization: `Bearer ${t}` } }) }; };
await test('steps are added up by day, and only the steps there are', async () => {
  const s = await up(), today = new Date().toISOString().slice(0, 10); for (const k of ['open', 'open', 'play', 'nope', '__proto__', 'constructor', 7, null, { a: 1 }]) { const r = await s.post(k); assert.equal(r.status, 204); assert.equal(await r.text(), ''); } await s.post('', '9.9.9.9', '{"step":'); await s.post('open', '9.9.9.9', JSON.stringify({ step: 'open', x: 'y'.repeat(500) }));
  assert.equal((await s.get('wrong')).status, 401); const a = await (await s.get(token)).json(); assert.deepEqual(a, { on: true, days: { [today]: { open: 2, play: 1 } } });
  const out = await new Promise((ok, no) => execFile(process.execPath, ['server/moderate.js', 'counts'], { env: { ...process.env, SERVER_URL: s.url, OWNER_TOKEN: token } }, (e, o) => e ? no(e) : ok(o))); assert.match(out, /2\s+100%\s+Opened the game/); assert.match(out, /1\s+50%\s+Got into the town/); await s.down();
  const kept = fs.readFileSync(file, 'utf8'); assert.deepEqual(JSON.parse(kept), { [today]: { open: 2, play: 1 } }, 'something else was written down'); const t = await up(); assert.equal((await (await t.get(token)).json()).days[today].open, 2, 'gone after a restart'); await t.down();
});
await test('one address cannot make up the numbers', async () => { const s = await up({ countsFile: path.join(dir, 'b.json') }); await Promise.all(Array.from({ length: 200 }, () => s.post('done'))); await s.post('done', '8.8.8.8'); const n = Object.values((await (await s.get(token)).json()).days)[0].done; assert.ok(n >= 40 && n <= 42, `${n}`); await s.down(); });
await test('without the setting nothing is counted', async () => { const s = await up({ countsFile: '' }); assert.equal((await s.post('open')).status, 204); assert.deepEqual(await (await s.get(token)).json(), { on: false, days: {} }); await s.down(); });
await test('old days are thrown away, and a damaged file does no harm', () => {
  const f = path.join(dir, 'c.json'), now = Date.UTC(2027, 5, 1); let c = new Counts(f); c.add('open', now - (KEEP_DAYS + 1) * 864e5); c.add('open', now - 864e5); c.save(now); assert.deepEqual(Object.values(JSON.parse(fs.readFileSync(f, 'utf8'))), [{ open: 1 }]); fs.writeFileSync(f, '{"2027-05-01":{"open":"<b>","evil":3,"play":2},"x":{"open":1}}'); c = new Counts(f); assert.deepEqual(c.days, { '2027-05-01': { play: 2 } }); fs.writeFileSync(f, 'nonsense'); assert.deepEqual(new Counts(f).days, {});
});
assert.ok(Object.keys(STEPS).length); fs.rmSync(dir, { recursive: true, force: true }); console.log(`counts: ${pass} passed`); process.exit(process.exitCode ?? 0);
