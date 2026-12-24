/** The skiff and the kayak, built from the game's modelling kit like the harbour's other boats, with the parts that move (outboard, paddle) apart. Bows point along +z and y 0 is the waterline. */
import * as THREE from 'three';
import type { Baked } from '../../../core/assets';
import { Kit, KM } from '../../../world/kit';
import { half, pole, quad, type Hull } from '../fleet/hull';
import { BOATS, type BoatId } from './float';

const PI = Math.PI, HULL: Hull = { L: 4.7, B: 1.86, draft: .2, bands: [[.06, '#3d4a4e'], [.44, '#c9cec9'], [.58, '#2f6f86']], bow: .3, stern: .02, taper: .5, aft: .12, tran: .9, rake: .45, deck: '#8d948f' };
/** Where the motor hangs, where the driver sits, and the floor their feet are on. */
export const MOTOR: [number, number, number] = [0, .62, -2.36], SEAT_AT: [number, number, number] = [-.3, .5, -1.5], FLOOR = .12;
type P3 = [number, number, number];
/** The skiff's shell at t along it and y above the water: the same lines as the big hulls, but open, so its inside follows the outside down to a floor. */
const TOP = .58, rise = (t: number) => t > .55 ? HULL.bow * ((t - .55) / .45) ** 2 : 0, shell = (t: number, y: number, skin = 0): P3 => { const q = (y + HULL.draft) / (TOP + HULL.draft); return [Math.max(0, half(HULL, t, q) - skin), y + rise(t) * Math.max(0, y) / TOP, -HULL.L / 2 + t * (HULL.L - HULL.rake! * (1 - q)) - (skin && t > .9 ? skin : 0)]; };
function strip(k: Kit, a: (t: number) => P3, b: (t: number) => P3, c: string, g: number, out: boolean) {
  const N = 26, p: number[] = [], ix: number[] = []; for (const s of [1, -1]) { const o = p.length / 3; for (let i = 0; i <= N; i++) { const t = 1 - (1 - i / N) ** 1.35; for (const q of [a(t), b(t)]) p.push(q[0] * s, q[1], q[2]); } for (let i = 0; i < N; i++) { const v = o + i * 2; (s > 0) === out ? ix.push(v, v + 1, v + 2, v + 1, v + 3, v + 2) : ix.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); } }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); m.setIndex(ix); m.computeVertexNormals(); k.add(m, { c, g });
}
function body(k: Kit) {
  let y0 = -HULL.draft; for (const [y, c] of HULL.bands) { const a = y0; strip(k, t => shell(t, a), t => shell(t, y), c, .4, true); const [x0, , z0] = shell(0, a), [x1, , z1] = shell(0, y); quad(k, [x0, a, z0], [-x0, a, z0], [-x1, y, z1], [x1, y, z1], { c, g: .4 }); y0 = y; }
  strip(k, t => shell(t, FLOOR, .035), t => shell(t, TOP, .035), '#b9c0bb', .55, false); strip(k, t => shell(t, FLOOR, .035), t => { const q = shell(t, FLOOR, .035); return [0, q[1], q[2]]; }, HULL.deck, .85, true); // inside, and the floor
}
/** An open workboat of aluminium: three benches, a bow deck, oars, a crab pot's worth of room. */
function skiff() {
  const k = new Kit(), wide = (z: number) => shell(z / HULL.L + .5, .45)[0] - .04; body(k);
  for (const [z, d] of [[-1.55, .42], [-.15, .3], [1, .3]] as const) { const w = wide(z + d / 2) * 2; k.rbox(w, .05, d, .015, { p: [0, .475, z], c: '#a3aaa5', g: .5, m: .3 }); k.box(.3, .34, d * .8, { p: [0, .29, z], c: '#7f8783', g: .6 }); }
  for (const s of [1, -1]) for (let i = 0; i < 18; i++) { const a = shell(1 - (1 - i / 18) ** 1.2, TOP), b = shell(1 - (1 - (i + 1) / 18) ** 1.2, TOP); pole(k, [s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]], .03, { c: '#dfe3df', g: .35, m: .4 }, 7); k.sph(.03, { p: [s * b[0], b[1], b[2]], c: '#dfe3df', g: .35, m: .4 }, 7); } // gunwales
  k.box(1.46, .44, .05, { p: [0, .34, -2.315], c: '#b9c0bb', g: .5 }).box(1.6, .05, .1, { p: [0, .58, -2.33], c: '#dfe3df', g: .35, m: .4 }).box(.5, .16, .1, { p: [0, .56, -2.33], c: '#4b5254' }); // transom and the pad the motor clamps to
  for (const s of [1, -1]) { pole(k, [s * .6, .53, -1.3], [s * .42, .53, .85], .02, { c: '#c9a56b', g: .7 }, 6); k.box(.13, .02, .5, { p: [s * .405, .53, 1.05], c: '#c9a56b', g: .7 }); }
  k.rbox(.34, .24, .24, .03, { p: [.42, .245, -1.02], c: '#b5392c', g: .45 }).cyl(.03, .03, .05, { p: [.42, .385, -1.02], c: '#26292b' }, 8); // fuel can
  k.tor(.13, .022, { p: [.05, .16, 1.55], r: [PI / 2, 0, 0], c: '#d8c79a', g: .95 }).tor(.1, .022, { p: [.05, .19, 1.55], r: [PI / 2, 0, 0], c: '#d8c79a', g: .95 }); return k;
}
/** Half the kayak's width, and its deck's height, at t along it (0 stern, 1 bow). */
const slim = (t: number) => .34 * Math.max(0, 1 - Math.abs(t * 2 - 1) ** 2.4) ** .8, sheer = (t: number) => .15 + .16 * Math.abs(t * 2 - 1) ** 2.6 + .06 * Math.max(0, t - .5);
function kayak() {
  const k = new Kit(), L = BOATS.kayak.L, N = 30, M = 14, ring = (t: number, half: 'deck' | 'hull') => Array.from({ length: M + 1 }, (_, j): [number, number, number] => { const a = j / M * PI, w = Math.max(.004, slim(t)), top = .11 * w / .34, keel = -.1 * Math.min(1, w / .2) - .02; return [Math.cos(a) * w, half === 'deck' ? sheer(t) + Math.sin(a) * top : sheer(t) + Math.sin(a) ** .7 * (keel - sheer(t) + (Math.abs(t * 2 - 1) ** 6) * .2), (t - .5) * L]; });
  for (const [part, c] of [['deck', '#e0862a'], ['hull', '#efece0']] as const) { const p: number[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) for (const q of ring(i / N, part)) p.push(...q); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; part === 'deck' ? ix.push(a, a + 1, b, a + 1, b + 1, b) : ix.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); k.add(g, { c, g: .28 }); }
  const y = sheer(.45) + .125; k.tor(.27, .018, { p: [0, y, -.25], r: [PI / 2, 0, 0], s: [.92, 1.45, 1], c: '#26292b', g: .4 }).sph(.265, { p: [0, y - .025, -.25], s: [.92, .22, 1.42], c: '#1d2022', g: .9 }); // the rim, and the skirt that keeps the water out
  for (const z of [1.45, -1.35]) k.cyl(.12, .125, .025, { p: [0, sheer(z / L + .5) + .1, z], c: '#26292b', g: .6 }, 16);
  for (const s of [1, -1]) for (const [a, b] of [[.55, .95], [.95, .55]]) pole(k, [s * .16, sheer(a / L + .5) + .115, a], [-s * .1, sheer(b / L + .5) + .115, b], .006, { c: '#2a2d2f' }, 4); // deck lines
  for (const z of [2.2, -2.2]) k.tor(.035, .009, { p: [0, sheer(z / L + .5) + .05, z], r: [0, PI / 2, 0], c: '#2a2d2f' }); return k;
}
/** The outboard, hung from its clamp: 0 is where it turns. The tiller reaches forward. */
function outboard() {
  return new Kit().rbox(.3, .36, .44, .07, { p: [0, .3, -.18], c: '#23282b', g: .3 }).box(.302, .05, .4, { p: [0, .24, -.18], c: '#d9dcd8', g: .4 }).box(.13, .75, .2, { p: [0, -.25, -.2], c: '#3a4043', g: .4 }).box(.24, .03, .34, { p: [0, -.5, -.24], c: '#3a4043' }).cyl(.05, .06, .3, { p: [0, -.66, -.22], r: [PI / 2, 0, 0], c: '#3a4043' }, 10).cyl(.12, .12, .03, { p: [0, -.66, -.4], r: [PI / 2, 0, 0], c: '#8c9294', m: .6, g: .3 }, 5).box(.14, .2, .14, { p: [0, 0, -.02], c: '#4b5254' }).cyl(.017, .02, .68, { p: [0, .16, .36], r: [PI / 2 - .06, 0, 0], c: '#3a4043' }, 8).cyl(.026, .026, .16, { p: [0, .185, .72], r: [PI / 2 - .06, 0, 0], c: '#15181a', g: .95 }, 10);
}
/** Where the hand holds the tiller, from the motor's own 0, and how far apart the hands are on the paddle. */
export const TILLER: [number, number, number] = [0, .185, .7], GRASP = .36, SHAFT = 1.08;
/** A paddle lying along x, its blades set at right angles to the pull. */
const paddle = () => { const k = new Kit().cyl(.0155, .0155, 2.1, { r: [0, 0, PI / 2], c: '#23282b', g: .4 }, 10); for (const s of [1, -1]) k.sph(.1, { p: [s * SHAFT, 0, 0], s: [2.2, .95, .12], c: '#f1c232', g: .35 }); return k; };

