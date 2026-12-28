import fs from 'fs';
import { AIR, CEIL, F2, FLIGHTS, HEAD, HOLES, HOTEL, ITEMS, onFloor, OWN, runs, size, SPOTS, T, toHotel, toMap, WALLS, WINDOWS, X0, X1, Z0, Z1, type Item } from '../src/regions/pa/hotel/plan';
import { hits, PIECES } from '../src/regions/pa/trade/rooms';
import type { BData } from '../src/world/types';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const box = (q: Item): [number, number, number, number, number] => [q.x, -q.z, size(q)[0], size(q)[1], q.r];
const solid = ITEMS.filter(q => !AIR.has(q.k) && !PIECES[q.k]?.small && !PIECES[q.k]?.flat);
/** The rooms stand inside the building of the map, and its windows are where the walls outside have them. */
export function hotelFitsItsBuilding() {
  const b = (JSON.parse(fs.readFileSync('public/data-pa/c/-1_-2.json', 'utf8')).b as BData[]).find(b => b.i === HOTEL)!; ok(!!b, 'no hotel on the map');
  const at = [0, 2, 4, 6].map(i => toHotel(b.p[i], b.p[i + 1])), far = [[0, 33.2], [0, 0], [15.6, 0], [15.6, 33.2]]; at.forEach(([x, z], i) => ok(Math.hypot(x - far[i][0], z - far[i][1]) < .1, `corner ${i} is at ${x}, ${z}`)); const [x, z] = toHotel(...toMap(3, 9)); ok(Math.hypot(x - 3, z - 9) < 1e-3, 'there and back');
  let n = 0; for (const w of WINDOWS) { if (w.s === 'E') continue; const e = { W: 0, S: 1, N: 3 }[w.s], t = w.s === 'S' ? w.at : w.s === 'W' ? 33.2 - w.at : 15.6 - w.at, up = w.f === 2 ? [3.9, 6.2] : [6.6, 9.2]; ok(b.fa![e].some(p => p[0] === 'W' && Math.abs((p[1] + p[2]) / 2 - t) < .12 && p[3] > up[0] && p[4] < up[1]), `${w.f}${w.s} ${w.at}: no such window outside`); n++; ok(w.lo > 0 && w.hi < CEIL, 'window height'); }
  return `${n} windows`;
}
/** Nothing stands in a wall or in anything else, over the stairs or in front of an open door. */
export function hotelFurnitureFits() {
  for (const k of Object.keys(OWN)) ok(!PIECES[k], `${k} is already a piece of furniture`); for (const q of ITEMS) ok(!!OWN[q.k] || !!PIECES[q.k], `no such thing as a ${q.k}`);
  for (const q of solid) { const [w, d, h] = size(q), c = Math.abs(Math.cos(q.r)) > .5, a = (c ? w : d) / 2, e = (c ? d : w) / 2, n = `${q.f}: ${q.k} at ${q.x.toFixed(2)}, ${q.z.toFixed(2)}`; ok(h < CEIL, n);
    for (const [x, z] of [[-a, -e], [a, -e], [a, e], [-a, e]]) ok(onFloor(q.f, q.x + x, q.z + z), n + ' is off the floor');
    for (const v of WALLS) if (v.f === q.f) { for (const [r, s] of runs(v)) { const m = (r + s) / 2, l = s - r; ok(!hits(box(q), v.way === 'x' ? [m, -v.at, l, T, 0] : [v.at, -m, T, l, 0]), `${n} stands in the wall at ${v.way === 'x' ? 'z' : 'x'} ${v.at}`); } for (const g of v.gaps) if (g.k !== 'shut') { const m = (g.a + g.b) / 2; ok(!hits(box(q), v.way === 'x' ? [m, -v.at, g.b - g.a - .1, 1.1, 0] : [v.at, -m, 1.1, g.b - g.a - .1, 0]), `${n} blocks the door ${g.n ?? ''}`); } }
    for (const p of solid) if (p !== q && p.f === q.f && !(q.k === 'chair' || p.k === 'chair')) ok(!hits(box(q), box(p)), `${n} runs into ${p.k}`); for (const o of WINDOWS) if (o.f === q.f && h > 1.4 && !AIR.has(q.k)) { const s = o.s === 'S' ? q.z - e < Z0 + .3 && Math.abs(q.x - o.at) < o.w / 2 + a - .05 : o.s === 'W' ? q.x - a < X0 + .3 && Math.abs(q.z - o.at) < o.w / 2 + e - .05 : o.s === 'N' ? q.z + e > Z1 - .3 && Math.abs(q.x - o.at) < o.w / 2 + a - .05 : q.x + a > X1 - .3 && Math.abs(q.z - o.at) < o.w / 2 + e - .05; ok(!s, `${n} covers a window`); } }
  for (const q of ITEMS) if (q.k === 'sink' && q.c !== 2) for (const e of [.34, .9]) { const o = q.c ? -e : e, x = q.x + o * Math.cos(q.r), z = q.z + o * Math.sin(q.r), n = `${q.f}: the towels of the sink at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`; ok(x > X0 && x < X1 && z > Z0 && z < Z1, n + ' are outside'); for (const v of WALLS) if (v.f === q.f) { const [a, b, c, d] = v.way === 'x' ? [q.z, z, q.x, x] : [q.x, x, q.z, z]; ok(!((a - v.at) * (b - v.at) < 0 && Math.min(c, d) < v.b && Math.max(c, d) > v.a) && Math.abs(b - v.at) > (Math.min(c, d) < v.b && Math.max(c, d) > v.a ? .04 : 0), n + ' go through a wall'); } for (const p of solid) if (p.f === q.f && p !== q) { const [w, d] = size(p), t = Math.abs(Math.cos(p.r)) > .5; ok(Math.abs(x - p.x) > (t ? w : d) / 2 || Math.abs(z - p.z) > (t ? d : w) / 2 || size(p)[2] < .75, `${n} are in the ${p.k}`); } }
  return `${ITEMS.length} pieces`;
}
/** From the top of the stairs a person gets to the next flight, up to the third floor, and into every room whose door stands open, to every bed and chair. */
export function hotelIsWalkable() {
  const Q = .1, R = .3, nx = Math.round(15.6 / Q), nz = Math.round(33.2 / Q), o: string[] = [];
  const free = (f: 2 | 3, x: number, z: number) => x > X0 + R && x < X1 - R && z > Z0 + R && z < Z1 - R && !HOLES.some(h => h.f === f && x > h.x0 - R && x < h.x1 + R && z > h.z0 - R && z < h.z1 + (h.f === 2 || h.f === 3 ? 0 : R)) && !WALLS.some(w => w.f === f && [...runs(w), ...w.gaps.filter(g => g.k === 'shut').map(g => [g.a, g.b] as [number, number])].some(([a, b]) => w.way === 'x' ? Math.abs(z - w.at) < R + T / 2 && x > a - R && x < b + R : Math.abs(x - w.at) < R + T / 2 && z > a - R && z < b + R)) && !solid.some(q => { if (q.f !== f || q.k === 'chair') return false; const [w, d] = size(q), c = Math.abs(Math.cos(q.r)) > .5; return Math.abs(x - q.x) < (c ? w : d) / 2 + R && Math.abs(z - q.z) < (c ? d : w) / 2 + R; });
  for (const [f, sx, sz] of [[2, 12.85, 7.3], [3, 8, 13.2]] as [2 | 3, number, number][]) {
    const seen = new Uint8Array(nx * nz), s = Math.round(sz / Q) * nx + Math.round(sx / Q), st = [s]; ok(free(f, sx, sz), `floor ${f}: the top of the stairs is blocked`); seen[s] = 1; while (st.length) { const k = st.pop()!, i = k % nx, j = k / nx | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (j + b) * nx + i + a; if (!seen[q] && free(f, (i + a) * Q, (j + b) * Q)) { seen[q] = 1; st.push(q); } } }
    const near = (x: number, z: number) => { let d = 9; for (let k = 0; k < seen.length; k++) if (seen[k]) d = Math.min(d, Math.hypot(k % nx * Q - x, (k / nx | 0) * Q - z)); return d; };
    if (f === 2) ok(near(8, FLIGHTS[1].z0 - .35) < .15, 'the foot of the second flight is blocked');
    for (const q of solid.filter(q => q.f === f)) ok(near(q.x, q.z) < Math.max(...size(q).slice(0, 2)) / 2 + (q.k === 'nightstand' ? 2.1 : .75), `${f}: nobody gets to the ${q.k} at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`); for (const q of SPOTS.filter(q => q.f === f)) ok(near(q.x, q.z) < .5, `${f}: nobody gets to "${q.label}"`); for (const w of WALLS) if (w.f === f) for (const g of w.gaps) if (g.k !== 'shut') { const m = (g.a + g.b) / 2; ok(near(w.way === 'x' ? m : w.at, w.way === 'x' ? w.at : m) < .15, `${f}: nobody gets through the door ${g.n ?? ''} at ${m.toFixed(1)}`); }
    o.push(`floor ${f}: ${(seen.reduce((a, b) => a + b, 0) * Q * Q).toFixed(0)} m2`);
  } return o.join(', ');
}
/** The stairs can be climbed, with room for a head all the way, and lead to the floors. */
export function hotelStairsLeadUp() {
  for (const s of FLIGHTS) { const r = (s.y1 - s.y0) / s.n, t = (s.z1 - s.z0) / s.n; ok(r < .2 && t > .24, `steps of ${r.toFixed(2)} by ${t.toFixed(2)}`); const h = HOLES.find(h => h.x0 === s.x0)!, y = s.y0 + (Math.max(h.z0, s.z0) - s.z0) / (s.z1 - s.z0) * (s.y1 - s.y0); ok(s.y1 - .28 - y > HEAD - .15, 'a head hits the floor above'); }
  ok(FLIGHTS[0].y1 === F2, 'top'); const N = WALLS.flatMap(w => w.gaps.map(g => g.n)).filter(n => /^\d+$/.test(n ?? '')); ok(new Set(N).size === 17 && N.length === 17, `${N.length} rooms`); ok(WALLS.filter(w => w.f === 3).flatMap(w => w.gaps).filter(g => g.n === 'Bath').length === 4, 'four baths along the hall'); return `${N.length} rooms`;
}
