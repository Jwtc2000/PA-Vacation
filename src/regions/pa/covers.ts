/** Manhole lids and storm drain grates in the streets of Port Angeles, where the city or street photos have them (public/data-pa/covers.json, made by tools/pa/make_covers.py).
 *  All of them are one mesh of flat squares that lie on the road, with one small texture drawn here. No maker's name or city mark is on them. */
import * as THREE from 'three';
import { REGION } from '../../core/region';
import { U } from '../../world/materials';
import { dust } from './snow';

/** Half the width and half the length along the street, in metres: a lid with its ring, a square grate with its frame, a round grate. */
export const HALF = [[.4, .4], [.27, .42], [.38, .38]] as const, FAR = 75;
const UPON = .02;
/** Four corners for each cover: x, z, turn, kind (0 a lid, 1 a square grate, 2 a round one). */
export function squares(d: number[], ground: (x: number, z: number) => number) {
  const n = d.length / 4, pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), uv = new Float32Array(n * 8), ix = new Uint32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const [x, z, r, k] = d.slice(i * 4, i * 4 + 4), s = Math.sin(r), c = Math.cos(r), [w, l] = HALF[k], e = .6, nx = ground(x - e, z) - ground(x + e, z), nz = ground(x, z - e) - ground(x, z + e), m = Math.hypot(nx, 2 * e, nz);
    [[-1, -1], [-1, 1], [1, 1], [1, -1]].forEach(([a, b], j) => { const X = x + c * a * w + s * b * l, Z = z - s * a * w + c * b * l; pos.set([X, ground(X, Z) + UPON, Z], (i * 4 + j) * 3); nor.set([nx / m, 2 * e / m, nz / m], (i * 4 + j) * 3); uv.set([(k + (a + 1) / 2) / 3, (b + 1) / 2], (i * 4 + j) * 2); });
    ix.set([0, 1, 2, 0, 2, 3].map(q => q + i * 4), i * 6);
  }
  return { pos, nor, uv, ix };
}
function paint() {
  const N = 256, can = document.createElement('canvas'); can.width = N * 3; can.height = N; const c = can.getContext('2d')!, disc = (r: number, s: string) => { c.fillStyle = s; c.beginPath(); c.arc(N / 2, N / 2, r, 0, 7); c.fill(); };
  disc(126, '#2b2a29'); disc(112, '#55514c'); disc(105, '#1d1c1b'); disc(101, '#4b4641'); c.save(); c.beginPath(); c.arc(N / 2, N / 2, 90, 0, 7); c.clip(); c.fillStyle = '#37332f'; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (i + j & 1) c.fillRect(37 + i * 15.5, 37 + j * 15.5, 13, 13); c.restore(); for (const x of [58, 198]) { c.fillStyle = '#121110'; c.fillRect(x - 7, N / 2 - 4, 14, 8); }
  c.fillStyle = '#35322f'; c.fillRect(N, 0, N, N); c.fillStyle = '#5b5650'; c.fillRect(N + 14, 10, N - 28, N - 20); c.fillStyle = '#0b0b0b'; for (let j = 0; j < 9; j++) for (const x of [N + 32, N + 134]) c.fillRect(x, 22 + j * 24.2, 90, 14);
  c.save(); c.translate(N * 2, 0); disc(126, '#2f2c2a'); disc(120, '#5f5a53'); disc(106, '#6a645c'); c.beginPath(); c.arc(N / 2, N / 2, 101, 0, 7); c.clip(); c.fillStyle = '#0a0a0a'; for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) c.fillRect(30 + i * 51, 32 + j * 25, 42, 15); c.restore();
  return can;
}
export async function covers(scene: THREE.Object3D, ground: (x: number, z: number) => number) {
  if (REGION.id !== 'pa') return; const r = await fetch(REGION.data + 'covers.json'); if (!r.ok) throw new Error('Missing game data: covers.json'); const q = squares(await r.json(), ground), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(q.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(q.uv, 2)); g.setIndex(new THREE.BufferAttribute(q.ix, 1));
  const t = new THREE.CanvasTexture(paint()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .62, metalness: .25, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  m.onBeforeCompile = s => { dust(s, U.uSnow, .55, .5, .8); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nif(distance(cameraPosition.xz,position.xz)>${FAR}.)transformed=vec3(0.);`); };
  const mesh = new THREE.Mesh(g, m); mesh.name = 'covers'; mesh.frustumCulled = false; mesh.receiveShadow = true; scene.add(mesh);
}
