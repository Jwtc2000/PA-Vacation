/** The concrete retaining walls of Port Angeles (world.json `rw`, written by tools/pa/make_retaining.py from the lidar survey). The 2 m ground grid can only make a grass bank of one:
 *  so the ground is held level on both sides of it, for everything that asks how high the ground is, and the near ground mesh is made fine enough along it for the step to hide inside the wall. */
import type { Col, Geo, V3 } from '../../world/geo';
import { PLAIN, layer } from '../../world/spec';

/** What it is made of and more: 1 with a pipe railing on top, plus 2 field stone, 4 brick, 6 concrete blocks, 8 timbers (0 plain concrete), plus 16 a low one before a yard (tools/pa/garden_walls.py). Then x, z, the height at its foot and at its top for every point. The high ground is to the right as one walks along. */
export type WallData = [number, ...number[]];
const THICK = .42, STEP = .3 /* the ground steps up this far behind the wall's face: more than the reach of a fine triangle */, FINE = 10 /* pieces a 2 m cell of the mesh is cut into along each side */, CAP = .12, REACH = 5, FLAT = 3, CELL = 16, END = 1;          // metres; the ground gives way to a bank from END before a wall's end, so that the wall's end stands in it; level up to FLAT from the wall, the ground's own height from REACH on
/** What the walls are faced with: the picture, the colour of the face and of the top. */
const FACE: [Parameters<typeof layer>[0], V3, V3][] = [['concrete', [151, 148, 140], [176, 173, 164]], ['rubble', [118, 115, 104], [122, 122, 106]], ['brick', [140, 80, 64], [150, 98, 82]], ['stone', [128, 124, 114], [138, 135, 124]], ['planks', [112, 92, 70], [126, 106, 82]]];
/** Old concrete before a yard, dark with moss. */
const WORN: typeof FACE[0] = ['concrete', [138, 135, 123], [140, 139, 122]];
/** Beside a low wall the ground is held level this far, and is its own again from there on: sidewalks run close by. */
const NEAR = .9, FAR = 2.6;
interface Seg { /** Metres of level ground beside it, and where the ground is its own again. */ flat: number; far: number; face: number; ax: number; az: number; ux: number; uz: number; L: number; lo: [number, number]; hi: [number, number]; first: boolean; last: boolean; /** Directions of the pieces before and after. */ was?: Seg; next?: Seg; rail: boolean }
interface Ground { at(x: number, z: number): number; normal(x: number, z: number, o: number[]): number[] }
interface Mesh { pos: Float32Array; nor: Float32Array; idx: Uint32Array }
interface Hit { q: Seg; t: number; s: number; d: number; over: number }

