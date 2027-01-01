// Walls drawn piece by piece from street photos: tools/pa/photo_walls.py puts them in the map data, src/regions/pa/facades.ts draws them.
import fs from 'node:fs';
import { ok, equal } from 'node:assert/strict';
import { around, boardAt, drawn, facade, hedges, openBays } from '../src/regions/pa/facades';
import { gaps } from '../src/regions/pa/stores/plans';
import { doorOf } from '../src/regions/pa/porch';
import { eaveOf } from '../src/regions/pa/wings';
import { Col, Geo } from '../src/world/geo';
import { LAYERS } from '../src/world/spec';
import { areaOf, pts, type BData, type ChunkData, type WorldMeta } from '../src/world/types';

const D = 'public/data-pa/c/', all = fs.readdirSync(D).flatMap(f => (JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData).b ?? []), F = all.filter(b => b.fa);
/** Where windows may still be: a gable or a higher part of the roof goes over the listed height. */
const topOf = (b: BData) => b.r.t === 'g' ? Math.max(b.e, b.tp) : b.e;
const wallOf = (b: BData, e: number) => { const q = pts(b.p), [ax, az] = q[e], [bx, bz] = q[(e + 1) % q.length], L = Math.hypot(bx - ax, bz - az), s = areaOf(b.p) > 0 ? 1 : -1; return { ax, az, bx, bz, L, nx: (bz - az) / L * s, nz: -(bx - ax) / L * s }; };
const each = (f: (b: BData, e: number, w: ReturnType<typeof wallOf>) => void) => { for (const b of F) for (const e of Object.keys(b.fa!)) f(b, +e, wallOf(b, +e)); };

