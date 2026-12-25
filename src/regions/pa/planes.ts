/** What stands on Port Angeles' airfields apart from the runway lights of airfield.ts: small planes, slope lights, approach lights, the beacon and the white markers of a grass strip
 *  (tools/pa/make_airports.py says where). Common shapes without anyone's name, number or badge. Models in metres, base at y = 0, nose toward +z. */
import { BufferAttribute, BufferGeometry } from 'three';
import type { Kit } from '../../world/kit';

/** One rib of a body: how far along, height of its middle, half its width, half its height. */
type Rib = [number, number, number, number];
const GLASS = '#1d282f', RUB = { c: '#17181a', g: .9 }, METAL = { c: '#8d9396', m: .7, g: .4 }, N = 16;
/** A body drawn through its ribs, nose first. `skin` picks the colour from how far along a patch is and how far up its side (-1 to 1). */
export function hull(k: Kit, ribs: Rib[], cuts: number[], skin: (z: number, up: number) => string) {
  const by: Record<string, number[]> = {}, ring = (z: number) => { let i = 0; while (i < ribs.length - 2 && ribs[i + 1][0] > z) i++; const a = ribs[i], b = ribs[i + 1], t = (a[0] - z) / (a[0] - b[0]), m = (n: number) => a[n] + (b[n] - a[n]) * t, sq = (v: number) => Math.sign(v) * Math.abs(v) ** .75; return Array.from({ length: N + 1 }, (_, j) => { const w = (j + .5) / N * Math.PI * 2, u = sq(Math.sin(w)); return [sq(Math.cos(w)) * m(2), m(1) + u * m(3), z, u]; }); };
  const all = [...new Set([...ribs.map(r => r[0]), ...cuts])].sort((a, b) => b - a), R = all.map(ring);
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < N; j++) { const a = R[i][j], b = R[i][j + 1], c = R[i + 1][j + 1], d = R[i + 1][j]; for (const v of [a, c, b, a, d, c]) (by[skin((all[i] + all[i + 1]) / 2, (a[3] + b[3]) / 2)] ??= []).push(v[0], v[1], v[2]); }
  for (const [c, v] of Object.entries(by)) { const f = new BufferGeometry(); f.setAttribute('position', new BufferAttribute(new Float32Array(v), 3)); f.computeVertexNormals(); k.add(f, { c, g: c === GLASS ? .1 : .35, m: c === GLASS ? .3 : 0 }); }
}
/** A flat wing or tailplane: half span, chord at the root and at the tip, where its front edge starts, and height. */
function wing(k: Kit, half: number, root: number, tip: number, z: number, y: number, thick: number, c: string, end = c) {
  for (const e of [-1, 1]) { // seen from above, cut in two so the tip can carry its own colour
    const at = (s: number) => root + (tip - root) * s, bits: [number, number, string][] = [[0, .84, c], [.84, 1, end]];
    for (const [s0, s1, col] of bits) { const q: [number, number][] = [[e * half * s0, -(z - (root - at(s0)) * .3)], [e * half * s1, -(z - (root - at(s1)) * .3)], [e * half * s1, -(z - (root - at(s1)) * .3 - at(s1))], [e * half * s0, -(z - (root - at(s0)) * .3 - at(s0))]]; k.ext(q, thick, { p: [0, y - thick / 2, 0], r: [-Math.PI / 2, 0, 0], c: col, g: .35 }); }
  }
}
const wheel = (k: Kit, x: number, z: number, r: number, spat?: string) => { k.cyl(r, r, .14, { p: [x, r, z], r: [0, 0, Math.PI / 2], ...RUB }, 14); if (spat) k.rbox(.2, r * 1.5, r * 3, .08, { p: [x, r * 1.35, z], c: spat, g: .35 }); };
const fin = (k: Kit, z: number, y: number, h: number, c: string) => k.ext([[z + .35, y], [z - .75, y], [z - 1.05, y + h], [z - .45, y + h]], .1, { p: [.05, 0, 0], r: [0, -Math.PI / 2, 0], c, g: .35 });
const prop = (k: Kit, x: number, y: number, z: number, r: number, blades: number, c: string) => { k.lathe([[.15, 0], [.13, .14], [.06, .27], [0, .3]], { p: [x, y, z], r: [Math.PI / 2, 0, 0], c, g: .3 }, 12); for (let i = 0; i < blades; i++) { const a = .5 + i * Math.PI * 2 / blades; k.box(.13, r, .03, { p: [x - Math.sin(a) * r / 2, y + Math.cos(a) * r / 2, z + .06], r: [0, 0, a], c: '#26282a', g: .5 }); } };

