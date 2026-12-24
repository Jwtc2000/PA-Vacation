/** The lettering of Port Angeles street-name signs. tools/pa/make_signs.py stands the posts (the `nameplate` prop, whose two green blades cross at right angles) and
 *  lists in names.json what each one says. This draws every name once into one texture, and lays all of them on the blades as one mesh. */
import * as THREE from 'three';
import { REGION } from '../../core/region';
import { platesOf } from './roadsigns';
import type { Prop } from '../../world/world';

/** at: x, z, turn, the name along the blade, the name across it, for each post. */
export interface NameData { names: string[]; at: number[] }
/** Middle of each blade above the ground and half its size, as the prop in src/world/props.ts has them; how far off its face the lettering lies. */
export const BLADE = { y: [2.72, 2.925], w: .46, h: .09, off: .0085 }, FAR = 108;
const CW = 384, CH = 72, COLS = 5;

/** Four corners for each of the four faces of each post. */
export function faces(d: NameData, ground: (x: number, z: number) => number) {
  const n = d.at.length / 5, pos = new Float32Array(n * 48), nor = new Float32Array(n * 48), name = new Uint16Array(n * 4); let o = 0;
  for (let i = 0; i < n; i++) {
    const [x, z, r, a, b] = d.at.slice(i * 5, i * 5 + 5), y = ground(x, z);
    for (let f = 0; f < 4; f++) { // the reader of a face sees its right-hand end along (rx, rz)
      const t = r + (f >> 1 ? Math.PI / 2 : 0) + (f & 1 ? Math.PI : 0), nx = Math.sin(t), nz = Math.cos(t), rx = nz, rz = -nx; name[i * 4 + f] = f >> 1 ? b : a;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.set([x + rx * u * BLADE.w + nx * BLADE.off, y + BLADE.y[f >> 1] + v * BLADE.h, z + rz * u * BLADE.w + nz * BLADE.off], o); nor.set([nx, 0, nz], o); o += 3; }
    }
  }
  return { pos, nor, name };
}
let mesh: THREE.Mesh | undefined, data: NameData | undefined, home: Float32Array;
/** A sign that a car knocks down takes its lettering with it; the lettering comes back with the sign. */
export function letters(p: Prop, gone: boolean) {
  platesOf(p, gone);
  if (p.n !== 'nameplate' || !mesh || !data) return; const a = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < data.at.length; i += 5) if (Math.abs(data.at[i] - p.x) < .05 && Math.abs(data.at[i + 1] - p.z) < .05) { const k = i / 5 * 48; if (gone) (a.array as Float32Array).fill(0, k, k + 48); else (a.array as Float32Array).set(home.subarray(k, k + 48), k); a.needsUpdate = true; }
}
export async function lettering(scene: THREE.Object3D, ground: (x: number, z: number) => number) {
  if (REGION.id !== 'pa') return; const r = await fetch(REGION.data + 'names.json'); if (!r.ok) throw new Error('Missing game data: names.json'); data = await r.json() as NameData;
  const rows = Math.ceil(data.names.length / COLS), can = document.createElement('canvas'); can.width = CW * COLS; can.height = CH * rows; const c = can.getContext('2d')!; c.fillStyle = '#0d5c38'; c.fillRect(0, 0, can.width, can.height); c.fillStyle = '#f4f6f2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 54px Overpass, "Highway Gothic", "Arial Narrow", Arial, sans-serif';
  data.names.forEach((t, i) => c.fillText(t, (i % COLS + .5) * CW, ((i / COLS | 0) + .54) * CH, CW * .93));
  const { pos, nor, name } = faces(data, ground), uv = new Float32Array(name.length * 8), ix = new Uint32Array(name.length * 6); home = pos.slice();
  name.forEach((k, i) => { const u = k % COLS / COLS, v = 1 - (k / COLS | 0) / rows, U = u + 1 / COLS, V = v - 1 / rows; uv.set([u, V, U, V, U, v, u, v], i * 8); ix.set([0, 1, 2, 0, 2, 3].map(q => q + i * 4), i * 6); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  const t = new THREE.CanvasTexture(can); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: '#fff', emissiveMap: t, emissiveIntensity: .05 /* reflective sheeting stays readable in the dark */ });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nif(distance(cameraPosition.xz,position.xz)>${FAR}.)transformed=vec3(0.);/* gone before its post is */`); };
  mesh = new THREE.Mesh(g, m); mesh.name = 'street names'; mesh.frustumCulled = false; mesh.receiveShadow = true; scene.add(mesh);
}
