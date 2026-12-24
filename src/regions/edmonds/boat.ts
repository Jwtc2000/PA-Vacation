/** The big double-ended car ferry at Edmonds: a parody named in names.ts, shaped after the 1972 class that really works this crossing.
 *  Published size: 440 ft long, 87 ft wide (134.1 by 26.5 m). Everything else was measured: deck heights, windows and houses off a side-on
 *  photograph (Wikimedia Commons) scaled by that length, and checked against the ferry that stood in the slip when the 2016 lidar was flown,
 *  which puts the passenger deck 8.8 m, the sun deck 11.4 m and the wheelhouse roof 15.8 m above the water.
 *  The boat's own frame: z runs along it (both ends are bows), y 0 is the waterline. */
import * as THREE from 'three';
import { Kit, type PO } from '../../world/kit';
import { GLASS, pole, quad } from '../pa/fleet/hull';
import { lit } from './light';
import { NAMES } from './names';

type P3 = [number, number, number];
/** Half the length and half the beam. */ export const L2 = 67.05, B2 = 13.25;
/** Decks above the water: cars, the upper car deck along the sides, passengers, the sun deck. */
export const CAR = 2.55, WING = 5.6, PAX = 8.8, SUN = 11.75;
const W = '#f2f3ef', GREEN = '#1c5a46', BLACK = '#15181a', DECK = '#5d6263', RAIL = '#1f6a50', FLOOR = '#a79a86', CEIL = '#dcdcd6', RUST = '#7a4a34', WOOD = '#6d3b22';
/** Half the boat's width at the deck edge: straight sides, a little narrower towards the ends, then a round nose. */
export const half = (z: number) => { const a = Math.abs(z); return a < 40 ? B2 : a < 62 ? B2 - 2.45 * ((a - 40) / 22) ** 2 : a < L2 ? 10.8 * Math.sqrt(1 - ((a - 62) / (L2 - 62)) ** 2) : 0; };

/** The boat's outline as seen from above, between two places along it, drawn in from the deck edge by `inset`. */
const outline = (z0: number, z1: number, inset: number): [number, number][] => { const n = Math.max(1, Math.ceil((z1 - z0) / 2)), R = Array.from({ length: n + 1 }, (_, i): [number, number] => { const z = z0 + (z1 - z0) * i / n; return [half(z) - inset, z]; }); return [...R, ...R.map(([x, z]): [number, number] => [-x, z]).reverse()]; };

/** A solid the player stands on or bumps into: centre, half size, and a turn about y and then x. */
export interface Solid { p: P3; h: P3; yaw?: number; pitch?: number }

/** A flat shape (x, z) between two heights. */
function slab(k: Kit, pts: [number, number][], y0: number, y1: number, o: PO) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); k.add(g, o);
}
/** A piece of the ship's side, .16 m thick, following its curve: from z0 to z1 and y0 to y1. */
function plate(k: Kit, s: number, z0: number, z1: number, y0: number, y1: number, o: PO, z0b = z0, z1b = z1) {
  const n = Math.max(1, Math.ceil(Math.abs(Math.max(Math.abs(z0), Math.abs(z1)) > 40 ? (z1 - z0) / 3 : (z1 - z0) / 60)));
  for (let i = 0; i < n; i++) {
    const at = (t: number, up: boolean): number => up ? z0b + (z1b - z0b) * t : z0 + (z1 - z0) * t, A = at(i / n, false), B = at((i + 1) / n, false), C = at(i / n, true), D = at((i + 1) / n, true), T = .16;
    const f = (z: number, y: number, t: number): P3 => [s * (half(z) - t), y, z], q = (a: P3, b: P3, c: P3, d: P3) => s > 0 ? quad(k, a, b, c, d, o) : quad(k, d, c, b, a, o);
    q(f(A, y0, 0), f(C, y1, 0), f(D, y1, 0), f(B, y0, 0)); q(f(B, y0, T), f(D, y1, T), f(C, y1, T), f(A, y0, T)); q(f(A, y0, T), f(A, y0, 0), f(B, y0, 0), f(B, y0, T)); q(f(C, y1, 0), f(C, y1, T), f(D, y1, T), f(D, y1, 0));
    if (!i) q(f(A, y0, T), f(C, y1, T), f(C, y1, 0), f(A, y0, 0)); if (i === n - 1) q(f(B, y0, 0), f(D, y1, 0), f(D, y1, T), f(B, y0, T));
  }
}
/** A row of openings in the side: solid pieces between them. Centres are step apart, n on each side of the middle. */
function row(k: Kit, s: number, z0: number, z1: number, y0: number, y1: number, step: number, size: number, n: number, o: PO, skip?: (z: number) => boolean) {
  let a = z0; for (let i = -n; i <= n; i++) { const c = i * step; if (skip?.(c)) continue; plate(k, s, a, c - size / 2, y0, y1, o); a = c + size / 2; } if (a < z1) plate(k, s, a, z1, y0, y1, o); // the last opening may reach past the end
}
/** Green rails: posts, four bars. */
function rail(k: Kit, a: P3, b: P3, h = 1.1, c = RAIL) { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / 1.9)); for (let i = 0; i <= n; i++) { const t = i / n, p: P3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; pole(k, p, [p[0], p[1] + h, p[2]], .035, { c }, 4); } for (const f of [1, .74, .48, .22]) pole(k, [a[0], a[1] + h * f, a[2]], [b[0], b[1] + h * f, b[2]], f === 1 ? .045 : .022, { c }, 4); }
/** A house of flat walls with windows on the sides given. */
const box = (k: Kit, x: number, z: number, w: number, d: number, y0: number, y1: number, o: PO) => k.box(w, y1 - y0, d, { ...o, p: [x, (y0 + y1) / 2, z] });

