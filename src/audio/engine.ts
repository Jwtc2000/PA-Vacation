/**
 * A car engine made in code (PA-Vacation): one second of a four cylinder engine at 1500 rpm, rendered once and looped,
 * then played faster or slower for the rpm of a simple six speed gearbox. Nothing is recorded, so there is nothing to credit.
 */

/** The rpm the loop was rendered at: playing it at rate r sounds like BASE_RPM * r. */
export const BASE_RPM = 1500;
export const IDLE = 800, REDLINE = 6200;
/** rpm per metre a second in each gear, first to sixth. Sixth turns about 3600 rpm at 88 mph. */
export const GEARS = [400, 280, 200, 155, 125, 92];
const UP = 4800, DOWN = 2100;
/** 88 mph in metres a second, which sixth gear is made for. Top speeds are in src/regions/pa/power.ts. */
export const TOP_88 = 88 * 0.44704;

/** Follows the car's speed (m/s, negative in reverse) and throttle (0 to 1) and says how fast the engine turns, in which gear, and how hard it is working (0 to 1). */
export class Gearbox {
  gear = 0; rpm = 0; load = 0; private shift = 0;
  /** A key turn: the engine catches, flares and settles to idle. */
  start() { this.gear = 0; this.rpm = 300; this.load = .9; this.shift = -.5; }
  step(speed: number, throttle: number, dt: number) {
    const v = Math.abs(speed), th = Math.max(0, Math.min(1, throttle));
    if (this.shift > 0) this.shift = Math.max(0, this.shift - dt); else if (this.shift < 0) this.shift = Math.min(0, this.shift + dt);
    // change up near the top of a gear, down when it lugs; reverse uses first
    let want = v * GEARS[this.gear];
    if (speed > 0 && want > UP && this.gear < GEARS.length - 1) { this.gear++; this.shift = .22; want = v * GEARS[this.gear]; }
    else if (want < DOWN && this.gear > 0) { this.gear--; want = v * GEARS[this.gear]; }
    // stopped or slipping the clutch: the throttle alone revs it
    const free = IDLE + th * (v < 1.5 ? 1900 : 600), cranking = this.shift < 0 ? 1400 : 0;
    const target = Math.min(REDLINE, Math.max(want, v < 6 && this.gear === 0 ? Math.max(free, want) : IDLE) + cranking);
    this.rpm += (target - this.rpm) * Math.min(1, dt * (this.shift > 0 ? 4 : 9));
    this.load += ((this.shift > 0 ? .2 : th) - this.load) * Math.min(1, dt * 7);
    return this;
  }
}

/** Renders the loop: firing pulses (two a turn) with a little roughness from cycle to cycle, an exhaust rumble half as fast, and intake noise. */
export function renderEngineLoop(c: BaseAudioContext): AudioBuffer {
  const sr = c.sampleRate, f = BASE_RPM / 60 * 2, len = Math.round(sr), b = c.createBuffer(1, len, sr), d = b.getChannelData(0);
  // a whole number of firings fits in the loop, so it joins without a click
  const n = Math.round(f), per = len / n; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const amp = Array.from({ length: n }, () => .75 + rnd() * .5), lo = Array.from({ length: Math.ceil(n / 2) }, () => .8 + rnd() * .4);
  let noise = 0;
  for (let i = 0; i < len; i++) {
    const k = Math.floor(i / per), t = (i - k * per) / sr, T = t + per / sr;
    // each firing: a thump that rings at a couple of body resonances and dies away into the next one
    const thump = ring(amp[k], t) + ring(amp[(k + n - 1) % n], T);
    const rumble = lo[Math.floor(k / 2) % lo.length] * Math.sin(TAU * (n / 2) * i / len) * .35;
    noise = noise * .9 + (rnd() * 2 - 1) * .1; const hiss = noise * Math.exp(-t * 60) * .5;
    d[i] = (thump + rumble + hiss) * .6;
  }
  return b;
}
const TAU = Math.PI * 2, ring = (a: number, t: number) => a * Math.exp(-t * 90) * (Math.sin(TAU * 95 * t) * .9 + Math.sin(TAU * 210 * t) * .45 + Math.sin(TAU * 430 * t) * .18);