const geos: Record<string, THREE.BufferGeometry> = {}, make = { skiff, kayak, motor: outboard, paddle };
const geo = (k: keyof typeof make) => geos[k] ??= make[k]().geo();
/** The moving part of a boat, added to it the first time it is asked for. Its shape and material are shared, so nothing has to be freed. */
export function gear(type: BoatId, g: THREE.Object3D): THREE.Object3D { let m = g.userData.gear as THREE.Mesh | undefined; if (!m) { m = new THREE.Mesh(geo(type === 'skiff' ? 'motor' : 'paddle'), KM); m.castShadow = true; m.receiveShadow = true; if (type === 'skiff') m.position.set(...MOTOR); g.userData.gear = m; g.add(m); } return m; }
/** A boat lying at its berth. */
export function moored(type: BoatId) { const g = new THREE.Group(), m = new THREE.Mesh(geo(type), KM); m.castShadow = m.receiveShadow = true; g.add(m); const q = gear(type, g); if (type === 'kayak') { q.position.set(.04, .3, .55); q.rotation.set(0, 1.25, 0); } return g; }
/** The same shape as the car models have, so riding one and seeing others ride works as it does for cars. */
export function boatBaked(type: BoatId): Baked { const g = geo(type); g.computeBoundingBox(); return { name: type, g, map: new THREE.Texture(), size: g.boundingBox!.getSize(new THREE.Vector3()), m: KM, roll: KM }; }