/** Where the forks' inner edge runs: the two horns of deck either side of the open bow. */
const fork = (z: number) => 5.2 + 2.1 * Math.max(0, (Math.abs(z) - 50) / 11.4);
const FORK_END = 61.6;
/** Seats: x, z and which way they face. The player can take one (crossing.ts). */
export const SEATS: { x: number; z: number; yaw: number }[] = [];
for (const s of [1, -1]) for (let i = -9; i <= 9; i++) { const z = i * 4.38; for (const d of [1, -1]) SEATS.push({ x: s * 11.3, z: z - d * 1.25, yaw: d > 0 ? 0 : Math.PI }); }
for (const e of [1, -1]) for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) SEATS.push({ x: -4.5 + i * 1.8, z: e * (25 + r * 3), yaw: e > 0 ? 0 : Math.PI });

/** Everything opaque, as one mesh. */
export function boatGeo() {
  const k = new Kit(), w: PO = { c: W, g: .42 };
  // ---- the hull: rings of points from the keel to the deck edge. The ends are finer and further back the deeper they go
  {
    const Y = [-4.6, -2.6, -1, 0, 1.2, 2.4], Z = Array.from({ length: 41 }, (_, i) => { const t = i / 20 - 1; return Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.6) * (L2 - .02); });
    const at = (z: number, y: number): P3 => { const d = Math.max(0, (2.4 - y) / 7), e = Math.max(0, (Math.abs(z) - 22) / 45); return [half(z) * (1 - d ** .8 * (.12 + .82 * Math.min(1, e) ** 1.3)), y, z * (1 - .13 * d)]; };
    for (let j = 0; j < Y.length - 1; j++) { const c = Y[j + 1] <= 0 ? '#5b2a22' : BLACK, p: number[] = [], ix: number[] = []; for (const s of [1, -1]) { const o = p.length / 3; for (const z of Z) for (const y of [Y[j], Y[j + 1]]) { const q = at(z, y); p.push(q[0] * s, q[1], q[2]); } for (let i = 0; i < Z.length - 1; i++) { const a = o + i * 2; s > 0 ? ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); k.add(g, { c, g: .4 }); }
    // the car deck over it, with the worn nose the ramp lands on
    const side = (z: number) => half(z) - (Math.abs(z) < 61.5 ? .05 : 0); // inside the green band, which would flicker with the deck's edge on the same line
    for (const e of [1, -1]) { const z = [51, ...Z.filter(z => z > 51)], E = [...z.map((q): [number, number] => [side(q), e * q]), ...z.filter(q => half(q) > .5).reverse().map((q): [number, number] => [-side(q), e * q])]; if (e < 0) E.reverse(); slab(k, E, 2.38, CAR, { c: DECK, g: .92 }); }
    slab(k, outline(-51, 51, .05), 2.38, CAR, { c: DECK, g: .92 }); // apart from the open ends, so that the lamplight stops in a straight line under the edge of the deck above
    for (const e of [1, -1]) { const N: [number, number][] = []; for (let i = -8; i <= 8; i++) { const x = i / 8 * 8.6; N.push([x, e * (62 + 5.05 * Math.sqrt(1 - (x / 10.8) ** 2) - .15)]); } for (let i = 8; i >= -8; i--) { const x = i / 8 * 8.6; N.push([x, e * (59.6 + 4.2 * Math.sqrt(1 - (x / 10.8) ** 2))]); } if (e < 0) N.reverse(); slab(k, N, CAR, CAR + .012, { c: RUST, g: .95 }); }
  }
  // lane lines on the car deck
  for (const x of [-4.8, -1.6, 1.6, 4.8]) for (let i = 0; i < 19; i++) k.box(.1, .012, 3.6, { p: [x, CAR + .008, -54 + i * 6], c: '#c9b04a', g: .9 });
  // ---- the sides
  for (const s of [1, -1]) {
    const boat = (z: number) => s * z > 34.4 && s * z < 41.4;
    plate(k, s, -61.9, 61.9, 2.4, 3.5, { c: GREEN, g: .42 }); // the green band
    row(k, s, -52, s > 0 ? 34.4 : 52, 3.5, 4.72, 4.33, 3.8, 8, w, z => s < 0 && z < -34.4); // the lower car deck's openings
    if (s > 0) plate(k, s, 41.4, 52, 3.5, 4.72, w); else { /* the rescue boat's bay is at the other end on this side */ }
    plate(k, s, -52, 52, 4.72, 6.4, w); row(k, s, -52, 52, 6.4, 7.6, 4.33, 3.8, 11, w); plate(k, s, -52, 52, 7.6, 9.4, w);
    row(k, s, -47, 47, 9.4, 10.75, 2.19, 1.72, 20, w); plate(k, s, -47, 47, 10.75, SUN, w);
    // the ends sweep in like a pair of brackets around the open bow
    for (const e of [1, -1]) { const Y = [3.5, 4.4, 5.5, 6.6, 7.7, PAX - .02 /* the fork's deck lies on top */], end = (y: number) => 61.9 - 1.7 * Math.sin(Math.PI * (y - 3.5) / (PAX - 3.5)); for (let i = 0; i < Y.length - 1; i++) { const a = end(Y[i]), b = end(Y[i + 1]); e > 0 ? plate(k, s, 52, a, Y[i], Y[i + 1], w, 52, b) : plate(k, s, -a, -52, Y[i], Y[i + 1], w, -b, -52); } plate(k, s, e > 0 ? 47 : -52, e > 0 ? 52 : -47, PAX, 9.4, w); }
    // window bars, and glazing for the passenger deck is a mesh of its own
    for (let i = -11; i <= 11; i++) for (const y of [6.85, 7.25]) k.box(.05, .05, 3.8, { p: [s * (half(i * 4.33) - .1), y, i * 4.33], c: W });
    // the rescue boat in its bay
    const bz = s * 37.9; k.sph(1, { p: [s * 12.3, 4.3, bz], s: [.75, .62, 2.6], c: '#d2502a' }, 12); k.box(.9, .3, 3.2, { p: [s * 12.3, 4.75, bz], c: '#2f3335' }); for (const d of [-2.6, 2.6]) pole(k, [s * 11.6, CAR, bz + d], [s * 12.6, 5.5, bz + d], .09, { c: W }); void boat;
    // fenders along the green band
    for (let i = -14; i <= 14; i++) if (i % 2) k.cyl(.13, .13, .5, { p: [s * (half(i * 4) + .04), 2.9, i * 4], c: '#123c2f' }, 6);
  }
  // ---- the car deck inside: casings with the stairs and engines, the raised side lanes, the ceiling
  for (const s of [1, -1]) {
    for (let i = -3; i <= 3; i++) { box(k, s * 7.1, i * 13.5, .5, 7.5, CAR, 8.5, { c: '#e3e4df', g: .6 }); box(k, s * 7.1, i * 13.5, .54, 7.54, CAR, CAR + .5, { c: '#c9a73a' }); }
    k.box(5.6, .16, 88, { p: [s * 10.2, WING - .08, 0], c: '#74797a', g: .85 }); for (let i = -10; i <= 10; i++) { k.box(.16, 3, .16, { p: [s * 7.5, (CAR + WING) / 2, i * 4.33], c: W }); }
    for (const e of [1, -1]) { // walls that lead the cars in from the nose, with their yellow kerbs
      const A: P3 = [s * 6.9, CAR, e * 52], B: P3 = [s * 10.5, CAR, e * 61.6], up = (p: P3, y: number): P3 => [p[0], p[1] + y, p[2]]; quad(k, up(A, .35), up(A, 1.9), up(B, 1.2), up(B, .35), w); quad(k, B, up(B, 1.2), up(A, 1.9), A, w); quad(k, A, up(A, .35), up(B, .35), B, { c: '#d8ab2c' }); pole(k, up(A, .3), up(B, .3), .14, { c: '#d8ab2c' }); pole(k, up(A, 1.9), up(B, 1.2), .06, { c: '#fafafa' });
    }
  }
  for (let i = -11; i <= 11; i++) { k.box(26, .35, .22, { p: [0, 8.32, i * 4.33], c: CEIL }); for (const x of [-10, -3.2, 3.2, 10]) k.box(.22, .1, 1.3, { p: [x, 8.12, i * 4.33 + 2], c: '#fff6df', e: 5 }); }
  // ---- the passenger deck: floor, ceiling, the end walls with their doors
  // they follow the hull and stop at the end walls: outside those, the corner decks lie at the same height
  const inside = (inset: number, bay: number): [number, number][] => { const o = outline(-47, 47, inset), n = o.length / 2; return [...o.slice(0, n), [6.6, 47], [6.6, bay], [-6.6, bay], [-6.6, 47], ...o.slice(n), [-6.6, -47], [-6.6, -bay], [6.6, -bay], [6.6, -47]]; };
  slab(k, inside(.13, 50), PAX - .3, PAX, { c: FLOOR, g: .55 }); slab(k, inside(.14, 49.8), 8.45, 8.49, { c: '#c9cbc6' });
  for (let i = -10; i <= 10; i++) for (const x of [-9.2, -3, 3, 9.2]) k.box(1.2, .05, .6, { p: [x, 11.44, i * 4.38 + 1], c: '#fff4dc', e: 3.2 });
  slab(k, outline(-46.92, 46.92, .16), SUN - .25, SUN, { c: '#8f9391', g: .9 }); slab(k, outline(-46.9, 46.9, .17), 11.45, 11.49, { c: '#e6e4dd', g: .8 });
  for (const s of [1, -1]) k.box(1.5, .01, 88, { p: [s * 8.4, PAX + .006, 0], c: '#2f6f66', g: .7 }); // the two long aisles
  for (const e of [1, -1]) {
    // the middle bay, five windows wide, that looks out over the bow
    k.box(13.2, .3, 3, { p: [0, SUN - .15, e * 48.42], c: '#8f9391', g: .9 }); const Z = e * 50, T = .16; k.box(13.2, .98, T, { p: [0, PAX + .49, Z], ...w }); k.box(13.2, .85, T, { p: [0, SUN - .425, Z], ...w }); for (let i = 0; i <= 5; i++) k.box(i % 5 ? .28 : .5, 1.15, T, { p: [-6.35 + i * 2.54, 10.35, Z], ...w }); // sill, head, posts
    k.box(12.4, 1.35, .2, { p: [0, 8.1, e * 50.12], ...w }); for (const x of [-4, 4]) for (let i = 0; i < 4; i++) k.box(.18, .42, .02, { p: [x - .42 + i * .28, 7.95, e * 50.24], r: [0, 0, .6 * e], c: i % 2 ? '#16181a' : '#e0b32c' });
    for (const s of [1, -1]) {
      k.box(T, 2.95, 3.1, { p: [s * 6.6, PAX + 1.47, e * 48.5], ...w }); const X = half(47); // the corner decks: a wall with a wide doorway
      box(k, s * 7.4, e * 47, 1.4, T, PAX, SUN, w); box(k, s * (10.3 + X) / 2, e * 47, X - 10.3, T, PAX, SUN, w); box(k, s * 9.2, e * 47, 2.2, T, PAX + 2.15, SUN, w); for (const x of [8.08, 10.32]) k.box(.1, 2.15, .24, { p: [s * x, PAX + 1.07, e * 47], c: GREEN });
      // the fork's deck, its deep white edge and its rail
      const O: [number, number][] = [], I: [number, number][] = []; for (let i = 0; i <= 8; i++) { const z = 47 + (FORK_END - 47) * i / 8; O.push([s * (half(z) - .02), e * z]); if (z > 50.1) I.push([s * fork(z), e * z]); } I.unshift([s * 6.6, e * 47], [s * 6.6, e * 50.08], [s * fork(50.08), e * 50.08]); /* square round the middle bay, whose floor is at the same height */ const F = [...O, [s * 9.6, e * (FORK_END + .55)] as [number, number], ...I.reverse()]; if (s * e < 0) F.reverse(); slab(k, F, PAX - .3, PAX, { c: '#8b9291', g: .85 }); slab(k, F, PAX - 1, PAX - .31, w);
      const R: P3[] = [[s * 12.5, PAX, e * 47.2], ...[50, 56, 59.2, 61].map(z => [s * (half(z) - .15), PAX, e * z] as P3), [s * 9.7, PAX, e * (FORK_END + .4)], [s * (fork(61.4) + .3), PAX, e * 61.2], [s * (fork(56) + .15), PAX, e * 56], [s * (fork(50.4) + .15), PAX, e * 50.4]]; for (let i = 0; i < R.length - 1; i++) if (s > 0 && e < 0 && i === 2) /* the way ashore: a gate closes it at sea */ continue; else rail(k, R[i], R[i + 1]);
      // stairs from the fork to the sun deck, beside the front windows
      for (let i = 0; i < 15; i++) k.box(1.15, .05, .3, { p: [s * 7.5, PAX + .2 * (i + 1), e * (54 - i * .32)], c: '#2c6d55' }); for (const x of [6.88, 8.12]) { pole(k, [s * x, PAX, e * 54.2], [s * x, SUN, e * 49.4], .07, { c: RAIL }); pole(k, [s * x, PAX + 1, e * 54.2], [s * x, SUN + 1, e * 49.4], .035, { c: RAIL }); for (let i = 0; i <= 4; i++) { const t = i / 4; pole(k, [s * x, PAX + 2.95 * t, e * (54.2 - 4.8 * t)], [s * x, PAX + 1 + 2.95 * t, e * (54.2 - 4.8 * t)], .025, { c: RAIL }, 4); } }
      k.box(1.6, .25, 2.47, { p: [s * 7.53, SUN - .125, e * 48.315], c: '#8f9391' });
      k.tor(.33, .07, { p: [s * 11.7, PAX + .75, e * 47.25], r: [0, 0, 0], c: '#e2572c' }); // life rings
      rail(k, [s * (X - .15), SUN, e * 47], [s * 8.4, SUN, e * 47]); rail(k, [s * 6.75, SUN, e * 49.9], [s * .02, SUN, e * 49.9]);
    }
    // the wheelhouse: a white house with a rounded face, a band of windows leaning out, and a green roof with deep eaves
    const face = (r: number, d: number, n = 10): [number, number][] => { const o: [number, number][] = [[-r, 40.4 - d * .3]]; for (let i = 0; i <= n; i++) { const x = -r + 2 * r * i / n; o.push([x, 47 + d - .055 * x * x]); } o.push([r, 40.4 - d * .3]); return (e > 0 ? o : o.map(([x, z]) => [x, -z] as [number, number]).reverse()); };
    slab(k, face(5.1, 0), SUN, 14.05, w); slab(k, face(4.95, .1), 14.05, 15.45, { c: '#20282b', g: .15, e: 1.5 }); for (let i = 0; i <= 8; i++) { const x = -4.95 + 9.9 * i / 8, z = 47.14 - .055 * x * x; pole(k, [x, 14.05, e * z], [x, 15.5, e * (z + .12)], .07, { c: RAIL }, 5); } for (const s of [1, -1]) for (const z of [41, 43.2, 45.2]) k.box(.08, 1.4, .14, { p: [s * 4.97, 14.75, e * z], c: RAIL });
    slab(k, face(5.95, 1), 15.45, 15.72, { c: '#1f7455', g: .5 }); slab(k, face(5.3, .45), 15.72, 16.05, { c: '#1f7455', g: .5 }); slab(k, face(4.2, -.4), 16.05, 16.25, { c: '#22805e', g: .5 });
    for (const x of [-3.2, 3.2]) { k.cyl(.05, .05, .7, { p: [x, 16.5, e * 45], c: W }, 6); k.cyl(.28, .28, .34, { p: [x, 17, e * 45], r: [Math.PI / 2, 0, 0], c: '#2f3436' }, 10); }
    // the house behind it, the mast with its radars, and the pole the helm lines up by
    box(k, 0, e * 37, 6.6, 7.2, SUN, 14.5, w); for (const s of [1, -1]) for (const z of [35, 38.4]) k.box(.05, .8, .8, { p: [s * 3.33, 13.4, e * z], ...GLASS }); k.box(7, .15, 7.6, { p: [0, 14.55, e * 37], c: '#cfd3cf' });
    { const m: P3 = [0, 14.4, e * 39.6], t: P3 = [0, 21.4, e * 38.4]; pole(k, m, t, .2, w); for (const s of [1, -1]) pole(k, [s * 1.1, 14.4, e * 38.2], [0, 18.4, e * 38.9], .1, w); k.box(3.4, .08, .5, { p: [0, 18.2, e * 39], c: W }); k.box(2.2, .16, .22, { p: [0, 18.75, e * 39.4], r: [0, .5, 0], c: W }); k.cyl(.18, .22, .45, { p: [0, 18.45, e * 39.4], c: W }, 8); k.box(2, .06, .06, { p: [0, 20, e * 38.6], c: W }); k.box(1.4, .14, .2, { p: [.8, 17.1, e * 39.6], r: [0, -.7, 0], c: W }); k.sph(.13, { p: [0, 21.5, e * 38.4], c: '#fff3d8', e: 9 }, 6); }
    pole(k, [0, 12, e * 49.9], [0, 15.4, e * 57.5], .08, w); pole(k, [-1.6, 12, e * 49.9], [0, 13.6, e * 53.4], .05, w); pole(k, [1.6, 12, e * 49.9], [0, 13.6, e * 53.4], .05, w);
    // the glazed shelter on the sun deck: sloping panes between white ribs
    { const z0 = 20.4, z1 = 33.2, r = 6.4, n = 7; for (const s of [1, -1]) { box(k, s * (r - .1), e * (z0 + z1) / 2, .2, z1 - z0, SUN, SUN + .85, w); for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n; pole(k, [s * r, SUN + .8, e * z], [s * (r - 1), 14.4, e * z], .08, w, 5); pole(k, [s * (r - 1), 14.4, e * z], [0, 14.75, e * z], .07, w, 5); } pole(k, [s * (r - 1), 14.4, e * z0], [s * (r - 1), 14.4, e * z1], .09, w, 5); } k.box(1.2, .12, z1 - z0, { p: [0, 14.8, e * (z0 + z1) / 2], ...w }); for (let r2 = 0; r2 < 4; r2++) for (const s of [1, -1]) { k.box(3.4, .06, .5, { p: [s * 2.9, SUN + .45, e * (22.4 + r2 * 2.9)], c: '#1d5c45' }); k.box(3.4, .5, .07, { p: [s * 2.9, SUN + .75, e * (22.1 + r2 * 2.9)], r: [-.15 * e, 0, 0], c: '#1d5c45' }); for (const x of [-1.4, 1.4]) k.box(.07, .45, .45, { p: [s * 2.9 + x, SUN + .22, e * (22.4 + r2 * 2.9)], c: '#184a38' }); } }
    // benches and rafts on the open deck
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const z = e * (12 + i * 3.4); k.box(.5, .06, 2.4, { p: [s * 10.2, SUN + .45, z], c: '#1d5c45' }); k.box(.07, .5, 2.4, { p: [s * 9.95, SUN + .75, z], c: '#1d5c45' }); for (const d of [-1, 1]) k.box(.45, .45, .07, { p: [s * 10.2, SUN + .22, z + d], c: '#184a38' }); k.cyl(.42, .42, 1.3, { p: [s * 11.6, SUN + .75, e * (24 + i * 1.9)], r: [Math.PI / 2, 0, 0], ...w }, 10); k.box(.7, .3, 1.1, { p: [s * 11.6, SUN + .16, e * (24 + i * 1.9)], c: '#5f6664' }); }
  }
  for (const s of [1, -1]) for (let i = 0; i < 12; i++) { const a = -46.9 + 93.8 * i / 12, b = -46.9 + 93.8 * (i + 1) / 12; rail(k, [s * (half(a) - .15), SUN, a], [s * (half(b) - .15), SUN, b]); }
  // ---- amidships on the sun deck: the engine casing with sloping ends, and the funnel with its raindrop (crossing.ts paints that)
  { const E: [number, number][] = [[-10.6, SUN], [9, SUN], [7.2, 13.75], [-8.6, 13.75]], g = new THREE.ExtrudeGeometry(new THREE.Shape(E.map(q => new THREE.Vector2(...q))), { depth: 9.6, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(4.8, 0, 0); k.add(g, w); for (const s of [1, -1]) { for (const z of [-5, 3.6]) k.box(.06, 1.75, .85, { p: [s * 4.82, SUN + .9, z], c: '#c7cbc8' }); for (const z of [-1.4, .9]) for (let i = 0; i < 6; i++) k.box(.08, .1, 1.7, { p: [s * 4.83, 12.2 + i * .2, z], c: '#aeb4b1' }); }
    const F = (y: number) => { const u = (y - 13.75) / 3.6; return { a: -6.5 + 1.3 * u, b: 5.2 - .8 * u, w: 2.9 - .75 * u }; }, seg = (y0: number, y1: number, c: string) => { const p = F(y0), q = F(y1), n = 12, r = (f: { a: number; b: number; w: number }, i: number, y: number): P3 => { const t = i / n * Math.PI * 2, X = Math.cos(t), Z = Math.sin(t); return [Math.sign(X) * Math.abs(X) ** .6 * f.w, y, (f.a + f.b) / 2 + Math.sign(Z) * Math.abs(Z) ** .6 * (f.b - f.a) / 2]; }; for (let i = 0; i < n; i++) quad(k, r(p, i + 1, y0), r(p, i, y0), r(q, i, y1), r(q, i + 1, y1), { c, g: .45 }); if (c === BLACK) { const s: [number, number][] = []; for (let i = 0; i < n; i++) { const v = r(q, i, y1); s.push([v[0], v[2]]); } slab(k, s, y1 - .1, y1, { c }); } };
    seg(13.75, 14.55, GREEN); seg(14.55, 16.7, W); seg(16.7, 17.35, BLACK); for (let i = 0; i < 5; i++) k.cyl(.36, .36, 1.1, { p: [i % 2 ? .75 : -.75, 17.75, -3.6 + i * 1.5], c: '#1b1d1f' }, 10); }
  box(k, 0, 28, 3, 3, SUN, 16.1, w); k.box(3.3, .14, 3.3, { p: [0, 16.15, 28], c: '#cfd3cf' }); // the lift tower, at one end only
  // ---- inside the passenger deck: booths by the windows, rows of armchairs, the galley and the stair casings
  for (const [i, q] of SEATS.entries()) { const d = Math.cos(q.yaw), booth = Math.abs(q.x) > 11, ww = booth ? 2.3 : 1.25, c = booth ? '#2d8079' : i % 5 === 2 ? '#26645a' : '#b98d58'; k.box(ww, .14, .62, { p: [q.x, PAX + .43, q.z], c, g: .5 }); k.box(ww, .72, .14, { p: [q.x, PAX + .82, q.z - d * .34], r: [-d * .14, 0, 0], c, g: .5 }); k.box(ww * .8, .36, .45, { p: [q.x, PAX + .18, q.z], c: '#4b4f50' }); if (!booth) for (const x of [-.6, .6]) k.box(.09, .22, .5, { p: [q.x + x, PAX + .58, q.z], c: '#34383a' }); }
  for (const s of [1, -1]) for (let i = -9; i < 9; i++) { k.box(1.7, .06, .72, { p: [s * 11.4, PAX + .74, i * 4.38 + 2.19 - 2.19], c: '#cdbf9f' }); k.box(.12, .72, .12, { p: [s * 11.4, PAX + .36, i * 4.38], c: '#55595a' }); }
  for (const e of [1, -1]) { box(k, 0, e * 17, 6.4, 6, PAX, 11.47, { c: '#d9d6cb' }); for (const s of [1, -1]) k.box(.06, 2, 1.1, { p: [s * 3.22, PAX + 1, e * 17], c: '#8d9794', m: .4 }); for (const z of [21.8, 42]) for (const x of [-5.6, 5.6]) k.cyl(.12, .12, 2.7, { p: [x, PAX + 1.33, e * z], c: '#c25a35' }, 8); }
  box(k, 0, 0, 4.4, 12, PAX, 11.47, { c: '#e7e1d2' }); for (const s of [1, -1]) { box(k, s * 3.6, 0, .7, 11, PAX, PAX + 1.02, { c: '#26645a' }); k.box(.95, .06, 11.2, { p: [s * 3.6, PAX + 1.05, 0], c: '#d8d3c7', g: .3 }); k.box(.06, .8, 9, { p: [s * 2.24, PAX + 2, 0], c: '#2a2f31', e: .6 }); for (let i = 0; i < 6; i++) k.box(.03, .5, 1.1, { p: [s * 2.28, PAX + 2, -3.6 + i * 1.45], c: ['#f0c95a', '#e8e4da', '#d96a3b'][i % 3], e: 1.4 }); for (const z of [-4, 3.4]) { k.box(.45, .4, .5, { p: [s * 3.6, PAX + 1.28, z], c: '#b9bdbd', m: .7, g: .3 }); } }
  return lit(k.geo(), (x, y, z) => { const a = Math.abs(z), i = Math.abs(x) < half(z) - .1; return !i ? 0 : y >= PAX - .01 && y < 11.5 ? a < (Math.abs(x) < 6.6 ? 49.9 : 46.99) ? .5 : 0 : a < 51 && y > CAR - .05 && y < 8.5 ? .3 : 0; });
}
/** The see-through glass: the passenger deck's side and end windows and the sun deck shelter. */
export function boatGlass() {
  const p: number[] = [], add = (a: P3, b: P3, c: P3, d: P3) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const s of [1, -1]) for (let i = -20; i <= 20; i++) { const a = i * 2.19 - .86, b = i * 2.19 + .86; add([s * (half(a) - .07), 9.4, a], [s * (half(a) - .07), 10.75, a], [s * (half(b) - .07), 10.75, b], [s * (half(b) - .07), 9.4, b]); }
  for (const e of [1, -1]) { add([-6.4, 9.78, e * 50], [-6.4, 10.92, e * 50], [6.4, 10.92, e * 50], [6.4, 9.78, e * 50]); const a = e * 20.4, b = e * 33.2; for (const s of [1, -1]) { add([s * 6.4, SUN + .85, a], [s * 5.4, 14.4, a], [s * 5.4, 14.4, b], [s * 6.4, SUN + .85, b]); add([s * 5.4, 14.42, a], [0, 14.77, a], [0, 14.77, b], [s * 5.4, 14.42, b]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
/** What the player walks on and into. */
export function boatSolids(): Solid[] {
  const o: Solid[] = [], b = (x: number, z: number, w: number, d: number, y0: number, y1: number, yaw = 0) => o.push({ p: [x, (y0 + y1) / 2, z], h: [w / 2, (y1 - y0) / 2, d / 2], yaw });
  b(0, 0, 26.2, 104, 1.6, CAR); for (const e of [1, -1]) { b(0, e * 56.5, 22, 11, 1.6, CAR); b(0, e * 63.6, 15.6, 3.6, 1.6, CAR); } // car deck
  for (const s of [1, -1]) {
    const Z = [-61.5, -56, -50, -44, 44, 50, 56, 61.5]; for (let i = 0; i < Z.length - 1; i++) { const a = Z[i], c = Z[i + 1], x0 = half(a), x1 = half(c), l = Math.hypot(c - a, x1 - x0), top = Math.max(Math.abs(a), Math.abs(c)) > 47 ? PAX : SUN; b(s * ((x0 + x1) / 2 - .1), (a + c) / 2, .25, l, CAR, top, s * Math.atan2(x1 - x0, c - a)); }
    for (let i = -3; i <= 3; i++) b(s * 7.1, i * 13.5, .5, 7.5, CAR, 8.5); b(s * 10.2, 0, 5.6, 88, WING - .16, WING);
    for (const e of [1, -1]) {
      b(s * 8.7, e * 56.8, .3, 10.3, CAR, CAR + 1.5, s * e * Math.atan2(3.6, 9.6)); // the walls at the nose
      b(s * 9.05, e * 53, 7.2, 6.1, PAX - .4, PAX); b(s * 9.2, e * 58.9, 5.6, 5.9, PAX - .4, PAX); b(s * 9.8, e * 48.6, 6.6, 3.5, PAX - .4, PAX); // forks, out to the hull's side so there is no gap to step into
      const X = [[12.45, 47.2, 11.8, 56], [11.8, 56, 11.2, 59.2], [11.2, 59.2, 10.6, 61.4], [10.6, 61.4, 7.4, 61.6], [7.4, 61.6, 6.3, 55.5], [6.3, 55.5, 5.4, 50.2]] as const; for (const [i, [x0, z0, x1, z1]] of X.entries()) if (i === 1 && s > 0 && e < 0) continue; else b(s * (x0 + x1) / 2, e * (z0 + z1) / 2, .1, Math.hypot(x1 - x0, z1 - z0), PAX, PAX + 1.15, s * e * Math.atan2(x1 - x0, z1 - z0));
      b(s * 7.4, e * 47, 1.4, .2, PAX, SUN); b(s * 11.7, e * 47, 2.5, .2, PAX, SUN); b(s * 6.6, e * 48.5, .2, 3.1, PAX, SUN); b(s * 9.2, e * 47, 2.2, .2, PAX + 2.2, SUN);
      o.push({ p: [s * 7.5, (PAX + SUN) / 2 - .14, e * 51.8], h: [.6, .1, Math.hypot(4.8, 2.95) / 2 + .1], pitch: e * Math.atan2(2.95, 4.8) }); // stairs
      for (const x of [6.85, 8.15]) o.push({ p: [s * x, (PAX + SUN) / 2 + .5, e * 51.8], h: [.05, .5, Math.hypot(4.8, 2.95) / 2], pitch: e * Math.atan2(2.95, 4.8) });
      b(s * 10.4, e * 47, 4.1, .1, SUN, SUN + 1.15); b(s * 3.4, e * 49.9, 6.7, .1, SUN, SUN + 1.15); b(s * 6.3, e * 26.8, .3, 12.8, SUN, SUN + 1.6); b(s * 8.35, e * 48.2, .1, 2.6, SUN, SUN + 1.1);
    }
    b(s * (B2 - .15), 0, .1, 80, SUN, SUN + 1.15); for (const e of [1, -1]) b(s * 12.95, e * 43.5, .1, 7.2, SUN, SUN + 1.15);
    for (let i = -9; i <= 9; i++) b(s * 11.4, i * 4.38, 2.3, 3, PAX, PAX + .75); b(s * 3.6, 0, .95, 11.2, PAX, PAX + 1.1);
  }
  b(0, 0, 26.2, 100, PAX - .4, PAX); b(0, 0, 26, 94, SUN - .28, SUN); // passenger and sun decks
  for (const e of [1, -1]) { b(0, e * 48.4, 16.6, 3.2, SUN - .28, SUN); b(0, e * 50, 13.2, .2, PAX, SUN); b(0, e * 43.7, 10.2, 6.8, SUN, 16); b(0, e * 37, 6.6, 7.2, SUN, 14.5); b(0, e * 17, 6.4, 6, PAX, 11.47); for (let r = 0; r < 6; r++) b(0, e * (25 + r * 3), 10.4, .7, PAX, PAX + .8); }
  b(0, 0, 4.4, 12, PAX, 11.47); b(0, -.8, 9.6, 18, SUN, 13.75); b(0, 28, 3, 3, SUN, 16); return o;
}
/** The gate in the rail by the walkway: shut while the boat is under way. */
export function gateGeo() { const k = new Kit(), a: P3 = [half(56) - .15, PAX, -56], b: P3 = [half(59.2) - .15, PAX, -59.2]; rail(k, a, b, 1.1, '#d8ab2c'); return k.geo(); }
export const GATE_SOLID: Solid = { p: [(half(56) + half(59.2)) / 2 - .15, PAX + .55, -57.6], h: [.06, .55, 1.65], yaw: Math.atan2(half(56) - half(59.2), 3.2) };
/** Painted words on a board. */
export function board(t: string, w: number, h: number, color: string, back?: string, sub?: string) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.max(32, Math.round(1024 * h / w)); const g = c.getContext('2d')!; if (back) { g.fillStyle = back; g.fillRect(0, 0, c.width, c.height); } g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 ${c.height * (sub ? .46 : .7)}px 'Figtree Variable',system-ui,sans-serif`; g.fillText(t, 512, c.height * (sub ? .34 : .53), 980); if (sub) { g.font = `650 ${c.height * .26}px 'Figtree Variable',system-ui,sans-serif`; g.fillText(sub, 512, c.height * .76, 980); }
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: x, transparent: !back, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 })); return m;
}
/** The line's mark on the funnel: a fat raindrop with a wave through it. */
function drop() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; g.fillStyle = '#1f6f8f'; g.beginPath(); g.moveTo(128, 14); g.bezierCurveTo(150, 80, 214, 120, 214, 168); g.arc(128, 168, 86, 0, Math.PI); g.bezierCurveTo(42, 120, 106, 80, 128, 14); g.fill(); g.strokeStyle = '#f2f3ef'; g.lineWidth = 16; g.beginPath(); for (let x = 40; x <= 216; x += 4) g.lineTo(x, 178 + Math.sin(x / 15) * 9); g.stroke(); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshStandardMaterial({ map: x, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); }
/** Names, boards and the funnel's mark, as separate small meshes. */
export function boatSigns(name: string) {
  const g = new THREE.Group(), put = (m: THREE.Mesh, x: number, y: number, z: number, yaw: number, pitch = 0) => { m.position.set(x, y, z); m.rotation.set(pitch, yaw, 0, 'YXZ'); g.add(m); };
  for (const e of [1, -1]) {
    put(board(name.toUpperCase(), 3.6, .52, '#f0c14b', WOOD), 0, 13.45, e * 47.06, e > 0 ? 0 : Math.PI);
    for (const s of [1, -1]) { const z0 = 55, z1 = 59, x0 = half(z0), x1 = half(z1), a = Math.atan2(x0 - x1, z1 - z0); put(board(name.toUpperCase(), 3.4, .72, '#eef0ea', undefined, NAMES.port), s * ((x0 + x1) / 2 + .03), 2.97, e * 57, s * (Math.PI / 2 - e * a)); }
  }
  for (const s of [1, -1]) { put(drop(), s * 2.62, 15.6, -.6, s * Math.PI / 2, -.2); put(board(NAMES.galley, 5, .5, '#f6e7bd', '#26645a'), s * 2.27, PAX + 2.55, 0, s * Math.PI / 2); put(board(NAMES.line, 16, 1.15, '#1c5a46'), s * (B2 + .03), 5.55, 0, s * Math.PI / 2); }
  return g;
}
