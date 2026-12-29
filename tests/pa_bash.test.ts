// The van bash: the van is a closed shape with its windows and parts on it, dents go in and not out, hits are paid for, and the money ends in a new van.
import { Bash, CROWD, GOAL, LOT, PARTS, PRICE, RUN_MS, SLOTS, SWING_MS, WINDOWS, aimFor, inReach, paneAt, skin, toMap, toVan } from '../server/bash.js';
import { outward } from '../src/regions/pa/bash/van';
import { inTheWay } from '../src/regions/pa/bash/lot';
const ok = (c: unknown, m = '') => { if (!c) throw new Error(m); }; const rnd = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function shapeOfTheVan() {
  for (let a = .01; a < 1; a += .01) for (let t = -.99; t < 1; t += .03) { const [x, y, z] = skin(a, t), n = outward(a, t); ok(Math.abs(x) < 1 && y > .2 && y < 1.85 && Math.abs(z) < 2.3, `${a} ${t}: ${x} ${y} ${z}`); if (a > .04 && a < .96 && Math.abs(t) < .95) ok(n.x * x + n.y * (y - .95) + n.z * z * .4 > 0, `the way out at ${a}, ${t} is out: ${n.toArray()}`); }
  WINDOWS.forEach((w, i) => { ok(paneAt((w.a0 + w.a1) / 2, (w.t0 + w.t1) / 2) === i, w.n); WINDOWS.forEach((v, j) => ok(i === j || w.a1 < v.a0 || v.a1 < w.a0 || w.t1 < v.t0 || v.t1 < w.t0, `${w.n} and ${v.n} overlap`)); });
  const [x, z] = toMap(1.2, -3), [u, v] = toVan(x, z); ok(Math.abs(u - 1.2) < 1e-9 && Math.abs(v + 3) < 1e-9, 'there and back');
}
export function roomToStand() {
  SLOTS.forEach(([x, z], i) => { SLOTS.forEach(([u, v], j) => ok(i === j || Math.hypot(x - u, z - v) > .9, `${i} and ${j} stand apart`)); const r = rnd(i + 3); for (let k = 0; k < 60; k++) { const [a, t] = aimFor(i, r), [X, Z] = toMap(x, z); ok(inReach(X, Z, a, t), `slot ${i} reaches ${a}, ${t}`); const [b, s] = aimFor(i, r, true); void b; void s; } }); ok(SLOTS.length >= CROWD, 'a place for each');
  ok(inTheWay(LOT.x, LOT.z) && !inTheWay(LOT.x + 40, LOT.z), 'no parked cars in the ring, and all the others stay');
}
export function hitsArePaidFor() {
  const B = new Bash(rnd()); ok(!B.hit('a', .5, 0, 1, 1000), 'nobody hits for nothing'); ok(!B.buy('a', 5), 'five is not for sale'); ok(!B.buy('a', 'constructor' as unknown as number), 'nor is nonsense'); ok(B.buy('a', 2, 'A') && B.raised === PRICE[2]); ok(B.hit('a', .5, .1, 1, 1000)); ok(!B.hit('a', .5, .1, 1, 1000 + SWING_MS / 2), 'not faster than a swing'); ok(B.hit('a', .5, .1, 1, 2000)); ok(!B.hit('a', .5, .1, 1, 3000), 'two is two'); ok(B.raised === PRICE[2], 'a bought hit brings in nothing more');
  ok(B.claim('a', 0, 20) && !B.claim('b', 0, 30), 'one owner to a window'); const w = WINDOWS[0]; ok(!B.hit('a', .5, 0, 1, 4000), 'only the window that was won'); ok(B.hit('a', (w.a0 + w.a1) / 2, 0, .2, 5000) && B.panes[0] === 2, 'which goes at the first blow'); ok(!B.hit('a', NaN, 0, 1, 9000) && !B.hit('a', 2, 0, 1, 9000), 'and nothing odd');
}
export function roundsFillThePot() {
  const B = new Bash(rnd()); let now = 1000, rounds = 0; for (; rounds < 9 && B.phase !== 'done'; rounds++) {
    ok(B.go('a', now, 'A') && !B.go('a', now), 'in once'); B.go('b', now, 'B'); const end = now + RUN_MS + 16000, r = rnd(rounds + 1); for (; now < end && (B.phase as string) !== 'done'; now += 50) { B.tick(now); if (now % 1000 < 50) B.hit('a', r(), r() * 2 - 1, r(), now); }
    ok(B.take().some(e => e.k === 'end' && e.top[0][0] === 'a' && e.top[0][3] > 40), 'the best one is named');
  } ok(rounds >= 2 && rounds <= 4, `${rounds} rounds for ${GOAL}`); ok(B.parts.filter((v, i) => v >= PARTS[i].hp).length > 5 && B.panes.filter(v => v === 2).length > 3, 'a van that has seen better days'); const van = B.van; for (let i = 0; i < 400; i++) B.tick(now += 50); ok(B.van === van + 1 && B.raised < 30 && !B.panes.includes(2), 'and then a new one');
}
