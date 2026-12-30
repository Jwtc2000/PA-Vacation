/** The real windows of a store's room in its own directions (Plan.views). Apart from build.ts, so tests can read them without drawing. */
import { frame, toLocal, type Plan } from './plans';
/** In the wall that looks r (0 toward the door, 1 right, 2 away from it, 3 left), from a to b along it, open between two heights. */
export interface View { r: 0 | 1 | 2 | 3; a: number; b: number; lo: number; hi: number; /** A way out, not a window. */ open?: true }
export function viewsOf(p: Plan): View[] {
  const f = frame(p); return [...(p.views ?? []), ...(p.outs ?? []).map(o => ({ ...o, lo: 0, open: true as const }))].map(({ wall: [ax, az, bx, bz], s, e, lo, hi, ...o }) => { const L = Math.hypot(bx - ax, bz - az), P = (t: number) => toLocal(f, ax + (bx - ax) * t / L, az + (bz - az) * t / L), [u0, v0] = P(s), [u1, v1] = P(e), side = Math.abs(u1 - u0) < Math.abs(v1 - v0);
    let a = side ? Math.min(v0, v1) : Math.min(u0, u1), b = side ? Math.max(v0, v1) : Math.max(u0, u1); if ('open' in o) { a = Math.max(a, side ? 0 : -p.left); b = Math.min(b, side ? p.deep : p.right); } // a way out that runs into a corner stops where the room does
    return { r: side ? (u0 < 0 ? 1 : 3) : v0 < p.deep / 2 ? 2 : 0, a, b, lo, hi, ...o }; });
}
