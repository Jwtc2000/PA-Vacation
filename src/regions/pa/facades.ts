/** Walls of Port Angeles drawn piece by piece as street photos show them: bands of brick, stone and boards, every window and door at its place, planters, balconies, bay windows, sloped roof skirts.
 *  The pieces were measured on straightened photos (tools/pa/photo_walls.py) and are in the map data (BData.fa, by edge of the outline). Such a wall gets nothing generic: no made-up windows, no shop front. */
import { type Col, type Geo, rgb, type V3 } from '../../world/geo';
import { GLASS, layer, PLAIN } from '../../world/spec';
import type { BData } from '../../world/types';
import type { Bush } from './plants/shrubs';
import { roofAt } from './wings';

/** One piece: its kind, from where to where along the edge (metres from its start), from which to which height above the ground there, its colour, and what its kind needs.
 *  P a panel: material, how far out, 1 where it goes on over the listed height because a higher part of the building stands there. W a window: panes across, panes up, glass colour, how far out. D a door: 1 for a glass one. B a box: material, from how far out, to how far out.
 *  R a railing: how far out. L a bar from (a, lo) to (b, hi): thickness, how far out, how far out at its start if that is not the same (a brace under a canopy). M a sloped skirt of roof, lo to hi: how far out below, start and end of its top.
 *  G a gable on top of the wall: where its ridge is, depth, colour of its roof. F a bay's face, at an angle: how far out at each end, colour above and below, material; windows and boxes after it stand on it until the next F or -.
 *  V a slab with a sloping top, hi at its start and another height at its end, like half a gable or its parapet: material, from how far out, to how far out, height at the end.
 *  E the edge of a flat roof, its heights from the top of the wall: how far out. H a low hedge, between how far out. T a wall of thin flat stones, or with 1 of round river stones set in mortar.
 *  Y a gable's face in its own colour: where its ridge is, material, how far out, how thick it is where it stands up over the roof as a false front.
 *  O open parking under the storeys above, or a garage that stands open: how deep it goes in, 1 without lines on the floor. The wall and what stops people are left out there (`openBays`).
 *  A an arched opening: what fills it, how high its arch is, 1 for a pointed one, how far out.
 *  S where the shop's sign goes: how far out. U a roll-up garage door: panels across, panels up, 1 for a row of small windows in it, how far out.
 *  N pieces after it are on a wall this far behind the front (a porch under the roof), until the next N, F or -. */
export type Piece = [kind: string, a: number, b: number, lo: number, hi: number, c: string, ...more: (number | string)[]];
/** The pieces of a wall: measured by hand, or else found by tools/pa/read_openings.py (BData.op: windows and doors on the house's own siding). */
export const piecesOf = (b: BData, i: number): Piece[] | undefined => b.fa?.[i] ?? b.op?.[i];
/** Whether its windows and doors stand on the house's own siding. */
export const plain = (b: BData, i: number) => !b.fa?.[i] && !!b.op?.[i];
export const drawn = (b: BData, i: number) => !!piecesOf(b, i);

/** Whether the windows of a gable end or of a higher part of a house are known: it stands on a drawn wall, or as far behind one as some of that wall's pieces do (N). */
export const known = (b: BData, x: number, z: number, nx: number, nz: number) => { const n = b.p.length / 2; for (let i = 0; i < n; i++) { if (!drawn(b, i)) continue; const ax = b.p[i * 2], az = b.p[i * 2 + 1], j = (i + 1) % n, dx = b.p[j * 2] - ax, dz = b.p[j * 2 + 1] - az, L = Math.hypot(dx, dz) || 1, t = ((x - ax) * dx + (z - az) * dz) / L, back = (ax - x) * nx + (az - z) * nz; if (t > -.3 && t < L + .3 && Math.abs(dx * nx + dz * nz) / L < .2 && back > -.7 && (back < .7 || piecesOf(b, i)!.some(q => q[0] === 'N' && Math.abs((q[6] as number) - back) < .2))) return true; } return false; };

