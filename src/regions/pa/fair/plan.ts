/** Where everything of the county fair stands, and how its rides move. Plain numbers and functions, no three.js: the tests read this too.
 *  Real, from the county's own plan of the grounds: the carnival's field west of the lot, the stage, the grandstand, the show pen, which hall is which and the gates' colors. A guess: where each ride stands on that field,
 *  what is in which tent, and the stock tent itself, which stands in for the barns beside it. Made up: the carnival, all names, prices and people. Prices follow the real fair where it prints them: a wristband was $35 before the fair in 2026. */
import { BOOTHS, type P2 } from './ground';

/** The carnival: a made-up company. */ export const SHOW = 'Tidewheel Amusements';
export const FARE = 5, BAND = 35, PLAY = 3;
/** Hours the carnival and the booths are open; the real carnival runs from noon to ten. */ export const OPEN: [number, number] = [9, 22];
/** Where visitors arrive: on the way from the lot into the midway, with the wheel ahead. */ export const GATE = { x: -3545, z: 111.4 };
export const MID = { x: -3540, z: 120 };
const row = Math.atan2(-.506, .862);
/** The booths' two ways to look: down the lot, or up to the trees. */ export const DOWN = row, UP = row + Math.PI;

export interface Booth { x: number; z: number; yaw: number; n: string; c: string; /** A trailer with a hatch, or a tent with a table. */ k: 'van' | 'tent'; /** What one buys, its price and what the seller says. */ buy?: [string, number, string]; }
const spots = Object.values(BOOTHS), B = (i: number, yaw: number, n: string, c: string, k: Booth['k'], buy?: Booth['buy']): Booth => ({ x: spots[i][0], z: spots[i][1], yaw, n, c, k, buy });
// integer keys come out in rising order, so the booths are looked up by place
const by = (x: number, z: number) => spots.findIndex(p => Math.hypot(p[0] - x, p[1] - z) < .5);
export const STALLS: Booth[] = [
  B(by(-3525, 81), DOWN, 'KETTLE CORN', '#e0a12f', 'tent', ['bag of kettle corn', 8, 'Sweet, salty, gone by the parking lot.']), B(by(-3519.6, 84.3), DOWN, 'LEMONADE', '#f0c93a', 'tent', ['lemonade', 6, 'Squeezed right there. Mostly.']),
  B(by(-3530.2, 89.9), UP, 'ELEPHANT EARS', '#c8402f', 'van', ['elephant ear', 9, 'Bigger than your head. Cinnamon everywhere.']), B(by(-3524.5, 93.2), UP, 'CURLY FRIES', '#d9702a', 'van', ['tray of curly fries', 9, 'One potato, a mile long.']), B(by(-3518.5, 96.6), UP, 'GYROS', '#2f6fb3', 'van', ['gyro', 13, 'Extra sauce. Extra napkins.']), B(by(-3512.9, 100), UP, 'TACOS', '#3c8f6a', 'van', ['plate of tacos', 12, 'Three of them. For now.']), B(by(-3506.9, 103.3), UP, 'CORN DOGS', '#d9a52a', 'van', ['corn dog', 8, 'Lunch on a stick.']), B(by(-3501.2, 106.5), UP, 'HOT SCONES', '#b5432f', 'van', ['raspberry scone', 5, 'Butter, jam, and a line out the gate.']),
  B(by(-3533.2, 94.4), DOWN, 'TIE-DYE', '#7a4fa3', 'tent'), B(by(-3527.2, 97.8), DOWN, 'WOOD BOWLS', '#8a5a33', 'tent'), B(by(-3521.5, 101.2), DOWN, 'BURGERS', '#a8322a', 'van', ['cheeseburger', 12, 'Grilled by somebody’s uncle.']), B(by(-3515.3, 104.8), DOWN, 'COTTON CANDY', '#d968a0', 'van', ['cotton candy', 7, 'Pink air, two fistfuls of it.']), B(by(-3509.6, 107.9), DOWN, 'LOCAL HONEY', '#d99a2a', 'tent'), B(by(-3504.1, 111.1), DOWN, 'STRAW HATS', '#c9a95a', 'tent'),
  B(by(-3526.2, 110.1), UP, 'FACE PAINT', '#2f8f9f', 'tent'), B(by(-3520.4, 113.4), UP, 'QUILT RAFFLE', '#35506b', 'tent'), B(by(-3514.5, 116.8), UP, 'SHAVED ICE', '#3f9fd0', 'van', ['shaved ice', 6, 'Blue flavor. Blue tongue.']),
];
export const BOOTH = { w: 4.2, d: 3 };

