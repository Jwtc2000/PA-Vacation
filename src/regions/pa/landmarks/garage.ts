/** The two-level parking garage between Front Street and Railroad Avenue, from street photos: raw concrete with a pillar every 5.5 m that stands up over the deck, steel cables between the pillars,
 *  dark slats in the openings towards the buses, a steel stair, and the wide low way in from Railroad Avenue. Everything is given in the garage's own u and v (../parkade.ts). */
import type * as THREE from 'three';
import type { V3 } from '../../../world/geo';
import type { Terrain } from '../../../world/types';
import { BAY, DEEP, deckH, END, ROWS, STALL, U0, U1, V0, V1 } from '../parkade';
import { mat, Q, Site } from './build';
import { LOTS } from './lots';

const SLAB = .28, BEAM = .95, WALL: V3 = [116, 114, 107], TOP: V3 = [132, 132, 128], UNDER: V3 = [92, 91, 88], C = '#767369', STEEL = '#8b9092', PAINT = '#cfcfc8';
export const PILLARS = Array.from({ length: 17 }, (_, k) => -44 + k * BAY);
/** The stair at the corner by the buses: its landing, and where it reaches the sidewalk. */ export const STAIR = { u0: U1 + .12, u1: U1 + 1.5, top: -40.4, from: -37, to: -31.2 };

