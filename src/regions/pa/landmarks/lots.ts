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
  transit: lot(219, -21.4, -137.85, -.53, .848, 6.8),
  garage: lot(109, -52, -188, .5197, -.8543, 4.96),
  civic: lot(1151, 751, 826, .8511, .525, 35.1),
  harborhall: lot(3870, -300, -322, .385, -.923, 5.35),
  pavilion: lot(277, -451.4, -392.9, 0, 1, 4.93),
  pumphouse: lot(3987187, -520, -360, .526, -.85, 5.35),
  warehouse: lot(457, -475.5, -342.5, .537, -.844, 5.15),
  hobbyshop: lot(270, -224.2, -336.4, .521, -.854, 5),
  hotel: lot(11520, 201.57, -63.13, .5265, -.8502, 5),
  hotelWing: lot(11521, 157, -35.8, .4286, -.9035, 5),
  shingles: lot(100, 110.89, -117.64, -.5013, .8653, 5),
  winebar: lot(479, -230, -319.3, -.854, -.521, 5.5),
  visitors: lot(49, 2.77, -230.36, -.5195, .8545, 5.15),
  wharfhall: lot(224, -4, -252, -.51074, .85974, 5.15),
  ferryhall: lot(1236, -13.61, -377.27, -.53, .848, 4.25),
  ferryoffice: lot(1235, -76.45, -290.33, -.527, .85, 4.31),
  pierhall: lot(1984, 88.3, -383.3, -.556, .831, 4.35),
  grandstand: lot(29, -3515.8, 195.9, -.2763, .961, 86),
  fairstage: lot(11418, -3509, 76.6, .506, -.862, 90.2),
} satisfies Record<string, Lot>;
/** Wall corners of the landmarks people can walk into, from left to right as seen from outside: the rooms inside (stores/plans.ts) have to fit in them. */
export const SHELLS: Record<'library' | 'sealife', [number, number][]> = {
  library: [[-50, 7.9], [-35.4, 7.9], [-35.4, 1.9], [-10.3, 1.9], [-10.3, 19.9], [.4, 19.9], [.4, 24.6], [2.6, 24.6], [8, 24.6], [10, 24.6], [10, 21.2], [16.6, 21.2], [16.6, 23.9], [22.4, 23.9], [22.4, 21.2], [28.4, 21.2], [28.4, 9], [31.4, 9], [31.4, 4.4], [28.4, 4.4], [28.4, -5.2], [31.4, -5.2], [31.4, -9.9], [28.4, -9.9], [28.4, -22.3], [24.5, -22.3], [24.5, -26.4], [18.5, -26.4], [18.5, -22.9], [15.3, -22.9], [8.9, -34], [1.2, -29.6], [-1.4, -29.6], [-1.4, -32.6], [-9.2, -32.6], [-9.2, -29.8], [-12.8, -29.8], [-12.8, -27.5], [-15, -27.5], [-15, -20.4], [-35.4, -20.4], [-35.4, -31.8], [-50, -31.8]],
  sealife: [[-20.9, -3.65], [-14.3, 3.15], [-11.1, 3.15], [-4.85, 9.3], [23.75, 9.3], [16.9, 2.6], [13.75, 2.6], [7.3, -3.65]],
};
/** The way in to each: the middle of the opening along x, the wall it is in, half its width and its height. The models leave it open; stores/build.ts hangs the doors. */
export const WAYS = { library: { x: -5.3, z: -32.6, half: 1.1, top: 2.2 }, sealife: { x: 9, z: 8.2, half: 1.1, top: 2.2 } };
export const REPLACED_PA = [...Object.values(LOTS).map(l => l.id), 91235, 92235];
/** Paving under steps and in front of doors, as x0, z0, x1, z1, so that no grass grows through it. */
const PAVED: [Lot, number, number, number, number][] = [[LOTS.federal, -15.6, -.4, 15.6, 4], [LOTS.carnegie, -2.6, -.4, 2.6, 3], [LOTS.carnegie, -1.75, 3, 1.75, 16.5], [LOTS.firehouse, -6.4, -.9, 6.9, 15.5], [LOTS.church, -5.4, 24.5, 7.4, 30.5], [LOTS.sealife, -5, 7.5, 24, 13], [LOTS.library, -11, -39.5, 1.5, -32.4], [LOTS.students, 20, -20.5, 32.5, 24], [LOTS.transit, -32.2, -26, -21, 26], [LOTS.transit, -21, 10, 24, 26], [LOTS.transit, -21, -26, -13, -10], [LOTS.transit, -13, -15, 23.5, 7], [LOTS.transit, -13, -28, 9, -15], [LOTS.garage, -10.8, -45.6, 7.4, 44.6], [LOTS.garage, -16.5, -50.5, -10.8, 46.5], [LOTS.garage, -10.8, -50.5, 0, -45.6], [LOTS.civic, -47, -3.2, 41, 13], [LOTS.civic, 41, -3.2, 52, 9.5], [LOTS.civic, 28.4, -6.4, 32.6, -3.2], [LOTS.pavilion, -7.2, -6.2, 7.2, 6.2]];
/** The paving that lies in the square of the map with its corner at x, z: a chunk needs it even where the building itself is next door. */
export const paving = (x: number, z: number, size: number) => PAVED.map(([l, x0, z0, x1, z1]) => ({ k: 'C' as const, p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].flatMap(([u, v]) => place(l, u, v)) })).filter(({ p }) => { const X = p.filter((_, i) => i % 2 === 0), Z = p.filter((_, i) => i % 2); return Math.min(...X) < x + size && Math.max(...X) > x && Math.min(...Z) < z + size && Math.max(...Z) > z; });
/** The footbridge of the college and the mooring walk behind the ferry hall, which their models draw: the map has plain slabs there. */
export const ownDeck = (d: { p: number[] }) => Math.hypot(d.p[0] - 1349.66, d.p[2] - 1893.48) < 1.5 || Math.hypot(d.p[0] - 5.53, d.p[2] + 430.18) < 1.5;
