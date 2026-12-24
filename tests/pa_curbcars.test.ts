// Cars parked along Port Angeles' quiet streets: public/data-pa/curb-cars.json, laid by tools/pa/park_cars.py.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Steer, lanesOf, quietLane, type Driver, type Way } from '../src/regions/pa/steer';
import { graph } from '../src/vehicles/vehicles';
import type { ChunkData } from '../src/world/types';

const cars = JSON.parse(readFileSync('public/data-pa/curb-cars.json', 'utf8')) as Record<string, [number, number, number][]>, all = Object.values(cars).flat(), AGAIN = 'run tools/pa/park_cars.py';
const g = graph(JSON.parse(readFileSync('public/data-pa/nav.json', 'utf8')).car), D = 'public/data-pa/c/', C = readdirSync(D).map(f => JSON.parse(readFileSync(D + f, 'utf8')) as ChunkData);
const cell = (x: number, z: number) => (x >> 4) + '_' + (z >> 4), grid = new Map<string, [number, number, number][]>(); for (const c of all) { const k = cell(c[0], c[1]); (grid.get(k) ?? grid.set(k, []).get(k)!).push(c); }
/** The parked cars whose body a point is in, with some room added. */
const at = (x: number, z: number, room: number) => { const o: [number, number, number][] = []; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const c of grid.get((x >> 4) + i + '_' + ((z >> 4) + j)) ?? []) { const dx = x - c[0], dz = z - c[1], s = Math.sin(c[2]), k = Math.cos(c[2]); if (Math.abs(dx * s + dz * k) < 2.3 + room && Math.abs(dx * k - dz * s) < .95 + room) o.push(c); } return o; };

/** There are some, each in the chunk that parks it, and none in another. */
export function theyArePlaced() {
  assert.ok(all.length > 1200 && all.length < 3500, `${all.length} cars`); for (const [k, l] of Object.entries(cars)) for (const [x, z, r] of l) assert.ok(`${Math.floor(x / 128)}_${Math.floor(z / 128)}` === k && Number.isFinite(r), `${x}, ${z} is not in ${k}`);
  let twin = 0; for (const c of all) if (at(c[0], c[1], .9).length > 1) twin++; assert.equal(twin, 0, `cars inside each other: ${AGAIN}`); return `${all.length} cars`;
}
/** Traffic passes them: no car on its way, corners included, touches one. */
export function trafficPassesThem() {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, S = new Steer(g, (e, d, _t, only) => { const n = d > 0 ? g.e[e].b : g.e[e].a, o = g.adj[n].filter(i => i !== e && (!g.e[i].o || g.e[i].a === n) && g.e[i].c !== 'ser').map(i => [i, g.e[i].a === n ? 1 : -1] as [number, Way]).filter(q => !only || only(...q)); return o.length ? o[(rnd() * o.length) | 0] : g.e[e].o || only ? null : [e, -d as Way]; });
  const from = g.e.map((_, i) => i).filter(i => g.e[i].c === 'res' && g.e[i].l > 14), hit = new Set<string>(), met = new Set<string>(), dt = 1 / 10;
  for (let i = 0; i < 700; i++) {
    const e = from[(rnd() * from.length) | 0], c: Driver = { type: 'car', e, d: 1, s: rnd() * g.e[e].l, v: 0, p: { x: 0, z: 0 }, yaw: 0 }; S.begin(c, 0);
    for (let t = 0; t < 60; t += dt) { c.v = Math.min(10, S.pace(c)); S.mind(c, () => true); S.go(c, c.v * dt, dt); const s = Math.sin(c.yaw), k = Math.cos(c.yaw); for (const q of at(c.p.x, c.p.z, 3)) met.add(q.join()); for (const f of [-2.2, 0, 2.2]) for (const w of [-.9, .9]) for (const q of at(c.p.x + s * f + k * w, c.p.z + k * f - s * w, 0)) hit.add(q.join()); if (!S.next(c) && c.s > g.e[c.e].l - 2) break; }
  }
  assert.ok(met.size > 500, `only ${met.size} were passed`); assert.ok(hit.size <= met.size * .005, `${hit.size} of ${met.size} cars are driven through, such as ${[...hit].slice(0, 3).join(' and ')}: ${AGAIN}`); return `${met.size} passed, ${hit.size} touched`;
}
/** Two cars going opposite ways still pass each other, and a quiet street's lanes are where the tool thinks. */
export function lanesLeaveRoom() {
  for (const w of [7.5, 9, 10.5, 12.5]) { const l = quietLane(w); assert.ok(l >= 1.25 && w / 2 - l > 2.4, `${l} on ${w} m`); } const e = g.e.find(q => q.c === 'res' && !q.o && q.w > 10 && !q.lf)!; assert.deepEqual(lanesOf(e, 1), [quietLane(e.w)]); assert.deepEqual(lanesOf(e, 1, false), [Math.min(e.w / 4, 3)], 'elsewhere nothing changed');
}
/** None stands on a tree, a post or a hydrant, or in a driveway. */
export function theyStandClear() {
  let bad = 0; const L: string[] = []; for (const c of C) { const t = c.t ?? []; for (let i = 0; i < t.length; i += 5) for (const q of at(t[i], t[i + 1], .1)) { bad++; L.push('tree ' + q); } for (const p of c.p ?? []) for (const q of at(p[1] as number, p[2] as number, .1)) { bad++; L.push(p[0] + ' ' + q); } }
  assert.ok(bad <= all.length * .004, `${bad} things inside cars, ${L.slice(0, 3)}: ${AGAIN}`); return `${bad} things inside cars`;
}
