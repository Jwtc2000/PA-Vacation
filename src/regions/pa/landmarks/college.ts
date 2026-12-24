/** The front of Peninsula College as it is seen from the drive: a brick and grey metal building on the bank to the left, a concrete footbridge on three flat arches across the sunken way in, and a long building with walls of glass between concrete columns to the right.
 *  Outlines, roofs and heights come from the 2017 lidar; brick, metal, windows, columns, arches and the map board from three photos on Wikimedia Commons. The sides that face the campus are a guess, and the ramp up to the glass building is left out.
 *  Local frames: x along the side that faces the drive, z out towards it (north), y up from the ground floor. */
import type * as THREE from 'three';
import type { V3 } from '../../../world/geo';
import type { Terrain } from '../../../world/types';
import { BR, mat, Q, Site, type P2, type Side } from './build';
import { LOTS } from './lots';

/** Heights over each building's ground floor. */
export const Y = { two: 7.35, one: 3.85, glass: 6.5, low: 4.05 };
const BRICK: V3 = [172, 118, 100], STEEL = '#59636d', RIB = '#4c555e', DARK = '#2b3138', GLASS = '#22303a', CONC = '#a7a49b', PALE = '#d3d5d2', ROOF: V3 = [150, 150, 146], RAIL = '#7d8386';
type Floor = [number, number];
/** A flat roof with a thin metal edge that stands out a little. */
const lid = (s: Site, p: P2[], y: number, out = .12, h = .3, c = DARK) => { s.flat(p, y, ROOF); p.forEach((a, i) => { const b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); s.side((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])).p(0, y - h / 2 + .06, out / 2 - .1, L + out, h, out + .2, c); }); };
const solid = (s: Site, a: P2, b: P2, y0: number, y1: number) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = s.D((b[0] - a[0]) / L, 0, (b[1] - a[1]) / L), [X, , Z] = s.W((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2); s.col.box(X, s.gy + y0, Z, L, y1 - y0, .3, d[0], d[2]); };

