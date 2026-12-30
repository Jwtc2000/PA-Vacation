/** What the fronts of Port Angeles houses have: porches set back under the main roof, little gabled roofs over the front door, upstairs decks and shutters. Which house has what was read from street
 *  photos, or drawn in the shares seen there (tools/pa/make_porches.py). */
import type { BData } from '../../world/types';
import type { Col, Geo, V3 } from '../../world/geo';
import { REGION } from '../../core/region';
import { GLASS, layer, PLAIN } from '../../world/spec';
import { hash, pts } from '../../world/types';
import { drawn } from './facades';

const P = (l: Parameters<typeof layer>[0]) => PLAIN + layer(l), WHITE: V3 = [230, 227, 218], WOOD: V3 = [150, 98, 60], DARK: V3 = [62, 52, 46], CONCRETE: V3 = [168, 164, 156];
/** A porch: edge of the outline, from and to in metres along it, how deep, 0 posts and rail, 1 thick piers and rail, 2 posts, 3 thick piers. */
export type Porch = [number, number, number, number, 0 | 1 | 2 | 3];
/** An upstairs deck: edge, from, to, 0 white, 1 wood, 2 dark. */
export type Deck = [number, number, number, 0 | 1 | 2];
const wall = (b: BData, e: number) => { const q = pts(b.p), [ax, az] = q[e], [cx, cz] = q[(e + 1) % q.length], L = Math.hypot(cx - ax, cz - az), ux = (cx - ax) / L, uz = (cz - az) / L; let A = 0; q.forEach(([x, z], i) => { const [x2, z2] = q[(i + 1) % q.length]; A += x * z2 - x2 * z; }); const s = A > 0 ? 1 : -1; return { ax, az, ux, uz, nx: uz * s, nz: -ux * s, L }; };

/** The porch as an opening at the ground: an outline with no wall there, and the walls behind it. Same shape as the passages under campus buildings (BData.ov).
 *  from: gets the edge of the house's own outline that each edge of the new one is part of. */
export function recess(b: BData, from: number[] = []): NonNullable<BData['ov']> | undefined {
  if (!b.po) return undefined; const [e, s0, s1, d] = b.po, { ax, az, ux, uz, nx, nz, L } = wall(b, e), q = pts(b.p), n = q.length, at = (s: number, i: number): [number, number] => [ax + ux * s - nx * i, az + uz * s - nz * i];
  const open0 = s0 < .01, open1 = s1 > L - .01, out: [number, number][] = [], hi: number[] = [], A = at(s0, 0), B = at(s1, 0), Ai = at(s0, d), Bi = at(s1, d), long = (i: number) => { const [x, z] = q[i], [x2, z2] = q[(i + 1) % n]; return Math.hypot(x2 - x, z2 - z); };
  for (let i = 0; i < n; i++) {
    out.push(q[i]); from.push(i); const next = (i + 1) % n;
    if (i === e) { if (!open0) { out.push(A); from.push(i); } hi.push(out.length - 1); if (!open1) { out.push(B); from.push(i); } }
    else if (open0 && next === e) { if (long(i) > d + .05) { out.push(Ai); from.push(i); } hi.push(out.length - 1); }          // the porch turns the corner
    else if (open1 && i === (e + 1) % n) { hi.push(out.length - 1); if (long(i) > d + .05) { out.push(Bi); from.push(i); } }
  }
  const w = [[...Ai, ...Bi, nx, nz]]; if (!open0) w.push([...A, ...Ai, ux, uz]); if (!open1) w.push([...Bi, ...B, -ux, -uz]);
  return { n: 1, p: out.flat(), hi, w, o: [{ p: [A, B, Bi, Ai].flat() }] };
}
/** Which stretches of the outline have no wall at the ground, by edge: from and to in metres. */
export function openings(b: BData) {
  const o = new Map<number, [number, number]>(); if (!b.po) return o; const [e, s0, s1, d] = b.po, n = b.p.length / 2, L = wall(b, e).L; o.set(e, [s0, s1]);
  if (s0 < .01) { const k = (e + n - 1) % n, l = wall(b, k).L; o.set(k, [Math.max(0, l - d), l]); } if (s1 > L - .01) o.set((e + 1) % n, [0, d]); return o;
}
/** A stretch of wall cut where the porch is open: [from, to, whether it is open]. */
export const cut = (a: number, b: number, o?: [number, number]): [number, number, boolean][] => !o ? [[a, b, false]] : ([[a, Math.min(b, o[0]), false], [Math.max(a, o[0]), Math.min(b, o[1]), true], [Math.max(a, o[1]), b, false]] as [number, number, boolean][]).filter(q => q[1] - q[0] > .02);
/** The wall behind the porch, where the front door is. */
export function behind(b: BData) { if (!b.po) return null; const [e, s0, s1, d] = b.po, { ax, az, ux, uz, nx, nz } = wall(b, e); return { ax: ax + ux * s0 - nx * d, az: az + uz * s0 - nz * d, ux, uz, nx, nz, L: s1 - s0, d }; }

