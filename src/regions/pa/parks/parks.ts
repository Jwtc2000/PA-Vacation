/** Puts the city's parks together: backstops, dugouts, nets, goals and play equipment where the lidar shows the real ones (lots.ts), and the Rayonier No. 4 in Locomotive Park. */
import * as THREE from 'three';
import { KM } from '../../../world/kit';
import type { Landmark } from '../../../world/landmarks';
import type { Terrain } from '../../../world/types';
import { canopy, court, field, Gear, goal, hoop, loco, play, rim, shade, stand, STEEL } from './gear';
import { board, footbridge, lookout, planks, tank, works } from './works';
import { BOARDS } from './ways';
import { BEDS, CAGES, COURTS, FIELDS, GOALS, HOOPS, PICKLE, ROOFS, STANDS, YARDS, type P2 } from './lots';

/** Middle and turn of the locomotive, from the lidar. */
export const LOCO: { x: number; z: number; to: P2 } = { x: -634, z: 1276, to: [.961, .276] };
/** Which parks there are and how far each reaches: everything within `r` of the middle belongs to it. */
export const PARKS: { name: string; x: number; z: number; r: number }[] = [
  { name: 'Shane Park', x: -2395, z: -625, r: 135 }, { name: 'Erickson Playfield', x: 690, z: 812, r: 62 }, { name: 'Civic Field', x: 812, z: 838, r: 115 }, { name: 'Elks Playfield', x: -1630, z: 705, r: 105 }, { name: 'Kintner Park', x: 1150, z: 520, r: 25 }, { name: 'Crown Park', x: -3150, z: -1516, r: 15 }, { name: 'Kiel Park', x: -950, z: 1010, r: 40 }, { name: 'Rains Park', x: 553, z: 1291, r: 15 },
  { name: 'Oak Street Park', x: -589, z: 265, r: 15 }, { name: 'City Pier Park', x: 98, z: -178, r: 40 }, { name: 'Willson Park', x: -1243, z: 98, r: 20 }, { name: 'Locomotive Park', x: LOCO.x, z: LOCO.z, r: 16 }, { name: 'High school courts', x: -585, z: 1915, r: 60 }, { name: 'High school field', x: 1133, z: 1983, r: 90 }, { name: 'Valley Creek Estuary', x: -520, z: -420, r: 125 }, { name: 'Webster’s Woods', x: 930, z: 1555, r: 100 }, { name: 'Peabody Creek', x: 118, z: 396, r: 32 }, { name: 'College field', x: -830, z: 2168, r: 70 }, { name: 'Lincoln Park ball fields', x: -3676, z: 243, r: 88 }, { name: 'Lincoln Park east fields', x: -3549, z: 330, r: 38 }, { name: 'Lincoln Park courts', x: -3412, z: 390, r: 30 },
];
export function gear(T: Pick<Terrain, 'at'>, i: number): Gear {
  const P = PARKS[i], G = new Gear(P.x, T.at(P.x, P.z), P.z, (x, z) => T.at(x, z)), mine = (x: number, z: number) => PARKS.findIndex(q => Math.hypot(q.x - x, q.z - z) < q.r) === i;
  for (const f of FIELDS) if (mine(...f.home)) field(G, f); for (const s of STANDS) if (mine(s.x, s.z)) stand(G, s.x, s.z, s.to, s.w, s.n); for (const s of ROOFS) if (mine(s.x, s.z)) shade(G, s.x, s.z, s.to, s.w, s.d, s.h); for (const c of [...COURTS, ...PICKLE]) if (mine(c.x, c.z)) court(G, c); for (const h of HOOPS) if (mine(h.x, h.z)) hoop(G, h.x, h.z, h.to);
  for (const g of GOALS) if (mine(g.x, g.z)) goal(G, g); for (const c of CAGES) if (mine(...c.p[1])) G.fence(c.p, c.h, STEEL, c.gate, c.h > 2 ? [1.5] : [0]); for (const y of YARDS) if (mine(y.play[0].x, y.play[0].z)) for (const q of y.play) play(G, q); for (const b of BEDS) if (mine(b[0], b[1])) rim(G, b);
  for (const b of BOARDS) if (mine(b.x, b.z)) board(G, b.x, b.z, b.to); if (P.name === 'Valley Creek Estuary') { footbridge(G); lookout(G); } if (P.name === 'Webster’s Woods') { tank(G); works(G); } if (P.name === 'Peabody Creek') planks(G);
  if (P.name === 'Locomotive Park') { loco(G, LOCO.x, LOCO.z, LOCO.to); canopy(G, LOCO.x, LOCO.z, LOCO.to); const [a, b] = LOCO.to, c = (s: number, t: number): P2 => [LOCO.x + a * s - b * t, LOCO.z + b * s + a * t]; G.fence([c(-9, -3.6), c(9, -3.6), c(9, 3.6), c(-9, 3.6), c(-9, -3.6)], 1.2, { c: '#22282a', g: .5, m: .4 }); }
  return G;
}
/** Diamond mesh, a hand wide to the repeat, drawn once. */
function link() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!; g.strokeStyle = '#a9afb0'; g.lineWidth = 5; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(k * 128, 0); g.lineTo(k * 128 + 128, 128); g.moveTo(k * 128 + 64, 0); g.lineTo(k * 128 + 192, 128); g.moveTo(k * 128 + 128, 0); g.lineTo(k * 128, 128); g.moveTo(k * 128 + 192, 0); g.lineTo(k * 128 + 64, 128); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .5, metalness: .3 });
}
export function buildParks(T: Terrain): Landmark[] {
  const wire = link(); return PARKS.map((P, i) => {
    const G = gear(T, i), obj = new THREE.Group(), body = new THREE.Mesh(G.k.geo(), KM); obj.position.set(G.x, G.y, G.z); body.castShadow = body.receiveShadow = true; obj.add(body);
    if (G.net.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.net, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G.uv, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, wire); m.receiveShadow = true; obj.add(m); }
    return { name: P.name, x: P.x, z: P.z, r: P.r, obj, col: G.col, far: P.r > 60 ? 380 : 260, posts: G.posts };
  });
}