export function students(T: { at(x: number, z: number): number }) {
  const s = new Site(LOTS.students, T), foot = -1.6, TWO: Floor[] = [[.45, 2.75], [4.15, 6.4]], ONE: Floor[] = [[.45, 2.75]];
  /** A wall from a to b (left to right as seen from outside): brick piers (+) and bays of ribbed metal with windows (-), by their widths. */
  const wall = (a: P2, b: P2, y0: number, h: number, w: number[], floors: Floor[]) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), S0 = s.side((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])), k = L / w.reduce((t, e) => t + Math.abs(e), 0); solid(s, a, b, y0, h); let u = -L / 2;
    for (const e of w) { const W = Math.abs(e) * k, m = u + W / 2; if (e > 0) pier(S0, m, W, y0, h - .22); else { S0.p(m, (y0 + h) / 2, -.12, W, h - y0, .1, STEEL, 0, { g: .55, m: .25 }); for (let y = Math.max(y0, 0) + .1; y < h - .3; y += .16) if (!floors.some(([p, q]) => y > p - .1 && y < q + .1)) S0.p(m, y, -.06, W, .035, .04, RIB, 0, { g: .5, m: .3 }); S0.p(m, .1, -.05, W, .5, .16, '#8c5a4d', 0, { g: .95 }); for (const [p, q] of floors) glaze(S0, m, W - .16, p, q); } u += W; }
    return S0;
  };
  const pier = (S0: Side, m: number, W: number, y0: number, h: number) => { S0.wall(BR, BRICK, m - W / 2, m + W / 2, y0, h, [], .1, .14); for (const e of [-1, 1]) { const q = S0.L(m + e * W / 2, -.02), c = Math.abs(Math.cos(S0.a)) > .5; s.bulk(BR, BRICK, q[0], y0, q[1], c ? .02 : .32, h - y0, c ? .32 : .02); } S0.p(m, h + .02, 0, W, .06, .34, DARK); };
  const glaze = (S0: Side, m: number, W: number, p: number, q: number) => { const v = -.05, bar = (u: number, y: number, w: number, h: number) => S0.p(u, y, v + .03, w, h, .09, '#6f797f', 0, { g: .5, m: .3 }); S0.p(m, (p + q) / 2, v, W, q - p, .03, GLASS, 0, { g: .06, m: .1, e: 3 }); for (const e of [-1, 1]) { bar(m + e * (W / 2 - .035), (p + q) / 2, .07, q - p); bar(m, e > 0 ? q - .035 : p + .035, W, .07); } if (W > 1.4) { bar(m, (p + q) / 2, .16, q - p); for (const e of [-1, 1]) { bar(m + e * W * .27, (p + q) / 2, .05, q - p); bar(m + e * W * .38, p + (q - p) * .62, W * .22, .05); } } else bar(m, p + (q - p) * .62, W, .05); };
  // ---- the block of two storeys: north end, the long side over the footbridge, and the back
  wall([4.8, 11.5], [10.6, 11.5], foot, Y.two, [.75, -3.5, 1.55], TWO); wall([10.6, 11.5], [10.6, -9.6], foot, Y.two, [-.75, 4.6, -2.2, 2.2, -2.3, 2.3, -2.6, 2.4, -2.4], TWO); wall([10.6, -9.6], [-14.3, -9.6], foot, Y.two, [1.6, -3.2, 1.7, -3.2, 1.7, -3.2, 1.7, -3.2, 1.7], TWO); wall([-14.3, -9.6], [-14.3, 1.4], foot, Y.two, [2, -2.6, 2, -2.6, 2], TWO); wall([-14.3, 1.4], [4.8, 1.4], 3.5, Y.two, [-3.2, -2.1, -3.2, -2.1, -3.2, -2.1, -3.2], [[4.55, 6.2]]); wall([4.8, 1.4], [4.8, 11.5], 3.5, Y.two, [-1], []);
  lid(s, [[-14.3, 1.4], [4.8, 1.4], [4.8, 11.5], [10.6, 11.5], [10.6, -9.6], [-14.3, -9.6]], Y.two); s.st(12, Y.two - .5, -8.2, 3.2, .55, 4.6, '#dfe2e0', .5); s.st(-6, Y.two, -3.8, 3, .55, 2.4, '#8f9597', .6); s.st(.6, Y.two, -4.6, 1.6, .5, 1.6, '#a7abaa', .6);
  // ---- the low wing in front, brick and windows in turn
  wall([-13.5, 7.9], [4.8, 7.9], foot, Y.one, [1.4, -2.9, 2.2, -2.9, 2.2, -2.9, 2.2, -1.4], ONE); wall([-13.5, 1.4], [-13.5, 7.9], foot, Y.one, [2, -2.5, 2], ONE); lid(s, [[-13.5, 1.4], [-13.5, 7.9], [4.8, 7.9], [4.8, 1.4]], Y.one);
  // ---- the east wing under two slopes that miss each other, with a strip of windows between them
  { const M = mat('metal'), m: V3 = [116, 126, 148], z = -2.6, slab = (x0: number, x1: number, za: number, ya: number, zb: number, yb: number) => { s.slope(M, m, [[x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb]]); s.face([[x0, ya - .3, za], [x1, ya - .3, za], [x1, yb - .3, zb], [x0, yb - .3, zb]], '#8f9391'); s.st((x0 + x1) / 2, ya - .3, za, x1 - x0, .33, .08, DARK); s.st((x0 + x1) / 2, yb - .3, zb, x1 - x0, .33, .08, DARK); for (const x of [x0, x1]) s.face([[x, ya - .3, za], [x, yb - .3, zb], [x, yb + .03, zb], [x, ya + .03, za]], DARK); };
    slab(-40.1, -14.35, 3.6, 2.6, z, 4.2); slab(-40.1, -20.3, -11.7, 2.75, z, 5.5); wall([-39.3, 2.8], [-14.3, 2.8], foot, 2.5, [1.6, -2.6, 1.6, -2.6, 1.6, -2.6, 1.6, -2.6, 1.6, -2.6, 1.6], [[.45, 2.1]]); wall([-21, -10.9], [-39.3, -10.9], foot, 2.7, [1.6, -2.6, 1.6, -2.6, 1.6, -2.6, 1.6], [[.45, 2.2]]); wall([-39.3, -10.9], [-39.3, 2.8], foot, 2.6, [3, -2.4, 3, -2.4, 3], ONE);
    s.side(-39.3, z, -Q).cut([[-8.3, 2.4], [5.4, 2.4], [0, 3.95], [0, 5.25]], -.15, .1, STEEL, { g: .55 }); s.st(-29.9, 4.1, z - .1, 19, 1.15, .06, GLASS, .06); for (let i = 0; i <= 12; i++) s.st(-39.4 + i * 1.58, 4.1, z - .05, .08, 1.15, .1, '#6f797f', .5);
    // the glazed passage to the next building
    lid(s, [[-20.4, -15.4], [-20.4, z], [-14.3, z], [-14.3, -15.4]], Y.one); for (const [a, b] of [[[-14.4, -9.6], [-14.4, -15.4]], [[-20.3, -15.4], [-20.3, -11]]] as [P2, P2][]) wall(a, b, foot, Y.one, [.5, -2.3, .5, -2.3, .5], ONE); }
  // ---- the footbridge: a concrete deck on three flat arches, brick walls between them, and rails
  { const x0 = 10.8, x1 = 39.6, z0 = -3.8, z1 = 1.9, y = .16, deck = '#b3b0a6', a0 = 17.5, w = 5.3, p = .65; s.st((x0 + x1) / 2, y - .32, (z0 + z1) / 2, x1 - x0, .32, z1 - z0, deck, .95); s.col.quad(s.W(x0, y, z0), s.W(x1, y, z0), s.W(x1, y, z1), s.W(x0, y, z1)); s.hit((x0 + x1) / 2, y - .5, (z0 + z1) / 2, x1 - x0, .45, z1 - z0);
    for (const [z, a] of [[z1, 0], [z0, Math.PI]] as const) { const S0 = s.side((x0 + x1) / 2, z, a), f = a ? -1 : 1, X = (e: number) => f * (e - (x0 + x1) / 2), arches = [0, 1, 2].map(i => { const l = a0 + i * (w + p), o: P2[] = []; o.push([X(l), -4.6], [X(l), -1.15]); for (let k = 1; k < 10; k++) o.push([X(l + w * k / 10), -1.15 + .5 * Math.sin(Math.PI * k / 10)]); o.push([X(l + w), -1.15], [X(l + w), -4.6]); return a ? o.reverse() : o; }); const body: P2[] = [[X(a ? x1 : x0), -4.7], [X(a ? x0 : x1), -4.7], [X(a ? x0 : x1), y - .02], [X(a ? x1 : x0), y - .02]]; S0.cut(body, -.35, .4, CONC, { g: .95 }, arches); S0.p(0, y - .06, .06, x1 - x0, .16, .2, deck, 0, { g: .95 }); s.rail([x0, y, z - f * .12], [x1 - (a ? 0 : 1.5), y, z - f * .12], 1.05, 1.5, RAIL); for (const h of [.3, .48, .66, .84]) S0.p(0, y + h, -.12, x1 - x0 - 1.4, .018, .018, RAIL); }
    for (let i = 0; i <= 3; i++) { const x = a0 - p / 2 + i * (w + p); s.bulk(BR, BRICK, x, -4.6, (z0 + z1) / 2, .4, 4.45, z1 - z0 - .8); s.hit(x, -4.6, (z0 + z1) / 2, p, 4.5, z1 - z0); } }
  // ---- the board with the campus map beside the drive
  { const x = 17.4, z = 19.5, g = s.at(x, z); s.st(x, g - .3, z, 3, 1.05, .5, '#9a6561', .95); s.st(x, g + .7, z, 2.7, 1.55, .3, '#8a8478', .8); s.hit(x, g - .3, z, 3, 2.6, .5); for (const f of [1, -1]) s.pic(x, g + 1.48, z + f * .17, f > 0 ? 0 : Math.PI, 2.6, 1.5, 700, (c, w, h) => { c.fillStyle = '#cfc7ae'; c.fillRect(0, 0, w, h); c.fillStyle = '#4b3a34'; c.font = `600 ${h * .13}px Georgia, "Times New Roman", serif`; c.fillText('PENINSULA COLLEGE', w / 2, h * .13, w * .9); c.fillStyle = '#f2f3ef'; c.fillRect(w * .05, h * .25, w * .9, h * .68); c.fillStyle = '#5f8f4e'; c.beginPath(); c.ellipse(w * .36, h * .59, w * .26, h * .24, -.35, 0, 7); c.fill(); c.fillStyle = '#e8e4d6'; for (const [a, b, d, e] of [[.2, .55, .08, .06], [.31, .46, .07, .1], [.36, .62, .1, .07], [.48, .5, .06, .12], [.28, .7, .1, .05]]) c.fillRect(w * a, h * b, w * d, h * e); c.fillStyle = '#8b8f92'; for (let i = 0; i < 9; i++) c.fillRect(w * .69, h * (.31 + i * .065), w * (.2 - (i % 3) * .03), h * .018); }, .05); }
  return s;
}