type Ground = (x: number, z: number) => number;
/** Rail with its balusters from one place to another, at a height. */
function rail(g: Geo, A: [number, number], B: [number, number], y: number, near: boolean) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < .35) return; const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2;
  g.box(mx, y + .84, mz, L, .07, .09, ux, uz, true); g.box(mx, y + .1, mz, L, .06, .06, ux, uz, true); if (!near) return;
  const n = Math.max(2, Math.round(L / .17)); for (let i = 1; i < n; i++) { const t = i / n * L, x = A[0] + ux * t, z = A[1] + uz * t; for (const s of [1, -1]) g.quad([x - ux * .02, y + .15, z - uz * .02], [x + ux * .02, y + .15, z + uz * .02], [x + ux * .02, y + .85, z + uz * .02], [x - ux * .02, y + .85, z - uz * .02], [-uz * s, 0, ux * s], [0, 0, .04, 0, .04, .7, 0, .7]); }
}
/** What a porch stands on and what holds up its roof, in its own frame: along the wall from s0 to s1, and in from its front edge to the wall behind it, d. l, r: open at that end too. door: where the steps come up. */
interface Stand { at: (s: number, o: number) => [number, number]; ux: number; uz: number; s0: number; s1: number; d: number; l: boolean; r: boolean; kind: number; door: number | null }
function stand(b: BData, g: Geo, col: Col | null, near: boolean, q: Stand, floor: number, under: number, ground: Ground, open = false) {
  const { at, ux, uz, s0, s1, d, l, r, kind, door } = q, W = s1 - s0, thick = kind === 1 || kind === 3, trim = b.op || hash(b.i, 151) < .8 ? WHITE : DARK;
  const [mx, mz] = at((s0 + s1) / 2, d / 2 - .04), around = [[s0, 0], [s1, 0], [s0, d], [s1, d]].map(([s, o]) => ground(...at(s, o))), low = Math.min(...around) - .4, up = Math.max(floor - .02, Math.min(floor + .06, Math.max(...around) + .03)); g.set(P('concrete'), CONCRETE); g.box(mx, low, mz, W, up - low, d + .08, ux, uz); col?.box(mx, low, mz, W, up - low, d, ux, uz);
  const skirt = hash(b.i, 173); if (floor - low > .75 && skirt < .8) { // boards around the foot of the porch: siding like the house, or upright boards
    const c = parseInt(b.c.slice(1), 16); if (skirt < .5) g.set(P('siding'), [c >> 16, (c >> 8) & 255, c & 255]); else g.set(P('planks'), trim === DARK ? DARK : [186, 182, 172]); g.box(mx, low, mz, W + .02, up - .1 - low, d + .12, ux, uz); }
  if (kind > 3) return; g.set(P('plaster'), trim); const beam = (s: number, o: number, w: number, d: number) => { const [x, z] = at(s, o); g.box(x, under - .05, z, w, .26, d, ux, uz, true); }; if (!open) { beam((s0 + s1) / 2, .04, W, .14); if (l) beam(s0 + .04, d / 2, .14, d); if (r) beam(s1 - .04, d / 2, .14, d); }
  // the posts, with room for the steps in front of the door
  const gap: [number, number] = door === null ? [s1, s1] : [door - .75, door + .75], edge = .14, n = Math.max(1, Math.round(W / 2.9)), S = Array.from({ length: n + 1 }, (_, i) => s0 + edge + (W - edge * 2) * i / n).map(s => s > gap[0] && s < gap[1] ? (s - gap[0] < gap[1] - s ? Math.max(s0 + edge, gap[0]) : Math.min(s1 - edge, gap[1])) : s).filter((s, i, a) => i === 0 || s - a[i - 1] > .4);
  const post = (s: number, o: number) => { const [x, z] = at(s, o); if (open) { g.set(P('plaster'), trim); g.box(x, floor - .05, z, .11, 1.08, .11, ux, uz, true); return; } if (thick) { g.set(P('stone'), [150, 140, 128]); g.box(x, floor - .3, z, .46, 1.25, .46, ux, uz); g.set(P('plaster'), trim); g.box(x, floor + .95, z, .54, .07, .54, ux, uz, true); g.box(x, floor + 1.02, z, .28, under - floor - 1.02, .28, ux, uz); } else { g.set(P('plaster'), trim); g.box(x, floor - .05, z, .13, under - floor + .05, .13, ux, uz); if (near) { g.box(x, floor - .02, z, .2, .16, .2, ux, uz); g.box(x, under - .14, z, .2, .14, .2, ux, uz, true); } } col?.box(x, floor, z, .2, under - floor, .2, ux, uz); };
  for (const s of S) post(s, edge); if (l && d > 1.9) post(s0 + edge, d - edge); if (r && d > 1.9) post(s1 - edge, d - edge);
  if (kind > 1) return; g.set(P('plaster'), trim); const a = s0 + edge;
  for (const [p, q] of [[a, gap[0]], [gap[1], s1 - edge]] as const) if (q - p > .4) { rail(g, at(p, edge), at(q, edge), floor, near); const [x, z] = at((p + q) / 2, edge); col?.box(x, floor, z, q - p, .9, .08, ux, uz); }
  if (l) rail(g, at(s0 + edge, edge), at(s0 + edge, d), floor, near); if (r) rail(g, at(s1 - edge, edge), at(s1 - edge, d), floor, near);
}
/** floor: height of the porch floor. under: of its ceiling. */
export function porch(b: BData, g: Geo, col: Col | null, near: boolean, floor: number, under: number, ground: Ground) {
  if (!b.po) return; const [e, s0, s1, d, kind] = b.po, { ax, az, ux, uz, nx, nz, L } = wall(b, e);
  stand(b, g, col, near, { at: (s, o) => [ax + ux * s - nx * o, az + uz * s - nz * o], ux, uz, s0, s1, d, l: s0 < .01, r: s1 > L - .01, kind, door: doorAt(b) }, floor, under, ground);
}
/** A porch that stands out from the wall under a roof of its own (tools/pa/photo_porches.py): edge of the outline, from and to in metres along it, how far out, 0 to 3 as for Porch, 4 closed in with walls or 5 a bay window,
 *  roof 0 gable, 1 slope, 2 slope with slanted ends, 3 none, and how high the roof rises. */
