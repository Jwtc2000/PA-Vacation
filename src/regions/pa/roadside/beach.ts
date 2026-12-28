/** What stands around Hollywood Beach, along the trail in front of the shingled restaurant and by the marine life center, modelled from street photos of February and April 2026: two tall birds on a boulder, a bird of steel plates on a stone trough,
 *  white mushroom lamps, rhododendrons, a bicycle locker, a green rack, a black timber stair, trash cans of pebbled concrete; and the runs beside them: a navy railing at the beach, a glass wind wall, green beach grass.
 *  Metres, base at 0, front toward +z. The sculptures stand in for real ones: simplified, with no title and no name. */
import * as THREE from 'three';
import { hash } from '../../../world/types';
import { pole } from '../fleet/hull';
import type { Piece } from './plan';
import { rig, tris, type Mesh4 } from './runs';
import type { Model } from './things';
import type { Kit, PO } from '../../../world/kit';

type P3 = [number, number, number];
const NAVY = { c: '#1f3350', g: .5, m: .15 }, BLACK = { c: '#1a1b1c', g: .8 }, BRONZE = { c: '#23282b', g: .42, m: .35 }, PALE = { c: '#a6a59d', g: .95 }, CONC = { c: '#8d8a81', g: .96 };
const f = (t: { x: number; z: number }, i: number, j: number) => hash(Math.round(t.x * 7) + i * 13, Math.round(t.z * 7) + j * 5);
const stone = (r: number, seed: number) => { const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, q = 1 + .12 * Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 + seed * 2) + .07 * Math.sin(y * 5 + x * 3 + seed * 3); p.setXYZ(i, x * q * r, y * q * r, z * q * r); } g.computeVertexNormals(); return g; };
/** A round limb through points, with a thickness at each. */
const limb = (k: Kit, P: P3[], R: number[], o: PO, n = 9) => { const c = new THREE.CatmullRomCurve3(P.map(q => new THREE.Vector3(...q))), m = 14, Q = c.getPoints(m), r = (t: number) => { const u = t * (R.length - 1), i = Math.min(R.length - 2, Math.floor(u)); return R[i] + (R[i + 1] - R[i]) * (u - i); }; for (let i = 0; i < m; i++) { const a = Q[i], b = Q[i + 1], d = b.clone().sub(a), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), e = new THREE.Euler().setFromQuaternion(q), v = a.clone().add(b).multiplyScalar(.5); k.cyl(r((i + 1) / m), r(i / m), l * 1.06, { p: [v.x, v.y, v.z], r: [e.x, e.y, e.z], ...o }, n); } };
export const BEACH: Record<string, Model> = {
  /** Two slender seabirds of dark bronze on a pale boulder, one with its bill up, the other bent over it. */
  seabirds: { far: true, make: k => {
    k.box(2.3, .16, 1.25, { p: [0, .08, 0], c: '#3b3c3a', g: .95 }); k.add(stone(.62, 3), { p: [.1, .42, 0], s: [1.35, .72, .8], ...PALE }); k.add(stone(.3, 7), { p: [-.75, .3, .15], s: [1.1, .7, .9], ...PALE });
    limb(k, [[-.42, .7, .02], [-.35, 1.05, .02], [-.2, 1.5, .02], [-.12, 1.85, .02]], [.07, .2, .19, .08], BRONZE); limb(k, [[-.12, 1.82, .02], [-.12, 2.02, .02], [-.2, 2.2, .02], [-.16, 2.36, .02]], [.08, .06, .06, .05], BRONZE, 7); k.cyl(.006, .035, .3, { p: [-.1, 2.5, .02], r: [0, 0, -.35], ...BRONZE }, 6); for (const e of [-.05, .06]) limb(k, [[-.45, .72, e], [-.62, .5, e]], [.06, .015], BRONZE, 5);
    limb(k, [[.2, .7, -.02], [.3, 1.05, -.02], [.45, 1.5, -.02], [.55, 1.95, -.02]], [.07, .19, .2, .09], BRONZE); limb(k, [[.55, 1.92, -.02], [.62, 2.2, -.02], [.55, 2.45, -.02], [.36, 2.5, -.02], [.26, 2.4, -.02]], [.09, .06, .055, .05, .035], BRONZE, 7); k.cyl(.005, .03, .28, { p: [.2, 2.28, -.02], r: [0, 0, 2.7], ...BRONZE }, 6);
    for (const [x, y, a] of [[-.3, 1.3, -.3], [.42, 1.35, -.28]]) k.sph(.2, { p: [x + .05, y, .06], s: [.62, 1.9, .7], r: [0, 0, a], c: '#2c3336', g: .4, m: .3 }, 9);
  }, solid: () => [[0, .5, 0, 1.1, .5, .6], [0, 1.6, 0, .6, .7, .25]] },
  /** A bird folded from steel plates that stands on a long stone trough. */
  platebird: { make: k => {
    k.box(2.9, .16, 1.5, { p: [0, .08, 0], c: '#5f5d55', g: .98 }); k.box(2.8, .62, 1.4, { p: [0, .4, 0], c: '#6b685f', g: .98 }); k.box(2.9, .1, 1.5, { p: [0, .74, 0], c: '#7b786d', g: .97 }); k.box(2.5, .04, 1.1, { p: [0, .8, 0], c: '#3c3a33', g: 1 });
    const S = { c: '#8f908a', g: .5, m: .35 }, T = { c: '#6f716d', g: .55, m: .35 }, A = (p: number[], o: PO) => { tris(k, p, o); tris(k, [...p.slice(6, 9), ...p.slice(3, 6), ...p.slice(0, 3)], o); };
    A([-.95, 2.3, 0, -.25, 2.45, 0, -.35, 2.18, .03], T); A([-.35, 2.18, .03, -.25, 2.45, 0, .05, 1.55, .1], S); A([-.35, 2.18, .03, .05, 1.55, .1, -.3, 1.35, .08], S); A([-.3, 1.35, .1, 1.2, 1.55, .04, .15, 1.02, .12], S); A([-.3, 1.35, .1, .05, 1.6, .1, 1.2, 1.55, .04], T); A([-.3, 1.35, -.1, 1.2, 1.55, -.04, .15, 1.02, -.12], T); A([1.2, 1.55, 0, 1.55, 1.75, 0, .9, 1.35, 0], S);
    for (const x of [.05, .3]) pole(k, [x, 1.1, 0], [x + .05, .8, 0], .025, T, 6);
  }, solid: () => [[0, .4, 0, 1.45, .4, .75], [.2, 1.5, 0, .9, .7, .15]] },
  /** A white lamp like a mushroom: a thick pipe with a flat round cap. */
  mushroom: { make: k => { const W = { c: '#c9cac5', g: .7 }; k.cyl(.13, .13, 1.05, { p: [0, .52, 0], ...W }, 14); k.cyl(.36, .36, .13, { p: [0, 1.14, 0], ...W }, 22); k.cyl(.3, .3, .02, { p: [0, 1.065, 0], c: '#f6efd6', e: 2.5 }, 20); }, solid: () => [[0, .6, 0, .2, .6, .2]] },
  /** A rhododendron in bloom. n: half its width, its height. c: the flowers. */
  rhodo: { make: (k, [r = 1, h = 1.5], t) => {
    for (let i = 0; i < 5; i++) { const a = i * 1.3; pole(k, [Math.cos(a) * .08, 0, Math.sin(a) * .08], [Math.cos(a) * r * .5, h * .55, Math.sin(a) * r * .5], .03, { c: '#4d3f33', g: 1 }, 5); }
    const n = Math.round(95 * r * r + 30), L = ['#2c3f22', '#364b28', '#40572f'], F = new THREE.Color(t.c ?? '#c2307c'); for (let i = 0; i < n; i++) { const a = i * 2.39996, y = 1 - 1.45 * (i + .5) / n, q = Math.sqrt(Math.max(0, 1 - y * y)), z = .86 + .18 * f(t, i, 1), p: P3 = [Math.cos(a) * q * r * z, h * (.52 + y * .44 * z), Math.sin(a) * q * r * z], bloom = f(t, i, 2) < .62 && y > -.25; k.sph(.13 + .06 * f(t, i, 3), { p: [p[0] * .93, p[1] - .03, p[2] * .93], s: [1.25, .8, 1.25], c: L[i % 3], g: 1 }, 5); if (bloom) k.sph(.1 + .04 * f(t, i, 4), { p, s: [1, .8, 1], c: '#' + F.clone().multiplyScalar(.82 + .3 * f(t, i, 5)).getHexString(), g: .9 }, 5); }
  }, solid: ([r = 1, h = 1.5]) => [[0, h / 2, 0, r * .6, h / 2, r * .6]] },
  /** A blue plastic locker for bicycles with one door open. */
  /** A bell hung from the arm of a tall squared timber, on a small concrete foot. */
  bellpost: { far: true, make: (k, [h = 4.3], t) => {
    const W = { c: t.c ?? '#9a5f33', g: .9 }, A = { c: '#8b8375', g: .95 }; k.box(.42, .3, .42, { p: [0, .12, 0], ...CONC }); k.box(.27, h, .27, { p: [0, h / 2, 0], ...W }); k.cyl(.02, .19, .2, { p: [0, h + .1, 0], r: [0, Math.PI / 4, 0], ...W }, 4);
    k.box(2.5, .24, .2, { p: [.55, h * .62, .12], r: [0, 0, .05], ...A }); for (const y of [-.07, .07]) k.cyl(.02, .02, .36, { p: [0, h * .62 + y, .1], r: [Math.PI / 2, 0, 0], c: '#4b4a46', m: .5 }, 8); k.box(.06, .16, .06, { p: [1.3, h * .62 - .1, .12], c: '#3b3c38', m: .4 });
    k.lathe([[.36, 0], [.34, .06], [.27, .2], [.23, .4], [.2, .52], [.1, .6], [0, .62]], { p: [1.3, h * .62 - .8, .12], c: '#4f564c', m: .35, g: .6 }, 20); k.sph(.06, { p: [1.3, h * .62 - .82, .12], c: '#33352f' }, 8);
  }, solid: ([h = 4.3]) => [[0, h / 2, 0, .2, h / 2, .2]] },
  /** The parking lot's carved sign of red-brown boards between two square posts, an octopus and gold letters on its front, battens on its back. */
  carvedsign: { far: true, make: k => {
    const B = { c: '#6b3322', g: .85 }, D = { c: '#5a2b1d', g: .9 }; for (const x of [-.66, .66]) k.box(.15, 3, .2, { p: [x, 1.5, 0], ...B }); k.box(1.24, 2.25, .07, { p: [0, 2, -.05], ...B }); k.box(1.24, .26, .1, { p: [0, 3.02, -.04], ...B }); for (const y of [1.1, 1.75, 2.6]) k.box(1.2, .12, .07, { p: [0, y, -.11], ...D });
    const T = { c: '#3f8d86', g: .6 }; k.sph(.2, { p: [0, 2.52, .05], s: [1, 1.15, .25], ...T }, 12); for (let i = 0; i < 8; i++) { const e = i < 4 ? -1 : 1, n = i % 4; let w: P3 = [e * .08, 2.4, .05]; for (let q = 1; q <= 9; q++) { const u = q / 9, p: P3 = [e * (.08 + u * (.42 - n * .07) + Math.sin(u * 7 + n) * .035), 2.4 + (n < 2 ? .2 - n * .16 : -.18 * (n - 1)) * u + Math.sin(u * 6 + n * 2) * .05, .05]; pole(k, w, p, .034 * (1 - u * .6), T, 6); w = p; } } for (const e of [-1, 1]) k.sph(.028, { p: [e * .08, 2.52, .1], c: '#1d2422' }, 6);
  }, solid: () => [[0, 1.5, 0, .75, 1.5, .12]] },
  /** What hangs on the lot's two lamp poles: a pair of thin banner arms and a small green notice. */
  lampbars: { make: (k, [y = 5.2]) => { for (const u of [y, y + 1.5]) k.cyl(.016, .016, 1.5, { p: [0, u, 0], r: [0, 0, Math.PI / 2 - .03], c: '#777b78', m: .5, g: .5 }, 7); k.box(.34, .62, .015, { p: [0, 2.55, .13], c: '#e6e9e4', g: .6 }); k.box(.3, .2, .012, { p: [0, 2.73, .137], c: '#2a7a52', g: .6 }); for (let i = 0; i < 4; i++) k.box(.22, .025, .01, { p: [0, 2.55 - i * .06, .139], c: '#2a7a52', g: .6 }); for (const u of [2.35, 2.75]) k.cyl(.105, .105, .02, { p: [0, u, 0], c: '#9a9d99', m: .6 }, 12); } },
  /** A cloth on a pole, hanging in a light wind: 0 the stars and stripes, 1 the state's green, 2 the maple leaf. */
  cloth: { far: true, make: (k, [h = 9, kind = 0]) => {
    const n = 14, m = 13, W = 1.5, H = .9, col = (i: number, j: number) => { const u = (i + .5) / n, v = (j + .5) / m; if (kind === 0) return u < .42 && v < .54 ? ((i + j) % 2 ? '#2c3a66' : '#5d6990') : j % 2 ? '#e4e2dc' : '#a8323a'; if (kind === 1) return Math.hypot((u - .5) * W, (v - .5) * H) < .2 ? '#c9b46a' : '#22794b'; return u < .25 || u > .75 ? '#c0333a' : Math.abs(u - .5) * 3 + Math.abs(v - .5) * 1.6 < .5 ? '#c0333a' : '#e8e6e1'; };
    const at = (i: number, j: number): P3 => { const u = i / n, v = j / m; return [.05 + u * W * .82, h - .35 - v * H - u * u * .55, Math.sin(u * 7 + v) * .1 * u]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const g = new THREE.BufferGeometry(), q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; g.setAttribute('position', new THREE.Float32BufferAttribute([q[0], q[1], q[2], q[0], q[2], q[3], q[2], q[1], q[0], q[3], q[2], q[0]].flat(), 3)); g.computeVertexNormals(); k.add(g, { c: col(i, j), g: .85 }); }
  } },
  /** One bent hoop of navy pipe for a bicycle. */
  navyhoop: { make: k => { for (const s of [-.24, .24]) pole(k, [s, 0, 0], [s, .85, 0], .04, NAVY, 8); let w: P3 = [.24, .85, 0]; for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI, q: P3 = [Math.cos(a) * .24, .85 + Math.sin(a) * .13, 0]; pole(k, w, q, .04, NAVY, 8); w = q; } }, solid: () => [[0, .45, 0, .28, .45, .05]] },
  /** Red dogwood: a clump of bare red canes. */
  redtwig: { make: (k, [h = 1.1], t) => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .04 + .2 * f(t, i, 1), l = h * (.7 + .4 * f(t, i, 2)), o = r + l * (.12 + .3 * f(t, i, 3)); pole(k, [Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * o, l, Math.sin(a) * o], .011, { c: ['#6b2626', '#7d2f2a', '#552022'][i % 3], g: .7 }, 4); } } },
  bikelocker: { make: (k, [shut = 0]) => {
    const B = { c: '#1f5688', g: .5 }, I = { c: '#b09f7c', g: .9 }; k.box(1.95, 1.12, .95, { p: [0, .6, 0], ...B }); k.box(2.02, .1, 1.02, { p: [0, 1.2, 0], c: '#266295', g: .5 }); k.box(2, .08, 1, { p: [0, .04, 0], c: '#173f66', g: .7 }); for (const x of [-.6, .1, .75]) for (const z of [.48, -.48]) k.box(.03, .9, .02, { p: [x, .6, z], c: '#184a78', g: .6 }); for (const x of [-.75, .7]) k.cyl(.12, .12, .01, { p: [x, .82, .482], r: [Math.PI / 2, 0, 0], c: '#d9dcd8', g: .6 }, 14); k.box(.3, .12, .01, { p: [0, .98, .482], c: '#d9dcd8', g: .6 });
    if (shut) { k.box(.02, .98, .82, { p: [-.99, .6, 0], c: '#184a78', g: .6 }); return; }
    k.box(.02, .98, .82, { p: [-.99, .6, 0], c: '#2a231c', g: 1 }); k.box(.05, 1.05, .9, { p: [-1.32, .6, .78], r: [0, 1.05, 0], ...I }); for (const e of [-1, 1]) { const q = Math.cos(1.05), s = Math.sin(1.05); pole(k, [-1.32 + s * -.4 + .035, .6 - e * .45, .78 - q * .4], [-1.32 + s * .4 + .035, .6 + e * .45, .78 + q * .4], .025, { c: '#8a7a5b', g: .9 }, 4); }
  }, solid: () => [[0, .62, 0, 1, .62, .5]] },
  /** A bright green rack of bent pipe for bicycles, a longer one behind a short one. */