/** The tall glass-walled part ends in a slant at the back, where the low part begins. */
const slant = (z: number) => 24.6 + 1.76 * z;
export function hall(T: { at(x: number, z: number): number }) {
  const s = new Site(LOTS.hall, T), foot = -3.6, top = Y.glass, low = Y.low, z1 = 3.4, x0 = -28;
  // ---- glass between concrete columns under a thin white roof that stands out over them
  const glass = (a: P2, b: P2, n: number) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), S0 = s.side((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])), h = top - .95; solid(s, a, b, -.6, top); S0.p(0, h / 2, -.02, L, h, .04, '#33444f', 0, { g: .05, m: .15, e: 3 }); S0.p(0, -.3, 0, L, .7, .3, CONC, 0, { g: .95 }); S0.p(0, h + .3, 0, L, .75, .35, CONC, 0, { g: .95 });
    const p = Math.round(L / 1.55); for (let i = 0; i <= p; i++) S0.p(-L / 2 + L * i / p, h / 2, .04, .07, h, .1, '#c3cbcd', 0, { g: .4, m: .3 }); for (const y of [.1, 1.85, 3.6, h - .05]) S0.p(0, y, .04, L, .07, .1, '#c3cbcd', 0, { g: .4, m: .3 }); for (let i = 0; i <= n; i++) { const q = S0.L(-L / 2 + L * i / n, .45); s.st(q[0], -.7, q[1], .95, top + .3, .95, CONC, .95); s.hit(q[0], -.7, q[1], .95, top, .95); } };
  glass([x0, -31], [x0, z1], 6); glass([x0, z1], [-1.8, z1], 4);
  // the far walls of the tall part stand over the low roof: grey metal, with a strip of windows along the slant
  const up = (a: P2, b: P2, win = false) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), S0 = s.side((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])); S0.p(0, (low + top) / 2, -.1, L, top - low, .2, '#b9bdbb', 0, { g: .7 }); if (win) for (let u = -L / 2 + 2; u < L / 2 - 1.5; u += 2.6) S0.p(u + 1.2, low + 1.25, .02, 2.3, 1.1, .05, GLASS, 0, { g: .06, m: .1, e: 2 }); solid(s, a, b, low, top); };
  up([-1.8, z1], [slant(z1), z1]); up([slant(z1), z1], [slant(-31), -31], true); const roof: P2[] = [[-29.7, 5], [slant(5) + .8, 5], [slant(-31.4) + .8, -31.4], [-29.7, -31.4]]; lid(s, roof, top + .1, .1, .5, PALE); s.face(roof.map(([x, z]): V3 => [x, top - .32, z]), '#b5b3aa');
  { const a: P2 = [slant(-1) - 3.4, -1], b: P2 = [slant(-26) - 3.4, -26], L = Math.hypot(b[0] - a[0], b[1] - a[1]); s.side((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])).p(0, top + .7, 0, L, 1.2, 2.1, '#aeb3b3', 0, { g: .6, m: .2 }); }
  // ---- the low part: brick, a storey more where the ground falls away to the west
  const P: P2[] = [[-1.8, 16.2], [31.2, 16.2], [31.2, 13], [39.4, 13], [43.1, -.8], [36.9, -4.2], [38.2, -7.7], [-14.3, -38], [-20, -29.2], [-26.8, -32.6]]; const line: P2[] = [[-1.8, z1], ...P];
  for (let i = 0; i + 1 < line.length; i++) { const a = line[i], b = line[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), S0 = s.side((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])), hs: { t: number; y0: number; y1: number; w: number }[] = [], n = Math.floor(L / 4.6); if (L > 6) for (let k = 0; k < n; k++) { const t = -L / 2 + L * (k + .5) / n, q = S0.L(t, .5); hs.push({ t, y0: .9, y1: 2.6, w: 2.4 }); if (s.at(...q) < -1.9) hs.push({ t, y0: -1.7, y1: -.3, w: 2.4 }); }
    S0.wall(BR, BRICK, -L / 2, L / 2, foot, low, hs, .16); solid(s, a, b, foot, low); for (const h of hs) { S0.sash(h, { mid: true, c: '#7c868b', v: -.14, lit: 2 }); S0.p(h.t, h.y0 - .05, .03, h.w + .1, .1, .14, CONC); } S0.p(0, 3.2, .03, L, .16, .1, CONC, 0, { g: .95 }); }
  lid(s, [[-1.8, z1], ...P.slice(0, 7), [-14.3, -38], [-20, -29.2], [-26.8, -32.6], [slant(-31), -31], [slant(z1), z1]], low); for (const [x, z, w] of [[8, 11, 2.4], [22, 9.5, 1.8], [30, 2, 2], [14, -18, 2.6], [1.5, -21.8, 1.2]]) s.st(x, low, z, w, .75, w * .8, '#a3a8a7', .6);
  // ---- glass doors on the side that faces the footbridge
  { const S0 = s.side(x0, -6.2, -Q); S0.p(0, 1.15, .1, 2.2, 2.3, .06, '#1a2226', 0, { g: .06, e: 3 }); for (const u of [-1.1, 0, 1.1]) S0.p(u, 1.15, .14, .1, 2.3, .1, PALE); S0.p(0, 2.32, .14, 2.3, .12, .1, PALE); for (const e of [-1, 1]) S0.p(e * .14, 1.1, .2, .04, .5, .05, '#8d9092', 0, { m: .8, g: .3 }); }
  return s;
}
export const buildStudents = (T: Terrain, arch: THREE.Material) => students(T).finish('Peninsula College', arch, 44, -2, 0), buildHall = (T: Terrain, arch: THREE.Material) => hall(T).finish('Peninsula College', arch, 48, 6, -10);
