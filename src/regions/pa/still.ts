/** Still water inland: ponds, two swimming pools and the fountain downtown. The sea's own sheet is cut out over land (sea.ts), so these have a surface of their own.
 *  tools/pa/make_ponds.py finds each one's level and writes it on the 'H' areas of the map data (`y`), with what it is (`wa`). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { AData } from '../../world/types';
import { SEA, STILL } from './sea';

export type Still = 'pool' | 'fount';
const mats = new Map<string, THREE.ShaderMaterial>();
/** along: the way the lanes of a pool run. */
function water(kind: Still | undefined, along: number, lanes: number): THREE.ShaderMaterial {
  const key = `${kind}${along.toFixed(2)}${lanes}`; let m = mats.get(key); if (m) return m;
  m = new THREE.ShaderMaterial({
    fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...SEA, kind: { value: kind === 'pool' ? 1 : kind === 'fount' ? 2 : 0 }, way: { value: new THREE.Vector3(Math.cos(along), Math.sin(along), lanes) } },
    vertexShader: 'varying vec3 w;varying vec2 lane;attribute vec2 uv;void main(){lane=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}'.replace('attribute vec2 uv;', ''),
    fragmentShader: `varying vec3 w;varying vec2 lane;uniform float kind,fogDensity;uniform vec3 fogColor,way;${STILL}
void main(){vec3 v=cameraPosition-w;float d=length(v);vec3 V=v/d,c=stillAt(w,V,d,kind,way,lane);float x=d*fogDensity;c=mix(c,fogColor,1.-exp(-x*x));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
  });
  mats.set(key, m); return m;
}
const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
const paint = (g: THREE.BufferGeometry, c: string) => { const n = g.getAttribute('position').count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
const box = (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, c: string, tilt = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (tilt) g.rotateZ(tilt); g.rotateY(-yaw); g.translate(x, y + h / 2, z); return paint(g, c); };

/** What stands round the inn's pool, from the county's aerial photo: folded parasols, rows of loungers (where, which way the row runs, how many) and the round spa. */
export const DECK = { parasols: [[110.5, -80.1], [117.6, -74], [108.9, -63.9], [101.6, -70.4]] as [number, number][], loungers: [[103.2, -78.2, -.8, 6], [112.9, -78, .78, 5], [120, -71, .78, 2], [104.4, -67.4, .85, 2], [112.6, -62.3, .2, 2]] as [number, number, number, number][], spa: [99.6, -73.7, 1.55] as [number, number, number] };

/** Whether a side is only where one square of the map ends and the pool goes on in the next. */
const seam = (a: number, b: number) => Math.abs(a - b) < .02 && Math.abs(a - Math.round(a / 128) * 128) < .03;
/** How far the sheets of two squares reach over each other, so that no crack shows between them. */
const LAP = .01;
/** An outline cut to its square of the map: the pieces of one pond overlap by two metres, and two sheets of water in one place flicker. */
export function cut(p: number[], x0: number, z0: number, L = 128): number[] {
  for (const [k, at, s] of [[0, x0, 1], [0, x0 + L, -1], [1, z0, 1], [1, z0 + L, -1]]) {
    const o: number[] = []; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, a = (p[i + k] - at) * s, b = (p[j + k] - at) * s; if (a >= 0) o.push(p[i], p[i + 1]); if (a * b < 0) { const t = a / (a - b); o.push(p[i] + (p[j] - p[i]) * t, p[i + 1] + (p[j + 1] - p[i + 1]) * t); } } p = o;
  } return p;
}
const sheet = (s: THREE.Shape, y: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.ShapeGeometry(s), m); o.rotation.x = -Math.PI / 2; o.position.y = y; return o; };

/** The water of one area, for a chunk whose corner is at x0, z0; near: with the rim and what stands around it. */
export function still(a: AData, x0: number, z0: number, near: boolean, ground: (x: number, z: number) => number): THREE.Object3D[] {
  if (a.y === undefined) return []; const y = a.y, P = cut(a.p, x0 - LAP, z0 - LAP, 128 + LAP * 2); if (P.length < 6) return []; const s = new THREE.Shape(); for (let i = 0; i < P.length; i += 2) (i ? s.lineTo : s.moveTo).call(s, P[i] - x0, -(P[i + 1] - z0));
  for (const c of a.h ?? []) { const h = cut(c, x0 - LAP, z0 - LAP, 128 + LAP * 2); if (h.length < 6) continue; const q = new THREE.Path(); for (let i = 0; i < h.length; i += 2) (i ? q.lineTo : q.moveTo).call(q, h[i] - x0, -(h[i + 1] - z0)); s.holes.push(q); }
  const [lx, lz, along] = a.wl ?? [0, 0, 0], o: THREE.Object3D[] = [], m = water(a.wa, along, a.wl ? 1 : 0), w = sheet(s, y, m); o.push(w);
  { // metres from a corner along and across the pool, for its lanes
    const q = w.geometry.getAttribute('position'), u = w.geometry.getAttribute('uv'), c = Math.cos(along), n = Math.sin(along); for (let i = 0; i < q.count; i++) { const x = q.getX(i) + x0 - lx, z = -q.getY(i) + z0 - lz; u.setXY(i, x * c + z * n, z * c - x * n); }
  }
  if (!near || !a.wa) return o;
  const g: THREE.BufferGeometry[] = [], rim = a.wa === 'pool' ? '#d9d7cf' : '#8f8b82', W = a.wa === 'pool' ? .34 : .4, H = a.wa === 'pool' ? .07 : .42;
  for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length, [x1, z1, x2, z2] = [P[i], P[i + 1], P[j], P[j + 1]], l = Math.hypot(x2 - x1, z2 - z1); if (l > .05 && !seam(x1, x2) && !seam(z1, z2)) g.push(box((x1 + x2) / 2 - x0, y - .5, (z1 + z2) / 2 - z0, l + W * .9, .5 + H, W, Math.atan2(z2 - z1, x2 - x1), rim)); }
  if (a.wa === 'pool' && Math.hypot(a.p[0] - 102, a.p[1] + 73.5) < 20) {
    const [sx, sz, r] = DECK.spa, t = new THREE.TorusGeometry(r, .17, 6, 24); t.rotateX(Math.PI / 2); t.translate(sx - x0, y + .02, sz - z0); g.push(paint(t, '#d9d7cf')); const k = new THREE.Shape(); k.absarc(sx - x0, -(sz - z0), r, 0, Math.PI * 2); o.push(sheet(k, y + .03, water('pool', 0, 0)));
    for (const [x, z] of DECK.parasols) { const h = ground(x, z), pole = new THREE.CylinderGeometry(.03, .03, 2.5, 6), cloth = new THREE.CylinderGeometry(.05, .16, 1.5, 7), foot = new THREE.CylinderGeometry(.28, .3, .1, 10); pole.translate(x - x0, h + 1.25, z - z0); cloth.translate(x - x0, h + 1.75, z - z0); foot.translate(x - x0, h + .05, z - z0); g.push(paint(pole, '#6d6f70'), paint(cloth, '#dcdad3'), paint(foot, '#8b8a85')); }
    for (const [x, z, yaw, n] of DECK.loungers) for (let i = 0; i < n; i++) { const X = x + Math.cos(yaw) * i * 1.15, Z = z + Math.sin(yaw) * i * 1.15, h = ground(X, Z), v = yaw + Math.PI / 2, c = Math.cos(v), n0 = Math.sin(v); g.push(box(X - x0, h + .3, Z - z0, 1.25, .05, .62, v, '#e4e3de'), box(X - c * .85 - x0, h + .42, Z - n0 * .85 - z0, .75, .05, .62, v, '#e4e3de', -.6)); for (const e of [-.5, .5]) g.push(box(X + c * e - x0, h, Z + n0 * e - z0, .05, .3, .56, v, '#c9c8c2')); }
  }
  const q = new THREE.Mesh(mergeGeometries(g), solid); q.castShadow = q.receiveShadow = true; o.push(q); return o;
}
