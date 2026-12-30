// Port Angeles's small-town economy (src/regions/pa/trade/): fishing and crabbing, the market tables and the homes for rent.
import fs from 'fs';
import { ground, LAKE, street, wall, within } from './pa_ground';
import { cleanHome, facing, GOODS, STANDS, TABLES } from '../server/market.js';
import { ALL, bite, chances, CRABS, FISH, haul, hooked, kind, lbs, makes, POT, price, reel, RODS, RUNS, SPOTS, wanted, weigh, type Fight } from '../src/regions/pa/trade/sea';
import { count, DYE_N, DYES, earned, fits, fixed, FLOOR_N, FLOORS, foot, frame, hits, HOMES, into, out, PIECES, settle, TURN, under, WALL_N, WALLS } from '../src/regions/pa/trade/rooms';
import { IDS, over, rate, sell, shelve, stars, STAY } from '../src/regions/pa/trade/shop';
import { mend } from '../src/regions/pa/trade/save';
import { fulfil, grow, order, refill, refund, shrink, STARS, UNDO } from '../src/regions/pa/trade/stand';
import { SIZE } from '../src/regions/pa/trade/cart';
import { BUYER } from '../src/regions/pa/trade/pier';
import { drawn } from '../src/regions/pa/trade/models';
const { kinds: KINDS, most: MOST } = STANDS[0];
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };

/** Every fishing spot is dry open ground, off the street, with water deep enough for a cast straight ahead of it. */
export function everySpotHasWaterAhead() {
  for (const s of SPOTS) {
    ok(ground(s.x, s.z) > LAKE + .1, `${s.n} is in the water`); ok(wall(s.x, s.z) > 1, `${s.n} is inside a building`); ok(street(s.x, s.z) > 1, `${s.n} is in the road`);
    let d = 9; while (d < 30 && ground(s.x + Math.sin(s.yaw) * d, s.z + Math.cos(s.yaw) * d) > LAKE - .4) d++; ok(d < 30, `no water ahead of ${s.n}`);
  } return `${SPOTS.length} spots`;
}
/** Something worth selling bites everywhere in every month, day and night, and other parts of the game can make a kind run. */
export function somethingBitesAllYear() {
  for (const s of SPOTS) for (let month = 1; month < 13; month++) for (const night of [false, true]) { const L = chances(s.w, { month, night }), sum = L.reduce((a, q) => a + q[1], 0); ok(Math.abs(sum - 1) < 1e-9, 'chances do not add up'); ok(L.filter(q => q[0].usd).reduce((a, q) => a + q[1], 0) > .5, `little to sell at ${s.n} in month ${month}`); }
  const july = chances('hook', { month: 7, night: false }), jan = chances('hook', { month: 1, night: false }); const pink = (L: typeof july) => L.find(q => q[0].id === 'pink')![1]; ok(pink(july) > pink(jan) * 5, 'pink salmon keep no season'); for (const f of FISH) for (const w of Object.keys(f.at)) for (let month = 1; month < 13; month++) ok(chances(w as 'pier', { month, night: false }).find(q => q[0] === f)![1] > .0015, `${f.n} at ${w} cannot be caught in month ${month}`);
  const was = chances('pier', { month: 7, night: false }).find(q => q[0].id === 'pink')![1]; RUNS.push(id => id === 'pink' ? 5 : 1); try { ok(chances('pier', { month: 7, night: false }).find(q => q[0].id === 'pink')![1] > was * 2, 'a run changes nothing'); } finally { RUNS.pop(); }
  for (let i = 0; i <= 20; i++) { const f = bite('pier', { month: 12, night: true }, 0, Math.min(.9999, i / 20)); ok(f.at.pier, `${f.n} does not live at the pier`); const lb = weigh(f, i / 20); ok(lb >= .1 && lb <= f.lb[1], `${f.n} weighs ${lb}`); }
}
/** Plays a fish by letting go above one tightness and reeling again below another. */
function play(q: Fight, up = .7, down = .35) { let on = true; for (let t = 0; t < 180; t += 1 / 30) { if (q.t > up) on = false; else if (q.t < down) on = true; const r = reel(q, on, 1 / 30); if (r) return { r, t }; } return { r: 'never', t: 180 }; }
/** Easing off in time lands every fish with any rod, small ones come straight in, and hauling on a salmon snaps the line. A better rod is quicker. */
export function everyFishCanBeLanded() {
  let long = 0; for (const f of FISH) for (let rod = 0; rod < RODS.length; rod++) { const { r, t } = play(hooked(f, f.lb[1], rod)); ok(r === 'in', `${f.n} with the ${RODS[rod].n}: ${r} after ${t.toFixed(1)} s`); long = Math.max(long, t); }
  const all = (id: string, rod = 0) => play(hooked(kind(id)!, kind(id)!.lb[1], rod), 2); ok(all('herring').r === 'in' && all('perch').r === 'in', 'a perch needs skill'); ok(all('chinook').r === 'snap' && all('lingcod').r === 'snap', 'a salmon can be hauled straight in');
  const idle = hooked(FISH[0], 1, 0); let r = ''; for (let i = 0; i < 300 && !r; i++) r = reel(idle, false, 1 / 30); ok(r === 'off', 'a slack line keeps its fish'); return `longest ${long.toFixed(0)} s`;
}
/** Prices are the same for everyone, move a little from day to day, and one kind a day fetches more. */
export function pricesMoveDayByDay() {
  const seen = new Set<string>(); for (let d = 20000; d < 20400; d++) { const w = wanted(d); seen.add(w); for (const f of ALL) { const p = price(f.id, d); if (!f.usd) { ok(p === 0, `${f.n} sells`); continue; } const k = p / f.usd / (f.id === w ? 1.5 : 1); ok(k > .79 && k < 1.26, `${f.n} at ${k}`); } } ok(seen.size > 5, 'the same fish is always wanted'); ok(price('nothing', 1) === 0, 'an unknown fish has a price');
}
/** A crab pot is empty at first, fills over hours, holds no more than it can, and looking twice gives the same crabs. */
export function crabPotsFill() {
  let sum = 0; for (let s = 0; s < 400; s++) { ok(!haul(POT.least - 1, s).length, 'crabs at once'); let n = 0; for (const m of [POT.least, 30, 60, 120, 240, 1e5]) { const L = haul(m, s); ok(L.length >= Math.max(1, n) && L.length <= POT.full, `${L.length} crabs after ${m} min`); n = L.length; ok(L.every(q => CRABS.includes(q.f) && q.lb >= q.f.lb[0] - .1 && q.lb <= q.f.lb[1] + .1), 'an odd crab'); } sum += n; ok(JSON.stringify(haul(90, s)) === JSON.stringify(haul(90, s)), 'the crabs change'); } return `${(sum / 400).toFixed(1)} crabs in a full pot`;
}

