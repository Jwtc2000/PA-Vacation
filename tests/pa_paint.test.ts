// Paintball: the field is fair and walkable, a ball flies and drops as the rules say, hits put players out, and a match runs to three rounds.
import { BUNKERS, COVER, FIELD, HOPPER, Paint, SIDE, WINS, ballAt, bench, inBunker, inField, sees, spawn, toField, toWorld, type Where } from '../server/paint.js';
const ok = (c: unknown, m = '') => { if (!c) throw new Error(m); };

const flat = () => 0, at = (x: number, z: number, low = false): Where => ({ x, y: 0, z, low });
export function fieldIsFair() {
  ok(BUNKERS.length % 2 === 1, 'one bunker in the middle, the rest in pairs'); for (const b of BUNKERS) ok(BUNKERS.some(q => q.k === b.k && Math.abs(q.u + b.u) < 1e-6 && Math.abs(q.v + b.v) < 1e-6), `${b.k} at ${b.u}, ${b.v} has its twin`);
  for (const b of BUNKERS) { ok(inField(b.u, b.v, -1.5), `${b.k} ${b.u},${b.v} stands inside the net`); for (const q of BUNKERS) if (q !== b) ok(Math.hypot(q.u - b.u, q.v - b.v) > (q.r ?? q.b!) + (b.r ?? b.b!) + .9, `room to walk between ${b.k} ${b.u},${b.v} and ${q.k} ${q.u},${q.v}`); }
  for (const t of [0, 1]) for (let s = 0; s < SIDE; s++) { for (const f of [spawn, bench]) { const [x, z] = f(t, s), [u, v] = toField(x, z); ok(!inBunker(u, v, .5, .6), 'nobody starts or waits inside a bunker'); ok(inField(u, v) === (f === spawn), 'starts are on the field, benches off it'); } }
  const [x, z] = toWorld(7, -3), [u, v] = toField(x, z); ok(Math.abs(u - 7) < 1e-9 && Math.abs(v + 3) < 1e-9, 'field and map agree');
  COVER.forEach((c, i) => { for (const w of [1, -1]) ok(!inBunker(c.u - w * c.back, c.v, .5, .25), `the spot behind bunker ${i} is free`); });
}
export function ballsFlyAndDrop() {
  const b = { o: [0, 1.4, 0] as [number, number, number], d: [1, 0, 0] as [number, number, number] }, p = ballAt(b, .5); ok(p[0] > 25 && p[0] < 40 && p[1] < 1.4 && p[1] > 0, `half a second out: ${p}`);
  const [ax, az] = toWorld(-6, 0), [bx, bz] = toWorld(6, 0), [cx, cz] = toWorld(-6, 4); ok(!sees([ax, 1.2, az], [bx, 1.2, bz]), 'the logs in the middle hide the far side'); ok(sees([cx, 1.5, cz], [ax, 1.2, az]), 'open ground is open'); ok(sees([ax, 3, az], [bx, 3, bz]), 'and over the top of them is clear');
}
/** Two players face each other across open ground; one shoots the other. */
export function oneHitPutsYouOut() {
  const R = new Paint(flat), P: Record<string, Where> = {}, seen = (id: string) => P[id] ?? null; let now = 1000; R.join('a', now, 'A', 0); R.join('b', now, 'B', 1); ok(R.go('a', now), 'the host starts it'); ok(!R.shoot('a', [0, 1, 0], [1, 0, 0], now, at(0, 0)), 'no shooting before the round');
  const run = (ms: number) => { for (let t = 0; t < ms; t += 16) { now += 16; R.tick(now, seen); } };
  const [x0, z0] = toWorld(-10, 14), [x1, z1] = toWorld(4, 14); P.a = at(x0, z0); P.b = at(x1, z1); run(4200); ok(R.phase === 'run' && R.round === 1, R.phase);
  const d = Math.hypot(x1 - x0, z1 - z0), dir: [number, number, number] = [(x1 - x0) / d, .02, (z1 - z0) / d]; ok(!R.shoot('a', [x0 + 9, 1.4, z0], dir, now, P.a), 'a shot has to start at the shooter'); ok(R.shoot('a', [x0, 1.4, z0], dir, now, P.a), 'a fair shot'); ok(!R.shoot('a', [x0, 1.4, z0], dir, now + 20, P.a), 'not faster than the marker cycles');
  run(600); const ev = R.take(); ok(ev.some(e => e.k === 'out' && e.id === 'b' && e.by === 'a'), JSON.stringify(ev.map(e => e.k))); ok(ev.some(e => e.k === 'round' && e.win === 0), 'the last one standing wins the round'); ok(R.score[0] === 1 && R.who.get('a')!.hits === 1 && R.who.get('a')!.balls === HOPPER - 1, JSON.stringify(R.state()));
  // crouched behind a log, the same shot goes over
  run(9500); ok(R.phase === 'run' && R.round === 2 && !R.who.get('b')!.out, R.phase + R.round); const [lx, lz] = toWorld(-9.5, -13), [sx, sz] = toWorld(-20, -13), [hx, hz] = toWorld(-8.4, -13); P.a = at(sx, sz); P.b = at(hx, hz, true); const dl = Math.hypot(hx - sx, hz - sz); void lx; void lz;
  ok(R.shoot('a', [sx, .8, sz], [(hx - sx) / dl, 0, (hz - sz) / dl], now, P.a), 'shoots at the log'); run(500); const e2 = R.take(); ok(e2.some(e => e.k === 'splat' && e.on === 'bunker') && !e2.some(e => e.k === 'out'), JSON.stringify(e2.map(e => e.k === 'splat' ? e.on : e.k)));
  // off the field is out, and three rounds end the match
  for (let i = 0; i < 6 && R.phase !== 'over'; i++) { const [ox, oz] = toWorld(0, 40); P.b = at(ox, oz); run(200); P.b = at(hx, hz); run(9500); } ok(R.phase === 'over' || R.phase === 'idle', R.phase); ok(R.take().some(e => e.k === 'end' && e.win === 0) && WINS === 3, 'first to three');
}
