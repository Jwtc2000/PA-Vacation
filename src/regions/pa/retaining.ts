/** The concrete retaining walls of Port Angeles (world.json `rw`, written by tools/pa/make_retaining.py from the lidar survey). The 2 m ground grid can only make a grass bank of one:
 *  so the ground is held level on both sides of it, for everything that asks how high the ground is, and the near ground mesh is drawn together to a sharp edge behind the wall. */
import type { Col, Geo, V3 } from '../../world/geo';
import { PLAIN, layer } from '../../world/spec';

/** 1 with a pipe railing on top, then x, z, the height at its foot and at its top for every point. The high ground is to the right as one walks along. */
export type WallData = [number, ...number[]];
const THICK = .3, CAP = .12, REACH = 4.5, FLAT = 2, CELL = 16, END = 1;          // metres; the ground gives way to a bank from END before a wall's end, so that the wall's end stands in it; level up to FLAT from the wall, the ground's own height from REACH on
interface Seg { ax: number; az: number; ux: number; uz: number; L: number; lo: [number, number]; hi: [number, number]; first: boolean; last: boolean; /** Directions of the pieces before and after. */ was?: Seg; next?: Seg; rail: boolean }
interface Hit { q: Seg; t: number; s: number; d: number; over: number }

export class Walls {
  readonly segs: Seg[] = [];
  private cells = new Map<number, Seg[]>();
  constructor(rw: WallData[]) {
    for (const [f, ...p] of rw) {
      let was: Seg | undefined;
      for (let i = 0; i + 7 < p.length; i += 4) {
        const L = Math.hypot(p[i + 4] - p[i], p[i + 5] - p[i + 1]); if (L < .05) continue;
        const q: Seg = { ax: p[i], az: p[i + 1], ux: (p[i + 4] - p[i]) / L, uz: (p[i + 5] - p[i + 1]) / L, L, lo: [p[i + 2], p[i + 6]], hi: [p[i + 3], p[i + 7]], first: !was, last: false, was, rail: f === 1 }; if (was) was.next = q; was = q; this.segs.push(q);
        const c = (v: number) => Math.floor(v / CELL), x = [p[i], p[i + 4]], z = [p[i + 1], p[i + 5]];
        for (let u = c(Math.min(...x) - REACH); u <= c(Math.max(...x) + REACH); u++) for (let v = c(Math.min(...z) - REACH); v <= c(Math.max(...z) + REACH); v++) { const k = this.key(u, v); (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push(q); }
      }
      if (was) was.last = true;
    }
  }
  private key(u: number, v: number) { return (u + 4096) * 8192 + v + 4096; }
  /** The nearest wall within reach: how far along the piece, how far to its high side (negative on the low side), and how far past the level ground beside it. */
  find(x: number, z: number): Hit | null {
    const l = this.cells.get(this.key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!l) return null; let b: Hit | null = null;
    for (const q of l) {
      const dx = x - q.ax, dz = z - q.az, a = dx * q.ux + dz * q.uz, t = Math.min(q.L, Math.max(0, a)), d = Math.hypot(dx - q.ux * t, dz - q.uz * t); if (d > REACH || b && d >= b.d) continue;
      const over = Math.max(0, q.first ? END - a : 0, q.last ? a - q.L + END : 0); let nx = -q.uz, nz = q.ux; const o = a < 0 ? q.was : a > q.L ? q.next : undefined; if (o) { nx -= o.uz; nz += o.ux; }          // at a corner, the side of both pieces
      const side = (dx - q.ux * t) * nx + (dz - q.uz * t) * nz; b = { q, t: t / q.L, s: q.first && a < 0 || q.last && a > q.L ? dx * -q.uz + dz * q.ux : side < 0 ? -d : d, d, over };
    }
    return b;
  }
  /** The height of the ground at a place where the grid says y. */
  at(x: number, z: number, y: number) {
    const h = this.find(x, z); if (!h || h.over > 1.2) return y; const { q, t, s } = h, e = s > THICK / 2 ? q.hi : q.lo, k = Math.min(1, Math.max(0, (h.d - FLAT) / (REACH - FLAT)));
    return y + (e[0] + (e[1] - e[0]) * t - y) * (1 - k) * (1 - h.over / 1.2);
  }
  /** Where a corner of the near ground mesh goes, whose cells are `cell` metres wide: those next to a wall move up to it. `from` is a place on the same side, clear of the wall, that slopes as the ground there does. */
  draw(x: number, z: number, cell: number): { x: number; z: number; from: [number, number] } | null {
    const h = this.find(x, z); if (!h || h.over || h.d > 3.2) return null; const { q, s } = h, nx = -q.uz, nz = q.ux, high = s > THICK / 2, out = (high ? 3.8 : -3.8) - s, from: [number, number] = [x + nx * out, z + nz * out];
    const ax = Math.abs(nx), az = Math.abs(nz), a = q.was || q.next ? cell * 1.05 : cell; if (Math.abs(s) > a * Math.max(ax, az, Math.abs(nx - nz) * .99)) return { x, z, from };
    const px = q.ax + q.ux * h.t * q.L, pz = q.az + q.uz * h.t * q.L, to = high ? THICK * .8 : 0; return { x: px + nx * to, z: pz + nz * to, from };
  }
  /** The walls themselves, those pieces whose middle is `mine`. */
  build(g: Geo, col: Col | null, mine: (x: number, z: number) => boolean, near: boolean) {
    const P = PLAIN + layer('concrete'), M = PLAIN + layer('metal');
    for (const q of this.segs) {
      if (!mine(q.ax + q.ux * q.L / 2, q.az + q.uz * q.L / 2)) continue; const { L, ux, uz } = q, nx = -uz, nz = ux;
      const miter = (o?: Seg) => { if (!o) return [nx, nz]; const mx = nx - o.uz, mz = nz + o.ux, d = Math.max(.6, mx * nx + mz * nz); return [mx / d, mz / d]; }, m0 = miter(q.was), m1 = miter(q.next);          // pieces meet along the corner's middle
      const at = (e: 0 | 1, o: number, y: number): V3 => { const m = e ? m1 : m0; return [q.ax + ux * L * e + m[0] * o, y, q.az + uz * L * e + m[1] * o]; }, foot = (e: 0 | 1) => q.lo[e] - .6, top = (e: 0 | 1) => q.hi[e] + CAP, h = (top(0) - foot(0) + top(1) - foot(1)) / 2;
      g.set(P, [151, 148, 140]); const f = [at(1, 0, foot(1)), at(0, 0, foot(0)), at(0, 0, top(0)), at(1, 0, top(1))] as const; g.quad(...f, [-nx, 0, -nz], [0, 0, L, 0, L, h, 0, h]); col?.quad(...f);
      g.set(P, [176, 173, 164]); const c = [at(1, 0, top(1)), at(0, 0, top(0)), at(0, THICK, top(0)), at(1, THICK, top(1))] as const; g.quad(...c, [0, 1, 0], [0, 0, L, 0, L, THICK, 0, THICK]); col?.quad(...c);
      const k = [at(0, THICK, foot(0)), at(1, THICK, foot(1)), at(1, THICK, top(1)), at(0, THICK, top(0))] as const; g.quad(...k, [nx, 0, nz], [0, 0, L, 0, L, h, 0, h]); col?.quad(...k);
      for (const e of [0, 1] as const) if (e ? q.last : q.first) { const a = e ? at(1, THICK, foot(1)) : at(0, 0, foot(0)), b = e ? at(1, 0, foot(1)) : at(0, THICK, foot(0)); g.quad(a, b, [b[0], top(e), b[2]], [a[0], top(e), a[2]], e ? [ux, 0, uz] : [-ux, 0, -uz], [0, 0, THICK, 0, THICK, h, 0, h]); col?.quad(a, b, [b[0], top(e), b[2]], [a[0], top(e), a[2]]); }
      if (!q.rail) continue; const mid = THICK / 2; g.set(M, [92, 96, 98]);
      for (const y of [.5, .98]) g.beam(at(0, mid, top(0) + y), at(1, mid, top(1) + y), .05);
      const n = Math.max(1, Math.round(L / 2)); if (near) for (let i = q.first ? 0 : 1; i <= n; i++) { const a = at(0, mid, top(0)), b = at(1, mid, top(1)), t = i / n; g.box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - .02, a[2] + (b[2] - a[2]) * t, .05, 1, .05, ux, uz); }
      col?.quad(at(0, mid, top(0)), at(1, mid, top(1)), at(1, mid, top(1) + 1), at(0, mid, top(0) + 1));
    }
  }
}