/** The tables and the fish buyer stand on open dry level ground, out of the street, clear of each other. */
export function theMarketStandsOnTheGround() {
  for (const [i, [x, z]] of TABLES.entries()) { const hs: number[] = []; for (const [a, b] of [[-1.2, -.5], [1.2, -.5], [1.2, .8], [-1.2, .8]]) { const F = facing(i), X = x + a * Math.cos(F) + b * Math.sin(F), Z = z - a * Math.sin(F) + b * Math.cos(F); hs.push(ground(X, Z)); ok(wall(X, Z) > .5 && street(X, Z) > 1, `table ${i} is in a building or a street`); } ok(Math.min(...hs) > LAKE + .5 && Math.max(...hs) - Math.min(...hs) < .5, `table ${i} stands on ${hs.map(h => h.toFixed(1))}`); for (const [j, q] of TABLES.entries()) ok(j === i || Math.hypot(x - q[0], z - q[1]) > 3, `tables ${i} and ${j} touch`); ok(Math.hypot(x - BUYER[0], z - BUYER[1]) > 5, 'the buyer is in the way'); }
  ok(ground(...BUYER) > LAKE + .5 && wall(...BUYER) > 1, 'the buyer has no ground');
}
const shop = (items: [string, number, number][]) => mend({ shop: { name: [0, 0], open: 1e9, seen: 1e9, items: items.map(([k, n, p]) => ({ k, n, p, c: 0 })) } }).shop;
/** The town buys about what the app says, buys less when it is dear, never more than there is, and the same however often it is looked at. */
export function theTownBuys() {
  const H = 3600e3, a = shop([['coffee', 12, 11], ['quilt', 4, 75]]), b = shop([['coffee', 12, 11], ['quilt', 4, 75]]); sell(a, 1e9 + H, 5); for (let i = 1; i <= 3600; i++) sell(b, 1e9 + i * 1000, 5); ok(a.items.every((q, i) => q.n === b.items[i].n) && a.took === b.took && a.sold > 0, `at once ${a.sold}, bit by bit ${b.sold}`);
  const c = shop([['coffee', 12, 11]]); sell(c, 1e9 + 9 * H, 5); ok(c.items[0].n === 0 && c.sold === 12 && c.took === 132, `sold ${c.sold} for ${c.took}`); ok(over(c, 1e9 + STAY) && !over(c, 1e9 + STAY - 1), 'it closes at the wrong time');
  const dear = shop([['coffee', 12, 33]]); sell(dear, 1e9 + 2 * H, 5); ok(dear.sold <= 1, `${dear.sold} sold at three times the price`); const back = shop([['coffee', 12, 11]]); ok(!sell(back, 1e9 - 9 * H, 5).length && back.open <= 1e9, 'a clock put back sells things'); sell(back, 1e9 - 8 * H, 5); ok(back.sold > 0, 'a clock put back stops the shop for good');
  // a crate sold at a fair price always earns more than it cost, and pricing far above or below fair never beats it by much
  for (const k of IDS) if (GOODS[k].w) { const g = GOODS[k], per = (p: number) => (p - g.w) * rate(k, p, 9); ok(per(g.f) > 0, `${g.n} loses money`); let top = 0; for (let p = 1; p <= g.f * 3; p++) top = Math.max(top, per(p)); ok(per(g.f) > top * .6, `${g.n}: a fair price earns ${per(g.f)}, the best ${top}`); }
}
/** Moving goods between the back room and the table loses and makes nothing. */
export function stockIsKept() {
  const s = shop([]), store: Record<string, number> = { coffee: 30, soap: 5, taffy: 1, candle: 9, beanie: 4 }, n = (k: string) => (store[k] ?? 0) + (s.items.find(q => q.k === k)?.n ?? 0); ok(shelve(s, store, 'coffee', 99) === MOST && n('coffee') === 30, 'coffee went missing'); for (const k of ['soap', 'taffy', 'candle'] as const) shelve(s, store, k, 99); ok(s.items.length === KINDS && !shelve(s, store, 'beanie', 1) && n('beanie') === 4, 'a fifth kind fits');
  shelve(s, store, 'coffee', -5); ok(n('coffee') === 30 && s.items[0].n === 7, 'taking some back'); shelve(s, store, 'coffee', -99); ok(n('coffee') === 30 && !s.items.some(q => q.k === 'coffee'), 'taking all back'); ok(shelve(s, store, 'print', 1) === 0 && !s.items.some(q => q.k === 'print'), 'sold what there is none of');
}
/** Raw fish sells at once; the smokehouse makes more of it, for a player with a shop. */
export function smokingPays() { for (const f of ALL) if (f.make) { const [g, n] = makes(f.id, 20)!; ok(n > 0 && n * GOODS[g].f > 20 * f.usd * .95, `${f.n}: ${n} × ${g} is worth less than raw`); } ok(makes('dogfish', 9) === null && lbs(3.21) === '3.2 lb', 'words'); }

