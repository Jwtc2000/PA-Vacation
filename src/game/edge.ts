/** Warns at the edge of the playable map, counts down, then puts the player back a few steps inside it. Campus royale has a tighter edge and returns to Red Square. */
import { past } from '../regions/pa/past';
import { boats } from '../regions/pa/boats/boating';
import { planes } from '../regions/pa/planes/flying';
import { jumping } from '../regions/pa/planes/jumping';
import { riders } from '../regions/pa/planes/riders';
import { G } from '../core/ctx';
import { blockedAt } from '../npc/mass';
import { ZONE, inside } from '../world/bounds';
import { REGION } from '../core/region';
import { sled } from '../regions/pa/events/sled';
import { home } from '../regions/pa/longroad';
import { STRAY, nearTrail } from '../regions/pa/nature/ground';
const LIMIT = 6, SPAWN = { x: REGION.spawn[0], z: REGION.spawn[1], yaw: REGION.spawn[2] };
/** A clear spot at or near a point, so people who arrive at the same place do not stand inside each other. */
export function spread(x: number, z: number): [number, number] {
  if (!G.net.on) return [x, z]; const home = Math.hypot(x - SPAWN.x, z - SPAWN.z) < 1, y = G.world.T.at(x, z), taken = (a: number, b: number) => { for (const o of G.others.map.values()) { const s = o.buf.at(-1); if (s && Math.hypot(s.x - a, s.z - b) < 1.3) return true; } return false; };
  if (!home && !taken(x, z)) return [x, z]; for (let i = 0; i < 40; i++) { const r = 1.5 + Math.random() * (3 + i * .1), a = Math.random() * 6.283, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (Math.abs(G.world.T.at(X, Z) - y) < .5 && !blockedAt(X, Z) && !taken(X, Z)) return [X, Z]; } return [x, z];
}
/** The nearest point on any road, looking at every stretch of every road. Router.snap starts from the nearest junction within a few hundred metres,
 *  and the road up to Hurricane Ridge has junctions only at its ends, so up there it answered with a spot in town. Used once per return, so slow is fine. */
export function road(x: number, z: number, g = G.veh.car): [number, number] {
  let b: [number, number] = [x, z], bd = Infinity;
  for (const E of g.e) { if (E.c === 'ser') continue; const p = E.p; for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-9))), qx = ax + dx * t, qz = az + dz * t, d = (qx - x) ** 2 + (qz - z) ** 2; if (d < bd) { bd = d; b = [qx, qz]; } } }
  return b;
}
let left = 0, el: HTMLElement | null = null;
export function edge(dt: number) {
  const P = G.player, p = P.p, out = !G.game.scene && !past.on && !sled.on && !boats.free(p.x, p.z) && !planes.free() && !jumping.run && !riders.inside && !G.royale?.air && !G.titan?.air && !G.ss.flying && !G.mission?.air && !G.mission?.away && !G.transit?.wire() /* a bus stays on its route */ && (G.royale?.on ? inside(p.x, p.z) < 0 : G.world.outside(p.x, p.z));
  if (!out) { if (el) { el.remove(); el = null; } left = 0; return; }
  if (!el) { left = LIMIT; el = document.createElement('div'); el.className = 'edge'; el.setAttribute('role', 'alert'); document.querySelector('#ui')!.append(el); }
  left -= dt; el.innerHTML = `<b>Leaving the map</b><span>Taking you back in <i>${Math.max(1, Math.ceil(left))}</i></span><em>Turn around to stay</em>`;
  if (left > 0 || boats.turnBack()) return; G.titan?.gear.land(); const ride = G.veh.cur && { type: G.veh.cur.type, color: G.veh.cur.color, car: G.veh.cur.kind === 'car', own: G.veh.owned }; if (G.veh.cur) { const q = G.veh.cur.pos.clone(); G.veh.leave(true); /* what was ridden comes along, so nothing stays parked past the edge */ const c = ride!.car && G.veh.parkedNear(q.x, q.z, 6); if (c) G.veh.takeParked(c); } let [sx, sz] = spread(SPAWN.x, SPAWN.z), ok = !G.royale?.on; const path = REGION.id === 'pa' && ok && !ride?.car ? nearTrail(p.x, p.z, STRAY + 60) : null; /* off a hiking trail: back onto it */ let [x, z] = path ? [path.x, path.z] : (ok && !REGION.uw && home(G.veh.car, p.x, p.z)) || [p.x, p.z]; for (let i = 0; ok && !path && i < 400 && (inside(x, z, ZONE) < 12 || G.world.T.at(x, z) < G.world.meta.lake + .4); i++) { const l = Math.hypot(x, z) || 1; x -= x / l * 4; z -= z / l * 4; } if (ok && !path && inside(x, z, ZONE) < 12) { /* a road out of town (Port Angeles's to Hurricane Ridge) bends away from the middle, so a straight line back can miss it: the nearest road to where they left it instead */ [x, z] = road(p.x, p.z); if (inside(x, z, ZONE) < 0) ok = false; } ok &&= Math.hypot(x, z) > 60; if (ok) { const [a, b] = G.game.gps.snap(x, z), near = Math.hypot(a - x, b - z) < 40; /* where paths are sparse, the nearest one can be far away: stay just inside the edge */ [sx, sz] = near ? spread(a, b) : spread(x, z); } const yaw = ok ? Math.atan2(-sx, -sz) : SPAWN.yaw; P.teleport(sx, G.world.T.at(sx, sz) + .3, sz, yaw); P.cy = yaw + Math.PI; el.remove(); el = null; if (!ok) G.ui.toast(REGION.uw ? 'Back at Red Square.' : 'Back at the start.');
  if (ride && ok) { // back on what they were riding: a car on the nearest stretch of road with nothing standing on it, anything else right here
    let [rx, rz] = [sx, sz], rot = yaw; if (ride.car) { const free = (a: number, b: number) => !G.veh.parkedNear(a, b, 5) && !G.veh.traffic.some(c => Math.hypot(c.p.x - a, c.p.z - b) < 8) && ![...G.others.map.values()].some(o => Math.hypot(o.x - a, o.z - b) < 5); let [x, z] = [sx, sz], found = false; for (let i = 0; i < 12 && !found; i++) { const [a, b] = road(x, z), [c, d] = road(a - a / (Math.hypot(a, b) || 1) * 6, b - b / (Math.hypot(a, b) || 1) * 6); if (free(a, b) && G.world.T.at(a, b) > G.world.meta.lake + .4 && !G.world.outside(a, b)) { rx = a; rz = b; if (Math.hypot(c - a, d - b) > 1) rot = Math.atan2(c - a, d - b); found = true; } const l = Math.hypot(x, z) || 1; x -= x / l * 10; z -= z / l * 10; } if (!found) return; }
    G.veh.enter(ride.type, ride.color, rx, rz, rot); G.veh.owned = ride.own;
  }
}
