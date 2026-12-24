/** What stands where in each store. Plain numbers and words only, so tests can walk the aisles without drawing anything (build.ts draws it).
 *  u is metres to the right of the door as you walk in, v is metres into the store. */
import { STORE_NAMES, KIOSK, type StoreId } from './names';
import { PLANS, type Plan } from './plans';

/** What a shelf holds; drawn in art.ts. */
export type Goods = 'cans' | 'cereal' | 'bottles' | 'jars' | 'chips' | 'bread' | 'rolls' | 'soap' | 'pills' | 'makeup' | 'books' | 'toys' | 'games' | 'paint' | 'boxes' | 'tools' | 'bulbs' | 'coffee' | 'pets' | 'garden' | 'shoes' | 'towels' | 'bait' | 'mugs' | 'bins';
export type Kind = 'gondola' | 'shelf' | 'cooler' | 'chest' | 'peg' | 'produce' | 'checkout' | 'counter' | 'case' | 'rack' | 'lumber' | 'pallet' | 'table' | 'chair' | 'sofa' | 'sign' | 'board' | 'menu' | 'tank' | 'carts' | 'plant' | 'chips' | 'bench' | 'mat' | 'tvs' | 'bulk' | 'machine' | 'canoe';
/** Which way a fixture's front looks: 0 toward the door, 1 right, 2 away from the door, 3 left (as seen by someone walking in). */
export type Facing = 0 | 1 | 2 | 3;
export interface Fixture { k: Kind; u: number; v: number; /** Along its front, front to back, and height. */ w: number; d: number; h: number; r: Facing; goods?: Goods[]; text?: string; /** Height of its underside. */ y?: number; /** Nobody walks through it. */ solid: boolean }
export interface Spot { id: string; u: number; v: number; label: string; does: 'pay' | 'look' | 'sit'; /** For a seat: the way it faces. */ r?: Facing; y?: number; say?: string[] }
export interface Body { id: string; u: number; v: number; r: Facing; role: 'staff' | 'shopper'; anim: string; /** Paces between here and there. */ to?: [number, number] }
export interface Layout { plan: Plan; name: string; /** Look of the room. */ floor: 'tile' | 'wood' | 'concrete'; wall: string; trim: string; fix: Fixture[]; spots: Spot[]; people: Body[] }

class Room {
  fix: Fixture[] = []; spots: Spot[] = []; people: Body[] = [];
  constructor(public p: Plan) { }
  add(k: Kind, u: number, v: number, w: number, d: number, h: number, r: Facing, more: Partial<Fixture> = {}) { this.fix.push({ k, u, v, w, d, h, r, solid: true, ...more }); return this; }
  /** Against a wall: from a to b along it (u for the back wall, v for the side walls). */
  wall(side: 'L' | 'R' | 'B' | 'F', k: Kind, a: number, b: number, d: number, h: number, more: Partial<Fixture> = {}) { const p = this.p, m = (a + b) / 2, w = b - a, g = .04; return side === 'L' ? this.add(k, -p.left + d / 2 + g, m, w, d, h, 1, more) : side === 'R' ? this.add(k, p.right - d / 2 - g, m, w, d, h, 3, more) : side === 'B' ? this.add(k, m, p.deep - d / 2 - g, w, d, h, 0, more) : this.add(k, m, .3 + d / 2 + g, w, d, h, 2, more); }
  /** Rows of double-sided shelves from the front of the store to the back, the first at u0 and then every `step` metres, each with a hanging sign over the aisle to its right. */
  aisles(u0: number, step: number, v0: number, v1: number, h: number, list: { text?: string; goods: Goods[] }[], y: number) { list.forEach((q, i) => { const u = u0 + i * step; this.add('gondola', u, (v0 + v1) / 2, v1 - v0, 1, h, i % 2 ? 1 : 3, { goods: q.goods }); if (q.text) this.add('sign', u + step / 2, v0 + .4, 2.3, .06, .5, 0, { text: q.text, y, solid: false }); }); return this; }
  board(side: 'L' | 'R' | 'B' | 'F', at: number, w: number, y: number, text: string, h = .6) { return this.wall(side, 'board', at - w / 2, at + w / 2, .05, h, { text, y, solid: false }); }
  checkout(u: number, v: number, n: number) { return this.add('checkout', u, v, 2.6, .9, .95, 1, { text: String(n) }); }
  spot(id: string, u: number, v: number, label: string, does: Spot['does'], more: Partial<Spot> = {}) { this.spots.push({ id, u, v, label, does, ...more }); return this; }
  body(id: string, u: number, v: number, r: Facing, role: Body['role'], anim = 'Idle_Loop', to?: [number, number]) { this.people.push({ id, u, v, r, role, anim, to }); return this; }
  /** A small table with chairs you can sit on, on the sides asked for. */
  table(u: number, v: number, sides: Facing[] = [1, 3]) { this.add('table', u, v, .75, .75, .76, 0); for (const s of sides) { const du = s === 1 ? 1 : s === 3 ? -1 : 0, dv = s === 2 ? 1 : s === 0 ? -1 : 0, r = ((s + 2) % 4) as Facing; this.add('chair', u + du * .72, v + dv * .72, .44, .44, .86, r, { solid: false }); this.spot(`sit${this.spots.length}`, u + du * .72, v + dv * .72, 'Sit down', 'sit', { r, y: .46 }); } return this; }
}

const make: Record<StoreId, (r: Room) => Pick<Layout, 'floor' | 'wall' | 'trim'>> = {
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
};
/** Every store's room, by its place in PLANS. */
export const LAYOUTS: Layout[] = PLANS.map(p => { const r = new Room(p), look = make[p.id](r); return { plan: p, name: STORE_NAMES[p.id].name, ...look, fix: r.fix, spots: r.spots, people: r.people }; });
/** The ground a fixture covers: half its size along u and along v. */
export const half = (f: Fixture): [number, number] => f.r % 2 ? [f.d / 2, f.w / 2] : [f.w / 2, f.d / 2];
