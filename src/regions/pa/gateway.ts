/** The gateway tower on the island where First Street, Front Street and Marine Drive meet: three steel posts, a three-sided sign between them and a lantern on top, with steel
 *  bollards around it. Shape and size are read from street photos, good to about a tenth. The island itself comes from tools/pa/make_ramps.py. */
import * as THREE from 'three';
import { Col } from '../../world/geo';
import { Kit, kitMat } from '../../world/kit';
import type { Landmark } from '../../world/landmarks';
import type { Terrain } from '../../world/types';
import { TALL } from './ramps';

export const GATE = { x: -658.2, z: -360.15, h: 8.4 }, STEEL = '#46565b', DARK = '#2b3335';
export const BOLLARDS: [number, number][] = [[-662.3, -360.3], [-660.8, -361.1], [-654.6, -361.6], [-651.9, -359.6], [-650.2, -362.7]];

export function tower() {
  const k = new Kit(), R = .7, top = 6.95, S = { c: STEEL, m: .35, g: .6 }, at = (i: number, r: number): [number, number] => [Math.sin(i * 2.0944) * r, Math.cos(i * 2.0944) * r];
  for (let i = 0; i < 3; i++) { const [x, z] = at(i, R); k.cyl(.085, .085, top + .3, { p: [x, top / 2 - .15, z], ...S }, 16); k.cyl(.15, .15, .03, { p: [x, .015, z], ...S }, 16); for (const y of [2.72, 6.3]) k.cyl(.035, .035, R, { p: [x / 2, y, z / 2], r: [0, Math.PI / 2 + i * 2.0944, Math.PI / 2], ...S }, 8); }
  k.cyl(.05, .05, 4.3, { p: [0, 4.6, 0], ...S }, 10); k.cyl(R + .14, R + .14, .1, { p: [0, top, 0], r: [0, 0, 0], ...S }, 3); k.cyl(R, .16, .34, { p: [0, top - .2, 0], ...S }, 3);
  const y = top + .05, D = { c: DARK, m: .3, g: .6 }; k.cyl(.36, .2, .16, { p: [0, y + .1, 0], ...D }, 6); k.cyl(.4, .4, .05, { p: [0, y + .2, 0], ...D }, 6); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.box(.035, .62, .035, { p: [Math.sin(a) * .32, y + .53, Math.cos(a) * .32], r: [0, a, 0], ...D }); }
  k.cyl(.27, .27, .56, { p: [0, y + .52, 0], c: '#e9ecdf', g: .25, e: 3 }, 6); k.cyl(.42, .45, .07, { p: [0, y + .86, 0], ...D }, 6); k.lathe([[.4, 0], [.36, .14], [.24, .27], [.1, .33], [.07, .4], [.03, .43], [.015, .62], [0, .62]], { p: [0, y + .89, 0], ...D }, 18); return k;
}
/** Two columns of upright letters, the smaller word to the left and a little higher. */
function lettering() {
  const c = document.createElement('canvas'); c.width = 192; c.height = 1024; const g = c.getContext('2d')!; g.fillStyle = '#d9dcda'; g.fillRect(0, 0, 192, 1024); g.fillStyle = '#23282a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 50px Georgia, "Times New Roman", serif'; [...'DOWNTOWN'].forEach((q, i) => g.fillText(q, 58, 130 + i * 48)); g.font = '700 72px Georgia, "Times New Roman", serif'; [...'PORT ANGELES'].forEach((q, i) => g.fillText(q, 124, 196 + i * 66)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** What cars and people bump into: one post over all three legs, since the gaps between them are too narrow to use, and one for each bollard. */
export const solids = (T: Pick<Terrain, 'at'>): NonNullable<Landmark['posts']> => [[GATE.x, T.at(GATE.x, GATE.z) + TALL - .3, GATE.z, 7.3, .85], ...BOLLARDS.map(([X, Z]): [number, number, number, number, number] => [X, T.at(X, Z) + TALL - .3, Z, 1.4, .15])];
export function buildGateway(T: Terrain): Landmark {
  const { x, z } = GATE, gy = T.at(x, z) + TALL, obj = new THREE.Group(), body = new THREE.Group(), col = new Col(), k = tower(); body.position.set(x, gy, z); body.rotation.y = -Math.PI / 2; obj.add(body);
  const steel = new THREE.Mesh(k.geo(), kitMat()); steel.castShadow = steel.receiveShadow = true; body.add(steel); const w = .58, h = 3.35, sign = new THREE.MeshStandardMaterial({ map: lettering(), roughness: .6 }), sg = new THREE.PlaneGeometry(w, h);
  for (let i = 0; i < 3; i++) { const a = i * 2.0944 + Math.PI / 3, m = new THREE.Mesh(sg, sign); m.position.set(Math.sin(a) * w * .2887, 4.5, Math.cos(a) * w * .2887); m.rotation.y = a; m.castShadow = m.receiveShadow = true; body.add(m); }
  const b = new Kit(); for (const [X, Z] of BOLLARDS) { const y = T.at(X, Z) + TALL; b.cyl(.15, .15, 1.1, { p: [X - x, y - gy + .5, Z - z], c: STEEL, m: .3, g: .6 }, 18); b.cyl(.13, .15, .04, { p: [X - x, y - gy + 1.07, Z - z], c: STEEL, m: .3, g: .6 }, 18); b.tor(.152, .012, { p: [X - x, y - gy + .92, Z - z], r: [Math.PI / 2, 0, 0], c: DARK }); }
  const m = new THREE.Mesh(b.geo(), steel.material); m.position.set(x, gy, z); m.castShadow = m.receiveShadow = true; obj.add(m); return { name: 'Downtown gateway', x, z, r: 6, obj, col, far: 700, posts: solids(T) };
}
