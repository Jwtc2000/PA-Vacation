/** A loaded log truck in two pieces, built in code to the same shape as the baked car models (one mesh, one small picture, wheels that roll): a long-nosed tractor of a made-up make
 *  that traffic and players drive like any car, and a trailer with the bunks and a load of fir that hangs on its hitch and swings behind it (trailer.ts). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bakedMat, type Baked } from '../../../core/assets';

type V = [number, number, number];
/** Colour, roughness, metalness. */
const STUFF = { paint: ['#1d3b2e', .6, 0], chrome: ['#cfd4d8', .18, .9], black: ['#17181a', .6, 0], tyre: ['#1c1c1e', .92, 0], glass: ['#141c22', .08, .1], frame: ['#4a1d19', .6, .1], bark: ['#4b3b2e', .95, 0], bark2: ['#5a4837', .95, 0], bark3: ['#3e3127', .95, 0], cut: ['#c79c68', .9, 0], cut2: ['#b98a55', .9, 0], lamp: ['#f6efd8', .3, 0], tail: ['#a11a16', .4, 0], amber: ['#e08a1e', .4, 0], seat: ['#2a2623', .9, 0], steel: ['#8b9194', .5, .5] } as const;
type Stuff = keyof typeof STUFF; const KEYS = Object.keys(STUFF) as Stuff[];
class Parts {
  l: THREE.BufferGeometry[] = [];
  add(g0: THREE.BufferGeometry, s: Stuff, p: V = [0, 0, 0], r: V = [0, 0, 0], axle = 0) { const g = g0.index ? g0.toNonIndexed() : g0; for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); const n = g.attributes.position.count, uv = new Float32Array(n * 2), b = new Float32Array(n * 4); for (let i = 0; i < n; i++) { uv.set([(KEYS.indexOf(s) + .5) / KEYS.length, .5], i * 2); b.set([0, STUFF[s][1], STUFF[s][2], axle], i * 4); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aB', new THREE.BufferAttribute(b, 4)); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1))); this.l.push(g); return this; }
  box(w: number, h: number, d: number, s: Stuff, p: V, r?: V) { return this.add(new THREE.BoxGeometry(w, h, d), s, p, r); }
  cyl(r: number, h: number, s: Stuff, p: V, rot?: V, n = 12, axle = 0) { return this.add(new THREE.CylinderGeometry(r, r, h, n), s, p, rot, axle); }
  /** One axle; `dual` puts two tyres on each side. */
  axle(z: number, r: number, tag: number, dual: boolean, n: number) { for (const s of [-1, 1]) for (const x of dual ? [.82, 1.1] : [1.04]) { this.cyl(r, .27, 'tyre', [s * x, r, z], [0, 0, Math.PI / 2], n, tag); if (x > .9) { this.cyl(r * .56, .29, 'steel', [s * x, r, z], [0, 0, Math.PI / 2], Math.min(n, 12), tag); this.cyl(r * .2, .34, 'chrome', [s * x, r, z], [0, 0, Math.PI / 2], 8, tag); for (let i = 0; i < 5; i++) { const q = i / 5 * Math.PI * 2; this.cyl(.05, .32, 'black', [s * x, r + Math.cos(q) * r * .38, z + Math.sin(q) * r * .38], [0, 0, Math.PI / 2], 6, tag); } } } return this; }
}
/* The night lamps of every car (bakedMat) light what lies within 0.32 m of either end, 0.5 to 0.86 m up and more than 0.42 m to the side: only lamps may be there, so the bumpers sit lower and the last wheels end before them. */
/** The tractor: its length, wheels, axles and hitch, in metres ahead of its middle. */
export const LOG = { L: 7.78, r: .5, front: 2.61, drive: -1.74, rear: -2.84, hitch: -2.29 };
/** The trailer: where its pin sits ahead of its middle, how far behind the pin its wheels follow, half its length and width, and its two axles. */
export const TRAIL = { L: 9.5, pin: 3.6, base: 6.55, half: 4.75, w: 1.2, a: -2.4, b: -3.5 };
const MID = 1.94;
/** near is the full model, otherwise a plainer one for the distance. */
export function logTruckGeo(near = true) {
  const k = new Parts(), { r } = LOG, n = near ? 20 : 9, front = LOG.front + MID, drive = LOG.drive + MID, rear = LOG.rear + MID;
  k.box(.95, .28, 6.6, 'frame', [0, .92, 1.5]).axle(front, r, .35, false, n).axle(drive, r, .7, true, n).axle(rear, r, 1, true, n).cyl(.5, .08, 'steel', [0, 1.12, LOG.hitch + MID], undefined, near ? 16 : 8);
  // tractor: bonnet, grille, cab, sleeper-less back wall, stacks, tanks
  k.box(1.5, 1.05, 1.95, 'paint', [0, 1.62, 4.72]).box(1.36, .1, 1.8, 'paint', [0, 2.18, 4.65]).box(1.2, .95, .08, 'chrome', [0, 1.6, 5.72]).box(2.3, .3, .22, 'chrome', [0, .34, 5.72]); for (const s of [1, -1]) k.box(.5, .12, 1.3, 'paint', [s * .98, 1.16, 4.55]).box(.5, .42, .1, 'paint', [s * .98, .98, 5.2]);
  k.box(2.1, 1.1, 1.5, 'paint', [0, 1.7, 3.05]).box(2.02, .78, 1.42, 'glass', [0, 2.6, 3.03]).box(2.12, .16, 1.62, 'paint', [0, 3.03, 3.02]); for (const x of [1.0, -1.0]) for (const z of [2.36, 3.7]) k.box(.12, .86, .12, 'paint', [x, 2.6, z]); k.box(.08, .8, .08, 'paint', [0, 2.6, 3.76]); k.box(2.2, 2.1, .1, 'steel', [0, 2.25, 2.1]);
  for (const s of [1, -1]) { k.cyl(.09, 2.5, 'chrome', [s * 1.02, 2.5, 2.12], undefined, near ? 12 : 6).cyl(.33, 1.3, 'chrome', [s * .98, .92, 2.55], [Math.PI / 2, 0, 0], near ? 16 : 8).box(.34, .22, .08, 'lamp', [s * .93, .61, 5.76]).box(.26, .16, .05, 'tail', [s * .85, .74, -1.925]); if (near) { k.box(.26, .5, .08, 'chrome', [s * 1.36, 2.5, 3.72]).box(.3, .04, .04, 'black', [s * 1.18, 2.7, 3.72]).box(.6, .34, .03, 'black', [s * .96, .32, -1.55]); for (const y of [.5, .8]) k.box(.3, .05, .5, 'steel', [s * 1.05, y, 3.05]); } } k.box(2.2, .18, .16, 'steel', [0, .98, -1.82]);
  if (near) { for (let i = -2; i <= 2; i++) k.box(.12, .07, .07, 'amber', [i * .42, 3.15, 3.72]); for (let i = 0; i < 6; i++) k.box(1.1, .025, .1, 'black', [0, 1.25 + i * .14, 5.74]); }
  return mergeGeometries(k.l)!.translate(0, 0, -MID);
}
/** The trailer and its load: butts and tops the wrong way round, as they are stacked. The logs reach forward over the hitch, as they do on the road. */
export function logTrailerGeo(near = true) {
  const k = new Parts(), { r } = LOG; let q = 5; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647, n = near ? 20 : 9;
  k.box(.3, .24, 8.3, 'frame', [0, .95, -.45]).box(1, .1, 1, 'steel', [0, 1.2, TRAIL.pin]).axle(TRAIL.a, r, .7, true, n).axle(TRAIL.b, r, 1, true, n).box(.95, .2, 2.6, 'frame', [0, .78, -2.95]);
  for (const z of [3.1, -2.6]) { k.box(2.4, .24, .3, 'frame', [0, 1.22, z]); for (const s of [1, -1]) k.box(.12, 2.1, .14, 'steel', [s * 1.16, 2.3, z]); }
  const rows = [[4, .29], [4, .3], [4, .27], [3, .31], [2, .3]] as const; let y = 1.34; for (const [m, R] of rows) { y += R; for (let i = 0; i < m; i++) { const l = 7.6 + rnd() * .8, x = (i - (m - 1) / 2) * R * 2.02 + (rnd() - .5) * .04, a = R * (.88 + rnd() * .14), z = .35 + (rnd() - .5) * .4, u: V = [Math.PI / 2, 0, 0]; k.cyl(a, l, (['bark', 'bark2', 'bark3'] as const)[(rnd() * 3) | 0], [x, y, z], u, near ? 12 : 6); k.cyl(a * .93, l + .03, rnd() < .5 ? 'cut' : 'cut2', [x, y, z], u, near ? 12 : 6); } y += R * .78; }
  for (const s of [1, -1]) { k.box(.26, .16, .05, 'tail', [s * .85, .74, -4.72]); if (near) k.box(.6, .34, .03, 'black', [s * .96, .32, -4.25]); } k.box(2.2, .18, .16, 'steel', [0, .98, -4.6]);
  if (near) for (const z of [2.4, -1.9]) for (const s of [1, -1]) k.box(.05, 2.6, .07, 'black', [s * .95, 2.75, z], [0, 0, s * .38]); return mergeGeometries(k.l)!;
}
function baked(name: string, g: THREE.BufferGeometry, lod: THREE.BufferGeometry, ax: number[]): Baked {
  const c = document.createElement('canvas'); c.width = KEYS.length * 4; c.height = 4; const x = c.getContext('2d')!; KEYS.forEach((s, i) => { x.fillStyle = STUFF[s][0]; x.fillRect(i * 4, 0, 4, 4); }); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false;
  for (const q of [g, lod]) { q.computeBoundingBox(); q.computeBoundingSphere(); } const size = g.boundingBox!.getSize(new THREE.Vector3()); return { name, g, lod, map, ax, size, m: bakedMat(map, ax, size.z / 2, false), roll: bakedMat(map, ax, size.z / 2, true, 2.3) };
}
export const logTruck = () => baked('logtruck', logTruckGeo(), logTruckGeo(false), [LOG.front, LOG.drive, LOG.r, LOG.rear, LOG.r]);
/** No wheel of the trailer steers: its front axle is set far ahead of anything it has. */
export const logTrailer = () => baked('logtrailer', logTrailerGeo(), logTrailerGeo(false), [99, TRAIL.a, LOG.r, TRAIL.b, LOG.r]);
