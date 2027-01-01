/** What a vehicle's engine, brakes and weight do on the road and on a hill. Every kind has its own top speed on level ground, its own pull, and an engine that has to lift the weight behind it:
 *  a car loses some speed on a steep street, an old one more, and a loaded log truck crawls up it. Downhill the weight pushes, so whatever is slow for want of power goes faster there, and heavy things take longer to stop.
 *  The quickest do 150 mph, and nothing passes that. drive.ts asks here outside the campus; vehicles.ts asks how fast heavy traffic climbs. Rain and snow (slick.ts) come on top of this. */
import { clamp } from '../../core/ctx';

const MPH = .44704, G = 9.8;
/** top: m/s on level ground. pull: the most it speeds up, m/s². power: watts for every kilo it moves, which is what hills and high speeds eat. brake: m/s². drag: what a rolling engine and tyres take when the driver lets go, a second.
 *  most: m/s it never passes, downhill or not. */
export interface Spec { top: number; pull: number; power: number; brake: number; drag: number; most: number }
/** 150 mph, the most anything does. The server's limit for a car (TOWN in server/move.js) is just above it. */ export const CAP = 150 * MPH;
/** How much faster than on level ground a hill can make a slow vehicle go. */ const RUN = 1.2;
const spec = (mph: number, pull: number, power: number, brake: number, drag: number): Spec => { const top = mph * MPH; return { top, pull, power, brake, drag, most: Math.min(CAP, top * RUN) }; };
/** Judged by ear and eye, not by anybody's data sheet: cars here pull and brake harder than real ones. */
export const SPECS = {
  car: spec(115, 7, 80, 14, .035), quick: spec(135, 7.8, 110, 14, .035), sport: spec(150, 9, 160, 15, .035), police: spec(140, 8.5, 140, 15, .035),
  old: spec(92, 5.4, 50, 12.5, .04), suv: spec(110, 6.2, 66, 13, .035), pickup: spec(102, 6, 60, 12.5, .035), rough: spec(85, 5.4, 46, 12, .045),
  van: spec(95, 4.8, 46, 12, .03), ambulance: spec(90, 4.4, 40, 11, .03),
  truck: spec(72, 3.6, 25, 10, .022), fire: spec(70, 3.6, 22, 9.5, .02), bus: spec(65, 3.2, 18, 9.5, .02), garbage: spec(60, 3.2, 16, 9, .02), log: spec(65, 3, 13, 8, .014),
  dirt: spec(68, 8, 95, 12.5, .06), tub: spec(50, 5, 26, 12, .05), odd: spec(88, 6.5, 60, 13, .04),
};
const KIND: Record<string, keyof typeof SPECS> = {
  sedan: 'old', wagon: 'old', hatch: 'old', compact: 'old', car6: 'old', sedan2: 'quick', car1: 'sport', car7: 'sport', uwfm: 'sport', police: 'police',
  car8: 'suv', car5: 'pickup', pickup: 'pickup', lifted: 'pickup', doutrive: 'pickup', car4: 'rough', bokaroo: 'rough', van: 'van', car3: 'van', ambulance: 'ambulance',
  boxtruck: 'truck', rentaltruck: 'truck', delivery: 'truck', foodtruck: 'truck', pizzatruck: 'truck', servicetruck: 'truck', flatbed: 'truck', fireengine: 'fire', bus: 'bus', schoolbus: 'bus', garbagetruck: 'garbage', logtruck: 'log',
  dirtbike: 'dirt', couch: 'tub', hotdog: 'odd', swan: 'odd',
};
/** What a type of vehicle can do. One that is not in the list goes by its length. */
export const specOf = (type: string, len = 4.5): Spec => SPECS[KIND[type] ?? (len > 6 ? 'truck' : 'car')];
/** What the air takes at v, m/s². A little is left over at the top speed, so that it is reached in good time. */
const air = (v: number, s: Spec) => .82 * s.power * v * v / s.top ** 3;
/** What the engine gives at v, m/s²: held back by the tyres and the gears at first, and then by its power. */
const engine = (v: number, s: Spec) => Math.min(s.pull, s.power / Math.max(1, v));
/** The slope as the share of the weight that pulls along the road. rise: metres up over `over` metres along. */
const lean = (rise: number, over: number) => rise / Math.hypot(rise, over);

/** One moment of the pedals, on level ground. th: 1 is full throttle, -1 the brake and then reverse. boost: a held sprint and a bigger motor. away: nobody is at the pedals (the phone or a menu is open), and it eases to a stop. */
export function pedals(v: number, th: number, s: Spec, boost: number, away: boolean, dt: number) {
  const less = (by: number) => Math.sign(v) * Math.max(0, Math.abs(v) - by * dt);
  if (th > .05) { if (v < -.3) return Math.min(0, v + s.brake * dt); const pull = v <= s.top ? engine(v, s) * th * boost : 0, to = v + (pull - air(v, s)) * dt; return v <= s.top ? Math.min(s.top, to) : to; }
  if (th < -.05) return v > .3 ? Math.max(0, v - s.brake * dt) : v <= -7 ? less(1) : Math.max(-7, v - Math.min(5, s.pull) * dt);
  return less(.25 + s.drag * Math.abs(v) + air(v, s) + (away ? 3.5 : 0));
}
/** One moment of the hill. It holds still by itself on anything but a cliff once it has stopped and nobody touches the pedals. */
export function hill(v: number, rise: number, over: number, th: number, s: Spec, dt: number) {
  const k = lean(rise, over); if (Math.abs(th) <= .05 && Math.abs(v) < .3 && Math.abs(k) < .35) return 0;
  const to = v - k * G * dt; return clamp(to, Math.min(v, -11), Math.max(v, s.most));
}
/** The speed a vehicle can keep up on a slope, flat out: for traffic. */
export function climbs(s: Spec, rise: number, over: number) { const k = lean(rise, over) * G; if (k <= 0) return s.top; let a = 0, b = s.top; for (let i = 0; i < 14; i++) { const v = (a + b) / 2; if (engine(v, s) > k + air(v, s)) a = v; else b = v; } return Math.max(2.5, a); }
/** Is it heavy for its engine? Those are the ones that slow down for hills in traffic. */
export const heavy = (s: Spec) => s.power < 30;
/** The most a car swings round in a bend on a dry road, m/s². Town speeds never come near it; without it a car at 150 mph would turn on the spot. */ const SWING = 40;
/** How fast the car turns when the wheel asks for this much. */
export const steady = (turn: number, v: number, grip: number) => { const top = SWING * grip / Math.max(1, Math.abs(v)); return clamp(turn, -top, top); };
