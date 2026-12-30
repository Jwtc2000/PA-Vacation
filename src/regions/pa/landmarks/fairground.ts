/** The Clallam County Fairgrounds: the roofed grandstand over the big dirt arena, the small amphitheater in the trees, and the rails of the pens.
 *  Places and heights come from the 2017 lidar and the county's aerial picture of 2021. What can't be seen from above, such as the colour of the walls and the doors, is a guess. */
import * as THREE from 'three';
import type { V3 } from '../../../world/geo';
import type { Landmark } from '../../../world/landmarks';
import type { Terrain } from '../../../world/types';
import { PEN } from '../fair/ground';
import { mat, Q, Site, type P2 } from './build';
import { LOTS, type Lot } from './lots';

type Land = Pick<Terrain, 'at'>;
const RAIL = '#9aa0a3', WOOD = '#a08c6c', POST = '#c9cbc7', WALL: V3 = [214, 213, 204], TRIM = '#3f6b52', ROOF = '#b3b6b6';
/** Bars between points of a Site, in its own frame. */
const bars = (s: Site) => { const A = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), E = new THREE.Euler(), q = new THREE.Quaternion(); return (a: V3, b: V3, r: number, c = RAIL, n = 7, o = {}) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (L < 1e-3) return; E.setFromQuaternion(q.setFromUnitVectors(Y, A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).divideScalar(L))); s.k.cyl(r, r, L, { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: [E.x, E.y, E.z], c, g: .5, m: .4, ...o }, n); }; };
/** A solid picket of a fence that stops people: a to b in the site's frame. */
const stop = (s: Site, a: P2, b: P2, h: number) => { const y = (p: P2) => s.at(...p); s.col.quad(s.W(a[0], y(a) - .3, a[1]), s.W(b[0], y(b) - .3, b[1]), s.W(b[0], y(b) + h, b[1]), s.W(a[0], y(a) + h, a[1])); };

