/** The open shelter in West End Park on Marine Drive: one sloping roof, high toward the street and low toward the trees, on four blue steel posts. Dark timber underneath, a grey-blue skin on top.
 *  Measured from street photos of 2026 (Mapillary contributors, CC BY-SA 4.0) and the map's outline; the roof's high edge is the top that the 2017 lidar gives. */
import type * as THREE from 'three';
import type { V3 } from '../../../world/geo';
import type { Terrain } from '../../../world/types';
import { mat, Site } from './build';
import { LOTS } from './lots';

/** The roof: half its width, its street edge and tree edge along z, and how high its top is there. */
export const ROOF = { half: 6.4, front: 5, back: -5, high: 5.5, low: 3 };
const PLANK = ['#4a2f20', '#54361f', '#3f281c'], BEAM = '#3a2a20', BLUE = '#2c5687', EDGE = '#22405f', CONC = '#87837a', POSTS: [number, number][] = [[-4.1, 2.5], [4.1, 2.5], [-4.1, -2.7], [4.1, -2.7]];
/** The top of the roof over a place that far toward the street. */
export const over = (z: number) => ROOF.low + (ROOF.high - ROOF.low) * (z - ROOF.back) / (ROOF.front - ROOF.back);

export function pavilion(T: { at(x: number, z: number): number }) {
  const s = new Site(LOTS.pavilion, T), { half: w, front: f, back: b } = ROOF, tilt = Math.atan2(ROOF.high - ROOF.low, f - b), L = Math.hypot(ROOF.high - ROOF.low, f - b), z0 = (f + b) / 2;
  s.slope(mat('stucco'), [104, 124, 141], [[-w, over(f), f], [w, over(f), f], [w, over(b), b], [-w, over(b), b]]);
  // boards, joists across, and the two deep beams that lie on the posts; every joist sticks out a little past the last one's end, as in the photos
  const at = (z: number, d: number): V3 => [0, over(z) - d, z], N = 34; for (let i = 0; i < N; i++) { const z = b + (f - b) * (i + .5) / N; s.k.box(2 * w - .06, .035, L / N - .012, { p: at(z, .09), r: [-tilt, 0, 0], c: PLANK[i * 7 % 3], g: .85 }); }
  for (let i = 0; i < 9; i++) { const z = b + .25 + (f - b - .5) * i / 8; s.k.box(2 * w - .2, .26, .09, { p: at(z, .24), r: [-tilt, 0, 0], c: BEAM, g: .88 }); }
  for (const x of [-4.1, 4.1]) s.k.box(.18, .5, L - 1, { p: [x, over(z0) - .62, z0], r: [-tilt, 0, 0], c: '#33251d', g: .88 });
  // the blue metal edge
  for (const x of [-w, w]) s.k.box(.06, .2, L + .04, { p: [x, over(z0) - .07, z0], r: [-tilt, 0, 0], c: EDGE, g: .5, m: .3 }); for (const z of [f, b]) s.k.box(2 * w + .06, .2, .06, { p: [0, over(z) - .07, z], c: EDGE, g: .5, m: .3 });
  for (const [x, z] of POSTS) { const g = s.at(x, z), h = over(z) - .8; s.st(x, g + .3, z, .26, h - g - .3, .1, BLUE, .5, { m: .3 }); s.st(x, g + .3, z, .1, h - g - .3, .26, BLUE, .5, { m: .3 }); for (const e of [-1, 1]) s.st(x, g + .3, z + e * .12, .26, h - g - .3, .025, '#336297', .5, { m: .3 }); s.st(x, h, z, .34, .14, .5, BLUE, .5, { m: .3 }); s.k.cyl(.3, .4, .6, { p: [x, g + .08, z], c: CONC, g: .95 }, 4); s.hit(x, g, z, .5, h - g + .3, .5); }
  // two floodlights under the high edge and a round camera at the street corner
  for (const x of [-1.8, 2.6]) { s.k.box(.6, .1, .34, { p: [x, over(3.4) - .5, 3.4], r: [-.5, 0, 0], c: '#8c9294', m: .4, g: .5 }); s.k.box(.5, .02, .26, { p: [x, over(3.4) - .555, 3.43], r: [-.5, 0, 0], c: '#fff0d2', e: 5, g: .4 }); } s.k.cyl(.13, .13, .16, { p: [w - .15, over(f) - .5, f - .15], c: '#c9ccca', g: .5 }, 12); s.k.sph(.12, { p: [w - .15, over(f) - .6, f - .15], c: '#24282b', g: .2 }, 10);
  // the seat wall along the trees runs on behind the shelter, and long concrete seats stand between the posts
  const seat = (x: number, z: number, l: number, d: number, h: number) => { const g = Math.min(s.at(x - l / 2, z), s.at(x + l / 2, z)); s.st(x, g - .3, z, l, h + .3, d, CONC, .95); s.st(x, g + h, z, l + .06, .07, d + .06, '#969288', .95); s.hit(x, g, z, l, h + .07, d); };
  seat(0, -1.35, 12.8, .4, .5); for (const [x, z, l] of [[-1.2, 1.2, 2.3], [2.4, 1.3, 2.3], [5.6, 2.7, 2.2], [-5.4, 1, 1.9]] as const) seat(x, z, l, .5, .44);
  return s;
}
export const buildPavilion = (T: Terrain, arch: THREE.Material) => pavilion(T).finish('Open shelter in West End Park', arch, 9);
