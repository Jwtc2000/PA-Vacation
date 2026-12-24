/** Light on people after dark. Rooms glow by themselves at night (src/regions/edmonds/light.ts), which lights nobody standing in them, and dark clothes under a dark sky were
 *  as good as black. So everyone gets a little light from the night around them, and much more inside a lamplit room. It costs no lamps: it is a few lines in the people's shaders. */
import * as THREE from 'three';
import { REGION } from '../core/region';

/** A lamplit room in the frame of the thing it is part of: x0, x1, y0, y1, z0, z1 and how bright. */
export type Lamplit = readonly [number, number, number, number, number, number, number];
const ROOMS = REGION.id === 'edmonds' ? 8 : 0;
const u = { uRoomAt: { value: Array.from({ length: ROOMS }, () => new THREE.Matrix4()) }, uRoomLit: { value: new Float32Array(ROOMS) } }, B = new THREE.Matrix4(), S = new THREE.Vector3(), C = new THREE.Vector3(), Q = new THREE.Quaternion();
/** Puts the rooms where their thing is now. from: the first one's number, so that a boat and a dock can each have some. */
export function lampRooms(from: number, rooms: readonly Lamplit[], on: THREE.Object3D) {
  on.updateWorldMatrix(true, false); for (const [i, r] of rooms.entries()) { const k = from + i; if (k >= ROOMS) return; B.compose(C.set((r[0] + r[1]) / 2, (r[2] + r[3]) / 2, (r[4] + r[5]) / 2), Q, S.set((r[1] - r[0]) / 2, (r[3] - r[2]) / 2, (r[5] - r[4]) / 2)); u.uRoomAt.value[k].multiplyMatrices(on.matrixWorld, B).invert(); /* a room becomes a cube from -1 to 1 */ u.uRoomLit.value[k] = r[6]; }
}
/** How much light of its own the night gives. */
const NIGHT = .24;
/** Added to a person's material. The shader must have uNight. */
export function lightPerson(s: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }) {
  if (ROOMS) {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform mat4 uRoomAt[${ROOMS}];uniform float uRoomLit[${ROOMS}];varying float vRoom;`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n{vec4 w=modelMatrix*vec4(transformed,1.);vRoom=0.;for(int i=0;i<${ROOMS};i++){vec3 q=abs((uRoomAt[i]*w).xyz);vRoom=max(vRoom,uRoomLit[i]*step(max(q.x,max(q.y,q.z)),1.));}}`);
  }
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${ROOMS ? 'varying float vRoom;' : ''}`)
    .replace('#include <opaque_fragment>', `{float g=uNight*${ROOMS ? `max(${NIGHT.toFixed(2)},vRoom)` : NIGHT.toFixed(2)},up=normal.y*.5+.5,face=max(dot(normalize(vViewPosition),normal),0.),edge=pow(1.-face,2.5);
outgoingLight+=((diffuseColor.rgb*1.25+.05)*(.45+.5*up+.35*face)+(diffuseColor.rgb*.5+.09)*edge)*g;}\n#include <opaque_fragment>`); // the small constants keep black cloth and hair from vanishing
}
