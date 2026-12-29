/** Target practice at the pull-offs on Little River Road: a bench, and in front of the bank paper targets, straw bales with archery faces, steel plates and a log with cans. Walk up to the bench,
 *  take a small rifle or a bow, ten shots each time. Points only, no money. What stands where, and how a shot flies and scores, is worked out here without the game, so tests can shoot too.
 *  Which pull-offs people use in real life isn't recorded anywhere: these are level ground beside the road with a hillside behind (tools/pa/back_roads.py). */
import type { Pad } from './gravel';

export type V3 = [number, number, number];
export type Kind = 'paper' | 'bale' | 'plate' | 'can';
/** One thing to shoot at, in the pad's own meters: u to the shooter's right, y up from the ground there, v away from the road. r: its radius. */
export interface Target { k: Kind; u: number; y: number; v: number; r: number }
/** What each is shot with. v: m/s. sway: how far a shot strays at most, in radians. wait: seconds between shots. */
export const ARMS = { rifle: { n: '.22 rifle', v: 330, sway: .0022, wait: .9 }, bow: { n: 'bow', v: 52, sway: .0035, wait: 1.1 } } as const;
export type Arm = keyof typeof ARMS;
export const SHOTS = 10, FALL = 9.8, LINE = 9.5, BENCH = 7.6;
export const TARGETS: Target[] = [
  ...[-6.6, -4.6, -2.6].map((u): Target => ({ k: 'paper', u, y: 1.25, v: 29, r: .32 })),
  ...[.6, 3].map((u): Target => ({ k: 'bale', u, y: .82, v: 23, r: .4 })),
  ...[5, 5.9, 6.8].map((u, i): Target => ({ k: 'plate', u, y: 1.18, v: 27, r: [.19, .15, .11][i] })),
  ...[-7.2, -6.7, -6.2, -5.7, -5.2].map((u): Target => ({ k: 'can', u, y: .52, v: 19.5, r: .07 })),
];
/** Points for a hit d meters from the middle: ten rings on paper and on the straw faces, five for a plate or a can. */
export const points = (t: Target, d: number) => d > t.r ? 0 : t.k === 'paper' || t.k === 'bale' ? Math.max(1, 10 - Math.floor(d / t.r * 10)) : 5;
/** From the pad's meters to the map's and back. */
export const toMap = (s: Pad, u: number, v: number): [number, number] => { const f = [Math.sin(s.yaw), Math.cos(s.yaw)]; return [s.x + f[0] * v - f[1] * u, s.z + f[1] * v + f[0] * u]; };
export const toPad = (s: Pad, x: number, z: number): [number, number] => { const f = [Math.sin(s.yaw), Math.cos(s.yaw)], a = x - s.x, b = z - s.z; return [-a * f[1] + b * f[0], a * f[0] + b * f[1]]; };
/** Whether a shot this way goes into the bank: within about 35 degrees of straight ahead, and neither at the sky nor at one's feet. */
export const safe = (s: Pad, d: V3) => { const l = Math.hypot(d[0], d[2]) || 1e-9; return (d[0] * Math.sin(s.yaw) + d[2] * Math.cos(s.yaw)) / l > .82 && d[1] > -.35 && d[1] < .22; };
/** The way to shoot from a so that it comes down on b. The sights allow for the fall. */
export function lead(a: V3, b: V3, v: number): V3 { const x = b[0] - a[0], z = b[2] - a[2], L = Math.hypot(x, z) || 1e-9; let y = b[1] - a[1]; for (let i = 0; i < 4; i++) { const t = Math.hypot(L, y) / v; y = b[1] - a[1] + FALL * t * t / 2; } const l = Math.hypot(L, y); return [x / l, y / l, z / l]; }
export interface Shot { p: V3; d: V3; }
/** Moves a shot by dt. Returns what it struck and where, or null while it flies. ground: height of the land. up: which targets still stand. */
export function fly(s: Pad, q: Shot, dt: number, ground: (x: number, z: number) => number, up: (i: number) => boolean): { at: V3; i: number; off: number } | null {
  const [x, y, z] = q.p, n: V3 = [x + q.d[0] * dt, y + q.d[1] * dt - FALL * dt * dt / 2, z + q.d[2] * dt]; q.d[1] -= FALL * dt; const [, v0] = toPad(s, x, z), [, v1] = toPad(s, n[0], n[2]); let b: { at: V3; i: number; off: number; k: number } | null = null;
  TARGETS.forEach((t, i) => { if (!up(i) || t.v < v0 || t.v > v1) return; const k = (t.v - v0) / (v1 - v0 || 1), at: V3 = [x + (n[0] - x) * k, y + (n[1] - y) * k, z + (n[2] - z) * k], [u] = toPad(s, at[0], at[2]), [tx, tz] = toMap(s, t.u, t.v), off = Math.hypot(u - t.u, at[1] - ground(tx, tz) - t.y); if (off <= t.r && (!b || k < b.k)) b = { at, i, off, k }; });
  if (b) return b; const L = Math.hypot(n[0] - x, n[2] - z), m = Math.max(1, Math.ceil(L / .5)); for (let i = 1; i <= m; i++) { const k = i / m, X = x + (n[0] - x) * k, Y = y + (n[1] - y) * k, Z = z + (n[2] - z) * k; if (Y <= ground(X, Z)) return { at: [X, ground(X, Z), Z], i: -1, off: 0 }; }
  q.p = n; return null;
}