export type Front = [number, number, number, number, 0 | 1 | 2 | 3 | 4 | 5, 0 | 1 | 2 | 3, number];
/** The porch in front of a place on a wall. */
export const inFront = (b: BData, e: number, s: number) => b.pf?.find(q => q[0] === e && s > q[1] + .3 && s < q[2] - .3);
/** Its floor from above. */
export const frontFloor = (b: BData, q: Front) => { const { ax, az, ux, uz, nx, nz } = wall(b, q[0]), at = (s: number, o: number) => [ax + ux * s + nx * o, az + uz * s + nz * o]; return [at(q[1], 0), at(q[2], 0), at(q[2], q[3]), at(q[1], q[3])].flat(); };
/** eave: height of the house's own eave. over: height of its roof over a place. */
export function frontPorch(b: BData, q: Front, g: Geo, col: Col | null, near: boolean, floor: number, eave: number, ground: Ground, shingle: V3, over: (x: number, z: number) => number) {
  const [e, s0, s1, D, kind, roof, rise] = q, { ax, az, ux, uz, nx, nz } = wall(b, e), W = s1 - s0, mid = (s0 + s1) / 2, at = (s: number, o: number): [number, number] => [ax + ux * s + nx * o, az + uz * s + nz * o], p = (s: number, o: number, h: number): V3 => { const [x, z] = at(s, o); return [x, h, z]; };
  floor = Math.max(floor, ground(...at(mid, 1)) + .03); const way = b.en?.find(w => { const t = (w[0] - ax) * ux + (w[1] - az) * uz; return Math.abs((w[0] - ax) * nx + (w[1] - az) * nz) < .4 && t > s0 + .3 && t < s1 - .3; }), door = way ? (way[0] - ax) * ux + (way[1] - az) * uz : null, c = parseInt(b.c.slice(1), 16), paint: V3 = [c >> 16, (c >> 8) & 255, c & 255], clad = () => g.set(P(b.sd === 2 ? 'stucco' : 'siding'), paint);
  // under an eave the slope goes on where the house's own roof ends; otherwise it leans on the wall
  const low = roof === 1 || roof === 2, ends = over(...at(mid, -.3)) < eave + .6, from = low && ends && eave - floor < 3.2 ? .4 : 0, hi = from ? eave - .2 : floor + 2.62 + rise, lo = low ? Math.min(floor + 2.62, hi - (D - from) * .12) : Math.min(floor + 2.62, eave), under = lo - .2, trim = WHITE;
  if (kind !== 5) stand(b, g, col, near, { at: (s, o) => at(s, D - o), ux, uz, s0, s1, d: D, l: true, r: true, kind, door }, floor, under, ground, roof === 3);
  if (kind === 5) { // a bay window: windows on three sides over a wall down to the ground
    const y = Math.min(ground(...at(s0, D)), ground(...at(s1, D))) - .3, x = at(mid, D / 2), n = Math.max(1, Math.round((W - .3) / 1.05)), w = (W - .3) / n; clad(); g.box(x[0], y, x[1], W, lo - y, D, ux, uz); col?.box(x[0], y, x[1], W, lo - y, D, ux, uz);
    const light = (a: V3, c: V3, X: number, Z: number, len: number) => { g.set(P('plaster'), trim); g.box((a[0] + c[0]) / 2, a[1] - .08, (a[2] + c[2]) / 2, side(X) ? len + .16 : .07, c[1] - a[1] + .16, side(X) ? .07 : len + .16, ux, uz, true); g.set(GLASS, [54, 60, 64], len, 1.3, 1.7); g.wall(a[0] + X * .045, a[2] + Z * .045, c[0] + X * .045, c[2] + Z * .045, a[1], c[1], X, Z, a[1]); }, side = (X: number) => X === nx;
    const y0 = floor + .7, y1 = Math.min(lo - .22, y0 + 1.45); for (let i = 0; i < n; i++) light(p(s0 + .15 + i * w + .08, D, y0), p(s0 + .15 + (i + 1) * w - .08, D, y1), nx, nz, w - .16);
    if (D > .5) { light(p(s0, .12, y0), p(s0, D - .12, y1), -ux, -uz, D - .24); light(p(s1, D - .12, y0), p(s1, .12, y1), ux, uz, D - .24); }
  }
  if (kind === 4) { // walls round it, with a way in
    const w = (s: number, o: number, y0: number, y1: number, len: number, dep: number) => { const [x, z] = at(s, o); clad(); g.box(x, y0, z, len, y1 - y0, dep, ux, uz); col?.box(x, y0, z, len, y1 - y0, dep, ux, uz); }, y = floor - .05, a = Math.max(s0 + .15, (door ?? mid) - .55), z = Math.min(s1 - .15, (door ?? mid) + .55);
    w(s0 + .06, D / 2, y, lo, .12, D); w(s1 - .06, D / 2, y, lo, .12, D); if (a - s0 > .2) w((s0 + a) / 2, D - .06, y, lo, a - s0, .12); if (s1 - z > .2) w((s1 + z) / 2, D - .06, y, lo, s1 - z, .12); w((a + z) / 2, D - .06, floor + 2.1, lo, z - a, .12);
    g.set(P('plaster'), trim); for (const s of [a, z]) g.box(...at2(at(s, D + .01), y), .1, 2.2, .06, ux, uz); g.box(...at2(at((a + z) / 2, D + .01), floor + 2.08), z - a + .1, .1, .06, ux, uz, true);
    const pane = (m: number, o: number, len: number, side: number) => { if (len < .55) return; const l = Math.min(len, 1.5) / 2, [x0, z0] = side ? at(m, o - l) : at(m - l, o), [x1, z1] = side ? at(m, o + l) : at(m + l, o), X = side ? ux * side : nx, Z = side ? uz * side : nz; g.set(P('plaster'), trim); g.box((x0 + x1) / 2 - X * .02, floor + .86, (z0 + z1) / 2 - Z * .02, l * 2 + .16, 1.18, .05, side ? nx : ux, side ? nz : uz, true); g.set(GLASS, [54, 60, 64], l * 2, 1.02, 1.7); g.wall(x0 + X * .012, z0 + Z * .012, x1 + X * .012, z1 + Z * .012, floor + .94, floor + 1.96, X, Z, floor + .94); };
    pane((s0 + a) / 2, D, a - s0 - .5, 0); pane((s1 + z) / 2, D, s1 - z - .5, 0); if (D > 1.3) { pane(s0, D / 2, D - .7, -1); pane(s1, D / 2, D - .7, 1); }
  }
  if (roof === 3) return; const V = .25, front = D + .25, tile = () => g.set(P(b.sm ? 'stucco' : 'shingle'), shingle), drop = (v: V3, k: number): V3 => [v[0], v[1] - k, v[2]], white = () => g.set(P('plaster'), trim);
  white(); g.quad(p(s0, 0, under + .2), p(s1, 0, under + .2), p(s1, D, under + .2), p(s0, D, under + .2), [0, -1, 0], [0, 0, W, 0, W, D, 0, D]);
  if (roof === 0) {
    const top = lo + rise, H = W / 2, sl = rise / H, len = Math.hypot(H + V, (H + V) * sl), nl = Math.hypot(1, sl); let back = 0; while (back < 5 && over(...at(mid, -back)) < top) back += .25; if (over(...at(mid, -back)) < top) back = 0; // up the slope of the main roof until that covers the ridge
    for (const s of [-1, 1]) {
      const A = p(mid + s * (H + V), 0, lo - V * sl), B = p(mid + s * (H + V), front, lo - V * sl), C = p(mid, front, top), E = p(mid, 0, top), n: V3 = [ux * s * sl / nl, 1 / nl, uz * s * sl / nl], F = p(mid, -back, top); tile(); g.quad(A, B, C, E, n, [0, 0, front, 0, front, len, 0, len]); if (back) g.tri(A, E, F, n, [0, 0, 0, len, -back, len]); col?.quad(A, B, C, E);
      white(); g.quad(drop(A, .06), drop(B, .06), drop(C, .06), drop(E, .06), [-n[0], -n[1], -n[2]], [0, 0, front, 0, front, len, 0, len]); g.quad(drop(B, .17), drop(C, .17), C, B, [nx, 0, nz], [0, 0, len, 0, len, .17, 0, .17]); g.quad(drop(A, .14), drop(B, .14), B, A, [ux * s, 0, uz * s], [0, 0, front, 0, front, .14, 0, .14]);
    }
    clad(); g.tri(p(s0, D - .02, lo), p(s1, D - .02, lo), p(mid, D - .02, top), [nx, 0, nz], [0, 0, W, 0, H, rise]); return;
  }
  const run = front - from, side = roof === 2 ? Math.min(run, W / 2 + V) : 0, A = p(s0 - V, front, lo - .04), B = p(s1 + V, front, lo - .04), C = p(s1 + V - side, from, hi), E = p(s0 - V + side, from, hi), l = Math.hypot(run, hi - lo), n: V3 = [nx * (hi - lo) / l, run / l, nz * (hi - lo) / l];
  tile(); g.quad(A, B, C, E, n, [0, 0, W + V * 2, 0, W + V * 2 - side, l, side, l]); col?.quad(A, B, C, E); white(); g.quad(drop(A, .06), drop(B, .06), drop(C, .06), drop(E, .06), [-n[0], -n[1], -n[2]], [0, 0, W, 0, W, l, 0, l]); g.quad(drop(A, .16), drop(B, .16), B, A, [nx, 0, nz], [0, 0, W, 0, W, .16, 0, .16]);
  for (const s of [-1, 1]) { const a = s < 0 ? A : B, k = s < 0 ? E : C, f = p(mid + s * (W / 2 + V), from, side ? lo - .04 : hi); if (side) { const m = Math.hypot(side, hi - lo); tile(); g.tri(a, f, k, [ux * s * (hi - lo) / m, side / m, uz * s * (hi - lo) / m], [0, 0, run, 0, 0, m]); white(); g.quad(drop(a, .16), drop(f, .16), f, a, [ux * s, 0, uz * s], [0, 0, run, 0, run, .16, 0, .16]); }
    else { white(); g.quad(drop(a, .16), drop(k, .16), k, a, [ux * s, 0, uz * s], [0, 0, run, 0, run, .16, 0, .16]); clad(); const e = mid + s * (W / 2 - .02); g.quad(p(e, from, lo - .02), p(e, D - .05, lo - .02), p(e, D - .05, lo + (hi - lo) * .06), p(e, from, hi - .07), [ux * s, 0, uz * s], [0, 0, D, 0, D, .1, 0, hi - lo]); } }
}
/** Where along the edge the front door stands; behind a porch it is a place between two windows, as shared out by the wall's bays. */
/** Where the front door is along a porch's edge: where a photo has it, or between two bays. */
export function doorAt(b: BData) { const r = b.po; if (r && b.en?.length && drawn(b, r[0])) { const { ax, az, ux, uz } = wall(b, r[0]), e = b.en.find(q => q[4]) ?? b.en[0]; return Math.min(r[2] - .6, Math.max(r[1] + .6, (e[0] - ax) * ux + (e[1] - az) * uz)); } const n = r ? Math.max(1, r[2] - r[1] < 2.05 ? 0 : Math.round((r[2] - r[1]) / 3.1)) : 0; return !r ? null : n > 1 ? r[1] + (r[2] - r[1]) * Math.round(n / 2) / n : r[2] - .85; }

