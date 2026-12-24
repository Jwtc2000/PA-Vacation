/** Draws what build.ts makes. One mesh for each look, and one for all the bars. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Built, Look } from './build';

const COLOUR: Record<Look, [string, number]> = { floor: ['#b9b6ae', .92], ramp: ['#c9b48c', .7], deck: ['#a99874', .8], box: ['#9aa3a6', .85], wall: ['#7f8a8f', .9] };
export function draw(b: Built): THREE.Group {
  const g = new THREE.Group(); for (const look of Object.keys(COLOUR) as Look[]) { const v = b.solids.flatMap(s => s.faces.filter(f => f.look === look)); if (!v.length) continue; const n = v.reduce((a, f) => a + f.v.length, 0), a = new Float32Array(n); let o = 0; for (const f of v) { a.set(f.v, o); o += f.v.length; }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(a, 3)); q.computeVertexNormals(); const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: COLOUR[look][0], roughness: COLOUR[look][1] })); m.castShadow = look !== 'floor'; m.receiveShadow = true; g.add(m); }
  const parts: THREE.BufferGeometry[] = [], A = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); for (const { p, r, closed } of b.bars) for (let i = 0; i < (closed ? p.length : p.length - 3); i += 3) { const j = (i + 3) % p.length; A.fromArray(p, i); B.fromArray(p, j); const l = A.distanceTo(B), c = new THREE.CylinderGeometry(r, r, l + r, 8, 1, true); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, B.clone().sub(A).normalize())); c.translate((A.x + B.x) / 2, (A.y + B.y) / 2 - r, (A.z + B.z) / 2); parts.push(c); }
  if (parts.length) { const m = new THREE.Mesh(mergeGeometries(parts)!, new THREE.MeshStandardMaterial({ color: '#c2452d', metalness: .15, roughness: .4 })); m.castShadow = true; g.add(m); } return g;
}
/** Frees what draw() made. */
export function clear(g: THREE.Group) { g.removeFromParent(); g.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