/** A four-seater with its wing on top, held by struts. */
function highWing(k: Kit, base: string, stripe: string, still = true) {
  hull(k, [[2.55, 1.25, .3, .3], [2.2, 1.25, .48, .42], [1.15, 1.3, .54, .5], [.55, 1.5, .56, .72], [-.95, 1.52, .55, .68], [-2, 1.5, .36, .42], [-5.1, 1.62, .1, .16]], [1.05, .5, .35, -.35, -.45, -1.2, -1.7, -3.4],
    (z, u) => u > .35 && u < .93 && z < 1 && z > -1.7 && !(z < .5 && z > .35) && !(z < -.35 && z > -.45) ? GLASS : u > -.3 && u < .12 ? stripe : base);
  wing(k, 5.5, 1.63, 1.1, 1.05, 2.28, .16, base, stripe); wing(k, 1.75, 1.05, .75, -4.15, 1.62, .07, base); fin(k, -4.2, 1.65, 1.15, stripe); if (still) prop(k, 0, 1.25, 2.55, .95, 2, stripe);
  for (const e of [-1, 1]) { k.cyl(.035, .035, 2.35, { p: [e * 1.55, 1.6, .25], r: [0, 0, -e * 1.02], c: base, g: .4 }, 8); k.cyl(.03, .04, 1.1, { p: [e * .82, .62, -.35], r: [0, 0, e * .75], ...METAL }, 8); wheel(k, e * 1.25, -.35, .22, base); }
  k.cyl(.035, .035, .7, { p: [0, .6, 1.75], ...METAL }, 8); wheel(k, 0, 1.75, .18, base);
}
/** A four-seater with its wing below. */
function lowWing(k: Kit, still = true) {
  const base = '#ece9e0', stripe = '#1f3d63';
  hull(k, [[2.5, 1.12, .3, .28], [2.1, 1.12, .5, .42], [.9, 1.15, .56, .5], [.2, 1.35, .57, .7], [-1, 1.36, .54, .68], [-2, 1.26, .36, .46], [-4.6, 1.35, .09, .15]], [.8, -.25, -.35, -1.3, -1.6, -3.2], (z, u) => u > .3 && u < .94 && z < .85 && z > -1.6 && !(z < -.25 && z > -.35) ? GLASS : u > -.25 && u < .1 ? stripe : base);
  wing(k, 4.9, 1.75, 1.15, 1, .78, .17, base, stripe); wing(k, 1.7, .85, .7, -3.8, 1.36, .07, base); fin(k, -3.75, 1.4, 1.1, stripe); if (still) prop(k, 0, 1.12, 2.5, .92, 2, stripe);
  for (const e of [-1, 1]) { k.cyl(.04, .04, .5, { p: [e * 1.5, .5, 0], ...METAL }, 8); wheel(k, e * 1.5, 0, .21, base); } k.cyl(.035, .035, .6, { p: [0, .5, 1.7], ...METAL }, 8); wheel(k, 0, 1.7, .18, base);
}
/** The same planes for players to fly (planes/): the body without its propeller, and the propeller around its own middle, which stands at HUB. */
export const flyer = (k: Kit, id: 'redtail' | 'bluetail' | 'lowwing') => id === 'lowwing' ? lowWing(k, false) : id === 'redtail' ? highWing(k, '#efede6', '#a8322a', false) : highWing(k, '#e7dfc8', '#2d5a86', false);
export const airscrew = (k: Kit, id: 'redtail' | 'bluetail' | 'lowwing') => prop(k, 0, 0, 0, id === 'lowwing' ? .92 : .95, 2, { redtail: '#a8322a', bluetail: '#2d5a86', lowwing: '#1f3d63' }[id]);
export const HUB = { redtail: [0, 1.25, 2.55], bluetail: [0, 1.25, 2.55], lowwing: [0, 1.12, 2.5] } as Record<string, [number, number, number]>;
/** A single-engine turboprop that carries freight: tall, long, with a pod under its belly. */
function freight(k: Kit) {
  const base = '#e8e8e4', stripe = '#2f6b62';
  hull(k, [[4.4, 1.85, .28, .3], [3.9, 1.85, .5, .5], [2.6, 1.95, .7, .68], [1.8, 2.15, .8, .92], [-2.6, 2.17, .8, .9], [-4, 2.35, .55, .62], [-7.2, 2.65, .14, .22]], [2.5, 1.5, 1.35, .6, .45, -.3, -.45, -1.2], (z, u) => u > .3 && u < .9 && (z < 2.5 && z > 1.5 || z < 1.35 && z > .6) ? GLASS : u > -.2 && u < .15 ? stripe : base);
  k.rbox(1.1, .5, 5, .2, { p: [0, 1.1, -.2], c: base, g: .35 }); wing(k, 7.9, 1.98, 1.22, 1.5, 3.13, .2, base, stripe); wing(k, 3.1, 1.3, .9, -5.9, 2.75, .09, base); fin(k, -5.95, 2.75, 1.75, stripe); prop(k, 0, 1.85, 4.4, 1.3, 3, '#c9cccb');
  for (const e of [-1, 1]) { k.cyl(.05, .05, 3.35, { p: [e * 2.2, 2.2, .5], r: [0, 0, -e * 1.02], c: base, g: .4 }, 8); k.cyl(.06, .08, 1.3, { p: [e * 1.2, .95, -.7], r: [0, 0, e * .8], ...METAL }, 8); wheel(k, e * 1.7, -.7, .36); k.cyl(.09, .09, .5, { p: [e * .5, 1.55, 3.6], r: [Math.PI / 2, 0, 0], ...METAL }, 10); } k.cyl(.06, .06, .8, { p: [0, .9, 2.9], ...METAL }, 8); wheel(k, 0, 2.9, .3);
}