/** A little gabled roof over the front door: 1 on brackets, 2 on two posts. x, z: the door's sill; y: the floor. */
export function hood(b: BData, g: Geo, x: number, z: number, ux: number, uz: number, nx: number, nz: number, y: number, tall: number, D: number, shingle: V3, siding: () => void) {
  const posts = b.hd === 2, W = posts ? 1.25 : .95, out = posts ? D + .12 : .95, lo = y + 2.32, rise = Math.min(.62, Math.max(.3, tall - 2.4)), over = .16, p = (a: number, o: number, h: number): V3 => [x + ux * a + nx * o, h, z + uz * a + nz * o], sl = rise / W, len = Math.hypot(W + over, (W + over) * sl);
  for (const s of [-1, 1]) {
    const A = p(s * (W + over), 0, lo - over * sl), B = p(s * (W + over), out, lo - over * sl), C = p(0, out, lo + rise), E = p(0, 0, lo + rise), nl = Math.hypot(1, sl), n: V3 = [ux * s * sl / nl, 1 / nl, uz * s * sl / nl], down = (v: V3, k: number): V3 => [v[0], v[1] - k, v[2]];
    g.set(P('shingle'), shingle); g.quad(A, B, C, E, n, [0, 0, out, 0, out, len, 0, len]); g.set(P('plaster'), WHITE); g.quad(down(A, .06), down(B, .06), down(C, .06), down(E, .06), [-n[0], -n[1], -n[2]], [0, 0, out, 0, out, len, 0, len]);
    g.quad(down(B, .14), down(C, .14), C, B, [nx, 0, nz], [0, 0, len, 0, len, .14, 0, .14]); g.quad(down(A, .12), down(B, .12), B, A, [ux * s, 0, uz * s], [0, 0, out, 0, out, .12, 0, .12]);
    if (posts) { const q = p(s * (W - .12), out - .14, 0); g.box(q[0], y - .04, q[2], .13, lo - y + .06, .13, ux, uz); const m = p(s * (W - .06), out / 2, 0); g.box(m[0], lo - .1, m[2], .1, .14, out - .06, ux, uz, true); }
    else { const k = s * (W - .1); g.beam(p(k, .04, lo - .62), p(k, out * .82, lo - .04), .08); const m = p(k, out * .45, 0); g.box(m[0], lo - .06, m[2], .09, .09, out * .9, ux, uz, true); }
  }
  siding(); const f = out - .1; g.tri(p(-W, f, lo), p(W, f, lo), p(0, f, lo + rise), [nx, 0, nz], [0, 0, W * 2, 0, W, rise]); g.set(P('plaster'), WHITE); const m = p(0, f + .02, 0); g.box(m[0], lo - .1, m[2], W * 2, .12, .1, ux, uz, true);
}
/** An upstairs deck on posts, with a glass door onto it. */
export function deck(b: BData, g: Geo, col: Col | null, near: boolean, floor: number, top: number, ground: Ground) {
  if (!b.dk) return; const [e, s0, s1, tone] = b.dk, { ax, az, ux, uz, nx, nz } = wall(b, e), at = (s: number, o: number): [number, number] => [ax + ux * s + nx * o, az + uz * s + nz * o], W = s1 - s0, D = 1.8, y = Math.min(floor + 2.75, top - 2.25), c = [WHITE, WOOD, DARK][tone], [mx, mz] = at((s0 + s1) / 2, D / 2), low = ground(...at((s0 + s1) / 2, D));
  if (y - low < 1.1) return; g.set(P('planks'), tone ? c : [150, 140, 128]); g.box(mx, y - .06, mz, W, .06, D, ux, uz, true); g.set(P('plaster'), c); g.box(...at2(at((s0 + s1) / 2, D - .03), y - .26), W, .22, .08, ux, uz, true); for (const s of [s0 + .04, s1 - .04]) g.box(...at2(at(s, D / 2), y - .26), .08, .22, D, ux, uz, true); col?.box(mx, y - .2, mz, W, .2, D, ux, uz);
  const n = Math.max(1, Math.round(W / 2.8)); for (let i = 0; i <= n; i++) { const p = at(s0 + .08 + (W - .16) * i / n, D - .1), f = ground(...p) - .3; g.box(p[0], f, p[1], .13, y - f + .92, .13, ux, uz); col?.box(p[0], f, p[1], .15, y - f, .15, ux, uz); }
  rail(g, at(s0 + .06, D - .1), at(s1 - .06, D - .1), y, near); for (const s of [s0 + .06, s1 - .06]) rail(g, at(s, D - .1), at(s, .02), y, near); if (col) { col.box(...at2(at((s0 + s1) / 2, D - .1), y), W, .9, .08, ux, uz); for (const s of [s0 + .06, s1 - .06]) col.box(...at2(at(s, D / 2), y), .08, .9, D, ux, uz); }
  if (!near) return; const h = Math.min(2.05, top - y - .15), m = (s0 + s1) / 2, [x, z] = at(m, .04), [x0, z0] = at(m - .85, .1), [x1, z1] = at(m + .85, .1); g.set(P('plaster'), WHITE); g.box(x, y, z, 1.95, h + .1, .1, ux, uz); g.set(GLASS, [54, 60, 64], 1.7, h, 1.7); g.wall(x0, z0, x1, z1, y + .04, y + h, nx, nz, y); g.set(P('plaster'), WHITE); g.box(...at2(at(m, .1), y), .07, h, .05, ux, uz);
}
const at2 = ([x, z]: [number, number], y: number): [number, number, number] => [x, y, z];

