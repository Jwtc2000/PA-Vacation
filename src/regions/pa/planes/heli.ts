/** How the helicopters a player can fly move. Numbers only, so tests can check them. Metres, seconds and radians, as in flight.ts.
 *  Far kinder than a real one: hands off, it stops and hangs in the air. It slows down by itself on the way to the ground, rises by itself over a hillside ahead, and will not go down into the water. */
import { CEILING, type Flight, type Ground, type Stick, type Touch } from './flight';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), ease = (k: number, dt: number) => 1 - Math.exp(-k * dt), toward = (v: number, to: number, step: number) => v + clamp(to - v, -step, step);
/** m/s: fastest ahead, backwards, up and down. A touch at more than HIT ahead is a crash. */
export const TOP = 62, BACK = 10, CLIMB = 11, SINK = 9, HIT = 16;
/** Metres: how far over the water it stays. Rise over run: steeper ground than STEEP it cannot stand on. Seconds ahead that it looks for hills, and metres it keeps over them. */
export const OVER_SEA = 1.6, STEEP = .5, AHEAD = [.3, .6, 1, 1.5, 2.2, 3.2, 4.5], CLEAR = 7;

/** One step. The stick: gas is ahead and back, turn to the right, lift up and down. */
export function hover(f: Flight, c: Stick, at: Ground, dt: number): Touch {
  let go = f.go ?? 0, up = f.up ?? 0, spin = f.spin ?? 0; const done = (t: Touch) => { f.go = go; f.up = up; f.spin = spin; f.v = go < 0 ? -Math.hypot(go, up) : Math.hypot(go, up); f.path = f.v ? Math.asin(clamp(up / f.v, -1, 1)) : 0; return t; };
  if (f.ground) { // the rotor has to be at full speed before it lifts
    f.gas = toward(f.gas, c.lift > 0 ? 1 : .2, (c.lift > 0 ? .9 : .3) * dt); go = toward(go, 0, 8 * dt); spin = up = 0; f.bank += -f.bank * ease(6, dt); f.pitch += -f.pitch * ease(6, dt); f.x += Math.sin(f.yaw) * go * dt; f.z += Math.cos(f.yaw) * go * dt; f.y = at(f.x, f.z).y;
    if (f.gas >= .95 && c.lift > 0) { f.ground = false; up = 1.5; f.y += .05; } return done({});
  }
  const want = c.gas > 0 ? c.gas * TOP : c.gas * BACK, was = go, brake = Math.abs(want) < Math.abs(go) || want * go < 0; go = toward(go, want, (brake ? c.gas * go < 0 ? 14 : 8 : 9 * (1 - .55 * Math.abs(go) / TOP)) * dt);
  const quick = clamp(Math.abs(go) / 30, 0, 1); spin += (c.turn * (1.35 - .7 * quick) - spin) * ease(4, dt); f.yaw -= spin * dt; f.bank += (spin * .75 * quick - f.bank) * ease(4, dt); f.pitch += (clamp(-.1 * go / TOP - (go - was) / dt * .022, -.32, .26) - f.pitch) * ease(3, dt);
  const s = Math.sin(f.yaw), k = Math.cos(f.yaw), g0 = at(f.x, f.z), base = g0.y + (g0.wet ? OVER_SEA : 0), h = f.y - base;
  let rise = c.lift > 0 ? c.lift * CLIMB : c.lift * SINK; rise = Math.max(rise, -(1 + Math.max(0, h) * .55)); if (f.y > CEILING - 60) rise = Math.min(rise, (CEILING - f.y) * .2);
  if (go > 8) { // a hillside ahead: up in time, and slower where it is too steep for that
    let need = -Infinity; for (const t of AHEAD) { const g = at(f.x + s * go * t, f.z + k * go * t).y + (c.lift < 0 ? 1.5 : CLEAR); need = Math.max(need, (g - f.y) / t); }
    if (need > rise) rise = Math.min(30, need); if (need > 16) go = Math.max(8, go - Math.min(26, need) * dt); }
  up += (rise - up) * ease(rise > CLIMB ? 6 : 2.4, dt); f.gas = toward(f.gas, clamp(.6 + .35 * Math.abs(go) / TOP + up * .02, .4, 1), dt);
  f.x += s * go * dt; f.z += k * go * dt; f.y += up * dt; const g = at(f.x, f.z);
  if (g.wet) { if (f.y < g.y + OVER_SEA) { f.y = g.y + OVER_SEA; up = Math.max(0, up); } return done({}); }
  if (f.y > g.y) return done({}); const sink = Math.max(0, -up); f.y = g.y; up = 0; if (Math.abs(go) > HIT) return done({ crash: 'ground' });
  const lean = Math.hypot(at(f.x + 1.5, f.z).y - at(f.x - 1.5, f.z).y, at(f.x, f.z + 1.5).y - at(f.x, f.z - 1.5).y) / 3; if (lean > STEEP) { f.y += .4; return done({ steep: true }); }
  if (c.lift > 0) { f.y += .05; return done({}); } f.ground = true; f.path = 0; return done({ down: sink });
}
