import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import type { ChunkData, RData } from '../src/world/types';

const DIR = 'public/data-pa/c/', chunks = readdirSync(DIR).map(f => JSON.parse(readFileSync(DIR + f, 'utf8')) as ChunkData), roads = new Map<string, RData>();
for (const c of chunks) for (const r of c.r ?? []) if (r.lm) roads.set(r.c + r.p, r);
const cars = chunks.flatMap(c => (c.v ?? []).filter(v => v[3] === 3));
/** The painted street a car stands on: metres right of its middle, and how far its nose is off the street's direction. */
function on(x: number, z: number, rot: number) {
  let b = 99, out: { r: RData; o: number; turn: number } | undefined;
  for (const r of roads.values()) for (let i = 0; i + 3 < r.p.length; i += 2) { const [ax, az, cx, cz] = r.p.slice(i, i + 4), dx = cx - ax, dz = cz - az, m = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (m * m))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < b) { b = d; out = { r, o: (-(x - ax) * dz + (z - az) * dx) / m, turn: (Math.sin(rot) * dx + Math.cos(rot) * dz) / m }; } }
  return out!;
}
export function parkedCarsStandAtTheKerb() {
  assert.ok(cars.length > 120); for (const [x, z, rot] of cars) { const { r, o, turn } = on(x, z, rot), side = Math.sign(o);
    assert.ok(Math.abs(o) + 1 < r.w / 2 + .1, `a car on the sidewalk at ${x}, ${z}`); assert.ok(turn * (r.o ? 1 : side) > .97, `a car facing the wrong way at ${x}, ${z}`);
    for (let i = 1; i < r.lm!.length; i += 2) assert.ok(Math.abs(r.lm![i] - o) > .9, `a car on a line at ${x}, ${z}`); }
}
export function parkedCarsKeepClear() {
  const hydrants = chunks.flatMap(c => (c.p ?? []).filter(p => p[0] === 'hydrant')), zebras = chunks.flatMap(c => (c.mk ?? []).filter(m => m[0] === 'Z'));
  cars.forEach(([x, z], i) => { for (const [, a, b] of [...hydrants]) assert.ok(Math.hypot(a - x, b - z) > 4, `a car at the hydrant ${a}, ${b}`); for (const m of zebras) assert.ok(Math.hypot(m[1] - x, m[2] - z) > 8, 'a car on a crosswalk'); for (const c of cars.slice(i + 1)) assert.ok(Math.hypot(c[0] - x, c[1] - z) > 5, `two cars in one space at ${x}, ${z}`); });
}
