/** The two upper floors of the old hotel at Front and Laurel, torn down in October 2019, as numbers only: walls, doors, windows, stairs and furniture. build.ts draws it, hotel.ts lets people in, tests/pa_hotel.test.ts walks it.
 *  From newspaper and guests' photographs and words: a plain street door and carpeted stairs with a rail on both sides up to the second floor; a lobby there with a paneled desk under a clock, a small library with a computer, a small breakfast room;
 *  on the third floor an open stairwell in the middle of the hall, with a dark wooden railing round it, a skylight over it, doors on both sides, room 5 beside the landing, and a hall running on to a window; charcoal carpet, beige walls, white trim and
 *  white two-panel doors with numbers on them; bathrooms along the hall with a shower stall; white bedspreads, wall basins, wicker chairs, imitation antiques; two tall windows side by side at the end of a room with two beds, three with a harbor view in another.
 *  From guests' words only: 17 rooms, room 1 a suite with a kitchenette and a breakfast corner in the sun, 10 a studio with a loveseat, 15 with a small window on the roof next door, 17 with its own bath, 18 the largest, with two beds and a kitchen.
 *  The windows stand where street photographs have them (tools/pa/old_corner.py). Where most rooms were is a guess. The hotel's name is made up. */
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
export const FLIGHTS: Flight[] = [{ x0: 13.5, x1: X1, z0: 1.5, z1: 6.9, y0: 0, y1: F2, n: 20 }, { x0: 7.3, x1: 8.7, z0: 7.9, z1: 12.7, y0: F2, y1: F3, n: 17 }];
/** The holes in the floors over the stairs. The first is open from the street door on. */
export const HOLES: { f: 2 | 3; x0: number; x1: number; z0: number; z1: number }[] = [{ f: 2, x0: 13.5, x1: X1, z0: Z0, z1: 6.9 }, { f: 3, x0: 7.3, x1: 8.7, z0: 7.9, z1: 12.7 }];
/** The street door: where on the front, and where to stand outside it. */
export const DOOR = { x: 14.1, out: -.9 };