/** The midway. */
export const WHEEL = { x: -3622, z: 106, R: 8.6, hub: 10.4, n: 12, drop: 1.25 }, CAROUSEL = { x: -3568, z: 142, r: 6, n: 16 }, SWINGS = { x: -3590, z: 99, arm: 4, top: 7.4, chain: 6.3, n: 14 }, SLIDE = { x: -3625, z: 125, len: 21, w: 5, h: 7 };
export const TICKETS = { x: -3557, z: 104.4, yaw: 0 }, BELL = { x: -3580.5, z: 118.6, yaw: Math.PI }, BOTTLES = { x: -3570.5, z: 119, yaw: Math.PI }, DUCKS = { x: -3561.5, z: 119, yaw: Math.PI }, GAME = { w: 5, d: 3 };
/** The midway's way in, across the visitors' way. */ export const ARCH = { x: -3551.5, z: 111.2, w: 9 };
/** The county's side of it: over the drive at the gate in the fence, turned to whoever comes from the road. */ export const ENTRY = { x: -3455, z: 27, yaw: 2.761, w: 9.2 };
/** The halls and barns by the county's plan, on the end that faces the midway: name, middle of that wall, which way it looks, width of the board, height of the eaves above the ground. */
export const HALLS: [string, number, number, number, number, number][] = [
  ['HOME ARTS', -3415.8, 66.9, 1.011, 7, 4.8], ['SCONES', -3424.8, 85.1, 1.029, 4, 2.7], ['FLORAL', -3430.2, 93.4, 1.028, 4.5, 2.5], ['MERCHANTS', -3435.4, 108, 1.014, 6.5, 2.9], ['EXPO', -3453.1, 135.4, 1.031, 4.5, 4.2], ['KITCHEN', -3461.8, 150.4, 1.029, 5, 2.5], ['ARTS', -3469.6, 163.4, 1.028, 4.5, 2.9], ['AGRICULTURE', -3477.6, 176.6, 1.029, 6.5, 2.8],
  ['CATS', -3398.9, 57.7, -2.087, 3.5, 3.2], ['DOGS', -3384.5, 80.6, -2.115, 3.5, 3], ['HORSES 1', -3393.1, 94, -2.122, 5, 2.5], ['HORSES 2', -3401.8, 109.9, -2.121, 5, 3.2], ['CATTLE', -3388.7, 142.6, -2.112, 5, 3.1], ['RABBITS & POULTRY', -3400.3, 160.1, -2.124, 6, 3.3], ['LLAMAS & GOATS', -3407.9, 175, -2.098, 6, 3.2], ['SHEEP', -3416, 188, -2.116, 4.5, 3.5],
];
/** The gates' boards, beside the drives (the red gate has the arch): name, color, place, which way it looks. */ export const GATES: [string, string, number, number, number][] = [['BLUE GATE', '#2f5f9f', -3395.3, 53.4, 2.696], ['YELLOW GATE', '#c9921f', -3661.4, 142.5, -1.82]];
/** The stock tent on the lawn between the barns: middle, the way it runs, size. */
export const TENT = { x: -3425, z: 183, dx: -.53, dz: .848, len: 24, w: 10 };
/** A place in the stock tent: s along it, t across it (to the east). */ export const inTent = (s: number, t: number): P2 => [TENT.x + TENT.dx * s + TENT.dz * t, TENT.z + TENT.dz * s - TENT.dx * t];
/** Ground of the arena where cars and horses run: middle, half sizes, and the way its long side runs. */
export const ARENA = { x: -3528, z: 224, a: 30, b: 21, dx: .961, dz: .276 };
/** Sign-up for the derby, by the arena's east gate. */ export const PIT = { x: -3480.5, z: 211.5 };
export type RideId = 'wheel' | 'carousel' | 'swings' | 'slide';
export interface Ride { id: RideId; n: string; t: string; /** Where one gets on. */ at: P2; /** Seconds a ride lasts. */ len: number; /** Radius of the ground it needs. */ r: number; x: number; z: number }
export const RIDES: Ride[] = [
  { id: 'wheel', n: 'Ridge View Wheel', t: 'On a clear day the top is as close as you get to Hurricane Ridge for five dollars.', at: [WHEEL.x + 3.2, WHEEL.z], len: 62, r: 10, x: WHEEL.x, z: WHEEL.z },
  { id: 'carousel', n: 'Merry-Go-Orca', t: 'Horses, orcas and one very fast salmon.', at: [CAROUSEL.x, CAROUSEL.z - 7.4], len: 40, r: 6.6, x: CAROUSEL.x, z: CAROUSEL.z },
  { id: 'swings', n: 'Kelp Swings', t: 'Hold on to your hat.', at: [SWINGS.x + 5, SWINGS.z + 9], len: 42, r: 9.6, x: SWINGS.x, z: SWINGS.z },
  { id: 'slide', n: 'Big Bluff Slide', t: 'Sit on the sack. Do not think about it.', at: [SLIDE.x + 3.6, SLIDE.z + 3], len: 9, r: 0, x: SLIDE.x, z: SLIDE.z + SLIDE.len / 2 },
];
export interface Seat { x: number; y: number; z: number; yaw: number }
/** How fast a ride turns, 0 to 1, t seconds after it set off: it gathers speed, runs, and slows down. */
export const pace = (t: number, len: number) => { const e = (k: number) => { const q = Math.max(0, Math.min(1, k)); return q * q * (3 - 2 * q); }; return e(t / 5) * e((len - t) / 6); };
/** Seat i of the wheel when it stands at angle a (0: seat 0 at the bottom): where the floor of the gondola is, above the ground at the hub. Riders look south, over the fair to the mountains. */
export function onWheel(i: number, a: number): Seat { const q = a + i / WHEEL.n * Math.PI * 2; return { x: WHEEL.x, y: WHEEL.hub - Math.cos(q) * WHEEL.R - WHEEL.drop, z: WHEEL.z + Math.sin(q) * WHEEL.R, yaw: 0 }; }
/** An animal of the carousel: even ones run outside. y is the saddle's rise and fall. */
export function onCarousel(i: number, a: number): Seat & { r: number } { const q = a + i / CAROUSEL.n * Math.PI * 2, r = i % 2 ? 3.5 : 5; return { x: CAROUSEL.x + Math.sin(q) * r, y: Math.sin(a * 3 + i * 1.9) * .2, z: CAROUSEL.z + Math.cos(q) * r, yaw: q + Math.PI / 2, r }; }
/** How far the chains of the swings lean out when it turns at w radians a second. */
export function lean(w: number) { let f = 0; for (let i = 0; i < 24; i++) f = f * .5 + Math.atan(w * w * (SWINGS.arm + SWINGS.chain * Math.sin(f)) / 9.81) * .5; return f; }
/** The arms rise as it speeds up. */ export const SPIN = 1.02, liftOf = (w: number) => 1.8 * (w / SPIN) ** 2;
export function onSwings(i: number, a: number, w: number, f = lean(w)): Seat { const q = a + i / SWINGS.n * Math.PI * 2, r = SWINGS.arm + SWINGS.chain * Math.sin(f); return { x: SWINGS.x + Math.sin(q) * r, y: SWINGS.top + liftOf(w) - SWINGS.chain * Math.cos(f), z: SWINGS.z + Math.cos(q) * r, yaw: q + Math.PI / 2 }; }
/** Height of the slide s metres from its top end: three waves on the way down. */
export const slideY = (s: number) => { const k = Math.max(0, Math.min(1, s / SLIDE.len)); return SLIDE.h * (1 - k) ** 1.15 + Math.sin(k * Math.PI * 6) * .42 * Math.sin(k * Math.PI) + .22; };
/** One step down the slide: metres gone and speed. */
export function slip(s: number, v: number, dt: number): [number, number] { const g = (slideY(s + .15) - slideY(s - .15)) / .3, a = -9.81 * g / Math.hypot(1, g) - .9 - .035 * v * v; const w = Math.max(.9, v + a * dt); return [s + w * dt, w]; }

