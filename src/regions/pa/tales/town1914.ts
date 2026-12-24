/** Front and Laurel just before the 1914 regrade, as numbers: the ground, the ridge called the Hogback, and what stood where. Read off the Sanborn fire insurance map of June 1911
 *  (sheet 4, Library of Congress), which gives each building's outline, floors, height in feet and use. docs/pa-history.md says what is measured and what is a guess.
 *  Everything here is in feet, as on the map: X runs east along Front Street from the middle of Laurel, Y runs south from the middle of Front. No Three.js, so tests can read it. */
export const FT = .3048;
/** Where the set stands: on open water, far from today's town, so that nothing of today is in the way. Turned as the real streets are, so the mountains and the sun sit right. */
export const C = { x: 2600, z: -1700 }, TURN = .5568;
/** The same corner on today's map, for the mountains and the harbor behind the set. */
export const TODAY = { x: -142.98, z: -178.33 };
const ca = Math.cos(TURN), sa = Math.sin(TURN), LAKE = .96;
export const at = (X: number, Y: number) => ({ x: C.x + (X * ca - Y * sa) * FT, z: C.z + (X * sa + Y * ca) * FT });
export const back = (x: number, z: number): [number, number] => { const a = (x - C.x) / FT, b = (z - C.z) / FT; return [a * ca + b * sa, b * ca - a * sa]; };
/** A direction given on the map (0 = south, 90 = east) as the player's yaw. */
export const yaw = (deg: number) => { const a = deg / 57.2958, X = Math.sin(a), Y = Math.cos(a); return Math.atan2(X * ca - Y * sa, X * sa + Y * ca); };
/** The map's heights as heights in the game. The map's zero is taken to be low tide, and the tide is in: 7 feet up. */
export const up = (h: number) => LAKE + (h - 7) * FT;

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t)), ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** Laurel is 66 feet wide and its middle is X = 0. Oak and Lincoln are the next streets west and east. */
export const HALF = 33, OAK = -566, LINCOLN = 516, FRONT = 18, WALK = 12;
/** First Street climbs from Oak to Lincoln: 20, 30 and 50 feet on the map. */
export const first = (X: number) => X < 0 ? lerp(30, 20, X / OAK) : lerp(30, 50, X / LINCOLN);
/** The foot of the ridge, "bottom line of steep ridge" on the map, from Lincoln round its west end and back. */
export const RIDGE: [number, number][] = [[1400, 78], [504, 82], [466, 82], [430, 92], [390, 107], [339, 122], [298, 133], [263, 147], [222, 160], [187, 176], [156, 194], [134, 216], [126, 236], [136, 255], [167, 274], [197, 292], [247, 299], [318, 301], [369, 303], [430, 313], [487, 326], [1400, 326]];
const seg = (x: number, y: number, a: number[], b: number[]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
/** How far a point is inside the foot of the ridge, in feet. 0 outside. */
export function inRidge(X: number, Y: number) {
  if (X < 120 || Y < 70 || Y > 330) return 0; let c = false, d = 1e9; for (let i = 0, j = RIDGE.length - 1; i < RIDGE.length; j = i++) { const p = RIDGE[i], q = RIDGE[j]; if ((p[1] > Y) !== (q[1] > Y) && X < (q[0] - p[0]) * (Y - p[1]) / (q[1] - p[1]) + p[0]) c = !c; if (X < 1300) d = Math.min(d, seg(X, Y, p, q)); } return c ? d : 0;
}
/** The ridge above the ground around it. The map says it was steep and not how high it was: 44 feet is a guess, a little under the 60-foot bluff behind it. */
export const TALL = 44;
const rough = (X: number, Y: number) => Math.sin(X * .11 + Y * .05) * .5 + Math.sin(Y * .17 - X * .07) * .35 + Math.sin(X * .31 + 1) * Math.sin(Y * .29) * .3;
export function ridge(X: number, Y: number) { const d = inRidge(X, Y); if (!d) return 0; const h = TALL * (1 - Math.exp(-d / 34)) * 1.12, cut = 1 - ease((60 - Math.abs(X - LINCOLN)) / 34); return Math.max(0, (Math.min(h, TALL) + rough(X, Y) * Math.min(2.4, d * .12)) * cut); }
/** Bare ground in feet. left is how much of the ridge still stands. */
export function land(X: number, Y: number, left = 1) {
  if (Y < -40) { const n = -Y - 40; return n < 95 ? lerp(FRONT, 7, n / 95) - (n > 4 ? 1.2 * Math.min(1, n / 30) : 0) : 5.8 - (n - 95) * .085; }
  if (Y <= 40) return FRONT; const f = first(X); if (Y < 340) return lerp(FRONT, f, (Y - 40) / 300) + (left ? ridge(X, Y) * left : 0); if (Y <= 420) return f;
  const top = 92, foot = lerp(520, 480, X / 400); return Y < foot ? f + (Y - 420) * .05 : lerp(f + 4, top, ease((Y - foot) / 95)) + Math.max(0, Y - foot - 95) * .03 + rough(X, Y);
}
/** Streets, as mud. */
export const street = (X: number, Y: number) => Math.abs(Y) < 40 || Y > 340 && Y < 420 || (Math.abs(X) < HALF || Math.abs(X - OAK) < HALF || Math.abs(X - LINCOLN) < HALF) && Y > -40 && Y < 420;

/** What a front shows on the street: a shop with big windows, an office, a hotel, a saloon with its windows curtained, a stable or shop with big doors, a house, or a hall. */
export type Kind = 'shop' | 'office' | 'hotel' | 'saloon' | 'barn' | 'house' | 'hall';
export interface Building { x0: number; x1: number; y0: number; y1: number; /** Feet to the roof. */ h: number; st: number; k: Kind; /** The painted sign. The map gives the trade; the shops' own names are left out. */ sign: string; /** Which side its front is on. */ f: 'N' | 'S' | 'E' | 'W'; brick?: 1 | 2 /* 2 is concrete */; porch?: 1; awn?: 1 }
type Row = [number, number, number, number, number, number, Kind, string, Partial<Building>?];
const row = (f: Building['f'], ox: number, L: Row[], up_: (a: number, b: number) => [number, number]): Building[] => L.map(([a, b, c, d, h, st, k, sign, o]) => { const [y0, y1] = up_(c, d); return { x0: a + ox, x1: b + ox, y0, y1, h, st, k, sign, f, ...o }; });
const south = (c: number, d: number): [number, number] => [c + 40, d + 40], north = (c: number, d: number): [number, number] => [-40 - d, -40 - c];
/** Block by block. In the rows, the first two numbers are feet along the street and the next two feet back from it. */
export const TOWN: Building[] = [
  // south side of Front, Oak to Laurel
  ...row('N', -533, [
    [0, 50, 0, 80, 16, 1, 'shop', 'BOOTS & SHOES · CLOTHING', { brick: 1, awn: 1 }], [54, 68, 0, 35, 10, 1, 'office', 'OFFICE'], [68, 81, 0, 35, 10, 1, 'shop', 'COBBLER'], [84, 98, 0, 69, 10, 1, 'saloon', 'CIGARS · BOWLING'], [99, 124, 0, 65, 28, 2, 'shop', 'GENERAL STORE', { awn: 1 }], [124, 149, 0, 65, 28, 2, 'shop', 'FURNISHINGS'],
    [151, 163, 0, 31, 10, 1, 'shop', 'BARBER'], [178, 199, 0, 80, 15, 1, 'shop', 'BAKERY', { awn: 1 }], [200, 250, 0, 60, 40, 3, 'hotel', 'HOTEL', { porch: 1 }], [251, 275, 0, 60, 24, 2, 'shop', 'BOOTS & SHOES'], [275, 299, 0, 60, 25, 2, 'shop', 'DRUGS', { awn: 1 }], [299, 325, 0, 64, 15, 1, 'shop', 'CONFECTIONERY · CIGARS', { awn: 1 }], [325, 349, 0, 64, 15, 1, 'shop', 'CLOTHING'],
    [349, 399, 9, 62, 22, 2, 'hotel', 'HOTEL · ROOMS'], [400, 426, 0, 49, 25, 2, 'shop', 'DRUGS'], [426, 450, 0, 49, 25, 2, 'office', 'OFFICES'], [451, 461, 0, 30, 11, 1, 'shop', 'CANDY'], [461, 478, 0, 42, 11, 1, 'shop', 'BARBER · BATHS'], [478, 500, 0, 42, 24, 2, 'office', 'LAND OFFICE'],
    [60, 92, 96, 134, 9, 1, 'barn', ''], [205, 240, 96, 132, 10, 1, 'barn', ''], [300, 340, 104, 138, 12, 1, 'barn', '']], south),
  ...row('E', -533, [[455, 500, 48, 69, 22, 2, 'office', 'OFFICE'], [440, 500, 69, 91, 22, 2, 'barn', 'GARAGE'], [430, 500, 92, 114, 23, 2, 'shop', 'STEAM LAUNDRY']], south),
  // its First Street side
  ...row('S', -533, [[0, 38, 238, 300, 14, 1, 'barn', 'BLACKSMITH · WAGONS'], [69, 98, 236, 300, 18, 1, 'office', 'TELEPHONE'], [99, 126, 225, 300, 25, 2, 'barn', 'WAGONS · PAINTING'], [198, 249, 200, 300, 20, 2, 'barn', 'STABLE'], [349, 399, 199, 300, 16, 1, 'shop', 'HARDWARE · FURNITURE', { brick: 2 }], [454, 499, 230, 300, 18, 1, 'shop', 'TIN SHOP']], south),
  // south side of Front, Laurel to Lincoln, with the ridge behind
  ...row('N', 33, [
    [0, 27, 0, 55, 28, 2, 'office', 'BANK', { brick: 1 }], [27, 54, 0, 55, 28, 2, 'shop', 'GROCERY', { awn: 1 }], [55, 67, 0, 77, 30, 2, 'shop', 'JEWELRY'], [67, 79, 0, 77, 30, 2, 'office', 'OFFICE'], [79, 109, 0, 77, 30, 2, 'hall', 'THEATER · GROCERY'], [109, 135, 0, 77, 30, 2, 'shop', 'DRUGS', { awn: 1 }], [136, 155, 0, 60, 14, 1, 'office', 'POST OFFICE'], [159, 184, 0, 40, 10, 1, 'shop', 'MEATS'],
    [248, 270, 0, 71, 24, 2, 'saloon', 'SALOON'], [271, 302, 0, 71, 26, 2, 'hotel', 'HOTEL', { porch: 1 }], [333, 357, 0, 50, 28, 2, 'shop', 'DRY GOODS · MILLINERY', { awn: 1 }], [397, 421, 0, 42, 12, 1, 'barn', 'LUMBER']], south),
  ...row('W', 33, [[0, 40, 55, 77, 14, 1, 'office', 'OFFICE'], [0, 48, 78, 137, 15, 1, 'shop', 'DRY GOODS · CLOTHING'], [0, 49, 168, 193, 16, 1, 'office', 'PRINTING']], south),
  ...row('S', 33, [[0, 51, 194, 300, 35, 2, 'office', 'BANK', { brick: 2 }]], south),
  // south of First, up to the bluff
  ...row('N', 33, [[0, 37, 381, 420, 26, 2, 'hall', 'CITY HALL'], [54, 80, 385, 425, 16, 1, 'house', ''], [96, 126, 384, 420, 14, 1, 'shop', 'PLUMBING'], [164, 184, 388, 412, 11, 1, 'office', 'CITY JAIL', { brick: 2 }], [214, 240, 386, 420, 20, 2, 'house', ''], [268, 292, 386, 418, 16, 1, 'house', '']], south),
  ...row('N', -533, [[60, 88, 388, 424, 20, 2, 'house', ''], [130, 156, 386, 418, 15, 1, 'house', ''], [210, 238, 388, 422, 20, 2, 'house', ''], [300, 326, 386, 418, 15, 1, 'house', ''], [400, 430, 383, 420, 18, 1, 'shop', 'UNDERTAKER'], [440, 466, 383, 418, 16, 1, 'shop', 'PHOTO GALLERY']], south),
  // the waterfront, on piles over the beach: Oak to Laurel
  ...row('S', -533, [
    [0, 29, 2, 69, 25, 2, 'saloon', 'SALOON · RESTAURANT'], [30, 62, 2, 72, 15, 1, 'shop', 'HARDWARE'], [62, 93, 2, 113, 18, 1, 'hall', 'SKATING RINK'], [93, 121, 2, 145, 35, 2, 'hall', 'PLANING MILL · LODGE'], [124, 148, 2, 66, 14, 1, 'shop', 'MUSICAL INSTRUMENTS'], [149, 172, 2, 60, 22, 2, 'office', 'SAMPLE ROOM'], [173, 198, 2, 70, 24, 2, 'saloon', 'SALOON'], [199, 224, 2, 70, 14, 1, 'saloon', 'POOL'], [226, 250, 2, 64, 15, 1, 'shop', 'RESTAURANT', { awn: 1 }], [252, 276, 2, 70, 24, 2, 'saloon', 'SALOON'],
    [300, 376, 2, 84, 40, 3, 'hotel', 'ROOMS · LODGING', { porch: 1 }], [378, 394, 2, 40, 12, 1, 'shop', 'BARBER'], [395, 412, 2, 44, 13, 1, 'shop', 'TAILOR'], [414, 438, 2, 66, 22, 2, 'saloon', 'CIGARS · LIQUORS'], [439, 460, 2, 60, 14, 1, 'saloon', 'POOL'], [462, 498, 2, 78, 30, 2, 'hotel', 'HOTEL', { porch: 1 }]], north),
  // and Laurel to Lincoln
  ...row('S', 33, [
    [6, 32, 0, 80, 25, 2, 'shop', 'CLOTHING'], [33, 48, 0, 50, 14, 1, 'office', 'OFFICE'], [49, 67, 0, 48, 13, 1, 'office', 'TELEGRAPH'], [69, 88, 0, 96, 26, 2, 'hall', 'MOVING PICTURES'], [89, 106, 0, 60, 22, 2, 'office', 'OFFICE'], [107, 131, 0, 70, 15, 1, 'shop', 'CROCKERY · JEWELRY', { awn: 1 }], [132, 152, 0, 54, 13, 1, 'shop', 'MILLINERY'], [153, 178, 0, 121, 24, 2, 'office', 'SAMPLE ROOM'], [180, 200, 0, 50, 13, 1, 'shop', 'MILLINERY', { awn: 1 }], [202, 222, 0, 56, 14, 1, 'shop', 'NOTIONS'],
    [224, 246, 0, 60, 15, 1, 'shop', 'RESTAURANT'], [272, 296, 0, 76, 28, 2, 'shop', 'GROCERY', { awn: 1 }], [297, 315, 0, 50, 13, 1, 'shop', 'MEATS'], [316, 331, 0, 44, 13, 1, 'office', 'OFFICE'], [333, 353, 0, 64, 22, 2, 'shop', 'TEA · COFFEE'], [354, 378, 0, 60, 14, 1, 'shop', 'CONFECTIONERY'], [396, 418, 0, 56, 14, 1, 'shop', 'REPAIRS'], [424, 448, 0, 60, 15, 1, 'barn', 'STORAGE']], north),
  // along the Laurel Street wharf
  ...row('E', -533, [[466, 500, 92, 128, 14, 1, 'shop', 'FISH'], [450, 500, 134, 190, 20, 2, 'barn', 'LIVERY & FEED']], north), ...row('W', 33, [[0, 36, 88, 122, 15, 1, 'barn', 'HAY'], [0, 30, 124, 148, 13, 1, 'shop', 'TAILOR'], [0, 32, 150, 176, 14, 1, 'shop', 'CREAMERY'], [0, 40, 180, 226, 18, 1, 'barn', 'FLOUR & FEED']], north)
];
/** How far out the wharf at the end of Laurel goes, and where the ends of the walkable town are. */
export const WHARF = -300, EDGE = { x0: -540, x1: 490, y0: -146, y1: 436 };

/** The hose stands in an empty lot on the south side of Front, with the west end of the ridge ahead. The nozzle is a step in front of the player. */
export const STAND = { X: 250, Y: 66 }, NOZZLE = { X: 254.5, Y: 70 }, CREW = { X: 236, Y: 52 };
/** Lumps of the ridge, from the bottom up. Each one washed down is a foot of street. */
export const CLODS: [number, number][] = [[204, 184], [230, 172], [256, 162], [282, 153], [306, 146], [212, 200], [238, 188], [264, 179], [290, 170], [314, 162], [226, 212], [252, 205], [278, 195], [302, 187]];
/** The street once it is up: the fill between the walls, which leave the sidewalks down where they were. */
export const RAISED = FRONT + CLODS.length, CURB = 27;
/** Things to stop and read on the way along Front Street. All of it is on the map. */
export const SIGHTS: { X: number; Y: number; n: string; t: string[] }[] = [
  { X: 112, Y: -30, n: 'the picture house', t: ['*|MOVING PICTURES, painted across the whole front.', '*|The building stands on posts. Between the floorboards you can hear the tide.'] },
  { X: 178, Y: 30, n: 'the post office', t: ['*|One floor, fourteen feet to the roof, and a plank walk to the door.', 'me|Fourteen feet. That’s how much they are about to raise the street.'] },
  { X: 47, Y: 30, n: 'the bank', t: ['*|One of the few brick fronts on the street. Nearly everything else is wood.', '*|There is a tide line on the bricks, about as high as your knee.'] }
];
export const ARRIVE = { X: -20, Y: 6 };
