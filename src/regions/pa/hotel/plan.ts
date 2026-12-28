/** The two upper floors of the old hotel at Front and Laurel, torn down in October 2019, as numbers only: walls, doors, windows, stairs and furniture. build.ts draws it, hotel.ts lets people in, tests/pa_hotel.test.ts walks it.
 *  From newspapers, the hotel's own page and guests' reviews: a plain street door and a flight of stairs up to a lobby on the second floor with a front desk, a small library with a computer, a small breakfast room, more stairs to the third floor,
 *  17 rooms on two floors of which twelve shared four bathrooms along the hall of the third, washbasins in the rooms, queen beds, imitation antiques, wardrobes, writing desks, metal blinds, worn carpet; room 1 a suite with a kitchenette
 *  and a breakfast corner in the sun, room 10 a studio with a loveseat, room 15 with a small window on the roof next door, room 17 with its own bath, room 18 the largest, with two beds and a kitchen.
 *  The windows stand where street photographs have them (tools/pa/old_corner.py). Where each room was and the way the halls ran are guesses. The hotel's name is made up. */
import { PIECES } from '../trade/rooms';

/** The building's number in the map data; its corner at Front and Laurel; x along Front Street and z away from it, both in metres from there. y is up from the sidewalk at the hotel's door. */
export const HOTEL = 2019101, ORIGIN = { x: -127.4, y: 5.92, z: -182.1, ux: .8497, uz: .5273 }, W = 15.6, D = 33.2;
export const toMap = (x: number, z: number): [number, number] => [ORIGIN.x + ORIGIN.ux * x + ORIGIN.uz * z, ORIGIN.z + ORIGIN.uz * x - ORIGIN.ux * z];
export const toHotel = (X: number, Z: number): [number, number] => { const a = X - ORIGIN.x, b = Z - ORIGIN.z; return [a * ORIGIN.ux + b * ORIGIN.uz, a * ORIGIN.uz - b * ORIGIN.ux]; };
/** Yaw on the map of somebody who looks along r in the hotel: 0 toward Front Street, a quarter turn more toward the garage. */
export const yawOf = (r: number) => r + Math.atan2(-ORIGIN.uz, ORIGIN.ux);
/** Inside faces of the outer walls. */
export const X0 = .3, X1 = 15.3, Z0 = .3, Z1 = 32.9;
/** Heights of the second and the third floor, the ceiling over a floor, and the thickness of the walls between rooms. */
export const F2 = 3.55, F3 = 6.55, CEIL = 2.72, T = .1, HEAD = 2.06;
export const floorY = (f: 2 | 3) => f === 2 ? F2 : F3;
/** A flight of stairs, climbing away from Front Street: across, from and to, foot and top. */
export interface Flight { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number; n: number }
export const FLIGHTS: Flight[] = [{ x0: 12.1, x1: 13.6, z0: 1.5, z1: 6.9, y0: 0, y1: F2, n: 20 }, { x0: 13.95, x1: 15.3, z0: 7.9, z1: 12.7, y0: F2, y1: F3, n: 17 }];
/** The holes in the floors over the stairs. The first is open from the street door on. */
export const HOLES: { f: 2 | 3; x0: number; x1: number; z0: number; z1: number }[] = [{ f: 2, x0: 12.1, x1: 13.6, z0: Z0, z1: 6.9 }, { f: 3, x0: 13.95, x1: 15.3, z0: 7.9, z1: 12.7 }];
/** The street door: where on the front, and where to stand outside it. */
export const DOOR = { x: 12.85, out: -.9 };

