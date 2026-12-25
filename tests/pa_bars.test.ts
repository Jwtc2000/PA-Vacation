import { WARES, STAFF, VISITORS } from '../src/regions/pa/stores/goods';
import { LAYOUTS } from '../src/regions/pa/stores/layout';
import { LIMIT, Tipsy } from '../src/regions/pa/stores/drinks';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

/** Every till sells something, every ware has a price and a line to say, and all staff have a name. */
export function everyCounterSells() {
  const used = new Set<string>(); let n = 0;
  for (const L of LAYOUTS) {
    for (const s of L.spots) { if (s.does === 'pay') used.add(s.menu ?? L.plan.id); if (s.does === 'look') ok(!!s.say?.length, `${L.plan.id}: ${s.id} says nothing`); if (s.price !== undefined) ok(s.price > 0 && s.price < 20, `${L.plan.id}: ${s.id} costs ${s.price}`); }
    for (const q of L.people) if (q.role === 'staff') ok(!!STAFF[`${L.plan.id}-${q.id}`], `${L.plan.id}-${q.id} has no name`);
  }
  for (const [k, W] of Object.entries(WARES)) { ok(used.has(k), `nowhere sells ${k}`); for (const w of W) { n++; ok(!!w.id || w.how === 'read' || (w.price! > 0 && !!w.say), `${k}: ${w.n}`); if (w.proof) ok(w.how === 'drink', `${w.n} is strong but not a drink`); } }
  for (const b of ['nightbar', 'tavern', 'taproom'] as const) { ok(WARES[b].some(w => w.proof) && WARES[b].some(w => w.how === 'drink' && !w.proof) && WARES[b].some(w => w.how === 'eat'), `${b} needs drinks with and without alcohol, and food`); ok(!!VISITORS[b], b); }
  return `${n} things`;
}
/** Drinks lean the view a little, wear off by themselves, food and water help, and the bar stops pouring. */
export function drinksStaySmall() {
  const d = new Tipsy(), most = (t0: number) => { let m = 0; for (let t = t0; t < t0 + 12; t += .1) m = Math.max(m, Math.abs(d.lean(t)[0])); return m; };
  ok(most(0) === 0, 'sober'); d.drink(12, 1); ok(most(12) < .003, 'one drink is not felt'); for (let i = 0; i < 9; i++) d.drink(30, 2.5); ok(d.at(30) === LIMIT, 'no more than the limit'); ok(!d.served(30), 'the bar stops'); const m = most(30); ok(m > .01 && m <= .03, `leans ${m}`);
  const n = d.at(60); d.help(60); ok(Math.abs(d.at(60) - n + .5) < 1e-9, 'food helps'); ok(d.served(200), 'served again later'); ok(d.at(60 + 75 * LIMIT) === 0 && most(500) === 0, 'it wears off');
}
