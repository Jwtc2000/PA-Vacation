/** Overhead wires in Port Angeles: 69 kV lines on tall poles, 12 kV lines along the alleys on crossarms or pole tops with their neutral below, the
 *  240 V lines and the drops to houses, plus the transformers and guy wires on the poles. Where each one runs comes from the city's maps
 *  (public/data-pa/wires.json, made by tools/pa/make_wires.py); how high it hangs and how far it sags is ordinary practice, not surveyed.
 *  All wires near the camera are one instanced mesh. A wire is a hair across, so it is widened to about a pixel and faded by as much:
 *  far wires thin out evenly where they would otherwise break into dots. world.ts calls strung() once; the mesh looks after itself. */
import * as THREE from 'three';
import { REGION } from '../../core/region';
import { Kit, KM, Pool } from '../../world/kit';
import { U } from '../../world/materials';
import { hash } from '../../world/types';

/** poles: x, z. lines: pole, pole, kinds (1 or 2 for a one or three wire 12 kV line, 4 for 69 kV, 8 for 240 V). drops: pole, then where on the house (x, y, z). cans: pole, transformers, the way its street light faces. guys: pole, x, z of the anchor. */
export interface WireData { poles: number[]; lines: number[]; drops: number[]; cans: number[]; guys: number[] }
/** One wire is ten numbers: from (x, y, z), sag, to (x, y, z), radius, then how light its metal is and nothing. */
export const STEP = 10;
/** Heights up a pole, in metres, and how far a wire sags for each metre it spans. */
export const UP = { arm: 10.47, top: 11.3, neutral: 9.35, low: 8.85, can: 8.7, guy: 9.1, tall: 18 }, SAG = { p: .013, s: .022, t: .015, d: .03 };
export const BOLD = 1.7; /* drawn a little thicker than life: a screen shows less than an eye does */
const REACH = 400, MOVE = 30, ARM = [-1.05, .45, 1.05], SEG = 10;

