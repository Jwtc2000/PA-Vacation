/** Jumping out of a small plane: how a player falls, how the canopy flies, and the painted targets to land on. Numbers only: the server (server/book.js) and the tests read this too. Metres, seconds and
 *  radians; yaw 0 points along +z. It is kinder than the real thing: the canopy opens by itself if nobody opens it, and nobody gets hurt. */
export interface Fall { x: number; y: number; z: number; yaw: number; vx: number; vy: number; vz: number; /** 0 while falling, then how far the canopy is open, up to 1. */ open: number; t: number }
/** What the player asks for: turn to the right, and forward (dive, or fly faster) or back (slow down), each -1 to 1. */
export interface Pull { turn: number; push: number }

/** Metres above the ground: too low to jump, and where the canopy opens by itself. m/s: how fast one falls flat and head down. */
export const LOW = 180, AUTO = 130, FLAT = 50, HEAD = 62;
const ease = (k: number, dt: number) => 1 - Math.exp(-k * dt);
/** Out of the door of a plane going that way. */
export const leap = (x: number, y: number, z: number, yaw: number, v: number, up: number): Fall => ({ x, y, z, yaw, vx: Math.sin(yaw) * v, vy: up - 1, vz: Math.cos(yaw) * v, open: 0, t: 0 });
/** One step down. up: metres to what is below. */
export function drop(f: Fall, c: Pull, up: number, dt: number) {
  f.t += dt; if (!f.open && up < AUTO) f.open = .01; if (f.open) f.open = Math.min(1, f.open + dt / 1.6);
  const o = f.open, fwd = Math.max(0, c.push), back = Math.max(0, -c.push); f.yaw -= c.turn * (o ? .4 + .65 * o : 1.3) * dt; const s = Math.sin(f.yaw), k = Math.cos(f.yaw);
  if (!o) { const go = 5 + 17 * fwd - 5 * back, e = ease(.55, dt); f.vx += (s * go - f.vx) * e; f.vz += (k * go - f.vz) * e; f.vy += (-(FLAT + (HEAD - FLAT) * fwd) - f.vy) * ease(.2, dt); }
  else { const go = 9.5 + 2.5 * fwd - 6.5 * back, e = ease(1.2 + 1.3 * o, dt); f.vx += (s * go - f.vx) * e; f.vz += (k * go - f.vz) * e; f.vy += (-(4.8 + 2.2 * fwd - 2 * back) - f.vy) * ease(.5 + 2 * o, dt); }
  f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
}

/** A painted target. */
export interface Target { id: string; n: string; x: number; z: number }
export const TARGETS: Target[] = [
  { id: 'airport', n: 'the airport', x: -4900, z: 100 }, { id: 'lawson', n: 'Lawson Airpark', x: 2400, z: 4200 }, { id: 'civic', n: 'Civic Field', x: 812, z: 838 },
  { id: 'beach', n: 'Hollywood Beach', x: 138, z: -160 }, { id: 'ridge', n: 'Hurricane Ridge', x: -5110, z: 16430 },
];
/** Rings of a target, from the middle: how far out, in metres, what landing there is called, and what it pays. */
export const RINGS: { r: number; n: string; cash: number; xp: number }[] = [{ r: 2, n: 'Dead center', cash: 60, xp: 40 }, { r: 6, n: 'Inner ring', cash: 35, xp: 25 }, { r: 12, n: 'On the target', cash: 15, xp: 15 }];
export const ring = (d: number) => RINGS.find(q => d <= q.r);
/** The closest target, and how far it is. */
export function nearest(x: number, z: number) { let t = TARGETS[0], d = Infinity; for (const q of TARGETS) { const e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; t = q; } } return { t, d }; }
/** How loud the air rushes past the player's ears, 0 to 1 (sounds.ts). */
export const air = { rush: 0 };
