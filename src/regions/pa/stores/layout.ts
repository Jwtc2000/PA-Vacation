/** What stands where in each store. Plain numbers and words only, so tests can walk the aisles without drawing anything (build.ts draws it).
 *  u is metres to the right of the door as you walk in, v is metres into the store. */
import { STORE_NAMES, KIOSK, type StoreId } from './names';
import { PLANS, type Plan } from './plans';

/** What a shelf holds; drawn in art.ts. */
export type Goods = 'cans' | 'cereal' | 'bottles' | 'jars' | 'chips' | 'bread' | 'rolls' | 'soap' | 'pills' | 'makeup' | 'books' | 'toys' | 'games' | 'paint' | 'boxes' | 'tools' | 'bulbs' | 'coffee' | 'pets' | 'garden' | 'shoes' | 'towels' | 'bait' | 'mugs' | 'bins' | 'novels';
export type Kind = 'gondola' | 'shelf' | 'cooler' | 'chest' | 'peg' | 'produce' | 'checkout' | 'counter' | 'case' | 'rack' | 'lumber' | 'pallet' | 'table' | 'chair' | 'sofa' | 'sign' | 'board' | 'menu' | 'tank' | 'carts' | 'plant' | 'chips' | 'bench' | 'mat' | 'tvs' | 'bulk' | 'machine' | 'canoe'
  /** For the diner, the movie house, the library and the marine life center. */ | 'partition' | 'screen' | 'seats' | 'drape' | 'glow' | 'booth' | 'stool' | 'jukebox' | 'poster' | 'mural' | 'aquarium' | 'pool' | 'desk' | 'rug' | 'bones' | 'pendant' | 'lamp' | 'popcorn';
/** Which way a fixture's front looks: 0 toward the door, 1 right, 2 away from the door, 3 left (as seen by someone walking in). */
export type Facing = 0 | 1 | 2 | 3;
export interface Fixture { k: Kind; u: number; v: number; /** Along its front, front to back, and height. */ w: number; d: number; h: number; r: Facing; goods?: Goods[]; text?: string; /** Height of its underside. */ y?: number; /** Nobody walks through it. */ solid: boolean }
export interface Spot { id: string; u: number; v: number; label: string; does: 'pay' | 'look' | 'sit'; /** For a seat: the way it faces. */ r?: Facing; y?: number; say?: string[] }
export interface Body { id: string; u: number; v: number; r: Facing; role: 'staff' | 'shopper'; anim: string; /** Paces between here and there. */ to?: [number, number] }
export interface Layout { plan: Plan; name: string; /** Look of the room. */ floor: 'tile' | 'wood' | 'concrete' | 'checker' | 'carpet'; wall: string; trim: string; /** The room is dark from this far in. */ dark?: number; fix: Fixture[]; spots: Spot[]; people: Body[] }

class Room {
  fix: Fixture[] = []; spots: Spot[] = []; people: Body[] = [];
  constructor(public p: Plan) { }
  add(k: Kind, u: number, v: number, w: number, d: number, h: number, r: Facing, more: Partial<Fixture> = {}) { this.fix.push({ k, u, v, w, d, h, r, solid: true, ...more }); return this; }
  /** Against a wall: from a to b along it (u for the back wall, v for the side walls). */
  wall(side: 'L' | 'R' | 'B' | 'F', k: Kind, a: number, b: number, d: number, h: number, more: Partial<Fixture> = {}) { const p = this.p, m = (a + b) / 2, w = b - a, g = .04; return side === 'L' ? this.add(k, -p.left + d / 2 + g, m, w, d, h, 1, more) : side === 'R' ? this.add(k, p.right - d / 2 - g, m, w, d, h, 3, more) : side === 'B' ? this.add(k, m, p.deep - d / 2 - g, w, d, h, 0, more) : this.add(k, m, .3 + d / 2 + g, w, d, h, 2, more); }
  /** Rows of double-sided shelves from the front of the store to the back, the first at u0 and then every `step` metres, each with a hanging sign over the aisle to its right. */
  aisles(u0: number, step: number, v0: number, v1: number, h: number, list: { text?: string; goods: Goods[] }[], y: number) { list.forEach((q, i) => { const u = u0 + i * step; this.add('gondola', u, (v0 + v1) / 2, v1 - v0, 1, h, i % 2 ? 1 : 3, { goods: q.goods }); if (q.text) this.add('sign', u + step / 2, v0 + .4, 2.3, .06, .5, 0, { text: q.text, y, solid: false }); }); return this; }
  /** Seats where somebody already sits cannot be taken. */
  taken() { this.spots = this.spots.filter(s => s.does !== 'sit' || !this.people.some(q => Math.hypot(q.u - s.u, q.v - s.v) < .45)); return this; }
  board(side: 'L' | 'R' | 'B' | 'F', at: number, w: number, y: number, text: string, h = .6) { return this.wall(side, 'board', at - w / 2, at + w / 2, .05, h, { text, y, solid: false }); }
  checkout(u: number, v: number, n: number) { return this.add('checkout', u, v, 2.6, .9, .95, 1, { text: String(n) }); }
  spot(id: string, u: number, v: number, label: string, does: Spot['does'], more: Partial<Spot> = {}) { this.spots.push({ id, u, v, label, does, ...more }); return this; }
  body(id: string, u: number, v: number, r: Facing, role: Body['role'], anim = 'Idle_Loop', to?: [number, number]) { this.people.push({ id, u, v, r, role, anim, to }); return this; }
  /** Seats somebody can take: does nothing to the furniture itself. */
  seat(u: number, v: number, r: Facing, label = 'Sit down') { return this.spot(`sit${this.spots.length}`, u, v, label, 'sit', { r }); }
  /** A diner booth against the left wall: two benches with a table between them. */
  booth(u: number, v: number) { this.add('table', u, v, 1.25, .7, .76, 0); for (const s of [-1, 1]) { this.add('booth', u, v + s * .78, 1.3, .56, 1.12, s < 0 ? 2 : 0); this.seat(u + .35, v + s * .7, s < 0 ? 2 : 0, 'Slide into the booth'); } return this; }
  /** A long reading table with a lamp and four chairs. */
  reading(u: number, v: number) { this.add('table', u, v, 1.1, 2.4, .76, 0).add('lamp', u, v, .3, .3, .42, 0, { y: .76, solid: false }); for (const s of [-1, 1]) for (const e of [-.6, .6]) { const r: Facing = s > 0 ? 3 : 1; this.add('chair', u + s * .82, v + e, .44, .44, .86, r, { solid: false }); this.seat(u + s * .82, v + e, r, 'Sit and read'); } return this; }
  /** A small table with chairs you can sit on, on the sides asked for. */
  table(u: number, v: number, sides: Facing[] = [1, 3]) { this.add('table', u, v, .75, .75, .76, 0); for (const s of sides) { const du = s === 1 ? 1 : s === 3 ? -1 : 0, dv = s === 2 ? 1 : s === 0 ? -1 : 0, r = ((s + 2) % 4) as Facing; this.add('chair', u + du * .72, v + dv * .72, .44, .44, .86, r, { solid: false }); this.spot(`sit${this.spots.length}`, u + du * .72, v + dv * .72, 'Sit down', 'sit', { r, y: .46 }); } return this; }
}

