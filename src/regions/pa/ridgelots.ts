/** The lots along the road up to Hurricane Ridge: painted stalls with cars in some of them, and benches, picnic tables and bins looking out over the view.
 *  Where the lots are comes from OpenStreetMap (roads_wide.json "a"). The stalls and the furniture are placed by rule along each lot's outer edge, not surveyed. */
import type { ChunkData } from '../../world/types';
import { atHill } from './events/hill';
const WIDE = 2.65, DEEP = 5, /** Nothing stands closer than this to a road's centre line. */ CLEAR = 4.7, CH = 128;
export interface Stall { x: number; z: number; /** Heading of a car parked nose first. */ rot: number; car: boolean }
export interface Lots { stalls: Stall[]; /** The painted lines: middle and heading. Neighbors share one. */ lines: [number, number, number][]; props: [string, number, number, number][] }
const h = (a: number, b: number) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const inside = (x: number, z: number, p: number[]) => { let r = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) r = !r; return r; };
/** Distance to a line, and the way to its nearest point. */
function reach(x: number, z: number, p: number[]) { let d = 1e9, dx = 0, dz = 0; for (let i = 0; i + 3 < p.length; i += 2) { const ux = p[i + 2] - p[i], uz = p[i + 3] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * ux + (z - p[i + 1]) * uz) / (ux * ux + uz * uz || 1))), ex = p[i] + ux * t - x, ez = p[i + 1] + uz * t - z, l = Math.hypot(ex, ez); if (l < d) { d = l; dx = ex; dz = ez; } } return { d, dx, dz }; }
/** `at`: ground height. A bench only stands where the ground behind the lot is about level. */
export function layLots(lots: number[][], roads: number[][], at: (x: number, z: number) => number): Lots {
  const stalls: Stall[] = [], lines: Lots['lines'] = [], props: Lots['props'] = [];
  lots.forEach((q, n) => {
    const X0 = Math.min(...q.filter((_, i) => i % 2 === 0)) - 40, X1 = Math.max(...q.filter((_, i) => i % 2 === 0)) + 40, Z0 = Math.min(...q.filter((_, i) => i % 2)) - 40, Z1 = Math.max(...q.filter((_, i) => i % 2)) + 40;
    const near = roads.flatMap(r => { const o: number[][] = []; for (let i = 0; i + 3 < r.length; i += 2) if (Math.max(r[i], r[i + 2]) > X0 && Math.min(r[i], r[i + 2]) < X1 && Math.max(r[i + 1], r[i + 3]) > Z0 && Math.min(r[i + 1], r[i + 3]) < Z1) o.push(r.slice(i, i + 4)); return o; }); // only the pieces of road close by
    const road = (x: number, z: number) => { let b = { d: 1e9, dx: 0, dz: 0 }; for (const r of near) { const c = reach(x, z, r); if (c.d < b.d) b = c; } return b; };
    const mine: Stall[] = []; let since = 9;
    for (let i = 0; i < q.length; i += 2) {
      const [ax, az] = [q[i], q[i + 1]], j = (i + 2) % q.length, L = Math.hypot(q[j] - ax, q[j + 1] - az); if (L < 1) continue; const ux = (q[j] - ax) / L, uz = (q[j + 1] - az) / L; let nx = -uz, nz = ux; if (inside((ax + q[j]) / 2 + nx * .2, (az + q[j + 1]) / 2 + nz * .2, q)) { nx = -nx; nz = -nz; } // out of the lot
      for (let s = .3; s < L; s += .3) {
        const ex = ax + ux * s, ez = az + uz * s, x = ex - nx * (DEEP / 2 + .25), z = ez - nz * (DEEP / 2 + .25), r = road(ex, ez); if (r.dx * nx + r.dz * nz > -.5 * r.d) continue; // only edges that face away from the road
        const w = WIDE / 2 - .1, c = [[w, 1], [-w, 1], [w, -1], [-w, -1]].map(([o, f]) => [x + ux * o + nx * f * DEEP / 2, z + uz * o + nz * f * DEEP / 2]);
        if (!c.every(([X, Z]) => inside(X, Z, q) && road(X, Z).d > CLEAR) || mine.some(m => Math.hypot(m.x - x, m.z - z) < WIDE - .02 || (Math.hypot(m.x - x, m.z - z) < DEEP && Math.abs(Math.sin(m.rot) * nx + Math.cos(m.rot) * nz) < .9))) continue;
        const k = h(x | 0, z | 0); mine.push({ x, z, rot: Math.atan2(nx, nz), car: k < .34 }); s += WIDE - .31;
        if (++since > 8) { const o = 2.4, X = ex + nx * o, Z = ez + nz * o, y = at(ex, ez), level = [[1.2, 0], [-1.2, 0], [0, 1], [0, -1]].every(([a, b]) => Math.abs(at(X + ux * a + nx * b, Z + uz * a + nz * b) - y) < .45); if (level && road(X, Z).d > CLEAR + 2) { props.push([['bench', 'picnic', 'bench', 'bin'][(props.length + n) % 4], X, Z, Math.atan2(nx, nz)]); since = 0; } }
      }
    }
    stalls.push(...mine); const from = lines.length;
    for (const m of mine) for (const o of [-WIDE / 2, WIDE / 2]) { const x = m.x + Math.cos(m.rot) * o, z = m.z - Math.sin(m.rot) * o, k = lines.findIndex((l, i) => i >= from && Math.hypot(l[0] - x, l[1] - z) < 1.3); if (k < 0) lines.push([x, z, m.rot]); else { const l = lines[k]; lines[k] = [(l[0] + x) / 2, (l[1] + z) / 2, Math.atan2(Math.sin(l[2]) + Math.sin(m.rot), Math.cos(l[2]) + Math.cos(m.rot))]; } } // round a bend the stalls fan out: one line halfway instead of two that cross
  });
  // the sledding hill begins at one lot: no car or bench stands in its way
  return { stalls: stalls.map(s => s.car && atHill(s.x, s.z) ? { ...s, car: false } : s), lines, props: props.filter(p => !atHill(p[1], p[2])) };
}
/** What one chunk of open country shows of them. */
export function lotsIn(l: Lots, cx: number, cz: number): Pick<ChunkData, 'l' | 'v' | 'p'> {
  const x0 = cx * CH, z0 = cz * CH, own = (x: number, z: number, m = 0) => x >= x0 - m && z >= z0 - m && x < x0 + CH + m && z < z0 + CH + m;
  return { l: l.lines.filter(s => own(s[0], s[1], 4)).map(([x, z, t]) => [x + Math.cos(t) * WIDE / 2, z - Math.sin(t) * WIDE / 2, t, 0]), v: l.stalls.filter(s => s.car && own(s.x, s.z)).map(s => [s.x, s.z, s.rot + (h(s.z | 0, s.x | 0) > .8 ? Math.PI : 0), 1]), p: l.props.filter(p => own(p[1], p[2])) };
}
