/** The dirt bike: built in code to the same shape as the baked car models (one mesh, one picture, rolling and steering wheels), so it drives, parks and shows up for other players like any car. No maker's name or badge is on it.
 *  straddle() puts somebody on it, the player and everybody else alike, from nothing but how it moves. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bakedMat, type Baked } from '../../../core/assets';
import type { Person } from '../../../npc/chars';
import { aim, grip, lean, limb } from '../../../npc/pose';
import { keepPose, unpose } from '../../../vehicles/ride';
import { helm } from '../../../vehicles/racer';

type V = [number, number, number];
/** Meters: the wheels' middles (z) and their radius, the top of the seat, the grips and the pegs. */
export const BIKE = { front: .73, rear: -.74, r: .345, seat: .93, grip: [.37, 1.13, .27], peg: [.2, .4, -.06] } as const;
/** Color, roughness, metalness. `paint` takes the bike's own color. */
const STUFF = { paint: ['#ffffff', .32, 0], tyre: ['#1a1a1a', .95, 0], steel: ['#b9bfc3', .3, .85], iron: ['#2a2d30', .5, .5], gold: ['#b98a35', .35, .8], seat: ['#17191b', .85, 0], plate: ['#eef1ee', .5, 0], mud: ['#5a4a38', .95, 0] } as const;
type Stuff = keyof typeof STUFF; const NAMES = Object.keys(STUFF) as Stuff[], N = 8, CELL = 32;
let made: Baked | undefined;
class Shop {
  l: THREE.BufferGeometry[] = [];
  add(g0: THREE.BufferGeometry, s: Stuff, p: V = [0, 0, 0], r: V = [0, 0, 0], axle = 0) {
    const g = g0.index ? g0.toNonIndexed() : g0; for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); const n = g.attributes.position.count, uv = new Float32Array(n * 2), aB = new Float32Array(n * 4), [, ro, me] = STUFF[s], u = (NAMES.indexOf(s) + .5) / N;
    for (let i = 0; i < n; i++) { uv.set([u, .5], i * 2); aB.set([s === 'paint' ? 1 : 0, ro, me, axle === 1 ? .35 : axle === 2 ? .7 : 0], i * 4); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aB', new THREE.BufferAttribute(aB, 4));
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1))); this.l.push(g); return this;
  }
  box(w: number, h: number, d: number, s: Stuff, p: V, r?: V) { return this.add(new THREE.BoxGeometry(w, h, d), s, p, r); }
  hose(pts: V[], r: number, s: Stuff, n = 18, k = 8) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), n, r, k), s); }
  bar(a: V, b: V, r: number, s: Stuff, axle = 0) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())), m = A.add(B).multiplyScalar(.5); return this.add(new THREE.CylinderGeometry(r, r, d.length(), 10), s, m.toArray() as V, [e.x, e.y, e.z], axle); }
  /** A panel: an outline in the side view, [forward, up], given a thickness and rounded a little. */
  panel(pts: [number, number][], x: number, t: number, s: Stuff, turn = 0) { const h = new THREE.Shape(); h.moveTo(...pts[0]); h.splineThru([...pts.slice(1), pts[0]].map(q => new THREE.Vector2(...q))); return this.add(new THREE.ExtrudeGeometry(h, { depth: t, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -t / 2).rotateY(-Math.PI / 2), s, [x, 0, 0], [0, turn, 0]); }
  wheel(z: number, axle: number, w: number) {
    const r = BIKE.r, at: V = [0, r, z], side: V = [0, 0, Math.PI / 2]; this.add(new THREE.TorusGeometry(r - w - .012, w, 10, 36).rotateY(Math.PI / 2), 'tyre', at, undefined, axle).add(new THREE.TorusGeometry(r - w * 2 - .012, .012, 8, 36).rotateY(Math.PI / 2), 'steel', at, undefined, axle).add(new THREE.CylinderGeometry(.035, .035, .13, 12), 'iron', at, side, axle).add(new THREE.CylinderGeometry(axle === 1 ? .12 : .1, axle === 1 ? .12 : .1, .006, 20), 'steel', [-.07, r, z], side, axle);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832; for (const s of i % 2 ? [-.026, .026] : [0]) this.box(.03, .022, .03, 'tyre', [s, r + Math.cos(a) * (r - .011), z + Math.sin(a) * (r - .011)], [a, 0, 0]); const g = this.l; for (const q of g.slice(i % 2 ? -2 : -1)) { const B = q.attributes.aB as THREE.BufferAttribute; for (let k = 0; k < B.count; k++) B.setW(k, axle === 1 ? .35 : .7); } }
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = a + (i % 2 ? .35 : -.35), R = r - w * 2; this.bar([i % 4 < 2 ? .04 : -.04, r + Math.cos(b) * .03, z + Math.sin(b) * .03], [0, r + Math.cos(a) * R, z + Math.sin(a) * R], .0035, 'steel', axle); }
    return this;
  }
}
/** The bike's model. */
export function dirtbike(): Baked {
  if (made) return made; const k = new Shop(), { front: f, rear: b, r } = BIKE; k.wheel(f, 1, .043).wheel(b, 2, .055);
  for (const s of [-1, 1]) {
    k.bar([s * .095, r, f], [s * .095, .62, f - .13], .026, 'iron').bar([s * .095, .6, f - .12], [s * .095, 1.02, f - .315], .031, 'gold'); // the fork
    k.bar([s * .1, r, b], [s * .075, .43, -.14], .026, 'steel').hose([[s * .04, .98, .4], [s * .13, .78, .2], [s * .12, .5, -.1], [s * .11, .36, -.12]], .02, 'iron').hose([[s * .12, .74, -.08], [s * .1, .86, -.4], [s * .07, .9, -.68]], .014, 'iron'); // swing arm and frame
    k.panel([[.46, .88], [.36, .97], [.1, .93], [.02, .8], [.18, .62], [.34, .58]], s * .15, .016, 'paint', s * -.12).panel([[-.08, .86], [-.62, .93], [-.72, .88], [-.5, .74], [-.16, .66]], s * .125, .014, s > 0 ? 'plate' : 'paint'); // shrouds and side panels
    k.bar([s * .12, BIKE.peg[1] - .01, BIKE.peg[2]], [s * .25, BIKE.peg[1] - .01, BIKE.peg[2]], .014, 'steel').bar([s * .29, BIKE.grip[1], BIKE.grip[2] - .005], [s * .42, BIKE.grip[1], BIKE.grip[2] - .02], .019, 'seat').bar([s * .27, BIKE.grip[1] - .005, BIKE.grip[2] + .05], [s * .4, BIKE.grip[1] - .01, BIKE.grip[2] + .06], .006, 'steel'); // pegs, grips, levers
  }
  k.hose([[-.42, 1.13, .25], [-.22, 1.125, .3], [-.1, 1.05, .37], [.1, 1.05, .37], [.22, 1.125, .3], [.42, 1.13, .25]], .012, 'iron', 30).bar([-.17, 1.1, .33], [.17, 1.1, .33], .016, 'seat').box(.24, .05, .09, 'iron', [0, 1.0, .41], [-.45, 0, 0]);
  k.panel([[.98, .74], [.84, .8], [.6, .79], [.42, .74], [.6, .765], [.84, .77]], 0, .1, 'paint').box(.2, .2, .012, 'plate', [0, .97, .5], [-.42, 0, 0]).panel([[-.55, .9], [-.8, .99], [-1.06, 1.05], [-.82, .95], [-.56, .87]], 0, .13, 'paint'); // mudguards and number board
  k.panel([[.36, .99], [.28, 1.03], [.06, .97], [.0, .88], [.3, .82]], 0, .15, 'paint').panel([[.2, 1.0], [0, .97], [-.3, .955], [-.72, .98], [-.74, .94], [-.3, .885], [.06, .87]], 0, .13, 'seat').add(new THREE.CylinderGeometry(.03, .03, .03, 12), 'iron', [0, 1.045, .2]); // tank and seat
  k.box(.17, .22, .26, 'steel', [0, .4, .02]).add(new THREE.CylinderGeometry(.1, .1, .23, 20), 'iron', [0, .39, -.08], [0, 0, Math.PI / 2]); for (let i = 0; i < 7; i++) k.box(.17, .012, .19, 'iron', [0, .54 + i * .03, .09 + i * .008], [-.22, 0, 0]); k.box(.15, .06, .17, 'steel', [0, .77, .14], [-.22, 0, 0]).box(.2, .03, .34, 'iron', [0, .29, .03]); // engine and skid plate
  k.hose([[.02, .68, .22], [-.06, .52, .34], [-.12, .4, .24], [-.13, .5, .0], [-.14, .72, -.22]], .022, 'steel', 30).bar([-.145, .72, -.22], [-.13, .9, -.72], .045, 'steel').bar([.1, .43, -.12], [.1, .36, b], .008, 'iron').bar([.1, .37, -.12], [.1, .3, b], .008, 'iron').bar([.13, .36, -.16], [.24, .03, -.28], .012, 'iron').hose([[0, .84, -.18], [0, .62, -.24], [0, .45, -.26]], .035, 'gold', 8); // exhaust, chain, stand, shock
  k.box(.16, .02, .24, 'mud', [0, .27, .03]).box(.12, .012, .3, 'mud', [0, .885, -.78], [.28, 0, 0]);
  const g = mergeGeometries(k.l)!; g.computeBoundingBox(); g.computeBoundingSphere(); const c = document.createElement('canvas'); c.width = CELL * N; c.height = CELL; const x = c.getContext('2d')!; NAMES.forEach((n, i) => { x.fillStyle = STUFF[n][0]; x.fillRect(i * CELL, 0, CELL, CELL); });
  const map = new THREE.CanvasTexture(c), ax = [f, b, r, 0, 0], size = g.boundingBox!.getSize(new THREE.Vector3()); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; return made = { name: 'dirtbike', g, lod: g, map, ax, size, m: bakedMat(map, ax, size.z / 2, false, 0, true), roll: bakedMat(map, ax, size.z / 2, true, .28 /* one front wheel: it turns about its own middle */, true) };
}