/** Kinds of wall with shutters, after those of backs.ts and motels.ts: what the wall's flag (Geo.set) starts from. */
export const SHUT = 8; const PAINTS = [[.035, .035, .038], [.72, .71, .67], [.04, .13, .36], [.17, .27, .42], [.03, .13, .08], [.14, .055, .03]];
export const shut = (b: BData) => b.sh === undefined || b.s !== 'house' ? 0 : SHUT + b.sh;
/** After the window's edges are known: a louvred shutter on either side of it. `p`, `w`, `sill`, `h`, `inw`, `aa` as in the wall shader. */
export const SHUTTER = REGION.uw ? '' : `if(sid==0&&vF.y>${SHUT - .5}&&w>.7&&fi<vF.x){float sx=abs(p.x)-w*.5-.12,sw=${'min(.42,(bw-w)*.5-.2)'};if(sw>.2&&sx>0.&&sx<sw&&p.y>sill-.04&&p.y<sill+h+.04&&inw<.5){${PAINTS.map((c, i) => `${i ? 'else ' : ''}if(vF.y<${SHUT + i}.5)base=vec3(${c.map(v => v.toFixed(3)).join(',')});`).join('')}
 float e=min(min(sx,sw-sx),min(p.y-sill+.04,sill+h+.04-p.y)),sl=fract(p.y/.055),fd=1.-smoothstep(.008,.03,px);base*=1.-fd*step(.05,e)*.45*smoothstep(.35,.9,sl);base*=1.-.35*(1.-smoothstep(0.,.012+aa,e));texAmt=.1;}}`;