/** A gap in a wall: an open arch, a door that stands open, or one that is shut. n is what its sign says. */
export interface Gap { a: number; b: number; k: 'arch' | 'ajar' | 'shut'; n?: string; /** Which side the sign and the shut door's knocker are on: -1 toward lower x or z. */ s?: -1 | 1 }
/** A wall between rooms: it runs along x at z = at, or along z at x = at. */
export interface Wall { f: 2 | 3; way: 'x' | 'z'; at: number; a: number; b: number; gaps: Gap[] }
const wall = (f: 2 | 3, way: 'x' | 'z', at: number, a: number, b: number, ...gaps: Gap[]): Wall => ({ f, way, at, a, b, gaps });
const door = (a: number, k: Gap['k'], n?: string, s: Gap['s'] = 1): Gap => ({ a, b: a + .86, k, n, s });
const [B1, B2, B3, B4] = [11.2, 16.6, 21.98, 27.36]; // the piers between the bays on Laurel Street
export const WALLS: Wall[] = [
  // second floor: room 18 on the corner, the breakfast room, the top of the street stairs with the library beside it, the lobby, and the next stairs between two walls
  wall(2, 'z', 5.35, Z0, B1, { a: 7.05, b: 8.5, k: 'arch' }), wall(2, 'x', 6.95, 5.35, 9, { a: 7.4, b: 8.7, k: 'arch' }), wall(2, 'z', 9, Z0, 6.95), wall(2, 'x', 8.6, 5.35, 7.25, door(6.2, 'ajar')),
  wall(2, 'z', 7.25, 6.95, 14.05, door(7.02, 'ajar', '18')), wall(2, 'z', 8.75, 7.9, 12.75), wall(2, 'x', 12.75, 7.25, 8.75), wall(2, 'x', 14.05, 7.25, X1, { a: 8.05, b: 9.45, k: 'arch' }),
  wall(2, 'z', 7.95, 14.05, Z1, door(14.5, 'ajar', '11'), door(17, 'shut', '12'), door(22.4, 'shut', '16'), door(28, 'ajar', '14')), wall(2, 'x', B1, X0, 7.25), wall(2, 'x', B2, X0, 7.95), wall(2, 'x', B3, X0, 7.95), wall(2, 'x', B4, X0, 7.95),
  wall(2, 'z', 9.55, 14.05, Z1, door(15.2, 'shut', 'Linen', -1), door(18.6, 'shut', 'Staff', -1), door(24.7, 'ajar', '17', -1)),
  wall(2, 'x', 13.75, 5.35, 7.25, door(5.6, 'ajar')), wall(2, 'z', 5.35, B1, 13.75), wall(2, 'x', 30.3, 5.35, 7.95, door(6.9, 'ajar')), wall(2, 'z', 5.35, 30.3, Z1), wall(2, 'x', 23.5, 9.55, X1), wall(2, 'z', 12.85, 23.5, 26.25, door(24.9, 'ajar')), wall(2, 'x', 26.25, 12.85, X1),
  // third floor: a hall four metres wide round the open stairs, then a narrow one back to the window
  wall(3, 'z', 5.95, 5.25, 14.05, door(5.6, 'ajar', '1'), door(8.4, 'shut', '4'), door(12.3, 'ajar', '5')), wall(3, 'z', 5.35, Z0, 5.25), wall(3, 'x', 5.25, 5.35, 10.05, door(6.05, 'ajar', '2')), wall(3, 'z', 10.05, Z0, 14.05, door(5.75, 'ajar', '3', -1), door(8.35, 'ajar', 'Bath', -1), door(12.2, 'shut', 'Linen', -1)),
  wall(3, 'x', 7.35, 10.05, X1), wall(3, 'x', 9.7, 10.05, X1), wall(3, 'z', 12.6, 7.35, 9.7), wall(3, 'x', 14.05, 5.95, X1, { a: 8, b: 9.5, k: 'arch' }),
  wall(3, 'x', 7.05, X0, 5.95), wall(3, 'x', B1, X0, 5.95), wall(3, 'x', B2, X0, 7.95), wall(3, 'x', B3, X0, 7.95), wall(3, 'x', B4, X0, 7.95), wall(3, 'z', 5.95, 14.05, B2),
  wall(3, 'z', 7.95, 14.05, Z1, door(14.8, 'shut', 'Bath'), door(16.9, 'shut', '6'), door(20, 'ajar', 'Bath'), door(22.3, 'shut', '7'), door(25.4, 'shut', 'Bath'), door(28, 'ajar', '8')), wall(3, 'z', 5.35, 18.1, B3), wall(3, 'x', 18.1, 5.35, 7.95), wall(3, 'z', 5.35, 23.5, B4), wall(3, 'x', 23.5, 5.35, 7.95),
  wall(3, 'z', 9.55, 14.05, Z1, door(15, 'ajar', '15', -1), door(21, 'shut', '9', -1), door(27, 'ajar', '10', -1)), wall(3, 'x', 20, 9.55, X1), wall(3, 'x', 26.05, 9.55, X1), wall(3, 'z', 12.75, 26.05, 28.7, door(27.6, 'ajar')), wall(3, 'x', 28.7, 12.75, X1),
];

