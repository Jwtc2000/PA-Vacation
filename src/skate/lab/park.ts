/** The skate test park: one of everything, on a floor of its own with a wall round it. Metres; x east, z south, the middle at 0, 0.
 *  West: the bowl, the hip, the spine and the dock. Middle: rails, boxes and walls to ride. East: the speed lane. */
import type { Vec3 } from '../contracts';
import { Builder, type Built } from '../space';

const S = 0, N = Math.PI, E = Math.PI / 2; // which way a ramp faces
/** Half the floor's width and length, and the height of the wall round it. */
export const HALF = { x: 32, z: 60 }, WALL = 4.5;
/** A good place to start: the middle of the speed lane's north end, rolling south. */
export const START: { pos: Vec3; yaw: number } = { pos: [27, 0, -40], yaw: S };

/** A bar on posts that stand on whatever height floor gives. */
function bar(b: Builder, id: string, p: Vec3[], floor: (i: number) => number = () => 0) { b.rail({ id, kind: 'rail', p, bar: .04 }); for (const i of new Set([0, p.length >> 1, p.length - 1])) b.bars.push({ p: [...b.at(p[i][0], floor(i) - .1, p[i][2]), ...b.at(...p[i])], r: .025 }); }

export function park(): Built {
  const b = new Builder('lab'), { x: X, z: Z } = HALF;
  b.box({ id: 'floor', x: 0, z: 0, w: X * 2 + 2, l: Z * 2 + 2, h: 0, up: -2, look: 'floor' });
  for (const s of [-1, 1]) { b.box({ id: s < 0 ? 'west' : 'east', x: s * (X + .5), z: 0, w: 1, l: Z * 2 + 2, h: WALL, look: 'wall' }); b.box({ id: s < 0 ? 'north' : 'south', x: 0, z: s * (Z + .5), yaw: E, w: 1, l: X * 2, h: WALL, look: 'wall' }); }

  // The speed lane: down the roll-in, 95 m of nothing, and a quarter-pipe
  b.bank({ id: 'roll-in', kind: 'roll-in', x: 27, z: -57.5, yaw: S, w: 9.5, h: 3, run: 9, deck: 2.4 }).quarter({ id: 'lane-end', x: 27, z: 57.5, yaw: N, w: 9.5, h: 2.4, r: 2.6, deck: 2.4 });
  for (const [i, z] of [-24, 24].entries()) b.box({ id: `lane-curb${i}`, x: 21.6, z, w: .3, l: 40, h: .15, edges: 'curb' });

  // Along the north and south walls: straight up at the top, and an easier one
  b.quarter({ id: 'vert', x: -6, z: -57.5, yaw: S, w: 26, h: 3.4, r: 2.8, deck: 2.4 }).quarter({ id: 'easy', x: -2, z: 57.5, yaw: N, w: 26, h: 2, r: 2.5, deck: 2.4 });

  // The bowl, and the slope up to its deck
  b.bowl({ id: 'bowl', x: -21, z: -38, w: 14, l: 12, h: 2, r: 2.1, c: 3.2, deck: 2 }).bank({ id: 'bowl-way', x: -12.2, z: -38, yaw: E, w: 6, h: 2, run: 6, deck: .8 });
  b.rail({ id: 'wire', kind: 'wire', p: [[-17, 3.55, -58.5], [-17, 2.95, -52], [-17, 2.2, -45]], bar: .015 });

  b.hip({ id: 'hip', x: -13, z: -7, yaw: S, w: 9, h: 1.8, r: 2.2, deck: 2 });
  // The spine between two quarter-pipes
  b.spine({ id: 'spine', x: -18, z: 18, yaw: S, w: 12, h: 1.8, r: 2.1 }).quarter({ id: 'spine-north', x: -18, z: 4, yaw: S, w: 12, h: 1.8, r: 2.1 }).quarter({ id: 'spine-south', x: -18, z: 32, yaw: N, w: 12, h: 1.8, r: 2.1 });
  // The dock: ride up, roll off its edge and drop onto the ramp beside it
  b.box({ id: 'dock', x: -28, z: 46, w: 5, l: 9, h: 2.2, edges: 'ledge' }).bank({ id: 'dock-way', x: -28, z: 41.6, yaw: N, w: 5, h: 2.2, run: 6, deck: .3 }).quarter({ id: 'drop', x: -23.4, z: 46, yaw: E, w: 9, h: 1.4, r: 2, deck: 1.2 });

  // Rails: three heights, a bend, and up and over
  for (const [i, [n, h]] of ([['low', .35], ['middle', .6], ['high', .95]] as const).entries()) bar(b, n, [[2 + i * 4, h, -46], [2 + i * 4, h, -41], [2 + i * 4, h, -36]]);
  bar(b, 'bend', Array.from({ length: 10 }, (_, i): Vec3 => [2 + 9 * Math.sin(i * Math.PI / 18), .5, -22 - 9 * Math.cos(i * Math.PI / 18)]));
  b.funbox({ id: 'box', x: 8, z: -12, yaw: S, w: 6, top: 4, run: 4, h: 1 }); bar(b, 'kink', [[8, .5, -18.5], [8, 1.5, -14], [8, 1.5, -10], [8, .5, -5.5]], i => i % 3 ? 1 : 0);
  b.funbox({ id: 'hill', x: 8, z: 14, yaw: S, w: 8, top: 4, run: 7, h: 1.8 }); bar(b, 'down', [[6, 2.4, 14.5], [6, 2.4, 16], [6, .55, 23.4]], i => i < 2 ? 1.8 : 0); bar(b, 'up', [[10, .55, 4.6], [10, 2.4, 12], [10, 2.4, 13.5]], i => i ? 1.8 : 0);

  // Boxes, a pad for manuals, benches and two posts to spin on
  b.box({ id: 'ledge', x: 0, z: 34, w: .8, l: 8, h: .45, edges: 'ledge' }).box({ id: 'tall-ledge', x: 4, z: 34, w: .8, l: 8, h: .8, edges: 'ledge' }).box({ id: 'pad', x: 10, z: 34, w: 3, l: 7, h: .2, edges: 'ledge' });
  for (const [i, z] of [42, 46, 50].entries()) b.box({ id: `bench${i}`, x: 8 + i * 3, z, w: .5, l: 1.9, h: .45, edges: 'bench' });
  for (const [i, [x, z]] of [[-3, -28], [16, 28]].entries()) { b.box({ id: `post${i}`, x, z, w: .3, l: .3, h: .75 }); b.rail({ id: `post${i}/top`, kind: 'rail', p: [[x, .78, z - .15], [x, .78, z + .15]], bar: .05 }); }
  // Walls to ride, one straight along the way and one across it
  b.box({ id: 'wall', x: 17.5, z: 4, w: .4, l: 14, h: 3, look: 'wall' }).box({ id: 'slant', x: 17, z: -30, yaw: .45, w: .4, l: 11, h: 3, look: 'wall' });

  b.gap('spine-over', 'Over the Spine', 300, [[-24, 1.3, 18.1], [-12, 7, 21]], [[-24, .2, 14], [-12, 2.2, 17.4]]).gap('spine-back', 'Back Over the Spine', 300, [[-24, 1.3, 15], [-12, 7, 17.9]], [[-24, .2, 18.6], [-12, 2.2, 22]])
    .gap('box-hop', 'Cleared the Box', 200, [[5, 0, -18.5], [11, 1.6, -13.9]], [[5, 0, -10.1], [11, 1.6, -5.5]]).gap('low-middle', 'Trading Up', 250, [[1.6, .2, -46.2], [2.4, 1, -35.8]], [[5.6, .5, -46.2], [6.4, 1.2, -35.8]])
    .gap('middle-high', 'Trading Up Again', 400, [[5.6, .5, -46.2], [6.4, 1.2, -35.8]], [[9.6, .85, -46.2], [10.4, 1.6, -35.8]]).gap('dock-drop', 'Off the Dock', 350, [[-30.5, 2.1, 41.5], [-25.4, 5, 50.5]], [[-23.4, 0, 41.5], [-21, 1.8, 50.5]])
    .gap('wire-walk', 'Down the Wire', 500, [[-17.5, 3, -60], [-16.5, 5, -57.4]], [[-18, 1.9, -46.2], [-16, 3, -43.8]]).gap('hill-lane', 'Hill to Lane', 450, [[4, 1.7, 11.8], [12, 6, 16.2]], [[22.4, 0, 8], [32, 1.5, 20]]);
  return b.done();
}
