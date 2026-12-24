// What stands in the shop windows: src/regions/pa/goods.ts.
import fs from 'node:fs';
import { equal, ok } from 'node:assert/strict';
import { packed, tradeOf, TRADES, unpacked, wallTrades } from '../src/regions/pa/goods';

const P = JSON.parse(fs.readFileSync('public/data-pa/pois.json', 'utf8')) as { n: string; b: number }[], is = (n: string) => TRADES[tradeOf(n)];
export function shopsShowTheirTrade() {
  for (const [n, t] of [['Elk Books', 'books'], ['Buoy Boutique', 'clothes'], ['Kelp Coffee', 'counter'], ['Gull Pizza', 'dining'], ['Pebble Flowers & Gifts', 'flowers'], ['Elk Auto Parts', 'tools'], ['Tread Cycles', 'bikes'], ["Judy's Barbershop", 'salon'], ['Snowcap Church', 'office'], ['High School', 'office'], ['Harbor Market', 'shelves'], ['Harbor Studio', 'pictures'], ['Otter Laundromat', 'laundry'], ['Marmot Wine Bar', 'dining'], ['Sitka Hobbies', 'goods']]) equal(is(n), t, n);
  const n = P.filter(p => !tradeOf(p.n)).length; ok(n < P.length * .1, `${n} shops without a trade`); ok(TRADES.every((_, k) => P.some(p => tradeOf(p.n) === k)), 'a trade nobody has'); return `${P.length - n} of ${P.length} shops have a trade`;
}
/** The shader takes one number apart again; it is a 32-bit float there. */
export function theNumberComesApartAgain() {
  for (let t = 0; t < TRADES.length; t++) for (const pane of [-1, 0, 1]) for (const shop of [0, 5, 96, 834]) { const v = packed(t, pane, shop), u = unpacked(v); equal(Math.fround(v), v); ok(v >= 10); equal(u.trade, t); equal(u.pane, pane); equal(u.shop, shop % 97); }
}
/** Every shop has the windows beside its sign, up to the end of a bay, and the parts cover the whole wall. */
export function wallsFollowTheirShops() {
  const w = (s: { b: number; x: number; z: number; t?: number }[]) => JSON.stringify(wallTrades(s, 7, 0, 0, 20, 0, 5)); equal(w([{ b: 7, x: 5, z: .1, t: 3 }]), '[[0,20,3]]'); equal(w([{ b: 7, x: 5, z: 0, t: 3 }, { b: 7, x: 12, z: 0, t: 3 }]), '[[0,20,3]]');
  equal(w([{ b: 7, x: 15, z: 0, t: 1 }, { b: 7, x: 5, z: 0, t: 3 }]), '[[0,12,3],[12,20,1]]'); equal(w([{ b: 7, x: 5, z: 0, t: 0 }, { b: 7, x: 12, z: 0, t: 4 }]), '[[0,8,0],[8,20,4]]'); for (const s of [[], [{ b: 8, x: 5, z: 0, t: 3 }], [{ b: 7, x: 5, z: 9, t: 3 }], [{ b: 7, x: 5, z: 0 }]]) equal(w(s), '[[0,20,0]]');
}
