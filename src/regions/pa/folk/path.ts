/** The way on foot from one spot to another: along the mapped paths and sidewalks, joining and leaving them at the nearest point rather than the nearest corner (which can be across the street). */
import type { NavEdge, NavGraph } from '../../../vehicles/vehicles';

export type P2 = [number, number];
export interface Way { p: P2[]; /** Metres from the start to each point. */ s: number[]; l: number }
/** The path nearest to x, z, and how far along it. Only paths that belong to the big connected net count. */
export interface Foot { e: number; s: number; x: number; z: number; d: number }

/** Mapped paths that run through a wall: the one that cuts the corner of the building at Gateway Transit Center. */
const SHUT: P2[] = [[-12, -129]];
const nets = new WeakMap<NavGraph, Uint8Array>();
/** 1 for every path that can be used: in the largest connected net, and not shut. */
function net(g: NavGraph): Uint8Array {
  let m = nets.get(g); if (m) return m; const N = g.n.length / 2, c = new Int32Array(N); let best = 0, id = 0, k = 0;
  for (let i = 0; i < N; i++) if (!c[i]) { id++; let n = 0; const q = [i]; c[i] = id; while (q.length) { const a = q.pop()!; for (const e of g.adj[a]) { n++; const E = g.e[e], b = E.a === a ? E.b : E.a; if (!c[b]) { c[b] = id; q.push(b); } } } if (n > k) { k = n; best = id; } }
  const shut = (e: NavEdge) => { const p = e.p; for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], l2 = dx * dx + dz * dz || 1; for (const [x, z] of SHUT) { const t = Math.max(0, Math.min(1, ((x - p[i - 2]) * dx + (z - p[i - 1]) * dz) / l2)); if (Math.hypot(p[i - 2] + dx * t - x, p[i - 1] + dz * t - z) < 2.5) return true; } } return false; };
  m = Uint8Array.from(g.e, e => +(c[e.a] === best && !shut(e))); nets.set(g, m); return m;
}
export function foot(g: NavGraph, x: number, z: number): Foot {
  const ok = net(g), o: Foot = { e: 0, s: 0, x, z, d: 1e9 };
  for (let i = 0; i < g.e.length; i++) { if (!ok[i]) continue; const p = g.e[i].p; let s = 0; for (let j = 2; j < p.length; j += 2) { const ax = p[j - 2], az = p[j - 1], dx = p[j] - ax, dz = p[j + 1] - az, l2 = dx * dx + dz * dz, l = Math.sqrt(l2), t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0, d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < o.d) { o.d = d; o.e = i; o.s = s + l * t; o.x = ax + dx * t; o.z = az + dz * t; } s += l; } }
  return o;
}
/** The part of a path between two distances along it, in the direction from a to b. */
function cut(e: NavEdge, a: number, b: number): P2[] {
  const o: P2[] = [], lo = Math.min(a, b), hi = Math.max(a, b), p = e.p; let s = 0; const at = (j: number, d: number): P2 => { const l = Math.hypot(p[j] - p[j - 2], p[j + 1] - p[j - 1]) || 1; return [p[j - 2] + (p[j] - p[j - 2]) * d / l, p[j - 1] + (p[j + 1] - p[j - 1]) * d / l]; };
  for (let j = 2; j < p.length; j += 2) { const l = Math.hypot(p[j] - p[j - 2], p[j + 1] - p[j - 1]); if (s <= lo && lo <= s + l && !o.length) o.push(at(j, lo - s)); if (s + l > lo && s + l < hi) o.push([p[j], p[j + 1]]); if (s + l >= hi) { o.push(at(j, hi - s)); break; } s += l; }
  return a > b ? o.reverse() : o;
}
export function measure(p: P2[]): Way { const q = p.filter((v, i) => !i || Math.hypot(v[0] - p[i - 1][0], v[1] - p[i - 1][1]) > .05), s = [0]; for (let i = 1; i < q.length; i++) s.push(s[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); return { p: q, s, l: s[s.length - 1] }; }

/** From a to b; `out` and `into` are the open ground to cross at either end (Place.via, from the paths towards the spot). Null when no path joins them. */
export function walk(g: NavGraph, a: P2, b: P2, out: P2[] = [], into: P2[] = []): Way | null {
  const A = foot(g, ...(out[0] ?? a)), B = foot(g, ...(into[0] ?? b)), Ea = g.e[A.e], Eb = g.e[B.e], ends = (mid: P2[]) => measure([a, ...[...out].reverse(), ...mid, ...into, b]);
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 9 && !out.length && !into.length) return measure([a, b]); if (A.e === B.e) return ends(cut(Ea, A.s, B.s));
  const N = g.n.length / 2, open = net(g), D = new Float64Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), H = (v: number) => Math.hypot(g.n[v * 2] - B.x, g.n[v * 2 + 1] - B.z), Q: [number, number][] = [];
  const push = (f: number, v: number) => { let i = Q.length; Q.push([f, v]); while (i) { const k = (i - 1) >> 1; if (Q[k][0] <= f) break; [Q[k], Q[i]] = [Q[i], Q[k]]; i = k; } };
  const pop = () => { const r = Q[0], l = Q.pop()!; if (Q.length) { Q[0] = l; for (let i = 0; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < Q.length && Q[c][0] < Q[m][0]) m = c; if (m === i) break; [Q[m], Q[i]] = [Q[i], Q[m]]; i = m; } } return r[1]; };
  D[Ea.a] = A.s; D[Ea.b] = Math.min(D[Ea.b], Ea.l - A.s); push(D[Ea.a] + H(Ea.a), Ea.a); push(D[Ea.b] + H(Ea.b), Ea.b);
  while (Q.length) { const v = pop(); if (done[v]) continue; done[v] = 1; if (done[Eb.a] && done[Eb.b]) break; for (const i of g.adj[v]) { if (!open[i]) continue; const E = g.e[i], w = E.a === v ? E.b : E.a, d = D[v] + E.l; if (d < D[w]) { D[w] = d; from[w] = i; push(d + H(w), w); } } }
  const viaA = D[Eb.a] + B.s, viaB = D[Eb.b] + Eb.l - B.s; if (!Number.isFinite(Math.min(viaA, viaB))) return null; let v = viaA <= viaB ? Eb.a : Eb.b; const parts: P2[][] = [cut(Eb, v === Eb.a ? 0 : Eb.l, B.s)];
  while (from[v] >= 0) { const E = g.e[from[v]], fwd = E.b === v; parts.push(cut(E, fwd ? 0 : E.l, fwd ? E.l : 0)); v = fwd ? E.a : E.b; }
  parts.push(cut(Ea, A.s, v === Ea.a ? 0 : Ea.l)); return ends(parts.reverse().flat());
}
/** The point s metres along, and the way it heads there. */
export function along(w: Way, s: number): { x: number; z: number; yaw: number } {
  let lo = 1, hi = w.p.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (w.s[m] < s) lo = m + 1; else hi = m; } if (w.p.length < 2) return { x: w.p[0][0], z: w.p[0][1], yaw: 0 };
  const a = w.p[lo - 1], b = w.p[lo], t = Math.max(0, Math.min(1, (s - w.s[lo - 1]) / (w.s[lo] - w.s[lo - 1] || 1))); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
}
