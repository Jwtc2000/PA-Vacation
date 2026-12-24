// Rain and snow under a car's tyres (src/regions/pa/slick.ts): nothing changes when dry, wet is a little, snow is a lot, and a car can always be driven out of it.
import { bend, ease, HOLD, hold, limit, loose, road, spent, suits, type Road } from '../src/regions/pa/slick';
import { slide, type Body } from '../src/regions/pa/crash';
import { Rules } from '../src/regions/pa/rules';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const DRY = road(0, 0), WET = road(1, 0), SNOW = road(.5, 1), DT = 1 / 60, lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** The steering and the pedals of drive.ts on an endless flat road. x: 1 is full left; th: 1 is full throttle, -1 the brake. */
function drive(r: Road, v: number, seconds: number, how: (t: number, q: { side: number; speed: number }) => { x?: number; th?: number; hand?: boolean }, dt = DT) {
  let speed = v, side = 0, yaw = 0, steer = 0, x = 0, z = 0, far = 0; for (let t = 0; t < seconds; t += dt) {
    const { x: wx = 0, th = 0, hand = false } = how(t, { side, speed }), was = speed; if (th > 0) speed = speed < -.3 ? speed + 14 * dt : speed + 7 * th * (1 - Math.max(0, speed) / 43) * dt; else if (th < 0) speed = speed > .3 ? speed - 14 * dt : Math.max(-7, speed - 5 * dt);
    speed = limit(was, speed, r, dt); const used = spent(was, speed, r, dt); if (hand) speed = limit(speed, speed * Math.exp(-3 * dt), r, dt); const lim = lerp(.6, .16, Math.min(1, Math.abs(speed) / 22)); steer = lerp(steer, wx * lim, 1 - Math.exp(-8 * dt));
    const b = bend(speed, side, speed / 2.7 * Math.tan(steer), r, 1, used, hand, dt); speed = b.speed; side = b.side; yaw += b.turn * dt; x += (Math.sin(yaw) * speed + Math.cos(yaw) * side) * dt; z += (Math.cos(yaw) * speed - Math.sin(yaw) * side) * dt; far = Math.max(far, Math.abs(Math.atan2(side, speed)));
  } return { speed, side, yaw, x, z, far };
}
const stop = (r: Road, v: number) => { let d = 0; while (v > .3) { v = limit(v, v - 14 * DT, r, DT); d += v * DT; } return d; };