/** Height of the hips over the soles in the sitting clip. */ const HIPS = .47;
const V3 = THREE.Vector3, Q = new THREE.Quaternion();
/** How far a dirt bike leans over for how fast it goes and turns, positive to its left like the car's own roll. */
export const leans = (v: number, turn: number) => Math.max(-.62, Math.min(.62, Math.atan(v * turn / 9.8) * .85));
/** Puts p on the bike g. up: 0 sitting, 1 standing on the pegs. Call after their clip has run. */
export function straddle(p: Person, g: THREE.Object3D, up: number, t: number, v: number) {
  helm(p, true, false); g.updateWorldMatrix(true, true); g.getWorldQuaternion(Q); const W = (x: number, y: number, z: number) => g.localToWorld(new V3(x, y, z)), D = (x: number, y: number, z: number) => new V3(x, y, z).applyQuaternion(Q), shake = Math.sin(t * 23) * Math.min(.012, v * .0009);
  unpose(p); p.inner.rotation.set(0, 0, 0); p.inner.position.set(0, 0, 0); p.root.position.copy(W(0, BIKE.seat - HIPS + .05 + up * .13 + shake, -.1 - up * .04)); p.root.quaternion.copy(Q); p.root.updateWorldMatrix(true, true); const B = p.bones, side = D(1, 0, 0);
  lean(p, 'spine_01', .26 + up * .32); lean(p, 'spine_02', .16 + up * .16); lean(p, 'spine_03', .06); lean(p, 'Head', -.3 - up * .36);
  for (const [s, i] of [['l', 1], ['r', -1]] as const) {
    limb(B['thigh_' + s], B['calf_' + s], B['foot_' + s], W(i * BIKE.peg[0], BIKE.peg[1] + .1, BIKE.peg[2] - .05), D(i * .22, .12, 1), side);
    limb(B['upperarm_' + s], B['lowerarm_' + s], B['hand_' + s], W(i * BIKE.grip[0], BIKE.grip[1] + .03, BIKE.grip[2] - .085), D(i * 1, .15 + up * .3, -.5)); aim(B['hand_' + s], B['middle_01_' + s], D(i * -.12, -.12, 1)); grip(p, s, 1.5);
  }
  keepPose(p);
}