/** The grandstand. x runs along it to the right of someone in the arena who looks at it, z out to the arena, y above the arena's edge. */
export const STAND = { half: 25.2, back: -15.5, deck: 1.4, first: -1.4, deep: .85, up: .4, rows: 14 };
export const roofY = (z: number) => 10.84 + z * .08;
/** Top of the seat of a row, and where its middle is. */ export const seat = (i: number): [y: number, z: number] => [STAND.deck + STAND.up * (i + 1) + .42, STAND.first - STAND.deep * (i + .5) - .1];
/** Stairs between the seats. */ export const AISLES = [-16.8, -8.4, 0, 8.4, 16.8];
export function grandstand(T: Land) {
  const l = LOTS.grandstand, s = new Site(l, T), { half: H, back: B, deck: D, first: F, deep, up, rows } = STAND, bar = bars(s), tilt = -Math.atan(.08);
  const st = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: string, g = .85, hard = false, o = {}) => { s.st((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, g, o); if (hard) s.hit((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0); };
  const wall = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c = WALL, style = mat('metal')) => { const a: [number, number, number, number, number, number] = [(x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0]; s.bulk(style, c, ...a); s.hit(...a); };
  // the roof: one sheet that rises to the arena, with a step out over the middle of the back
  const sheet = (x0: number, x1: number, z0: number, z1: number) => { const zm = (z0 + z1) / 2, L = (z1 - z0) * Math.hypot(1, .08), X = (x0 + x1) / 2, w = x1 - x0; s.k.box(w, .1, L, { p: [X, roofY(zm) - .05, zm], r: [tilt, 0, 0], c: ROOF, g: .45, m: .35 }); s.k.box(w - .1, .06, L - .1, { p: [X, roofY(zm) - .14, zm], r: [tilt, 0, 0], c: '#8d7c60', g: .9 }); for (let x = x0 + .6; x < x1; x += .6) s.k.box(.05, .05, L, { p: [x, roofY(zm) + .02, zm], r: [tilt, 0, 0], c: '#a6aaaa', g: .45, m: .35 }); s.col.quad(s.W(x0, roofY(z0), z0), s.W(x1, roofY(z0), z0), s.W(x1, roofY(z1), z1), s.W(x0, roofY(z1), z1)); };
  sheet(-H, H, B - .3, .35); sheet(-2.1, 9.3, -18.1, B - .3); st(-H, H, roofY(.35) - .55, roofY(.35) + .05, .3, .4, TRIM, .6); for (const e of [-1, 1]) s.k.box(.1, .5, 16.2, { p: [e * H, roofY(-7.6) - .25, -7.6], r: [tilt, 0, 0], c: TRIM, g: .6 });
  // frames under it: a post at the back, one between the seats, and a beam that reaches out over the front rows
  for (let k = 0; k <= 7; k++) { const x = -H + .2 + k * (2 * H - .4) / 7, z = -6.6, y = D + up * 6; s.k.box(.2, .5, 15.6, { p: [x, roofY(-7.6) - .43, -7.6], r: [tilt, 0, 0], c: '#7a6a50', g: .85 }); s.k.box(.18, roofY(z) - .6 - y, .18, { p: [x, (y + roofY(z) - .6) / 2, z], c: POST, g: .6 }); s.hit(x, y, z, .2, 5, .2); bar([x, roofY(z) - 2.2, z], [x, roofY(-3.6) - .6, -3.6], .06, POST); bar([x, roofY(z) - 2.2, z], [x, roofY(-9.6) - .6, -9.6], .06, POST); } for (let z = -14; z < 0; z += 2) st(-H + .1, H - .1, roofY(z) - .32, roofY(z) - .18, z - .05, z + .05, '#8b7a5c');
  // rows of planks on concrete
  for (let i = 0; i < rows; i++) { const y = D + up * (i + 1), z1 = F - deep * i, z0 = z1 - deep; st(-H + .3, H - .3, y - up - .05, y, z0, z1, i % 2 ? '#a9a9a3' : '#a1a19b', .95); const X = [-H + .5, ...AISLES, H - .5]; for (let j = 0; j + 1 < X.length; j++) { const a = X[j] + (j ? .55 : 0), b = X[j + 1] - (j + 2 < X.length ? .55 : 0); st(a, b, y + .37, y + .42, z0 + .12, z0 + .42, i % 3 ? WOOD : '#ac9775', .85); for (let x = a + .2; x < b; x += 1.9) st(x - .03, x + .03, y, y + .38, z0 + .2, z0 + .34, '#777b7d', .6); } for (const x of AISLES) st(x - .5, x + .5, y, y + up / 2, z0, z0 + .4, '#c4c2b6', .95); }
  const top = D + up * rows, zt = F - deep * rows; st(-H + .3, H - .3, top - .3, top, B, zt, '#a1a19b', .95); s.col.quad(s.W(-H, D, F + .1), s.W(H, D, F + .1), s.W(H, top, zt), s.W(-H, top, zt)); s.col.quad(s.W(-H, top, zt), s.W(H, top, zt), s.W(H, top, B), s.W(-H, top, B));
  // the walk in front of the seats, its wall to the arena, and steps down at both ends
  wall(-H, H, -.6, D, F - .1, -.05, [168, 167, 161], mat('concrete')); s.rail([-H, D, -.12], [H, D, -.12], 1, 2.4, RAIL); s.k.box(2 * H, .04, .04, { p: [0, D + .5, -.12], c: RAIL, g: .5, m: .5 });
  for (const e of [-1, 1]) { const g = s.at(e * (H + 2.6), -.8), n = 6; for (let i = 0; i < n; i++) { const a = e * (H + i * .32), b = e * (H + (i + 1) * .32); st(Math.min(a, b), Math.max(a, b), -.5, D - (D - g) * (i + 1) / (n + 1), F - .1, -.05, i % 2 ? '#a5a39b' : '#98968e', .95); } s.col.quad(s.W(e * H, D, F - .2), s.W(e * H, D, 0), s.W(e * (H + 2.3), g, 0), s.W(e * (H + 2.3), g, F - .2)); s.rail([e * H, D, -.1], [e * (H + 2.2), g, -.1], .95, 1.1, RAIL); }
  // walls: closed at the back, stepped along the ends with an open band under the roof
  wall(-H, -2.1, .6, roofY(B) - .75, B - .1, B); wall(9.3, H, .6, roofY(B) - .75, B - .1, B); for (const [x0, x1] of [[-H, -2.1], [9.3, H]]) { st(x0, x1, roofY(B) - .82, roofY(B) - .7, B - .16, B - .02, TRIM, .6); st(x0, x1, .5, 2.6, B - .13, B - .09, '#8f948f', .9); }
  for (const e of [-1, 1]) for (let i = 0; i < rows + 2; i++) { const z1 = F - deep * i, z0 = Math.max(B, z1 - deep), y = Math.min(D + up * (i + 1), top) + 1.05; wall(Math.min(e * H, e * (H - .1)), Math.max(e * H, e * (H - .1)), -.3, y, z0, z1); }
  // the block behind the middle: ticket windows and the stairs up; its upper floor is the announcer's
  { const x0 = -2.1, x1 = 9.3, z = -18, y = roofY(z) - .2; wall(x0, x1, .8, y, z - .08, z); wall(x0 - .05, x0 + .05, .8, y, z, B); wall(x1 - .05, x1 + .05, .8, y, z, B); st(x0, x1, .8, 2.8, z - .12, z - .07, '#8f948f', .9); for (const x of [-.4, 7.6]) { st(x - .62, x + .62, 1.9, 4.2, z - .16, z - .1, TRIM, .6); st(x - .5, x + .5, 1.95, 4.1, z - .18, z - .15, '#5d6b63', .5); } for (const x of [2.4, 4.8]) { st(x - .75, x + .75, 3, 4.1, z - .16, z - .1, '#e8e6dc', .6); st(x - .65, x + .65, 3.1, 4, z - .18, z - .15, '#26313a', .2, false, { e: .8 }); st(x - .85, x + .85, 2.85, 2.95, z - .4, z - .05, '#c9c5b6'); }
    for (let x = x0 + 1.2; x < x1 - 1; x += 1.8) st(x, x + 1.3, 6.6, 7.8, z - .12, z - .07, '#26313a', .2, false, { e: .5 }); s.pic(3.6, 5.35, z - .13, Math.PI, 7.6, 1, 768, (c, w, h) => { c.fillStyle = '#3f6b52'; c.fillRect(0, 0, w, h); c.fillStyle = '#f3efe0'; c.font = `bold ${h * .62}px Georgia, serif`; c.fillText('GRANDSTAND', w / 2, h * .54); }); }
  // three racks of lamps on the front edge, as the lidar shows them
  for (const x of [-22, -4, 22]) { const y = roofY(0), K = '#4b4f52'; for (const e of [-1.5, 1.5]) bar([x + e, y - .3, 0], [x + e, y + 2.6, 0], .05, K); for (const h of [1.3, 2.5]) { bar([x - 1.8, y + h, 0], [x + 1.8, y + h, 0], .05, K); for (let i = 0; i < 4; i++) { const X = x - 1.35 + i * .9; s.k.cyl(.27, .14, .34, { p: [X, y + h - .22, .2], r: [Q + .6, 0, 0], c: '#5a5e60', g: .4, m: .5 }, 10); s.k.sph(.23, { p: [X, y + h - .31, .32], c: '#f2f5f2', g: .25, e: 6 }, 8); } } }
  // loudspeakers and lamps under the roof
  for (const x of [-15, 0, 15]) { st(x - .25, x + .25, roofY(-1) - 1, roofY(-1) - .5, -1.3, -.9, '#2a2d2f'); s.st(x + 3.5, roofY(-8) - .75, -8, 1.2, .1, .3, '#f4f0dc', .4, { e: 2.5 }); s.st(x - 3.5, roofY(-8) - .75, -8, 1.2, .1, .3, '#f4f0dc', .4, { e: 2.5 }); }
  return s;
}

/** The amphitheater. x runs to the right of someone who watches the stage, z out from the stage to the benches, y above its floor's ground. */
export function fairstage(T: Land) {
  const s = new Site(LOTS.fairstage, T), bar = bars(s), y0 = Math.max(...[[-5, 2], [5, 2], [0, 2.5]].map(([x, z]) => s.at(x, z))), F = y0 + .75;
  // a deck under a low white roof, open to the benches
  s.st(0, y0 - .8, 0, 10.4, F - y0 + .8, 4.6, '#7c6a52', .9); s.st(0, F - .04, 0, 10.5, .06, 4.7, '#9c8769', .9); s.hit(0, y0 - .8, 0, 10.4, F - y0 + .8, 4.6);
  for (const x of [-5, 0, 5]) for (const z of [-2.1, 2.1]) { if (!x && z > 0) continue; s.st(x, F, z, .16, 3.1 + z * .12, .16, '#e4e3dc'); s.hit(x, F, z, .16, 3, .16); } s.st(0, F, -2.2, 10.1, 2.7, .08, '#4a6472', .9); s.hit(0, F, -2.2, 10.1, 2.7, .1);
  s.k.box(11.4, .12, 5.6, { p: [0, F + 3.2, .1], r: [-.12, 0, 0], c: '#eceeec', g: .45, m: .2 }); s.k.box(11.4, .3, .06, { p: [0, F + 3.44, 2.9], c: '#4a6472', g: .6 }); for (const x of [-3.6, 0, 3.6]) s.k.box(1.1, .07, .25, { p: [x, F + 3, .8], c: '#f4f0dc', e: 3 });
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) s.st(e * (5.4 + i * .3), y0 - .4, -1, .3, (F - y0) * (3 - i) / 4 + .4, 1.4, '#8b7a60'); for (const e of [-1, 1]) s.col.quad(s.W(e * 5.2, F, -1.7), s.W(e * 5.2, F, -.3), s.W(e * 6.5, y0, -.3), s.W(e * 6.5, y0, -1.7));
  // the benches, in blocks that fan out: place on the map, rows
  const me = LOTS.fairstage, B: [number, number, number][] = [[-3512.3, 64.8, 5], [-3508.3, 63.7, 8], [-3503.7, 65.1, 8], [-3500.2, 67.6, 8], [-3496.2, 72.4, 6]];
  for (const [X, Z, n] of B) { const [x, z] = s.here([X, Z]), a = Math.atan2(x, z), c = Math.cos(a), q = Math.sin(a), r = Math.hypot(x, z); for (let i = 0; i < n; i++) { const R = r + (i - (n - 1) / 2) * .88, u = q * R, v = c * R, y = s.at(u, v); s.k.box(2.7, .06, .3, { p: [u, y + .44, v], r: [0, a, 0], c: '#e6e6e0', g: .6 }); for (const t of [-1.1, 1.1]) s.k.box(.08, .46, .28, { p: [u + c * t, y + .2, v - q * t], r: [0, a, 0], c: '#8d9295', g: .6, m: .3 }); const w = s.W(u, y, v), d = s.D(c, 0, -q); s.col.box(w[0], w[1], w[2], 2.7, .47, .3, d[0], d[2]); } }
  // two shelters with picnic tables beside them
  for (const [X, Z, turn] of [[-3504.6, 54.8, 0], [-3491.9, 62.4, Math.PI / 3]]) { const [x, z] = s.here([X, Z]), a = turn - Math.atan2(-me.dz, me.dx), c = Math.cos(a), q = Math.sin(a), P = (u: number, v: number): P2 => [x + c * u + q * v, z - q * u + c * v], y = s.at(x, z); for (const u of [-3.7, 3.7]) for (const v of [-2.4, 2.4]) { const p = P(u, v), g = s.at(...p); s.st(p[0], g - .2, p[1], .15, y + 2.7 - g, .15, '#e4e3dc'); s.hit(p[0], g, p[1], .15, 2.4, .15); } for (const e of [-1, 1]) { const p = P(0, e * 1.55); s.k.box(8.4, .09, 3.25, { p: [p[0], y + 2.88, p[1]], r: new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(e * .22, 0, 0)))).toArray().slice(0, 3) as V3, c: '#eceeec', g: .45, m: .2 }); }
    for (const u of [-2.2, 0, 2.2]) table(s, ...P(u, 0), a); }
  for (const [X, Z, a] of [[-3513.8, 56, 0], [-3487.7, 69.7, Math.PI / 3]]) for (const u of [-2.4, 0, 2.4]) for (const v of [-1.5, 1.5]) { const [x, z] = s.here([X + Math.cos(a) * u - Math.sin(a) * v, Z + Math.sin(a) * u + Math.cos(a) * v]); table(s, x, z, -a - Math.atan2(-me.dz, me.dx), '#4a4e50'); }
  // the board fence behind the stage, with a gap by the ticket booth
  const L: P2[] = [[-3526, 63], [-3529.7, 72.4], [-3515.4, 81.6], [-3505.7, 87.2]]; for (let i = 0; i + 1 < L.length; i++) { const a = s.here(L[i]), b = s.here(L[i + 1]), D = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(D / .16), t = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); stop(s, a, b, 1.8); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * (k + .5) / n, z = a[1] + (b[1] - a[1]) * (k + .5) / n; s.k.box(.145, 1.8, .03, { p: [x, s.at(x, z) + .9, z], r: [0, t, 0], c: k % 5 ? '#e2e1da' : '#d6d5cd', g: .85 }); } for (const h of [.4, 1.5]) bar([a[0], s.at(...a) + h, a[1]], [b[0], s.at(...b) + h, b[1]], .04, '#b9b8b0', 5); }
  return s;
}
/** A picnic table, 1.8 m long, along a. */
export function table(s: Site, x: number, z: number, a: number, c = '#8a7354') { const y = s.at(x, z), C = Math.cos(a), S = Math.sin(a), P = (v: number): P2 => [x + S * v, z + C * v], o = { r: [0, a, 0] as V3, c, g: .85 }; s.k.box(1.8, .05, .75, { ...o, p: [x, y + .74, z] }); for (const e of [-1, 1]) { const p = P(e * .68); s.k.box(1.8, .05, .26, { ...o, p: [p[0], y + .44, p[1]] }); for (const u of [-.6, .6]) s.k.box(.07, .74, .07, { ...o, p: [x + C * u + S * e * .3, y + .37, z - S * u + C * e * .3] }); } for (const u of [-.6, .6]) s.k.box(.06, .08, 1.5, { ...o, p: [x + C * u, y + .38, z - S * u] }); const w = s.W(x, y, z), d = s.D(C, 0, -S); s.col.box(w[0], w[1], w[2], 1.8, .75, 1.4, d[0], d[2]); }

