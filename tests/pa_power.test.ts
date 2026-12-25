// Engines, weight and hills (src/regions/pa/power.ts): vehicles differ, hills slow them by their power, and nothing gets stuck or runs away.
import { CAP, climbs, heavy, hill, pedals, SPECS, specOf, steady, type Spec } from '../src/regions/pa/power';
import { road, limit } from '../src/regions/pa/slick';
import { WIRE } from '../src/vehicles/models';
import { TOWN } from '../server/move.js';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); }, mph = (v: number) => v * 2.23694, all = Object.entries(SPECS), DT = 1 / 60;
/** Drives for some seconds on a slope (.1 climbs one in ten). Returns the speed and how far it went. */
function drive(s: Spec, v: number, th: number, grade: number, seconds: number, o: { boost?: number; away?: boolean; dt?: number } = {}) {
  let far = 0; const dt = o.dt ?? DT; for (let t = 0; t < seconds - 1e-9; t += dt) { v = hill(pedals(v, th, s, o.boost ?? 1, !!o.away, dt), grade * 4, 4, th, s, dt); far += v * dt; } return { v, far };
}
const upTo = (s: Spec, mps: number) => { let v = 0, t = 0; while (v < mps && t < 120) { v = pedals(v, 1, s, 1, false, DT); t += DT; } return t; };

export function everyKindReachesItsOwnTopSpeed() {
  for (const [n, s] of all) { const { v } = drive(s, 0, 1, 0, 90); ok(Math.abs(v - s.top) < .1, `${n}: ${mph(v)} of ${mph(s.top)} mph`); ok(drive(s, 0, 1, 0, 90, { boost: 1.62 }).v <= s.top + .1, `${n} with sprint and the bigger motor passes its top speed`); }
  ok(Math.abs(mph(SPECS.sport.top) - 150) < .01 && all.every(([, s]) => s.top <= CAP), 'the quickest do 150'); ok(new Set(all.map(([, s]) => s.top)).size > 8, 'they are all alike');
}
export function quickAndSlowToSpeed() { const [car, old, sport, truck, log] = (['car', 'old', 'sport', 'truck', 'log'] as const).map(k => upTo(SPECS[k], 40 / 2.23694)); ok(sport < car && car < old && old < truck && truck < log && car < 4 && log > 8 && log < 25, `${[sport, car, old, truck, log]}`); return `0 to 40 mph: sports car ${sport.toFixed(1)}, car ${car.toFixed(1)}, old car ${old.toFixed(1)}, truck ${truck.toFixed(1)}, log truck ${log.toFixed(1)} s`; }
export function hillsSlowTheHeavyMost() {
  const at = (k: keyof typeof SPECS, g: number) => drive(SPECS[k], SPECS[k].top, 1, g, 120).v, share = (k: keyof typeof SPECS) => at(k, .1) / SPECS[k].top;
  ok(share('sport') > share('car') && share('car') > share('old') && share('old') > share('truck') && share('truck') > share('log'), 'order'); ok(share('car') > .75 && share('car') < .95, `car ${share('car')}`); ok(mph(at('log', .1)) > 15 && mph(at('log', .1)) < 32, `log truck ${mph(at('log', .1))}`);
  for (const [n, s] of all) for (const g of [.03, .1, .18]) ok(Math.abs(climbs(s, g, 1) - drive(s, s.top, 1, g, 200).v) < .15, `${n} at ${g}: traffic climbs at another speed than the player`);
  return `up one in ten: ${(['sport', 'car', 'old', 'pickup', 'truck', 'log'] as const).map(k => `${k} ${mph(at(k, .1)).toFixed(0)}`).join(', ')} mph`;
}
/** The steepest streets in town climb about one in five; every vehicle can start on one in four. */
export function nothingGetsStuck() { for (const [n, s] of all) { ok(drive(s, 0, 1, .25, 6).v > 1.2, `${n} cannot start uphill`); ok(drive(s, 0, -1, -.2, 4).v < -1, `${n} cannot back up a hill`); } const snow = road(.5, 1); let v = 0; for (let i = 0; i < 300; i++) { const to = pedals(v, 1, SPECS.log, 1, false, DT); v = hill(limit(v, to, snow, DT), .8, 4, 1, SPECS.log, DT); } ok(v > .5, `a log truck in snow: ${v}`); }
export function downhillRunsFaster() {
  for (const [n, s] of all) { const f = drive(s, s.top, 1, -.12, 60).v; ok(f <= s.most + 1e-9 && s.most <= Math.max(CAP, s.top) + 1e-9, `${n} runs away: ${mph(f)}`); ok(s.most < TOWN.caps[8].h - .5, `${n} is faster than the server allows`); }
  ok(drive(SPECS.log, SPECS.log.top, 1, -.08, 30).v > SPECS.log.top * 1.15, 'a log truck does not gain on a hill'); ok(drive(SPECS.sport, SPECS.sport.top, 1, -.12, 30, { boost: 1.62 }).v <= CAP + 1e-9, 'past 150');
  ok(drive(SPECS.car, 8, 0, -.1, 10).v > 11, 'it does not gain speed rolling down');
}
/** At town speeds the wheel does what it always did; at 150 mph a full turn of it is a wide bend. */
export function steeringCalmsDownWithSpeed() { ok(steady(1.3, 22, 1) === 1.3 && steady(-2, 10, 1) === -2, 'town'); const t = steady(4, SPECS.sport.top, 1); ok(t > .4 && t < .8 && steady(-4, SPECS.sport.top, 1.35) < -t, `${t}`); }
export function weightCarriesOn() { const roll = (k: keyof typeof SPECS) => drive(SPECS[k], 20, 0, 0, 5).v; ok(roll('log') > roll('car') && roll('car') > 12 && roll('car') < 18.5, `${roll('log')}, ${roll('car')}`); const stop = (s: Spec) => { let v = 20, d = 0; while (v > 0) { v = pedals(v, -1, s, 1, false, DT); d += v * DT; if (v < .3) break; } return d; }; ok(stop(SPECS.log) > stop(SPECS.car) * 1.5, 'braking'); }
export function staysWhereItStopped() { for (const [n, s] of all) for (const g of [-.2, .2]) { ok(drive(s, 0, 0, g, 5).v === 0, `${n} rolls off by itself`); } for (const g of [0, -.15, .15]) ok(drive(SPECS.car, 20, 0, g, 40, { away: true }).v === 0, `with the phone out on ${g}`); }
export function frameRateDoesNotMatter() { for (const [n, s] of all) for (const g of [-.1, 0, .1]) { const [a, b] = [1 / 144, 1 / 20].map(dt => drive(s, 0, 1, g, 12, { dt })); ok(Math.abs(a.v - b.v) < .5 && Math.abs(a.far - b.far) < 6, `${n} on ${g}: ${a.v}, ${a.far} and ${b.v}, ${b.far}`); } }
export function everyVehicleIsListed() { for (const t of new Set(WIRE)) { const s = specOf(t); ok(s.top > 0, t); } ok(heavy(specOf('logtruck')) && heavy(specOf('schoolbus')) && !heavy(specOf('van')) && specOf('new long thing', 9) === SPECS.truck, 'lists'); }
