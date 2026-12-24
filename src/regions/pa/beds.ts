/** The curbs round lawns and planting beds inside parking lots (tools/pa/make_beds.py), drawn like the street curbs: not solid, so cars bump over them. */
import type { Geo } from '../../world/geo';
import { PLAIN, layer } from '../../world/spec';

type V3 = [number, number, number]; export const HIGH = .14, WIDE = .16;
/** One line per curb; `mine` says whether a spot belongs to the chunk being built, so a curb across an edge is drawn once. */
export function bedCurbs(lines: number[][], g: Geo, at: (x: number, z: number) => number, mine: (x: number, z: number) => boolean) {
  g.set(PLAIN + layer('concrete'), [150, 147, 138]);
  for (const q of lines) for (let i = 0; i + 3 < q.length; i += 2) {
    const [ax, az, bx, bz] = q.slice(i, i + 4), L = Math.hypot(bx - ax, bz - az); if (L < .05) continue; const ux = (bx - ax) / L, uz = (bz - az) / L, n = Math.ceil(L / 3), s = L / n, w = WIDE / 2;
    for (let k = 0; k < n; k++) {
      const a = k * s - (k ? 0 : w), b = (k + 1) * s + (k < n - 1 ? 0 : w), x = ax + ux * (a + b) / 2, z = az + uz * (a + b) / 2; if (!mine(x, z)) continue;
      const ya = at(ax + ux * a, az + uz * a), yb = at(ax + ux * b, az + uz * b), p = (t: number, o: number, h: number): V3 => [ax + ux * t - uz * o, (t === a ? ya : yb) + h, az + uz * t + ux * o], l = b - a;
      g.quad(p(a, -w, HIGH), p(b, -w, HIGH), p(b, w, HIGH), p(a, w, HIGH), [0, 1, 0], [0, 0, l, 0, l, WIDE, 0, WIDE]); for (const o of [-w, w]) g.quad(p(a, o, -.1), p(b, o, -.1), p(b, o, HIGH), p(a, o, HIGH), [-uz * Math.sign(o), 0, ux * Math.sign(o)], [0, 0, l, 0, l, .2, 0, .2]);
    }
  }
}