/** Each room lies inside its real building on an upper floor, under the roof, above the ground, with its street door on open ground beside that building. */
export function roomsAreInsideTheirBuildings() {
  const B = new Map<number, { p: number[]; g: number; e: number }>(); for (const f of fs.readdirSync('public/data-pa/c')) if (/^-?\d_-?\d\.json$/.test(f)) for (const b of (JSON.parse(fs.readFileSync('public/data-pa/c/' + f, 'utf8')) as { b?: { i: number; p: number[]; g: number; e: number }[] }).b ?? []) if (HOMES.some(u => u.b === b.i)) B.set(b.i, b);
  for (const u of HOMES) {
    const b = B.get(u.b)!; ok(b, `no building ${u.b}`); ok(Math.abs(b.g - u.g) < .01, `${u.n}: the building stands at ${b.g}`); const f = frame(u); for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const [x, z] = out(f, (i / 8 - .5) * (u.w + .3), (j / 8 - .5) * (u.d + .3)); ok(within(x, z, b.p), `${u.n} sticks out at ${x.toFixed(1)}, ${z.toFixed(1)}`); ok(ground(x, z) < f.y - .3, `${u.n} is under the ground`); const [a, c] = into(f, x, z); ok(Math.abs(a - (i / 8 - .5) * (u.w + .3)) < 1e-6 && Math.abs(c - (j / 8 - .5) * (u.d + .3)) < 1e-6, 'in and out differ'); }
    ok(u.up + u.h + .1 < b.e, `${u.n} goes through the roof`); const [wx, wz] = out(f, 0, u.d / 2 + 1), [dx, dz, yaw] = u.door; ok(!within(wx, wz, b.p), `${u.n} looks at a wall`); const d = wall(dx, dz); ok(d > .4 && d < 2 && street(dx, dz) > .5, `${u.n}: the door is ${d.toFixed(1)} m from a wall`); ok(within(dx + Math.sin(yaw) * 2.5, dz + Math.cos(yaw) * 2.5, b.p), `${u.n}: the door faces away`);
  }
}
/** Furniture stays in the room, off the door and the kitchen and out of other furniture; every piece can stand somewhere in every home and is drawn. */
export function furnitureFits() {
  ok(hits([0, 0, 1, 1, 0], [.9, 0, 1, 1, 0]) && !hits([0, 0, 1, 1, 0], [1.1, 0, 1, 1, 0]) && hits([0, 0, 1, 1, 0], [1.1, 0, 1, 1, Math.PI / 4]), 'boxes'); for (const k of Object.keys(PIECES)) ok(drawn.includes(k), `${k} is not drawn`); for (const k of IDS) if (GOODS[k].home) ok(PIECES[k]?.shop, `${k} has no place at home`);
  for (const u of HOMES) for (const k of Object.keys(PIECES)) { let n = 0; for (let x = -9; x <= 9; x += .5) for (let z = -9; z <= 9; z += .5) for (let r = 0; r < 4; r++) { const q = settle(u, k, x, z, r * TURN), p = PIECES[k], c = Math.max(Math.abs(q.x) - u.w / 2, Math.abs(q.z) - u.d / 2); ok(c < -.02, `${k} is through a wall in ${u.n}`); if (fits(u, q, [])) { n++; ok(!hits([q.x, q.z, p.w, p.d, q.r], fixed(u)[1]), `${k} stands in the kitchen`); } } ok(n > 3, `no room for ${k} in ${u.n}`); }
  const u = HOMES[1], t = settle(u, 'table', 0, 1, 0); ok(fits(u, t, []) && !fits(u, t, [t]) && fits(u, t, [settle(u, 'rug', 0, 1, 0)]) && !fits(u, { k: 'nothing', x: 0, z: 0, r: 0 }, []), 'what may overlap');
  ok(cleanHome({ unit: 1, wall: 2, floor: 3, open: true, items: [t, settle(u, 'print', 4, 0, 0)] }), 'the server refuses a home the game makes');
}
/** Small things stand on tables, shelves and the floor, only with their whole foot, and one may be on a shelf above another. */
export function smallThingsStandOnOthers() {
  const u = HOMES[2], t = settle(u, 'table', 0, 1, TURN * 2), v = settle(u, 'vase', 0, 1.3, 0), far = settle(u, 'vase', 2.5, 1, 0); ok(foot(v, [t]) === .76 && under(v, [t]) === t && fits(u, v, [t]) && fits(u, t, [v]), 'a vase does not stand on a table'); ok(foot(far, [t]) === 0 && fits(u, far, [t]), 'a vase does not stand on the floor');
  const edge = settle(u, 'vase', .42, 1, 0); ok(!under(edge, [t]) && !fits(u, edge, [t]) && !fits(u, t, [edge]), 'a vase hangs over the edge'); ok(!fits(u, settle(u, 'bowl', 0, 1.32, 0), [t, v]) && fits(u, settle(u, 'bowl', 0, .8, 0), [t, v]), 'two things in one place'); ok(!fits(u, settle(u, 'vase', 0, 1, 0), [settle(u, 'sofa', 0, 1, 0)]), 'a vase on a sofa');
  const l = settle(u, 'ledge', 6, 1, 0), d = settle(u, 'dresser', 6, 1, TURN * 2), a = settle(u, 'gull', l.x, 1, TURN * 2); ok(l.r !== 0 && foot(a, [l, d]) === 1.42, `a gull at ${foot(a, [l, d])}`); ok(cleanHome({ unit: 2, wall: WALLS.length - 1, floor: FLOORS.length - 1, open: false, items: [t, { ...v, c: DYES.length - 1 }] })?.items[1].c === DYES.length - 1, 'the server loses the color'); ok(!cleanHome({ unit: 2, wall: 0, floor: 0, open: false, items: [{ ...v, c: 'red' }] }), 'a color that is none');
  ok(WALLS.length === WALL_N.length && FLOORS.length === FLOOR_N.length && DYES.length === DYE_N.length, 'names'); for (const [k, p] of Object.entries(PIECES)) { ok(!p.small || p.w < .4 && p.d < .4 && !p.wall && !p.top, k); ok(!p.earn || !p.usd && !p.shop, `${k} is earned and sold`); }
}
/** Keepsakes count what the save has counted. */
export function keepsakesAreEarned() { ok(!earned({}, 'jar') && !earned({ 'bf:n:agate': 5, 'bf:n:float': 6 }, 'jar') && earned({ 'bf:n:agate': 5, 'bf:n:float': 7 }, 'jar'), 'the jar'); ok(count({ 'gig:mail': 2, 'gig:air:mail': 2, 'gig:air:drop': 1 }, 'prop') === 3 && !earned({ light: 8 }, 'beacon') && earned({ light: 9 }, 'beacon') && !earned({ sofa: 99 }, 'sofa'), 'the others'); }
/** Whatever a save holds comes out whole: nothing at all, junk, or numbers no one could have. */
export function anySaveIsMended() {
  const e = mend(undefined); ok(!e.home && !e.pots && !e.shop.open && !Object.keys(e.fish).length, 'an empty one is not empty'); const j = mend({ fish: { coho: { n: 2, lb: 'x' }, a: null }, rod: 99, pots: -4, out: [{ at: 3 }, { at: 'pier', t: 5 }], store: { coffee: 2.7, gold: 99 }, shop: { name: [99], items: [{ k: 'coffee', n: 1e9, p: -3 }, { k: 'coffee' }, { k: 'zzz' }, null] }, home: { unit: 7 }, have: { bed: 1, x: -1 } });
  ok(j.rod === 2 && j.pots === 0 && j.out.length === 1 && j.store.coffee === 2 + STANDS[3].most - MOST /* what does not fit on the table is in the back room */ && !('gold' in j.store) && j.shop.items.length === 1 && j.shop.items[0].n === MOST && j.shop.items[0].p === 1 && j.shop.name.length === 2 && j.home === null && j.have.bed === 1 && !('x' in j.have), JSON.stringify(j));
  const g = mend({ home: { unit: 1, until: 5e12, wall: 1, floor: 1, open: true, items: [{ k: 'bed', x: 1, z: 1, r: 0 }] } }); ok(g.home?.until === 5e12 && g.home.items.length === 1 && g.home.open, 'a good home was lost'); ok(JSON.stringify(mend(g)) === JSON.stringify(g), 'mending twice changes it'); ok(j.shop.items.every(q => q.n <= MOST && q.p <= GOODS[q.k].f * 3), 'a mended shelf is over the limits');
}

