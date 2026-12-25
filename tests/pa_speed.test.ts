import { carTop, sprint } from '../src/regions/speed';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
/** Campus cars keep upstream's 24 m/s (17 long, 19 couch), +15% on sprint and +20% with the bigger motor. The rest of the world is in pa_power.test.ts. */
export function campusCarTopSpeed() {
  const eq = (a: number, b: number, m: string) => ok(Math.abs(a - b) < 1e-9, `${m}: ${a}, expected ${b}`);
  eq(carTop(24, 1, false)[0], 24, 'campus car'); eq(carTop(24, 1, true)[0], 24 * 1.15, 'sprinting'); eq(carTop(24, 1.2, false)[0], 24 * 1.2, 'bigger motor'); eq(carTop(17, 1, false)[0], 17, 'bus'); eq(carTop(24, 1.2, true)[1], 1.2, 'pull');
}
/** Sprinting on a bike or board keeps upstream's speeds on the campus and does not tuck. */
export function sprintByRegion() { const c = sprint(true), o = sprint(false); ok(c.bike === 11.5 && c.bikeAcc === 3.4 && c.board === 9.5 && !c.tuck, JSON.stringify(c)); ok(o.bike > c.bike && o.board > c.board && o.tuck, JSON.stringify(o)); }
