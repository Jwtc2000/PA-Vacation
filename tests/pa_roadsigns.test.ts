// Port Angeles traffic signs, hydrants and benches from street photos: tools/pa/read_signs.py finds them, make_signs.py stands them, src/regions/pa/roadsigns.ts draws the plates.
import fs from 'fs';
import type { ChunkData } from '../src/world/types';
import { propKits } from '../src/world/props';
import { KINDS, OFF, plates, TOP, type SignData } from '../src/regions/pa/roadsigns';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/', J = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), C = fs.readdirSync(D + 'c').map(f => J(D + 'c/' + f) as ChunkData), S = J(D + 'signs.json') as SignData & { put: [string, number, number][] };
const of = (k: string) => C.flatMap(c => (c.p ?? []).filter(p => p[0] === k)), FOOT = ['foo', 'pat', 'ste', 'ped', 'cyc'];
/** Every post has its plates, and every plate a drawing. */
export function platesBelongToPosts() {
  const at = new Set(of('signpost').map(p => p.slice(1, 4).join())); ok(!!propKits().signpost, 'no model'); ok(S.at.length > 350 && at.size === S.at.length, `${at.size} posts, ${S.at.length} in signs.json`);
  for (const p of S.at) { ok(at.has(p.slice(0, 3).join()), 'plates without a post'); ok(p.length > 3 && p.slice(3).every(k => k in KINDS), `${p}`); } return `${at.size} posts`;
}
/** Whether a point is on a raised island, 0.3 m or more from its curb. */
const onIsland = (x: number, z: number) => C.some(c => (c.ti ?? []).some(q => { let inside = false, near = 9; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) { const ax = q[j], az = q[j + 1], dx = q[i] - ax, dz = q[i + 1] - az, s = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); near = Math.min(near, Math.hypot(ax + dx * s - x, az + dz * s - z)); if ((q[i + 1] > z) !== (az > z) && x < ax + dx * (z - az) / dz) inside = !inside; } return inside && near > .3; }));
/** Posts, hydrants and benches stand off the street (a post may stand on a raised island in it) and clear of each other. A failure means those moved: run tools/pa/make_signs.py and what comes after it. */
export function theyStandClear() {
  const put = new Set(S.put.map(p => p.join())); let n = 0; ok(put.size > 150, `${put.size} hydrants and benches`);
  for (const c of C) for (const p of c.p ?? []) if (p[0] === 'signpost' || put.has(p.slice(0, 3).join())) { n++; const [k, x, z] = p, at = `${k} at ${x}, ${z}`; ok(!(c.p ?? []).some(q => q !== p && Math.hypot(q[1] - x, q[2] - z) < .7), `${at} stands in something`);
    if (k !== 'signpost' || !onIsland(x, z)) for (const r of c.r ?? []) if (!FOOT.includes(r.c)) for (let i = 0; i + 3 < r.p.length; i += 2) { const [ax, az, bx, bz] = r.p.slice(i, i + 4), dx = bx - ax, dz = bz - az, s = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); ok(Math.hypot(ax + dx * s - x, az + dz * s - z) > r.w / 2 + .4, `${at} stands in a street`); } }
  ok(n === S.at.length + put.size, `${n} of ${S.at.length + put.size}`); return `${n} things`;
}
/** Plates hang one under the other on the side the sign looks to, all of them above a walker's waist. */
export function platesHangInOrder() {
  const { pos, nor, kind, first } = plates({ at: [[10, 20, 0, 'ped', 'plL'], [30, 40, Math.PI / 2, 's25']] }, () => 5), y = (i: number, c: number) => pos[i * 12 + c * 3 + 1]; ok(kind.length === 3 && first.join() === '0,2,3', first.join());
  ok(Math.abs(y(0, 2) - 5 - TOP) < 1e-4 && y(1, 2) < y(0, 0), 'order'); ok(Math.abs(pos[2] - 20 - OFF) < 1e-5 && pos[0] < 10 && pos[3] > 10, 'reads backwards'); ok(Math.abs(pos[24] - 30 - OFF) < 1e-5 && nor[24] > .99, 'turn');
  const all = plates(S, () => 0); let low = 9; for (let i = 1; i < all.pos.length; i += 3) low = Math.min(low, all.pos[i]); ok(low > .9, `a plate hangs at ${low}`); return `lowest ${low.toFixed(2)} m`;
}