/** The stretches of a wall with open parking behind them: from, to, up to which height, how deep. */
export const openBays = (b: BData, i: number): [number, number, number, number][] => (piecesOf(b, i) ?? []).filter(k => k[0] === 'O').map(k => [k[1], k[2], k[4], k[6] as number]);
/** A wall with those stretches left out, as from, to, foot and top. */
export function around(b: BData, i: number, L: number, low: number, hi: number, base: number): [number, number, number, number][] {
  const O = openBays(b, i), up = base + Math.max(...O.map(o => o[2])), out: [number, number, number, number][] = [[0, L, up, hi]]; let a = 0; for (const o of [...O].sort((p, q) => p[0] - q[0])) { if (o[0] - a > .01) out.push([a, o[0], low, up]); a = o[1]; } if (L - a > .01) out.push([a, L, low, up]); return out;
}
type Mat = Parameters<typeof layer>[0];
const P = (l: string) => PLAIN + layer(l as Mat), UV: [number, number, number, number, number, number, number, number] = [0, 0, 1, 0, 1, 1, 0, 1];
/** The pieces without what would stand in a doorway you can walk through (a store's, stores/plans.ts), each as from, to and up to which height. Doors, arches and lettering there are left out; the rest is cut round the opening. */
/** A hole may start above the ground too (a real window): what is under it stays. */
export function clearOf(P: Piece[], holes: [number, number, number, number?][]): Piece[] {
  for (const [s, e, h, sill = -99] of holes) P = P.flatMap((p): Piece[] => {
    const [k, a, c, lo, hi, tone, ...m] = p; if (k === '-' || k === 'E' || k === 'M' || k === 'G' || a >= e || c <= s || Math.min(lo, hi) >= h || hi <= sill) return [p]; if (!'PWBTRH'.includes(k)) return []; const least = k === 'W' ? .5 : .05, out: Piece[] = [];
    const part = (a1: number, c1: number, lo1: number) => { if (c1 - a1 < least || hi - lo1 < least) return; const n = [...m]; if (k === 'W') { n[0] = Math.max(1, Math.round((m[0] as number) * (c1 - a1) / (c - a))); if (lo1 > lo) n[1] = 1; } out.push([k, a1, c1, lo1, hi, tone, ...n]); };
    part(a, Math.min(c, s), lo); part(Math.max(a, e), c, lo); if (sill > lo + .05 && k !== 'W') out.push([k, Math.max(a, s), Math.min(c, e), lo, sill, tone, ...m]); if (k !== 'R' && k !== 'H') part(Math.max(a, s), Math.min(c, e), Math.max(lo, h)); return out;
  }); return P;
}
/** The wall from (ax, az) to (bx, bz), outward (nx, nz); low: foot of the building; ways: the doorways to walk through, from, to and top. */
export function facade(b: BData, i: number, g: Geo, col: Col | null, near: boolean, ax: number, az: number, bx: number, bz: number, nx: number, nz: number, low: number, ground: (x: number, z: number) => number, ways: { s: number; e: number; lo?: number; hi: number; sill?: boolean }[] = []) {
  const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, base = baseOf(ax, az, bx, bz, nx, nz, ground), top = b.g + b.e - base, any = (k: number) => { const s = Math.sin(k * 127.1 + b.i * 3.7 + i) * 43758.5453; return s - Math.floor(s); };
  let f: [number, number, number, number] | null = null; const lean = (a: number) => f ? f[1] + (a - f[0]) * (f[3] - f[1]) / (f[2] - f[0]) : 0;
  const at = (a: number, h: number, o: number): V3 => { const q = o + lean(a); return [ax + ux * a + nx * q, h <= -9 ? low : base + h, az + uz * a + nz * q]; };
  /** Where the gable over this wall reaches up to h, between a and c. */
  const under = (a: number, c: number, h: number): [number, number] | null => { const N = Math.max(4, Math.ceil((c - a) / .15)); let p = -1, q = -1; for (let j = 0; j <= N; j++) { const t = a + (c - a) * j / N; if (roofAt(b, ax + ux * t - nx * .3, az + uz * t - nz * .3) < base + h - b.g + .05) continue; if (p < 0) p = t; q = t; } return q - p > .1 ? [p, q] : null; };
  /** Outward of a face that goes w along the wall and d away from it. */
  const normal = (w: number, d: number): V3 => { const l = Math.hypot(w, d); return [(nx * w - ux * d) / l, 0, (nz * w - uz * d) / l]; };
  for (const [k, a, c, lo, hi, tone, ...m] of ways.length ? clearOf(piecesOf(b, i)!, ways.map(q => q.sill ? [q.s - .01, q.e + .01, q.hi - base, q.lo! - base] : [q.s - .1, q.e + .1, q.hi - base + .1])) : piecesOf(b, i)!) {
    if (k === '-') { f = null; continue; }
    if (k === 'N') { const d = -(m[0] as number); f = d ? [a, d, c, d] : null; continue; }
    if (!near && (k === 'L' && (m[0] as number ?? .1) < .12 || k === 'B' && Math.min(c - a, hi - lo) < .12)) continue; // ribs, bars and thin edges are not seen from afar
    if (k === 'F') { f = null; const [o0, o1, cap, mat = 'stucco'] = m as [number, number, string, string?], w = c - a; f = [a, o0, c, o1]; const n = normal(w, o1 - o0); g.set(P(mat), rgb(tone)); const [p, q, r, s] = [at(a, lo, 0), at(c, lo, 0), at(c, hi, 0), at(a, hi, 0)]; g.quad(p, q, r, s, n, [0, 0, w, 0, w, hi - lo, 0, hi - lo]); col?.quad(p, q, r, s); f = null; const wl = (h: number) => [at(a, h, 0), at(c, h, 0)]; g.set(P('plaster'), rgb(cap)); { const [x, y] = wl(lo); g.quad(p, q, y, x, [0, -1, 0], UV); } { const [x, y] = wl(hi); g.quad(s, r, y, x, [0, 1, 0], UV); } f = [a, o0, c, o1]; continue; }
    const n = f ? normal(f[2] - f[0], f[3] - f[1]) : [nx, 0, nz] as V3, fc = rgb(tone);
    const pane = (a: number, c: number, lo: number, hi: number, o: number) => g.quad(at(a, lo, o), at(c, lo, o), at(c, hi, o), at(a, hi, o), n, [0, lo < 0 ? 0 : lo, c - a, lo < 0 ? 0 : lo, c - a, hi, 0, hi]);
    const box = (a: number, c: number, lo: number, hi: number, o0: number, o1: number, hard = false) => { const w = Math.hypot(c - a, lean(c) - lean(a)), [x, y, z] = at((a + c) / 2, lo, (o0 + o1) / 2), dx = (at(c, 0, 0)[0] - at(a, 0, 0)[0]) / w, dz = (at(c, 0, 0)[2] - at(a, 0, 0)[2]) / w; g.box(x, y, z, w, base + hi - y, o1 - o0, dx, dz, lo > .5); if (hard) col?.box(x, y, z, w, base + hi - y, o1 - o0, dx, dz); };
    if (k === 'P') {
      const o = m[1] as number ?? .03, cap = m[2] ? hi : Math.min(hi, top + .1); g.set(P(m[0] as string ?? 'stucco'), fc); if (lo < cap) pane(a, c, lo <= 0 ? -9 : lo, cap, o);
      for (let y = Math.max(lo, cap); y < hi - .02; y += .2) { const z = Math.min(hi, y + .2), s = under(a, c, z); if (s) pane(s[0], s[1], y, z, o); } // on the gable: as wide as it is there
    }
    else if (k === 'W') {
      const [nw = 1, nh = 1, tint = '#4a5258', o = .05] = m as [number, number, string, number], t = .07; g.set(P('plaster'), fc); box(a, c, lo, hi, o - .04, o); if (near) box(a - .06, c + .06, lo - .07, lo, o - .04, o + .07);
      const w = (c - a - t * (nw + 1)) / nw, h = (hi - lo - t * (nh + 1)) / nh; for (let x = 0; x < (near ? nw : 1); x++) for (let y = 0; y < (near ? nh : 1); y++) { const p = near ? a + t + x * (w + t) : a + t, q = near ? p + w : c - t, r = near ? lo + t + y * (h + t) : lo + t, s = near ? r + h : hi - t; g.set(GLASS, rgb(tint), q - p, s - r, 1.7); const y0 = r, shut = parseInt((tint as string).slice(1, 3), 16) > 140; if (shut) g.set(P('plaster'), rgb(tint)); /* curtains drawn */ g.quad(at(p, r, o + .012), at(q, r, o + .012), at(q, s, o + .012), at(p, s, o + .012), n, [0, r - y0, q - p, r - y0, q - p, s - y0, 0, s - y0]); }
    } else if (k === 'D') {
      g.set(P('plaster'), [226, 222, 212]); box(a - .08, c + .08, lo, hi + .08, 0, .05); g.set(P('plaster'), fc); box(a, c, lo, hi, .03, .08);
      if (m[0]) { g.set(GLASS, [58, 64, 68], c - a - .24, hi - lo - .4, 1.7); g.quad(at(a + .12, lo + .26, .09), at(c - .12, lo + .26, .09), at(c - .12, hi - .14, .09), at(a + .12, hi - .14, .09), n, [0, 0, c - a - .24, 0, c - a - .24, hi - lo - .4, 0, hi - lo - .4]); }
      if (near) { g.set(P('metal'), [184, 182, 174]); box(c - .16, c - .1, lo + 1, lo + 1.12, .08, .13); }
    } else if (k === 'B') { const [mat = 'plaster', o0 = 0, o1 = .1] = m as [string, number, number]; g.set(P(mat), fc); box(a, c, lo <= 0 ? -9 : lo, hi, o0, o1, o1 > .3 && lo < 5); }
    else if (k === 'V') { // a slab with a sloping top
      const [mat, o0, o1, h2] = m as [string, number, number, number], y = lo <= 0 ? -9 : lo, w = c - a; g.set(P(mat), fc);
      for (const [o, t] of [[o1, 1], [o0, -1]]) g.quad(at(a, y, o), at(c, y, o), at(c, h2, o), at(a, hi, o), [nx * t, 0, nz * t], [a, Math.max(lo, 0), c, Math.max(lo, 0), c, h2, a, hi]);
      const l = Math.hypot(w, h2 - hi), r = (hi - h2) / l; g.quad(at(a, hi, o1), at(c, h2, o1), at(c, h2, o0), at(a, hi, o0), [ux * r, w / l, uz * r], UV);
      for (const [e, h, t] of [[a, hi, -1], [c, h2, 1]]) if (h > lo + .02) g.quad(at(e, y, o0), at(e, y, o1), at(e, h, o1), at(e, h, o0), [ux * t, 0, uz * t], UV);
    }
    else if (k === 'O') {
      const d = m[0] as number, q = (o: number, h: number, e: number): V3 => at(o, h, -e), G = (o: number, e: number): V3 => { const v = at(o, 0, -e); return [v[0], ground(v[0], v[2]) + (m[1] ? .12 : .05), v[2]]; }, w = c - a, uv: typeof UV = [0, 0, w, 0, w, hi, 0, hi]; g.set(P('stucco'), fc); g.quad(q(a, -9, d), q(c, -9, d), q(c, hi, d), q(a, hi, d), [nx, 0, nz], uv);
      for (const [e, t] of [[a, 1], [c, -1]]) { g.quad(q(e, -9, 0), q(e, -9, d), q(e, hi, d), q(e, hi, 0), [ux * t, 0, uz * t], uv); col?.quad(q(e, -9, 0), q(e, -9, d), q(e, hi, d), q(e, hi, 0)); } col?.quad(q(a, -9, d), q(c, -9, d), q(c, hi, d), q(a, hi, d)); col?.quad(q(a, hi, 0), q(c, hi, 0), q(c, hi, d), q(a, hi, d));
      g.set(P('plaster'), [150, 144, 134]); g.quad(q(a, hi, 0), q(c, hi, 0), q(c, hi, d), q(a, hi, d), [0, -1, 0], UV); g.set(P('gravelroof'), [74, 74, 76]); const n = Math.max(1, Math.round(w / 3)); for (let x = 0; x < n; x++) { const p = a + w * x / n, r = a + w * (x + 1) / n; g.quad(G(p, -.3), G(r, -.3), G(r, d), G(p, d), [0, 1, 0], [p, 0, r, 0, r, d, p, d]); }
      if (near && !m[1]) for (let p = a + 2.7; p < c - 1; p += 2.7) { g.set(P('plaster'), [206, 204, 196]); const A = G(p - .05, .2), B = G(p + .05, .2), C = G(p + .05, d - .8), D = G(p - .05, d - .8); for (const v of [A, B, C, D]) v[1] += .015; g.quad(A, B, C, D, [0, 1, 0], UV); }
    }
    else if (k === 'A') {
      const [fill, rise, sharp, o] = m as [string, number, number, number], r = (c - a) / 2, x0 = a + r, N = near ? 10 : 4, arc = (s: number): [number, number] => { const w = Math.cos(Math.PI * s); return [x0 - r * w, hi - rise + rise * (sharp ? (1 - Math.abs(w) ** 1.6) : Math.sin(Math.PI * s))]; };
      g.set(P('plaster'), rgb(fill)); pane(a, c, lo, hi - rise, o); const M = at(x0, hi - rise, o); for (let i = 0; i < N; i++) { const [p, q] = [arc(i / N), arc((i + 1) / N)]; g.tri(M, at(q[0], q[1], o), at(p[0], p[1], o), n, [0, 0, 1, 0, 1, 1]); if (near) { g.set(P('plaster'), fc); g.beam(at(p[0], p[1], o + .03), at(q[0], q[1], o + .03), Math.min(.16, r * .28)); g.set(P('plaster'), rgb(fill)); } }
      if (near && hi - lo > 2) { g.set(P('plaster'), fc); for (const e of [a, c]) box(e - .08, e + .08, lo, hi - rise, 0, o + .1); }
    }
    else if (k === 'U') {
      const [nx0 = 1, nh = 4, lit = 0, o = .06] = m as number[], w = (c - a) / nx0, h = (hi - lo) / nh; g.set(P('plaster'), [222, 218, 208]); box(a - .1, c + .1, lo, hi + .1, 0, o - .01); g.set(P('plaster'), fc.map(v => v * .62) as V3); box(a, c, lo <= .1 ? -9 : lo, hi, .01, o + .01);
      if (!near) { g.set(P('plaster'), fc); pane(a, c, lo, hi, o + .03); continue; }
      for (let y = 0; y < nh; y++) for (let x = 0; x < nx0; x++) { const p = a + x * w, q = lo + y * h, glass = lit && y === nh - 1; g.set(P('plaster'), fc); box(p + .012, p + w - .012, q + .012, q + h - .012, o, o + .04); if (glass) { g.set(P('plaster'), [44, 48, 52]); box(p + w * .14, p + w * .86, q + h * .24, q + h * .76, o + .04, o + .05); } }
    }
    else if (k === 'E') { g.set(P('plaster'), fc); box(a, c, top + lo, top + hi, 0, m[0] as number); }
    else if (k === 'H') { if (tall(lo, hi)) continue; const [o0, o1] = m as [number, number], j = Math.max(1, Math.round((c - a) / .45)), s = (c - a) / j; for (let x = 0; x < j; x++) { const r = any(x), t = .8 + .4 * any(x + 50), p = a + (x + .5) * s; g.set(P('carpet'), fc.map(v => v * t) as V3); const h = (hi - lo) * (.7 + .45 * r), w = s * .68, d = (o1 - o0) * (.42 + .16 * any(x + 99)), N = near ? 7 : 4;
      const ring = (k: number, y: number) => Array.from({ length: N }, (_, q) => { const e = q / N * 6.283 + r * 6; return at(p + Math.cos(e) * w * k, lo + h * y, (o0 + o1) / 2 + Math.sin(e) * d * k); }), R = [ring(.9, -.15), ring(1.05, .5), ring(.6, .9)], m = at(p, lo + h, (o0 + o1) / 2);
      for (let q = 0; q < N; q++) { const z = (q + 1) % N, [cx, , cz] = m; for (let l = 0; l < 2; l++) { const A = R[l][q], B = R[l][z], v = [(A[0] + B[0]) / 2 - cx, (A[2] + B[2]) / 2 - cz], u = Math.hypot(v[0], v[1]) || 1; g.quad(A, B, R[l + 1][z], R[l + 1][q], l ? [v[0] / u * .6, .8, v[1] / u * .6] : [v[0] / u, .1, v[1] / u], [0, 0, .5, 0, .5, .4, 0, .4]); } g.tri(R[2][q], R[2][z], m, [0, 1, 0], [0, 0, .4, 0, .2, .3]); } } }
    else if (k === 'T' && m[0]) {
      g.set(P('concrete'), near ? fc.map(v => v * .55) as V3 : fc); box(a, c, lo <= 0 ? -9 : lo, hi, 0, .3, lo <= 0); if (!near) continue; const r = Math.max(1, Math.round((hi - lo) / .36)), h = (hi - lo) / r;
      for (let y = 0; y < r; y++) { const n0 = Math.max(1, Math.round((c - a) / .46)), w = (c - a) / n0; for (let x = 0; x < n0; x++) { const j = (q: number) => any(x * 13 + y * 31 + q) - .5, u = a + (x + .5 + (y % 2 ? .22 : -.22)) * w, v = lo + (y + .5) * h, t = .8 + .5 * (j(1) + .5), q = Array.from({ length: 6 }, (_, k) => { const e = k * 1.047 + j(2) * .9, d = .9 + .35 * j(3 + k); return at(Math.min(c, Math.max(a, u + Math.cos(e) * w * .53 * d)), Math.min(hi, Math.max(lo, v + Math.sin(e) * h * .56 * d)), .33 + .02 * j(9)); });
        g.set(P('concrete'), [fc[0] * t, fc[1] * t, fc[2] * t * (1 - .08 * j(4))]); g.quad(q[0], q[1], q[2], q[3], n, UV); g.quad(q[0], q[3], q[4], q[5], n, UV); } }
    }
    else if (k === 'Y') {
      const [r, mat = 'stucco', o = .04, d = 0] = m as [number, string?, number?, number?], A = at(a, lo, o), B = at(c, lo, o), R = at(r, hi, o); g.set(P(mat), fc); g.tri(A, B, R, n, [a, 0, c, 0, r, hi - lo]);
      if (d) { const a1 = at(a, lo, o - d), b1 = at(c, lo, o - d), r1 = at(r, hi, o - d); g.tri(b1, a1, r1, [-n[0], 0, -n[2]], [a, 0, c, 0, r, hi - lo]); g.set(P('plaster'), [226, 222, 212]); for (const [p, q, s] of [[A, a1, -1], [B, b1, 1]] as [V3, V3, number][]) { const w = Math.abs(r - (s < 0 ? a : c)), l = Math.hypot(w, hi - lo); g.quad(p, R, r1, q, [ux * s * (hi - lo) / l, w / l, uz * s * (hi - lo) / l], UV); } }
    }
    else if (k === 'T') {
      if (!near) { g.set(P('concrete'), fc); pane(a, c, lo <= 0 ? -9 : lo, hi, .05); continue; }
      let y = lo - (lo <= 0 ? .4 : 0), n0 = 0; while (y < hi - .02) { const h = Math.min(hi - y, .07 + .1 * any(n0 + 7)); let x = a; while (x < c - .02) { n0++; const w = Math.min(c - x, .25 + .6 * any(n0)), t = .55 + .7 * any(n0 + 31), warm = any(n0 + 77); g.set(P('concrete'), [fc[0] * t * (1 + .12 * warm), fc[1] * t, fc[2] * t * (1.05 - .2 * warm)]); pane(x + .012, x + w - .012, y + .01, y + h - .01, .045 + .05 * any(n0 + 5)); x += w; } y += h; }
    }
    else if (k === 'L') { const [t = .1, o = .06, q = o] = m as [number, number, number?]; g.set(P('plaster'), fc); g.beam(at(a, lo, q), at(c, hi, o), t); }
    else if (k === 'R') {
      const o = m[0] as number; g.set(P('plaster'), fc); box(a, c, hi - .06, hi, o - .05, o); box(a, c, lo + .06, lo + .11, o - .04, o); for (const e of [a, c]) if (o > .3) { box(e - .025, e + .025, hi - .06, hi, 0, o); box(e - .025, e + .025, lo + .06, lo + .11, 0, o); }
      if (near) { const j = Math.max(1, Math.round((c - a) / .15)); for (let x = 0; x <= j; x++) { const p = a + (c - a) * x / j; box(p - .014, p + .014, lo, hi, o - .04, o - .012); } }
      if (col) { const w = (p: V3, q: V3) => col.wall(p[0], p[2], q[0], q[2], base + lo, base + hi); w(at(a, 0, o), at(c, 0, o)); w(at(a, 0, 0), at(a, 0, o)); w(at(c, 0, 0), at(c, 0, o)); }
    } else if (k === 'M') {
      const [o, p, q] = m as [number, number, number], A = at(a, lo, o), B = at(c, lo, o), C = at(q, hi, .05), D = at(p, hi, .05), r = Math.hypot(hi - lo, o), t: V3 = [nx * (hi - lo) / r, o / r, nz * (hi - lo) / r]; g.set(P('plaster'), fc); g.quad(A, B, C, D, t, [0, 0, c - a, 0, q - a, r, p - a, r]); col?.quad(A, B, C, D);
      const back = ways.length && hi < top - .3 ? -.1 : -2 /* a room to walk into is right behind it */, e0 = at(a, lo, 0), e1 = at(c, lo, 0); for (const [s, x, y, z] of [[-1, A, D, e0], [1, B, C, e1]] as [number, V3, V3, V3][]) g.tri(x, y, z, [ux * s, 0, uz * s], [0, 0, 1, 0, 1, 1]); g.quad(D, C, at(q, hi, back), at(p, hi, back), [0, 1, 0], UV); g.quad(at(q, lo, back), at(p, lo, back), at(p, hi, back), at(q, hi, back), [-nx, 0, -nz], UV); g.set(P('plaster'), rgb(tone).map(v => v * .55) as V3); g.quad(A, B, e1, e0, [0, -1, 0], UV);
      if (near) { g.set(P('plaster'), fc.map(v => v * .8) as V3); const j = Math.max(1, Math.round((c - a) / .42)); for (let x = 0; x <= j; x++) { const s = x / j, y = a + (c - a) * s, z = p + (q - p) * s; g.beam(at(y, lo, o), at(z, hi, .05), .035); } }
    } else if (k === 'G') {
      const [r, d, roof] = m as [number, number, string], y = lo + .02, o = .45, A = at(a, y, .04), B = at(c, y, .04), R = at(r, hi, .04), a1 = at(a, y, -d), b1 = at(c, y, -d), r1 = at(r, hi, -d); g.set(P('stucco'), fc); g.tri(A, B, R, [nx, 0, nz], [a, 0, c, 0, r, hi - lo]); g.tri(a1, b1, r1, [-nx, 0, -nz], [a, 0, c, 0, r, hi - lo]);
      const e = (p: number, h: number, q: number) => at(p, h, q); g.set(P('shingle'), rgb(roof)); for (const [p, s] of [[a, -1], [c, 1]]) { const w = Math.abs(r - p), l = Math.hypot(w, hi - y), t: V3 = [ux * s * (hi - y) / l, w / l, uz * s * (hi - y) / l], q = p + s * .5, h = y - .5 * (hi - y) / w; g.quad(e(q, h + .14, o), e(r, hi + .14, o), e(r, hi + .14, -d), e(q, h + .14, -d), t, [0, 0, l, 0, l, d, 0, d]); g.quad(e(q, h, o), e(r, hi, o), e(r, hi, -d), e(q, h, -d), [-t[0], -t[1], -t[2]], UV); col?.quad(e(q, h + .14, o), e(r, hi + .14, o), e(r, hi + .14, -d), e(q, h + .14, -d)); }
      g.set(P('plaster'), rgb(m[3] as string ?? '#e6e0d2')); for (const [p, s] of [[a, -1], [c, 1]]) { const w = Math.abs(r - p), q = p + s * .5; g.beam(e(q, y - .5 * (hi - y) / w, o), e(r, hi, o), .26); }
    }
  }
}
/** Where the photo has the shop's sign on this wall, if it has one: the middle, half the width, foot and top. */
export function boardAt(b: BData, s: { x: number; z: number; nx: number; nz: number }, ground: (x: number, z: number) => number): { on: boolean; x?: number; z?: number; w?: number; y0?: number; y1?: number } {
  const n = b.p.length / 2; for (const e of Object.keys(b.fa ?? {})) {
    const i = +e, [ax, az, bx, bz] = [b.p[i * 2], b.p[i * 2 + 1], b.p[(i + 1) % n * 2], b.p[(i + 1) % n * 2 + 1]], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, t = (s.x - ax) * ux + (s.z - az) * uz;
    if (Math.abs((s.x - ax) * s.nx + (s.z - az) * s.nz) > .5 || Math.abs(ux * s.nx + uz * s.nz) > .1 || (t < -.5 || t > L + .5) && !b.fa![i].some(k => k[0] === 'S' && t > k[1] && t < k[2])) continue; // a board can stand beyond the corner
    const q = b.fa![i].filter(k => k[0] === 'S').sort((p, q) => Math.abs((p[1] + p[2]) / 2 - t) - Math.abs((q[1] + q[2]) / 2 - t))[0]; if (!q) return { on: true }; const y = baseOf(ax, az, bx, bz, s.nx, s.nz, ground), a = (q[1] + q[2]) / 2, o = q[6] as number; return { on: true, x: ax + ux * a + s.nx * o, z: az + uz * a + s.nz * o, w: (q[2] - q[1]) / 2, y0: y + q[3], y1: y + q[4] };
  }
  return { on: false };
}
export { baseOf as footing };
/** Heights are from the ground a step out from the wall, its middle value along it. */
function baseOf(ax: number, az: number, bx: number, bz: number, nx: number, nz: number, ground: (x: number, z: number) => number) { return Array.from({ length: 9 }, (_, k) => ground(ax + (bx - ax) * (k + .5) / 9 + nx, az + (bz - az) * (k + .5) / 9 + nz)).sort((p, q) => p - q)[4]; }
/** Hedges before a drawn wall that are too tall for the few leaves of `H`: they grow as the bushes of front yards do. */
const tall = (lo: number, hi: number) => lo < .4 && hi - lo > 1;
export function hedges(all: BData[] | undefined): Bush[] {
  const out: Bush[] = []; for (const b of all ?? []) for (const e in b.fa ?? {}) for (const [k, a, c, lo, hi, hue, o0, o1] of b.fa![e as unknown as number]) if (k === 'H' && tall(lo, hi)) {
    const p = b.p, i = +e * 2, j = (i + 2) % p.length, L = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]), ux = (p[j] - p[i]) / L, uz = (p[j + 1] - p[i + 1]) / L; let turn = 0; for (let q = 0; q < p.length; q += 2) turn += p[q] * p[(q + 3) % p.length] - p[(q + 2) % p.length] * p[q + 1];
    const s = turn > 0 ? 1 : -1, t = (a + c) / 2, o = Math.max(.5, ((o0 as number) + (o1 as number)) / 2); out.push([p[i] + ux * t + uz * s * o, p[i + 1] + uz * t - ux * s * o, hi - lo, c - a, Math.atan2(uz, ux), 0, hue]);
  } return out;
}