export function garage(T: Pick<Terrain, 'at'>) {
  const s = new Site(LOTS.garage, T), at = (u: number, v: number) => s.at(-u, -v), P = (u: number, y: number, v: number): V3 => [-u, y, -v], D = (u: number, v: number, y = 0): V3 => P(u, deckH(u, v) + y, v);
  /** A block from u, v corner to corner. */
  const st = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, c: string, g = .92, hard = false) => { s.st(-(u0 + u1) / 2, y0, -(v0 + v1) / 2, u1 - u0, y1 - y0, v1 - v0, c, g); if (hard) s.hit(-(u0 + u1) / 2, y0, -(v0 + v1) / 2, u1 - u0, y1 - y0, v1 - v0); };
  const raw = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, c = WALL) => { s.bulk(mat('concrete'), c, -(u0 + u1) / 2, y0, -(v0 + v1) / 2, u1 - u0, y1 - y0, v1 - v0); s.hit(-(u0 + u1) / 2, y0, -(v0 + v1) / 2, u1 - u0, y1 - y0, v1 - v0); };
  const flat = (p: V3[], c: V3, up: number, hard = true) => { const w = p.map(q => s.W(...q)); s.g.set(mat('concrete'), c); s.g.quad(w[0], w[1], w[2], w[3], [0, up, 0], p.flatMap(q => [q[0], q[2]]) as [number, number, number, number, number, number, number, number]); if (hard) s.col.quad(w[0], w[1], w[2], w[3]); };
  /** An upright face along v at u, between two heights that follow the deck. */
  const side = (u: number, v0: number, v1: number, y0: (v: number) => number, y1: (v: number) => number, n: number, hard = true) => { const w = [P(u, y0(v0), v0), P(u, y0(v1), v1), P(u, y1(v1), v1), P(u, y1(v0), v0)].map(q => s.W(...q)), l = v1 - v0; s.g.set(mat('concrete'), WALL); s.g.quad(w[0], w[1], w[2], w[3], s.D(-n, 0, 0), [0, y0(v0), l, y0(v1), l, y1(v1), 0, y1(v0)]); if (hard) s.col.quad(w[0], w[1], w[2], w[3]); };
  /** A paint line on the deck or the floor. */
  const line = (a: [number, number], b: [number, number], w: number, y: (u: number, v: number) => number, c = PAINT) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = -(b[1] - a[1]) / l * w / 2, q = (b[0] - a[0]) / l * w / 2; s.face([[a[0] + p, a[1] + q], [b[0] + p, b[1] + q], [b[0] - p, b[1] - q], [a[0] - p, a[1] - q]].map(([u, v]) => P(u, y(u, v) + .015, v)), c, { g: .9 }); };

  // ---- the deck, its underside, and the paint on it
  const us = [U0, -1.5, 4.5, U1], vs = Array.from({ length: 31 }, (_, i) => V0 + (V1 - V0) * i / 30);
  for (let i = 0; i < 30; i++) for (let j = 0; j < 3; j++) { const a = vs[i], b = vs[i + 1], u = us[j], w = us[j + 1]; flat([D(u, a), D(w, a), D(w, b), D(u, b)], TOP, 1); if (a < END) flat([D(u, a, -SLAB), D(w, a, -SLAB), D(w, b, -SLAB), D(u, b, -SLAB)], UNDER, -1); }
  for (const r of ROWS) for (let k = 0; k <= r.n; k++) { const v = r.from + k * STALL; line([r.u - DEEP / 2, v], [r.u + DEEP / 2, v], .1, deckH); }
  for (let u = U0 + .5; u < U1 - .4; u += .72) line([u, V0 + .5], [Math.min(U1 - .4, u + 1.6), V0 + .5 + 5 * Math.min(1, (U1 - .4 - u) / 1.6)], .16, deckH);

  // ---- the pillars, and what is between them on the long sides
  for (const v of PILLARS) { raw(U0 - .15, U0 + .3, v - .3, v + .3, Math.min(at(U0, v), at(U0 - 1.2, v)) - .6, deckH(U0, v) + 1.25); raw(U1 - .35, U1 + .12, v - .4, v + .4, Math.min(at(U1, v), at(U1 + 1.2, v)) - .6, deckH(U1, v) + 1.3); }
  for (let k = 0; k + 1 < PILLARS.length; k++) {
    const a = PILLARS[k], b = PILLARS[k + 1], g = Math.min(at(U0 - 1, a), at(U0 - 1, b), at(U0, a), at(U0, b)) - .6, e = Math.min(at(U1 + 1, a), at(U1 + 1, b), at(U1, a), at(U1, b)) - .6, sill = Math.max(at(U1 + 1, a), at(U1 + 1, b)) + .95;
    // a plain wall towards the empty lot
    side(U0, a, b, () => g, v => deckH(U0, v) + .2, -1); side(U0 + .2, a, b, () => g, v => deckH(U0, v) + .2, 1, false); s.face([P(U0, deckH(U0, a) + .2, a), P(U0 + .2, deckH(U0, a) + .2, a), P(U0 + .2, deckH(U0, b) + .2, b), P(U0, deckH(U0, b) + .2, b)], C);
    // towards the buses: a low wall, slats in the opening while there is one, and the edge of the deck
    const head = (v: number) => deckH(U1, v) - .5, open = Math.min(head(a), head(b)) - sill > .25; side(U1, a, b, () => e, v => open ? sill : deckH(U1, v) + .2, 1); side(U1 - .2, a, b, () => e, v => open ? sill : deckH(U1, v) + .2, -1, false);
    if (open) { s.face([P(U1, sill, a), P(U1, sill, b), P(U1 - .2, sill, b), P(U1 - .2, sill, a)], C); side(U1 + .02, a, b, head, v => deckH(U1, v) + .2, 1); side(U1 - .25, a, b, head, v => deckH(U1, v) + .2, -1, false); s.face([P(U1 + .02, deckH(U1, a) + .2, a), P(U1 - .25, deckH(U1, a) + .2, a), P(U1 - .25, deckH(U1, b) + .2, b), P(U1 + .02, deckH(U1, b) + .2, b)], C);
      const y1 = Math.min(head(a), head(b)); for (let y = sill + .1; y < y1; y += .16) st(U1 - .16, U1 - .06, a + .4, b - .4, y, y + .05, '#2d2f30', .7); s.col.quad(s.W(...P(U1 - .1, sill, a)), s.W(...P(U1 - .1, sill, b)), s.W(...P(U1 - .1, y1, b)), s.W(...P(U1 - .1, y1, a))); }
    // steel cables from pillar to pillar, with a thin post half way
    for (const u of [U0 + .1, U1 - .12]) { if (u > 0 && b > STAIR.top && a < STAIR.from + 1) continue; cables([u, a], [u, b]); }
  }
  /** Five cables, and a wall that nobody can see in their place. */
  function cables(a: [number, number], b: [number, number]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), A = D(...a), B = D(...b), r = Math.atan2(-(B[2] - A[2]), B[0] - A[0]), t = Math.atan2(B[1] - A[1], l), m: V3 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
    for (const h of [.35, .53, .71, .89, 1.07]) s.k.box(l, .018, .018, { p: [m[0], m[1] + h, m[2]], r: [0, r, t], c: STEEL, g: .4, m: .5 }); s.k.box(.06, 1.1, .06, { p: [m[0], m[1] + .55, m[2]], c: STEEL, g: .5, m: .4 });
    s.col.quad(s.W(A[0], A[1] - .1, A[2]), s.W(B[0], B[1] - .1, B[2]), s.W(B[0], B[1] + 1.3, B[2]), s.W(A[0], A[1] + 1.3, A[2]));
  }

  // ---- the way in from Railroad Avenue: a deep stained beam between two heavy corners, a yellow board and a row of chains
  { const y = deckH(1.7, V0), g = at(1.7, V0 - 1) - .6, d = V0 + .45; raw(U1 - 1.75, U1 - .35, V0, d, g, y - .1); raw(U0 + .3, U0 + 2.1, V0, d, g, y - .1); raw(U1 - .95, U1 + .12, V0, d + .3, g, y + 1.35); raw(U0 - .15, U0 + .85, V0, d + .3, g, y + 1.2);
    raw(U0 + .3, U1 - .35, V0 - .03, V0 + .4, y - BEAM, y + .16); for (let i = 0; i < 70; i++) { const u = U0 + .9 + i * .225 + (i * 13 % 7) * .02, h = .1 + (i * 37 % 23) / 23 * .4; st(u, u + .04 + (i % 4) * .035, V0 - .034 - (i % 3) * .002, V0 - .02, y + .16 - h, y + .16, i % 3 ? '#6e6b63' : '#7f7c73', .98); }
    st(.6, 3.1, V0 - .1, V0 - .05, y - BEAM + .06, y - BEAM + .34, '#d8b52a', .7); s.pic(-1.85, y - BEAM + .2, -(V0 - .11), 0, 2.4, .24, 512, (c, w, h) => { c.fillStyle = '#d8b52a'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1a18'; c.font = `bold ${h * .8}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LOW CLEARANCE  7\' 4"', w / 2, h * .54, w * .94); });
    for (let u = U0 + 2.4; u < U1 - 2; u += .5) st(u, u + .025, V0 + .1, V0 + .125, y - BEAM - .14, y - BEAM, '#b9a13a', .6);
    const us2 = [U0 + .5, -1.4, 4.5, U1 - .5]; for (let i = 0; i < 3; i++) cables([us2[i], V0 + .2], [us2[i + 1], V0 + .2]); for (const u of [-1.4, 4.5]) raw(u - .12, u + .12, V0 + .05, V0 + .35, y - .1, y + 1.2);
    // the black steel frame that stands at the corner of the empty lot
    const f = at(U0 - 1.2, V0 + .4); for (const u of [U0 - 1.75, U0 - .3]) st(u, u + .14, V0 + .3, V0 + .44, f - .2, f + 4.3, '#1d1e1f', .6, true); for (const h of [2.9, 4.2]) st(U0 - 1.75, U0 - .16, V0 + .3, V0 + .44, f + h, f + h + .14, '#1d1e1f', .6); }

  // ---- the covered level: floor paint, columns between the stalls, beams, lamps, and the wall against the hill
  { const y0 = (u: number, v: number) => at(u, v) + .02; for (let i = 0; i < PILLARS.length && PILLARS[i] < END - 1; i++) { const v = PILLARS[i]; if (i) st(U0 + .2, U1 - .2, v - .2, v + .2, deckH(U0, v) - SLAB - .3, deckH(U0, v) - SLAB + .1, '#6a6862', .95); if (i) for (const u of [-1.7, 5.1]) raw(u - .22, u + .22, v - .22, v + .22, at(u, v) - .4, deckH(u, v) - SLAB - .1); }
    for (let v = -41; v < END - 1; v += STALL) for (const u of [-4.4, 7.8]) line([u - 2.4, v], [u + 2.4, v], .1, y0); raw(U0 + .2, U1 - .2, END, END + .25, at(1.7, END) - .8, deckH(1.7, END) - SLAB + .06, UNDER);
    for (let v = -39; v < END; v += 11) for (const u of [-4.4, 1.7, 7.8]) s.k.box(1.2, .07, .16, { p: [-u, deckH(u, v) - SLAB - .05, -v], c: '#e9eef0', g: .4, e: 1.6 }); }

  // ---- the end at Front Street: level with the sidewalk and open, but for one length of wall at the right
  { for (let u = U0; u < U1; u += 2.2) { const w = Math.min(U1, u + 2.2), q = (a: number) => Math.max(at(a, V1 + .9), -9); flat([D(u, V1), D(w, V1), P(w, q(w) + .02, V1 + .9), P(u, q(u) + .02, V1 + .9)], TOP, 1); }
    raw(U1 - 3.4, U1 - .3, V1 - .3, V1, at(9, V1) - .4, deckH(9, V1) + .25); cables([U1 - 3.3, V1 - .15], [U1 - .3, V1 - .15]); raw(U1 - 3.6, U1 - 3.2, V1 - .4, V1, at(7, V1) - .4, deckH(7, V1) + 1.2); }

  // ---- the steel stair down to the buses
  { const { u0, u1, top, from, to } = STAIR, y = deckH(U1, from), foot = at((u0 + u1) / 2, to) + .02, n = Math.round((y - foot) / .17), r = (y - foot) / n, d = (to - from) / n, m = -(u0 + u1) / 2, w = u1 - u0; st(u0 - .5, u1, top, from, y - .14, y, '#7d8182', .7, true); for (const v of [top + .1, from - .15]) st(u1 - .14, u1 - .02, v, v + .12, at(u1, v) - .2, y, STEEL, .5, true);
    for (let k = 0; k < n; k++) s.st(m, y - (k + 1) * r - .04, -(from + (k + .5) * d), w - .1, .045, d + .02, '#7d8182', .7); s.col.quad(s.W(-u0, y, -from), s.W(-u1, y, -from), s.W(-u1, foot, -to), s.W(-u0, foot, -to));
    for (const u of [u0 + .03, u1 - .03]) { s.face([P(u, y + .02, from), P(u, foot + .1, to), P(u, foot - .14, to), P(u, y - .24, from)], STEEL, { g: .5 }); s.rail(P(u, y, from), P(u, foot, to), 1.05, 1.3, STEEL); s.col.quad(s.W(-u, y, -from), s.W(-u, foot, -to), s.W(-u, foot + 1.3, -to), s.W(-u, y + 1.3, -from)); }
    s.rail(P(u1 - .05, y, top), P(u1 - .05, y, from), 1.05, .9, STEEL); s.rail(P(u0, y, top + .05), P(u1, y, top + .05), 1.05, .7, STEEL); s.col.quad(s.W(-u1, y, -top), s.W(-u1, y, -from), s.W(-u1, y + 1.3, -from), s.W(-u1, y + 1.3, -top)); s.col.quad(s.W(-u0, y, -top), s.W(-u1, y, -top), s.W(-u1, y + 1.3, -top), s.W(-u0, y + 1.3, -top));
    cables([U1 - .12, PILLARS[0]], [U1 - .12, top]); cables([U1 - .12, from + .1], [U1 - .12, PILLARS[2]]); }

  // ---- lamps on tall poles, and the blue boards that say what this is
  for (const [u, v] of [[U1 - .75, -37.6], [U1 - .75, 11.9], [U0 + .75, -10.4], [U0 + .75, 33.9]]) { const y = deckH(u, v), e = u > 0 ? -1 : 1; st(u - .33, u + .33, v - .33, v + .33, y, y + 1.05, C, .92, true); s.k.cyl(.06, .09, 6.6, { p: [-u, y + 4.2, -v], c: '#3a3027', g: .6 }, 10); s.k.box(.62, .13, .34, { p: [-(u + e * .3), y + 7.5, -v], c: '#3a3027', g: .6 }); s.k.box(.46, .02, .24, { p: [-(u + e * .3), y + 7.43, -v], c: '#fff1cf', e: 3 }); }
  const board = (u: number, v: number, foot: number, up: number, a: number, w: number, h: number, small: string) => { st(u - .045, u + .045, v - .045, v + .045, foot, foot + up, STEEL, .5); for (const e of [0, Math.PI]) { const S = s.side(-u, -v, a + e); S.p(0, foot + up - h / 2 - .1, .06, w, h, .03, '#27407c'); const p = S.L(0, .08); s.pic(p[0], foot + up - h / 2 - .1, p[1], a + e, w, h, 512, (c, W, H2) => { c.fillStyle = '#27407c'; c.fillRect(0, 0, W, H2); c.strokeStyle = c.fillStyle = '#eef0f2'; c.lineWidth = H2 * .02; c.strokeRect(H2 * .04, H2 * .04, W - H2 * .08, H2 * .92); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `bold ${H2 * .27}px Arial, sans-serif`; c.fillText(small ? 'COVERED' : 'PUBLIC', W / 2, H2 * .24, W * .86); c.fillText('PARKING', W / 2, H2 * .54, W * .86); c.font = `${H2 * .15}px Arial, sans-serif`; c.fillText(small || 'Upper level', W / 2, H2 * .81, W * .86); }); } };
  board(U0 + 3.6, V0 - 1.2, at(U0 + 3.6, V0 - 1.2), 5, Q, 1.15, 1, 'Enter here'); board(U0 + .55, V1 - 1, deckH(U0, V1 - 1), 2.5, 0, .9, .8, '');
  s.st(-(U0 + 2.6), at(U0 + 2.6, V0 - .5), -(V0 - .35), .55, 1.35, .4, '#6f7a7d', .7);
  return s;
}
export const buildGarage = (T: Terrain, arch: THREE.Material) => garage(T).finish('Front Street parking garage', arch, 52, 0, 0);
