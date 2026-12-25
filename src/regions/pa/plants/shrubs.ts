/** The low plants of beds, hedges and woodland floors: salal, Oregon grape, snowberry, red-flowering currant and sword fern, all native here. In metres, about 1 m high, foot on the ground.
 *  The list keeps the order of the pools in src/world/world.ts: 0 is also what a hedge is made of, 4 is the fern of the woods. */
import * as THREE from 'three';
import { Rng } from '../../../world/types';
import { season } from '../seasons';
import { cloth } from '../thicket';
import { currantPic, frondPic, grapePic, salalPic, snowberryPic } from './leaves';

const V = THREE.Vector3; type Part = { g: THREE.BufferGeometry; m: THREE.MeshStandardMaterial };
const geo = (p: number[], n: number[], u: number[], ix: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
/** A bush: cards of leaves over a dome `r` wide and `h` high. `loose` lets them stray, `foot` is how far off the ground the leaves begin. */
export function bushel(seed: number, r: number, h: number, cards: number, size: number, loose: number, foot: number): THREE.BufferGeometry {
  const R = new Rng(seed), p: number[] = [], n: number[] = [], u: number[] = [], ix: number[] = [];
  for (let i = 0; i < cards; i++) {
    const t = (i + .5) / cards, y = 1 - t, a = i * 2.39996 + R.r(-.3, .3), q = Math.sqrt(1 - y * y), k = (i % 4 ? 1 : .55) * (1 + R.r(-loose, loose)), d = new V(Math.sin(a) * q, y, Math.cos(a) * q), c = new V(d.x * r * k, foot * h + (h - foot * h) * d.y * k * .86, d.z * r * k), s = size * R.r(.75, 1.2) / 2;
    const f = d.clone().lerp(new V(R.r(-1, 1), R.r(0, 1), R.r(-1, 1)), .42).normalize(), x = new V().crossVectors(f, new V(R.r(-1, 1), R.r(-.3, .3), R.r(-1, 1))).normalize(), z = new V().crossVectors(f, x), o = p.length / 3, m = d.clone().lerp(new V(0, 1, 0), .35).normalize();
    for (const [e, g] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(c.x + (x.x * e + z.x * g) * s, Math.max(-.04, c.y + (x.y * e + z.y * g) * s), c.z + (x.z * e + z.z * g) * s); n.push(m.x, m.y, m.z); u.push(e / 2 + .5, g / 2 + .5); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
  } return geo(p, n, u, ix);
}
/** Fronds that rise from one crown and arch over, each a strip of four pieces. */
export function fern(seed = 9, fronds = 17): THREE.BufferGeometry {
  const R = new Rng(seed), p: number[] = [], n: number[] = [], u: number[] = [], ix: number[] = [], M = 4;
  for (let i = 0; i < fronds; i++) {
    const a = i * 2.39996 + R.r(-.2, .2), young = i / fronds, l = R.r(.8, 1.12) * (1 - young * .2), w = l * .15, dx = Math.sin(a), dz = Math.cos(a), k0 = p.length / 3; let x = .03, y = -.03, tilt = .38 + (1 - young) * .5 + R.r(-.1, .1);
    for (let j = 0; j <= M; j++) { for (const e of [-1, 1]) { p.push(dx * x + dz * e * w, y - Math.abs(e) * .015, dz * x - dx * e * w); const m = new V(dx * -Math.cos(tilt) * .5, 1, dz * -Math.cos(tilt) * .5).add(new V(dz * e * .3, 0, -dx * e * .3)).normalize(); n.push(m.x, m.y, m.z); u.push(e / 2 + .5, j / M); } x += Math.sin(tilt) * l / M; y += Math.cos(tilt) * l / M; tilt += .3 + (1 - young) * .16; }
    for (let j = 0; j < M; j++) { const q = k0 + j * 2; ix.push(q, q + 1, q + 3, q, q + 3, q + 2); }
  } return geo(p, n, u, ix);
}
export const shrubs = (s = season()): { parts: Part[] }[] => [
  { g: bushel(3, .52, .98, 46, .5, .12, .1), t: salalPic() }, { g: bushel(5, .5, .95, 34, .56, .2, .16), t: grapePic(s === 'spring') }, { g: bushel(8, .6, 1.02, 44, .46, .18, .16), t: snowberryPic(s === 'winter' || s === 'autumn') }, { g: bushel(13, .58, 1.18, 42, .5, .18, .2), t: currantPic(s === 'spring') }, { g: fern(), t: frondPic() },
].map(({ g, t }) => ({ parts: [{ g, m: cloth(t, '#ffffff', .42, .75) }] }));
