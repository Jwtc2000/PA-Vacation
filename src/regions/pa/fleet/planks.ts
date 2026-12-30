/** Weathered timber: decks of planks and heavy beams, one mesh and one material. The planks, their gaps, butt joints, nails and grain are drawn by the shader, so a deck of any size costs a few triangles. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type P3 = [number, number, number]; type XZ = [number, number];
/** aW: metres along the board, metres across the boards, and how wide one is (a beam counts as one very wide board). */
const ONE = 40;
export class Timber {
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private w: number[] = []; private seed = 1;
  private vert(p: P3, n: P3, c: THREE.Color, a: number, b: number, wide: number) { this.pos.push(...p); this.nor.push(...n); this.col.push(c.r, c.g, c.b); this.w.push(a, b, wide); }
  /** A floor of planks on an outline of map corners at height y (a number, or a slope); `run` is the way the planks lie; `under`: seen from below. */
  deck(o: XZ[], y: number | ((x: number, z: number) => number), run: XZ, wide = .27, c = '#5a5149', under = false) {
    const C = new THREE.Color(c), l = Math.hypot(...run), dx = run[0] / l, dz = run[1] / l, h = typeof y === 'number' ? () => y : y, V = o.map(q => new THREE.Vector2(...q)); if (THREE.ShapeUtils.area(V) < 0) V.reverse();
    const [a, b, d] = [V[0], V[1], V[2]].map(q => new THREE.Vector3(q.x, h(q.x, q.y), q.y)), n = b.sub(a).cross(d.sub(a)).normalize(); if (typeof y === 'number') n.set(0, 1, 0); else if (n.y < 0) n.negate(); if (under) n.negate();
    for (const t of THREE.ShapeUtils.triangulateShape(V, [])) for (const i of under ? t : [t[0], t[2], t[1]]) { const q = V[i]; this.vert([q.x, h(q.x, q.y), q.y], [n.x, n.y, n.z], C, q.x * dx + q.y * dz, q.x * -dz + q.y * dx + 2000, wide); } return this;
  }
  /** One squared timber between two points (the middle of its underside), w wide and h high. */
  beam(a: P3, b: P3, w: number, h: number, c = '#58534b') {
    const C = new THREE.Color(c), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); if (L < .01) return this; d.divideScalar(L);
    const s = new THREE.Vector3(d.z, 0, -d.x); if (s.lengthSq() < .01) s.set(1, 0, 0); s.normalize(); const u = s.clone().cross(d).negate(); if (u.y < -.01) u.negate(); const id = (this.seed = this.seed * 7 % 97) * ONE + ONE / 2, p = (t: number, x: number, y: number): P3 => { const q = A.clone().addScaledVector(d, t).addScaledVector(s, x * w / 2).addScaledVector(u, y * h); return [q.x, q.y, q.z]; };
    const face = (q: P3[], n: THREE.Vector3, k: [number, number][]) => { const e = new THREE.Vector3(q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]).cross(new THREE.Vector3(q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2])), I = e.dot(n) > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const i of I) this.vert(q[i], [n.x, n.y, n.z], C, k[i][0], id + k[i][1], ONE); };
    const neg = (v: THREE.Vector3) => v.clone().negate();
    face([p(0, -1, 1), p(L, -1, 1), p(L, 1, 1), p(0, 1, 1)], u, [[0, 0], [L, 0], [L, w], [0, w]]); face([p(0, -1, 0), p(L, -1, 0), p(L, 1, 0), p(0, 1, 0)], neg(u), [[0, 9], [L, 9], [L, 9 + w], [0, 9 + w]]);
    for (const x of [-1, 1]) face([p(0, x, 0), p(L, x, 0), p(L, x, 1), p(0, x, 1)], x > 0 ? s : neg(s), [[0, 3 * x], [L, 3 * x], [L, 3 * x + h], [0, 3 * x + h]]);
    for (const t of [0, L]) face([p(t, -1, 0), p(t, 1, 0), p(t, 1, 1), p(t, -1, 1)], t ? d : neg(d), [[0, 0], [.05, w], [.1, w], [.05, 0]]); return this;
  }
  /** The same for many timbers in a row: between plan points at one height. */
  along(o: XZ[], y: number, w: number, h: number, c?: string) { for (let i = 0; i + 1 < o.length; i++) this.beam([o[i][0], y, o[i][1]], [o[i + 1][0], y, o[i + 1][1]], w, h, c); return this; }
  geo() { const g = new THREE.BufferGeometry(), f = (v: number[]) => new THREE.Float32BufferAttribute(v, 3); g.setAttribute('position', f(this.pos)); g.setAttribute('normal', f(this.nor)); g.setAttribute('color', f(this.col)); g.setAttribute('aW', f(this.w)); g.computeBoundingSphere(); return g; }
}
export const joined = (...t: Timber[]) => mergeGeometries(t.map(q => q.geo()))!;
let mat: THREE.MeshStandardMaterial | undefined;
export function timberMat() {
  if (mat) return mat; const m = mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aW;varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=aW;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW;float wh(float n){return fract(sin(n*12.9898)*43758.5453);}float wg(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=i.x*1.7+i.y*57.3;return mix(mix(wh(a),wh(a+1.7),f.x),mix(wh(a+57.3),wh(a+59.),f.x),f.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{float id=floor(vW.y/vW.z),ac=vW.y-id*vW.z,px=max(fwidth(vW.y),1e-4),pa=max(fwidth(vW.x),1e-4),h0=wh(id+.37),L=4.9,s=vW.x+h0*31.,jd=floor(s/L),al=s-jd*L,h=wh(id*3.71+jd*11.3+.11),plank=step(vW.z,2.),nr=1.-smoothstep(.012,.07,px),md=1.-smoothstep(.1,.5,px);
float g=wg(vec2(vW.x*1.6+h*60.,vW.y*34.))*.6+wg(vec2(vW.x*6.,vW.y*110.))*.4,st=wg(vW.xy*vec2(.33,.21)+7.)*.6+wg(vW.xy*vec2(1.1,.8))*.4;
float k=mix(1.,mix(.8,1.16,h),mix(.5,md,plank));k*=mix(1.,.55+.9*g,nr);k*=.74+.52*st;k*=mix(1.,.82+.36*wg(vec2(vW.x*.7+h*20.,vW.y*9.)),md);
float crack=smoothstep(.78,.9,wg(vec2(vW.x*.9+h*9.,vW.y*46.)));k*=1.-.55*crack*nr;float pale=smoothstep(.6,.95,wg(vec2(vW.x*.35+h*33.,vW.y*5.+3.)));k*=1.+.3*pale*md;
float gap=1.-smoothstep(.003,.007+px,min(ac,vW.z-ac)),bj=1.-smoothstep(.003,.007+pa,min(al,L-al));k*=1.-plank*max(gap*.72,bj*.5)*mix(.25,1.,md);
vec2 q=vec2(abs(fract(s/.61)-.5)*.61,abs(min(ac,vW.z-ac)-.045));k*=1.-plank*nr*.55*(1.-smoothstep(.006,.012,length(q)));
diffuseColor.rgb*=k;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.08,.97,.88),wh(id*7.3+jd*3.1)*.8*md);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.9,1.,.86),smoothstep(.65,.9,st)*.4);}`);
  };
  m.customProgramCacheKey = () => 'planks'; return m;
}