greenrack: { make: k => {
    const G = { c: '#2f9a63', g: .45, m: .1 }, path = (P: P3[], r = .035) => { for (let i = 1; i < P.length; i++) pole(k, P[i - 1], P[i], r, G, 7); };
    for (const e of [-1, 1]) { const z = e * 3.3; path([[-.5, 0, z], [-.5, .92, z], [-.4, 1, z], [.36, 1, z], [.48, .94, z], [.52, .8, z], [.48, .66, z], [.36, .58, z], [.3, .58, z], [.3, 0, z]], .04); for (const y of [.14, .34]) pole(k, [-.5, y, z], [.3, y, z], .03, G, 7); path(Array.from({ length: 13 }, (_, i): P3 => [.24 + Math.cos(i * .5236) * .17, .8 + Math.sin(i * .5236) * .17, z]), .022); }
    pole(k, [0, .72, -3.3], [0, .72, 3.3], .035, G, 7); pole(k, [0, .34, -3.3], [0, .34, 3.3], .03, G, 7);
    for (let n = 0; n < 7; n++) { const s = n % 2 ? 1 : -1, z = -2.7 + n * .9; path([[0, .72, z - .34], [s * .3, .74, z - .34], [s * .5, .76, z - .22], [s * .56, .77, z], [s * .5, .76, z + .22], [s * .3, .74, z + .34], [0, .72, z + .34]], .028); }
  }, solid: () => [[0, .45, 0, .3, .45, 3.3]] },
  /** Concrete steps with a black rail of heavy boards at each side. They climb toward -z. n: width, how high, how deep. */
  boardstair: { make: (k, [w = 2.2, h = .75, d = 1.9]) => {
    const n = Math.max(2, Math.round(h / .17)); for (let i = 0; i < n; i++) k.box(w, h * (i + 1) / n + .3, d / n + .02, { p: [0, (h * (i + 1) / n - .3) / 2, -d * (i + .5) / n], ...CONC });
    k.box(w + 1.2, .12, 1.3, { p: [0, -.035, .66], c: '#7c7a72', g: .97 });
    for (const s of [-1, 1]) { const x = s * (w / 2 + .1), A: P3 = [x, 0, .05], B: P3 = [x, h, -d - .1]; for (const q of [A, B]) k.box(.16, 1.15, .16, { p: [q[0], q[1] + .5, q[2]], ...BLACK }); const l = Math.hypot(h, d + .15), a = Math.atan2(h, d + .15); for (const y of [.42, .72, 1.02]) k.box(.07, .17, l + .5, { p: [x + s * .09, y + h / 2, -d / 2], r: [a, 0, 0], ...BLACK }); }
  }, solid: ([w = 2.2, h = .75, d = 1.9]) => { const n = Math.max(2, Math.round(h / .17)); return [...Array.from({ length: n }, (_, i): [number, number, number, number, number, number] => [0, h * (i + 1) / n / 2, -d * (i + .5) / n, w / 2, h * (i + 1) / n / 2, d / n / 2]), [-w / 2 - .12, h / 2 + .5, -d / 2, .08, .6, d / 2], [w / 2 + .12, h / 2 + .5, -d / 2, .08, .6, d / 2]]; } },
  /** A round trash can of pebbled concrete with a dark plastic dome. */
  pebblebin: { make: (k, _n, t) => { k.cyl(.33, .31, .82, { p: [0, .43, 0], c: '#77746a', g: 1 }, 20); for (let i = 0; i < 96; i++) { const a = i * 2.39996, y = .06 + .74 * (i + .5) / 96; k.box(.058, .045, .02, { p: [Math.cos(a) * .325, y, Math.sin(a) * .325], r: [0, Math.PI / 2 - a, 0], c: ['#8e8a7d', '#5f5b52', '#a39e90', '#6f675a'][(f(t, i, 1) * 4) | 0], g: 1 }); } k.cyl(.35, .35, .05, { p: [0, .86, 0], c: '#2a2d2e', g: .6 }, 20); k.lathe([[.34, 0], [.34, .1], [.29, .24], [.18, .33], [0, .36]], { p: [0, .88, 0], c: t.c ?? '#33383a', g: .5 }, 20); k.box(.3, .14, .04, { p: [0, 1, .31], r: [-.35, 0, 0], c: '#0b0c0d', g: .9 }); }, solid: () => [[0, .6, 0, .34, .6, .34]] },
  /** A wooden box for trash with a sloping lid. */
  trashbox: { make: k => { k.box(.7, 1.05, .68, { p: [0, .55, 0], c: '#8a6248', g: .9 }); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) k.box(.02, 1.05 + .06 * i, .15, { p: [s * .36, .55 + .03 * i, .25 - i * .165], c: ['#9a7052', '#8f6749', '#a3785a', '#946b4e'][i], g: .9 }); } for (let i = 0; i < 4; i++) k.box(.16, .95, .02, { p: [-.26 + i * .172, .5, .35], c: ['#a3785a', '#946b4e', '#9a7052', '#8f6749'][i], g: .9 }); k.box(.84, .05, .86, { p: [0, 1.2, 0], r: [.28, 0, 0], c: '#a57c5c', g: .85 }); k.box(.5, .16, .03, { p: [0, 1.02, .35], c: '#1c1a18', g: .9 }); }, solid: () => [[0, .6, 0, .37, .6, .36]] },
  /** A shrub clipped to a ball on a short trunk. */
  ballshrub: { make: (k, [h = 2.1], t) => { const c = t.c ?? '#7f7f35', r = h * .3; for (const [x, z] of [[.05, 0], [-.05, .04], [0, -.06]]) k.cyl(.03, .045, h - r, { p: [x, (h - r) / 2, z], r: [x, 0, z * 2], c: '#5a4a3a', g: .95 }, 6); for (let i = 0; i < 70; i++) { const y = 1 - 2 * (i + .5) / 70, a = i * 2.39996, u = Math.sqrt(1 - y * y), s = r * (.24 + .1 * f(t, i, 1)); k.sph(s, { p: [Math.cos(a) * u * r * .84, h - r + y * r * .8, Math.sin(a) * u * r * .84], c: [c, '#9a9640', '#6d6f30'][(f(t, i, 2) * 3) | 0], g: 1 }, 6); } }, solid: ([h = 2.1]) => [[0, h * .65, 0, h * .28, h * .3, h * .28]] },
  /** A thin post in black and white bands. */
  stripepost: { make: k => { for (let i = 0; i < 7; i++) k.cyl(.055, .055, .15, { p: [0, .075 + i * .15, 0], c: i % 2 ? '#d6d7d2' : '#1b1c1d', g: .6 }, 12); }, solid: () => [[0, .5, 0, .06, .5, .06]] },
  /** A shipping container without a word on it: ribbed sides, two doors with their bars at the front end. */
  container: { far: true, make: (k, [l = 6.1, h = 2.9], t) => {
    const c = t.c ?? '#cfc9b8', C = new THREE.Color(c), dark = '#' + C.clone().multiplyScalar(.8).getHexString(), W = 2.44, o = { c, g: .6, m: .15 }; k.box(W - .1, h - .3, l - .1, { p: [0, h / 2 + .05, 0], ...o }); k.box(W - .2, .12, l, { p: [0, .1, 0], c: '#2a2b2b', g: .9 });
    for (const x of [-1, 1]) { for (const z of [-1, 1]) k.box(.16, h, .16, { p: [x * (W / 2 - .08), h / 2, z * (l / 2 - .08)], c: dark, g: .6 }); for (const y of [.13, h - .06]) k.box(.1, .12, l, { p: [x * (W / 2 - .05), y, 0], c: dark, g: .6 }); const n = Math.round(l / .28); for (let i = 1; i < n; i++) k.box(.04, h - .3, .12, { p: [x * (W / 2 - .035), h / 2, -l / 2 + l * i / n], c: dark, g: .6 }); }
    for (const z of [-1, 1]) for (const y of [.13, h - .06]) k.box(W, .12, .12, { p: [0, y, z * (l / 2 - .06)], c: dark, g: .6 }); for (let i = 1; i < 9; i++) k.box(.1, h - .3, .04, { p: [-W / 2 + W * i / 9, h / 2, -l / 2 + .02], c: dark, g: .6 });
    for (const s of [-1, 1]) { k.box(W / 2 - .19, h - .32, .05, { p: [s * (W / 4 - .02), h / 2, l / 2 - .02], ...o }); for (const y of [.55, 1.05, 1.55, 2.05]) k.box(W / 2 - .3, .07, .03, { p: [s * W / 4, y + .1, l / 2 + .015], c: dark, g: .6 }); for (const x of [.24, .82]) { k.cyl(.02, .02, h - .2, { p: [s * x, h / 2, l / 2 + .06], c: '#a5a8a7', m: .5, g: .5 }, 6); k.box(.32, .035, .03, { p: [s * x + s * .12, 1.15, l / 2 + .08], c: '#a5a8a7', m: .5, g: .5 }); } }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.box(.055, .07, .01, { p: [s * (W / 2 - .3 - i * .1), h - .06, l / 2 + .005], r: [0, 0, .6], c: i % 2 ? '#1c1d1e' : '#c9a227', g: .7 });
  }, solid: ([l = 6.1, h = 2.9]) => [[0, h / 2, 0, 1.22, h / 2, l / 2]] },
  /** A stack of building goods under a tarp: wide, high, deep. */
  tarp: { make: (k, [w = 2, h = 1.1, d = 4], t) => {
    const c = t.c === '#2f62a8' || !t.c ? '#1a4691' : t.c, nx = 7, nz = Math.max(6, Math.round(d * 2)), v: number[] = [], P = (i: number, j: number): P3 => { const u = i / nx * 2 - 1, q = j / nz * 2 - 1, e = Math.max(Math.abs(u), Math.abs(q)), drop = e > .99 ? 1 : e > .7 ? .12 : 0, n = f(t, i * 31 + j, 3); return [u * w / 2 * (drop === 1 ? 1.12 + .08 * n : .97), drop === 1 ? .03 + .2 * n * h : h * (1 - drop) - .1 * n - .16 * Math.sin(j * 1.7 + t.x) ** 2 * h, q * d / 2 * (drop === 1 ? 1.06 + .04 * n : .97)]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = P(i, j), b = P(i + 1, j), C = P(i + 1, j + 1), e = P(i, j + 1); v.push(...a, ...C, ...b, ...a, ...e, ...C); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); G.computeVertexNormals(); k.add(G, { c, g: .7 }); k.box(w * .9, .14, d * .95, { p: [0, .07, 0], c: '#7d6647', g: .95 }); k.box(.16, .06, d * .8, { p: [w * .15, h * .98, 0], r: [0, .08, .04], c: '#6f5a40', g: .95 });
  }, solid: ([w = 2, h = 1.1, d = 4]) => [[0, h * .45, 0, w / 2, h * .45, d / 2]] },
};
export const BEACHSIDE: Record<'navy' | 'windwall' | 'dune' | 'herbs' | 'cobbles' | 'lava' | 'split', (k: Kit, q: Piece, wire: Mesh4, clear: Mesh4) => void> = {
  /** The dark blue railing at the edge of the beach: flat posts and four rails. */
  navy: (k, q) => { const A = rig(k, q), h = q.r.h ?? 1.05, C = q.r.c ? { c: q.r.c, g: .6, m: .1 } : NAVY; for (const u of q.last ? [0, 1] : [0]) { A.up(.09, h, .09, u, 0, h / 2, C); A.up(.16, .02, .16, u, 0, .012, C); } for (let i = 1; i <= 4; i++) A.along(i === 4 ? .08 : .045, .045, 0, h * i / 4 - .02, C, .02); },
  /** A wall of clear glass against the wind, in pale metal frames with a bar at the height of a table. */
  windwall: (k, q, _wire, clear) => { const A = rig(k, q), h = q.r.h ?? 1.5, W = { c: '#b9bdbc', m: .35, g: .5 }; for (const u of q.last ? [0, 1] : [0]) A.up(.07, h, .07, u, 0, h / 2, W); for (const y of [.06, h * .5, h - .03]) A.along(.05, .05, 0, y, W, .01); for (const [u, y] of [[0, .05], [1, .05], [1, h - .04], [0, h - .04]]) clear.push(...A.at(u, 0, y), u, y); },
  /** Beach grass: broad blue-green blades in thick clumps with last year's straw between them. s: how wide the band is. */
  dune: (k, q) => {
    const A = rig(k, q), h = q.r.h ?? .9, s = q.r.s ?? 1.8, g = (i: number, j: number) => hash(Math.round(q.a[0] * 11) + i, j), P: number[][] = [[], [], []], n = Math.round(q.l * s * 42);
    for (let i = 0; i < n; i++) { const m = i / 9 | 0, [x, y, z] = A.at(g(m, 1) + (g(i, 2) - .5) * .5 / q.l, (g(m, 3) - .5) * s + (g(i, 4) - .5) * .4, -.03), a = g(i, 5) * 6.283, t = h * (.55 + .6 * g(i, 6)), dx = Math.cos(a), dz = Math.sin(a), w = .011 + .008 * g(i, 7), b = t * (.15 + .5 * g(i, 8) ** 2), v = g(i, 9), c = P[v < .42 ? 0 : v < .78 ? 1 : 2], mx = x + dx * b * .35, mz = z + dz * b * .35, my = y + t * .62; c.push(x + dz * w, y, z - dx * w, x - dz * w, y, z + dx * w, mx + dz * w, my, mz - dx * w, mx + dz * w, my, mz - dx * w, x - dz * w, y, z + dx * w, mx - dz * w, my, mz + dx * w, mx + dz * w, my, mz - dx * w, mx - dz * w, my, mz + dx * w, x + dx * b, y + t, z + dz * b); }
    ['#5d7350', '#6f8458', '#a08f63'].forEach((c, i) => P[i].length && tris(k, P[i], { c, g: 1 }));
  },
  /** Low broad-leaved weeds of spring, thick and bright green, with last year's brown stalks between them. s: how wide the band is. */
  herbs: (k, q) => {
    const A = rig(k, q), h = q.r.h ?? .35, s = q.r.s ?? 2.4, g = (i: number, j: number) => hash(Math.round(q.a[0] * 11) + i, j), P: number[][] = [[], [], [], []], n = Math.round(q.l * s * 15);
    for (let i = 0; i < n; i++) {
      const [x, y, z] = A.at(g(i, 1), (g(i, 2) - .5) * s, -.02), t = h * (.45 + .75 * g(i, 3)), o = P[(g(i, 4) * 3) | 0], a0 = g(i, 5) * 6.283; for (let m = 0; m < 5; m++) { const a = a0 + m * 1.2566 + g(i, 6 + m) * .6, c = Math.cos(a), d = Math.sin(a), r = .1 + .1 * g(i, 12 + m), w = r * .55, e = t * (.55 + .45 * g(i, 18 + m)); o.push(x, y + e * .35, z, x + c * r - d * w, y + e, z + d * r + c * w, x + c * r + d * w, y + e, z + d * r - c * w, x + c * r - d * w, y + e, z + d * r + c * w, x + c * r * 2, y + e * .82, z + d * r * 2, x + c * r + d * w, y + e, z + d * r - c * w); }
      if (g(i, 24) < .16) { const u = h * (1.4 + 1.6 * g(i, 25)), l = (g(i, 26) - .5) * .3; P[3].push(x - .008, y, z, x + .008, y, z, x + l, y + u, z + l * .6); }
    }
    ['#46612a', '#385222', '#5b6f30', '#5a4532'].forEach((c, i) => P[i].length && tris(k, P[i], { c, g: 1 }));
  },
  /** A strip of round gray stones the size of a fist, laid close together. s: how wide it is. */
  cobbles: (k, q) => {
    const A = rig(k, q), s = q.r.s ?? 1.2, g = (i: number, j: number) => hash(Math.round(q.a[0] * 13) + i, j), P: number[][] = [[], [], [], []], n = Math.round(q.l * s * 27);
    for (let i = 0; i < n; i++) { const [x, y, z] = A.at((i + g(i, 1)) / n, (g(i, 2) - .5) * s, 0), r = .06 + .075 * g(i, 3), a = g(i, 4) * 6.283, o = P[(g(i, 5) * 4) | 0], R = (m: number, e: number): P3 => { const b = a + m * 1.2566; return [x + Math.cos(b) * r * e * 1.25, 0, z + Math.sin(b) * r * e]; }, h = r * (.4 + .35 * g(i, 6)); for (let m = 0; m < 5; m++) { if (r < .127) { const u = R(m, 1), v = R(m + 1, 1); o.push(u[0], y - .02, u[2], x, y + h, z, v[0], y - .02, v[2]); continue; } const u = R(m, 1), v = R(m + 1, 1), U = R(m, .55), V = R(m + 1, .55); o.push(u[0], y - .02, u[2], U[0], y + h, U[2], v[0], y - .02, v[2], v[0], y - .02, v[2], U[0], y + h, U[2], V[0], y + h, V[2], U[0], y + h, U[2], x, y + h * 1.12, z, V[0], y + h, V[2]); } }
    ['#6f706d', '#5b5e5e', '#7f7e79', '#4d5052'].forEach((c, i) => P[i].length && tris(k, P[i], { c, g: .95 }));
  },
  /** Dark brown lava rocks stacked by hand into a low rough wall. h: how high, s: how deep. */
  lava: (k, q) => {
    const A = rig(k, q), h = q.r.h ?? .7, s = q.r.s ?? .8, g = (i: number, j: number) => hash(Math.round(q.a[0] * 17) + i, j), n = Math.max(2, Math.round(q.l * 2.3));
    for (const [row, y, v, m] of [[0, .1, .3, .8], [1, .16, .02, 1], [2, .2, -.26, 1], [3, .44, -.12, .8]] as const) { if (y > h) continue; for (let i = 0; i < n; i++) { const e = i + row * 50, r = (.155 + .14 * g(e, 1) ** 1.6) * m, p = A.at((i + .5 + (g(e, 2) - .5) * .8) / n, v * s * 1.3 + (g(e, 3) - .5) * .16, y * h / .75 + (g(e, 4) - .5) * .08), G = new THREE.IcosahedronGeometry(r, row % 2), P = G.attributes.position, a = g(e, 5) * 6, c = Math.cos(a), t = Math.sin(a); for (let j = 0; j < P.count; j++) { const x = P.getX(j) / r, Y = P.getY(j) / r, z = P.getZ(j) / r, w = 1 + .22 * Math.sin(x * 2.3 + e) * Math.cos(z * 2.9 + e * 2) + .12 * Math.sin(Y * 4.1 + e * 3); P.setXYZ(j, (x * c * 1.35 - z * t) * r * w, Y * r * w * .78, (x * t * 1.35 + z * c) * r * w); } G.computeVertexNormals(); k.add(G, { p, c: ['#4a4744', '#55514d', '#3e3b39', '#605a54', '#6d6a66'][(g(e, 7) * 5) | 0], g: 1 }); } }
  },
  /** An old rail fence: square posts and two rails, dark with age. */
  split: (k, q) => { const A = rig(k, q), h = q.r.h ?? 1, W = { c: q.r.c ?? '#3b322a', g: .97 }; for (const u of q.last ? [0, 1] : [0]) A.up(.15, h + .1, .15, u, 0, h / 2, W); for (const y of [.42, .84]) A.along(.07, .15, 0, h * y, W, .06); },
};
