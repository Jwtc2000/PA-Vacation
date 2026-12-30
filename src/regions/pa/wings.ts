/** Houses with parts of different heights: a low garage beside two storeys, an upstairs over half the house. tools/pa/make_roofs.py gives such a wing its own eave (the eighth
 *  number in BData.r.r); the outline's walls stop at the lowest eave, and these are the pieces of wall that go higher. */
import type { BData } from '../../world/types';
import type { Geo } from '../../world/geo';
import { GLASS, layer, PLAIN } from '../../world/spec';
import { known } from './facades';
import { BARN, rise as riseOf } from './oddroofs';
const PLASTER = PLAIN + layer('plaster');

/** A piece of wall: its ends, the way out, the edge of the outline it lies on (or -1 for one that rises out of a lower roof), and how high it goes above b.g. */
export interface Rise { ax: number; az: number; bx: number; bz: number; nx: number; nz: number; edge: number; hi: number }
/** Eave of a wing above b.g. */
export const eaveOf = (b: BData, r: number[]) => Math.max(b.e, r[7] ?? b.e);
/** How high above b.g the wall goes that has the front door in it. b.e is the lowest eave of the house, often that of a lean-to at the back. */
export function doorEave(b: BData): number {
  const e = b.en?.find(q => q[4]) ?? b.en?.[0]; if (!e || b.r.t !== 'g') return b.e; const x = e[0] - e[2] * .5, z = e[1] - e[3] * .5;
  return b.r.r.reduce((m, r) => { const c = Math.cos(r[4]), s = Math.sin(r[4]), dx = x - r[0], dz = z - r[1]; return Math.abs(dx * c + dz * s) <= r[2] / 2 + .05 && Math.abs(dz * c - dx * s) <= r[3] / 2 + .05 ? Math.max(m, eaveOf(b, r)) : m; }, b.e);
}
const NEAR = .5, MIN = .25;
/** What is left of the pieces after one is taken out. */
const less = (l: [number, number][], a: number, b: number) => l.flatMap(([p, q]): [number, number][] => b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter((r): r is [number, number] => r[1] - r[0] > .05));

export function rises(b: BData): { out: Rise[]; whole: Set<number> } {
  const out: Rise[] = [], whole = new Set<number>(); if (b.r.t !== 'g') return { out, whole };
  const n = b.p.length / 2, A = b.p.reduce((s, _, i) => i % 2 ? s : s + b.p[i] * b.p[(i + 3) % b.p.length] - b.p[(i + 2) % b.p.length] * b.p[i + 1], 0), g = A > 0 ? 1 : -1;
  const E = Array.from({ length: n }, (_, i) => { const ax = b.p[i * 2], az = b.p[i * 2 + 1], j = (i + 1) % n, bx = b.p[j * 2], bz = b.p[j * 2 + 1], L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L; return { ax, az, L, ux, uz, nx: uz * g, nz: -ux * g, cut: [] as [number, number, number][], door: !!b.en?.some(e => Math.abs((e[0] - ax) * uz - (e[1] - az) * ux) < .4 && (e[0] - ax) * ux + (e[1] - az) * uz > 0 && (e[0] - ax) * ux + (e[1] - az) * uz < L) }; });
  const high = b.r.r.filter(r => eaveOf(b, r) > b.e + MIN).sort((p, q) => eaveOf(b, q) - eaveOf(b, p)), free: { r: number[]; ax: number; az: number; ux: number; uz: number; nx: number; nz: number; l: [number, number][] }[] = [];
  for (const r of high) for (const [s, along] of [[1, 0], [-1, 0], [1, 1], [-1, 1]]) {
    const [cx, cz, w, l, a] = r, ux = Math.cos(a), uz = Math.sin(a), vx = -uz, vz = ux, H = along ? l : w, D = along ? w : l, dx = along ? vx : ux, dz = along ? vz : uz, nx = (along ? ux : vx) * s, nz = (along ? uz : vz) * s, ax = cx + nx * D / 2 - dx * H / 2, az = cz + nz * D / 2 - dz * H / 2; let left: [number, number][] = [[0, H]];
    for (const e of E) {      // where it lies on the outline, the wall there goes up instead
      if (e.nx * nx + e.nz * nz < .985) continue; const off = (t: number) => (ax + dx * t - e.ax) * e.nx + (az + dz * t - e.az) * e.nz, k = e.ux * dx + e.uz * dz, t0 = (e.ax - ax) * dx + (e.az - az) * dz, t1 = t0 + e.L * k; let p = Math.max(0, Math.min(t0, t1)), q = Math.min(H, Math.max(t0, t1));
      if (q - p < .3 || Math.abs(off((p + q) / 2)) > NEAR) continue; let s0 = (p - t0) / k, s1 = (q - t0) / k; if (s0 > s1) [s0, s1] = [s1, s0]; if (s0 < NEAR) s0 = 0; if (s1 > e.L - NEAR) s1 = e.L;
      if (e.door && (s0 > 0 || s1 < e.L)) continue; e.cut.push([s0, s1, eaveOf(b, r)]); left = less(left, p < NEAR ? 0 : p, q > H - NEAR ? H : q);
    }
    free.push({ r, ax, az, ux: dx, uz: dz, nx, nz, l: left });
  }
  E.forEach((e, i) => {
    if (!e.cut.length) return; whole.add(i); let left: [number, number][] = [[0, e.L]]; const put = (p: number, q: number, hi: number) => out.push({ ax: e.ax + e.ux * p, az: e.az + e.uz * p, bx: e.ax + e.ux * q, bz: e.az + e.uz * q, nx: e.nx, nz: e.nz, edge: i, hi });
    for (const [p, q, hi] of e.cut) { for (const [a, c] of left) if (Math.min(q, c) - Math.max(p, a) > .05) put(Math.max(p, a), Math.min(q, c), hi); left = less(left, p, q); } for (const [p, q] of left) put(p, q, b.e);
  });
  for (const f of free) for (const [p, q] of f.l) if (q - p > .2) out.push({ ax: f.ax + f.ux * p, az: f.az + f.uz * p, bx: f.ax + f.ux * q, bz: f.az + f.uz * q, nx: f.nx, nz: f.nz, edge: -1, hi: eaveOf(b, f.r) });
  return { out, whole };
}