/** A gap in a wall: an open arch, a door that stands open, or one that is shut. n is what its sign says. */
export interface Gap { a: number; b: number; k: 'arch' | 'ajar' | 'shut'; n?: string; /** Which side the sign and the shut door's knocker are on: -1 toward lower x or z. */ s?: -1 | 1 }
/** A wall between rooms: it runs along x at z = at, or along z at x = at. */
export interface Wall { f: 2 | 3; way: 'x' | 'z'; at: number; a: number; b: number; gaps: Gap[] }
const wall = (f: 2 | 3, way: 'x' | 'z', at: number, a: number, b: number, ...gaps: Gap[]): Wall => ({ f, way, at, a, b, gaps });
const door = (a: number, k: Gap['k'], n?: string, s: Gap['s'] = 1): Gap => ({ a, b: a + .86, k, n, s });
const [B1, B2, B3, B4] = [11.17, 16.6, 22.03, 27.47]; // the piers between the bays on Laurel Street
export const WALLS: Wall[] = [
  // second floor: room 1 on the corner, the breakfast room, the top of the stairs with the library beside it, the lobby
  wall(2, 'z', 5.35, Z0, B1, { a: 7.05, b: 8.5, k: 'arch' }), wall(2, 'x', 6.95, 5.35, 10.3, { a: 8.3, b: 9.7, k: 'arch' }), wall(2, 'z', 10.3, Z0, 6.95), wall(2, 'x', 8.6, 5.35, 7.95, door(6.2, 'ajar')),
  wall(2, 'z', 7.95, 6.95, Z1, door(7.4, 'ajar', '1'), door(14.5, 'ajar', '2'), door(17, 'shut', '3'), door(22.4, 'shut', '4'), door(28, 'ajar', '5')),
  wall(2, 'x', B1, X0, 7.95), wall(2, 'x', B2, X0, 7.95), wall(2, 'x', B3, X0, 7.95), wall(2, 'x', B4, X0, 7.95),
  wall(2, 'x', 14.05, 7.95, X1, { a: 8.05, b: 9.45, k: 'arch' }), wall(2, 'z', 9.55, 14.05, Z1, door(15.2, 'shut', 'Linen', -1), door(18.6, 'shut', 'Staff', -1), door(24.7, 'ajar', '18', -1)),
  wall(2, 'x', 13.75, 5.35, 7.95, door(5.6, 'ajar')), wall(2, 'z', 5.35, B1, 13.75), wall(2, 'x', 30.3, 5.35, 7.95, door(6.9, 'ajar')), wall(2, 'z', 5.35, 30.3, Z1),
  wall(2, 'x', 23.5, 9.55, X1), wall(2, 'z', 12.85, 23.5, 26.25, door(24.9, 'ajar')), wall(2, 'x', 26.25, 12.85, X1),
  // third floor: small rooms round a hall, most of them without a bath of their own
  wall(3, 'z', 5.35, Z0, 7.05, door(5.95, 'ajar', '6')), wall(3, 'x', 5.75, 5.35, 10.3, door(8.9, 'ajar', '7')), wall(3, 'z', 10.3, Z0, 7.35), wall(3, 'x', 7.35, 10.3, X1, door(11.2, 'shut', '8')),
  wall(3, 'x', 7.05, X0, 7.95), wall(3, 'x', B1, X0, 7.95), wall(3, 'x', B2, X0, 7.95), wall(3, 'x', B3, X0, 7.95), wall(3, 'x', B4, X0, 7.95),
  wall(3, 'z', 7.95, 7.05, Z1, door(7.3, 'ajar', '9'), door(9.5, 'ajar', 'Bath'), door(11.45, 'ajar', '10'), door(14.6, 'shut', 'Bath'), door(16.9, 'shut', '11'), door(20, 'ajar', 'Bath'), door(22.3, 'shut', '12'), door(25.4, 'shut', 'Bath'), door(28, 'ajar', '14')),
  wall(3, 'z', 5.35, 8.6, B1), wall(3, 'x', 8.6, 5.35, 7.95), wall(3, 'z', 5.35, 12.7, B2), wall(3, 'x', 12.7, 5.35, 7.95), wall(3, 'z', 5.35, 18.1, B3), wall(3, 'x', 18.1, 5.35, 7.95), wall(3, 'z', 5.35, 23.5, B4), wall(3, 'x', 23.5, 5.35, 7.95),
  wall(3, 'x', 14.05, 9.55, X1), wall(3, 'z', 9.55, 14.05, Z1, door(15, 'ajar', '15', -1), door(21, 'shut', '16', -1), door(27, 'ajar', '17', -1)), wall(3, 'x', 20, 9.55, X1), wall(3, 'x', 26.05, 9.55, X1), wall(3, 'z', 12.75, 26.05, 28.7, door(27.6, 'ajar')), wall(3, 'x', 28.7, 12.75, X1),
];

