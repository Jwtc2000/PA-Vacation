/** The planes to fly: the shapes from planes.ts with a propeller that turns, and the helicopters of copter.ts. */
import * as THREE from 'three';
import type { Baked } from '../../../core/assets';
import { Kit, KM } from '../../../world/kit';
import { HUB, airscrew, flyer } from '../planes';
import { copter, copterParts } from './copter';
import { isCopter, type PlaneId } from './flight';

const geos = new Map<string, THREE.BufferGeometry>(), geo = (k: string, make: (q: Kit) => unknown) => { let g = geos.get(k); if (!g) { const q = new Kit(); make(q); geos.set(k, g = q.geo()); } return g; };
const body = (id: PlaneId) => geo(id, k => isCopter(id) ? copter(k, id) : flyer(k, id as 'redtail'));
/** What a fast propeller looks like: a faint disc. */
const BLUR = new THREE.MeshBasicMaterial({ color: '#30343a', transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }), DISC = new THREE.CircleGeometry(.95, 28);
/** The propeller of a plane, added the first time it is asked for. Shapes and materials are shared, so nothing has to be freed. */
function screw(id: PlaneId, g: THREE.Object3D) {
  let q = g.userData.screw as { blades: THREE.Mesh; blur: THREE.Mesh } | undefined; if (q) return q; const at = new THREE.Vector3(...HUB[id]), blades = new THREE.Mesh(geo(id + '+', k => airscrew(k, id as 'redtail')), KM), blur = new THREE.Mesh(DISC, BLUR);
  blades.position.copy(at); blades.castShadow = true; blur.position.copy(at).setZ(at.z + .07); blur.visible = false; g.add(blades, blur); return g.userData.screw = q = { blades, blur };
}
/** Turns the propeller. k: how hard the engine runs, 0 (off) to 1. */
export function spin(id: PlaneId, g: THREE.Object3D, k: number, dt: number) { if (isCopter(id)) { copterParts(id, g, k, dt); return; } const q = screw(id, g); q.blades.rotation.z = (q.blades.rotation.z - (k > 0 ? 16 + k * 26 : 0) * dt) % (Math.PI * 2); q.blur.visible = k > .02; }
/** A plane standing at its field. */
export function parked(id: PlaneId) { const g = new THREE.Group(), m = new THREE.Mesh(body(id), KM); m.castShadow = m.receiveShadow = true; g.add(m); if (isCopter(id)) copterParts(id, g, 0, 0); else screw(id, g); return g; }
/** The same shape as the car models have, so that flying one and seeing others fly works as it does for cars. */
export function planeBaked(id: PlaneId): Baked { const g = body(id); g.computeBoundingBox(); return { name: id, g, map: new THREE.Texture(), size: g.boundingBox!.getSize(new THREE.Vector3()), m: KM, roll: KM }; }