/** Rails: the round pen with its little bleachers, and the stock pens at both ends of the big arena. Their frame is the map's own, moved to the pen. */
export const YARD: Lot = { id: 0, x: PEN.x, z: PEN.z, dx: 1, dz: 0, y: 88 };
export function yards(T: Land) {
  const s = new Site(YARD, T), bar = bars(s), on = (x: number, z: number, h: number): V3 => [x, s.at(x, z) + h, z], fence = (p: P2[], h: number, rails: number[], c = RAIL, gap = 2.4) => { for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap)), q = (t: number): P2 => [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n]; for (let k = 0; k < n; k++) { const u = q(k), v = q(k + 1); bar(on(...u, -.2), on(...u, h + .05), .045, c); for (const r of rails) bar(on(...u, r), on(...v, r), .03, c, 6); stop(s, u, v, h); } bar(on(...b, -.2), on(...b, h + .05), .045, c); } };
  { const n = 22, gate = 3, ring = Array.from({ length: n + 1 }, (_, i): P2 => { const a = (i + gate + 1) / n * Math.PI * 2; return [Math.cos(a) * PEN.r, Math.sin(a) * PEN.r]; }); fence(ring.slice(0, n), 1.5, [.35, .75, 1.12, 1.5], '#b7bbb9', 9); }
  // bleachers of five rows that look at the middle of the pen, and a small shelter
  for (const [X, Z] of [[-3410, 121.6], [-3415.6, 127], [-3417.8, 135]]) { const x = X - PEN.x, z = Z - PEN.z, a = Math.atan2(-x, -z), C = Math.cos(a), S = Math.sin(a), y = s.at(x, z); for (let i = 0; i < 5; i++) { const v = 1.2 - i * .6, h = .42 + i * .24; s.k.box(4.4, .05, .3, { p: [x + S * v, y + h, z + C * v], r: [0, a, 0], c: '#dfe2e2', g: .4, m: .4 }); for (const u of [-2, 0, 2]) s.k.box(.05, h, .05, { p: [x + S * v + C * u, y + h / 2, z + C * v - S * u], r: [0, a, 0], c: RAIL, g: .5, m: .5 }); } const w = s.W(x, y, z), d = s.D(C, 0, -S); s.col.box(w[0], w[1], w[2], 4.4, .9, 2.8, d[0], d[2]); }
  { const x = -3399 - PEN.x, z = 148.2 - PEN.z, y = s.at(x, z); for (const u of [-1.7, 1.7]) for (const v of [-1.1, 1.1]) bar([x + u, y - .2, z + v], [x + u, y + 2.4, z + v], .05, '#e4e3dc'); s.k.box(4, .1, 2.8, { p: [x, y + 2.45, z], r: [.08, 0, 0], c: '#8fc7ae', g: .5 }); }
  // pens for the stock: runs of pipe panels east of the arena and at the far west corner
  const w = (p: P2[]): P2[] => p.map(([x, z]) => [x - PEN.x, z - PEN.z]), pen = [.4, .8, 1.2, 1.65]; const E = [[-3490, 229], [-3483.4, 231]], G = [[-3496.6, 251], [-3488.6, 251.4]], m = (a: number[], b: number[], t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  fence(w([m(E[1], G[1], 0), m(E[1], G[1], 1)]), 1.65, pen, '#7f8a84'); for (const t of [0, .25, .5, .75, 1]) fence(w([m(E[0], G[0], t), m(E[1], G[1], t)]), 1.65, pen, '#7f8a84'); fence(w([[-3482, 238.6], [-3470.6, 240.2]]), 1.65, pen, '#7f8a84');
  fence(w([[-3574, 226], [-3581, 224], [-3583.5, 240], [-3576, 245], [-3569, 238.6]]), 1.65, pen, '#7f8a84'); fence(w([[-3582.2, 232], [-3571.4, 233.4]]), 1.65, pen, '#7f8a84');
  return s;
}
const keep = (f: (T: Land) => Site, n: string, r: number, x = 0, z = 0, lift = 0) => (T: Terrain, arch: THREE.Material): Landmark => { const s = f(T); if (lift) { /* keeps an empty wall mesh from being drawn as nothing */ s.bulk(mat('concrete'), [150, 148, 142], ...lift0(s)); } return s.finish(n, arch, r, x, z); };
const lift0 = (s: Site): [number, number, number, number, number, number] => [0, s.at(0, 0) - 1, 0, .2, .2, .2];
export const buildGrandstand = keep(grandstand, 'Fairgrounds Grandstand', 34, 0, -8), buildFairstage = keep(fairstage, 'Fairgrounds Stage', 26, 0, 6, 1), buildYards = keep(yards, 'Fairgrounds Pens', 115, -85, 55, 1);