/** A window: its wall, the middle and width along it, foot and top over the floor, panes across. */
export interface Window { f: 2 | 3; s: 'S' | 'W' | 'N' | 'E'; at: number; w: number; lo: number; hi: number; n: number }
/** Along Laurel Street: metres from the back corner, as in the drawing of the wall outside. */ const laurel = (f: 2 | 3, a: number, b: number, lo: number, hi: number, n: number): Window => ({ f, s: 'W', at: D - (a + b) / 2, w: b - a, lo, hi, n }), BAY = 5.383;
export const WINDOWS: Window[] = [
  // the second floor: wide windows on Front Street and round the corner, long low ones under the ceiling behind them (newspaper photographs of 2019)
  ...([[1, 5.1, 5], [6.95, 8.05, 1], [9.3, 12.9, 4]] as const).map(([a, b, n]): Window => ({ f: 2, s: 'S', at: (a + b) / 2, w: b - a, lo: .99, hi: 2.24, n })), { f: 2, s: 'S', at: 14.05, w: .43, lo: 1.2, hi: 1.84, n: 1 }, laurel(2, 5 * BAY + 1.05, 6 * BAY - .15, .99, 2.19, 6),
  ...([[1.2, 5.3, 6], [BAY + 1, 2 * BAY - .05, 7], [2 * BAY + 1, 3 * BAY - .05, 7], [3 * BAY + 1.1, 3 * BAY + 3.65, 3], [3 * BAY + 4.2, 4 * BAY - .1, 2], [4 * BAY + .97, 4 * BAY + 2.2, 2], [4 * BAY + 2.9, 5 * BAY - .05, 3]] as const).map(([a, b, n]) => laurel(2, a, b, 1.49, 2.19, n)), ...[12.7, 14.2].map((at): Window => ({ f: 2, s: 'N', at, w: .75, lo: .2, hi: 1.6, n: 1 })),
  // the third floor: narrow ones in threes, and one alone in the middle of the front
  ...[1.6, 3.2, 4.85, 7.7, 10.65, 12.4, 14.2].map((at): Window => ({ f: 3, s: 'S', at, w: .75, lo: .71, hi: 2.42, n: 1 })), ...[0, 1, 2, 3, 4, 5].flatMap(k => [1.85, 3.22, 4.6].map(m => laurel(3, k * BAY + m - .4, k * BAY + m + .4, .71, 2.42, 1))), ...[9.15, 11.65, 13, 14.4].map((at): Window => ({ f: 3, s: 'N', at, w: at < 10 ? .95 : .75, lo: .38, hi: 1.78, n: 1 })),
  { f: 3, s: 'E', at: 17, w: .6, lo: 1, hi: 1.7, n: 1 }, // the small window of room 15, onto the roof next door
];

/** Furniture: a piece of trade/rooms.ts, or one of OWN. Its middle, and its turn: 0 looks toward Front Street, a quarter turn more toward the garage. c is a dye of its own, as there; for a sink 1 puts its towels on the other side and 2 leaves them out. */
export interface Item { f: 2 | 3; k: string; x: number; z: number; r: number; c?: number; w?: number }
/** What only the hotel has, and what comes from the house rooms (indoors/plan.ts): along its back, out from it, up. */
export const OWN: Record<string, [number, number, number]> = { fridge: [.7, .66, 1.75], counter: [2.4, .64, .92], shower: [.9, .86, 2.1], toilet: [.42, .66, .8], sink: [.55, .46, .9], frontdesk: [3, .8, 1.12], wallclock: [.6, .06, .6], pc: [.44, .3, .42], urn: [.3, .3, .45], stand: [.5, .5, 1.05], loveseat: [1.6, .88, .85],
  writing: [1.15, .55, .76], queen: [1.6, 2.08, .75], wicker: [.72, .72, .95], armoire: [1.15, .6, 2.15], rattan: [1.1, .42, .52], torch: [.34, .34, 1.72], crt: [.95, .5, 1.3], ficus: [.8, .8, 2.15], hooks: [.9, .2, .3], swing: [.2, .4, .4], uppers: [1.9, .32, .72], dressers: [.95, .48, 1.1] };
