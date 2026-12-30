/** How a tree changes between its full model and the flat picture that stands for it farther off, without a flash. Three things used to jump in one frame: the model swapped with the picture, the
 *  picture had other colours than the model, and of two flat pictures at nearly the same distance now one and now the other stood in front, whole. */
import * as THREE from 'three';

/** Kinds of model in src/world/trees.ts. */
export const KINDS = 11;
/** At most this many models of a kind, counted all round the camera and not only in view: turning the head must not change which trees have one. And how many of them throw a shadow. */
export const MODELS = 150, SHADOWS = 70;
/** Measured: a row of all kinds as models and as pictures, seen from four sides in the morning and the afternoon, mean colours compared. In the order of `seeds` in trees.ts. */
const LOOK = [
  [[0.92, 0.97, 0.74], [1.16, 1.11, 1.04]],
  [[0.89, 0.95, 0.85], [1.22, 1.2, 1.11]],
  [[0.94, 0.96, 0.86], [1.07, 1.04, 0.88]],
  [[1.2, 1.31, 0.97], [1.14, 1.09, 1.23]],
  [[1.33, 1.47, 0.73], [0.5, 0.5, 0.5]],
  [[1.02, 1, 0.82], [1.26, 1.24, 1.15]],
  [[0.66, 0.84, 0.5], [0.89, 1.01, 0.5]],
  [[1.25, 1.22, 1.57], [0.89, 0.89, 0.82]],
  [[1.6, 1.19, 1.6], [0.5, 0.5, 0.5]],
  [[0.79, 0.7, 0.81], [1.37, 1.23, 1.15]],
  [[1.36, 1.49, 1.26], [0.63, 0.85, 0.56]]];
/** For each kind, how far off the change to the model ends and where it begins, in metres. */
export const FADE = Array.from({ length: KINDS }, () => new THREE.Vector2(40, 50));
/** What multiplies the colour of each kind's picture so that it matches the model beside it: low in the crown, then high in it. */
export const TINT = LOOK.map(q => q.map(([r, g, b]) => new THREE.Vector3(r, g, b)));
/** A tree that stands bare is lighter low down than one in leaf. Part of what was measured in December: the sky between the twigs blurs that. */
export function bareTint(kind: number) { TINT[kind][0].set(1.3, 1.3, 1.25); TINT[kind][1].set(1.05, 1.04, 1); }
/** How far the middle of the picture stands out toward the camera, as a share of the crown's radius, at the foot and at the top. */
const ROUND = Array.from({ length: KINDS }, (_, i) => i === 3 || i === 4 || i === 8 || i === 10 ? new THREE.Vector2(.9, .05) : new THREE.Vector2(.75, .6));

/** Leaves cut out of a card get smooth edges: the share of a pixel they cover goes to the multisampling, where a hard cut left steps and specks that jump about as the camera moves. The picture's own
 *  alpha stays as it was, or the page would shine through on Low, where the game draws straight to the canvas. */
export function softEdge(m: THREE.Material) { m.alphaToCoverage = true; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.ZeroFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; }
/** The distance within which the nearest `cap` of these squared distances lie, or `far` when there are fewer. It moves smoothly with the camera. */
export function reach(d2: number[], cap: number, far: number): number { return d2.length <= cap ? far : Math.sqrt(d2.sort((a, b) => a - b)[cap]); }
export function setReach(kind: number, r: number) { FADE[kind].set(r * .76, r); }

