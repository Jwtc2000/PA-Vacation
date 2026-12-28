/** A front door for the few hundred houses whose way in the map data does not know, or puts where no door fits: on the wall that looks at the nearest street with nothing standing right in front of it. */
import { doorOf } from '../porch';
import { areaOf, inPoly, pts, type BData, type ChunkData } from '../../../world/types';

/** Metres from a place to the nearest street or lane of these. */
const road = (x: number, z: number, R: NonNullable<ChunkData['r']>) => { let m = 60; for (const r of R) if (r.k !== 'C') for (let i = 0; i + 3 < r.p.length; i += 2) { const dx = r.p[i + 2] - r.p[i], dz = r.p[i + 3] - r.p[i + 1], t = Math.min(1, Math.max(0, ((x - r.p[i]) * dx + (z - r.p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - r.p[i] - dx * t, z - r.p[i + 1] - dz * t)); } return m; };
export function entries(d: ChunkData) {
  for (const b of d.b ?? []) {
    if (b.s !== 'house' || b.bg || doorOf(b)) continue; const q = pts(b.p), s = areaOf(b.p) > 0 ? 1 : -1, near = (d.b ?? []).filter(o => o !== b && Math.abs(o.p[0] - b.p[0]) + Math.abs(o.p[1] - b.p[1]) < 60), had = b.en; let best = 1e9, en: NonNullable<BData['en']>[number] | null = null;
    q.forEach(([ax, az], i) => { const [bx, bz] = q[(i + 1) % q.length], L = Math.hypot(bx - ax, bz - az); if (L < 4) return; const nx = (bz - az) / L * s, nz = -(bx - ax) / L * s, x = (ax + bx) / 2, z = (az + bz) / 2, shut = [1, 2.4].some(e => inPoly(x + nx * e, z + nz * e, b.p) || near.some(o => inPoly(x + nx * e, z + nz * e, o.p))), v = road(x + nx * 6, z + nz * 6, d.r ?? []) + (shut ? 100 : 0) - Math.min(L, 9) * .2; if (v < best) { best = v; en = [x, z, nx, nz, 1]; } });
    if (en) { b.en = [en, ...(had ?? []).map((e): typeof e => [e[0], e[1], e[2], e[3], 0])]; if (!doorOf(b)) b.en = had; }
  }
}