/** Hangs on a wall or stands on something, so it is not in anybody's way. */
export const AIR = new Set(['wallclock', 'pc', 'urn', 'hooks', 'swing', 'uppers']);
export const size = (q: Pick<Item, 'k' | 'w'>): [number, number, number] => { const o = OWN[q.k]; if (o) return [q.w ?? o[0], o[1], o[2]]; const p = PIECES[q.k]; return [p.w, p.d, p.h]; };
type Cell = [f: 2 | 3, x0: number, z0: number, x1: number, z1: number];
const PI = Math.PI;
/** Against a wall of a cell, its middle this far along (x or z): S is the wall toward Front Street. */
const put = ([f, x0, z0, x1, z1]: Cell, s: 'N' | 'S' | 'E' | 'W', at: number, k: string, more: Partial<Item> = {}): Item => { const d = size({ k, ...more })[1] / 2 + .03; return { f, k, ...(s === 'N' ? { x: at, z: z1 - d, r: 0 } : s === 'S' ? { x: at, z: z0 + d, r: PI } : s === 'W' ? { x: x0 + d, z: at, r: PI / 2 } : { x: x1 - d, z: at, r: -PI / 2 }), ...more }; };
const free = (f: 2 | 3, k: string, x: number, z: number, r: number, more: Partial<Item> = {}): Item => ({ f, k, x, z, r, ...more });
const cell = (f: 2 | 3, x0: number, z0: number, x1: number, z1: number): Cell => [f, x0 + (x0 === X0 ? 0 : T / 2), z0 + (z0 === Z0 ? 0 : T / 2), x1 - (x1 === X1 ? 0 : T / 2), z1 - (z1 === Z1 ? 0 : T / 2)];
const R18 = cell(2, X0, Z0, 5.35, B1), BATH18 = cell(2, 5.35, 8.6, 7.25, B1), EAT = cell(2, 5.35, Z0, 9, 6.95), BOOKS = cell(2, 9, Z0, 13.5, 6.95), LOBBY = cell(2, 8.75, 6.95, X1, 14.05), R11 = cell(2, X0, B1, 5.35, B2), BATH11 = cell(2, 5.35, B1, 7.25, 13.75), R14 = cell(2, X0, B4, 5.35, Z1), IN14 = cell(2, 5.35, B4, 7.95, 30.3), BATH14 = cell(2, 5.35, 30.3, 7.95, Z1), R17 = cell(2, 9.55, 23.5, X1, Z1), BATH17 = cell(2, 12.85, 23.5, X1, 26.25);
const R1 = cell(3, X0, Z0, 5.35, 7.05), R2 = cell(3, 5.35, Z0, 10.05, 5.25), R3 = cell(3, 10.05, Z0, X1, 7.35), R5 = cell(3, X0, B1, 5.95, B2), R8 = cell(3, X0, B4, 7.95, Z1), R15 = cell(3, 9.55, 14.05, X1, 20), R10 = cell(3, 9.55, 26.05, X1, Z1), BATH10 = cell(3, 12.75, 26.05, X1, 28.7), HALL3 = cell(3, 5.95, 5.25, 10.05, 14.05), H2 = cell(3, 10.05, 7.35, 12.6, 9.7), H3 = cell(3, 5.35, 18.1, 7.95, B3);
const bath = (c: Cell, side: 'N' | 'S', shower: number, sink: number, loo: number): Item[] => [put(c, side, shower, 'shower'), put(c, side === 'N' ? 'S' : 'N', sink, 'sink', { c: side === 'N' ? 1 : 0 }), put(c, side, loo, 'toilet')];
/** A bed with its head against a wall, and the lamp on an arm beside it. */
const bed = (c: Cell, s: 'N' | 'S' | 'E' | 'W', at: number, lamp = 1): Item[] => [put(c, s, at, 'queen'), put(c, s, at + lamp * .98, 'swing')];
export const ITEMS: Item[] = [
  // room 18: two beds at the back, the kitchen along the inner wall, a table in the sunny window
  ...bed(R18, 'N', 1.3), ...bed(R18, 'N', 3.7, -1), put(R18, 'E', 1.75, 'counter', { w: 2.2 }), put(R18, 'E', 1.75, 'uppers'), put(R18, 'E', 3.35, 'fridge'), free(2, 'table', 2, 1.6, PI / 2), free(2, 'chair', 2, .8, PI), free(2, 'chair', 2, 2.58, 0), put(R18, 'W', 4.6, 'loveseat'), put(R18, 'E', 4.6, 'crt'), put(R18, 'E', 6.1, 'armoire'), put(R18, 'W', 7.2, 'writing'), free(2, 'chair', 1.3, 7.2, -PI / 2), ...bath(BATH18, 'N', 6.7, 5.75, 5.75),
  // breakfast
  free(2, 'table', 6.5, 1.9, 0), free(2, 'chair', 6.05, 1.12, PI), free(2, 'chair', 6.95, 1.12, PI), free(2, 'chair', 6.05, 2.68, 0), free(2, 'chair', 6.95, 2.68, 0), free(2, 'table', 6.5, 4.9, 0), free(2, 'chair', 6.05, 4.12, PI), free(2, 'chair', 6.95, 4.12, PI), free(2, 'chair', 6.5, 5.68, 0), put(EAT, 'E', 2.4, 'counter', { w: 2.6 }), put(EAT, 'E', 4.4, 'fridge'), free(2, 'urn', 8.65, 2, -PI / 2), 
  // the library beside the stairs, with the computer
  put(BOOKS, 'W', 1.25, 'shelf'), put(BOOKS, 'W', 2.25, 'shelf'), put(BOOKS, 'W', 3.7, 'desk'), free(2, 'pc', 9.32, 4.28, PI / 2), free(2, 'chair', 10.05, 3.7, -PI / 2), put(BOOKS, 'W', 5.1, 'wicker'), put(BOOKS, 'E', 1.4, 'rattan'), put(BOOKS, 'E', 3.4, 'ficus'),
  // the lobby: the desk under the clock, a corner to sit in with the television
  free(2, 'frontdesk', 12.2, 11.4, 0), put(LOBBY, 'N', 12.9, 'wallclock'), free(2, 'stand', 10.5, 7.45, PI), put(LOBBY, 'N', 14.7, 'dressers'), put(LOBBY, 'E', 8.1, 'crt'), put(LOBBY, 'E', 9.4, 'ficus'), put(LOBBY, 'W', 9.7, 'rattan'),
  // rooms 11, 14 and 17
  ...bed(R11, 'S', 2.4), put(R11, 'N', 1.4, 'writing'), free(2, 'chair', 1.4, 15.7, PI), put(R11, 'N', 3.1, 'crt'), put(R11, 'E', 12.4, 'armoire'), put(R11, 'W', 14.4, 'wicker'), put(R11, 'S', 4.2, 'hooks'), put(BATH11, 'S', 6.7, 'shower'), put(BATH11, 'S', 5.75, 'toilet'), put(BATH11, 'N', 6.88, 'sink', { c: 2 }),
  ...bed(R14, 'S', 2.4), put(R14, 'N', 1.5, 'writing'), free(2, 'chair', 1.5, 32, PI), put(R14, 'N', 3.3, 'crt'), put(R14, 'E', 31.4, 'dressers'), put(R14, 'W', 30.9, 'wicker'), put(IN14, 'S', 6.3, 'hooks'), ...bath(BATH14, 'N', 5.95, 5.75, 6.85),
  ...bed(R17, 'E', 28.4), put(R17, 'W', 28.4, 'crt'), put(R17, 'W', 30, 'armoire'), put(R17, 'S', 11.2, 'dressers'), put(R17, 'E', 30.6, 'wicker'), put(R17, 'E', 27, 'hooks'), ...bath(BATH17, 'S', 14.7, 13.9, 13.9),
  // room 1: a bed at the back and the kitchenette by the front windows, with the breakfast corner
  put(R1, 'E', 1.4, 'counter', { w: 1.9 }), put(R1, 'E', 1.4, 'uppers'), put(R1, 'E', 2.85, 'fridge'), free(3, 'table', 2.1, 1.5, PI / 2), free(3, 'chair', 2.1, .72, PI), free(3, 'chair', 2.1, 2.45, 0), ...bed(R1, 'N', 1.5), put(R1, 'N', 3.2, 'crt'), put(R1, 'E', 4.3, 'dressers'),
  ...bed(R2, 'W', 1.75), put(R2, 'E', 2.15, 'crt'), put(R2, 'E', 3.25, 'dressers'), put(R2, 'E', 4.6, 'sink', { c: 2 }), put(R2, 'N', 8.4, 'hooks'), free(3, 'wicker', 9.5, .85, PI - .5),
  // room 3 as in a photograph: two beds with their heads to one wall, the television and the pine shelf opposite, the two windows at the end
  ...bed(R3, 'W', 1.7), put(R3, 'W', 4.1, 'queen'), put(R3, 'E', 3.6, 'crt'), put(R3, 'E', 2, 'hooks', { c: 1 }), put(R3, 'N', 13.6, 'sink'), put(R3, 'N', 12, 'dressers'),
  // room 5 beside the stairs
  ...bed(R5, 'N', 2), put(R5, 'S', 1.6, 'crt'), put(R5, 'S', 4, 'dressers'), put(R5, 'E', 15.4, 'sink'), put(R5, 'E', 14, 'hooks'), put(R5, 'W', 13.35, 'wicker'),
  ...bed(R8, 'S', 2.4), put(R8, 'N', 1.6, 'writing'), free(3, 'chair', 1.6, 32, PI), put(R8, 'N', 4, 'crt'), put(R8, 'S', 5.2, 'armoire'), put(R8, 'E', 30.6, 'sink'), put(R8, 'W', 30.9, 'wicker'), put(R8, 'S', 6.7, 'hooks'),
  ...bed(R15, 'E', 18.6, -1), put(R15, 'S', 13, 'dressers'), put(R15, 'N', 10.6, 'crt'), put(R15, 'S', 11.6, 'sink'), put(R15, 'N', 12.2, 'hooks'),
  // room 10 as in a photograph: three windows to the harbor, the loveseat before them, the wardrobe with the mirror in the corner; the kitchenette is from its description
  ...bed(R10, 'W', 29.6), put(R10, 'E', 29.45, 'armoire'), free(3, 'loveseat', 13.2, 31.75, PI), free(3, 'rattan', 13.2, 30.6, 0), free(3, 'torch', 14.95, 32.5, 0), put(R10, 'S', 10.75, 'counter', { w: 1.5 }), put(R10, 'S', 12.05, 'fridge'), ...bath(BATH10, 'S', 14.7, 13.9, 13.9),
  put(H2, 'N', 12.08, 'shower'), put(H2, 'S', 10.75, 'sink', { c: 1 }), put(H2, 'N', 11.18, 'toilet'), ...bath(H3, 'N', 5.95, 5.75, 6.85), put(HALL3, 'N', 6.55, 'ficus'),
];