type Shader = { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string };
const HASH = 'float fdH(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*43758.5453);}';
/** The model: coming nearer, it fills in clump by clump. The clumps belong to the tree, so nothing crawls on the screen. A loose copy of a tree (its instance stands at 0, 0) is always whole. */
export function fadeModel(s: Shader, kind: number, grow = 0) {
  s.uniforms.uFade = { value: FADE[kind] };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uFade;varying vec4 vFd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFd=vec4(position*vec3(30.,24.,30.),instanceMatrix[3].x==0.&&instanceMatrix[3].z==0.?2.:2.*(uFade.y-distance(instanceMatrix[3].xz,cameraPosition.xz))/(uFade.y-uFade.x));');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vFd;${HASH}`).replace('#include <map_fragment>', 'if(vFd.w<1.&&fdH(floor(vFd.xyz))>=vFd.w)discard;\n#include <map_fragment>');
  if (!grow) return; s.uniforms.uWhole = { value: WHOLE };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uWhole;attribute vec4 aCard;').replace('#include <begin_vertex>', `#include <begin_vertex>
if(aCard.w>1.5){float fw=instanceMatrix[3].x==0.&&instanceMatrix[3].z==0.?1.:clamp((uWhole.y-distance(instanceMatrix[3].xz,cameraPosition.xz))/(uWhole.y-uWhole.x),0.,1.);transformed+=(position-aCard.xyz)*((aCard.w<2.5?mix(${grow.toFixed(3)},1.,fw):fw)-1.);}`);
}
/** The picture: whole until the model stands complete, then it goes clump by clump. It is bent like half a crown, so two trees side by side meet in a line that moves slowly across them. */
export function fadePicture(s: Shader) {
  s.uniforms.uFades = { value: FADE }; s.uniforms.uLow = { value: TINT.map(q => q[0]) }; s.uniforms.uHigh = { value: TINT.map(q => q[1]) }; s.uniforms.uRound = { value: ROUND };
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec2 uFades[${KINDS}],uRound[${KINDS}];uniform vec3 uLow[${KINDS}],uHigh[${KINDS}];varying float vGo;varying vec3 vLow,vHigh;`)
    .replace('vQ=position.xy;', 'int kd=int(aCell+.5);vLow=uLow[kd];vHigh=uHigh[kd];float ap=2.*(uFades[kd].y-distance(wc.xz,cameraPosition.xz))/(uFades[kd].y-uFades[kd].x);vGo=ap-1.;transformed+=tc*(sx*.5*mix(uRound[kd].x,uRound[kd].y,position.y)*sqrt(max(0.,1.-4.*position.x*position.x))*(1.-clamp(ap,0.,1.)));vQ=position.xy;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vGo;varying vec3 vLow,vHigh;${HASH}`).replace('#include <map_fragment>', 'if(vGo>0.&&fdH(vec3(floor(vQ*vec2(9.,24.)),3.))<vGo)discard;\n#include <map_fragment>');
}
/** Where the full model takes over from the light one (half the leaves, each larger), in metres: from here on in the other half grow out of nothing while the large ones shrink to their size. */
export const WHOLE = new THREE.Vector2(13, 18);
/** The leaves for both models. A clump is what hangs together, mostly one card. Every second clump from the ground up is kept, so that the light model is as high and as full as the other: taken in the
 *  order they grew, most of the leaves went missing from the top of a maple, and coming nearer it shot up. Each corner knows the middle of its clump, and w says 1: as it is, 2: kept, 3: left out farther off. */
export function leafLevels(g: THREE.BufferGeometry, grow: number, keep = 2): { full: THREE.BufferGeometry; light: THREE.BufferGeometry } {
  const ix = g.index!, p = g.attributes.position, up = Int32Array.from({ length: p.count }, (_, i) => i), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < ix.count; i += 3) { up[root(ix.getX(i + 1))] = root(ix.getX(i)); up[root(ix.getX(i + 2))] = root(ix.getX(i)); }
  const clumps = new Map<number, { v: number[]; c: THREE.Vector3; kept: boolean }>(); for (let i = 0; i < p.count; i++) { const r = root(i), q = clumps.get(r) ?? clumps.set(r, { v: [], c: new THREE.Vector3(), kept: false }).get(r)!; q.v.push(i); q.c.x += p.getX(i); q.c.y += p.getY(i); q.c.z += p.getZ(i); }
  const card = new Float32Array(p.count * 4), plain = new Float32Array(p.count * 4), big = new Float32Array(p.count * 3); for (const q of clumps.values()) q.c.divideScalar(q.v.length);
  [...clumps.values()].sort((a, b) => a.c.y - b.c.y).forEach((q, n) => { q.kept = n % keep === 0; const { x, y, z } = q.c; for (const j of q.v) { card.set([x, y, z, q.kept ? 2 : 3], j * 4); plain[j * 4 + 3] = 1; big.set([x + (p.getX(j) - x) * grow, y + (p.getY(j) - y) * grow, z + (p.getZ(j) - z) * grow], j * 3); } });
  const kept: number[] = []; for (let i = 0; i < ix.count; i++) if (clumps.get(root(ix.getX(i)))!.kept) kept.push(ix.getX(i));
  const mk = (a: Float32Array, pos?: Float32Array) => { const o = new THREE.BufferGeometry(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); if (pos) o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('aCard', new THREE.BufferAttribute(a, 4)); return o; }, full = mk(card), light = mk(plain, big);
  full.setIndex(ix); light.setIndex(kept); return { full, light };
}
const CASTS = new WeakMap<Float32Array, Uint8Array>();
/** Which trees of a map square (x, y, z, height, kind, radius, variant each) throw a shadow. All that stand apart do. In dense woods, where nobody can tell whose shadow is whose, `share` of them do, always the same ones:
 *  with every tree at it the woods were nearly black at noon. */
export function casters(it: Float32Array, share = .4): Uint8Array {
  const old = CASTS.get(it); if (old) return old; const o = new Uint8Array(it.length / 7);
  for (let i = 0; i < o.length; i++) { const x = it[i * 7], z = it[i * 7 + 2]; let n = 0; for (let j = 0; j < o.length && n < 4; j++) if (j !== i && Math.abs(it[j * 7] - x) < 9 && Math.abs(it[j * 7 + 2] - z) < 9) n++; const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; o[i] = n < 4 || h - Math.floor(h) < share ? 1 : 0; }
  CASTS.set(it, o); return o;
}