/** A window: its wall, the middle and width along it, foot and top over the floor, panes across. */
export interface Window { f: 2 | 3; s: 'S' | 'W' | 'N' | 'E'; at: number; w: number; lo: number; hi: number; n: number }
export const WINDOWS: Window[] = [
  ...[.85, 5.85, 10.85].map((a): Window => ({ f: 2, s: 'S', at: a + 1.95, w: 3.9, lo: 1.13, hi: 2.48, n: 3 })), ...[0, 1, 2, 3, 4, 5].map((i): Window => ({ f: 2, s: 'W', at: 3.02 + i * 5.433, w: 4.3, lo: .82, hi: 2.17, n: 3 })), ...[11.05, 12.95].map((at): Window => ({ f: 2, s: 'N', at, w: .9, lo: .2, hi: 1.6, n: 1 })),
  ...[1.925, 3.675, 6.925, 8.675, 11.925, 13.675].map((at): Window => ({ f: 3, s: 'S', at, w: .75, lo: .48, hi: 2.18, n: 1 })), ...[0, 1, 2, 3, 4, 5].flatMap(i => [2.145, 3.895].map((at): Window => ({ f: 3, s: 'W', at: at + i * 5.433, w: .75, lo: .17, hi: 1.87, n: 1 }))), ...[7.25, 9.05, 10.85, 12.55, 14.25].map((at): Window => ({ f: 3, s: 'N', at, w: .8, lo: .38, hi: 1.78, n: 1 })),
  { f: 3, s: 'E', at: 17, w: .6, lo: 1, hi: 1.7, n: 1 }, // the small window of room 15, onto the roof next door
];

