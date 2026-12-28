/** Where a street runs on narrower than it was, its edges draw in over a stretch instead of stepping in at a point.
 *  `tp` on a piece of street says how wide the street before its first point and after its last one is (0: no wider): tools/pa/taper_roads.py. */
export interface Tapered { w: number; p: number[]; tp?: [number, number] }
/** The longest stretch an edge draws in over, in metres, and the share of a short piece it may take. */
export const TAPER = 36, SHARE = .6;
const lengths = (p: number[]) => { const l = [0]; for (let i = 2; i < p.length; i += 2) l.push(l[l.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); return l; };
/** How wide a piece is s metres from its first point. */
export function widthAt(r: Tapered, s: number, long: number) {
  if (!r.tp) return r.w; const t = Math.min(TAPER, long * SHARE) || 1, ease = (d: number) => { const u = Math.max(0, 1 - d / t); return u * u * (3 - 2 * u); };
  return r.w + Math.max(0, r.tp[0] - r.w) * ease(s) + Math.max(0, r.tp[1] - r.w) * ease(long - s);
}
/** The outline of each widened end, as flat lists of x, z to fill: `more` is added to the width all along. */
export function flares(r: Tapered, more = 0): number[][] {
  if (!r.tp || (r.tp[0] <= r.w && r.tp[1] <= r.w)) return []; const l = lengths(r.p), long = l[l.length - 1]; if (long < 1) return []; const t = Math.min(TAPER, long * SHARE), out: number[][] = [];
  const at = (s: number) => { let i = 0; while (i < l.length - 2 && l[i + 1] < s) i++; const d = l[i + 1] - l[i] || 1, f = (s - l[i]) / d, ux = (r.p[i * 2 + 2] - r.p[i * 2]) / d, uz = (r.p[i * 2 + 3] - r.p[i * 2 + 1]) / d; return [r.p[i * 2] + ux * d * f, r.p[i * 2 + 1] + uz * d * f, ux, uz]; };
  for (const end of [0, 1]) { if (r.tp[end] <= r.w) continue; const L: number[] = [], R: number[] = [], n = Math.max(4, Math.ceil(t / 3));
    for (let k = 0; k <= n; k++) { const s = end ? long - t * k / n : t * k / n, [x, z, ux, uz] = at(s), h = (widthAt(r, s, long) + more) / 2; L.push(x + uz * h, z - ux * h); R.unshift(x - uz * h, z + ux * h); }
    for (let k = 0; k < R.length; k += 2) L.push(R[k], R[k + 1]); out.push(L); }
  return out;
}