/** The bell: how high the puck goes for a blow at power p (0 to 1). It rings from .93 on. */ export const RING = .93, puck = (p: number) => Math.min(1, p / RING);
/** The strength meter t seconds in: up and down, faster each time. */ export const meter = (t: number) => { const q = (t * (.75 + t * .05)) % 2; return q < 1 ? q ** 1.6 : (2 - q) ** 1.6; };
/** The six bottles of a pyramid: across and up, in bottles. */ export const PINS: P2[] = [[-1, 0], [0, 0], [1, 0], [-.5, 1], [.5, 1], [0, 2]];
/** Which bottles fall to a ball that comes in at u (in bottles from the middle) and height h: those it meets, and whatever stood on them. */
export function knock(up: boolean[], u: number, h: number): boolean[] { const down = PINS.map(([a, b], i) => up[i] && Math.abs(a - u) < .72 && Math.abs(b + .5 - h) < .75); PINS.forEach(([a, b], i) => { if (up[i] && !down[i] && b && PINS.some(([c, d], j) => d === b - 1 && Math.abs(c - a) < .6 && (down[j] || !up[j]))) down[i] = true; }); return up.map((q, i) => q && !down[i]); }

/** What the visitor card asks for, each once. */
export const CARD: [string, string][] = [['ride', 'Go on a ride'], ['food', 'Eat something fried'], ['game', 'Play a midway game'], ['barn', 'Meet four kinds of animals'], ['derby', 'See or drive the derby']];
/** Where people walk: lines along the lot, the midway, the grandstand and the barns. */
export const WALKS: P2[][] = [
  [[-3531, 85.3], [-3522, 88.6], [-3510, 95.6], [-3498.6, 102.4], [-3497.5, 111.5], [-3506, 116.2], [-3518, 107.2], [-3525.6, 102.8], [-3530, 100.2], [-3534.6, 98.2], [-3537.6, 95.4], [-3536.6, 88]],
  [[-3530.8, 112], [-3536, 114.6], [-3546, 112.4], [-3556, 110.8], [-3578, 112.4], [-3602, 113], [-3612, 119], [-3603, 111.4], [-3578, 110.4], [-3546, 110.6], [-3536, 110.6]],
  [[-3498, 117.5], [-3511, 139], [-3524, 160], [-3511, 173], [-3483, 186], [-3472, 197], [-3470, 194.5], [-3480.6, 183.8], [-3509, 170.5], [-3520.5, 159.5], [-3508, 138], [-3495.5, 117]],
  [[-3478, 187], [-3465, 163], [-3451, 140.6], [-3434.5, 150.6], [-3434.2, 160.5], [-3428, 167.4], [-3417.8, 169.8], [-3418.6, 172.8], [-3432.4, 194.9], [-3436.5, 210], [-3444, 219], [-3460, 206]],
];
