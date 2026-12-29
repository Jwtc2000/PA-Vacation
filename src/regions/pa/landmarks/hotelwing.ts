/** The hotel's second wing at the foot of the bluff: two storeys of rooms along an open gallery, slate blue posts and doors on white walls, stairs behind pierced screens of slats at both ends and where the wing bends.
 *  Measured from panoramas of the parking lot of February 2026 (Mapillary contributors, CC BY-SA 4.0) and the 2017 lidar's roof. Room numbers, notices and the hotel's name are left out.
 *  Places are metres along the front from its west end (u) and out from the line of the posts toward the lot (w); heights are above the lot. */
import * as THREE from 'three';
import type { V3 } from '../../../world/geo';
import type { Terrain } from '../../../world/types';
import { mat, Site, type P2 } from './build';
import { LOTS } from './lots';

const SLATE = '#363c49', DOOR = '#2b3140', WHITE = '#d3d4d2', NIGHT = '#1f2125', BEIGE = '#b9b2a2', CONC = '#8a877e', white: V3 = [205, 206, 204], slate: V3 = [58, 64, 77], ROOF: V3 = [98, 98, 97];
/** The corners of the front, west end, bend and east end. */
const WEST: P2 = [120.5, -54.1], BEND: P2 = [162.3, -28.5], EAST: P2 = [193.7, -17.4], WALL = -1.75, BACK = -10.7, DECK = 2.8, EAVE = 5.45, RIDGE = 7.35;
/** Rooms, stairs with their screens, and the lengths of both halves. */
export const HALVES = [{ a: WEST, b: BEND, rooms: [8.1, 43.7, 9], stairs: [[3, 7, 1.1, 8.1], [44.9, 48.9, 43.7, 49]] }, { a: BEND, b: EAST, rooms: [1.3, 24.5, 6], stairs: [[25.6, 29.7, 24.5, 32.4]] }] as const;
export function hotelWing(T: { at(x: number, z: number): number }) {
  const s = new Site(LOTS.hotelWing, T), stucco = mat('stucco'), tip: Record<string, V3[]> = {};
  HALVES.forEach((H, half) => {
    const [e, L] = s.edge(H.b, H.a), U = (u: number) => L - u, at = (u: number, y: number, w: number): V3 => { const p = e.L(U(u), w); return [p[0], y, p[1]]; }, W3 = (u: number, y: number, w: number) => s.W(...at(u, y, w));
    const box = (a: number, b: number, y0: number, y1: number, w0: number, w1: number, c: string, g = .8, o: object = {}) => e.p(U((a + b) / 2), (y0 + y1) / 2, (w0 + w1) / 2, b - a, y1 - y0, Math.abs(w1 - w0), c, 0, { g, ...o });
    const quad = (p: V3[], c: V3, style: number) => s.slope(style, c, p), solid = (a: number, b: number, y0: number, y1: number, w0: number, w1: number) => { const p = W3((a + b) / 2, y0, (w0 + w1) / 2), d = e.D(1, 0, 0); s.col.box(p[0], p[1], p[2], b - a, y1 - y0, Math.abs(w1 - w0), d[0], d[2]); };
    const body = (a: number, b: number, y0: number, y1: number, w0: number, w1: number, c: V3) => { const p = W3((a + b) / 2, y0, (w0 + w1) / 2), d = e.D(1, 0, 0); s.g.set(stucco, c); s.g.box(p[0], p[1], p[2], b - a, y1 - y0, Math.abs(w1 - w0), d[0], d[2]); solid(a, b, y0, y1, w0, w1); };
    const sticks = (a: number, b: number, y0: number, y1: number, w: number) => { const n = Math.round((b - a) / .14), v: number[] = [], m: number[] = [], r = .013; for (let j = 1; j < n; j++) { const A = at(a + (b - a) * j / n, 0, w); for (let i = 0; i < 3; i++) { const p = i * 2.0944, q = p + 2.0944, k = p + 1.0472, x = A[0] + Math.cos(p) * r, z = A[2] + Math.sin(p) * r, X = A[0] + Math.cos(q) * r, Z = A[2] + Math.sin(q) * r; v.push(x, y0, z, X, y1, Z, X, y0, Z, x, y0, z, x, y1, z, X, y1, Z); for (let t = 0; t < 6; t++) m.push(Math.cos(k), 0, Math.sin(k)); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m, 3)); s.k.add(g, { c: NIGHT, g: .5, m: .3 }); };
    const from = half ? 0 : .9, to = half ? L - .9 : L, [r0, r1, n] = H.rooms, step = (r1 - r0) / n, posts: number[] = [];
    // ---- the walls: the rooms stand out to the gallery, the stairs lie in open bays between them
    body(r0, r1, -.6, 5.5, WALL, BACK, white); body(half ? -2.3 : from, half ? r0 : r0, -.6, 5.5, -4, BACK, slate); body(r1, to, -.6, 5.5, -4, BACK, slate);
    for (const u of half ? [to - .1] : [from + .1]) { body(u - .1, u + .1, -.6, EAVE, .1, BACK, slate); const o = half ? 1 : -1; box(u + o * .1 - .01, u + o * .1 + .01, .1, 5.3, -.2, -4, SLATE); box(u - o * .12 - .01, u - o * .12 + .01, .1, 5.2, .05, -4, WHITE); for (let y = -.3; y < 1.5; y += .17) for (let w = .1; w > BACK;) { const l = .25 + .6 * Math.abs(Math.sin(w * 7.3 + y * 41)), q = Math.max(BACK, w - l); box(u + o * .1 - .03, u + o * (.13 + .05 * Math.abs(Math.sin(w * 3 + y * 17))) + .03, y, y + .16, w, q + .015, ['#6f6454', '#7d7364', '#5a544c', '#8a7a60'][Math.abs(Math.round(w * 5 + y * 23)) % 4], .95); w -= l; } }
    // ---- the gallery: a concrete walk with a painted curb, the deck above on joists, both open to walk on
    quad([at(from, .12, .42), at(to, .12, .42), at(to, .12, -4), at(from, .12, -4)], [146, 143, 134], mat('concrete')); box(from, to, -.4, .125, .4, .55, '#cfd0cb', .9); if (!half) box(-.1, 3.3, -.4, .13, .4, .56, '#b3372c', .8);
    quad([at(from, DECK, .2), at(to, DECK, .2), at(to, DECK, WALL), at(from, DECK, WALL)], [146, 143, 134], mat('concrete')); box(from, to, DECK - .3, DECK + .02, .16, .22, '#6d6f73'); box(from, to, DECK - .12, DECK - .06, .15, WALL, '#474a50'); for (let u = from + .4; u < to; u += .8) box(u - .045, u + .045, DECK - .34, DECK - .1, .34, WALL, SLATE);
    // ---- rooms: door and window, turned about in every other one, so doors meet in pairs
    for (let i = 0; i < n; i++) {
      const a = r0 + step * i, b = a + step, t = i % 2 ? -1 : 1, D = t > 0 ? a + .75 : b - .75, O = D + t * 1.75, w = WALL; if (i) posts.push(a);
      for (const y of [.12, DECK]) {
        box(D - .5, D + .5, y, y + 2.12, w, w + .03, DOOR, .7); for (const q of [-.22, .22]) for (let j = 0; j < 4; j++) box(D + q - .15, D + q + .15, y + .15 + j * .48, y + .5 + j * .48, w + .03, w + .045, '#343b4c', .6); box(D - t * .4 - .035, D - t * .4 + .035, y + .85, y + 1.15, w + .03, w + .06, '#b9bab6', .3, { m: .6 }); box(D - .4, D + .4, y, y + .02, w + .1, w + .6, '#33342f');
        box(O - .88, O + .88, y + .82, y + 2.12, w, w + .05, BEIGE, .6); box(O - .8, O + .8, y + 1.32, y + 2.05, w + .05, w + .06, '#7f8d88', .1, { e: .5 }); for (const q of [-.41, .41]) box(O + q - .38, O + q + .38, y + .9, y + 1.25, w + .05, w + .06, '#4b5653', .1, { e: .5 }); box(O - .5, O + .5, y + .22, y + .6, w, w + .14, '#c9cac6'); for (let j = 0; j < 6; j++) box(O - .44 + j * .15, O - .33 + j * .15, y + .26, y + .56, w + .14, w + .15, '#85888a');
        if (i % 2 === 0) { const l = a + .08; box(l - .08, l + .08, y + 1.75, y + 2.1, w, w + .2, '#2a2521', .6); box(l - .05, l + .05, y + 1.82, y + 2, w + .02, w + .215, '#d9b06a', .5, { e: 1.6 }); } if (i % 4 === 1) { box(a + .2, a + .42, y + 1.1, y + 1.7, w, w + .16, '#7c2a25', .5); box(a + .23, a + .39, y + 1.14, y + 1.5, w + .16, w + .17, '#c8c9c5', .2); }
      }
    }
    // ---- stairs: one flight behind each screen of slats, black trash cans in the open bays
    for (const [a, b, lo, hi] of H.stairs) {
      const m = 15, S = (i: number) => a - .1 + (b - a + .2) * i / m; for (let i = 0; i < m; i++) box(S(i), S(i + 1) + .03, .12 + (DECK - .12) * (i + 1) / m - .06, .12 + (DECK - .12) * (i + 1) / m, -2, -3.2, CONC, .95); for (const w of [-1.95, -3.25]) { const p = at(a, .12, w), q = at(b, DECK, w), d = Math.hypot(q[0] - p[0], q[2] - p[2]), l = Math.hypot(d, DECK - .12); for (const [y, h] of [[-.05, .26], [.95, .05]]) s.k.box(l, h, .05, { p: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + y, (p[2] + q[2]) / 2], r: [0, Math.atan2(-(q[2] - p[2]), q[0] - p[0]), Math.atan2(DECK - .12, d)], c: h > .1 ? SLATE : NIGHT, g: .6 }); }
      s.col.quad(W3(a - .1, .12, -3.2), W3(a - .1, .12, -2), W3(b + .1, DECK, -2), W3(b + .1, DECK, -3.2)); quad([at(b + .1, DECK, WALL), at(hi, DECK, WALL), at(hi, DECK, -4), at(b + .1, DECK, -4)], [146, 143, 134], mat('concrete')); if (a > lo) quad([at(lo, DECK, WALL), at(a - .1, DECK, WALL), at(a - .1, DECK, -4), at(lo, DECK, -4)], [146, 143, 134], mat('concrete')); box(b + .1, hi, DECK - .15, DECK - .02, WALL, -4, '#474a50'); if (a > lo) box(lo, a - .1, DECK - .15, DECK - .02, WALL, -4, '#474a50');
      for (const h of [.55, 1.02]) box(a - .1, b - .3, DECK + h - .025, DECK + h + .025, WALL - .02, WALL + .03, NIGHT, .5); solid(a - .1, b - .3, DECK, DECK + 1.1, WALL - .05, WALL + .05);
      for (const [y0, y1] of [[.14, DECK - .36], [DECK + .02, EAVE - .12]]) { const k = Math.round((b - a) / .17), p = (b - a) / k; for (let i = 0; i <= k; i++) box(a + p * i - .035, a + p * i + .035, y0, y1, .02, .12, SLATE, .9); for (let i = 0; i < k; i++) for (let j = 0; j < 5; j++) { const h = (y1 - y0) / 5, o = y0 + h * j + (i % 2 ? h * .45 : 0); box(a + p * i, a + p * (i + 1), o, Math.min(y1, o + h * .55), .04, .09, '#2e3440', .9); } solid(a, b, y0, y1, 0, .15); }
      for (const u of [(lo + a) / 2, (b + hi) / 2]) if (hi - lo > 5.4 || u > a) for (const y of [.12, DECK]) { box(u - .42, u + .42, y, y + 2.1, -4, -3.96, DOOR, .7); box(u - .36, u - .3, y + .9, y + 1.2, -3.96, -3.93, '#b9bab6', .3); }
      posts.push(a - .04, b + .04);
    }
    for (const u of [half ? r1 - .02 : r0, half ? 1.3 : r1]) posts.push(u); posts.push(half ? to - .08 : from + .08); const binU = half ? L - 1.5 : 1.6; for (const y of half ? [.12] : [.12, DECK]) { box(binU - .32, binU + .32, y, y + .85, -.5, -1.1, '#26282b', .5); box(binU - .35, binU + .35, y + .85, y + 1, -.47, -1.13, '#1c1e20', .5); } solid(binU - .32, binU + .32, .1, 1.1, -.5, -1.1);
    for (const u of posts) { box(u - .08, u + .08, .1, EAVE - .05, .02, .18, SLATE, .8); solid(u - .1, u + .1, 0, EAVE, 0, .2); }
    // ---- the railing of the upper floor, from screen to screen
    const cuts = H.stairs.flatMap(q => [q[0], q[1]]), ends = [from, ...cuts, to]; for (let i = 0; i < ends.length; i += 2) { const a = ends[i], b = ends[i + 1]; if (b - a < .2) continue; for (const h of [.1, 1.05]) box(a, b, DECK + h - .025, DECK + h + .025, .07, .12, NIGHT, .5); sticks(a, b, DECK + .1, DECK + 1.05, .095); solid(a, b, DECK, DECK + 1.1, .06, .14); }
    // ---- where the roof's lines run: eaves, ridge, and their corners at the bend
    const g = half ? .45 : .45; tip[half ? 'e' : 'w'] = half ? [at(L - g, EAVE, .35), at(L - g, EAVE, -11.2), at(L - 5.3, RIDGE, -5.4)] : [at(g, EAVE, .35), at(g, EAVE, -11.2), at(5.3, RIDGE, -5.4)]; if (!half) tip.d = [at(L, 0, 0), at(L, 0, 1)]; else tip.f = [at(0, 0, 0), at(0, 0, 1)];
  });
  // ---- one roof over both halves: gray shingle, hipped at the ends, its underside dark
  const [p, a] = tip.d, [, b] = tip.f, m = [a[0] - p[0] + b[0] - p[0], a[2] - p[2] + b[2] - p[2]], k = 2 / (m[0] * m[0] + m[1] * m[1]), bend = (y: number, w: number): V3 => [p[0] + m[0] * k * w, y, p[2] + m[1] * k * w], sh = mat('shingle'), [wf, wb, wr] = tip.w, [ef, eb, er] = tip.e, F = bend(EAVE, .35), B = bend(EAVE, -11.2), R = bend(RIDGE, -5.4);
  s.slope(sh, ROOF, [wf, F, R, wr]); s.slope(sh, ROOF, [F, ef, er, R]); s.slope(sh, ROOF, [wb, B, R, wr]); s.slope(sh, ROOF, [B, eb, er, R]); s.slope(sh, ROOF, [wf, wb, wr]); s.slope(sh, ROOF, [ef, eb, er]);
  const low = (q: V3): V3 => [q[0], EAVE - .14, q[2]]; for (const q of [[wf, F, B, wb], [F, ef, eb, B]]) s.face(q.map(low), '#2c3039'); for (const [u, v] of [[wf, F], [F, ef], [ef, eb], [eb, B], [B, wb], [wb, wf]]) { const l = Math.hypot(v[0] - u[0], v[2] - u[2]); s.k.box(l + .1, .22, .14, { p: [(u[0] + v[0]) / 2, EAVE - .07, (u[2] + v[2]) / 2], r: [0, Math.atan2(-(v[2] - u[2]), v[0] - u[0]), 0], c: NIGHT, g: .7 }); }
  return s;
}
export const buildHotelWing = (T: Terrain, arch: THREE.Material) => hotelWing(T).finish('Hotel wing by the bluff', arch, 50);
