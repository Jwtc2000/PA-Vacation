/** The change between the flat trees of the far view (farwoods.ts) and the pictures nearer by (src/world/trees.ts). The trees of a map square come all at once when the square has loaded, along the back
 *  roads only 400 m off, and until now the far trees were gone from the whole view distance on: bare ground in between, then 128 m of forest in one frame. Now a square keeps its far trees until its own are
 *  there. The far view lies behind all ground that is loaded, so the new trees stand from the first moment, at half their height, or one would look at bare ground; they grow while the far ones above the
 *  skyline shrink, each in its own moment. */
import * as THREE from 'three';

/** Map squares each way in the table; it repeats, which is far more than the view reaches. */
const N = 64, SECONDS = 3, /** So far in one step is not a drive but a jump. */ JUMP = 300, /** Within this many metres a square's trees are there at once. */ SOON = 170;
const have = new Uint8Array(N * N), since = new Map<string, number>(), tex = new THREE.DataTexture(have, N, N, THREE.RedFormat); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.needsUpdate = true; let lx = 0, lz = 0;
export const ARRIVE = { uHave: { value: tex } };
export const cellOf = (cx: number, cz: number) => ((cz % N) + N) % N * N + ((cx % N) + N) % N;
/** How far along each square is, 0 to 255, from the squares whose trees are loaded. x, z: the camera. */
export function arrive(keys: Iterable<string>, x: number, z: number, now: number): Uint8Array {
  if (Math.hypot(x - lx, z - lz) > JUMP) since.clear(); lx = x; lz = z; const first = !since.size, seen = new Set<string>(), next = new Uint8Array(N * N);
  for (const k of keys) {
    seen.add(k); const i = k.indexOf('_'), cx = +k.slice(0, i), cz = +k.slice(i + 1); let t = since.get(k);
    if (t === undefined || t > now) since.set(k, t = first || Math.hypot((cx + .5) * 128 - x, (cz + .5) * 128 - z) < SOON ? now - SECONDS : now);
    next[cellOf(cx, cz)] = Math.max(1, Math.min(255, Math.round((now - t) / SECONDS * 255)));
  }
  for (const k of since.keys()) if (!seen.has(k)) since.delete(k);
  if (next.some((v, i) => v !== have[i])) { have.set(next); tex.needsUpdate = true; } return have;
}
/** GLSL for a vertex shader: the share of its height that the picture of a tree at p has, and the share that its far tree has. r: the tree's own number from 0 to 1. */
export const GROWN = `uniform sampler2D uHave;
float came(vec2 p,float r){float k=texture2D(uHave,(floor(p/128.)+.5)/${N}.).r;return smoothstep(0.,1.,clamp(k*2.-r,0.,1.));}
float grownNear(vec2 p,float r){return .5+.5*came(p,r);}
float grownFar(vec2 p,float r){return 1.-came(p,r);}\n`;
