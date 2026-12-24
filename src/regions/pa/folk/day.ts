/** Where each local is at any moment. It follows from the clock alone, so everybody online sees the same person in the same place, and nobody has to be kept track of while they are far away. */
import type { NavGraph } from '../../../vehicles/vehicles';
import { CAST, type Local, type Pose, type Stop } from './cast';
import { measure, walk, type P2, type Way } from './path';
import { PLACES, type Place } from './spots';

/** Metres a second on foot and at a run. */
export const WALK = 1.35, JOG = 2.9;
/** The longest anybody walks, in seconds; for more than that they get a lift, and are nowhere to be seen for RIDE seconds. */
export const FAR = 1500, RIDE = 420;
export const plan = (p: Local, day: number): Stop[] => ((day % 7) + 7) % 7 < 5 ? p.wk : p.we;
/** What they are at now: the stop, the one before it, and how many hours ago they set off. Before the first stop of a day they are still at the last one of the day before. */
export function now(p: Local, day: number, hour: number): { s: Stop; from: Stop; ago: number } {
  const L = plan(p, day), Y = plan(p, day - 1); let i = -1; while (i + 1 < L.length && L[i + 1][0] <= hour) i++;
  return i < 0 ? { s: Y[Y.length - 1], from: Y[Y.length - 2], ago: hour + 24 - Y[Y.length - 1][0] } : { s: L[i], from: i ? L[i - 1] : Y[Y.length - 1], ago: hour - L[i][0] };
}
const placeOf = (s: Stop): Place | undefined => s[1] === 'home' || s[1] === 'away' ? undefined : PLACES[s[1]];
/** Where a stop is spent. */
export function spotOf(p: Local, s: Stop): P2 { const q = placeOf(s); if (!q) return [p.home[0], p.home[1]]; return s[3] === 'in' ? q.door ?? q.at[0] : s[3] === 'sit' ? q.seat![s[2]] : q.at[s[2]]; }
/** Which way they look there. A bench has its own way. */
export function faceOf(p: Local, s: Stop): number { const q = placeOf(s), [x, z] = spotOf(p, s); return q?.look ? Math.atan2(q.look[0] - x, q.look[1] - z) : 0; }
/** The walk to a stop from the one before. A few steps within the same place go straight there. */
export function legOf(g: NavGraph, p: Local, from: Stop, to: Stop): Way | null {
  const a = spotOf(p, from), b = spotOf(p, to); return from[1] === to[1] && Math.hypot(a[0] - b[0], a[1] - b[1]) < 30 ? measure([a, b]) : walk(g, a, b, placeOf(from)?.via, placeOf(to)?.via);
}
export const speed = (s: Stop) => s[5] ? JOG : WALK;
export interface State { s: Stop; from: Stop; /** How they pass the time once there. */ pose: Pose; /** Out of sight: indoors, or in somebody's car. */ gone: boolean; /** Metres of the way still to be walked, and the way. */ way?: Way; at: number }
/** The whole answer. `way` finds the walk to the stop (it is kept by locals.ts), and rate is how many hours go by in an hour: 1 on the real clock, 60 when the town's day is made to fly. */
export function state(p: Local, day: number, hour: number, way: (from: Stop, to: Stop) => Way | null | undefined, rate = 1): State {
  const { s, from, ago } = now(p, day, hour), t = ago * 3600 / rate, home = s[1] === 'home' && from[1] === 'home', there: State = { s, from, pose: s[3], gone: s[3] === 'in', at: 0 };
  if (home || from[1] === 'away' || s[1] === 'away' || t > Math.max(FAR, RIDE)) return there; const w = way(from, s); if (!w) return there; const need = w.l / speed(s), most = rate > 1 ? 45 : FAR;
  if (need > most) return t < RIDE / (rate > 1 ? 20 : 1) ? { ...there, gone: true } : there; return t >= need ? there : { ...there, gone: false, way: w, at: t * speed(s) };
}
export const placeName = (p: Local, s: Stop) => s[1] === 'home' ? `a house on ${p.home[2]}` : s[1] === 'away' ? 'out of town' : PLACES[s[1]].n;
export { CAST };
