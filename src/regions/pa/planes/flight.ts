/** How the small planes and helicopters a player can fly move, and where they stand (how a helicopter moves is heli.ts). Numbers only, so tests can check them. Metres, seconds and radians; yaw 0 points along +z, pitch is up, bank is right wing down.
 *  It is kinder than a real plane: hands off, it flies level; it will not climb so steeply that it stops flying; and there are no spins. */
export type PlaneId = 'redtail' | 'bluetail' | 'lowwing' | 'tealcopter' | 'redcopter';
export interface Plane {
  n: string; /** Half the span, and the length. */ half: number; L: number; /** Where the pilot's eyes are. */ eye: [number, number, number];
  /** Slowest speed at which the wings carry it, wings level. */ stall: number; /** Push of the engine at a standstill, m/s². */ push: number; /** Air drag, times speed squared. */ drag: number; /** How quickly it banks and lifts its nose, per second. */ quick: number;
  /** A helicopter: it goes by heli.ts, not by the numbers for wings. */ rotor?: boolean;
}
export const FLYERS: Record<PlaneId, Plane> = {
  redtail: { n: 'red-tailed plane', half: 5.5, L: 7.9, eye: [.25, 1.86, .3], stall: 24, push: 4.6, drag: .0006, quick: 1.7 },
  bluetail: { n: 'blue-tailed plane', half: 5.5, L: 7.9, eye: [.25, 1.86, .3], stall: 24, push: 4.6, drag: .0006, quick: 1.7 },
  lowwing: { n: 'low-wing plane', half: 4.9, L: 7.6, eye: [.25, 1.75, -.1], stall: 27, push: 5.2, drag: .0005, quick: 2.1 },
  tealcopter: { n: 'teal helicopter', half: 1.5, L: 7.6, eye: [-.34, 1.78, .95], stall: 0, push: 0, drag: 0, quick: 2, rotor: true },
  redcopter: { n: 'red helicopter', half: 1.5, L: 7.6, eye: [-.34, 1.78, .95], stall: 0, push: 0, drag: 0, quick: 2, rotor: true },
};
/** In the order the network counts them (byte 14 of mode 'plane'). Add new ones at the end. */
export const FLEET = Object.keys(FLYERS) as PlaneId[];
export const isPlane = (t: string): t is PlaneId => t in FLYERS;
export const isCopter = (t: string) => isPlane(t) && !!FLYERS[t].rotor;

/** path: the angle it really climbs at, which follows the nose. gas: where the throttle stands, 0 to 1. */
export interface Flight { x: number; y: number; z: number; yaw: number; pitch: number; bank: number; path: number; v: number; gas: number; ground: boolean; /** Helicopters: the speed ahead (backwards is negative) and up, and how fast it turns to the right. */ go?: number; up?: number; spin?: number }
/** What the pilot asks for, each -1 to 1: throttle, bank to the right and nose up. */
export interface Stick { gas: number; turn: number; lift: number }
/** The height of the ground, or of the water with wet set. */
export type Ground = (x: number, z: number) => { y: number; wet: boolean; /** Something that is not made for wheels: slower to roll on. */ soft?: boolean };
/** What happened: a landing (how fast it came down), or a crash. */
export interface Touch { down?: number; crash?: 'water' | 'ground'; /** A helicopter that cannot stand there: too steep. */ steep?: boolean }

const G = 9.81, clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), ease = (k: number, dt: number) => 1 - Math.exp(-k * dt), toward = (v: number, to: number, step: number) => v + clamp(to - v, -step, step);
/** Radians: steepest climb and dive asked for, and steepest bank. m/s: nothing goes faster, and a landing harder than HARD breaks it. Metres: nobody flies higher. */
export const UP = .36, DOWN = -.5, BANK = .9, FASTEST = 95, HARD = 6.5, CEILING = 2600;
/** Slowest speed that carries it in a bank. */
export const slowest = (p: Plane, bank: number) => p.stall / Math.sqrt(Math.max(.4, Math.cos(bank)));

