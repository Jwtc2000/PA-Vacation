// Jumping out of a plane: how the fall and the canopy behave, where the painted targets are, and that the server's referee lets it all happen.
import { street, wall } from './pa_ground';
import { ground as land } from '../server/ground.js';
import { Referee } from '../server/move.js';
import { STATE } from '../server/validate.js';
import { MODES } from '../src/net/proto';
import { AUTO, HEAD, LOW, RINGS, TARGETS, drop, leap, nearest, ring, type Fall } from '../src/regions/pa/planes/jump';
import { CEILING, field, past } from '../src/regions/pa/planes/flight';

const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); }, at = (x: number, z: number) => land('pa').at(x, z) as number, H = 1 / 50;
/** Falls until the ground at y = 0, asking for pull(f) all the way. */
const fall = (f: Fall, pull: (f: Fall) => { turn: number; push: number } = () => ({ turn: 0, push: 0 }), each?: (f: Fall) => void) => { let top = 0; for (let i = 0; i < 60000 && f.y > 0; i++) { drop(f, pull(f), f.y, H); top = Math.max(top, -f.vy); each?.(f); } return top; };

export function the_canopy_opens_by_itself_in_time() {
  for (const push of [0, 1]) for (const y of [LOW, 600, CEILING]) { const f = leap(0, y, 0, 0, 55, 0); let open = 0; const top = fall(f, () => ({ turn: 0, push }), q => { if (q.open && !open) open = q.y; }); ok(open > 0 && open <= AUTO, `opened at ${open}`); ok(top <= HEAD, `fell at ${top}`); ok(-f.vy < 7.5, `landed at ${-f.vy} m/s from ${y}`); }
}
export function braking_makes_a_soft_landing() { const f = leap(0, 400, 0, 0, 50, 0); fall(f, () => ({ turn: 0, push: -1 })); ok(-f.vy < 3.2 && Math.hypot(f.vx, f.vz) < 4, `${-f.vy} down, ${Math.hypot(f.vx, f.vz)} along`); }
/** A pilot who only turns toward the middle and brakes over it gets there. */
export function a_target_can_be_hit() {
  const L: string[] = []; for (const [x, z] of [[250, 0], [-300, 200], [0, -400]]) { const f = leap(x, 900, z, 1, 50, 0); fall(f, q => { const a = Math.atan2(-q.x, -q.z) - q.yaw, w = Math.atan2(Math.sin(a), Math.cos(a)), d = Math.hypot(q.x, q.z); return { turn: Math.max(-1, Math.min(1, -w * 2)), push: d > 120 ? 1 : q.open && d < 25 ? -1 : 0 }; }); const d = Math.hypot(f.x, f.z); ok(d < RINGS.at(-1)!.r, `missed by ${d.toFixed(1)}`); L.push(d.toFixed(1)); } return L.join(', ') + ' m';
}
export function rings_pay_more_toward_the_middle() { ok(ring(0)!.cash > ring(5)!.cash && ring(5)!.cash > ring(11)!.cash && !ring(12.1), 'rings'); ok(nearest(812, 840).t.id === 'civic', 'nearest'); }
/** Painted on open, level ground: no walls, no streets, no runway. */
export function targets_are_in_the_open() {
  for (const t of TARGETS) {
    ok(!past(t.x, t.z) && !field(t.x, t.z), `${t.n}: off the map or on a runway`); const y = at(t.x, t.z); ok(y > 2, `${t.n} is in the sea`);
    for (let a = 0; a < 6.3; a += .5) { const q = at(t.x + Math.cos(a) * 12, t.z + Math.sin(a) * 12); ok(q > 1.3 && Math.abs(q - y) < 1.6, `${t.n}: ${q.toFixed(1)} beside ${y.toFixed(1)}`); }
    if (t.id !== 'ridge') { ok(wall(t.x, t.z) > 14, `${t.n}: a wall ${wall(t.x, t.z).toFixed(1)} m away`); ok(street(t.x, t.z) > 12, `${t.n}: a street ${street(t.x, t.z).toFixed(1)} m away`); }
  }
}
/** From the plane to standing on the ground, sent ten times a second, nothing is refused. */
export function the_referee_allows_a_jump() {
  const mode = (m: string) => MODES.indexOf(m as never), t = TARGETS[2], g = at(t.x, t.z), R = new Referee(land('pa'), true), say = (x: number, y: number, z: number, m: number, on: boolean, now: number) => { const b = Buffer.alloc(STATE); b.writeFloatLE(x, 0); b.writeFloatLE(y, 4); b.writeFloatLE(z, 8); b[16] = m; b[17] = on ? 1 : 0; return R.check(b, now); };
  let now = 1e6, n = 0; for (let i = 0; i < 30; i++) ok(say(t.x - 600 + i * 5.5, g + 900, t.z, mode('plane'), false, now += 100), 'the plane'); const f = leap(t.x - 435, 900, t.z, Math.PI / 2, 55, 0);
  fall(f, () => ({ turn: 0, push: 1 }), q => { if (++n % 5) return; ok(say(q.x, g + q.y, q.z, mode(q.open ? 'glide' : 'fly'), false, now += 100), `refused ${q.open ? 'under the canopy' : 'falling'} at ${q.y.toFixed()} m`); }); ok(say(f.x, at(f.x, f.z), f.z, 0, true, now += 100), 'refused on the ground');
}
