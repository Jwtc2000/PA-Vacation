/** Port Angeles's streets as built: smooth and level to drive on (tools/grade_roads.py), nothing standing in them (tools/clear_stops.py), and lamp posts that break off (src/regions/pa/posts.ts). */
import fs from 'node:fs';
import { packGrid, readGrid } from '../server/grid.js';
import { inside, POSTS, shear } from '../src/regions/pa/posts';
const O = 'public/data-pa/', J = (f: string) => JSON.parse(fs.readFileSync(O + f, 'utf8')), FOOT = ['foo', 'pat', 'ste', 'ped', 'cyc'];
const chunks = () => fs.readdirSync(O + 'c').map(f => J('c/' + f)), ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const off = (x: number, z: number, p: number[]) => { let b = 1e9; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = Math.min(1, Math.max(0, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); b = Math.min(b, Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t)); } return b; };

export function streetsAreSmoothAndLevel() {
  const M = J('world.json'), d = readGrid(fs.readFileSync(O + 'terrain.bin')); ok(M.graded, 'the map is not graded: run tools/grade_roads.py');
  const at = (x: number, z: number) => { const c = (x - M.x0) / 2 - .5, r = (z - M.z0) / 2 - .5, i = c | 0, j = r | 0, a = c - i, b = r - j, k = j * M.w + i; return M.hmin + M.hs * ((d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + M.w] * (1 - a) + d[k + M.w + 1] * a) * b); };
  const decks = chunks().flatMap(c => (c.d ?? []).map((q: { p: number[]; w: number }) => ({ w: q.w, p: q.p.filter((_, i) => i % 3 !== 1) }))), bend: number[] = [], lean: number[] = [];
  for (const e of J('nav.json').car.e) for (let i = 0; i + 3 < e.p.length; i += 2) {
    const [ax, az, bx, bz] = e.p.slice(i, i + 4), L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L; if (L < 12) continue;
    for (let s = 4; s <= L - 4; s += 4) { const x = ax + ux * s, z = az + uz * s; if (Math.abs(x) > 3400 || z < -2800 || z > 2350 || decks.some(q => off(x, z, q.p) < q.w / 2 + 7)) continue; bend.push(Math.abs(at(x - ux * 4, z - uz * 4) - 2 * at(x, z) + at(x + ux * 4, z + uz * 4))); const w = e.w / 2 - .4; lean.push(Math.abs(at(x - uz * w, z + ux * w) - at(x + uz * w, z - ux * w)) / (2 * w)); }
  }
  const pc = (a: number[], q: number) => a.sort((x, y) => x - y)[Math.floor(a.length * q)], b99 = pc(bend, .99), b999 = pc(bend, .999), l90 = pc(lean, .9);
  ok(b99 < .1 && b999 < .22, `bumps over 4 m: 99% under ${b99.toFixed(3)}, 99.9% under ${b999.toFixed(3)}`); ok(l90 < .045, `sideways slope: 90% under ${l90.toFixed(3)}`); return `${bend.length} places, 99% under ${(b99 * 100).toFixed(1)} cm per 4 m`;
}
/** The road is flat out to its kerbs. The city's maps made many streets wider after the ground was first graded: a failure means tools/grade_roads.py is due again. */
export function streetsAreGradedToTheirFullWidth() {
  const M = J('world.json'), d = readGrid(fs.readFileSync(O + 'terrain.bin')), at = (x: number, z: number) => { const c = (x - M.x0) / 2 - .5, r = (z - M.z0) / 2 - .5, i = c | 0, j = r | 0, a = c - i, b = r - j, k = j * M.w + i; return M.hmin + M.hs * ((d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + M.w] * (1 - a) + d[k + M.w + 1] * a) * b); }, kink: number[] = [];
  for (const r of chunks().flatMap(c => c.r ?? []) as { c: string; w: number; p: number[]; x?: number }[]) if (['pri', 'sec', 'ter', 'res', 'unc'].includes(r.c) && !r.x) for (let i = 0; i + 3 < r.p.length; i += 2) {
    const [x0, z0, x1, z1] = r.p.slice(i, i + 4), l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, e = r.w / 2 - .2, m = r.w * .275; for (let t = 6; t < l - 6; t += 8) for (const s of [1, -1]) { const h = (o: number) => at(x0 + ux * t - uz * o * s, z0 + uz * t + ux * o * s), a = h(0), b = h(m); kink.push(Math.abs(h(e) - b - (b - a) * (e - m) / m)); } }
  kink.sort((a, b) => a - b); const p = kink[kink.length * .95 | 0]; ok(p < .025, `the edge of a street breaks away from its middle by ${p.toFixed(2)} m`); return `${kink.length} places, 95% within ${(p * 100).toFixed(1)} cm`;
}
export function busStopSignsStandOffTheRoad() {
  const roads = chunks().flatMap(c => c.r ?? []).filter((r: { c: string }) => !FOOT.includes(r.c));
  for (const [, n, x, z] of J('transit.json').stops) { const g = Math.min(...roads.map((r: { p: number[]; w: number }) => off(x, z, r.p) - r.w / 2)); ok(g > .3, `${n} is ${g.toFixed(2)} m from the tarmac`); }
}
export function postsShearAtTheBase() {
  const k = shear('streetlamp', 0, 1, 15), top = k.v.z + k.w.x * POSTS.streetlamp.h / 2, base = k.v.z - k.w.x * POSTS.streetlamp.h / 2;
  ok(base > top && base > 10, `base ${base}, top ${top}: the base should go with the car and the top swing back`); ok(k.keep > .85 && k.keep < 1, `the car keeps ${k.keep}`);
  const r = shear('streetlamp', 0, 1, -8); ok(r.v.z < 0 && r.w.x > 0, 'reversing into a post throws it the wrong way');
}
export function pushesPostsOutOfTheCarsBox() {
  const b = { x: 0, y: 0, z: 0, yaw: Math.PI / 2, l: 2.2, w: .9 }; // facing +x
  ok(!inside(b, 0, 1), 'beside the car counts as inside'); const f = inside(b, 2, 0)!, s = inside(b, 0, .8)!; ok(f.x > .99 && Math.abs(f.d - .2) < 1e-6, `front ${JSON.stringify(f)}`); ok(s.z > .99 && Math.abs(s.d - .1) < 1e-6, `side ${JSON.stringify(s)}`);
}
/** The build packs the mountain road's ground (vite.config.ts), and the game and server must read the same heights back. */
export function ridgeGroundPacksWithoutLoss() {
  const n = J('world.json').ridge.n, a = readGrid(fs.readFileSync(O + 'ridge.bin')), b = readGrid(packGrid(a, n)); ok(a.length % (n * n) === 0 && a.length > 0, `${a.length} samples are not whole tiles`); ok(b.length === a.length && b.every((v, i) => v === a[i]), 'heights changed'); return `${a.length / n / n} tiles`;
}