export function dryIsAsItAlwaysWas() {
  ok(DRY.w === 0 && DRY.s === 0 && hold(HOLD.bend, DRY) === Infinity && ease(DRY) === 1 && loose(DRY) === 1 && suits('bus', 12, DRY) === 1 && suits('pickup', 5, DRY) === 1, 'dry has an effect'); ok(limit(20, 3, DRY, DT) === 3 && limit(20, 3, DRY, 0) === 3 && spent(20, 3, DRY, DT) === 0, 'pedals');
  for (const turn of [-1.4, 0, .9]) for (const hand of [false, true]) { const b = bend(22, 0, turn, DRY, 1, 0, hand, DT); ok(b.speed === 22 && b.side === 0 && b.turn === turn, `a dry bend: ${JSON.stringify(b)}`); } const s = bend(0, 6, 0, DRY, 1, 0, false, DT).side; ok(Math.abs(s - 6 * Math.exp(-5 * DT)) < 1e-9, `a blow dies away as before: ${s}`);
}
export function roadsGetWorseWithoutAStep() {
  let last = Infinity; for (let i = 1; i <= 200; i++) { const q = i <= 100 ? road(i / 100, 0) : road(1, (i - 100) / 100), h = hold(HOLD.bend, q); ok(h <= last, `better at ${i}`); if (i > 25) ok(h > last * .9, `a jump at ${i}: ${last} to ${h}`); last = h; } ok(road(.05, 0).w < .06 && hold(HOLD.bend, road(.05, 0)) > 100, 'a cloudy day is dry'); ok(road(1, 1).w === 0 && road(0, .15).s === 0, 'snow takes the place of wet; a dusting is nothing');
}
/** From 30 mph (13.4 m/s). */
export function brakingTakesLonger() { const [d, w, s] = [DRY, WET, SNOW].map(r => stop(r, 13.4)); ok(w > d * 1.25 && w < d * 1.7 && s > d * 2.5 && s < d * 3.6, `${d}, ${w}, ${s} m`); return `${d.toFixed(1)}, ${w.toFixed(1)}, ${s.toFixed(1)} m from 30 mph`; }
/** Rain: a town corner is as ever, a fast hard bend slides a little. Snow: slides at town speed, and fast it runs wide, but never swaps ends by the wheel alone. */
export function bendsSlide() {
  const deg = (r: Road, v: number) => drive(r, v, 3, () => ({ x: 1 })).far * 57.3, w1 = deg(WET, 6), w2 = deg(WET, 20), s1 = deg(SNOW, 11), s2 = deg(SNOW, 25); ok(w1 < 1 && w2 > 4 && w2 < 25, `wet ${w1}, ${w2}`); ok(s1 > 3 && s1 < 35 && s2 < 35, `snow ${s1}, ${s2}`);
  const wide = [DRY, WET, SNOW].map(r => drive(r, 15, 1.2, () => ({ x: 1 })).yaw); ok(wide[0] > wide[1] && wide[1] > wide[2] * 1.5, `turned ${wide}`); return `slides ${w2.toFixed(0)}° in rain, ${s1.toFixed(0)}° in snow at 25 mph`;
}
export function gentleHandsHold() { const q = drive(SNOW, 9, 4, () => ({ x: .25 })); ok(q.far * 57.3 < 6 && q.yaw > .5, `${q.far * 57.3}° turning ${q.yaw}`); }
/** Letting go of the wheel after a slide straightens the car within a couple of seconds, and the handbrake does more than the wheel. */
export function slidesEnd() {
  for (const r of [WET, SNOW]) { const q = drive(r, 18, 5, t => ({ x: t < 1.5 ? 1 : 0 })); ok(Math.abs(q.side) < .3, `still sliding at ${q.side}`); }
  const hand = drive(SNOW, 15, 1.5, () => ({ x: 1, hand: true })), wheel = drive(SNOW, 15, 1.5, () => ({ x: 1 })); ok(hand.far > wheel.far * 1.8, `handbrake ${hand.far}, wheel ${wheel.far}`); const spin = drive(SNOW, 20, 12, t => ({ x: t < 3 ? 1 : 0, hand: t < 3, th: t > 3 ? 1 : 0 })); ok(Math.abs(spin.side) < .5 && spin.speed > 5, `after a spin: ${JSON.stringify(spin)}`);
}
/** The steepest streets in town climb about one in five. The hill takes .25 g of it (drive.ts), measured over four metres. */
export function hillsCanBeClimbed() { ok(hold(HOLD.pull, SNOW) * suits('bus', 12, SNOW) > .2 * 4 * .25 * 9.8 * 1.5, 'stuck'); }
export function noEnergyFromNothing() { for (const r of [DRY, WET, SNOW]) for (const dt of [1 / 144, 1 / 60, 1 / 20]) for (const hand of [false, true]) { let v = 24, s = 0, e = v * v; for (let t = 0; t < 6; t += dt) { ({ speed: v, side: s } = bend(v, s, 1.4, r, 1, 0, hand, dt)); const n = v * v + s * s; ok(Number.isFinite(n) && n <= e * 1.0001, `gained at ${dt}: ${e} to ${n}`); e = n; } } }
/** Slow computers and fast ones drive the same car. */
export function frameRateDoesNotMatter() { const [a, b] = [1 / 120, 1 / 30].map(dt => drive(SNOW, 16, 3, () => ({ x: 1, th: .5 }), dt)); ok(Math.abs(a.yaw - b.yaw) < .15 && Math.abs(a.speed - b.speed) < 1, `${JSON.stringify(a)} ${JSON.stringify(b)}`); }
export function othersDriveSlowerAndSlideFurther() {
  const R = new Rules({ speed: [30], school: [], stop: [], ban: [] } as never, [{ c: 'sec', a: 0, b: 1 }] as never, [] as never), dry = R.pace({ e: 0, v: 0 } as never, DT); R.ease = ease(SNOW); const slow = R.pace({ e: 0, v: 0 } as never, DT); ok(slow > dry * .5 && slow < dry * .75, `${dry} to ${slow}`);
  const go = (k: number) => { const b: Body = { x: 0, y: 0, z: 0, yaw: 0, l: 2.2, w: .9, vx: 0, vz: 8, spin: 0, m: 1400 }; let i = 0; while (!slide(b, DT, k) && i++ < 2000); return b.z; }; ok(go(loose(SNOW)) > go(1) * 2 && go(loose(WET)) > go(1) && go(loose(SNOW)) < 30, `${go(1)}, ${go(loose(WET))}, ${go(loose(SNOW))}`);
}
