/** The helicopters a player can fly: a small one with four seats, no doors and a round window in front, so that everybody aboard can be seen. A common shape without anyone's name or number.
 *  Metres, the skids at y = 0, nose toward +z; the pilot sits on the right (-x), as in most helicopters. */
import * as THREE from 'three';
import { Kit, KM, type PO } from '../../../world/kit';
import { hull } from '../planes';
import { SEATS } from './riders';

const METAL: PO = { c: '#6d7376', m: .6, g: .4 }, DARK = '#23282b', CREAM = '#efede6', COAT: Record<string, string> = { tealcopter: '#1f7f86', redcopter: '#b3372b' };
/** Half the reach of the rotor, and where the two rotors turn. */
export const REACH = 4.7; const TOP: [number, number, number] = [0, 3.02, -.1], TAIL: [number, number, number] = [.2, 1.98, -5.35];
/** The round front, from a to b down from the top, as part of a ball stretched to size. */
const nose = (a: number, b: number) => { const g = new THREE.SphereGeometry(1, 26, 14, 0, Math.PI, a, b - a); g.scale(.76, .88, 1.25); g.computeVertexNormals(); g.translate(0, 1.24, .95); g.deleteAttribute('uv'); return g; }, SILL = 1.86;

export function copter(k: Kit, id: string) {
  const C = COAT[id] ?? COAT.tealcopter, post = (x: number, z: number, h = 1.62, r = 0) => k.cyl(.035, .035, h, { p: [x, 1.3, z], r: [r, 0, 0], c: C, g: .35 }, 8);
  k.add(nose(SILL, Math.PI), { c: C, g: .35 }); k.rbox(1.5, .16, 2.1, .06, { p: [0, .47, -.02], c: C, g: .35 }); k.rbox(1.4, .03, 2, .01, { p: [0, .56, 0], c: DARK, g: .9 }); // belly and floor
  k.rbox(1.5, .12, 2, .05, { p: [0, 2.13, .02], c: C, g: .35 }); k.rbox(.86, .5, 2.2, .2, { p: [0, 2.4, -.5], c: CREAM, g: .35 }); for (const e of [-1, 1]) { k.box(.03, .22, .7, { p: [e * .43, 2.4, -.2], c: DARK, g: .8 }); k.cyl(.09, .09, .45, { p: [e * .22, 2.42, -1.7], r: [Math.PI / 2, 0, 0], ...METAL }, 12); }
  hull(k, [[-.98, 1.32, .75, .84], [-1.5, 1.45, .62, .72], [-2.3, 1.75, .3, .36], [-5.45, 1.98, .1, .12]], [-1.2, -2.9, -3.3, -4.6], (z, u) => z > -1.2 ? C : z < -2.9 && z > -3.3 ? CREAM : u < -.1 && z > -2.3 ? CREAM : C); k.rbox(1.46, 1.62, .06, .02, { p: [0, 1.32, -.98], c: DARK, g: .85 });
  for (const e of [-1, 1]) {
    post(e * .73, .95); post(e * .73, -.02); k.cyl(.045, .045, 3.1, { p: [e * 1.05, .06, 0], r: [Math.PI / 2, 0, 0], ...METAL }, 10); k.cyl(.045, .045, .45, { p: [e * 1.05, .17, 1.72], r: [Math.PI / 2 - .6, 0, 0], ...METAL }, 10); for (const z of [-.75, .75]) k.cyl(.035, .035, .62, { p: [e * .85, .26, z], r: [0, 0, e * .82], ...METAL }, 8); // posts, skids and their legs
    k.box(.34, .03, .9, { p: [e * .9, .3, .3], ...METAL }); // a step
  }
  for (const [x, y, z] of SEATS) { k.rbox(.5, .14, .48, .05, { p: [x, y - .08, z], c: '#4a3a30', g: .8 }); k.rbox(.5, .74, .12, .05, { p: [x, y + .32, z - .27], r: [-.1, 0, 0], c: '#4a3a30', g: .8 }); k.box(.4, y - .7, .36, { p: [x, (y + .42) / 2 , z], c: DARK, g: .8 }); }
  k.rbox(.62, .3, .2, .05, { p: [0, 1.18, 1.72], r: [-.3, 0, 0], c: DARK, g: .7 }); k.box(.22, .5, .2, { p: [0, .82, 1.72], c: DARK, g: .8 }); for (const x of [-.18, 0, .18]) k.cyl(.06, .06, .02, { p: [x, 1.2, 1.61], r: [Math.PI / 2 - .3, 0, 0], c: '#d7e6df', e: 1.2 }, 12); // instruments
  k.cyl(.06, .09, .55, { p: [0, 2.78, -.1], ...METAL }, 10); k.box(1.7, .05, .36, { p: [0, 1.95, -4.3], c: C, g: .35 }); k.ext([[5.1, 1.95], [5.6, 1.95], [6, 2.95], [5.65, 2.95]], .08, { p: [.04, 0, 0], r: [0, Math.PI / 2, 0], c: CREAM, g: .35 }); k.ext([[5.2, 1.95], [5.55, 1.95], [5.75, 1.3], [5.55, 1.3]], .06, { p: [.03, 0, 0], r: [0, Math.PI / 2, 0], c: CREAM, g: .35 });
  k.sph(.07, { p: [0, 2.7, -1.3], c: '#ff3a26', e: 6 }, 8); k.sph(.05, { p: [.76, .5, .9], c: '#ff3a26', e: 6 }, 8); k.sph(.05, { p: [-.76, .5, .9], c: '#3dff8a', e: 6 }, 8); k.sph(.09, { p: [0, .5, 1.75], c: '#fff1d6', e: 7 }, 10);
}