/** Furniture: a piece of trade/rooms.ts, or one of OWN. Its middle, and its turn: 0 looks toward Front Street, a quarter turn more toward the garage. c is a dye of its own, as there. */
export interface Item { f: 2 | 3; k: string; x: number; z: number; r: number; c?: number; w?: number }
/** What only the hotel has, and what comes from the house rooms (indoors/plan.ts): along its back, out from it, up. */
export const OWN: Record<string, [number, number, number]> = { fridge: [.7, .66, 1.75], counter: [2.4, .64, .92], tub: [1.6, .75, .56], toilet: [.42, .66, .8], basin: [.6, .46, .88], frontdesk: [2.8, .75, 1.12], keys: [1.5, .06, .9], pc: [.44, .3, .42], rack: [1.1, .42, 1.7], urn: [.3, .3, .45], stand: [.5, .5, 1.05], writing: [1.15, .55, .76], loveseat: [1.45, .85, .8] };
/** Hangs on a wall or stands on something, so it is not in anybody's way. */
export const AIR = new Set(['keys', 'pc', 'urn']);
export const size = (q: Pick<Item, 'k' | 'w'>): [number, number, number] => { const o = OWN[q.k]; if (o) return [q.w ?? o[0], o[1], o[2]]; const p = PIECES[q.k]; return [p.w, p.d, p.h]; };
type Cell = [f: 2 | 3, x0: number, z0: number, x1: number, z1: number];
const PI = Math.PI;
/** Against a wall of a cell, its middle this far along (x or z): S is the wall toward Front Street. */
const put = ([f, x0, z0, x1, z1]: Cell, s: 'N' | 'S' | 'E' | 'W', at: number, k: string, more: Partial<Item> = {}): Item => { const d = size({ k, ...more })[1] / 2 + .03; return { f, k, ...(s === 'N' ? { x: at, z: z1 - d, r: 0 } : s === 'S' ? { x: at, z: z0 + d, r: PI } : s === 'W' ? { x: x0 + d, z: at, r: PI / 2 } : { x: x1 - d, z: at, r: -PI / 2 }), ...more }; };
const free = (f: 2 | 3, k: string, x: number, z: number, r: number, more: Partial<Item> = {}): Item => ({ f, k, x, z, r, ...more });
const cell = (f: 2 | 3, x0: number, z0: number, x1: number, z1: number): Cell => [f, x0 + (x0 === X0 ? 0 : T / 2), z0 + (z0 === Z0 ? 0 : T / 2), x1 - (x1 === X1 ? 0 : T / 2), z1 - (z1 === Z1 ? 0 : T / 2)];
const R1 = cell(2, X0, Z0, 5.35, B1), BATH1 = cell(2, 5.35, 8.6, 7.95, B1), EAT = cell(2, 5.35, Z0, 10.3, 6.95), BOOKS = cell(2, 10.3, Z0, 12.1, 6.95), LOBBY = cell(2, 7.95, 6.95, X1, 14.05), R2 = cell(2, X0, B1, 5.35, B2), BATH2 = cell(2, 5.35, B1, 7.95, 13.75), R5 = cell(2, X0, B4, 5.35, Z1), IN5 = cell(2, 5.35, B4, 7.95, 30.3), BATH5 = cell(2, 5.35, 30.3, 7.95, Z1), R18 = cell(2, 9.55, 23.5, X1, Z1), BATH18 = cell(2, 12.85, 23.5, X1, 26.25);
const R6 = cell(3, X0, Z0, 5.35, 7.05), R7 = cell(3, 5.35, Z0, 10.3, 5.75), R9 = cell(3, X0, 7.05, 5.35, B1), R10 = cell(3, X0, B1, 5.35, B2), R14 = cell(3, X0, B4, 7.95, Z1), R15 = cell(3, 9.55, 14.05, X1, 20), R17 = cell(3, 9.55, 26.05, X1, Z1), BATH17 = cell(3, 12.75, 26.05, X1, 28.7), HALL3 = cell(3, 9.55, 7.35, X1, 14.05), H1 = cell(3, 5.35, 8.6, 7.95, B1), H3 = cell(3, 5.35, 18.1, 7.95, B3);
const bath = (c: Cell, side: 'N' | 'S', tubAt: number, basin: number, loo: number): Item[] => [put(c, side, tubAt, 'tub'), put(c, side === 'N' ? 'S' : 'N', basin, 'basin'), put(c, side === 'N' ? 'S' : 'N', loo, 'toilet')];
export const ITEMS: Item[] = [
  // room 1: the kitchenette and the breakfast corner at the sunny front, the bed at the back
  put(R1, 'E', 2, 'counter', { w: 2 }), put(R1, 'E', 3.6, 'fridge'), free(2, 'table', 2, 1.6, PI / 2, { c: 6 }), free(2, 'chair', 2, .8, PI), free(2, 'chair', 2, 2.58, 0), put(R1, 'W', 4.6, 'loveseat'), put(R1, 'N', 1.7, 'bed', { c: 1 }), put(R1, 'N', .62, 'nightstand'), put(R1, 'N', 2.78, 'nightstand'), put(R1, 'E', 10.2, 'wardrobe'), put(R1, 'W', 7.6, 'writing'), free(2, 'chair', 1.35, 7.6, -PI / 2), put(R1, 'E', 5.7, 'tv'), ...bath(BATH1, 'N', 6.9, 7.5, 5.75),
  // breakfast
  free(2, 'table', 7.2, 1.9, 0), free(2, 'chair', 6.75, 1.12, PI), free(2, 'chair', 7.65, 1.12, PI), free(2, 'chair', 6.75, 2.68, 0), free(2, 'chair', 7.65, 2.68, 0), free(2, 'table', 7.2, 4.9, 0), free(2, 'chair', 6.75, 4.12, PI), free(2, 'chair', 7.65, 4.12, PI), free(2, 'chair', 7.2, 5.68, 0), put(EAT, 'E', 2.4, 'counter', { w: 2.6 }), put(EAT, 'E', 4.4, 'fridge'), free(2, 'urn', 9.95, 2, -PI / 2), put(EAT, 'W', 3.4, 'console'),
  // the library beside the stairs, with the computer
  put(BOOKS, 'W', .85, 'shelf'), put(BOOKS, 'W', 1.85, 'shelf'), put(BOOKS, 'W', 3.4, 'desk'), free(2, 'pc', 10.62, 3.98, PI / 2), free(2, 'chair', 11.35, 3.4, -PI / 2), put(BOOKS, 'W', 5.1, 'armchair', { c: 1 }), put(cell(2, 13.65, Z0, X1, 6.95), 'E', 1.4, 'console'), put(cell(2, 13.65, Z0, X1, 6.95), 'E', 3.4, 'plant'),
  // the lobby
  free(2, 'frontdesk', 11.6, 11.6, 0), put(LOBBY, 'N', 11.6, 'keys'), free(2, 'desklamp', 10.55, 11.55, 0), free(2, 'stand', 10.6, 7.5, PI), put(LOBBY, 'W', 10.4, 'console'), put(LOBBY, 'W', 12.2, 'plant'),
  // room 2, room 5 on the back corner, room 18
  put(R2, 'S', 2.4, 'bed', { c: 3 }), put(R2, 'S', 1.32, 'nightstand'), put(R2, 'S', 3.48, 'nightstand'), put(R2, 'N', 1.4, 'writing'), free(2, 'chair', 1.4, 15.55, PI), put(R2, 'N', 3.1, 'tv'), put(R2, 'E', 12.4, 'wardrobe'), put(R2, 'W', 14.4, 'armchair', { c: 2 }), ...bath(BATH2, 'S', 6.4, 7.5, 6.75),
  put(R5, 'S', 2.4, 'bed', { c: 2 }), put(R5, 'S', 1.32, 'nightstand'), put(R5, 'S', 3.48, 'nightstand'), put(R5, 'N', 1.5, 'writing'), free(2, 'chair', 1.5, 31.9, PI), put(R5, 'N', 3.3, 'dresser'), put(R5, 'E', 31.4, 'wardrobe'), put(R5, 'W', 30.8, 'armchair', { c: 4 }), put(IN5, 'S', 6.3, 'rack'), ...bath(BATH5, 'N', 6.9, 5.7, 6.35),
  put(R18, 'E', 27.4, 'bed', { c: 5 }), put(R18, 'E', 28.45, 'nightstand'), put(R18, 'E', 29.5, 'bed', { c: 5 }), put(R18, 'W', 30.7, 'counter', { w: 2.6 }), put(R18, 'W', 29, 'fridge'), free(2, 'table', 11.7, 31.7, 0), free(2, 'chair', 11.25, 30.95, PI), free(2, 'chair', 12.15, 30.95, PI), free(2, 'chair', 11.7, 32.5, 0), put(R18, 'W', 27.5, 'sofa', { c: 8 }), put(R18, 'S', 11, 'dresser'), put(R18, 'E', 31.5, 'wardrobe'), ...bath(BATH18, 'S', 14.4, 14.9, 14.1),
  // third floor
  put(R6, 'N', 1.6, 'bed', { c: 1 }), put(R6, 'N', 2.68, 'nightstand'), put(R6, 'E', 1.2, 'wardrobe'), put(R6, 'S', 2.8, 'writing'), free(3, 'chair', 2.8, 1.25, 0), put(R6, 'E', 3, 'basin'), put(R6, 'E', 4.5, 'tv'), put(R6, 'W', 3, 'armchair', { c: 7 }),
  put(R7, 'W', 3.6, 'bed', { c: 4 }), put(R7, 'W', 2.52, 'nightstand'), put(R7, 'E', 4, 'wardrobe'), put(R7, 'E', 1.6, 'writing'), free(3, 'chair', 9.3, 1.6, PI / 2), put(R7, 'E', 2.75, 'basin'), put(R7, 'N', 7.8, 'rack'),
  put(R9, 'N', 2, 'bed', { c: 2 }), put(R9, 'N', .92, 'nightstand'), put(R9, 'E', 10.3, 'wardrobe'), put(R9, 'S', 1.5, 'writing'), free(3, 'chair', 1.5, 8, 0), put(R9, 'S', 3, 'basin'),
  put(R10, 'N', 2, 'bed', { c: 3 }), put(R10, 'N', 3.08, 'nightstand'), put(R10, 'S', 1.6, 'counter', { w: 1.8 }), put(R10, 'S', 2.95, 'fridge'), put(R10, 'W', 13.4, 'loveseat'), put(R10, 'E', 15.6, 'wardrobe'), put(R10, 'E', 13.8, 'basin'),
  put(R14, 'S', 2.4, 'bed', { c: 6 }), put(R14, 'S', 1.32, 'nightstand'), put(R14, 'S', 3.48, 'nightstand'), put(R14, 'N', 1.6, 'writing'), free(3, 'chair', 1.6, 31.9, PI), put(R14, 'N', 4, 'dresser'), put(R14, 'S', 5.2, 'wardrobe'), put(R14, 'E', 30.6, 'basin'), put(R14, 'W', 30.8, 'armchair', { c: 1 }), put(R14, 'S', 6.55, 'rack'),
  put(R15, 'E', 18.6, 'bed', { c: 7 }), put(R15, 'E', 17.5, 'nightstand'), put(R15, 'S', 13, 'wardrobe'), put(R15, 'N', 10.6, 'writing'), free(3, 'chair', 10.6, 19, PI), put(R15, 'S', 11.6, 'basin'),
  put(R17, 'E', 30.2, 'bed', { c: 3 }), put(R17, 'E', 31.3, 'nightstand'), put(R17, 'W', 30.4, 'wardrobe'), put(R17, 'N', 11.7, 'writing'), free(3, 'chair', 11.7, 31.9, PI), put(R17, 'S', 10.6, 'dresser'), ...bath(BATH17, 'S', 14.4, 14.9, 14.1),
  ...bath(H1, 'N', 6.8, 6.6, 5.75), ...bath(H3, 'N', 6.8, 6.6, 5.75), put(HALL3, 'N', 11, 'console'), put(HALL3, 'S', 13, 'armchair', { c: 1 }),
];

