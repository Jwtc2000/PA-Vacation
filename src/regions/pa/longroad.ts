/** Finding the way on roads with no junction for miles. The street router (src/game/route.ts) starts and ends at the nearest junction within a few
 *  hundred meters, which suits a town. The road up to Hurricane Ridge is one stretch of 22 km, so from most of it the router saw no road at all and
 *  answered with a spot in town. Here a point can lie anywhere along a stretch, and a route can leave it by either end. */
import type { NavGraph } from '../../vehicles/vehicles';
type P2 = [number, number]; type Edge = NavGraph['e'][number];
export interface On { e: number; /** The nearest point, how far away it is, and the vertex before it. */ x: number; z: number; d: number; i: number }
/** The nearest point on any road of the graph, looking at every stretch of each one that `use` accepts. */
export function nearest(g: NavGraph, x: number, z: number, use: (E: Edge) => boolean = () => true): On | null {
  let b: On | null = null, bd = Infinity;
  g.e.forEach((E, e) => { if (!use(E)) return; const p = E.p; for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-9))), qx = ax + dx * t, qz = az + dz * t, d = (qx - x) ** 2 + (qz - z) ** 2; if (d < bd) { bd = d; b = { e, x: qx, z: qz, d: 0, i }; } } });
  if (b) (b as On).d = Math.sqrt(bd); return b;
}
const LONG = 600, NEAR = 250, len = (p: P2[]) => p.reduce((l, v, i) => i ? l + Math.hypot(v[0] - p[i - 1][0], v[1] - p[i - 1][1]) : 0, 0);
const FOOT = ['foo', 'pat', 'ste', 'ped', 'cyc', 'ser'], far = new WeakMap<object, Set<Edge>>();
/** The long stretches of a graph: few or none, so the ordinary search stays as quick as it was. */
const longs = (g: NavGraph) => { let l = far.get(g.e); if (!l) far.set(g.e, l = new Set(g.e.filter(E => E.l > LONG && !FOOT.includes(E.c)))); return l; };
/** The stretch a point is out on, when it is a long one and neither of its ends is close by. */
const out = (g: NavGraph, x: number, z: number): On | null => {
  const L = longs(g); if (!L.size) return null; const o = nearest(g, x, z, E => L.has(E)); if (!o || o.d > NEAR) return null; const p = g.e[o.e].p, n = p.length;
  return Math.hypot(p[0] - x, p[1] - z) > NEAR && Math.hypot(p[n - 2] - x, p[n - 1] - z) > NEAR && nearest(g, x, z, E => !FOOT.includes(E.c))!.e === o.e ? o : null;
};
/** From a point on a stretch to its first (or last) vertex. */
function leave(g: NavGraph, o: On, last: boolean): P2[] { const p = g.e[o.e].p, r: P2[] = [[o.x, o.z]]; if (last) for (let i = o.i + 2; i < p.length; i += 2) r.push([p[i], p[i + 1]]); else for (let i = o.i; i >= 0; i -= 2) r.push([p[i], p[i + 1]]); return r; }
/** A route that starts or ends out on a long stretch, or null when neither does and the ordinary search will do. `find` is that search, between two junctions. */
export function longRoute(g: NavGraph, x0: number, z0: number, x1: number, z1: number, find: (a: number, b: number, c: number, d: number) => { p: P2[] } | null): { p: P2[]; l: number } | null {
  const s = out(g, x0, z0), t = out(g, x1, z1); if (!s && !t) return null; const A: P2 = [x0, z0], B: P2 = [x1, z1]; let best: P2[] | null = null, bl = Infinity;
  const take = (p: P2[]) => { const l = len(p); if (l < bl) { bl = l; best = p; } };
  if (s && t && s.e === t.e) { const p = g.e[s.e].p, fwd = s.i < t.i || (s.i === t.i && Math.hypot(s.x - p[s.i], s.z - p[s.i + 1]) < Math.hypot(t.x - p[t.i], t.z - p[t.i + 1])), [a, b] = fwd ? [s, t] : [t, s], m: P2[] = [[a.x, a.z]]; for (let i = a.i + 2; i <= b.i; i += 2) m.push([p[i], p[i + 1]]); m.push([b.x, b.z]); if (!fwd) m.reverse(); take([A, ...m, B]); }
  for (const h of s ? [leave(g, s, false), leave(g, s, true)] : [[A]]) for (const k of t ? [leave(g, t, false), leave(g, t, true)] : [[B]]) { const a = h[h.length - 1], b = k[k.length - 1], r = find(a[0], a[1], b[0], b[1]); if (r) take([...(s ? [A] : []), ...h, ...r.p.slice(1, -1), ...k.slice().reverse(), ...(t ? [B] : [])]); }
  return best ? { p: best, l: bl } : null;
}
/** Where the edge of the map (src/game/edge.ts) puts back someone who left it from the mountain road: the nearest point of that road. Null in and around town, where walking
 *  straight back toward the middle is right; up here that line can cross the winding road again a mile further on. */
export function home(g: NavGraph, x: number, z: number): P2 | null { const o = nearest(g, x, z, E => longs(g).has(E)); return o && o.d < NEAR + 50 && (z > 2700 || x < -3800) ? [o.x, o.z] : null; }
