/** What stands along the road up to Hurricane Ridge: the three tunnels, guardrails where the ground falls away, and which roads get painted edge lines
 *  instead of a town's kerbs. Built in the chunk worker (src/world/gen.worker.ts) for the open country chunks the road runs through.
 *  tools/make_ridge.py cuts the road open through each tunnel's hill, so here a rock lining goes over the road and the hillside goes back on top of it.
 *  Tunnel ends: OpenStreetMap (ODbL), read from the Overture Maps transportation release of 2026-12-16. */
import { PLAIN, layer } from '../../world/spec';
import type { Col, Geo, V3 } from '../../world/geo';
import type { Terrain } from '../../world/types';

/** Each tunnel's two ends on the road's centre line: x, z, x, z. 163, 72 and 108 m long. */
export const TUNNELS: [number, number, number, number][] = [[4003.2, 12295.9, 4098, 12163.8], [4164, 12094.4, 4219.1, 12048.4], [4259.8, 11985, 4300.2, 11885]];
export const HALF = 4.2, /** The rail's distance from the centre line. The graded ground is level to 5.4 m. */ RAIL = 5.05, STEP = 4;
export interface Stop { x: number; z: number; /** Unit vector along the road, and how far along it is. */ ux: number; uz: number; s: number; /** Guardrail on the left (0) and right (1) of that direction. */ rail: [boolean, boolean]; tunnel: boolean; /** Half the road's width, where it is not the mountain road's. */ h?: number }
export type Line = Stop[];
/** Where the guardrail of a stop stands, meters from the centre line. */
const railAt = (q: Stop) => q.h ? q.h + RAIL - HALF : RAIL;
export interface Plan { lines: Line[]; /** The same roads in steps of 2 m, for the painted edge lines. */ fine: Line[]; /** Stretches of each line that are tunnels, as stop indexes. */ bores: { l: Line; a: number; b: number }[] }

/** A road's centre line as evenly spaced stops. */
export function walk(p: number[], step = STEP): Line {
  let L = 0; const acc = [0]; for (let i = 2; i < p.length; i += 2) acc.push(L += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); const n = Math.max(1, Math.round(L / step)), out: Line = []; let k = 0;
  for (let i = 0; i <= n; i++) { const s = L * i / n; while (k < acc.length - 2 && acc[k + 1] < s) k++; const u = (s - acc[k]) / (acc[k + 1] - acc[k] || 1); out.push({ x: p[k * 2] + (p[k * 2 + 2] - p[k * 2]) * u, z: p[k * 2 + 1] + (p[k * 2 + 3] - p[k * 2 + 1]) * u, ux: 0, uz: 0, s, rail: [false, false], tunnel: false }); }
  out.forEach((o, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; o.ux = (b.x - a.x) / l; o.uz = (b.z - a.z) / l; }); return out;
}
/** A point beside a stop: o meters to the right of the way the line runs. */
export const beside = (q: Stop, o: number): [number, number] => [q.x - q.uz * o, q.z + q.ux * o];
/** Closes gaps shorter than `gap` stops and drops runs shorter than `run`, so rails do not come and go every few meters. */
export function tidy(a: boolean[], gap: number, run: number): boolean[] {
  const r = a.slice(), runs = (v: boolean, n: number, ends: boolean) => { for (let i = 0; i < r.length;) { let j = i; while (j < r.length && r[j] === r[i]) j++; if (r[i] === v && j - i < n && (ends || (i > 0 && j < r.length))) r.fill(!v, i, j); i = j; } };
  runs(false, gap, false); runs(true, run, true); return r;
}
/** Where rails and tunnels go along the given roads. `lots` are parking lots, which stay open to the road. `wide` gives each road's width, and 0 for a gravel one: that gets no rails and no paint. */
export function plan(at: (x: number, z: number) => number, roads: number[][], lots: number[][], wide?: number[]): Plan {
  const own = (k: number, l: Line) => { const w = wide?.[k]; if (w) for (const q of l) q.h = w / 2; return l; }, lines = roads.flatMap((p, k) => wide?.[k] === 0 ? [] : [own(k, walk(p))]).filter(l => l.length > 12), bores: Plan['bores'] = [], all = roads.map(p => walk(p, 8));
  const open = (x: number, z: number, own: Line) => all.some((l, k) => roads[k].length && l.length && !(Math.abs(l[0].x - own[0].x) < .1 && Math.abs(l[0].z - own[0].z) < .1) && l.some(q => Math.abs(q.x - x) < 11 && Math.abs(q.z - z) < 11)) || lots.some(p => { for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t) < 9) return true; } return false; });
  for (const l of lines) {
    const near = (x: number, z: number) => { let b = 0, bd = 1e9; l.forEach((q, i) => { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = i; } }); return bd < 8 ? b : -1; };
    for (const [ax, az, bx, bz] of TUNNELS) { const i = near(ax, az), j = near(bx, bz); if (i < 0 || j < 0) continue; const a = Math.min(i, j), b = Math.max(i, j); bores.push({ l, a, b }); for (let k = a; k <= b; k++) l[k].tunnel = true; }
    for (const side of [0, 1] as const) {
      const sg = side ? 1 : -1, need = l.map(q => { const y = at(q.x, q.z), drop = Math.max(y - at(...beside(q, sg * 10)), (y - at(...beside(q, sg * 16))) * .7); return drop > 2.4; });
      const rail = tidy(need, 9, 7); l.forEach((q, i) => { q.rail[side] = rail[i] && !q.tunnel && !(l[i - 1]?.tunnel || l[i + 1]?.tunnel) && !open(...beside(q, sg * railAt(q)), l); });
    }
  }
  return { lines, fine: roads.map((p, k) => own(k, walk(p, wide?.[k] === 0 ? 1e9 : 2))), bores };
}

