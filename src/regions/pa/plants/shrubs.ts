/** The low plants of beds, hedges and woodland floors: salal, Oregon grape, snowberry, red-flowering currant and sword fern, all native here. In metres, about 1 m high, foot on the ground.
 *  The list keeps the order of the pools in src/world/world.ts: 0 is also what a hedge is made of, 4 is the fern of the woods. */
import * as THREE from 'three';
import { Rng } from '../../../world/types';
import { season, twigTex } from '../seasons';
import { cloth, fan } from '../thicket';
import { currantPic, frondPic, grapePic, palePic, salalPic, snowberryPic } from './leaves';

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
/** A bush of a front yard, from the street photos (`bu` in a chunk): x, z, height, width, the way it runs, its shape (BUSH), the colour of its leaves, and 1 where it stands bare in winter. */
export type Bush = [number, number, number, number, number, number, string, 1?];
/** Its shapes: as it grew, clipped round, a slim cone, a tuft of long blades, a piece of a clipped hedge, a wide cone, and bare twigs, which take the place of the others in winter. */
export const BUSH = { grown: 0, round: 1, slim: 2, tuft: 3, hedge: 4, cone: 5, twigs: 6 } as const;
/** Cards of leaves over any skin. `skin` gives a place and the way it faces, for two numbers from 0 to 1. */
function leafy(seed: number, cards: number, size: number, loose: number, skin: (a: number, b: number) => [number, number, number, number, number, number]): THREE.BufferGeometry {
  const R = new Rng(seed), p: number[] = [], n: number[] = [], u: number[] = [], ix: number[] = [];
  for (let i = 0; i < cards; i++) {
    const [px, py, pz, nx, ny, nz] = skin((i + .5) / cards, (i * .618034 + R.r(-.03, .03) + 1) % 1), d = new V(nx, ny, nz), s = size * R.r(.75, 1.2) / 2, o = p.length / 3, c = new V(px, py, pz).addScaledVector(d, -s * .45 + R.r(-loose, loose));
    const f = d.clone().lerp(new V(R.r(-1, 1), R.r(-.2, 1), R.r(-1, 1)), .3).normalize(), x = new V().crossVectors(f, new V(R.r(-1, 1), R.r(-.3, .3), R.r(-1, 1))).normalize(), z = new V().crossVectors(f, x), m = d.lerp(new V(0, 1, 0), .22).normalize();
    for (const [e, g] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(c.x + (x.x * e + z.x * g) * s, Math.max(-.04, c.y + (x.y * e + z.y * g) * s), c.z + (x.z * e + z.z * g) * s); n.push(m.x, m.y, m.z); u.push(e / 2 + .5, g / 2 + .5); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
  } return geo(p, n, u, ix);
}
/** A round bush that is widest a third of the way up and comes in a little at its foot. `full` 2 is a ball, more is squarer. */
const ball = (seed: number, r: number, cards: number, size: number, loose: number, full: number) => leafy(seed, cards, size, loose, (a, b) => {
  const y = 1 - Math.min(1, a * 1.08) ** .8, u = y > .36 ? (y - .36) / .64 : (.36 - y) / .36 * .55, q = r * (1 - u ** full) ** (1 / full), t = b * Math.PI * 2, up = y > .36 ? u ** (full - 1) : -.25 * u, k = Math.hypot(1 - u * .7, up); return [Math.sin(t) * q, y * .98, Math.cos(t) * q, Math.sin(t) * (1 - u * .7) / k, up / k, Math.cos(t) * (1 - u * .7) / k]; });
/** An evergreen clipped or grown to a point: `r` wide at its foot, a little over it at its waist. */
const cone = (seed: number, r: number, cards: number, size: number) => leafy(seed, cards, size, .012, (a, b) => { const y = 1 - Math.sqrt(1 - a) /* more leaves where it is wide */, q = r * Math.min(1, .82 + y * 1.6) * (1 - y ** 1.7), t = b * Math.PI * 2, k = Math.hypot(1, r); return [Math.sin(t) * q, y * .97, Math.cos(t) * q, Math.sin(t) / k, r / k, Math.cos(t) / k]; });
/** A piece of a clipped hedge, one unit long along x and high, .8 deep, open at its ends where the next piece goes on. */
const HD = .4, slab = () => leafy(33, 176, .33, .015, (a, b) => { const t = a * (2 + HD * 2 + .5) - .25; if (t < 0) return [-.46, (b * 7 % 1) * .95, (b - .5) * .7, -1, .1, 0]; if (t > 2 + HD * 2) return [.46, (b * 7 % 1) * .95, (b - .5) * .7, 1, .1, 0]; if (t < 1) return [b - .5, t * .98, HD, 0, .1, 1]; if (t < 1 + HD * 2) return [b - .5, 1, HD - (t - 1), 0, 1, 0]; return [b - .5, (2 + HD * 2 - t) * .98, -HD, 0, .1, -1]; });
/** Long narrow blades that rise from one root and bend over: ornamental grass, flax and yucca. */
function tuft(): THREE.BufferGeometry {
  const R = new Rng(41), p: number[] = [], n: number[] = [], u: number[] = [], ix: number[] = [], M = 4;
  for (let i = 0; i < 64; i++) {
    const a = i * 2.39996 + R.r(-.3, .3), old = i / 64, l = R.r(.85, 1.15), w = R.r(.014, .024), dx = Math.sin(a), dz = Math.cos(a), k0 = p.length / 3; let x = R.r(.01, .09), y = -.03, tilt = .06 + old * .55 + R.r(-.06, .06);
    for (let j = 0; j <= M; j++) { const q = w * (j < M ? 1 : .15); for (const e of [-1, 1]) { p.push(dx * x + dz * e * q, Math.max(-.03, y), dz * x - dx * e * q); const m = new V(dx * .5, 1, dz * .5).normalize(); n.push(m.x, m.y, m.z); u.push(e / 2 + .5, j / M); } x += Math.sin(tilt) * l / M; y += Math.cos(tilt) * l / M; tilt += .12 + old * .34; }
    for (let j = 0; j < M; j++) { const q = k0 + j * 2; ix.push(q, q + 1, q + 3, q, q + 3, q + 2); }
  } return geo(p, n, u, ix);
}
/** One for each of BUSH, with leaves that take the colour of each bush. */
export const yardBushes = (): { g: THREE.BufferGeometry; m: THREE.MeshStandardMaterial }[] => {
  const pic = palePic(), m = cloth(pic, '#ffffff', .42, .8), even = cloth(pic, '#ffffff', .42, .8, .72), blade = new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: .85, envMapIntensity: .6 });
  return [...[ball(21, .5, 120, .37, .075, 2), ball(27, .5, 128, .32, .012, 2.6), cone(29, .2, 104, .2), tuft(), slab(), cone(31, .34, 96, .27)].map((g, i) => ({ g, m: i === BUSH.tuft ? blade : i === BUSH.hedge ? even : m })), { g: fan().scale(.62, 1, .62), m: cloth(twigTex(), '#ffffff', .3, .4) }];
};
/** How much brighter leaves and blades are painted than their photo colour, for the grey of the leaf picture. */
const GAIN = 3.1, BLADE = 1.25, TWIG = '#8a7c6d';
/** What makes up the bushes of a chunk that have shape `t`: x, foot, z, turn, size, colour, as the pools of src/world/kit.ts take them. A wide one is several side by side, a high hedge more than one on top of each other. */
export function planted(bu: Bush[] | undefined, t: number, at: (x: number, z: number) => number, leafless = season() === 'winter'): number[] {
  const o: number[] = [], c = new THREE.Color(), H = BUSH.hedge; for (const [x, z, h, w, a, shape, hue, falls] of bu ?? []) {
    const k = falls && leafless ? BUSH.twigs : shape; if (k !== t) continue; const wide = k === BUSH.slim ? .42 : k === BUSH.cone ? .7 : k === BUSH.tuft ? 1.3 : 1, up = k === H ? Math.max(1, Math.round(h / 1.35)) : k > 1 ? 1 : Math.max(1, Math.round(h / Math.min(h, w * 1.3) * .9)), s = k === H ? h / up : k > 1 ? h : Math.min(h, w * 1.3);
    const n = Math.max(1, k === H ? Math.ceil(w / s - .15) : Math.round(w / (s * wide) * .95)), long = k === H ? s : s * wide, gap = n > 1 ? (w - long) / (n - 1) : 0, lift = up > 1 ? (h - s) / (up - 1) : 0; if (k === BUSH.twigs) c.set(TWIG); else c.set(hue).multiplyScalar(k === BUSH.tuft ? BLADE : GAIN);
    for (let i = 0; i < n; i++) for (let j = 0; j < up; j++) {
      const d = (i - (n - 1) / 2) * gap, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, r = (((x * 7 + z * 3 + i * 2 + j) % 6.28) + 6.28) % 6.28, v = k === H ? 1 : .95 + r * .016, q = k || n < 2 ? 1 : .86 + r * .035; // those side by side are not all alike
      o.push(X, at(X, Z) - .04 + j * lift, Z, k === H ? -a + ((i + j) % 2 ? Math.PI : 0) : r, s * q, c.r * v, c.g * v, c.b * v);
    }
  } return o;
}