/** Something to look at or to do. */
export interface Spot { f: 2 | 3; x: number; z: number; label: string; say: string[]; /** Dollars. */ price?: number; eat?: 'eat' | 'gulp' }
export const SPOTS: Spot[] = [
  { f: 2, x: 11.6, z: 10.9, label: 'Ring the bell', say: ['Ding. Somebody was already standing there, and says so, kindly.', 'The bell has a dent the shape of a thumb. A century of thumbs.', 'Ding. A door closes upstairs. Unrelated, probably.'] },
  { f: 2, x: 10.6, z: 8.1, label: 'Read the guest book', say: ['"Climbed the stairs with four suitcases. Then found out about the next flight."', '"Asked for a quiet room. Got one over the bar. Loved it."', '"The ferry horn is included."', '"Third visit. The carpet and I know each other now."', '"Room 1 gets the sun. Room 17 gets the gulls."', 'The first page says 1913, in ink gone brown. The last page is still empty.'] },
  { f: 2, x: 11.3, z: 1.35, label: 'Pick a book', say: ['A mystery with the last page missing. Somebody has written a new one, and it is better.', 'A tide table for 1987. It was right twice a day.', 'A western, a western, a cookbook, a western.', 'Take one, leave one, says the card. Everyone has left westerns.'] },
  { f: 2, x: 11.55, z: 4.1, label: 'Use the computer', say: ['It asks for a password. A note on the screen says "it is password".', 'The printer wakes up, thinks about it, and goes back to sleep.', 'The ferry schedule is already open. It is always already open.'] },
  { f: 2, x: 9.2, z: 1.6, label: 'Pour a coffee', say: ['Weak, hot and free. Everything a hotel coffee should be.', 'You also take a muffin. Nobody saw. Everybody saw.'], eat: 'gulp' },
  { f: 2, x: 8.9, z: 32.2, label: 'Try the fire door', say: ['It says the alarm will sound. It has said so since 1974. You take its word for it.'] },
  { f: 3, x: 13, z: 13.2, label: 'Get your breath back', say: ['Thirty-seven stairs. No elevator. You have earned the third floor.', 'A framed photograph of the street when it was still being raised. The hotel looks new, and a little worried.'] },
];
/** Whether x, z is on the floor f: inside the outer walls and not over the stairs. */
export const onFloor = (f: 2 | 3, x: number, z: number) => x > X0 && x < X1 && z > Z0 && z < Z1 && !HOLES.some(h => h.f === f && x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1);
/** The whole stretches of a wall between its gaps. */
export function runs(w: Pick<Wall, 'a' | 'b' | 'gaps'>): [number, number][] { const o: [number, number][] = []; let at = w.a; for (const g of [...w.gaps].sort((p, q) => p.a - q.a)) { if (g.a > at) o.push([at, g.a]); at = g.b; } if (w.b > at) o.push([at, w.b]); return o; }
/** What a part of a floor looks like: its walls and its floor. The first that fits counts. */
export const LOOKS: { c: Cell; wall: string; floor: string; kind: 'carpet' | 'tile' | 'boards' }[] = [
  ...[BATH1, BATH2, BATH5, BATH18, BATH17].map(c => ({ c, wall: '#e6ebe6', floor: '#c9cfca', kind: 'tile' as const })), ...[[8.6, B1], [12.7, B2], [18.1, B3], [23.5, B4]].map(([a, b]) => ({ c: cell(3, 5.35, a, 7.95, b), wall: '#dfe8e6', floor: '#b9c4c2', kind: 'tile' as const })),
  { c: EAT, wall: '#efe0b4', floor: '#d8cdb4', kind: 'tile' }, { c: BOOKS, wall: '#dfcfae', floor: '#6b2f33', kind: 'carpet' },
  { c: R1, wall: '#d9dfc9', floor: '#7d7058', kind: 'carpet' }, { c: cell(2, 5.35, 6.95, 7.95, 8.6), wall: '#d9dfc9', floor: '#7d7058', kind: 'carpet' }, { c: cell(2, X0, B1, 7.95, B2), wall: '#e3cdb8', floor: '#6a7a6c', kind: 'carpet' }, { c: cell(2, X0, B4, 7.95, Z1), wall: '#c9d6d8', floor: '#75685a', kind: 'carpet' }, { c: R18, wall: '#e6d9b8', floor: '#66727c', kind: 'carpet' },
  { c: R6, wall: '#ccd8d6', floor: '#77694f', kind: 'carpet' }, { c: R7, wall: '#e9d4bf', floor: '#6a5a58', kind: 'carpet' }, { c: cell(3, X0, 7.05, 7.95, B1), wall: '#dcd5e0', floor: '#6d6a58', kind: 'carpet' }, { c: cell(3, X0, B1, 7.95, B2), wall: '#d8e0c8', floor: '#7a6650', kind: 'carpet' }, { c: R14, wall: '#c8d5dd', floor: '#70665c', kind: 'carpet' }, { c: R15, wall: '#ead9bd', floor: '#66705f', kind: 'carpet' }, { c: R17, wall: '#d3ddd8', floor: '#74624f', kind: 'carpet' },
  { c: cell(2, X0, Z0, X1, Z1), wall: '#e2d3b0', floor: '#6b2f33', kind: 'carpet' }, { c: cell(3, X0, Z0, X1, Z1), wall: '#e2d3b0', floor: '#6b2f33', kind: 'carpet' },
];
export const lookAt = (f: 2 | 3, x: number, z: number) => LOOKS.find(({ c }) => c[0] === f && x > c[1] - T && x < c[3] + T && z > c[2] - T && z < c[4] + T)!;
/** The floor with the stairwell left out, in four pieces. */
export const sheet = (f: 2 | 3, x0 = X0, z0 = Z0, x1 = X1, z1 = Z1): [number, number, number, number][] => { const h = HOLES.find(h => h.f === f)!, a = Math.max(x0, h.x0), b = Math.min(x1, h.x1), c = Math.max(z0, h.z0), d = Math.min(z1, h.z1); return (a >= b || c >= d ? [[x0, z0, x1, z1]] : [[x0, z0, a, z1], [b, z0, x1, z1], [a, z0, b, c], [a, d, b, z1]] as [number, number, number, number][]).filter(q => q[2] - q[0] > .01 && q[3] - q[1] > .01) as [number, number, number, number][]; };

