/** Skate spots made by hand in Port Angeles. The curbs, stairs and piers of the town come from the map instead (tools/skate/make_rails.py). */
import { Builder, type Built } from '../../../skate/space';

/** Where the town's own skate park lies, beside Erickson Playfield: the height of its floor, and the turn of its long side. The lidar shows old bowls in the ground here, so the park
 *  stands just above the highest of it, with a slope down all round. The place and the size of the floor are real; what stands on it is made up. */
export const ERICKSON = { x: 743, y: 34.05, z: 748.5, yaw: -.414, w: 25, l: 38, h: 2.9, run: 4.4 };
function erickson(): Built {
  const E = ERICKSON, b = new Builder('pa:erickson', E.x, E.y, E.z, E.yaw), N = Math.PI; b.mound({ id: 'floor', x: 0, z: 0, w: E.w, l: E.l, h: E.h, run: E.run, y: -E.h });
  b.quarter({ id: 'north', x: 2, z: -17, yaw: 0, w: 16, h: 1.6, r: 2, deck: 1.5 }).quarter({ id: 'south', x: 3, z: 17, yaw: N, w: 15, h: 1.8, r: 2.1, deck: 1.5 });
  b.bowl({ id: 'bowl', x: -5.4, z: 6.4, w: 9.5, l: 9, h: 1.4, r: 1.6, c: 2.4, deck: 1.4 }).bank({ id: 'bowl-way', x: -5.4, z: .8, yaw: N, w: 5, h: 1.4, run: 4, deck: .5 });
  b.funbox({ id: 'box', x: 7.2, z: 0, yaw: 0, w: 4.4, top: 3, run: 3.4, h: .8 }).rail({ id: 'kink', kind: 'rail', p: [[7.2, .45, -5.4], [7.2, 1.25, -1.5], [7.2, 1.25, 1.5], [7.2, .45, 5.4]] });
  b.box({ id: 'ledge', x: -9, z: -11, w: .8, l: 6, h: .45, edges: 'ledge' }).rail({ id: 'flat', kind: 'rail', p: [[-4, .5, -13], [-4, .5, -7]] }); for (const [x, y, z] of [[-4, .5, -13], [-4, .5, -7], [7.2, .45, -5.4], [7.2, 1.25, -1.5], [7.2, 1.25, 1.5], [7.2, .45, 5.4]] as const) b.bars.push({ p: [...b.at(x, y > 1 ? .8 : 0, z), ...b.at(x, y, z)], r: .025 });
  b.gap('box', 'Erickson Box', 250, [[5, 0, -5.4], [9.4, 1.6, -1.5]], [[5, 0, 1.5], [9.4, 1.6, 5.4]]).gap('bowl', 'Out of the Bowl', 400, [[-10.2, .8, 1.9], [-.6, 5, 10.9]], [[2, 0, -3], [11, 2, 12]]); return b.done();
}
/** Everything made by hand in town. Built when asked for, since most players never come near. */
export const SPOTS: { id: string; x: number; z: number; /** Metres round it that it takes up. */ r: number; make: () => Built }[] = [{ id: 'erickson', x: ERICKSON.x, z: ERICKSON.z, r: 32, make: erickson }];
