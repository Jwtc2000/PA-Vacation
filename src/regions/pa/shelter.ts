/** Dry inside the tunnels on the road to Hurricane Ridge: no snow lies on the road there, and no snow or rain falls through the roof. The tunnels are nearly straight, so each is a line with a width. */
import type * as THREE from 'three';
import { G } from '../../core/ctx';
import { REGION } from '../../core/region';
import { TUNNELS } from './ridgeroad';

const HALF = 6.5, /** Snow blows this far in at the mouths. */ BLOWN = 5, f = (n: number) => n.toFixed(2);
/** GLSL: 1 inside a tunnel, fading to 0 at its mouths. It knows only the place on the map, not the height. */
export const ROOFED = `float roofed(vec2 p){float r=0.;${TUNNELS.map(([ax, az, bx, bz]) => { const l = Math.hypot(bx - ax, bz - az); return `{vec2 q=p-vec2(${f(ax)},${f(az)}),u=vec2(${((bx - ax) / l).toFixed(5)},${((bz - az) / l).toFixed(5)});float s=dot(q,u),o=abs(q.x*u.y-q.y*u.x);r=max(r,step(o,${f(HALF)})*smoothstep(0.,${f(BLOWN)},min(s,${f(l)}-s)));}`; }).join('')}return r;}\n`;
/** The same for the game's code. */
export const inBore = (x: number, z: number) => TUNNELS.some(([ax, az, bx, bz]) => { const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, s = (x - ax) * ux + (z - az) * uz; return s > 0 && s < l && Math.abs((x - ax) * uz - (z - az) * ux) < HALF; });
/** Keeps falling rain or snow out of the tunnel the camera is in. at: the drop's place in the vertex shader, which must fade the drop with `v`. */
export function shelter(m: THREE.Object3D & { material: THREE.Material | THREE.Material[] }, at: string) {
  if (REGION.id !== 'pa') return; const s = m.material as THREE.ShaderMaterial, u = s.uniforms.roof = { value: 0 }, before = m.onBeforeRender;
  s.vertexShader = 'uniform float roof;' + ROOFED + s.vertexShader.replace(/}\s*$/, `if(roof>.5)v*=1.-roofed((${at}).xz);}`);
  m.onBeforeRender = function (...a) { before.apply(this, a); const p = a[2].position; u.value = inBore(p.x, p.z) && p.y < G.world.T.at(p.x, p.z) + 7 ? 1 : 0; };
}