const own = (lvl: number, o: object = {}) => mend({ shop: { name: [0, 0], lvl, ...o } }).shop, tally = (s: ReturnType<typeof own>, B: Record<string, number>) => [...s.items.map(q => q.n), ...Object.values(B)].reduce((a, n) => a + n, 0);
/** A stand of one's own never closes by itself, however long its owner is away, and takes no more than its goods are worth. */
export function anOwnStandStaysOpen() {
  const s = own(1, { open: 1e9, seen: 1e9, items: [{ k: 'coffee', n: 16, p: 11 }] }); sell(s, 1e9 + 400 * 864e5, 7); ok(s.open === 1e9 && !over(s, 1e9 + 400 * 864e5), 'it closed'); ok(s.items[0].n === 0 && s.took === 176 && s.sum === 176 && s.items.length === 1, `${s.sold} sold for ${s.took}`); ok(s.log.length === 1 && s.log[0].n === 16, 'the sales book is wrong');
}
/** Growing and shrinking keeps every single thing: what does not fit is in the back room. The price comes back whole for an hour, then three quarters. */
export function givingAStandBackLosesNothing() {
  const s = own(0), B: Record<string, number> = {}; for (let l = 1; l < STANDS.length; l++) { grow(s, 1e12); ok(s.lvl === l && refund(s, 1e12 + UNDO - 1) === STANDS[l].usd && refund(s, 1e12 + UNDO + 1) === Math.round(STANDS[l].usd * .75), 'refund'); ok(STANDS[l].kinds > STANDS[l - 1].kinds && STANDS[l].most > STANDS[l - 1].most, 'no bigger'); }
  IDS.slice(0, 8).forEach(k => { B[k] = 40; ok(shelve(s, B, k, 99) === STANDS[3].most, k); }); const n = tally(s, B); s.open = 5; s.all = 700; s.look = [3, 2, 1];
  shrink(s, B); ok(tally(s, B) === n && s.items.length === STANDS[2].kinds && s.open === 5, 'goods went missing'); ok(refund(s, 1e12) < STANDS[2].usd, 'a second whole refund'); shrink(s, B); shrink(s, B); ok(tally(s, B) === n && !s.lvl && !s.open && refund(s, 1e12) === 0 && s.all === 700 && s.look[0] === 3, 'something else was lost');
  const m = mend({ shop: { lvl: 0, items: IDS.slice(0, 8).map(k => ({ k, n: 24, p: 5 })) } }); ok(tally(m.shop, m.store as Record<string, number>) === 8 * 24 && m.shop.items.length === KINDS, 'a save with too much on the table loses it'); ok(JSON.stringify(mend(m)) === JSON.stringify(m), 'mending twice changes it');
}
/** The day's order can always be filled from the supply stand at a profit, is paid once a day, and takes nothing when there is not enough. */
export function theBigOrder() {
  ok(!order(5, 0), 'an order for a table by the day'); for (let lvl = 1; lvl < STANDS.length; lvl++) for (let d = 20000; d < 20400; d++) { const o = order(d, lvl)!, g = GOODS[o.k]; ok(g.w && !g.home && (g.lvl ?? 0) <= lvl && o.usd > o.n * g.f && o.n >= 6 && o.n <= 23, `${d}: ${o.n} ${o.k}`); }
  const o = order(20001, 2)!, s = own(2, { items: [{ k: o.k, n: 2, p: 5 }] }), B: Record<string, number> = { [o.k]: o.n - 3 }; ok(!fulfil(s, B, 20001) && B[o.k] === o.n - 3 && s.items[0].n === 2, 'took half an order'); B[o.k]++; ok(fulfil(s, B, 20001)?.usd === o.usd && !B[o.k] && s.items[0].n === 0, 'not handed over'); B[o.k] = 99; ok(!fulfil(s, B, 20001) && B[o.k] === 99, 'paid twice');
}
/** Regulars bring more buyers and only ever become more; filling up moves what fits and no more. */
export function regularsAndRefills() {
  let n = 0; for (let a = 0; a < 5000; a += 10) { const q = stars(own(1, { all: a })); ok(q >= n, 'a star was lost'); n = q; } ok(n === STARS.length, `${n} stars`); const go = (all: number) => { const s = own(3, { all, open: 1e9, seen: 1e9, items: [{ k: 'soap', n: 24, p: 8 }] }); sell(s, 1e9 + 90 * 6e4, 5); return s.sold; }; ok(go(4000) > go(0), 'regulars buy nothing');
  const s = own(1, { items: [{ k: 'soap', n: 4, p: 8 }, { k: 'taffy', n: 0, p: 8 }] }), B: Record<string, number> = { soap: 100, taffy: 3 }; ok(refill(s, B) === 15 && B.soap === 88 && !('taffy' in B) && s.items[1].n === 3, JSON.stringify([s.items, B]));
}
/** Every stand has room beside its neighbors, and whoever serves in the row by the shelter stands on the plaza. */
export function standsHaveRoom() {
  for (const [i, [x, z]] of TABLES.entries()) for (const [j, [a, b]] of TABLES.entries()) if (i && j > i) ok(Math.hypot(x - a, z - b) > SIZE[3].w + .2, `stands ${i} and ${j} touch`);
  for (const [i, [x, z]] of TABLES.entries()) for (const q of Object.values(SIZE)) { const f = facing(i), X = x + Math.sin(f) * q.back, Z = z + Math.cos(f) * q.back; ok(wall(X, Z) > .2 && ground(X, Z) > LAKE + .5, `nobody can serve at ${i}`); }
}
