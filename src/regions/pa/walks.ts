import type { NavEdge, NavGraph } from '../../vehicles/vehicles';
import { REGION } from '../../core/region';

/** The town's sidewalks (walks.json, made by tools/pa/make_walks.py from the city's survey). Lengths are in decimetres.
 *  n: corner points. e: the points it joins, its kind (see NavEdge.k), how wide it is, and the bends between. */
export interface Walks { n: number[]; e: [number, number, 0 | 1 | 2, number, number[]][] }
type Graph = { n: number[]; e: NavEdge[] };

/** Adds the sidewalks to the paths people walk. A corner that lies on a point of the mapped paths becomes that point. */
export function mergeWalks(ped: Graph, w: Walks) {
  const key = (x: number, z: number) => Math.round(x * 10) + '_' + Math.round(z * 10), at = new Map<string, number>();
  for (const e of ped.e) for (const v of [e.a, e.b]) at.set(key(ped.n[v * 2], ped.n[v * 2 + 1]), v);
  const id: number[] = []; for (let i = 0; i < w.n.length; i += 2) { const x = w.n[i] / 10, z = w.n[i + 1] / 10; let v = at.get(key(x, z)); if (v === undefined) { v = ped.n.length / 2; ped.n.push(x, z); } id.push(v); }
  for (const [a, b, k, wide, mid] of w.e) {
    const A = id[a], B = id[b], p = [ped.n[A * 2], ped.n[A * 2 + 1], ...mid.map(v => v / 10), ped.n[B * 2], ped.n[B * 2 + 1]]; let l = 0; for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    ped.e.push({ a: A, b: B, p, l: Math.max(.1, l), w: wide / 10, c: 'foo', k });
  }
}
export async function addWalks(ped: Graph) { mergeWalks(ped, await (await fetch(REGION.data + 'walks.json')).json()); }

/** Metres of path for each person: on the broad pavements of downtown and the trails, and along quiet streets of houses. */
const BUSY = 8, QUIET = 45, R = 150; let ax = 1e9, az = 0, people = 0;
/** How much of a crowd of `max` there is room for around x, z, from 0 to 1. Without this the whole crowd squeezes onto the one path of a quiet place. */
export function room(g: NavGraph, x: number, z: number, max: number): number {
  if (Math.hypot(x - ax, z - az) > 25) { ax = x; az = z; people = 0; for (const e of g.e) { if (e.k === 2) continue; const p = e.p, m = e.k === 1 || e.s ? QUIET : BUSY; for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], l = Math.hypot(dx, dz), n = Math.ceil(l / 10); for (let j = 0; j < n; j++) { const t = (j + .5) / n; if (Math.hypot(p[i - 2] + dx * t - x, p[i - 1] + dz * t - z) < R) people += l / n / m; } } } }
  return Math.min(1, people / max);
}
/** A square with this many entries in its list is always taken when the crowd picks it, an emptier one less often (Mass.spawn). */
export const FULL = 24;
/** Metres between two knots of people who stand and talk. */
export const APART = 16;
/** Lists the paths of each C m square for the crowd to pick from. A path is there once for every few metres of it, fewer on a quiet street, so people
 *  spread evenly: with each path listed once, a 15 m stretch of pavement drew as many as a whole block. Corners and crossings are left out. */
export function spread(g: NavGraph, C: number, cells: Map<string, number[]>) {
  g.e.forEach((e, i) => { if (e.k === 2) return; const p = e.p, every = e.k === 1 || e.s ? QUIET : BUSY; let left = Math.min(every, e.l) / 2;
    for (let j = 2; j < p.length; j += 2) { const dx = p[j] - p[j - 2], dz = p[j + 1] - p[j - 1], l = Math.hypot(dx, dz); for (; left <= l; left += every) { const k = Math.floor((p[j - 2] + dx * left / (l || 1)) / C) + '_' + Math.floor((p[j - 1] + dz * left / (l || 1)) / C); (cells.get(k) ?? cells.set(k, []).get(k)!).push(i); } left -= l; } });
}