const post = (k: Kit, h: number) => k.cyl(.035, .05, h, { p: [0, h / 2, 0], c: '#d9732a', g: .7 }, 8);
/** Model by prop name: how far away it is still drawn, and how to build it. */
export const PLANES: Record<string, [number, (k: Kit) => void]> = {
  plane: [900, k => highWing(k, '#efede6', '#a8322a')], planeb: [900, k => highWing(k, '#e7dfc8', '#2d5a86')], planec: [900, k => lowWing(k)], planed: [1100, freight],
  rwyred: [700, k => { k.cyl(.05, .07, .3, { p: [0, .15, 0], c: '#c9a227', g: .7 }, 8); k.sph(.1, { p: [0, .36, 0], c: '#ff3a26', e: 8 }, 8); }],
  papi: [900, k => { for (const x of [-.45, .45]) k.cyl(.03, .03, .4, { p: [x, .2, 0], ...METAL }, 6); k.rbox(1.2, .35, .8, .05, { p: [0, .55, 0], c: '#d9732a', g: .6 }); for (const x of [-.35, 0, .35]) k.cyl(.1, .1, .03, { p: [x, .56, .41], r: [Math.PI / 2, 0, 0], c: '#fff3dc', e: 9 }, 10); }],
  approach: [900, k => { post(k, .9); k.cyl(.12, .09, .2, { p: [0, .98, .04], r: [1.3, 0, 0], c: '#c9a227', g: .6 }, 10); k.cyl(.1, .1, .03, { p: [0, 1, .15], r: [1.3, 0, 0], c: '#fff1d6', e: 9 }, 10); }],
  beacon: [1100, k => { const H = 14; for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl(.04, .07, H, { p: [x * .55, H / 2, z * .55], ...METAL }, 6); for (let i = 1; i < 10; i++) { const y = i * H / 10; for (const s of [-1, 1]) { k.box(1.1, .05, .05, { p: [0, y, s * .55], ...METAL }); k.box(.05, .05, 1.1, { p: [s * .55, y, 0], ...METAL }); } } k.box(1.7, .08, 1.7, { p: [0, H, 0], ...METAL }); k.cyl(.3, .3, .5, { p: [0, H + .35, 0], c: '#d9732a', g: .6 }); k.cyl(.33, .33, .06, { p: [0, H + .75, .3], r: [Math.PI / 2, 0, 0], c: '#f4fbff', e: 10 }); k.cyl(.33, .33, .06, { p: [0, H + .75, -.3], r: [Math.PI / 2, 0, 0], c: '#3dff8a', e: 10 }); k.cyl(.32, .32, .54, { p: [0, H + .75, 0], r: [Math.PI / 2, 0, 0], c: '#d9732a', g: .6 }); }],
  strip: [500, k => { k.ext([[-1.5, 0], [1.5, 0], [1.15, .22], [-1.15, .22]], .6, { p: [0, 0, -.3], c: '#f0efe9', g: .85 }); }],
};
/** Half sizes of the boxes that cars and people run into: a plane's body, and the masts. */
export const PLANE_BOX: Record<string, [number, number, number]> = { plane: [.6, 1.1, 3.6], planeb: [.6, 1.1, 3.6], planec: [.6, 1, 3.4], planed: [.8, 1.5, 5.6], beacon: [.65, 7, .65], papi: [.6, .36, .4], approach: [.06, .5, .06] };
