// The plain back walls of shops (tools/pa/back_walls.py, src/regions/pa/backs.ts) and the murals on some of them.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { Geo } from '../src/world/geo';
import { pts, type BData, type ChunkData } from '../src/world/types';
import { dressBack, isBack, MURAL, MURALS } from '../src/regions/pa/backs';

const D = 'public/data-pa/', B = fs.readdirSync(D + 'c').flatMap(f => (JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData).b ?? []), S = JSON.parse(fs.readFileSync(D + 'pois.json', 'utf8')) as { b: number; x: number; z: number; nx: number; nz: number }[];
const wall = (b: BData, i: number) => { const q = pts(b.p), [ax, az] = q[i], [bx, bz] = q[(i + 1) % q.length], L = Math.hypot(bx - ax, bz - az); let a = 0; q.forEach((p, k) => { const n = q[(k + 1) % q.length]; a += p[0] * n[1] - n[0] * p[1]; }); const s = a > 0 ? 1 : -1; return { ax, az, bx, bz, L, nx: (bz - az) / L * s, nz: -(bx - ax) / L * s }; };

export function shopsKeepAFront() {
  let backs = 0, shops = 0; for (const b of B) { if (b.s !== 'store') { /* the port's halls are plain all round (tools/pa/make_waterfront.py) */ ok(!b.bk || /^(industrial|panel)$/.test(b.s) && b.bk.length === pts(b.p).length, `building ${b.i} is no shop: run tools/pa/back_walls.py`); continue; } shops++; const n = pts(b.p).length; ok(!b.bk || b.bk.length < n && b.bk.every(i => i >= 0 && i < n), `${b.i}`); backs += b.bk?.length ?? 0; }
  ok(backs > shops * 3, `${backs}`); return `${backs} back walls on ${shops} shops`;
}
/** A sign never hangs on a back wall. */
export function signsHangOnFronts() {
  const at = new Map(B.map(b => [b.i, b])); for (const s of S) { const b = at.get(s.b); for (const i of b?.bk ?? []) { const w = wall(b!, i), t = Math.min(1, Math.max(0, ((s.x - w.ax) * (w.bx - w.ax) + (s.z - w.az) * (w.bz - w.az)) / (w.L * w.L))); ok(Math.hypot(w.ax + (w.bx - w.ax) * t - s.x, w.az + (w.bz - w.az) * t - s.z) > 1.4 || s.nx * w.nx + s.nz * w.nz < .85, `a sign on the back of ${b!.i}`); } }
}
export function muralsFitTheirWalls() {
  for (const m of MURALS) {
    const b = B.find(q => q.i === m.b)!; ok(b && isBack(b, m.w) !== !!m.front, `building ${m.b}, wall ${m.w} is ${m.front ? 'a' : 'no'} back wall`); const w = wall(b, m.w), g = new Geo(), top = b.g + b.e; dressBack(b, m.w, g, w.ax, w.az, w.bx, w.bz, w.nx, w.nz, top, () => b.g);
    let n = 0; for (let v = 0; v < g.pos.length / 3; v++) { const x = g.pos[v * 3] - w.ax, z = g.pos[v * 3 + 2] - w.az, a = (x * (w.bx - w.ax) + z * (w.bz - w.az)) / w.L; ok(a > -.4 && a < w.L + .4, 'past the corner'); if (g.a[v * 4 + 2] === MURAL) { n++; ok(g.pos[v * 3 + 1] >= b.g && g.pos[v * 3 + 1] <= top, 'off the wall'); } } ok(n === 4, `scene ${m.scene}: ${n}`);
    const k = g.a.findIndex((_, i) => i % 4 === 2 && g.a[i] === MURAL) >> 2, dx = g.pos[k * 3 + 3] - g.pos[k * 3], dz = g.pos[k * 3 + 5] - g.pos[k * 3 + 2]; ok(dx * w.nz - dz * w.nx > 0, `scene ${m.scene} is back to front`);
  }
}
