/** Where the Masonic Temple stands (temple.ts builds it): kept apart so that the chunk workers can read it without the model. */
import type { ChunkData } from '../../world/types';
/** The map's building that the model stands in for, the middle of the front wall, the way the front runs, half its length, the depth, and the middle of the portico. */
export const TEMPLE = { id: 1275, x: -424.49, z: 543.11, dx: .5447, dz: -.8387, half: 12.55, deep: 30.4, mid: .65 };
/** Local frame: x along the front to the north, z out towards Lincoln Street. */
export const place = (x: number, z: number): [number, number] => [TEMPLE.x + TEMPLE.dx * x - TEMPLE.dz * z, TEMPLE.z + TEMPLE.dz * x + TEMPLE.dx * z];
/** How far the front steps go, from the portico's floor to the sidewalk, and half their width. */
export const STEPS = { z0: 5.6, z1: 9.2, n: 14, half: 8.2 };
/** The walk to the side door on 7th Street: the line of the lawn's wall there, and the middle of the steps and the path. */
export const WALK = { wall: -21.5, z: -27.4 };
/** Concrete under the steps and the walks, where the map has lawn, so that no grass grows through them: also the strip between the walls and the sidewalks. */
export const underSteps = (): NonNullable<ChunkData['a']> => { const { half: h, z1 } = STEPS, m = TEMPLE.mid, w = WALK.wall; return [[m - h, 4, m + h, z1 + .1], [w - 1.9, -40, w + .1, z1 + 1.6], [w, z1 - .2, 20.4, z1 + .9], [w, WALK.z - .9, -12.4, WALK.z + .9]].map(([x0, z0, x1, z2]) => ({ k: 'C', p: [[x0, z0], [x1, z0], [x1, z2], [x0, z2]].flatMap(([x, z]) => place(x, z)) })); };
/** The middle one of the three doorways opens: half its width and its height. The room behind it is in stores/plans.ts. */
export const ENTRY = { half: .93, top: 2.1 };
/** The portico's floor, above the lawn in front of the wall; the hall inside is level with it. */
export const PORCH = .8, floorOf = (T: { at(x: number, z: number): number }) => T.at(...place(0, 2)) + PORCH;
/** The outside of the four walls, from the front corner on the south side. */
export const SHELL: [number, number][] = [[-TEMPLE.half, 0], [TEMPLE.half, 0], [TEMPLE.half, -TEMPLE.deep], [-TEMPLE.half, -TEMPLE.deep]];
