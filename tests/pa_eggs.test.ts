// The odd things hidden around Port Angeles: each stands somewhere a player can get to, and the server pays for the same ones.
import { ground, LAKE, mapped, street, wall } from './pa_ground';
import { ALL, CASH, CHAIR, COURT, EGGS, GNOME, GRATE, MAIL, PHONE, SNOWMAN, TALL, TROLL, sees, serpentAt, serpentOut } from '../src/regions/pa/eggs/list';
import { HIKES, STRAY } from '../src/regions/pa/nature/ground';
import { inStrait } from '../src/regions/pa/boats/float';
import { REACH } from '../src/regions/pa/reach';
import { CEILING } from '../src/regions/pa/planes/flight';
import { EARN } from '../server/book.js';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
/** The edge of the map opens along the trails. */
const onTrail = (x: number, z: number) => HIKES.some(h => h.p.some((_, i) => i % 2 === 0 && Math.hypot(h.p[i] - x, h.p[i + 1] - z) < STRAY / 2));
const inside = (x: number, z: number, p: [number, number][]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

export function the_server_pays_for_the_same_things() {
  const E = EARN as unknown as Record<string, { cash: number; in?: string[]; if?: (b: unknown) => boolean }>; ok(E.egg.in!.join() === EGGS.map(e => e.id).join(), 'the list in server/book.js differs'); ok(E.egg.cash === CASH && E.eggs.cash === ALL, 'the pay differs');
  const once = Object.fromEntries(EGGS.map(e => ['egg:' + e.id, 1])); ok(E.eggs.if!({ _: { once } }), 'not paid for all of them'); delete once['egg:duck']; ok(!E.eggs.if!({ _: { once } }), 'paid with one missing');
}
export function they_stand_on_open_ground_in_reach() {
  for (const [n, q] of [...GNOME.map((g, i) => [`gnome ${i}`, g] as const), ['troll', TROLL] as const, ['knocking', GRATE] as const, ['court', COURT] as const]) { ok(inside(q.x, q.z, REACH.pa) || onTrail(q.x, q.z), `${n} is off the map`); if (!mapped(q.x, q.z)) continue; ok(ground(q.x, q.z) > LAKE + .5, `${n} is in the water`); ok(wall(q.x, q.z) > .8, `${n} is in a wall`); }
  ok(street(GRATE.x, GRATE.z) > .8, 'the knocking comes from the road'); for (const [i, g] of GNOME.entries()) if (mapped(g.x, g.z)) ok(street(g.x, g.z) > 1, `gnome ${i} stands in the road`);
}
export function the_trail_ones_are_a_few_steps_off_the_trail() { for (const q of [PHONE, SNOWMAN]) { const k = HIKES.find(e => e.id === q.hike); ok(k && q.s < k.len, `no such trail: ${q.hike}`); ok(Math.abs(q.off) < STRAY / 3, `${q.hike} one is out of reach`); } }
export function the_tall_one_is_beside_the_road_not_on_it() { for (const q of TALL) ok(inside(q.x, q.z, REACH.pa), `${q.x}, ${q.z} is off the map`); }
export function boats_and_planes_can_get_to_theirs() {
  ok(inStrait(MAIL.x, MAIL.z), 'no boat gets to the mailbox'); ok(CHAIR.y > 300 && CHAIR.y < CEILING - 500, 'the chair is too low or too high');
  for (let t = 0; t < 4000; t += 20) { const q = serpentAt(t); ok(inStrait(q.x, q.z), `ashore at ${t}`); if (mapped(q.x, q.z)) ok(LAKE - ground(q.x, q.z) > 3, `shallow at ${q.x}, ${q.z}`); } ok(!serpentOut(0, false) && serpentOut(1, false) && serpentOut(0, true), 'its hours');
}
export function being_in_view_is_ahead_and_near() { const c = { x: 0, y: 0, z: 0 }, f = { x: 0, y: 0, z: 1 }; ok(sees(c, f, { x: 1, y: 0, z: 20 }, 50, .9), 'ahead'); ok(!sees(c, f, { x: 0, y: 0, z: -20 }, 50, .1), 'behind'); ok(!sees(c, f, { x: 0, y: 0, z: 60 }, 50, .9), 'far'); }
