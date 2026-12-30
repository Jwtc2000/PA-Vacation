import fs from 'node:fs';
import type { ChunkData, BData } from '../src/world/types';
import { inPoly, pts } from '../src/world/types';
import { Geo } from '../src/world/geo';
import { behind, cut, deck, frontFloor, frontPorch, hood, openings, porch, recess } from '../src/regions/pa/fronts';
import { doorOf } from '../src/regions/pa/porch';
import { roofAt } from '../src/regions/pa/wings';
const ok = (c: unknown, m = 'failed') => { if (!c) throw new Error(m); };
const D = 'public/data-pa/c/', B = new Map<number, BData>(); for (const f of fs.readdirSync(D)) for (const b of (JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData).b ?? []) if (b.po || b.pf || b.hd || b.dk || b.sh !== undefined) B.set(b.i, b);
const area = (p: number[]) => { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return Math.abs(a / 2); };
const toWall = (q: [number, number][], x: number, z: number) => Math.min(...q.map(([a, b], i) => { const [c, d] = q[(i + 1) % q.length], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return Math.hypot(x - a - u * t, z - b - v * t); }));
/** Every porch leaves room for the house behind it, its door wall is inside the outline, and the outline is only split, never bent. */
export function porchesFit() {
  let n = 0; for (const b of B.values()) if (b.po) {
    n++; const from: number[] = [], o = recess(b, from)!, q = behind(b)!; ok(from.length === o.p.length / 2 && o.hi.every(i => i < from.length), `${b.i} edges`); ok(Math.abs(area(o.p) - area(b.p)) < 1.5, `${b.i} outline`); ok(area(o.o[0].p) < area(b.p) * .6, `${b.i} too big`);
    ok(b.po[3] >= (b.po[1] === 0 && b.po[3] < 1.1 ? .75 : 1.1) && q.L >= 1.5, `${b.i} size`); ok(inPoly(q.ax + q.ux * q.L / 2 - q.nx * .3, q.az + q.uz * q.L / 2 - q.nz * .3, b.p), `${b.i} door wall outside`);
    const P = pts(o.p), H = o.hi.reduce((s, i) => { const [x, z] = P[i], [x2, z2] = P[(i + 1) % P.length]; return s + Math.hypot(x2 - x, z2 - z); }, 0), O = [...openings(b).values()].reduce((s, [a, c]) => s + c - a, 0); ok(Math.abs(H - O) < .1, `${b.i}: ${H} open in the outline, ${O} in the walls`);
  }
  ok(n > 500, `${n}`); return `${n} porches`;
}
/** A wall is cut into pieces that add up to it. */
export function wallsAreCutWhole() { for (const o of [[0, 3], [2, 5], [6, 9], [-1, 12]] as [number, number][]) ok(Math.abs(cut(1, 8, o).reduce((s, q) => s + q[1] - q[0], 0) - 7) < 1e-6, `${o}`); ok(cut(1, 8, [2, 5]).filter(q => q[2]).length === 1 && cut(1, 8).length === 1); }
/** Porches, decks and roofs over doors are whole numbers near the house. */
export function frontsAreBuilt() {
  let v = 0, n = 0; for (const b of B.values()) { const g = new Geo(), flat = () => b.g; porch(b, g, null, true, b.g + .3, b.g + 2.7, flat); deck(b, g, null, true, b.g + .3, b.g + b.e, flat); const [x, z, nx, nz] = b.en?.[0] ?? [b.p[0], b.p[1], 1, 0]; if (b.hd) hood(b, g, x, z, -nz, nx, nx, nz, b.g + .3, b.e - .3, 1.35, [90, 90, 90], () => { });
    if (!g.pos.length) continue; n++; v += g.pos.length / 3; ok(g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite), `${b.i}`); const X = pts(b.p); for (let i = 0; i < g.pos.length; i += 3) ok(toWall(X, g.pos[i], g.pos[i + 2]) < 4 && g.pos[i + 1] > b.g - 2.5 && g.pos[i + 1] < b.g + b.e + 1.5, `${b.i} at ${g.pos[i + 1] - b.g}`); }
  return `${Math.round(v / n)} corners each on ${n} houses`;
}
/** Where the front of a house stands out, the way in is there: a small porch as deep as that piece, its little roof the last wing. One was pointed out by a player. */
export function frontsThatStandOut() {
  const b = B.get(4359)!; ok(b.po?.[0] === 5 && b.jr && b.en?.[0][3] === -1, 'house 4359 has its door in the piece that stands out'); let n = 0;
  for (const q of B.values()) if (q.jr) { n++; ok(q.po && q.r.t === 'g', `${q.i} porch`); const r = (q.r as { r: number[][] }).r, w = r[r.length - 1]; ok(w.every((v, i) => v === q.jr![i]), `${q.i} last wing`); ok(w[5] > q.e && w[5] < q.tp + 1 && w[3] < 9, `${q.i} size`); }
  ok(n > 120, `${n}`); return `${n} with a little gable`;
}
/** Porches under roofs of their own stand on a wall, clear of the house and its neighbours, with the front door behind them, and their roof meets the wall below the main one's ridge. */
export function porchesStandOut() {
  const all: BData[] = []; for (const f of fs.readdirSync(D)) all.push(...((JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData).b ?? [])); let n = 0, doors = 0;
  for (const b of B.values()) for (const q of b.pf ?? []) {
    n++; const [e, s0, s1, d, kind, roof, rise] = q, P = pts(b.p), [ax, az] = P[e], [bx, bz] = P[(e + 1) % P.length], L = Math.hypot(bx - ax, bz - az), F = pts(frontFloor(b, q)); ok(s0 >= 0 && s1 <= L + .02 && s1 - s0 > 1.1 && d >= (kind === 5 ? .4 : .9) && d <= (kind === 5 ? 1.2 : 3.2), `${b.i} size ${s0} ${s1} of ${L}, ${d}`); ok(kind <= 5 && roof <= 3 && rise > .2 && rise < 2, `${b.i} kind`);
    const [mx, mz] = [(F[2][0] + F[3][0]) / 2, (F[2][1] + F[3][1]) / 2]; ok(!inPoly(mx, mz, b.p), `${b.i} points into the house`); for (const o of all) if (o.i !== b.i && Math.abs(o.p[0] - mx) < 60 && Math.abs(o.p[1] - mz) < 60) ok(!F.some(([x, z]) => inPoly(x, z, o.p)), `${b.i} reaches into ${o.i}`);
    const o = doorOf(b); if (o && inPoly(o.x + o.nx * .2, o.z + o.nz * .2, frontFloor(b, q))) { doors++; ok(o.deep === d, `${b.i} door under its porch`); }
    const g = new Geo(); frontPorch(b, q, g, null, true, b.g + .4, b.g + b.e, () => b.g, [90, 90, 90], (x, z) => b.g + roofAt(b, x, z)); ok(g.pos.length > (roof === 3 ? 150 : 300) && g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite), `${b.i} shape`); for (let i = 0; i < g.pos.length; i += 3) ok(toWall(P, g.pos[i], g.pos[i + 2]) < 5.4 && g.pos[i + 1] > b.g - 1 && g.pos[i + 1] < b.tp + b.g + 1.8, `${b.i} at ${g.pos[i + 1] - b.g}`);
  }
  ok(n > 150 && doors > n * .8, `${n}, ${doors} with the door`); return `${n} porches, ${doors} in front of the door`;
}