/** Something to look at or to do. */
export interface Spot { f: 2 | 3; x: number; z: number; label: string; say: string[]; /** Dollars. */ price?: number; eat?: 'eat' | 'gulp' }
export const SPOTS: Spot[] = [
  { f: 2, x: 12.2, z: 10.6, label: 'Ring the bell', say: ['Ding. Somebody was already standing there, and says so, kindly.', 'The bell has a dent the shape of a thumb. A century of thumbs.', 'Ding. A door closes upstairs. Unrelated, probably.'] },
  { f: 2, x: 10.5, z: 8.05, label: 'Read the guest book', say: ['"Climbed the stairs with four suitcases. Then found out about the next flight."', '"Asked for a quiet room. Got one over the bar. Loved it."', '"The ferry horn is included."', '"Third visit. The carpet and I know each other now."', '"Room 1 gets the sun. Room 17 gets the gulls."', 'The first page says 1913, in ink gone brown. The last page is still empty.'] },
  { f: 2, x: 11.3, z: 1.35, label: 'Pick a book', say: ['A mystery with the last page missing. Somebody has written a new one, and it is better.', 'A tide table for 1987. It was right twice a day.', 'A western, a western, a cookbook, a western.', 'Take one, leave one, says the card. Everyone has left westerns.'] },
  { f: 2, x: 11.55, z: 4.1, label: 'Use the computer', say: ['It asks for a password. A note on the screen says "it is password".', 'The printer wakes up, thinks about it, and goes back to sleep.', 'The ferry schedule is already open. It is always already open.'] },
  { f: 2, x: 7.95, z: 3.4, label: 'Pour a coffee', say: ['Weak, hot and free. Everything a hotel coffee should be.', 'You also take a muffin. Nobody saw. Everybody saw.'], eat: 'gulp' },
  { f: 2, x: 8.9, z: 32.2, label: 'Try the fire door', say: ['It says the alarm will sound. It has said so since 1974. You take its word for it.'] },
  { f: 3, x: 8, z: 13.3, label: 'Get your breath back', say: ['Thirty-seven stairs. No elevator. You have earned the third floor.', 'The skylight is the only thing up here that did not have to climb.', 'The railing has been polished by a hundred years of people pretending not to need it.'] },
];
/** Whether x, z is on the floor f: inside the outer walls and not over the stairs. */
export const onFloor = (f: 2 | 3, x: number, z: number) => x > X0 && x < X1 && z > Z0 && z < Z1 && !HOLES.some(h => h.f === f && x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1);
/** The whole stretches of a wall between its gaps. */
export function runs(w: Pick<Wall, 'a' | 'b' | 'gaps'>): [number, number][] { const o: [number, number][] = []; let at = w.a; for (const g of [...w.gaps].sort((p, q) => p.a - q.a)) { if (g.a > at) o.push([at, g.a]); at = g.b; } if (w.b > at) o.push([at, w.b]); return o; }
/** The rooms of the plan, for a lamp in the middle of each. */
export const ROOMS: Cell[] = [BATH18, BATH11, BATH14, BATH17, EAT, BOOKS, R18, R11, R14, R17, BATH10, R1, R2, R3, R5, R8, R15, R10, H2, H3];
/** The floor with the stairwell left out, in four pieces. */
export const sheet = (f: 2 | 3, x0 = X0, z0 = Z0, x1 = X1, z1 = Z1): [number, number, number, number][] => { const h = HOLES.find(h => h.f === f)!, a = Math.max(x0, h.x0), b = Math.min(x1, h.x1), c = Math.max(z0, h.z0), d = Math.min(z1, h.z1); return (a >= b || c >= d ? [[x0, z0, x1, z1]] : [[x0, z0, a, z1], [b, z0, x1, z1], [a, z0, b, c], [a, d, b, z1]] as [number, number, number, number][]).filter(q => q[2] - q[0] > .01 && q[3] - q[1] > .01) as [number, number, number, number][]; };