/** Everything to bump into: middle, size and turn. What reaches above the eyes goes up to the ceiling, or the camera slips into it. */
export interface Solid { x: number; y: number; z: number; w: number; h: number; d: number; r?: number; low?: boolean }
export function solids(): Solid[] {
  const L: Solid[] = [], box = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, low?: boolean) => { if (x1 - x0 > .01 && z1 - z0 > .01 && y1 - y0 > .01) L.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, w: x1 - x0, h: y1 - y0, d: z1 - z0, low }); }, up = F3 + CEIL, [A, B] = FLIGHTS;
  box(-.2, -.2, X0, D + .2, 0, up); box(X1, -.2, W + .2, D + .2, 0, up); box(-.2, -.2, W + .2, Z0, 0, up); box(-.2, Z1, W + .2, D + .2, 0, up); box(X0, Z0, X1, Z1, up, up + .3); box(A.x0 - .2, -.2, A.x1 + .2, A.z0 + .1, -.4, 0);
  for (const [a, b, c, d] of sheet(2)) box(a, b, c, d, F2 - .3, F2); for (const [a, b, c, d] of sheet(3)) box(a, b, c, d, F2 + CEIL, F3); for (const s of [A.x0 - .1, A.x1]) box(s, Z0, s + .1, A.z1, 0, F2 - .3); box(A.x0, A.z1, A.x1, A.z1 + .1, 0, F2 - .3);
  // railings round the holes, and the closed side of the second flight
  for (const x of [A.x0 - .04, A.x1]) box(x, Z0, x + .04, A.z1, F2, F2 + 1, true); box(B.x0 - .04, B.z0, B.x0, B.z1, F3, F3 + 1, true); box(B.x0, B.z0 - .04, B.x1, B.z0, F3, F3 + 1, true); { const n = 6; for (let i = 0; i < n; i++) box(B.x0 - .04, B.z0 + (B.z1 - B.z0) * i / n, B.x0, B.z0 + (B.z1 - B.z0) * (i + 1) / n, F2, Math.min(F2 + CEIL, F2 + (F3 - F2) * (i + 1) / n + .8), true); }
  for (const v of WALLS) { const y = floorY(v.f), put = (a: number, b: number, y0: number) => v.way === 'x' ? box(a, v.at - T / 2, b, v.at + T / 2, y + y0, y + CEIL) : box(v.at - T / 2, a, v.at + T / 2, b, y + y0, y + CEIL); for (const [a, b] of runs(v)) put(a, b, 0); for (const g of v.gaps) put(g.a, g.b, g.k === 'shut' ? 0 : HEAD); }
  for (const q of ITEMS) { const e = PIECES[q.k]; if (e?.flat || e?.wall || e?.small || AIR.has(q.k)) continue; const [w, d, h] = size(q), y = floorY(q.f), tall = h > 1.5; L.push({ x: q.x, y: y + (tall ? CEIL : h) / 2, z: q.z, w: Math.max(.1, w - .06), h: tall ? CEIL : h, d: Math.max(.1, d - .06), r: q.r, low: !tall }); }
  return L;
}
