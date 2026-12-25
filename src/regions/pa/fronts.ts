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
/** floor: height of the porch floor. under: of its ceiling. */
export function porch(b: BData, g: Geo, col: Col | null, near: boolean, floor: number, under: number, ground: Ground) {
  if (!b.po) return; const [e, s0, s1, d, kind] = b.po, { ax, az, ux, uz, nx, nz, L } = wall(b, e), at = (s: number, o: number): [number, number] => [ax + ux * s - nx * o, az + uz * s - nz * o], W = s1 - s0, thick = kind === 1 || kind === 3, trim = b.op || hash(b.i, 151) < .8 ? WHITE : DARK;
  const [mx, mz] = at((s0 + s1) / 2, d / 2 - .04), around = [[s0, 0], [s1, 0], [s0, d], [s1, d]].map(([s, o]) => ground(...at(s, o))), low = Math.min(...around) - .4, up = Math.max(floor - .02, Math.min(floor + .06, Math.max(...around) + .03)); g.set(P('concrete'), CONCRETE); g.box(mx, low, mz, W, up - low, d + .08, ux, uz); col?.box(mx, low, mz, W, up - low, d, ux, uz);
  const skirt = hash(b.i, 173); if (floor - low > .75 && skirt < .8) { // boards around the foot of the porch: siding like the house, or upright boards
    const c = parseInt(b.c.slice(1), 16); if (skirt < .5) g.set(P('siding'), [c >> 16, (c >> 8) & 255, c & 255]); else g.set(P('planks'), trim === DARK ? DARK : [186, 182, 172]); g.box(mx, low, mz, W + .02, up - .1 - low, d + .12, ux, uz); }
  g.set(P('plaster'), trim); const beam = (s: number, o: number, w: number, d: number) => { const [x, z] = at(s, o); g.box(x, under - .05, z, w, .26, d, ux, uz, true); }; beam((s0 + s1) / 2, .04, W, .14); if (s0 < .01) beam(.04, d / 2, .14, d); if (s1 > L - .01) beam(L - .04, d / 2, .14, d);
  // the posts, with room for the steps in front of the door
  const door = doorAt(b)!, gap: [number, number] = [door - .75, door + .75], edge = .14, n = Math.max(1, Math.round(W / 2.9)), S = Array.from({ length: n + 1 }, (_, i) => s0 + edge + (W - edge * 2) * i / n).map(s => s > gap[0] && s < gap[1] ? (s - gap[0] < gap[1] - s ? gap[0] : gap[1]) : s).filter((s, i, a) => i === 0 || s - a[i - 1] > .4);
  const post = (s: number, o: number) => { const [x, z] = at(s, o); if (thick) { g.set(P('stone'), [150, 140, 128]); g.box(x, floor - .3, z, .46, 1.25, .46, ux, uz); g.set(P('plaster'), trim); g.box(x, floor + .95, z, .54, .07, .54, ux, uz, true); g.box(x, floor + 1.02, z, .28, under - floor - 1.02, .28, ux, uz); } else { g.set(P('plaster'), trim); g.box(x, floor - .05, z, .13, under - floor + .05, .13, ux, uz); if (near) { g.box(x, floor - .02, z, .2, .16, .2, ux, uz); g.box(x, under - .14, z, .2, .14, .2, ux, uz, true); } } col?.box(x, floor, z, .2, under - floor, .2, ux, uz); };
  for (const s of S) post(s, edge); if (s0 < .01 && d > 1.9) post(edge, d - edge); if (s1 > L - .01 && d > 1.9) post(L - edge, d - edge);
  if (kind > 1) return; g.set(P('plaster'), trim); let a = s0 + edge;
  for (const [p, q] of [[a, gap[0]], [gap[1], s1 - edge]] as const) if (q - p > .4) { rail(g, at(p, edge), at(q, edge), floor, near); const [x, z] = at((p + q) / 2, edge); col?.box(x, floor, z, q - p, .9, .08, ux, uz); }
  if (s0 < .01) rail(g, at(edge, edge), at(edge, d), floor, near); if (s1 > L - .01) rail(g, at(L - edge, edge), at(L - edge, d), floor, near);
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
