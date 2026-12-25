/** The odd things hidden around Port Angeles: what each one is called, and where it is. Numbers only, so tests can check them. Nothing in the game points to them: no map mark, no
 *  hint, and the Odd page in the Today app only turns up once somebody has found one. They are jokes, not history, and all of them are made up. */
export type EggId = 'duck' | 'knock' | 'troll' | 'phone' | 'gnome' | 'serpent' | 'tall' | 'mail' | 'chair' | 'bell' | 'gull' | 'snowman';
export interface Egg { id: EggId; n: string; /** Said when it is found, and kept on the Odd page. */ t: string }
export const EGGS: Egg[] = [
  { id: 'duck', n: 'The duck that got big', t: 'The inn has not said whether it is a guest.' },
  { id: 'knock', n: 'Two bits', t: 'Somebody under the sidewalk knows how that one ends.' },
  { id: 'troll', n: 'Exact change', t: 'The bridge toll is one dollar. The troll keeps very good books.' },
  { id: 'phone', n: 'Wrong number', t: 'A pay phone, four hundred yards into old forest. It is not plugged in.' },
  { id: 'gnome', n: 'The gnome who travels', t: 'He has seen the whole county, and he did it in those boots.' },
  { id: 'serpent', n: 'Something in the strait', t: 'Probably logs. Four of them. Swimming.' },
  { id: 'tall', n: 'Somebody tall', t: 'Shy, large, and gone before anyone believes you.' },
  { id: 'mail', n: 'Mail for nobody', t: 'The flag was up, so somebody had to look.' },
  { id: 'chair', n: 'The best seat over town', t: 'One lawn chair, forty balloons, no flight plan.' },
  { id: 'bell', n: 'Thirteen o’clock', t: 'You counted. Nobody ever counts.' },
  { id: 'gull', n: 'A good place to sit', t: 'You held so still that a gull took you for a post.' },
  { id: 'snowman', n: 'He was facing the other way', t: 'He only moves when nobody is looking.' },
];
/** What one pays, and all of them together. server/book.js allows the same. */
export const CASH = 40, ALL = 600;

/** The inn's swimming pool, by the pool map data: its middle, and the level of the water. */ export const POOL = { x: 110.6, z: -70.6, y: 5.27 };
/** Presses until the duck has had enough. */ export const SQUEAKS = 7;
/** A sidewalk on Front Street by Laurel, where the street was raised in 1914 and the old ground floors are still below. */ export const GRATE = { x: -130, z: -158.2 };
/** The ravine floor under the West 8th Street bridge over Valley Creek. yaw: the way the troll's box faces. */ export const TROLL = { x: -1064, z: 317, yaw: 2.58 };
/** How far along the Heart of the Forest Trail the phone is, and how far to the side. */ export const PHONE = { hike: 'forest', s: 900, off: -13 };
/** Along the High Ridge Trail. */ export const SNOWMAN = { hike: 'high', s: 500, off: 5 };
/** Where the gnome goes, in order, and the postcard he leaves at each: it says where he is off to next. */
export const GNOME: { x: number; z: number; card: string }[] = [
  { x: 716, z: 818, card: '“Gone to see the art. They hang it on trees there. Back never.”' },
  { x: 952, z: 1506, card: '“Off to the far end of the Hook to watch the ships. Packed a sandwich.”' },
  { x: 166, z: -2590, card: '“Too much sea. Gone up to walk the rim of the ridge. Mind the deer.”' },
  { x: -4832.6, z: 16328.2, card: '“You followed me the whole way. Nobody has ever followed me. Thank you.”' },
];
/** Roadside woods on the way up to Hurricane Ridge. x, z: where he stands; one place a day. */
export const TALL: { x: number; z: number }[] = [{ x: -27, z: 8968 }, { x: -220, z: 5582 }, { x: 708, z: 6996 }];
/** Out in the strait, as far east as a boat can go. */ export const MAIL = { x: 2750, z: -2950 };
/** Over the harbor, well above any mast. */ export const CHAIR = { x: -500, y: 640, z: -1100 };
/** In front of the courthouse, and how near one has to be to hear the clock. */ export const COURT = { x: -160, z: 265, r: 170 };
/** Seconds between the strokes. */ export const STROKE = 2.3;

/** Where the thing in the strait is at a moment on the shared clock (seconds), and the way it swims. It goes back and forth on the open side of Ediz Hook. */
export function serpentAt(t: number) { const a = t / 260, x = 300 + Math.sin(a) * 900; return { x, z: -2950 + Math.sin(a * 2) * 60, yaw: Math.cos(a) >= 0 ? Math.PI / 2 : -Math.PI / 2 }; }
/** Dusk, night and fog are its hours. night: 0 to 1. */
export const serpentOut = (night: number, fog: boolean) => fog || night > .25;
/** Whether something is in view: how far it is from the middle of the picture, for a camera at c looking along f (length 1). near: metres. cos: of the angle allowed. */
export function sees(c: { x: number; y: number; z: number }, f: { x: number; y: number; z: number }, q: { x: number; y: number; z: number }, near: number, cos: number) {
  const x = q.x - c.x, y = q.y - c.y, z = q.z - c.z, d = Math.hypot(x, y, z); return d < near && (x * f.x + y * f.y + z * f.z) / (d || 1) > cos;
}
