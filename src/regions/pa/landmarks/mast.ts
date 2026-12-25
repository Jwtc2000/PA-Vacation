/** The steel lattice tower on the roof of the telephone building: four legs that lean in and then run straight up, two dishes, and rows of aerials.
 *  Heights from the 2017 lidar (roof at 38.75, top at about 60.5), sizes and gear from street photos. It has no lot in lots.ts: the building under it is still drawn by the map. */
import * as THREE from 'three';
import type { V3 } from '../../../world/geo';
import type { Terrain } from '../../../world/types';
import { mat, Site } from './build';
import type { Lot } from './lots';

/** Local frame: x along the front to the right (north), z out to the street. */
export const MAST: Lot = { id: 0, x: -419.2, z: 227.6, dx: .53, dz: -.848, y: 38.75 };
const FOOT = 3.3, NECK = 1.35, BEND = 16.6, TOP = 21, STEEL = '#aab0b1', WHITE = '#c3c7c7', GEAR = '#8f9596', RUST = '#a5604f';
/** Half the width of the tower at a height. */
export const half = (y: number) => y >= BEND ? NECK : FOOT + (NECK - FOOT) * y / BEND;
export function mast(T: Terrain) {
  const s = new Site(MAST, T), A = new THREE.Vector3(), B = new THREE.Vector3(), E = new THREE.Euler(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  const bar = (a: V3, b: V3, t: number, c = STEEL) => { const d = B.set(...b).sub(A.set(...a)), L = d.length(); E.setFromQuaternion(q.setFromUnitVectors(Y, d.normalize())); s.k.box(t, L, t, { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: [E.x, E.y, E.z], c, g: .5, m: .35 }); };
  const corner = (i: number, y: number): V3 => { const h = half(y); return [[-h, h, h, -h][i % 4], y, [h, h, -h, -h][i % 4]]; }, mid = (i: number, y: number): V3 => { const a = corner(i, y), b = corner(i + 1, y); return [(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2]; };
  const floors = [0, 3.4, 6.5, 9.3, 11.8, 14.2, BEND, 18.8, TOP];
  for (let i = 0; i < 4; i++) { bar(corner(i, -.3), corner(i, BEND), .17); bar(corner(i, BEND), corner(i, TOP), .14); }
  floors.forEach((y, n) => { for (let i = 0; i < 4; i++) {
    if (n) bar(corner(i, y), corner(i + 1, y), .09); const t = floors[n + 1]; if (t === undefined) continue;
    bar(corner(i, y), corner(i + 1, t), .08, n === 1 && i === 0 ? RUST : STEEL); bar(corner(i + 1, y), corner(i, t), .08);
    if (n < 4) { const m = (y + t) / 2; bar(corner(i, m), corner(i + 1, m), .05); bar(mid(i, y), mid(i, m), .05); bar(mid(i, m), corner(i, y + (t - y) * .25), .04); bar(mid(i, m), corner(i + 1, y + (t - y) * .25), .04); }
  } });
  for (let i = 0; i < 4; i++) { const c = corner(i, 0); s.bulk(mat('concrete'), [150, 148, 142], c[0], -.2, c[2], .7, .4, .7); }
  // the ladder and the cables up the middle, and a grating at the bend
  for (const x of [-.2, .2]) bar([x, 0, 0], [x, TOP, 0], .04); for (let y = .4; y < TOP; y += .6) bar([-.2, y, 0], [.2, y, 0], .03); bar([.45, 0, .1], [.45, TOP - 1, .1], .16, '#55595b'); s.st(0, BEND - .05, 0, 2 * NECK, .05, 2 * NECK, GEAR);
  // dishes: a big one low on the south side, smaller drums above it
  const dish = (x: number, y: number, z: number, r: number, deep: number, turn: number, from: V3) => { const n: V3 = [-Math.cos(turn), 0, Math.sin(turn)]; E.setFromQuaternion(q.setFromUnitVectors(Y, B.set(...n))); const o = { r: [E.x, E.y, E.z] as V3, g: .55 };
    s.k.cyl(r, r, deep, { ...o, p: [x, y, z], c: '#8d9495' }, 28); s.k.cyl(r * .97, r, .12, { ...o, p: [x + n[0] * (deep / 2 + .05), y, z + n[2] * (deep / 2 + .05)], c: '#dcdedd' }, 28); s.k.cyl(r, r * .35, r * .45, { ...o, p: [x - n[0] * (deep / 2 + r * .22), y, z - n[2] * (deep / 2 + r * .22)], c: GEAR }, 20); bar([x, y + .3, z], from, .1, GEAR); bar([x, y - .4, z], [from[0], from[1] - 1, from[2]], .1, GEAR); };
  dish(-half(3) - .75, 3.1, half(3) + .3, 1.45, .7, .3, corner(0, 3.6)); dish(-half(11.6) - .5, 11.6, half(11.6), .75, .45, .45, corner(0, 11.6)); dish(-half(17.4) - .45, 17.2, -.4, .8, .4, .1, corner(3, 17.2)); dish(half(13) + .4, 13, -half(13), .5, .35, 2.7, corner(2, 13));
  // rows of upright aerials on frames: low on the north and back corners, and all round the top
  const row = (x: number, z: number, y: number, along: [number, number], list: [number, number][], from: V3) => { const L = 1.7, a: V3 = [x - along[0] * L, 0, z - along[1] * L], b: V3 = [x + along[0] * L, 0, z + along[1] * L];
    for (const h of [y + .4, y + 1.5]) { bar([a[0], h, a[2]], [b[0], h, b[2]], .07, GEAR); bar([x, h, z], [from[0], h, from[2]], .07, GEAR); }
    for (const [t, h] of list) { const X = x + along[0] * t, Z = z + along[1] * t; bar([X, y - .3, Z], [X, y + 2.4, Z], .06, GEAR); s.k.box(.3, h, .22, { p: [X + Math.sign(x) * .14, y + 1 + (2.2 - h) / 2, Z + Math.sign(z) * .14], c: WHITE, g: .6 }); s.k.box(.3, .45, .2, { p: [X, y - .1, Z], c: GEAR, g: .6 }); } };
  const D = Math.SQRT1_2; row(half(4) + .8, half(4) + .5, 3.4, [D, -D], [[-1.6, 1.3], [-.5, 2.2], [.4, 2.2], [1.6, 1.2]], corner(1, 4.2)); row(-half(5) - .8, -half(5) - .4, 3.8, [D, -D], [[-1.6, 2.2], [-.9, 2.2], [.9, 1.3], [1.6, 2]], corner(3, 4.8));
  row(-NECK - 1, NECK + .5, 18.3, [D, D], [[-1.5, 2.1], [-.4, 2.1], [.7, 1.4], [1.5, 2.1]], corner(0, 19)); row(NECK + 1, NECK + .3, 18.4, [D, -D], [[-1.5, 2.1], [0, 1.4], [1.5, 2.1]], corner(1, 19)); row(0, -NECK - 1, 18.3, [1, 0], [[-1.5, 2.1], [-.5, 1.4], [.6, 2.1], [1.5, 2.1]], mid(2, 19));
  bar([NECK, TOP, NECK], [NECK, TOP + 1.3, NECK], .05); bar([-NECK, TOP, -NECK], [-NECK, TOP + .8, -NECK], .05); s.k.sph(.14, { p: [0, TOP + .3, 0], c: '#7c2f28', e: 6 }, 8); bar([0, TOP - .1, -NECK], [0, TOP - .1, NECK], .08); bar([0, TOP - .1, 0], [0, TOP + .2, 0], .05);
  s.hit(0, 0, 0, 5, 9, 5); s.hit(0, 9, 0, 3.2, 12, 3.2); return s;
}
export const buildMast = (T: Terrain, arch: THREE.Material) => mast(T).finish('Telephone tower', arch, 12);