const made = new Map<string, THREE.BufferGeometry>(), geo = (n: string, f: (k: Kit) => void) => { let g = made.get(n); if (!g) { const k = new Kit(); f(k); made.set(n, g = k.geo()); } return g; };
const GLASS = new THREE.MeshPhysicalMaterial({ color: '#bcd6dc', transparent: true, opacity: .22, roughness: .06, metalness: .1, depthWrite: false, side: THREE.DoubleSide }), BLUR = new THREE.MeshBasicMaterial({ color: '#30343a', transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide });
interface Parts { top: THREE.Group; tail: THREE.Group; blades: THREE.Object3D[]; blurs: THREE.Object3D[]; v: number }
/** The window and the two rotors, made the first time they are asked for, then turned. k: how fast, 0 to 1. The rotor takes a few seconds to run down. */
export function copterParts(id: string, g: THREE.Object3D, k: number, dt: number) {
  let q = g.userData.rotors as Parts | undefined; if (!q) {
    const mesh = (n: string, f: (k: Kit) => void) => { const m = new THREE.Mesh(geo(n, f), KM); m.castShadow = true; return m; }, disc = (r: number) => new THREE.Mesh(new THREE.CircleGeometry(r, 40), BLUR), glass = new THREE.Mesh(made.get('glass') ?? nose(0, SILL), GLASS); made.set('glass', glass.geometry); glass.renderOrder = 2;
    const top = new THREE.Group(), tail = new THREE.Group(), a = mesh('top', b => { b.cyl(.15, .15, .14, { ...METAL }, 12); for (const e of [0, 1]) { b.box(.24, .035, REACH - .3, { p: [0, .03, (e ? -1 : 1) * (REACH + .3) / 2], c: DARK, g: .6 }); b.box(.24, .037, .3, { p: [0, .03, (e ? -1 : 1) * (REACH - .15)], c: '#e8c33a', g: .6 }); } }), b = mesh('tail', t => { t.cyl(.05, .05, .16, { r: [0, 0, Math.PI / 2], ...METAL }, 8); t.box(.02, 1.5, .11, { c: DARK, g: .6 }); });
    const da = disc(REACH), db = disc(.75); da.rotation.x = -Math.PI / 2; da.position.y = .04; db.rotation.y = Math.PI / 2; top.position.set(...TOP); tail.position.set(...TAIL); top.add(a, da); tail.add(b, db); g.add(glass, top, tail); g.userData.rotors = q = { top, tail, blades: [a, b], blurs: [da, db], v: 0 };
  }
  q.v += (k - q.v) * (1 - Math.exp(-(k > q.v ? 1.6 : .7) * dt)); q.blades[0].rotation.y = (q.blades[0].rotation.y + q.v * 34 * dt) % (Math.PI * 2); q.blades[1].rotation.x = (q.blades[1].rotation.x + q.v * 60 * dt) % (Math.PI * 2); for (const b of q.blurs) b.visible = q.v > .3; void id;
}
