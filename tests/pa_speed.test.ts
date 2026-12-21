import { carTop, sprint } from '../src/regions/speed';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const mph = (v: number) => v * 2.23694;
/** Campus cars keep upstream's 24 m/s (17 long, 19 couch), +15% on sprint and +20% with the bigger motor; elsewhere standard cars top out at 88 mph. */
export function carTopSpeedByRegion() {
  const eq = (a: number, b: number, m: string) => ok(Math.abs(a - b) < 1e-9, `${m}: ${a}, expected ${b}`);
  eq(carTop(true, 24, true, 1, false)[0], 24, 'campus car'); eq(carTop(true, 24, true, 1, true)[0], 24 * 1.15, 'campus car sprinting'); eq(carTop(true, 24, true, 1.2, false)[0], 24 * 1.2, 'campus car, bigger motor'); eq(carTop(true, 17, false, 1, false)[0], 17, 'campus bus'); eq(carTop(true, 24, true, 1.2, true)[1], 1.2, 'campus pull');
  ok(Math.abs(mph(carTop(false, 24, true, 1, false)[0]) - 88) < .01 && carTop(false, 24, true, 1.2, true)[0] === carTop(false, 24, true, 1, false)[0], 'a Port Angeles car should top out at 88 mph, motor or not'); eq(carTop(false, 24, true, 1.2, true)[1], 1.2 * 1.35, 'Port Angeles pull'); eq(carTop(false, 19, false, 1.2, false)[0], 19 * 1.2, 'Port Angeles couch');
}
/** Sprinting on a bike or board keeps upstream's speeds on the campus and does not tuck. */
export function sprintByRegion() { const c = sprint(true), o = sprint(false); ok(c.bike === 11.5 && c.bikeAcc === 3.4 && c.board === 9.5 && !c.tuck, JSON.stringify(c)); ok(o.bike > c.bike && o.board > c.board && o.tuck, JSON.stringify(o)); }