const P = (l: Parameters<typeof layer>[0]) => PLAIN + layer(l), CH = 128;
const STEEL: V3 = [134, 102, 80] /* weathering steel, the brown of a park road */, WOOD: V3 = [92, 76, 60], ROCK: V3 = [96, 93, 86], WALL: V3 = [128, 123, 113];
/** The lining from the left wall over the crown to the right wall: meters right of the centre line, meters above the road. */
export const ARCH: [number, number][] = [[-5.5, -.6], [-5.5, 2.4], [-5, 4], [-3.8, 5.3], [-2, 6.1], [0, 6.35], [2, 6.1], [3.8, 5.3], [5, 4], [5.5, 2.4], [5.5, -.6]];
const roof = (o: number) => { for (let i = 1; i < ARCH.length; i++) { const [a, ya] = ARCH[i - 1], [b, yb] = ARCH[i]; if (o >= a && o <= b && b > a) return ya + (yb - ya) * (o - a) / (b - a); } return -.6; };
const LID = [-46, -40, -34, -28, -23, -18, -14, -11, -8.5, -6.5, -5.5, -5, -3.8, -2, 0, 2, 3.8, 5, 5.5, 6.5, 8.5, 11, 14, 18, 23, 28, 34, 40, 46];

/** Adds everything of one chunk. A piece belongs to the chunk its middle is in. */
export function ridgeRoad(pl: Plan, T: Terrain, g: Geo, col: Col | null, cx: number, cz: number, near: boolean) {
  const x0 = cx * CH, z0 = cz * CH, mine = (x: number, z: number) => x >= x0 && x < x0 + CH && z >= z0 && z < z0 + CH;
  for (const l of pl.lines) for (let i = 0; i + 1 < l.length; i++) {
    const a = l[i], b = l[i + 1]; if (!mine((a.x + b.x) / 2, (a.z + b.z) / 2)) continue;
    for (const side of [0, 1] as const) if (a.rail[side] && b.rail[side]) rail(T, g, col, l, i, side, near);
  }
  if (near) { // edge lines: the ground texture has 6 dots a meter, too few for a line 12 cm wide
    g.set(P('plaster'), [205, 204, 198]); const e = (q: Stop, o: number): V3 => { const [x, z] = beside(q, o); return [x, T.at(x, z) + .025, z]; };
    pl.fine.forEach((l, k) => { for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1]; if (!mine((a.x + b.x) / 2, (a.z + b.z) / 2)) continue; const O = (a.h ?? HALF) - .4; for (const s of [-1, 1]) { const x = a.x - a.uz * s * O, z = a.z + a.ux * s * O; if (pl.fine.some((m, j) => j !== k && m.length > 1 && [m[0], m[m.length - 1]].some(q => Math.hypot(q.x - x, q.z - z) < 14))) continue; /* open at a junction */ g.quad(e(a, s * (O - .06)), e(b, s * (O - .06)), e(b, s * (O + .06)), e(a, s * (O + .06)), [0, 1, 0], [0, 0, 2, 0, 2, .12, 0, .12]); } } });
  }
  for (const b of pl.bores) bore(T, g, col, b.l, b.a, b.b, mine);
}
/** One 4 m length of guardrail: a W of steel on wooden posts, sloping into the ground where a run ends. */
function rail(T: Terrain, g: Geo, col: Col | null, l: Line, i: number, side: 0 | 1, near: boolean) {
  const sg = side ? 1 : -1, a = l[i], b = l[i + 1], first = !l[i - 1]?.rail[side], last = !l[i + 2]?.rail[side], pt = (q: Stop, out: number, h: number, end: boolean): V3 => { const [x, z] = beside(q, sg * (railAt(q) + out)), [bx, bz] = beside(q, sg * railAt(q)); return [x, T.at(bx, bz) + (end ? h - .62 : h), z]; };
  const L = Math.hypot(b.x - a.x, b.z - a.z), n: V3 = [a.uz * sg, 0, -a.ux * sg], back: V3 = [-n[0], 0, -n[2]], A = (o: number, h: number) => pt(a, o, h, first), B = (o: number, h: number) => pt(b, o, h, last);
  g.set(P('plaster'), STEEL); const W = near ? [[0, .43], [-.07, .5], [0, .58], [0, .62], [-.07, .69], [0, .76]] : [[0, .43], [0, .76]];
  for (let k = 0; k + 1 < W.length; k++) { const [o0, h0] = W[k], [o1, h1] = W[k + 1], up = (o1 - o0) * 3; g.quad(A(o0, h0), B(o0, h0), B(o1, h1), A(o1, h1), [n[0] * .97, up, n[2] * .97], [0, h0, L, h0, L, h1, 0, h1]); }
  g.quad(A(.03, .43), B(.03, .43), B(.03, .76), A(.03, .76), back, [0, 0, L, 0, L, .33, 0, .33]);
  col?.quad(A(0, -.3), B(0, -.3), B(0, first || last ? .8 : 1), A(0, first || last ? .8 : 1));
  if (!near) return; g.set(P('planks'), WOOD);
  for (const t of last ? [0, .5] : [0, .5]) { if (first && !t) continue; const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, q = { ...a, x, z }, [px, pz] = beside(q, sg * (railAt(q) + .14)), y = T.at(...beside(q, sg * railAt(q))), low = (first ? (1 - t) : last ? t : 0) * .62; g.box(px, y - .5, pz, .16, 1.28 - low, .2, a.ux, a.uz); }
}
/** One tunnel: rock lining, the hillside over it, and a stone wall round each mouth. */
function bore(T: Terrain, g: Geo, col: Col | null, l: Line, a: number, b: number, mine: (x: number, z: number) => boolean) {
  const road = (q: Stop) => T.at(q.x, q.z), at = (q: Stop, o: number, h: number): V3 => { const [x, z] = beside(q, o); return [x, h, z]; };
  /** The top of the hill over the road: the coarse survey ground, kept clear of the lining, and stepping back from the mouths. */
  const top = (i: number, o: number) => { const q = l[i], y = road(q), [x, z] = beside(q, o), g0 = T.at(x, z), in_ = Math.min(l[i].s - l[a].s, l[b].s - l[i].s), shell = y + 7.4 - Math.max(0, Math.abs(o) - 6.5) * 1.7, h = Math.max(shell, Math.min(T.coarse(x, z), y + 8.2 + in_ * 1.25)); return Math.abs(o) > 40 ? Math.min(h, g0 - .4) : Math.max(h, g0 - .4); };
  for (let i = a; i < b; i++) {
    const p = l[i], q = l[i + 1]; if (!mine((p.x + q.x) / 2, (p.z + q.z) / 2)) continue; const yp = road(p), yq = road(q);
    g.set(P('stone'), ROCK); let v = 0; for (let k = 0; k + 1 < ARCH.length; k++) { const [o0, h0] = ARCH[k], [o1, h1] = ARCH[k + 1], w = Math.hypot(o1 - o0, h1 - h0), c: [V3, V3, V3, V3] = [at(p, o0, yp + h0), at(q, o0, yq + h0), at(q, o1, yq + h1), at(p, o1, yp + h1)], nr = (h1 - h0) / w, nu = -(o1 - o0) / w; g.quad(...c, [-p.uz * nr, nu, p.ux * nr], [p.s, v, q.s, v, q.s, v + w, p.s, v + w]); col?.quad(...c); v += w; }
    for (let k = 0; k + 1 < LID.length; k++) {
      const o0 = LID[k], o1 = LID[k + 1], c: [V3, V3, V3, V3] = [at(p, o0, top(i, o0)), at(q, o0, top(i + 1, o0)), at(q, o1, top(i + 1, o1)), at(p, o1, top(i, o1))]; if (c.every(([x, y, z]) => y < T.at(x, z) - .3)) continue;
      /* lit by the slope over a wider stretch: each square's own slope made a patchwork of rock and grass */ const i0 = Math.max(a, i - 2), i1 = Math.min(b, i + 3), k0 = Math.max(0, k - 1), k1 = Math.min(LID.length - 1, k + 2), w = (j: number, m: number) => at(l[j], LID[m], top(j, LID[m])), [A, B, C, D] = [w(i0, k0), w(i1, k0), w(i1, k1), w(i0, k1)], e = [B[0] - D[0], B[1] - D[1], B[2] - D[2]], f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]]; let n: V3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const m = Math.hypot(...n) * Math.sign(n[1]) || 1; n = [n[0] / m, n[1] / m, n[2] / m];
      const r = Math.max(0, Math.min(1, (.74 - n[1]) / .3)), mix = (u: number, w: number) => u + (w - u) * r; g.set(P('gravelroof'), [mix(66, 112), mix(74, 106), mix(44, 96)]); g.quad(...c, n, [c[0][0], c[0][2], c[1][0], c[1][2], c[2][0], c[2][2], c[3][0], c[3][2]]); col?.quad(...c);
    }
  }
  for (const [i, d] of [[a, -1], [b, 1]] as const) { // the mouths
    const q = l[i]; if (!mine(q.x + q.ux * d * -2, q.z + q.uz * d * -2)) continue; const y = road(q), n: V3 = [q.ux * d, 0, q.uz * d], f = { ...q, x: q.x + q.ux * d * .6, z: q.z + q.uz * d * .6 };
    for (let k = 0; k + 1 < LID.length; k++) {
      const o0 = LID[k], o1 = LID[k + 1], hole = o0 >= -5.5 && o1 <= 5.5, lo = (o: number) => hole ? y + roof(o === -5.5 || o === 5.5 ? o * .9999 : o) : T.at(...beside(f, o)) - 1, hi = (o: number) => Math.min(top(i, o) + .5, y + 9.2); if (hi(o0) < T.at(...beside(f, o0)) && hi(o1) < T.at(...beside(f, o1))) continue;
      const c: [V3, V3, V3, V3] = [at(f, o0, lo(o0)), at(f, o1, lo(o1)), at(f, o1, hi(o1)), at(f, o0, hi(o0))], bk: [V3, V3] = [at(q, o1, hi(o1)), at(q, o0, hi(o0))];
      g.set(P('stone'), WALL); g.quad(...c, n, [o0, lo(o0) - y, o1, lo(o1) - y, o1, hi(o1) - y, o0, hi(o0) - y]); g.quad(c[3], c[2], bk[0], bk[1], [0, 1, 0], [o0, 0, o1, 0, o1, .6, o0, .6]); col?.quad(...c);
      if (hole) { g.set(P('stone'), ROCK); g.quad(c[0], c[1], at(q, o1, lo(o1)), at(q, o0, lo(o0)), [0, -1, 0], [o0, 0, o1, 0, o1, .6, o0, .6]); } // the lining's thickness
    }
    for (const sg of [-1, 1]) { const o = 5.5 * sg; g.set(P('stone'), ROCK); g.quad(at(q, o, y - .6), at(f, o, y - .6), at(f, o, y + 2.5), at(q, o, y + 2.5), [q.uz * sg, 0, -q.ux * sg], [0, 0, .6, 0, .6, 3, 0, 3]); }
  }
}
/** Whether a stretch of road between two points runs through a tunnel. */
export const inTunnel = (pl: Plan, ax: number, az: number, bx: number, bz: number) => { const x = (ax + bx) / 2, z = (az + bz) / 2; return pl.bores.some(({ l, a, b }) => { for (let i = a; i <= b; i++) if (Math.hypot(l[i].x - x, l[i].z - z) < 3) return true; return false; }); };
