/** The demolition derby's rules: cars that hunt each other round the arena until one still runs. Plain numbers, no three.js. One player can drive car 0. */
import { ARENA } from './plan';

export interface Wreck { x: number; z: number; yaw: number; v: number; /** Sliding sideways, from a blow. */ sx: number; sz: number; hp: number; /** Seconds of backing off left. */ back: number; prey: number; out: number; spin: number; /** How often it was hit, front, back and sides together. */ hits: number }
export const CARS = 7, RADIUS = 1.75, TOP = 11, COUNT = 5, LIMIT = 150;
/** Into the arena's own frame, and out of it. */
export const local = (x: number, z: number): [number, number] => { const a = x - ARENA.x, b = z - ARENA.z; return [a * ARENA.dx + b * ARENA.dz, -a * ARENA.dz + b * ARENA.dx]; }, world = (u: number, v: number): [number, number] => [ARENA.x + ARENA.dx * u - ARENA.dz * v, ARENA.z + ARENA.dz * u + ARENA.dx * v];
/** Cars in a ring, tails to the middle. */
export const line = (n = CARS): Wreck[] => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, [x, z] = world(Math.cos(a) * ARENA.a * .72, Math.sin(a) * ARENA.b * .72), [mx, mz] = world(0, 0); return { x, z, yaw: Math.atan2(x - mx, z - mz), v: 0, sx: 0, sz: 0, hp: 1, back: 1.2 + i % 3 * .4, prey: -1, out: 0, spin: 0, hits: 0 }; });
const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export interface Bang { x: number; z: number; /** Closing speed. */ v: number; a: number; b: number }
/** One step. drive: what the player does with car 0, or null when it drives itself. Gives back the blows. */
export function step(L: Wreck[], dt: number, drive: { x: number; y: number } | null, rnd = Math.random): Bang[] {
  const out: Bang[] = [];
  L.forEach((c, i) => {
    if (c.hp <= 0) { c.out += dt; c.v *= Math.exp(-2.5 * dt); } else {
      c.hp = Math.max(.01, c.hp - .0022 * dt); // tired motors: nobody can hide for ever
      let gas = 0, wheel = 0; if (drive && !i) { gas = drive.y; wheel = drive.x; }
      else {
        if (c.prey < 0 || L[c.prey].hp <= 0 || rnd() < dt * .12) { const o = L.map((q, j) => ({ j, d: Math.hypot(q.x - c.x, q.z - c.z) * (.6 + rnd()) })).filter(q => q.j !== i && L[q.j].hp > 0).sort((a, b) => a.d - b.d)[0]; c.prey = o ? o.j : -1; }
        const p = L[c.prey]; if (p) { const to = Math.atan2(p.x + Math.sin(p.yaw) * p.v * .4 - c.x, p.z + Math.cos(p.yaw) * p.v * .4 - c.z); // backs into them as often as not: that keeps the engine whole
          if (c.back > 0) { c.back -= dt; gas = -1; wheel = Math.max(-1, Math.min(1, -turn(c.yaw + Math.PI, to) * 1.4)); } else { gas = 1; wheel = -Math.max(-1, Math.min(1, turn(c.yaw, to) * 1.8)); if (Math.abs(c.v) < .6 && rnd() < dt * 1.5) c.back = .8 + rnd(); } }
        const [u, w] = local(c.x, c.z), e = Math.hypot(u / ARENA.a, w / ARENA.b); if (e > .93) { const [mx, mz] = world(0, 0), home = turn(c.yaw, Math.atan2(mx - c.x, mz - c.z)); if (Math.abs(home) < 1.5) { gas = 1; c.back = 0; wheel = -Math.max(-1, Math.min(1, home * 2)); } else { gas = -1; c.back = Math.max(c.back, .4); } }
      }
      const pull = 7 * (.45 + .55 * c.hp), top = TOP * (.5 + .5 * c.hp); c.v += gas * pull * dt; c.v -= c.v * (gas ? .35 : 1.4) * dt; c.v = Math.max(-top * .8, Math.min(top, c.v)); c.yaw -= wheel * 1.9 * Math.max(-1, Math.min(1, c.v / 4)) * dt;
    }
    c.yaw += c.spin * dt; c.spin *= Math.exp(-3.4 * dt); c.sx *= Math.exp(-3 * dt); c.sz *= Math.exp(-3 * dt); c.x += (Math.sin(c.yaw) * c.v + c.sx) * dt; c.z += (Math.cos(c.yaw) * c.v + c.sz) * dt;
    const [u, w] = local(c.x, c.z), e = Math.hypot(u / ARENA.a, w / ARENA.b); if (e > 1) { [c.x, c.z] = world(u / e, w / e); if (Math.abs(c.v) > 3) out.push({ x: c.x, z: c.z, v: Math.abs(c.v) * .4, a: i, b: -1 }); c.v *= -.25; c.sx = c.sz = 0; }
  });
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01; if (d >= RADIUS * 2) continue; const nx = dx / d, nz = dz / d, m = RADIUS * 2 - d; a.x -= nx * m / 2; a.z -= nz * m / 2; b.x += nx * m / 2; b.z += nz * m / 2;
    const va = [Math.sin(a.yaw) * a.v + a.sx, Math.cos(a.yaw) * a.v + a.sz], vb = [Math.sin(b.yaw) * b.v + b.sx, Math.cos(b.yaw) * b.v + b.sz], close = (va[0] - vb[0]) * nx + (va[1] - vb[1]) * nz; if (close <= .3) continue;
    // whoever is hit on the nose loses more than whoever hits with the trunk
    const hurt = (q: Wreck, x: number, z: number) => { const f = Math.sin(q.yaw) * x + Math.cos(q.yaw) * z; return .0112 * close * (f > .6 ? 1.35 : f < -.6 ? .6 : 1); }; if (close > 1.5) { for (const [q, x, z] of [[a, nx, nz], [b, -nx, -nz]] as const) { q.hp = Math.max(0, q.hp - hurt(q, x, z)); q.hits++; } out.push({ x: a.x + nx * RADIUS, z: a.z + nz * RADIUS, v: close, a: i, b: j }); }
    const push = close * .75; a.sx -= nx * push * .6; a.sz -= nz * push * .6; b.sx += nx * push * .6; b.sz += nz * push * .6; a.v *= .35; b.v *= .5; a.spin += (nx * Math.cos(a.yaw) - nz * Math.sin(a.yaw)) * -close * .12; b.spin += (nx * Math.cos(b.yaw) - nz * Math.sin(b.yaw)) * close * .12; if (close > 2) { a.back = Math.max(a.back, .7 + rnd() * .8); if (rnd() < .5) b.back = .5 + rnd() * .7; }
  }
  // two that finish each other off: the one that lost less still turns over
  if (L.every(c => c.hp <= 0)) L.reduce((a, b) => b.out < a.out || b.out === a.out && b.hits < a.hits ? b : a).hp = .02;
  return out;
}
/** The last one running, -1 while more are, -2 when none is. */
export const winner = (L: Wreck[]) => { const l = L.flatMap((c, i) => c.hp > 0 ? [i] : []); return l.length > 1 ? -1 : l[0] ?? -2; };
/** Places from the end: 1 for the winner. */
export const placeOf = (L: Wreck[], i: number) => 1 + L.filter((c, j) => j !== i && (c.hp > L[i].hp || c.hp <= 0 && L[i].hp <= 0 && c.out < L[i].out)).length;
