/** A car that meets a wall or a guardrail at a shallow angle scrapes along it instead of stopping dead. drive.ts calls glance() before its bumper probes. Not on the campus. */
import type * as THREE from 'three';
import { G, clamp } from '../../core/ctx';
import { REGION } from '../../core/region';
import { CG, grp } from '../../world/world';
import type { Box } from '../../vehicles/hit';

/** Slower than this (m/s) a wall just stops the car, so parking against one stays easy. */
export const SLOW = 6, /** Sine of the steepest angle that still glances off: about 35 degrees. */ STEEP = .57;
const TURN = 8 /* rad/s */, AHEAD = .07 /* s before the bumper gets there */; let rang = 0;
/** What a wall does to a car heading along (fx, fz) with the wall's level normal (nx, nz): how far to turn, and the share of speed it keeps. null: too steep, or it is moving away. */
export function deflect(fx: number, fz: number, nx: number, nz: number): { turn: number; keep: number } | null {
  let s = fx * nx + fz * nz; if (s > 0) { nx = -nx; nz = -nz; s = -s; } /* a mesh's normals can face either way */ if (-s < .01 || -s > STEEP) return null;
  const tx = fx - nx * s, tz = fz - nz * s; let turn = Math.atan2(tx, tz) - Math.atan2(fx, fz); turn = Math.atan2(Math.sin(turn), Math.cos(turn)); return { turn, keep: 1 + s * .45 };
}
/** Turns the car along the wall just ahead of either front corner. Changes the car's heading and speed, and me and f to match. */
export function glance(r: { yaw: number; speed: number }, me: Box, f: THREE.Vector3, dt: number) {
  rang = Math.max(0, rang - dt); if (REGION.uw || r.speed < SLOW) return; const far = me.l + r.speed * AHEAD + .1; let best = far, n: { x: number; y: number; z: number } | null = null;
  for (const k of [-.9, .9]) { const h = G.phys.castRayAndGetNormal(new G.R.Ray({ x: me.x + f.z * me.w * k, y: me.y + .75, z: me.z - f.x * me.w * k }, { x: f.x, y: 0, z: f.z }), far, true, undefined, grp(CG.CHAR, CG.BUILD | CG.PROP), G.player.col); if (h && h.timeOfImpact < best) { best = h.timeOfImpact; n = h.normal; } }
  if (!n || Math.abs(n.y) > .5) return; const l = Math.hypot(n.x, n.z); if (!l) return; /* a corner that starts inside something thin, such as a sign post, has no wall to scrape along */ const d = deflect(f.x, f.z, n.x / l, n.z / l); if (!d) return;
  const step = clamp(d.turn, -TURN * dt, TURN * dt), v = r.speed; r.yaw += step; me.yaw = r.yaw; f.set(Math.sin(r.yaw), 0, Math.cos(r.yaw)); if (d.turn) r.speed *= 1 - (1 - d.keep) * Math.abs(step / d.turn);
  if (rang <= 0 && Math.abs(d.turn) > .05) { G.snd.crash(clamp(v * Math.abs(d.turn) / 14, .12, .7)); G.player.shake = Math.max(G.player.shake, Math.min(.2, v * Math.abs(d.turn) / 40)); rang = .5; }
}
