/** Where the hand-made landmarks of this folder stand: kept apart from the models so that the chunk workers can read it without them.
 *  Each one stands in for a building of the map (`id`), which stays in the chunks so that every map tool keeps clear of it, and which world.ts leaves out.
 *  If a rebuild numbers the buildings anew, tests/pa_landmarks.test.ts says so: find the building at the same spot and change the id. */
export interface Lot { id: number; /** The origin of the local frame in game metres, and the way its x runs. */ x: number; z: number; dx: number; dz: number; /** Height of the local zero above the sea, from the 2017 lidar. */ y: number }
const lot = (id: number, x: number, z: number, nx: number, nz: number, y: number): Lot => { const l = Math.hypot(nx, nz); return { id, x, z, dx: nz / l, dz: -nx / l, y }; };
/** Local frame: x along the front, to the right of someone who looks at it, and z out of the front towards the street. */
export const place = (l: Lot, x: number, z: number): [number, number] => [l.x + l.dx * x - l.dz * z, l.z + l.dz * x + l.dx * z];
export const LOTS = {
  federal: lot(69, -333.73, -142.91, .53, -.848, 7.8),
  carnegie: lot(482, -125.87, 142.84, -.85, -.527, 19.65),
  firehouse: lot(273, -139.09, 166.51, -.85, -.527, 19.75),
  church: lot(1271, -943, 745, -.535, .845, 49.95),
  sealife: lot(77, 145, -214, .84, .54, 4.6),
  library: lot(1585, -630, 1345, .056, -.998, 71.05),
  students: lot(7313, 1390, 1890, -.075, -.997, 107.15),
  hall: lot(126, 1320, 1890, .156, -.988, 107.2),
} satisfies Record<string, Lot>;
export const REPLACED_PA = Object.values(LOTS).map(l => l.id);
/** Paving under steps and in front of doors, as x0, z0, x1, z1, so that no grass grows through it. */
const PAVED: [Lot, number, number, number, number][] = [[LOTS.federal, -15.6, -.4, 15.6, 4], [LOTS.carnegie, -2.6, -.4, 2.6, 3], [LOTS.carnegie, -1.75, 3, 1.75, 16.5], [LOTS.firehouse, -6.4, -.9, 6.9, 15.5], [LOTS.church, -5.4, 24.5, 7.4, 30.5], [LOTS.sealife, -5, 7.5, 24, 13], [LOTS.library, -11, -39.5, 1.5, -32.4], [LOTS.students, 20, -20.5, 32.5, 24]];
/** The paving that lies in the square of the map with its corner at x, z: a chunk needs it even where the building itself is next door. */
export const paving = (x: number, z: number, size: number) => PAVED.map(([l, x0, z0, x1, z1]) => ({ k: 'C' as const, p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].flatMap(([u, v]) => place(l, u, v)) })).filter(({ p }) => { const X = p.filter((_, i) => i % 2 === 0), Z = p.filter((_, i) => i % 2); return Math.min(...X) < x + size && Math.max(...X) > x && Math.min(...Z) < z + size && Math.max(...Z) > z; });
/** The footbridge of the college, which its model draws: the map has a plain slab there. */
export const ownDeck = (d: { p: number[] }) => Math.hypot(d.p[0] - 1349.66, d.p[2] - 1893.48) < 1.5;
