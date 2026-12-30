/** The garden steps of Port Angeles, from the sidewalk up to a front yard (src/regions/pa/gardensteps.ts, tools/pa/make_garden_steps.py). */
import fs from 'node:fs';
import { Col, Geo } from '../src/world/geo';
import { gardenSteps, treads, type GardenSteps } from '../src/regions/pa/gardensteps';
import { walkOf } from '../src/regions/pa/porch';
import { inPoly, type BData, type ChunkData } from '../src/world/types';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const dir = 'public/data-pa/c/', chunks = () => fs.readdirSync(dir).map(f => ({ f, d: JSON.parse(fs.readFileSync(dir + f, 'utf8')) as ChunkData }));
const M = JSON.parse(fs.readFileSync('public/data-pa/world.json', 'utf8')), b = fs.readFileSync('public/data-pa/terrain.bin'), H = new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const ground = (x: number, z: number) => { const a = (x - M.x0) / M.cell, c = (z - M.z0) / M.cell, i = Math.floor(a), j = Math.floor(c), p = a - i, q = c - j, h = (m: number, n: number) => H[n * M.w + m] * M.hs + M.hmin; return (h(i, j) * (1 - p) + h(i + 1, j) * p) * (1 - q) + (h(i, j + 1) * (1 - p) + h(i + 1, j + 1) * p) * q; };

/** Every flight climbs a bank in steps a person can take, over the ground and outside every house. */
export function flightsClimbTheBank() {
  let n = 0, steps = 0; for (const { f, d } of chunks()) for (const q of d.gs ?? []) {
    const [x, z, ux, uz, L, w] = q, T = treads(q, ground), at = `${x}, ${z}`; n++; steps += T.length; ok(Math.abs(Math.hypot(ux, uz) - 1) < .01 && L >= .6 && L < 6 && w >= .9 && w <= 2.2, 'odd steps at ' + at);
    ok(`${Math.floor(x / 128)}_${Math.floor(z / 128)}.json` === f, 'steps in the wrong square ' + at); ok(T.length >= 2 && L / T.length > .2, 'too many steps at ' + at);
    let y = ground(x, z); T.forEach((t, k) => { ok(t > y && t - y < .4, `a step of ${(t - y).toFixed(2)} m at ${at}`); y = t; const u = L * (k + .5) / T.length; ok(t >= ground(x + ux * u, z + uz * u), 'ground over the steps at ' + at); });
    for (let u = 0; u <= L; u += .4) ok(!d.b?.some(o => inPoly(x + ux * u, z + uz * u, o.p)), 'steps in a house at ' + at);
  }
  ok(n > 100, `only ${n} flights`); return `${n} flights, ${steps} steps`;
}
/** Nothing grows or stands on them, and no fence crosses them. */
export function flightsAreFree() {
  for (const { d } of chunks()) for (const [x, z, ux, uz, L, w] of d.gs ?? []) {
    const on = (a: number, c: number, r = 0) => { const u = (a - x) * ux + (c - z) * uz, s = Math.abs((c - z) * ux - (a - x) * uz); return u > -r && u < L + r && s < w / 2 + r; }, at = `${x}, ${z}`;
    for (let i = 0; i < (d.t?.length ?? 0); i += 5) ok(!on(d.t![i] as number, d.t![i + 1] as number, .2), 'a tree on the steps at ' + at); for (const p of d.p ?? []) ok(!on(p[1] as number, p[2] as number), `a ${p[0]} on the steps at ${at}`);
    for (const o of d.w ?? []) for (let i = 0; i + 3 < o.p.length; i += 2) for (let k = 0; k <= 40; k++) ok(!on(o.p[i] + (o.p[i + 2] - o.p[i]) * k / 40, o.p[i + 1] + (o.p[i + 3] - o.p[i + 1]) * k / 40), 'a fence across the steps at ' + at);
  }
}
/** The path from the front door goes to the top of the house's own steps. */
export function pathsLeadToTheSteps() {
  let n = 0; for (const { f, d } of chunks()) { const [cx, cz] = f.split(/[_.]/).map(Number); for (const q of d.gs ?? []) { const b = q[8] && (d.b as BData[] | undefined)?.find(o => o.i === q[8]); if (!b) continue; const p = walkOf(b, d, cx * 128, cz * 128, 128); if (!p) continue; n++; ok(Math.hypot(p[p.length - 2] - q[0] - q[2] * q[4], p[p.length - 1] - q[1] - q[3] * q[4]) < .3, 'the path misses the steps of ' + b.i); } }
  ok(n > 45, `only ${n} paths lead to steps`); return `${n} paths`;
}
/** Cheeks and rails are drawn, and feet find a slope with closed sides. */
export function railsAndCheeks() {
  const size = (cheek: 0 | 1, rail: 0 | 1 | 2 | 3 | 4) => { const g = new Geo(), c = new Col(); gardenSteps([[0, 0, 0, 1, 2, 1.2, cheek, rail, 0] as GardenSteps], g, c, (_x, z) => z * .4); return [g.idx.length, c.v.length]; };
  const [bare, feet] = size(0, 0); ok(bare > 0 && feet > 0, 'nothing drawn'); ok(size(1, 0)[0] > bare, 'no cheeks'); ok(size(0, 2)[0] > bare && size(0, 4)[0] > size(0, 2)[0], 'no rails'); ok(size(1, 4)[1] === feet, 'rails hold people up');
}
