// Motels with outside walkways: tools/pa/make_motels.py puts them in the map data, src/regions/pa/motels.ts draws them.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { motelWall, roomsOn } from '../src/regions/pa/motels';
import { Col, Geo } from '../src/world/geo';
import { areaOf, inPoly, pts, type BData, type ChunkData } from '../src/world/types';

const D = 'public/data-pa/c/', C = fs.readdirSync(D).map(f => JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData), all = C.flatMap(c => c.b ?? []), M = all.filter(b => b.mo);
const wallOf = (b: BData, e: number) => { const q = pts(b.p), [ax, az] = q[e], [bx, bz] = q[(e + 1) % q.length], L = Math.hypot(bx - ax, bz - az), s = areaOf(b.p) > 0 ? 1 : -1; return { ax, az, bx, bz, L, nx: (bz - az) / L * s, nz: -(bx - ax) / L * s }; };

/** Every walkway is on a wall that is there and runs along open ground. */
export function walkwaysAreOutside() {
  ok(M.length >= 15, `${M.length}`); let n = 0;
  for (const b of M) for (const w of b.mo!.walls) { ok(w.e < b.p.length / 2 && w.k <= w.n, `${b.i}`); const { ax, az, bx, bz, L, nx, nz } = wallOf(b, w.e); let shut = 0; n++;
    for (let k = 1; k < 10; k++) { const x = ax + (bx - ax) * k / 10 + nx, z = az + (bz - az) * k / 10 + nz; if (all.some(o => Math.hypot(o.p[0] - x, o.p[1] - z) < 300 && inPoly(x, z, o.p))) shut++; } ok(shut < 3, `${b.i} wall ${w.e}: another building stands in its walkway`); ok(roomsOn(L) >= 1); }
  return `${M.length} motels, ${n} walls`;
}
/** Decks can be stood on, a storey up, and the stairs get there without a step too steep to climb. */
export function stairsReachTheDecks() {
  let flights = 0;
  for (const b of M) for (const w of b.mo!.walls) { if (w.k < 2) continue; const { ax, az, bx, bz, nx, nz } = wallOf(b, w.e), g = new Geo(), col = new Col(), top = b.g + b.e, floor = b.g + .2; motelWall(b, w.e, g, col, true, ax, az, bx, bz, nx, nz, b.g - 1, floor, top, () => b.g, []);
    ok(g.pos.every(Number.isFinite) && col.v.every(Number.isFinite), `${b.i}`); const ys = col.v.filter((_, k) => k % 3 === 1), roof = w.h ? b.g + w.h : top; ok(ys.some(y => y > floor + 2.3 && y < roof - 2), `${b.i} has no deck`);
    let best = 0; for (let k = 0; k < col.i.length; k += 3) { const [p, q, r] = [0, 1, 2].map(j => col.v.slice(col.i[k + j] * 3, col.i[k + j] * 3 + 3)), u = q.map((v, j) => v - p[j]), v = r.map((x, j) => x - p[j]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], up = Math.abs(c[1]) / (Math.hypot(c[0], c[1], c[2]) || 1); if (up > .1 && up < .98) best = Math.max(best, Math.acos(up) * 57.3); }
    if (w.st !== undefined) { ok(best > 15 && best < 48, `${b.i} wall ${w.e}: stairs at ${best.toFixed(0)} degrees`); flights++; } }
  return `${flights} stairs`;
}
/** A lot is not a building: none has another whole building inside it. */
export function noBuildingHoldsAnother() {
  const big = all.filter(b => Math.abs(areaOf(b.p)) > 400); for (const o of all) { const q = pts(o.p), x = q.reduce((a, p) => a + p[0], 0) / q.length, z = q.reduce((a, p) => a + p[1], 0) / q.length; for (const b of big) if (b !== o && Math.abs(areaOf(b.p)) > Math.abs(areaOf(o.p)) && inPoly(x, z, b.p) && !b.h?.some(h => inPoly(x, z, h))) ok(!q.every(p => inPoly(p[0], p[1], b.p)), `${b.i} holds ${o.i}`); }
}
