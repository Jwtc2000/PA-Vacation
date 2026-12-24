/** The Homecoming Light, the parts of it that are only numbers: where everything is, how the radio finds the box, and how Josie steers for the lamp. No scene here, so the tests can play it.
 *  Bearings are the game's yaw: atan2(dx, dz). North is -z. */
export interface Spot { x: number; z: number }
export const clampAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const bearing = (a: Spot, b: Spot) => Math.atan2(b.x - a.x, b.z - a.z);
const RAD = Math.PI / 180;

/** The old post on the harbor side of Ediz Hook, at Harborview Park. The lamp goes on it. */
export const LAMP: Spot = { x: 178, z: -2574 };
/** Where you stand to work the lamp, and where people stand around it. */
export const HANDS: Spot = { x: 177.2, z: -2577.2 }, WALT_HERE = { x: 174.6, z: -2575.6, yaw: 1.9 }, JOSIE_HERE = { x: 176.4, z: -2572.8, yaw: -2.5 };
/** Walt's usual morning spot, and Dot's when nobody else has put her in town. */
export const WALT_THERE = { x: -1003.5, z: -2512.4, yaw: 3 }, DOT_HERE = { x: -60.2, z: -152.2, yaw: 2.3 };

/** Three places to listen from, and how far to the side (degrees) each one's echo off the hills is. */
export const EARS: (Spot & { n: string; echo: number; heard: string })[] = [
  { x: 139, z: -166, n: 'Hollywood Beach', echo: -95, heard: '“...phine, calling Ediz Hook...”' },
  { x: -340, z: -362, n: 'Pebble Beach Park', echo: 80, heard: '“...coming in on the next fog...”' },
  { x: 258, z: 58, n: 'Haynes Viewpoint', echo: 120, heard: '“...leave the light on.”' },
];
/** How well the radio hears, 0 to 1, turned `off` degrees away from the box. The echo is never as strong as the real thing. */
export const signal = (off: number, echo: number) => { const g = (a: number, w: number) => Math.exp(-((clampAngle(a * RAD) / RAD / w) ** 2)); return Math.max(g(off, 24), .6 * g(off - echo, 16)); };
/** Degrees off that still count as a good bearing, and how strong a signal must be before you can mark it at all. */
export const TRUE = 7, ENOUGH = .5;
/** Degrees on a compass. */
export const compass = (yaw: number) => (Math.round(180 - yaw / RAD) % 360 + 360) % 360;

/** Gus paced it out: so far west of him, and so far toward the harbor. One pace is a metre. */
export const PACES = { west: 25, north: 18 }, NEAR_ENOUGH = 2.2;
/** Knocks the lens can take on the way, and how sudden (m/s lost at once) a stop has to be to count as one. */
export const KNOCKS = 4, SUDDEN = 3;

/** Log rafts adrift in the harbor, and where Josie comes from and ties up. */
export interface Raft extends Spot { r: number }
const out = (deg: number, d: number): Spot => ({ x: LAMP.x + Math.sin(deg * RAD) * d, z: LAMP.z + Math.cos(deg * RAD) * d });
export const START = out(58, 560), MOOR: Spot = { x: 166, z: -2513 };
export const RAFTS: Raft[] = [{ ...out(58, 420), r: 17 }, { ...out(48, 330), r: 17 }, { ...out(66, 318), r: 17 }, { ...out(57, 215), r: 15 }, { ...out(36, 205), r: 15 }, { ...out(47, 118), r: 11 }];
/** Metres a second with a light to steer by and without one; radians a second she can turn; how far (radians) from the middle of the beam she can still see it; half her beam plus some. */
export const RUN = 6.5, CREEP = .8, TURN = .34, SEES = 13 * RAD, BODY = 5, HITS = 3, HOME = 16;

/** Josie's tug. She steers for the beam: a little ahead of her, on the line it draws across the water. */
export class Tug {
  x = START.x; z = START.z; yaw = bearing(START, LAMP); v = 0; hits = 0; /** Seconds since the last knock. */ calm = 9; /** Whether she can see the light. */ sees = false;
  /** 'hit' as she touches a raft, 'home' when she is there, 'lost' after too many knocks. */
  step(beam: number, dt: number): '' | 'hit' | 'home' | 'lost' {
    const r = Math.hypot(this.x - LAMP.x, this.z - LAMP.z), away = clampAngle(beam - bearing(LAMP, this)); this.sees = Math.abs(away) < SEES; this.calm += dt;
    if (this.calm > 1.6) {
      const l = Math.max(r - 60, 0), to = r < 95 ? MOOR : { x: LAMP.x + Math.sin(beam) * l, z: LAMP.z + Math.cos(beam) * l }; if (this.sees) { const d = clampAngle(bearing(this, to) - this.yaw), m = TURN * dt; this.yaw += Math.max(-m, Math.min(m, d)); }
      const want = this.sees ? RUN : CREEP; this.v += (want - this.v) * Math.min(1, dt * .7);
    } else this.v += (0 - this.v) * Math.min(1, dt * 1.5);
    this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt;
    for (const q of RAFTS) { const d = Math.hypot(this.x - q.x, this.z - q.z), m = q.r + BODY; if (d >= m) continue; this.x = q.x + (this.x - q.x) / (d || 1) * m; this.z = q.z + (this.z - q.z) / (d || 1) * m; if (this.calm > 1.6 && this.v > 1.5) { this.calm = 0; this.v = -2.5; this.hits++; return this.hits >= HITS ? 'lost' : 'hit'; } }
    return Math.hypot(this.x - MOOR.x, this.z - MOOR.z) < HOME ? 'home' : '';
  }
}