/** Every wire, and what is bolted to the poles: crossarms, pole-top insulators, tall poles and transformers, as (x, y, z, turn, size, 1, 1, 1). */
export function string(d: WireData, at: (x: number, z: number) => number) {
  const n = d.poles.length / 2, X = (i: number) => d.poles[i * 2], Z = (i: number) => d.poles[i * 2 + 1], size = new Float32Array(n), base = new Float32Array(n), wires: number[] = [];
  for (let i = 0; i < n; i++) { base[i] = at(X(i), Z(i)); size[i] = .97 + hash(X(i) | 0, Z(i) | 0) * .06; /* as world.ts sizes the pole itself */ }
  // the crossarm at a pole lies across the average run of its lines, so it splits the angle at a bend
  const run = new Float32Array(n * 2), has = new Uint8Array(n); for (let i = 0; i < d.lines.length; i += 3) { const [a, b, k] = [d.lines[i], d.lines[i + 1], d.lines[i + 2]]; let dx = X(b) - X(a), dz = Z(b) - Z(a); const l = Math.hypot(dx, dz), w = k & 6 ? 1 : .05; dx /= l; dz /= l; for (const e of [a, b]) { has[e] |= k & 3 ? k : k & 12; const s = (run[e * 2] * dx + run[e * 2 + 1] * dz < 0 ? -1 : 1) * w; run[e * 2] += dx * s; run[e * 2 + 1] += dz * s; } }
  const across = (i: number): [number, number] => { const x = run[i * 2], z = run[i * 2 + 1], l = Math.hypot(x, z) || 1; return [-z / l, x / l]; };
  const put = (a: number, b: number, o: number, up: number, sag: number, r: number, c: number) => {
    const dx = X(b) - X(a), dz = Z(b) - Z(a), end = (i: number) => { const [x, z] = across(i), s = o * (x * -dz + z * dx < 0 ? -1 : 1); return [X(i) + x * s, base[i] + up * size[i], Z(i) + z * s]; }; wires.push(...end(a), Math.hypot(dx, dz) * sag, ...end(b), r, c, 0); };
  for (let i = 0; i < d.lines.length; i += 3) {
    const a = d.lines[i], b = d.lines[i + 1], k = d.lines[i + 2];
    if (k & 4) for (const [o, y] of [[-.85, 15.2], [.85, 16.4], [-.85, 17.6]]) put(a, b, o, y, SAG.t, .013, .5);
    if (k & 2) for (const o of ARM) put(a, b, o, UP.arm, SAG.p, .008, .35); else if (k & 1) { const h = (e: number) => has[e] & 2 ? UP.arm : UP.top, m = wires.length; put(a, b, 0, UP.top, SAG.p, .007, .35); wires[m + 1] = base[a] + h(a) * size[a]; wires[m + 5] = base[b] + h(b) * size[b]; }
    if (k & 3) put(a, b, .16, UP.neutral, SAG.p, .007, .35); if (k & 8) put(a, b, .16, UP.low, SAG.s, .016, .05);
  }
  for (let i = 0; i < d.drops.length; i += 4) { const p = d.drops[i], [x, y, z] = d.drops.slice(i + 1, i + 4); wires.push(X(p), base[p] + (UP.low - .15) * size[p], Z(p), Math.hypot(x - X(p), z - Z(p)) * SAG.d, x, y, z, .011, .05, 0); }
  for (let i = 0; i < d.guys.length; i += 3) { const p = d.guys[i], x = d.guys[i + 1], z = d.guys[i + 2], y = at(x, z), h = base[p] + UP.guy * size[p], t = 2.3 / Math.hypot(X(p) - x, h - y, Z(p) - z), gx = x + (X(p) - x) * t, gy = y + (h - y) * t, gz = z + (Z(p) - z) * t; wires.push(X(p), h, Z(p), 0, gx, gy, gz, .006, .3, 0, gx, gy, gz, 0, x, y, z, .028, 2, 0); /* the yellow guard at its foot */ }
  const arms: number[] = [], pins: number[] = [], tall: number[] = [], cans: number[] = [], one = (o: number[], i: number, r: number, x = 0, z = 0) => { o.push(X(i) + x, base[i], Z(i) + z, r, size[i], 1, 1, 1); };
  for (let i = 0; i < n; i++) { const [x, z] = across(i), r = Math.atan2(x, z); if (has[i] & 2) one(arms, i, r); else if (has[i] & 1) one(pins, i, r); if (has[i] & 4) one(tall, i, r); }
  for (let i = 0; i < d.cans.length; i += 3) { const p = d.cans[i], r = d.cans[i + 2] + Math.PI; for (const t of d.cans[i + 1] > 1 ? [-1.15, 0, 1.15] : [0]) one(cans, p, r + t); }
  return { wires: Float32Array.from(wires), arms, pins, tall, cans };
}

const WD = { c: '#6b5a48', g: .95 }, GLASS = { c: '#7f8a8c', g: .3 }, TIN = { c: '#8d9596', g: .5, m: .35 };
const model = (f: (k: Kit) => void) => { const k = new Kit(); f(k); return k.geo(); };
/** The arm runs along z. */
const armKit = () => model(k => { k.box(.1, .11, 2.3, { p: [.16, 10.2, 0], ...WD }); for (const z of ARM) k.cyl(.045, .06, .2, { p: [.16, 10.36, z], ...GLASS }, 8); });
const pinKit = () => model(k => { k.cyl(.02, .02, .2, { p: [0, 11.05, 0], ...TIN }, 6); k.cyl(.045, .06, .18, { p: [0, 11.2, 0], ...GLASS }, 8); });
const tallKit = () => model(k => { k.cyl(.13, .2, UP.tall, { p: [0, UP.tall / 2, 0], ...WD }); for (const [z, y] of [[-1, 15.2], [1, 16.4], [-1, 17.6]]) { k.cyl(.03, .05, .7, { p: [0, y, z * .5], r: [Math.PI / 2, 0, 0], ...GLASS }, 8); k.sph(.05, { p: [0, y, z * .85], ...GLASS }, 6); } });
const canKit = () => model(k => { k.cyl(.25, .25, .85, { p: [0, UP.can, .48], ...TIN }); k.cyl(.27, .27, .06, { p: [0, UP.can + .44, .48], ...TIN }); k.box(.12, .5, .16, { p: [0, UP.can, .2], ...TIN }); for (const x of [-.1, .1]) k.cyl(.03, .045, .24, { p: [x, UP.can + .58, .48], c: '#6d4a38', g: .3 }, 8); });

