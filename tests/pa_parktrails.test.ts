// The parks' added trails, benches, footbridge, lookout and art (src/regions/pa/parks/ways.ts, works.ts).
import fs from 'fs';
import type { ChunkData } from '../src/world/types';
import { inside, lay, STAND_INS } from '../src/regions/pa/parks/lots';
import { BENCHES, BOARDS, FOOTBRIDGE, offWay, WAYS, WORKS } from '../src/regions/pa/parks/ways';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, D = 'public/data-pa/', CH = 128;
let C: { x: number; z: number; d: ChunkData }[] | undefined; const chunks = () => C ??= fs.readdirSync(D + 'c').map(f => { const [x, z] = f.slice(0, -5).split('_').map(Number); return { x, z, d: JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData }; });
const houses = () => chunks().flatMap(c => c.d.b ?? []).filter(b => !STAND_INS[b.i]);
const W = JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')), raw = fs.readFileSync(D + 'terrain.bin'), H = new Uint16Array(raw.buffer, raw.byteOffset, W.w * W.h), at = (x: number, z: number) => { const u = (x - W.x0) / W.cell, v = (z - W.z0) / W.cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (k: number, l: number) => H[l * W.w + k]; return ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b) * W.hs + W.hmin; };
/** Trails go through no house and no water, and nowhere up a slope that nobody could walk. */
export function trailsCanBeWalked() {
  const B = houses(), S = (JSON.parse(fs.readFileSync(D + 'streams.json', 'utf8')) as { s: { w: number; p: number[] }[] }).s; let steep = 0;
  for (const w of WAYS) for (let i = 0; i + 3 < w.p.length; i += 2) { const [x, z, a, b] = w.p.slice(i, i + 4), l = Math.hypot(a - x, b - z); ok(l < 4, `${w.name}: a gap of ${l} m`); const h = B.find(q => inside(q.p, x, z)); ok(!h, `${w.name} runs through building ${h?.i}`); for (const s of S) for (let k = 0; k < s.p.length; k += 3) ok(Math.hypot(s.p[k] - x, s.p[k + 2] - z) > s.w / 2 + w.w / 2, `${w.name} is in the creek at ${x}, ${z}`); steep = Math.max(steep, Math.abs(at(a, b) - at(x, z)) / l); ok(Math.abs(at(a, b) - at(x, z)) / l < .6, `${w.name}: ${(Math.abs(at(a, b) - at(x, z)) / l).toFixed(2)} steep at ${x}, ${z}`); } return `steepest ${steep.toFixed(2)}`;
}
/** Benches stand on dry land, off every street and house, and not on top of one the map has. */
export function benchesStandWell() {
  const B = houses(), P = chunks().flatMap(c => c.d.p ?? []).filter(p => p[0] === 'bench'), R = chunks().flatMap(c => c.d.r ?? []).filter(r => r.k === 'A' && r.c !== 'cyc' && !r.sv && r.c !== 'ser');
  for (const b of BENCHES) { ok(!B.some(q => inside(q.p, b.x, b.z)), `bench in a house at ${b.x}`); ok(at(b.x, b.z) > 1.8, `bench in the sea at ${b.x}`); ok(!P.some(p => Math.hypot(p[1] - b.x, p[2] - b.z) < 2.5), `two benches at ${b.x}, ${b.z}`); for (const r of R) for (let k = 0; k + 3 < r.p.length; k += 2) { const [x0, z0, x1, z1] = r.p.slice(k, k + 4), l = (x1 - x0) ** 2 + (z1 - z0) ** 2 || 1, t = Math.max(0, Math.min(1, ((b.x - x0) * (x1 - x0) + (b.z - z0) * (z1 - z0)) / l)); ok(Math.hypot(b.x - x0 - t * (x1 - x0), b.z - z0 - t * (z1 - z0)) > r.w / 2, `bench in a street at ${b.x}, ${b.z}`); } } return `${BENCHES.length} benches`;
}
/** Art and boards stand beside the trails, not on them, and the footbridge meets the banks. */
export function thingsStandBesideTheTrail() {
  for (const w of WORKS) { const d = offWay(w.x, w.z); ok(w.k === 'frame' || d > .6 && d < 9, `${w.k} is ${d.toFixed(1)} m off the trail at ${w.x}, ${w.z}`); } ok(BOARDS.length === 6, 'boards'); for (const [x, z] of [FOOTBRIDGE.a, FOOTBRIDGE.b]) ok(Math.abs(at(x, z) - FOOTBRIDGE.y) < .6, `bridge deck ${FOOTBRIDGE.y}, bank ${at(x, z).toFixed(2)}`);
}
export function theyAreLaidIntoTheMap() {
  let trails = 0, seats = 0, ramps = 0; for (const { x, z, d } of chunks()) { const q = { ...d }; lay(q, x, z, CH); trails += (q.r?.length ?? 0) - (d.r?.length ?? 0); seats += (q.p?.length ?? 0) - (d.p?.length ?? 0); ramps += (d.d?.length ?? 0) - (q.d?.length ?? 0); for (let i = 0; i < (q.t?.length ?? 0); i += 5) ok(offWay(q.t![i], q.t![i + 1]) > .6, 'a tree on a trail'); }
  ok(trails >= WAYS.length, `${trails} trails`); ok(seats === BENCHES.length, `${seats} seats`); ok(ramps >= 1, 'the wrong ramp is still there');
}