export class Walls {
  readonly segs: Seg[] = [];
  private cells = new Map<number, Seg[]>();
  constructor(rw: WallData[]) {
    for (const [f, ...p] of rw) {
      let was: Seg | undefined;
      for (let i = 0; i + 7 < p.length; i += 4) {
        const L = Math.hypot(p[i + 4] - p[i], p[i + 5] - p[i + 1]); if (L < .05) continue;
        const q: Seg = { flat: f & 16 ? NEAR : FLAT, far: f & 16 ? FAR : REACH, face: f >> 1 & 7, ax: p[i], az: p[i + 1], ux: (p[i + 4] - p[i]) / L, uz: (p[i + 5] - p[i + 1]) / L, L, lo: [p[i + 2], p[i + 6]], hi: [p[i + 3], p[i + 7]], first: !was, last: false, was, rail: !!(f & 1) }; if (was) was.next = q; was = q; this.segs.push(q);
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
      const dx = x - q.ax, dz = z - q.az, a = dx * q.ux + dz * q.uz, t = Math.min(q.L, Math.max(0, a)), d = Math.hypot(dx - q.ux * t, dz - q.uz * t); if (d > q.far || b && d >= b.d) continue;
      const over = Math.max(0, q.first ? END - a : 0, q.last ? a - q.L + END : 0); let nx = -q.uz, nz = q.ux; const o = a < 0 ? q.was : a > q.L ? q.next : undefined; if (o) { nx -= o.uz; nz += o.ux; }          // at a corner, the side of both pieces
      const side = (dx - q.ux * t) * nx + (dz - q.uz * t) * nz; b = { q, t: t / q.L, s: q.first && a < 0 || q.last && a > q.L ? dx * -q.uz + dz * q.ux : side < 0 ? -d : d, d, over };
    }
    return b;
  }
  /** The height of the ground at a place where the grid says y. */
  at(x: number, z: number, y: number) {
    const h = this.find(x, z); if (!h || h.over > 1.2) return y; const { q, t, s } = h, e = s > STEP ? q.hi : q.lo, k = Math.min(1, Math.max(0, (h.d - q.flat) / (q.far - q.flat)));
    return y + (e[0] + (e[1] - e[0]) * t - y) * (1 - k) * (1 - h.over / 1.2);
  }
  /** Whether the wall comes near a 2 m cell of the ground mesh, given by its middle. */
  private cuts(x: number, z: number) { const h = this.find(x, z); return !!h && h.d < 2.1; }
  /** Which way the ground at a place faces: as it does further from the wall, on the same side. */
  private facing(T: Ground, x: number, z: number, o: number[]) { const h = this.find(x, z); if (h && h.d < 1.9 && !h.over) { const k = (h.s > STEP ? 1.9 : -1.9) - h.s; T.normal(x - h.q.uz * k, z + h.q.ux * k, o); } else T.normal(x, z, o); return o; }
  /** Cuts the cells of a near ground mesh (n by n, s metres each, one row of skirt round it) that a wall runs through into fine ones. Returns the mesh as it was where there is no wall. */
  refine(m: Mesh, cx: number, cz: number, n: number, s: number, T: Ground): Mesh {
    const X = cx * n * s, Z = cz * n * s, cut = (i: number, j: number) => this.cuts(X + (i + .5) * s, Z + (j + .5) * s), hit: [number, number][] = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (cut(i, j)) hit.push([i, j]); if (!hit.length) return m;
    const pos = Array.from(m.pos), nor = Array.from(m.nor), gone = new Set(hit.map(([i, j]) => (j + 1) * (n + 2) + i + 1)), idx: number[] = [], o: number[] = [], w = n + 3;
    for (let k = 0; k < m.idx.length; k += 6) if (!gone.has(k / 6)) for (let e = 0; e < 6; e++) idx.push(m.idx[k + e]);
    for (let q = 0; q < w * w; q++) { this.facing(T, X + pos[q * 3], Z + pos[q * 3 + 2], o); nor[q * 3] = o[0]; nor[q * 3 + 1] = o[1]; nor[q * 3 + 2] = o[2]; }
    for (const [i, j] of hit) {
      const base = pos.length / 3, c = (a: number, b: number) => T.at(X + (i + a) * s, Z + (j + b) * s), west = !cut(i - 1, j), east = !cut(i + 1, j), north = !cut(i, j - 1), south = !cut(i, j + 1);
      for (let b = 0; b <= FINE; b++) for (let a = 0; a <= FINE; a++) {
        const u = a / FINE, v = b / FINE, x = (i + u) * s, z = (j + v) * s; let y = T.at(X + x, Z + z);          // beside a cell left whole, along its straight edge
        if (!a && west || a === FINE && east) y = c(u, 0) * (1 - v) + c(u, 1) * v; else if (!b && north || b === FINE && south) y = c(0, v) * (1 - u) + c(1, v) * u;
        pos.push(x, y, z); this.facing(T, X + x, Z + z, o); nor.push(o[0], o[1], o[2]); if (a < FINE && b < FINE) { const k = base + b * (FINE + 1) + a, d = k + FINE + 1; idx.push(k, d, k + 1, k + 1, d, d + 1); }
      }
    }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
  }
  /** The walls themselves, those pieces whose middle is `mine`. */
  build(g: Geo, col: Col | null, mine: (x: number, z: number) => boolean, near: boolean, ground: (x: number, z: number) => number) {
    const M = PLAIN + layer('metal');
    for (const q of this.segs) {
      const [pic, face, crown] = q.far < REACH && !q.face ? WORN : FACE[q.face] ?? FACE[0], P = PLAIN + layer(pic);
      if (!mine(q.ax + q.ux * q.L / 2, q.az + q.uz * q.L / 2)) continue; const { L, ux, uz } = q, nx = -uz, nz = ux;
      const miter = (o?: Seg) => { if (!o) return [nx, nz]; const mx = nx - o.uz, mz = nz + o.ux, d = Math.max(.6, mx * nx + mz * nz); return [mx / d, mz / d]; }, m0 = miter(q.was), m1 = miter(q.next);          // pieces meet along the corner's middle
      const at = (e: 0 | 1, o: number, y: number): V3 => { const m = e ? m1 : m0; return [q.ax + ux * L * e + m[0] * o, y, q.az + uz * L * e + m[1] * o]; }, under = [0, 1].map(e => Math.min(q.lo[e], ...[-2.2, -.6, .9].map(o => { const m = e ? m1 : m0; return ground(q.ax + ux * L * e + m[0] * o, q.az + uz * L * e + m[1] * o); }), ...(e ? q.last : q.first) ? [[1, 0], [2, 0], [1, -1.5], [2, -2]].map(([a, o]) => ground(q.ax + ux * (e ? L + a : -a) + nx * o, q.az + uz * (e ? L + a : -a) + nz * o)) : [])), foot = (e: 0 | 1) => under[e] - .6, top = (e: 0 | 1) => q.hi[e] + CAP, h = (top(0) - foot(0) + top(1) - foot(1)) / 2;
      g.set(P, face); const f = [at(1, 0, foot(1)), at(0, 0, foot(0)), at(0, 0, top(0)), at(1, 0, top(1))] as const; g.quad(...f, [-nx, 0, -nz], [0, 0, L, 0, L, h, 0, h]); col?.quad(...f);
      g.set(P, crown); const c = [at(1, 0, top(1)), at(0, 0, top(0)), at(0, THICK, top(0)), at(1, THICK, top(1))] as const; g.quad(...c, [0, 1, 0], [0, 0, L, 0, L, THICK, 0, THICK]); col?.quad(...c);
      const k = [at(0, THICK, foot(0)), at(1, THICK, foot(1)), at(1, THICK, top(1)), at(0, THICK, top(0))] as const; g.quad(...k, [nx, 0, nz], [0, 0, L, 0, L, h, 0, h]); col?.quad(...k);
      for (const e of [0, 1] as const) if (e ? q.last : q.first) { const a = e ? at(1, THICK, foot(1)) : at(0, 0, foot(0)), b = e ? at(1, 0, foot(1)) : at(0, THICK, foot(0)); g.quad(a, b, [b[0], top(e), b[2]], [a[0], top(e), a[2]], e ? [ux, 0, uz] : [-ux, 0, -uz], [0, 0, THICK, 0, THICK, h, 0, h]); col?.quad(a, b, [b[0], top(e), b[2]], [a[0], top(e), a[2]]); }
      if (!q.rail) continue; const mid = THICK / 2; g.set(M, [92, 96, 98]);
      for (const y of [.5, .98]) g.beam(at(0, mid, top(0) + y), at(1, mid, top(1) + y), .05);
      const n = Math.max(1, Math.round(L / 2)); if (near) for (let i = q.first ? 0 : 1; i <= n; i++) { const a = at(0, mid, top(0)), b = at(1, mid, top(1)), t = i / n; g.box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - .02, a[2] + (b[2] - a[2]) * t, .05, 1, .05, ux, uz); }
      col?.quad(at(0, mid, top(0)), at(1, mid, top(1)), at(1, mid, top(1) + 1), at(0, mid, top(0) + 1));
    }
  }
}