/** How high above b.g a wall goes up under the building's own gable, over the stretch from a to c. */
const underGable = (b: BData, { ax, az, bx, bz, L }: { ax: number; az: number; bx: number; bz: number; L: number }, a: number, c: number) => b.r.t !== 'g' ? 0 : Math.max(0, ...b.r.r.filter(r => r[6] === 0 && Math.abs(Math.cos(r[4]) * (bx - ax) + Math.sin(r[4]) * (bz - az)) < .1 * L).map(r => { const e = eaveOf(b, r), m = ((r[0] - ax) * (bx - ax) + (r[1] - az) * (bz - az)) / L; return Math.min(...[a, c].map(t => r[5] - Math.abs(t - m) * (r[5] - e) / (r[3] / 2))); }));
/** Every piece is on its wall, the right way up, of a material there is, and no window or door is above the roof. */
export function piecesFitTheirWalls() {
  let n = 0; ok(F.length >= 13, `${F.length}`);
  each((b, e, w) => { const L = w.L; ok(e < b.p.length / 2, `${b.i}`); const top = Math.max(topOf(b), ...b.fa![e].filter(q => q[0] === 'G').map(q => q[4])) + .4; for (const [k, a, c, lo, hi, , ...m] of b.fa![e]) { n++; if (k === '-') continue; const at = `${b.i} wall ${e}: ${k} at ${a}`; ok(c > a && (k === 'L' || hi > lo), at); if ('PWDRTHOAU'.includes(k)) ok(a >= -.01 && c <= L + .01, at); if ('WDU'.includes(k)) ok(hi < Math.max(top, underGable(b, w, a, c)), `${at} is ${hi} up, wall ${b.e}`); if (k === 'P' || k === 'B') ok(LAYERS.includes(m[0] as typeof LAYERS[number]), `${at}: ${m[0]}`); } });
  return `${n} pieces on ${F.length} buildings`;
}
/** They draw without a broken corner, near and far, and nothing reaches further out than a balcony, a skirt of roof or the covered loading porch of a store. One wall (501258) carries the arms of a bank's drive-through roof. */
export function wallsAreDrawn() {
  let near = 0, far = 0;
  each((b, e, { ax, az, bx, bz, nx, nz }) => { for (const close of [true, false]) { const g = new Geo(), col = new Col(); facade(b, e, g, col, close, ax, az, bx, bz, nx, nz, b.g - 1, () => b.g + .1); ok((g.idx.length > 0 || b.fa![e].every(k => '-HS'.includes(k[0]))) && g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite) && col.v.every(Number.isFinite), `${b.i} wall ${e}`); let out = 0; for (let k = 0; k < g.pos.length; k += 3) out = Math.max(out, (g.pos[k] - ax) * nx + (g.pos[k + 2] - az) * nz); ok(out < (b.i === 501258 ? 8.5 : 2.8), `${b.i} wall ${e} stands out ${out.toFixed(1)} m`); if (close) near += g.idx.length / 3; else far += g.idx.length / 3; } });
  ok(far < near / 2, `${far} of ${near}`); return `${near} triangles near, ${far} far`;
}
/** A wall is either drawn from its photo or has walkways, and a shop's sign on it is on that wall. */
export function nothingIsDrawnTwice() {
  each((b, e) => ok(!b.mo?.walls.some(w => w.e === e) || b.mo.gate?.e === e, `${b.i} wall ${e}`)); const pois = JSON.parse(fs.readFileSync('public/data-pa/pois.json', 'utf8')) as { n: string; b: number; x: number; z: number; nx: number; nz: number }[]; let n = 0;
  for (const s of pois) { const b = F.find(q => q.i === s.b); if (!b) continue; const p = boardAt(b, s, () => b.g); if (!p.w) continue; n++; ok(Math.hypot(p.x! - s.x, p.z! - s.z) < 45 && p.y1! > p.y0! && p.y1! < b.g + Math.max(b.e, b.tp) + .5, s.n); }
  const house = all.find(b => !b.fa && !b.op)!; equal(drawn(house, 0), false); equal(boardAt(house, { x: 0, z: 0, nx: 1, nz: 0 }, () => 0).on, false); ok(n >= 5, `${n}`); return `${n} signs`;
}
/** The inn's front and the motel behind it share one line and do not overlap. */
export function theInnIsInTwoParts() {
  const [a, b] = [228, 90228].map(i => all.find(q => q.i === i)!), near = pts(b.p).filter(([x, z]) => pts(a.p).some(([u, v]) => Math.hypot(u - x, v - z) < .02)); equal(near.length, 2); ok(Math.abs(Math.abs(areaOf(a.p)) + Math.abs(areaOf(b.p)) - 613) < 8, `${areaOf(a.p)} ${areaOf(b.p)}`); ok(b.e < a.e); return `${near.length} corners shared`;
}
/** Cars and people get in under the folded bays: nothing solid across the opening, a wall behind and a ceiling over it. */
export function parkingUnderTheMotelIsOpen() {
  let n = 0; each((b, e, { ax, az, bx, bz, L, nx, nz }) => { const O = openBays(b, e); if (!O.length) return; const col = new Col(); facade(b, e, new Geo(), col, true, ax, az, bx, bz, nx, nz, b.g - 1, () => b.g); const ux = (bx - ax) / L, uz = (bz - az) / L, W = around(b, e, L, b.g - 1, b.g + b.e, b.g);
    for (const [a, c, hi, d] of O) { n++; ok(hi > (b.mo ? 2.4 : 2) && d > (b.mo ? 5 : 1), `${b.i}`); ok(!W.some(([p, q, lo]) => lo < b.g + 1 && p < c - .1 && q > a + .1), 'a wall across it'); const m = (a + c) / 2 + .6, deep = [];
      for (let k = 0; k < col.i.length; k += 3) { const T = [0, 1, 2].map(j => col.v.slice(col.i[k + j] * 3, col.i[k + j] * 3 + 3)), A = T.map(v => (v[0] - ax) * ux + (v[2] - az) * uz), Q = T.map(v => (v[0] - ax) * nx + (v[2] - az) * nz), Y = T.map(v => v[1] - b.g); if (Math.max(...Q) - Math.min(...Q) < .3 && Math.min(...A) < m && Math.max(...A) > m && Math.min(...Y) < 1 && Math.max(...Y) > (b.mo ? 1 : 1.6)) deep.push(Q[0]); }
      ok(deep.length && Math.max(...deep) < -Math.min(5, d - .5), `${b.i}: something stands ${deep} from the wall`); } });
  ok(n >= 2, `${n}`); return `${n} openings`;
}
/** Garages and carports that stood open in the photos are rooms: nothing solid across the opening, the far wall inside the building, no two rooms in one place, and no front door in the opening. Carports without walls are roofs on posts. */
export function openGaragesAreRooms() {
  let n = 0; const inside = (b: BData, x: number, z: number) => { let c = false; const q = pts(b.p); q.forEach(([x1, z1], i) => { const [x2, z2] = q[(i + 1) % q.length]; if (z1 > z !== z2 > z && x < (x2 - x1) * (z - z1) / (z2 - z1) + x1) c = !c; }); return c; };
  for (const b of all.filter(q => q.op)) { const rooms: [number, number][][] = [];
    for (const e of Object.keys(b.op!)) for (const [a, c, hi, d] of openBays(b, +e)) { n++; const w = wallOf(b, +e), ux = (w.bx - w.ax) / w.L, uz = (w.bz - w.az) / w.L, at = `${b.i} wall ${e}`, spot = (t: number, k: number): [number, number] => [w.ax + ux * t - w.nx * k, w.az + uz * t - w.nz * k]; ok(hi > 1.7 && d >= 1.5 && d <= 6.6 && c - a > 1, at);
      const grid = [.1, .3, .5, .7, .9].flatMap(u => [.1, .3, .5, .7, .9].map(v => spot(a + (c - a) * u, d * v))); ok(grid.every(p => inside(b, ...p)), `${at}: the room is outside`); ok(!rooms.some(r => r.some(p => { const x = p[0] - w.ax, z = p[1] - w.az, s = x * ux + z * uz, k = -(x * w.nx + z * w.nz); return s > a && s < c && k > 0 && k < d; })), `${at}: two rooms in one place`); rooms.push(grid);
      const col = new Col(); facade(b, +e, new Geo(), col, true, w.ax, w.az, w.bx, w.bz, w.nx, w.nz, b.g - 1, () => b.g); const m = (a + c) / 2; let hit = 0; for (let k = 0; k < col.i.length; k += 3) { const T = [0, 1, 2].map(j => col.v.slice(col.i[k + j] * 3, col.i[k + j] * 3 + 3)), S = T.map(v => (v[0] - w.ax) * ux + (v[2] - w.az) * uz), Q = T.map(v => (v[0] - w.ax) * w.nx + (v[2] - w.az) * w.nz), Y = T.map(v => v[1] - b.g); if (Math.min(...S) < m && Math.max(...S) > m && Math.max(...Y) > 1 && Math.min(...Y) < 1 && Math.max(...Q) > -d + .5) hit++; } ok(!hit, `${at}: something stands in the opening`); } }
  const posts = [3443212, 3584142, 3860196].map(i => all.find(b => b.i === i)!); ok(posts.every(b => b.s === 'canopy' && !b.op && !b.en), 'carports on posts'); ok(n > 60, `${n}`); return `${n} open garages`;
}
/** Shops go in where the photo has a door, and get no second, made-up one beside it. */
export function shopDoorsAreTheOnesInThePhoto() {
  let n = 0; each((b, e, { ax, az, bx, bz, L }) => { if (b.s !== 'store') return; const D = b.fa![e].filter(q => q[0] === 'D'), ux = (bx - ax) / L, uz = (bz - az) / L, o = doorOf(b); if (o) ok(Math.abs((o.x - ax) * uz - (o.z - az) * ux) > .3 || !D.length, `${b.i} wall ${e} has a made-up door`); if ([104, 105, 221, 310, 253, 262, 402, 245].includes(b.i)) for (const [x, z] of b.en ?? []) if (D.length && Math.abs((x - ax) * uz - (z - az) * ux) < .3) { n++; const t = (x - ax) * ux + (z - az) * uz; ok(D.some(q => t > q[1] && t < q[2]), `${b.i} wall ${e}`); } });
  ok(n >= 6, `${n}`); return `${n} doors`;
}
/** A store you can walk into keeps its doorway open in a front drawn from a photo: no panel, window or shelf of bricks across it. */
export function storeDoorwaysStayOpen() {
  let n = 0; each((b, e, { ax, az, bx, bz, L, nx, nz }) => { const W = { stores: Array(40).fill(b.g + .1) } as unknown as WorldMeta, G = gaps(W, b, ax, az, bx, bz); if (!G.length) return; const ux = (bx - ax) / L, uz = (bz - az) / L;
    for (const near of [true, false]) { const g = new Geo(), col = new Col(); facade(b, e, g, col, near, ax, az, bx, bz, nx, nz, b.g - 1, () => b.g + .1, G); for (const q of G) { n++; for (const [pos, idx] of [[g.pos, g.idx], [col.v, col.i]]) for (let k = 0; k < idx.length; k += 3) { const T = [0, 1, 2].map(j => { const o = idx[k + j] * 3; return [(pos[o] - ax) * ux + (pos[o + 2] - az) * uz, pos[o + 1]]; }), [A, Y] = [0, 1].map(j => T.map(t => t[j])); ok(Math.max(...A) < q.s + .05 || Math.min(...A) > q.e - .05 || Math.min(...Y) > q.hi - .1 || (q.sill && Math.max(...Y) < q.lo + .05) /* the wall under a window */, `${b.i} wall ${e}: something from ${Math.min(...A).toFixed(1)} to ${Math.max(...A).toFixed(1)} in the doorway ${q.s.toFixed(1)}-${q.e.toFixed(1)}`); } } } });
  ok(n >= 4, `${n}`); return `${n / 2} doorways`;
}
/** A strip of boards seen on a gable is as wide as the gable is at that height, and is left out where the wall ends at a level eave. */
export function boardsOnAGableStayUnderIt() {
  const b = { i: 1, p: [0, 0, 8, 0, 8, 10, 0, 10], g: 0, gm: 0, e: 3, tp: 7, s: 'house', c: '#808080', rc: '#404040', f: 1, r: { t: 'g', r: [[4, 5, 10, 8, Math.PI / 2, 7, 0]] }, op: { 0: [['P', 0, 8, 4.8, 5, '#8a3438', 'siding', .03]], 1: [['P', 0, 10, 4.8, 5, '#8a3438', 'siding', .03]] } } as unknown as BData;
  const wide = [0, 1].map(e => { const w = wallOf(b, e), g = new Geo(); facade(b, e, g, null, true, w.ax, w.az, w.bx, w.bz, w.nx, w.nz, -1, () => 0); const u = [w.bx - w.ax, w.bz - w.az].map(v => v / w.L); let lo = 99, hi = -99; for (let k = 0; k < g.pos.length; k += 3) { const t = (g.pos[k] - w.ax) * u[0] + (g.pos[k + 2] - w.az) * u[1]; lo = Math.min(lo, t); hi = Math.max(hi, t); } return hi - lo; });
  ok(wide[0] > 2.5 && wide[0] < 4.3, `${wide[0]} m on the gable`); ok(wide[1] < 0, `${wide[1]} m over the eave`); return `${wide[0].toFixed(1)} m of 8`;
}
/** Tall hedges before drawn walls grow as bushes, in front of the wall; low ones in planters stay pieces of the wall. */
export function tallHedgesAreBushes() {
  const tall = F.flatMap(b => Object.values(b.fa!).flat().filter(q => q[0] === 'H' && q[3] < .4 && q[4] - q[3] > 1)), H = hedges(F); equal(H.length, tall.length); ok(H.length > 40, `${H.length}`);
  for (const [x, z, h, w] of H) ok(Number.isFinite(x + z) && h > 1 && h < 6 && w > .2 && w < 40, `${x}, ${z}: ${h} by ${w}`); return `${H.length} hedges`;
}
