// The shop at every fuel station (src/regions/pa/stores/fuel.ts): each set of pumps on the map has one, and its door is clear.
import fs from 'fs';
import { FUEL, FUEL_CLERKS, FUEL_SHOP, fuelId, NO_SHOP } from '../src/regions/pa/stores/fuel';
import { STAFF, WARES } from '../src/regions/pa/stores/goods';
import { LAYOUTS } from '../src/regions/pa/stores/layout';
import { STORE_NAMES } from '../src/regions/pa/stores/names';
import { frame, PLANS, toLocal } from '../src/regions/pa/stores/plans';
import type { BData, ChunkData } from '../src/world/types';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/', all: ChunkData[] = fs.readdirSync(D + 'c').map(f => JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')));
const mid = (b: BData) => { let x = 0, z = 0; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i]; z += b.p[i + 1]; } return [x / (b.p.length / 2), z / (b.p.length / 2)]; };

export function everyFuelStationHasAShop() {
  const pumps = all.flatMap(d => (d.b ?? []).filter(b => (b as BData & { fu?: number }).fu && !NO_SHOP.includes(b.i))), shops = FUEL.map((_, i) => PLANS.find(p => p.id === fuelId(i))!); ok(pumps.length === FUEL.length && shops.every(Boolean) && new Set(FUEL.map(f => f.b)).size === FUEL.length, `${pumps.length} sets of pumps, ${FUEL.length} shops`);
  for (const b of pumps) { const [x, z] = mid(b); ok(shops.some(p => Math.hypot(frame(p).x - x, frame(p).z - z) < 75), `no shop at the pumps of ${b.i}`); }
  const signs = JSON.parse(fs.readFileSync(D + 'pois.json', 'utf8')) as { b: number; k: string }[]; for (const p of shops) ok(signs.some(s => s.b === p.b && (s.k === 'fuel' || s.k === 'grocery')), `building ${p.b} is no fuel station`);
  for (const i of NO_SHOP) { const b = all.flatMap(d => d.b ?? []).find(b => b.i === i)!, [x, z] = mid(b), g = frame(PLANS.find(p => p.id === 'grocery2')!); ok(Math.hypot(g.x - x, g.z - z) < 130, `the pumps of ${i} are far from their grocery store`); }
  return `${shops.length} shops`;
}
/** Nothing on the map stands in a doorway: no vending machine, bin or post. */
export function theirDoorsAreClear() {
  const props = all.flatMap(d => d.p ?? []);
  FUEL.forEach((_, i) => { const p = PLANS.find(q => q.id === fuelId(i))!, f = frame(p); for (const q of props) { const [u, v] = toLocal(f, q[1], q[2]); ok(!(Math.abs(u) < p.door / 2 + .6 && v > -2.6 && v < .5), `${p.id}: a ${q[0]} stands in the doorway`); } });
}
/** One shop many times: the same name and shelf, room to walk, and somebody else at each till. */
export function theyAreTheSameShop() {
  FUEL.forEach((_, i) => { const id = fuelId(i), L = LAYOUTS.find(l => l.plan.id === id)!; ok(STORE_NAMES[id] === FUEL_SHOP && L.name === FUEL_SHOP.name, id + ': name'); ok(WARES[id].length >= 5 && WARES[id].every(w => w.price! > 0 && w.price! <= 10 && w.say), id + ': goods'); ok(STAFF[`${id}-clerk`].n === FUEL_CLERKS[i], id + ': clerk');
    ok(L.fix.some(f => f.k === 'cooler') && L.fix.some(f => f.k === 'counter') && L.spots.some(s => s.does === 'pay'), id + ': a cooler, a counter and a till'); const c = L.fix.find(f => f.k === 'counter')!; ok(Math.abs(c.u) > 1.6, id + ': the counter is in the doorway'); });
  ok(new Set(FUEL_CLERKS).size === FUEL.length, 'two shops share a clerk');
}