const make: Record<StoreId, (r: Room) => Pick<Layout, 'floor' | 'wall' | 'trim' | 'dark'>> = {
  grocery(r) {
    r.aisles(1.5, 3.7, 12, 27.5, 1.9, [{ text: '1  Cereal & regret', goods: ['cereal', 'cereal', 'boxes'] }, { text: '2  Soup, probably', goods: ['cans', 'jars', 'cans'] }, { text: '3  Chips. All of them.', goods: ['chips', 'bottles', 'chips'] }, { text: '4  Paper & panic', goods: ['rolls', 'soap', 'towels'] }, { text: '5  Pets & their staff', goods: ['pets', 'cans', 'pets'] }], 3);
    r.wall('B', 'cooler', -12, 20, .9, 2.2).board('B', 4, 7, 2.75, 'Milk, cheese & cold air', .75); r.wall('R', 'shelf', 9, 30, .6, 2.1, { goods: ['bottles', 'bottles', 'jars'] }).board('R', 19, 6, 2.6, 'Grape juice, allegedly');
    for (const [u, v] of [[-14.5, 9.5], [-10.5, 9.5], [-6.5, 9.5], [-14.5, 13.5], [-10.5, 13.5], [-6.5, 13.5]]) r.add('produce', u, v, 2.6, 1.5, .95, 0); r.wall('L', 'produce', 8, 16, 1, 1.1).board('L', 12, 6, 2.6, 'Produce. It grew.', .8);
    r.wall('L', 'case', 19, 27, 1.1, 1.3).wall('L', 'shelf', 27.6, 32, .6, 2, { goods: ['bread'] }).board('L', 23, 6, 2.6, 'Deli & bakery'); r.add('chest', -9, 22, 6, 1.6, .9, 1).add('chest', -5, 22, 6, 1.6, .9, 1).add('sign', -7, 18.6, 3, .06, .5, 0, { text: 'Frozen (check date)', y: 3, solid: false });
    [6, 9.2, 12.4, 15.6].forEach((u, i) => r.checkout(u, 6.4, i + 1)); r.add('carts', 18.6, 2.2, 3.4, .7, 1, 0).add('pallet', -4, 5.4, 1.3, 1.1, 1.3, 0, { goods: ['cans'] });
    r.add('counter', -14.2, 3.4, 4.6, .8, 1.05, 0).add('machine', -15.4, 3.5, .8, .5, .5, 2, { y: 1.05, solid: false }).add('menu', -14.2, 5.6, 4, .06, 1, 0, { y: 2, solid: false, text: KIOSK }); r.add('mat', 0, 1.7, 3, 2.2, .01, 0, { solid: false });
    r.spot('till', 7.6, 5.7, 'Checkout', 'pay').spot('till2', 10.8, 5.7, 'Checkout', 'pay').spot('kiosk', -14.2, 2.4, `${KIOSK}: order a coffee`, 'pay').spot('melon', -10.5, 8.2, 'Knock on a melon', 'look', { say: ['The melon sounds confident.', 'Somebody is in there. Probably a melon.', 'You knock. The melon does not answer. It is ripe.'] });
    r.body('clerk', 6.95, 7.5, 1, 'staff').body('barista', -14, 4.4, 0, 'staff').body('deli', -11, 17.4, 0, 'shopper', 'Idle_FoldArms_Loop').body('s1', 3.35, 14, 2, 'shopper', 'Walk_Loop', [3.35, 25]).body('s2', 10.75, 24, 1, 'shopper', 'Idle_TalkingPhone_Loop');
    return { floor: 'tile', wall: '#efe9dc', trim: '#a8322c' };
  },
  natural(r) {
    r.aisles(-2.5, 3.6, 9.5, 18.5, 1.7, [{ text: 'Grains with names', goods: ['jars', 'cereal', 'jars'] }, { text: 'Vitamins A to Zinc', goods: ['pills', 'soap', 'pills'] }, { text: 'Tea for every mood', goods: ['coffee', 'boxes', 'jars'] }, { goods: ['soap', 'bottles', 'jars'] }], 2.9);
    r.wall('B', 'cooler', -8, 12, .9, 2.1).board('B', 2, 7, 2.6, 'Milk from everything but cows', .7); r.wall('R', 'bulk', 8, 20, .7, 1.8).board('R', 14, 6, 2.4, 'Bulk bins: be honest', .7);
    r.wall('L', 'produce', 5, 14, 1.1, 1.1).board('L', 9.5, 6, 2.4, 'Vegetables with dirt on', .7); for (const v of [7, 10.5, 14]) r.add('produce', -9, v, 2.4, 1.4, .95, 0); r.wall('L', 'shelf', 16, 22, .6, 1.9, { goods: ['bread', 'bread', 'jars'] });
    r.checkout(4.6, 5, 1).checkout(7.8, 5, 2).add('plant', -3.4, 1.4, .7, .7, 1.7, 0).add('plant', 3.4, 1.4, .7, .7, 1.7, 0).add('mat', 0, 1.7, 3, 2.2, .01, 0, { solid: false }); r.table(-11.5, 2.6).table(-7.6, 2.6);
    r.spot('till', 6.2, 4.3, 'Checkout', 'pay').spot('bulk', 13.6, 14, 'Try a bulk bin', 'look', { say: ['It is a raisin. It was labelled as an adventure.', 'Carob. You were warned by your parents.', 'You take one almond. Everybody saw.'] });
    r.body('clerk', 5.55, 6.1, 1, 'staff').body('s1', 6.5, 17, 0, 'shopper', 'Idle_FoldArms_Loop').body('s2', -5.8, 9, 2, 'shopper', 'Walk_Loop', [-5.8, 20]);
    return { floor: 'wood', wall: '#e9e2c8', trim: '#4d6b3c' };
  },
  general(r) {
    r.aisles(-5, 3.6, 10, 23, 1.6, [{ text: 'Boots, left & right', goods: ['shoes', 'shoes', 'boxes'] }, { text: 'Kitchen & other rooms', goods: ['mugs', 'towels', 'boxes'] }, { text: 'Toys (all ages, sadly)', goods: ['toys', 'games', 'toys'] }, { text: 'Garden & grudges', goods: ['garden', 'bins', 'garden'] }, { goods: ['pets', 'soap', 'boxes'] }], 2.3);
    r.wall('L', 'peg', 6, 20, .35, 2.3).board('L', 13, 6, 2.35, 'Fishing: the other religion', .5); for (const [u, v] of [[-14, 8], [-10.4, 8], [-14, 12], [-10.4, 12], [-14, 16], [-10.4, 16]]) r.add('rack', u, v, 1.7, .7, 1.4, 0); r.add('sign', -12.2, 6.4, 3.4, .06, .45, 0, { text: 'Flannel. More flannel.', y: 2.3, solid: false });
    r.wall('B', 'tank', -17, -11, 1.1, 1.3).board('B', -14, 5, 1.9, 'Live bait. Do not name them.', .5); r.wall('B', 'cooler', -8, -2, .9, 2).wall('B', 'shelf', 0, 18, .6, 2, { goods: ['bins', 'boxes', 'garden'] }); r.wall('R', 'shelf', 6, 27, .6, 2, { goods: ['bins', 'games', 'towels', 'books'] });
    r.add('canoe', -10.8, 22, 5, .9, .8, 1).checkout(6, 5.4, 1).checkout(9.4, 5.4, 2).checkout(12.8, 5.4, 3).add('pallet', -5, 4.6, 1.3, 1.1, 1.1, 0, { goods: ['bait'] }).add('pallet', -7.2, 4.6, 1.3, 1.1, 1.1, 0, { goods: ['bait'] }).add('carts', 17.6, 2, 3, .7, 1, 0).add('mat', 0, 1.7, 3, 2.2, .01, 0, { solid: false });
    r.spot('till', 7.7, 4.7, 'Checkout', 'pay').spot('till2', 11.1, 4.7, 'Checkout', 'pay').spot('tank', -14, 27.9, 'Look into the bait tank', 'look', { say: ['The herring look back. One of them knows something.', 'The sign says do not name them. You have already named Kevin.', 'A shrimp waves. Or it is just how shrimp are.'] }).spot('canoe', -12.1, 22, 'Sit in the display canoe', 'look', { say: ['An employee says "please do not" without looking up.', 'It handles well for carpet.', 'You paddle twice. You have gone nowhere, peacefully.'] });
    r.body('clerk', 6.95, 6.5, 1, 'staff').body('fish', -16.5, 24.6, 2, 'staff', 'Idle_FoldArms_Loop').body('s1', .35, 11, 2, 'shopper', 'Walk_Loop', [.35, 22]).body('s2', -12.2, 10, 0, 'shopper', 'Idle_Talking_Loop').body('s3', 7.6, 20, 1, 'shopper');
    return { floor: 'wood', wall: '#e6dfcf', trim: '#2d5b7c' };
  },
  hardware(r) {
    r.aisles(-6, 3.5, 8.5, 17.5, 1.9, [{ text: 'Screws you dropped', goods: ['bins', 'boxes', 'bins'] }, { text: 'Pipes & feelings', goods: ['tools', 'bins', 'boxes'] }, { text: 'Bulbs (bright ideas)', goods: ['bulbs', 'boxes', 'bulbs'] }, { goods: ['garden', 'soap', 'garden'] }], 3.1);
    r.wall('L', 'peg', 3, 16, .35, 2.6).board('L', 9.5, 5, 2.9, 'Tools your dad has', .7); r.wall('R', 'lumber', 3, 18, 1.2, 3).board('R', 10.5, 5, 3.4, 'Wood. It is just wood.', .7);
    r.wall('B', 'shelf', -11, 2, .6, 2.2, { goods: ['paint'] }).add('counter', -5, 20.2, 5, .8, 1, 0).wall('B', 'chips', 2.6, 6.6, .1, 2, { solid: false }).board('B', -5, 6, 2.8, 'Paint: 400 kinds of beige', .7); r.wall('B', 'shelf', 7.4, 13.8, .6, 2.2, { goods: ['bins'] });
    r.checkout(6, 4.4, 1).add('counter', 9.4, 4.4, 2.6, .9, 1, 1).add('pallet', -4.6, 4, 1.3, 1.1, 1.1, 0, { goods: ['garden'] }).add('pallet', -7, 4, 1.3, 1.1, 1.1, 0, { goods: ['paint'] }).add('mat', 0, 1.7, 3, 2.2, .01, 0, { solid: false });
    r.spot('till', 7.6, 3.6, 'Checkout', 'pay').spot('paint', -5, 19, 'Ask about beige', 'look', { say: ['There is Sand, Sandy, Sandier and Regret.', '"Eggshell is a finish, not a color." They have said this eleven times today.', 'You leave with a chip called Damp Envelope. It is perfect.'] }).spot('wood', 11.9, 11, 'Look down a board', 'look', { say: ['You close one eye and nod. The board is, legally, straight.', 'Yep. That is a two by four. It is neither.', 'You knock on wood. For luck, and because you can.'] });
    r.body('clerk', 6.95, 5.5, 1, 'staff').body('paint', -5, 21.2, 0, 'staff').body('s1', -4.25, 9.4, 2, 'shopper', 'Idle_FoldArms_Loop').body('s2', 2.75, 8.4, 2, 'shopper', 'Walk_Loop', [2.75, 17]);
    return { floor: 'concrete', wall: '#ddd6c8', trim: '#c2571f' };
  },
  drugs(r) {
    r.aisles(-6, 3.4, 8, 18, 1.6, [{ text: 'Colds & flus', goods: ['pills', 'pills', 'soap'] }, { text: 'Hair, face, other', goods: ['makeup', 'soap', 'makeup'] }, { text: 'Snacks (medicinal)', goods: ['chips', 'cereal', 'bottles'] }, { text: 'Cards you forgot', goods: ['books', 'toys', 'books'] }, { goods: ['rolls', 'games', 'boxes'] }], 2.7);
    r.add('counter', 0, 21.6, 14, .8, 1.15, 0).wall('B', 'shelf', -12, 14, .5, 2.2, { goods: ['pills'] }).board('B', 1, 8, 2.75, 'Prescriptions, eventually', .7); r.wall('R', 'cooler', 6, 14, .9, 2.1).wall('R', 'shelf', 15, 20, .6, 1.9, { goods: ['bottles'] }); r.wall('L', 'shelf', 4, 19, .6, 1.9, { goods: ['makeup', 'soap', 'towels'] }).board('L', 11, 5, 2.3, 'Sunscreen (optimism)', .6);
    r.checkout(5.6, 4.6, 1).checkout(8.8, 4.6, 2).add('mat', 0, 1.7, 3, 2.2, .01, 0, { solid: false }).add('bench', -9, 20.4, 2.4, .55, .5, 0);
    r.spot('till', 7.2, 3.9, 'Checkout', 'pay').spot('rx', 0, 20.6, 'Ask the pharmacist', 'look', { say: ['"It is allergies. It is always allergies. Look outside."', '"Have you tried sleeping? No? Next."', '"I can sell you the umbrella. We have one."'] }).spot('bench', -9, 20.35, 'Wait for your number', 'sit', { r: 0, y: .48 });
    r.body('clerk', 6.55, 5.7, 1, 'staff').body('rx', 0, 22.7, 0, 'staff').body('s1', -4.3, 17, 0, 'shopper', 'Walk_Loop', [-4.3, 9]).body('s2', 2.5, 9.5, 1, 'shopper', 'Idle_TalkingPhone_Loop');
    return { floor: 'tile', wall: '#eaf0ee', trim: '#2e7f86' };
  },
  bigbox(r) {
    r.aisles(-3, 3.8, 13, 30, 2.2, [{ text: '1  Toys (loud)', goods: ['toys', 'games', 'toys'] }, { text: '2  Bins for your bins', goods: ['bins', 'bins', 'boxes'] }, { text: '3  Towels, probably', goods: ['towels', 'soap', 'towels'] }, { text: '4  Mugs with opinions', goods: ['mugs', 'coffee', 'boxes'] }, { text: '5  Snacks by the acre', goods: ['chips', 'cereal', 'cans'] }, { text: '6  Paper, just paper', goods: ['rolls', 'rolls', 'soap'] }, { goods: ['pets', 'garden', 'pets'] }], 3.6);
    for (const v of [9, 12.5, 16, 19.5, 23]) for (const u of [-23.5, -19.8, -16.1, -12.4]) r.add('rack', u, v, 1.9, .7, 1.45, 0); r.add('sign', -18, 7.2, 4, .06, .6, 0, { text: 'Clothes for your outside', y: 3.6, solid: false });
    r.wall('L', 'shelf', 8, 27, .6, 2.2, { goods: ['shoes'] }).board('L', 17, 6, 2.8, 'Shoes, mostly pairs', .9); r.wall('B', 'tvs', -26, -10, .5, 2.6).add('sign', -18, 33, 4, .06, .6, 0, { text: 'TVs showing the ocean', y: 3.6, solid: false }).wall('B', 'cooler', -6, 26, .9, 2.3).board('B', 10, 8, 3, 'Groceries, why not', .9); r.wall('R', 'shelf', 10, 34, .6, 2.4, { goods: ['bottles', 'boxes', 'garden'] });
    [6, 9.2, 12.4, 15.6, 18.8, 22].forEach((u, i) => r.checkout(u, 6.6, i + 1)); for (const [u, g] of [[-5, 'chips'], [-7.4, 'rolls'], [-9.8, 'toys']] as [number, Goods][]) r.add('pallet', u, 5, 1.4, 1.2, 1.5, 0, { goods: [g] }); r.add('carts', -15, 1.4, 5, .7, 1, 2).add('carts', -21, 1.4, 5, .7, 1, 2).add('mat', 0, 1.9, 4, 2.6, .01, 0, { solid: false }); r.add('bench', 26.6, 3, 2.4, .55, .5, 3);
    r.spot('till', 7.6, 5.9, 'Checkout', 'pay').spot('till2', 10.8, 5.9, 'Checkout', 'pay').spot('till3', 14, 5.9, 'Checkout', 'pay').spot('tv', -18, 35.6, 'Watch the wall of TVs', 'look', { say: ['It is a nature show about this exact beach. You could walk there. You keep watching.', 'Forty screens, one seagull. He is a star.', 'The remote is chained to the wall. So are you, a little.'] }).spot('bench', 26.65, 3, 'Wait for whoever is still shopping', 'sit', { r: 3, y: .48 });
    r.body('greet', 3.2, 3, 3, 'staff', 'Idle_Talking_Loop').body('clerk', 6.95, 7.7, 1, 'staff').body('s1', -1.1, 14.5, 2, 'shopper', 'Walk_Loop', [-1.1, 28.5]).body('s2', 10.2, 28.4, 2, 'shopper', 'Walk_Loop', [10.2, 15]).body('s3', -17.9, 14.2, 2, 'shopper', 'Idle_FoldArms_Loop').body('s4', -14, 34.8, 2, 'shopper');
    return { floor: 'tile', wall: '#e8ebf2', trim: '#28409a' };
  },
  tools(r) {
    r.aisles(-5, 3.5, 8, 18.5, 1.9, [{ text: 'Clamps. More clamps.', goods: ['tools', 'bins', 'tools'] }, { text: 'Tarps in blue', goods: ['bins', 'towels', 'boxes'] }, { text: 'Drill bits, some sharp', goods: ['boxes', 'tools', 'bins'] }], 3.2);
    r.wall('L', 'peg', 3, 20, .35, 2.6).board('L', 11, 5, 2.9, 'Hammers, assorted sizes', .7); r.wall('R', 'peg', 6, 20, .35, 2.6).board('R', 13, 5, 2.9, 'As seen in garages', .7); r.wall('B', 'shelf', -10.6, 10.6, .8, 2.6, { goods: ['tools', 'boxes', 'bins'] }).board('B', 0, 6, 3.1, 'Almost power tools', .8);
    r.checkout(5.4, 4.2, 1).add('pallet', -4.4, 4, 1.3, 1.1, 1.1, 0, { goods: ['boxes'] }).add('pallet', -7, 4, 1.3, 1.1, 1.1, 0, { goods: ['tools'] }).add('mat', 0, 1.7, 3, 2.2, .01, 0, { solid: false });
    r.spot('till', 7, 3.4, 'Checkout', 'pay').spot('coupon', 0, 22, 'Read the coupon board', 'look', { say: ['20% off one item, if the item is a coupon.', 'Free flashlight with any flashlight.', 'This coupon expired in a year that has not happened yet.'] });
    r.body('clerk', 6.35, 5.3, 1, 'staff').body('s1', -3.25, 17.5, 0, 'shopper', 'Walk_Loop', [-3.25, 9]).body('s2', 7.6, 15, 1, 'shopper', 'Idle_FoldArms_Loop');
    return { floor: 'concrete', wall: '#d8d8d4', trim: '#e08a12' };
  },
  cafe(r) {
    r.add('counter', 2.4, 7.4, 4.6, .8, 1.08, 0).add('case', -1.2, 7.4, 2, .8, 1.3, 0).add('machine', 3.5, 7.55, .9, .5, .55, 2, { y: 1.08, solid: false }).wall('B', 'shelf', -2, 5, .45, 1.9, { goods: ['mugs', 'coffee', 'mugs'] }).add('menu', 1.4, 10.4, 5.4, .06, .95, 0, { y: 2.15, solid: false, text: STORE_NAMES.cafe.name });
    r.table(-3.6, 2).table(-3.6, 4.7).table(3.7, 2.1).wall('L', 'sofa', 6.6, 8.8, .85, .85).add('plant', -5.3, 10, .7, .7, 1.8, 0).add('plant', 4.7, 4.6, .6, .6, 1.5, 0).board('R', 3.4, 2, 1.4, 'Rain or shine (rain)', .6).add('mat', 0, 1.4, 2, 1.4, .01, 0, { solid: false });
    r.spot('till', 1.6, 6.5, 'Order at the counter', 'pay').spot('sofa', -5.45, 7.7, 'Sink into the couch', 'sit', { r: 1, y: .45 });
    r.body('clerk', 1.6, 8.7, 0, 'staff').body('s1', -1.6, 6.1, 2, 'shopper', 'Idle_TalkingPhone_Loop');
    return { floor: 'wood', wall: '#d9cdb6', trim: '#33475c' };
  },
  diner(r) {
    for (const v of [3, 5.3, 7.6, 9.9, 12.2]) r.booth(-6.05, v).add('pendant', -6.05, v, .42, .42, .3, 0, { y: 2.25, solid: false });
    r.add('mural', -6.86, 7.6, 11, .05, 1.35, 1, { y: 1.45, solid: false, text: 'mountains' });
    r.add('counter', 2.9, 7, 8, .75, 1.06, 3).add('case', 2.9, 11.75, 1.3, .75, 1.35, 3); for (const v of [3.6, 4.6, 5.6, 6.6, 7.6, 8.6, 9.6, 10.4]) { r.add('stool', 2.05, v, .4, .4, .68, 1, { solid: false }); r.seat(2.05, v, 1, 'Take a stool'); } for (const v of [4.4, 7, 9.6]) r.add('pendant', 2.9, v, .42, .42, .3, 0, { y: 2.3, solid: false });
    for (const v of [4.6, 8, 11.4]) r.table(-1, v);
    r.wall('R', 'shelf', 6.4, 11, .45, 1.9, { goods: ['mugs', 'coffee', 'jars'] }).wall('R', 'counter', 3, 6.2, .6, 1).add('machine', 6.5, 4, .9, .5, .55, 3, { y: 1, solid: false }).add('machine', 6.5, 5.2, .9, .5, .55, 3, { y: 1, solid: false }).add('menu', 6.78, 7.2, 5, .06, .95, 3, { y: 2.2, solid: false, text: STORE_NAMES.diner.name });
    r.wall('B', 'mural', -1.4, 3.8, .05, 1.3, { y: 1.1, solid: false, text: 'kitchen' }).board('B', 1.2, 5, 2.55, 'Order up. Or do not.', .6).add('jukebox', 5.2, .75, 1, .65, 1.6, 2).add('mat', 0, 1.6, 2.4, 1.8, .01, 0, { solid: false }).add('plant', -3, .9, .6, .6, 1.5, 0).board('F', -4.6, 3, 2.1, 'Breakfast: all day', .5);
    r.spot('till', 2.1, 7.1, 'Order something', 'pay').spot('jukebox', 5.2, 1.7, 'Try the jukebox', 'look', { say: ['It has forty songs. Thirty-nine are about rain. The other one is about drizzle.', 'You press B7. Somewhere a foghorn answers.', 'It takes quarters from 1974 only. You nod, respectfully.', 'The last person paid for nine plays of the same whale.'] }).spot('pie', 2.1, 11.7, 'Look at the pies', 'look', { say: ['Marionberry, apple, and one marked "Thursday".', 'The middle pie has seen things.', 'A slice is missing. It is always the same slice.'] });
    r.body('clerk', 3.9, 7, 3, 'staff').body('cook', 1.2, 14.9, 0, 'staff', 'Idle_FoldArms_Loop').body('s1', -5.85, 6, 0, 'shopper', 'Sitting_Idle_Loop').body('s2', -5.85, 10.6, 0, 'shopper', 'Sitting_Idle_Loop').body('s3', -5.85, 9.2, 2, 'shopper', 'Sitting_Idle_Loop').body('wait', -3.4, 3.2, 2, 'staff', 'Walk_Loop', [-3.4, 13]); r.taken();
    return { floor: 'checker', wall: '#efe3c8', trim: '#1f6c7a' };
  },
  theater(r) {
    // the lobby: snacks on the left, tickets on the right
    r.add('counter', -4, 5.2, 4.6, .8, 1.05, 1).add('case', -4, 2, 1.5, .8, 1.25, 1).add('popcorn', -4, 6.7, .9, .62, 1, 1, { y: 1.05, solid: false }).add('menu', -6.3, 5.2, 4, .06, 1, 1, { y: 2.2, solid: false, text: 'Snacks, mostly popcorn' }).add('shelf', -6.1, 5.2, 4, .4, 1.8, 1, { goods: ['chips', 'bottles'] });
    r.add('counter', 4.5, 3.4, 2.4, .8, 1.05, 3).add('sign', 4.5, 3.4, 1.9, .06, .45, 3, { text: 'Tickets', y: 2.35, solid: false }).add('rug', 0, 4.9, 2.6, 8.2, .01, 0, { solid: false }).add('bench', 5.9, 7.6, 2, .55, .5, 3).seat(5.85, 7.6, 3).add('plant', 5.8, 9, .6, .6, 1.8, 0);
    ['The Last Ferry Home', 'Tide Flats at Dusk', 'Sasquatch: No Comment'].forEach((t, i) => r.add('poster', 6.36, 2.2 + i * 2.1, 1.15, .05, 1.7, 3, { y: 1.25, solid: false, text: t }));
    // the wall into the dark, and the house: two blocks of seats, an aisle between them and one on each side
    r.add('partition', -4.32, 9.75, 4.14, .2, 5.55, 0).add('partition', 2.02, 9.75, 4.14, .2, 5.55, 0).add('partition', -1.15, 9.75, 2.2, .2, 3, 0, { y: 2.55, solid: false }).add('sign', -1.15, 9.5, 2.1, .05, .4, 0, { text: 'Quiet. The gulls are acting.', y: 2.65, solid: false }).add('sign', -1.15, 9.95, 1, .05, .32, 2, { text: 'EXIT', y: 2.6, solid: false });
    for (let i = 0; i < 12; i++) { const v = 13.5 + i * 1.5; for (const u of [-3.65, 1.35]) { r.add('seats', u, v, 3.6, .62, .95, 2); for (let k = 0; k < 6; k++) r.seat(u + (k - 2.5) * .6, v + .06, 2, 'Watch the film'); } for (const u of [-1.83, -.47]) r.add('glow', u, v, .04, .12, .06, 0, { y: .12, solid: false }); }
    r.add('screen', -1.15, 36.8, 10.2, .3, 4.3, 0, { y: 1 }).add('partition', -1.15, 36.5, 10.2, .6, .85, 0); for (const v of [13, 18, 23, 28, 33]) r.add('drape', -6.34, v, 2.2, .08, 4.8, 1, { y: .2, solid: false }).add('drape', 4.04, v, 2.2, .08, 4.8, 3, { y: .2, solid: false });
    r.spot('till', -3.2, 5.2, 'Buy a snack', 'pay').spot('ticket', 3.6, 3.4, 'Ask what is showing', 'look', { say: ['"Three short films, round and round. Sit anywhere. The good seats are all of them."', '"Tickets? You look like you belong here. Go on in."', '"It is about a ferry. It is also about all of us. Mostly the ferry."'] }).spot('poster', 5.5, 4.3, 'Read the posters', 'look', { say: ['"Four stars. I cried at the car deck." It does not say who wrote this.', '"Sasquatch: No Comment". Coming soon. It has been coming soon since 1987.', '"In glorious gray and slightly lighter gray."'] });
    r.body('clerk', -4.95, 4.6, 1, 'staff').body('ticket', 5.4, 3.4, 3, 'staff').body('s1', -.9, 7, 2, 'shopper', 'Idle_TalkingPhone_Loop').body('a1', -3.95, 21.06, 2, 'shopper', 'Sitting_Idle_Loop').body('a2', -3.35, 21.06, 2, 'shopper', 'Sitting_Idle_Loop').body('a3', 1.65, 18.06, 2, 'shopper', 'Sitting_Idle_Loop').body('a4', 2.25, 27.06, 2, 'shopper', 'Sitting_Idle_Loop'); r.taken();
    return { floor: 'carpet', wall: '#c9a9a0', trim: '#7a1f28', dark: 9.86 };
  },
  library(r) {
    r.add('mat', 0, 1.8, 3, 2.6, .01, 0, { solid: false }).add('bench', -2.9, 3, 2.2, .55, .5, 1).seat(-2.85, 3, 1).add('mural', 3.56, 2.9, 3.6, .05, 1.5, 3, { y: 1, solid: false, text: 'notices' });
    r.add('counter', 4.4, 9.6, 5.4, .9, 1.05, 0).add('counter', 7.5, 11.6, 3, .8, 1.05, 1).add('desk', 3, 12.2, 1.8, .7, .74, 2).add('sign', 4.4, 9.4, 3.2, .06, .5, 0, { text: 'Ask us anything', y: 2.7, solid: false });
    r.aisles(-15.4, 2.95, 15.5, 30, 2.1, [{ text: 'Mysteries, solved', goods: ['novels'] }, { text: 'Tides & ferries', goods: ['novels'] }, { text: 'Rain: a history', goods: ['novels'] }, { text: 'Cookbooks, stained', goods: ['novels'] }, { goods: ['novels'] }], 2.8);
    // the children's corner
    r.add('rug', -13, 9.8, 6, 5, .01, 0, { solid: false }).add('shelf', -10.6, 5.66, 12, .4, 1.25, 2, { goods: ['novels', 'toys', 'novels'] }).add('shelf', -17.54, 10, 7, .4, 1.25, 1, { goods: ['novels', 'games', 'novels'] }).add('board', -10.6, 5.45, 7, .05, .7, 2, { text: 'Small readers, big opinions', y: 1.75, solid: false }).add('sofa', -12, 12.4, 2.2, .85, .85, 0).seat(-12.4, 12.35, 0, 'Sink into the couch').add('mural', -17.74, 10, 6.4, .05, 1.5, 1, { y: 1.55, solid: false, text: 'kelp' });
    for (const v of [16.5, 20.3, 24.1]) r.reading(1.6, v); for (const v of [16.4, 18.7, 21]) { r.add('desk', 8.6, v, 2, .75, .74, 3).add('chair', 7.8, v, .44, .44, .86, 1, { solid: false }).seat(7.8, v, 1, 'Use a computer'); }
    r.wall('B', 'shelf', -17, 1.4, .45, 2.4, { goods: ['novels'] }).board('B', -8, 7, 2.7, 'Local history (ask about the mud)', .7).wall('R', 'shelf', 24.5, 33.2, .45, 2.1, { goods: ['novels'] }).board('R', 29, 5, 2.4, 'New, or new to you', .6).add('rug', 5.4, 30, 4.4, 4.2, .01, 0, { solid: false }).add('sofa', 5.4, 32.6, 2.4, .85, .85, 0).seat(5, 32.55, 0, 'Sink into the couch').add('sofa', 3.4, 30, 1.6, .85, .85, 1).seat(3.45, 30, 1, 'Sink into the couch').add('table', 5.4, 30.4, .8, .8, .5, 0).add('plant', 2.4, 33.2, .8, .8, 2, 0).add('plant', 8.5, 14.2, .7, .7, 1.8, 0).add('plant', -4.6, 6.2, .7, .7, 1.8, 0);
    r.spot('till', 4.4, 8.7, 'Borrow a book', 'pay').spot('random', -8.1, 22, 'Pull out a book at random', 'look', { say: ['"Chapter one. It was raining." You check. So is chapter two.', 'Somebody has written "he did it" on page four. Thank you, somebody.', 'A pressed fern falls out. It is from 1962. You put it back.', '"Know Your Slugs, Volume 3." You did not know there were volumes.', 'A due date slip: eleven names, every one a neighbor.'] }).spot('notices', 2.9, 2.9, 'Read the notice board', 'look', { say: ['LOST: one gray cat. FOUND: nine gray cats.', 'Knitting circle, Tuesdays. "We are not a gang." It is underlined.', 'For sale: canoe. Reason: went out in canoe.', 'Story time Saturday at ten. Grown-ups may also sit on the rug.'] });
    r.body('clerk', 4.4, 10.55, 0, 'staff').body('kids', -14.6, 8.4, 1, 'staff', 'Idle_Talking_Loop').body('s1', -5.4, 17, 2, 'shopper', 'Walk_Loop', [-5.4, 29]).body('s2', -10.9, 27, 1, 'shopper', 'Idle_FoldArms_Loop').body('s3', 2.42, 19.7, 3, 'shopper', 'Sitting_Idle_Loop').body('s4', .78, 24.7, 1, 'shopper', 'Sitting_Idle_Loop').body('s5', 7.8, 18.7, 1, 'shopper', 'Sitting_Idle_Loop'); r.taken();
    return { floor: 'carpet', wall: '#e4dfd0', trim: '#2f4a4b' };
  },
  sealife(r) {
    r.add('mat', 0, 1.5, 2.4, 1.6, .01, 0, { solid: false }).add('counter', 4.2, 2.9, 2.8, .8, 1.05, 3).wall('R', 'shelf', .6, 5, .45, 1.9, { goods: ['toys', 'mugs', 'novels'] }).board('R', 2.8, 4, 2.2, 'Gifts with fins', .5);
    // two touch pools with room to walk all the way round
    r.add('pool', -4.9, 3, 3.6, 1.5, .8, 0, { text: 'ochre purple green hermit blood' }).add('pool', -10.4, 3, 3.6, 1.5, .8, 0, { text: 'red aggre chiton shore sun' });
    for (const [u, t] of [[-5.4, 'rock'], [-11.4, 'kelp'], [-17.4, 'deep']] as const) r.add('aquarium', u, 10.7, 5, 1.5, 2.75, 0, { text: t }); r.add('aquarium', -.2, 7.86, 3, .95, 2.75, 0, { text: 'jelly' }).add('aquarium', -22.6, 8.4, 3.2, 1.1, 2.6, 1, { text: 'octopus' });
    r.add('mural', -18.85, 5.34, 8, .05, 2, 2, { y: .7, solid: false, text: 'kelp' }).add('board', -4.9, .34, 6, .05, .55, 2, { text: 'Two fingers. Wet hands. No picking up.', y: 2.1, solid: false }).add('board', -10.8, .34, 5, .05, .55, 2, { text: 'Low tide, indoors', y: 2.1, solid: false }).add('mural', -14.46, 2.6, 4, .05, 1.6, 1, { y: .8, solid: false, text: 'chart' }).add('bones', -15.5, 7.4, 4.6, 1, .7, 0, { y: 2.3, solid: false }).add('bench', -11.4, 7.3, 2.4, .55, .5, 2).seat(-11.4, 7.36, 2, 'Watch the kelp tank');
    r.spot('till', 3.4, 2.9, 'Gifts and donations', 'pay')
      .spot('pool1', -4.9, 1.7, 'Touch a sea star', 'look', { say: ['An ochre star. It feels like a wet cat tongue, and it does not care about you at all.', 'The purple urchin hugs your finger with its spines. That is what counts as friendly.', 'The green anemone sticks to you a little. Those are tiny harpoons. You are too big to eat.', 'The hermit crab looks at your thumb as a possible house.'] })
      .spot('pool2', -10.4, 1.7, 'Touch something with more arms', 'look', { say: ['A sunflower star. Two dozen arms, and almost none left in the wild. Everyone here says hello to it.', 'The gumboot chiton: a wandering meatloaf, and proud of it.', 'The shore crab raises both claws. You raise two fingers. Respect.', 'The red urchin may be older than your grandmother. You say "ma’am".'] })
      .spot('octopus', -21.2, 8.4, 'Look for the octopus', 'look', { say: ['It is behind the rock. It has been watching you the whole time.', 'It turns the color of the sign that says "Octopus". Very funny.', 'The lid has two locks. There used to be one lock.', 'It waves an arm. Then another. It has a lot of those.'] })
      .spot('jelly', -.2, 6.6, 'Watch the moon jellies', 'look', { say: ['No brain, no bones, no hurry.', 'Ninety-five percent water. You are sixty. Something to aim for.', 'They have been doing this for five hundred million years and still look surprised.'] })
      .spot('rock', -5.4, 9.3, 'Look into the rockfish tank', 'look', { say: ['Some rockfish live past a hundred. That one looks like it remembers the mill whistle.', 'They are all facing the same way. You turn to look. Nothing. They are still facing that way.'] });
    r.body('clerk', 5.5, 2.9, 3, 'staff').body('guide', -7.65, 4.6, 0, 'staff', 'Idle_Talking_Loop').body('s1', -3.2, 1.4, 2, 'shopper').body('s2', -17.4, 8.8, 2, 'shopper', 'Idle_FoldArms_Loop').body('s3', -20.4, 6.2, 1, 'shopper', 'Walk_Loop', [-2.6, 6.2]);
    return { floor: 'concrete', wall: '#bcd3d2', trim: '#24494d' };
  },
};
/** Every store's room, by its place in PLANS. */
export const LAYOUTS: Layout[] = PLANS.map(p => { const r = new Room(p), look = make[p.id](r); return { plan: p, name: STORE_NAMES[p.id].name, ...look, fix: r.fix, spots: r.spots, people: r.people }; });
/** The ground a fixture covers: half its size along u and along v. */
export const half = (f: Fixture): [number, number] => f.r % 2 ? [f.d / 2, f.w / 2] : [f.w / 2, f.d / 2];