/** Everything to bump into: middle, size and turn. What reaches above the eyes goes up to the ceiling, or the camera slips into it. */
export interface Solid { x: number; y: number; z: number; w: number; h: number; d: number; r?: number; low?: boolean }
export function solids(): Solid[] {
  const L: Solid[] = [], box = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, low?: boolean) => { if (x1 - x0 > .01 && z1 - z0 > .01 && y1 - y0 > .01) L.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, w: x1 - x0, h: y1 - y0, d: z1 - z0, low }); }, up = F3 + CEIL, [A, B] = FLIGHTS;
  box(-.2, -.2, X0, D + .2, 0, up); box(X1, -.2, W + .2, D + .2, 0, up); box(-.2, -.2, W + .2, Z0, 0, up); box(-.2, Z1, W + .2, D + .2, 0, up); box(X0, Z0, X1, Z1, up, up + .3); box(A.x0 - .2, -.2, A.x1 + .2, A.z0 + .1, -.4, 0);
  for (const [a, b, c, d] of sheet(2)) box(a, b, c, d, F2 - .3, F2); for (const [a, b, c, d] of sheet(3)) box(a, b, c, d, F2 + CEIL, F3); for (const s of [A.x0 - .1, A.x1]) box(s, Z0, s + .1, A.z1, 0, F2 - .3); box(A.x0, A.z1, A.x1, A.z1 + .1, 0, F2 - .3);
  // railings round the holes
  for (const x of [A.x0 - .04, A.x1]) box(x, Z0, x + .04, A.z1, F2, F2 + 1, true); for (const x of [B.x0 - .04, B.x1]) box(x, B.z0, x + .04, B.z1, F3, F3 + 1, true); box(B.x0, B.z0 - .04, B.x1, B.z0, F3, F3 + 1, true);
  for (const v of WALLS) { const y = floorY(v.f), put = (a: number, b: number, y0: number) => v.way === 'x' ? box(a, v.at - T / 2, b, v.at + T / 2, y + y0, y + CEIL) : box(v.at - T / 2, a, v.at + T / 2, b, y + y0, y + CEIL); for (const [a, b] of runs(v)) put(a, b, 0); for (const g of v.gaps) put(g.a, g.b, g.k === 'shut' ? 0 : HEAD); }
  for (const q of ITEMS) { const e = PIECES[q.k]; if (e?.flat || e?.wall || e?.small || AIR.has(q.k)) continue; const [w, d, h] = size(q), y = floorY(q.f), tall = h > 1.5; L.push({ x: q.x, y: y + (tall ? CEIL : h) / 2, z: q.z, w: Math.max(.1, w - .06), h: tall ? CEIL : h, d: Math.max(.1, d - .06), r: q.r, low: !tall }); }
  return L;
}