/** How high above b.g the roof stands over a place, leaving one wing out; -9 where there is none. */
export function roofAt(b: BData, x: number, z: number, but?: number[]) {
  let y = -9; if (b.r.t === 'g') for (const r of b.r.r) if (r !== but) { const [cx, cz, w, l, a, rh] = r, c = Math.cos(a), s = Math.sin(a), u = (x - cx) * c + (z - cz) * s, v = -(x - cx) * s + (z - cz) * c; if (Math.abs(u) > w / 2 + .05 || Math.abs(v) > l / 2 + .05) continue; const e = eaveOf(b, r); y = Math.max(y, e + (rh - e) * riseOf(r, u, v)); } return y;
}
/** Two parts of a roof can end over the same wall. From where to where (0 its ridge, 1 its eave) the roof edge at the end of one stands clear of the others: no edge is drawn across another one's gable. s: which end, t: which slope; undefined where all of it is clear. */
export function gableClear(b: BData, r: number[], s: number, t: number): [number, number] | undefined {
  if (b.r.t !== 'g' || b.r.r.length < 2) return; const N = 24, [cx, cz, w, l, a, rh] = r, c = Math.cos(a), k = Math.sin(a), e = eaveOf(b, r), u = s * (w / 2 - .15); let p = -1, q = -1;
  for (let i = 0; i <= N; i++) { const f = i / N * .99, v = t * f * l / 2; if (roofAt(b, cx + c * u - k * v, cz + k * u + c * v, r) >= e + (rh - e) * (1 - f) + .03) continue; if (p < 0) p = i; q = i; }
  return p < 0 ? [0, 0] : p === 0 && q === N ? undefined : [p / N, q / N];
}
/** Attic windows in the gable ends: one, or two side by side where the gable is wide, none where another part of the roof covers the place. */
export function attic(b: BData, r: number[], g: Geo, seed: number) {
  const [cx, cz, w, l, a, rh, hip] = r, e = eaveOf(b, r), rise = rh - e; if (hip && hip !== BARN || rise < 1.55 || l < 4.5) return;
  const ux = Math.cos(a), uz = Math.sin(a), vx = -uz, vz = ux, tall = Math.min(1.25, rise * .42), sill = e + Math.min(.55, rise * .16), room = l * (1 - (sill + tall - e) / rise), two = room > 3 && seed > .3, W = two ? .85 : Math.min(1.1, room - .5); if (W < .5) return;
  for (const s of [1, -1]) for (const o of two ? [-.75, .75] : [0]) {
    const X = cx + ux * s * (w / 2) + vx * o, Z = cz + uz * s * (w / 2) + vz * o, over = (k: number) => roofAt(b, X + ux * s * k, Z + uz * s * k, r) > sill - .15; if (over(.1) || over(.6)) continue;
    if (known(b, X, Z, ux * s, uz * s)) continue; const y = b.g + sill, q = (t: number, out: number): [number, number] => [X + vx * t * W / 2 + ux * s * out, Z + vz * t * W / 2 + uz * s * out], [px, pz] = q(-1, .05), [qx, qz] = q(1, .05);
    g.set(PLASTER, [232, 229, 220]); g.box(X, y - .1, Z, W + .22, tall + .2, .08, vx, vz, true); g.set(GLASS, [54, 60, 64], W, tall, 1.7); g.wall(px, pz, qx, qz, y, y + tall, ux * s, uz * s, y); g.set(PLASTER, [232, 229, 220]); g.box(X, y + tall / 2 - .025, Z, W, .05, .13, vx, vz, true);
  }
}