const VS = `attribute vec4 a,b;attribute vec2 c;uniform float px;varying float vA,vU;varying vec3 vC;
#include <fog_pars_vertex>
void main(){float t=position.x;vec3 p=mix(a.xyz,b.xyz,t),d=b.xyz-a.xyz;p.y-=4.*a.w*t*(1.-t);d.y-=4.*a.w*(1.-2.*t);
vec4 mvPosition=viewMatrix*vec4(p,1.);vec3 T=mat3(viewMatrix)*d,s=cross(T,mvPosition.xyz);float l=length(s),w=max(-mvPosition.z,.1)*px,B=b.w*${BOLD},r=max(B,w*.5),o=r+w*.5;/* half a pixel more for a soft edge */
mvPosition.xyz+=s/max(l,1e-5)*position.y*o;vU=position.y*o/w;vA=B/r*(1.-smoothstep(${REACH - 110}.,${REACH - 15}.,length(mvPosition.xyz)));vC=vec3(r/w,c.x,0.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
const FS = `varying float vA,vU;varying vec3 vC;uniform float night;
#include <fog_pars_fragment>
void main(){float e=clamp(vC.x+.5-abs(vU),0.,1.);vec3 k=vC.y>1.5?vec3(.75,.5,.04):vec3(.03)+vC.y*.22;gl_FragColor=vec4(k*mix(1.,.04,night),vA*e);if(gl_FragColor.a<.004)discard;
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

/** The mesh of wires. It picks the ones near the camera again each time that has moved a little way. */
export function mesh(w: Float32Array): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry(), v: number[] = [], ix: number[] = []; for (let i = 0; i <= SEG; i++) { v.push(i / SEG, -1, 0, i / SEG, 1, 0); if (i < SEG) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(w.length), STEP); buf.setUsage(THREE.DynamicDrawUsage); g.setAttribute('a', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('b', new THREE.InterleavedBufferAttribute(buf, 4, 4)); g.setAttribute('c', new THREE.InterleavedBufferAttribute(buf, 2, 8)); g.instanceCount = 0;
  const uniforms = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), px: { value: .001 }, night: U.uNight }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true })), at = new THREE.Vector3(1e9, 0, 0), e = new THREE.Vector3(), size = new THREE.Vector2();
  m.frustumCulled = false; m.name = 'wires'; m.onBeforeRender = (r, _s, cam) => {
    const t = r.getRenderTarget(); if (t) size.set(t.width, t.height); else r.getDrawingBufferSize(size); uniforms.px.value = 2 / (cam.projectionMatrix.elements[5] * size.y);
    e.setFromMatrixPosition(cam.matrixWorld); if (Math.hypot(e.x - at.x, e.z - at.z) < MOVE) return; at.copy(e); g.instanceCount = near(w, e.x, e.z, buf.array as Float32Array); buf.clearUpdateRanges(); buf.addUpdateRange(0, g.instanceCount * STEP); buf.needsUpdate = true; // drawn from the next frame on
  };
  return m;
}
/** Copies the wires that come within sight of a point to the front of `out`; returns how many. */
export function near(w: Float32Array, x: number, z: number, out: Float32Array) { let n = 0; for (let i = 0; i < w.length; i += STEP) { const hx = (w[i + 4] - w[i]) / 2, hz = (w[i + 6] - w[i + 2]) / 2; if (Math.hypot(w[i] + hx - x, w[i + 2] + hz - z) - Math.hypot(hx, hz) > REACH + MOVE) continue; for (let k = 0; k < STEP; k++) out[n * STEP + k] = w[i + k]; n++; } return n; }

/** Hangs the wires, and returns the pools of what is on the poles for the world to keep up to date. */
export async function strung(scene: THREE.Object3D, at: (x: number, z: number) => number): Promise<Pool[]> {
  if (REGION.id !== 'pa') return []; const r = await fetch(REGION.data + 'wires.json'); if (!r.ok) throw new Error('Missing game data: wires.json'); const s = string(await r.json(), at); scene.add(mesh(s.wires));
  return ([[s.arms, armKit, 420], [s.pins, pinKit, 160], [s.tall, tallKit, 520], [s.cans, canKit, 260]] as const).map(([it, f, dist]) => { const p = new Pool(scene, [{ g: f(), m: KM }], Math.min(400, it.length / 8), dist); p.items.set('wires', Float32Array.from(it)); return p; });
}