export function fly(f: Flight, p: Plane, c: Stick, at: Ground, dt: number): Touch {
  f.gas = clamp(f.gas + c.gas * .75 * dt, 0, 1); const thrust = f.gas * p.push * (1 - f.v / 110), idle = .35 * (1 - f.gas);
  if (f.ground) return roll(f, p, c, thrust, at, dt);
  const slow = slowest(p, f.bank), lift = Math.min(1, (f.v / slow) ** 2), firm = clamp(f.v / slow, .25, 1);
  // the nose: up as steeply as the speed allows, level when left alone, and down by itself to keep flying
  let want = c.lift > 0 ? c.lift * UP * clamp((f.v - slow) / (slow * .5), 0, 1) : c.lift < 0 ? -c.lift * DOWN : 0; if (c.lift <= 0) want = Math.min(want, (f.v - slow * 1.2) * .06); if (f.y > CEILING - 100) want = Math.min(want, (CEILING - f.y) / 100 * UP);
  f.pitch += (Math.max(DOWN, want) - f.pitch) * ease(p.quick * firm, dt); f.bank += (c.turn * BANK - f.bank) * ease(p.quick * 1.15 * firm, dt);
  f.path += (f.pitch - f.path) * ease(3 * lift, dt); f.path = Math.max(-1.2, f.path - G * (1 - lift) / Math.max(12, f.v) * dt);
  f.v = clamp(f.v + (thrust - idle - p.drag * f.v * f.v - G * Math.sin(f.path)) * dt, 5, FASTEST); f.yaw -= G * Math.tan(f.bank) / Math.max(f.v, 20) * 1.6 * dt;
  const h = Math.cos(f.path) * f.v * dt, up = Math.sin(f.path) * f.v, x0 = f.x, z0 = f.z, was = at(x0, z0).y; f.x += Math.sin(f.yaw) * h; f.z += Math.cos(f.yaw) * h; f.y += up * dt;
  const g = at(f.x, f.z); if (f.y > g.y) return {}; f.y = g.y; if (g.wet) return { crash: 'water' };
  const sink = (g.y - was) / Math.max(dt, 1e-3) - up; if (sink > HARD || Math.abs(f.bank) > .55 || f.pitch < -.3) return { crash: 'ground' };
  f.ground = true; f.path = 0; return { down: Math.max(0, sink) };
}
function roll(f: Flight, p: Plane, c: Stick, thrust: number, at: Ground, dt: number): Touch {
  const g0 = at(f.x, f.z), s = Math.sin(f.yaw), k = Math.cos(f.yaw), back = c.gas < 0 && f.gas === 0;
  // brakes are the slower key held on once the throttle is shut; from a standstill it is pushed back by hand, slowly
  if (back && f.v <= .05) f.v = toward(f.v, -1.4, 1.2 * dt); else { const rub = (g0.soft ? .7 : .25) + (back ? 5.5 : 0); f.v += thrust * dt; f.v = toward(f.v, 0, (rub + p.drag * f.v * f.v) * dt); }
  const slow = p.stall; f.bank += (0 - f.bank) * ease(6, dt); f.yaw -= c.turn * clamp(f.v * .22, -.35, .85) / (1 + Math.max(0, f.v) / 14) * dt;
  f.x += s * f.v * dt; f.z += k * f.v * dt; const g = at(f.x, f.z), slope = (g.y - g0.y) / Math.max(.02, Math.abs(f.v) * dt); if (g.wet) return { crash: 'water' };
  if (slope > .5 && f.v > 9) return { crash: 'ground' };
  const nose = f.v > slow * .85 ? Math.max(0, c.lift) * .2 : 0; f.pitch += (nose - f.pitch) * ease(2.4, dt); f.path = 0;
  if (f.v > slow && f.pitch > .07 || f.y - g.y > 1 && f.v > slow * .7) { f.ground = false; f.path = Math.max(.02, f.pitch * .4); f.y = Math.max(f.y, g.y) + .05; return {}; }
  f.y = g.y; return {};
}

/** Where the planes stand, nose toward the way out. */
export interface Stand { id: string; type: PlaneId; n: string; x: number; z: number; yaw: number }
export const STANDS: Stand[] = [
  { id: 'fair1', type: 'redtail', n: 'the airport', x: -4600, z: 145, yaw: 2.85 }, { id: 'fair2', type: 'lowwing', n: 'the airport', x: -4622, z: 139, yaw: 2.85 },
  { id: 'lawson', type: 'bluetail', n: 'Lawson Airpark', x: 2560, z: 4032, yaw: .25 },
  { id: 'hospital', type: 'tealcopter', n: 'the hospital helipad', x: 1294.6, z: 320.4, yaw: 1.05 }, { id: 'fair3', type: 'redcopter', n: 'the airport', x: -4575, z: 150, yaw: 2.85 },
];
/** The runways, end to end and half as wide, for telling where a plane came down. */
export const RUNWAYS: { n: string; a: [number, number]; b: [number, number]; w: number }[] = [
  { n: 'the airport', a: [-6008.2, -340.8], b: [-4139.9, 158.5], w: 22 }, { n: 'the airport', a: [-5500.7, -951.2], b: [-4975.9, -112.6], w: 11 }, { n: 'Lawson Airpark', a: [2097.8, 4610.3], b: [2607, 4084.5], w: 10 }, { n: 'Ediz Hook', a: [578.6, -2593.4], b: [1950, -2502], w: 23 },
];
export function field(x: number, z: number) { return RUNWAYS.find(({ a, b, w }) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < w + 6; })?.n; }
/** How far a plane may go: the land the map has, less some room to turn. Past it the plane turns itself round. */
export const SKY = { x0: -7000, x1: 4500, z0: -4300, z1: 16950 };
export const past = (x: number, z: number) => x < SKY.x0 || x > SKY.x1 || z < SKY.z0 || z > SKY.z1;
/** The way back from there: the bank that brings the nose round to the middle of the map. */
export function homeward(f: Flight) { const cx = clamp(f.x, SKY.x0 + 2500, SKY.x1 - 2500), cz = clamp(f.z, SKY.z0 + 2500, SKY.z1 - 2500), a = Math.atan2(cx - f.x, cz - f.z) - f.yaw, d = Math.atan2(Math.sin(a), Math.cos(a)); return clamp(-d * 2, -.9, .9); }

/** A bank is steeper than the lean of a bike, so it is sent this much smaller (byte 19 holds 0.63 at most). */
export const WIRE_BANK = .6;
export const mph = (v: number) => Math.round(v * 2.23694), feet = (y: number) => Math.round(Math.max(0, y) * 3.28084 / 10) * 10;
