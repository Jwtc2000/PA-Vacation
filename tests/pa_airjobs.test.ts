// The paid flying jobs: where their boards, rings and targets are, how a crate falls, and each job from start to pay.
import { street, wall } from './pa_ground';
import { ground as land } from '../server/ground.js';
import { AIR, ASK, TALL, aim, airKm, airTime, fall, type Crate } from '../src/regions/pa/planes/jobs';
import { CEILING, STANDS, field, past } from '../src/regions/pa/planes/flight';
import { errands } from '../src/regions/pa/planes/errands';
import { together } from '../src/regions/pa/together';
import { planes } from '../src/regions/pa/planes/flying';

const ground = (x: number, z: number) => land('pa').at(x, z) as number, LAKE = .96, ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };

/** Boards stand near a plane but out of its way, far enough apart to choose between. */
export function boards_stand_beside_the_planes() {
  for (const j of AIR) {
    const [x, z] = j.board; ok(wall(x, z) > 2 && street(x, z) > 1, `${j.id}: board in a wall or a street`); ok(STANDS.some(s => Math.hypot(s.x - x, s.z - z) < 25), `${j.id}: no plane near its board`);
    for (const s of STANDS) { const dx = x - s.x, dz = z - s.z, on = dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw), off = Math.abs(dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)); ok(off > 6.5 || on < -7, `${j.id}: board in the way of ${s.id}`); }
    for (const o of AIR) ok(o === j || Math.hypot(o.board[0] - x, o.board[1] - z) > ASK * .8, `${j.id} and ${o.id} touch`);
  }
}
/** Landings are on their runways, rings hang clear of the ground, and crates come down on dry land that a plane can clear. */
export function every_stop_can_be_made() {
  for (const j of AIR) for (const l of j.legs) {
    ok(!past(l.x, l.z), `${l.n} is off the map`); if (l.k === 'land') ok(field(l.x, l.z) === l.n, `${l.n}: ${field(l.x, l.z)}`);
    if (l.k === 'ring') for (let a = 0; a < 6.3; a += .5) ok(LAKE + l.h! - TALL - Math.max(LAKE, ground(l.x + Math.cos(a) * 60, l.z + Math.sin(a) * 60)) > 25, `${l.n}: the ring is too low`);
    if (l.k === 'drop') ok(ground(l.x, l.z) > LAKE + 2 && ground(l.x, l.z) < CEILING - 300, `${l.n}: ${ground(l.x, l.z)}`);
  }
  return AIR.map(j => `${j.id} ${airKm(j).toFixed(1)} km, ${(airTime(j) / 60).toFixed(1)} min`).join('; ');
}
/** A crate drifts on a little and lands softly, and where it lands is where the blue circle was. */
export function a_crate_falls_where_the_circle_shows() {
  const at = () => ({ y: 100, wet: false }), c: Crate = { x: 0, y: 200, z: 0, vx: 50, vy: 0, vz: 0 }, a = aim(c, at); let t = 0; while (!fall(c, at, .033)) t += .033;
  ok(c.y === 100 && Math.abs(c.vy) < 12, `came down at ${c.vy}`); ok(Math.hypot(c.x - a.x, c.z - a.z) < 4 && c.x > 35 && c.x < 70, `${c.x.toFixed(1)}, circle at ${a.x.toFixed(1)}`); ok(t > 6 && t < 14, `${t} s`);
}
/** Each job from the board to the pay, with the game around it stubbed: nothing is paid early, the clock waits for the takeoff, and a crate that misses is tried again. */
export async function each_job_pays_once_at_the_end() {
  const [{ G }, THREE, { REGION }] = await Promise.all([import('../src/core/ctx'), import('three'), import('../src/core/region')]), g = G as unknown as Record<string, unknown>, keys = ['player', 's', 'econ', 'ui', 'world', 'game', 'scene', 'snd', 't', 'veh', 'cam'], was = keys.map(k => g[k]), gd = globalThis as unknown as { document?: unknown }, doc = gd.document, id = REGION.id;
  const s = { stats: {} as Record<string, number> }, me = { p: new THREE.Vector3(), yaw: 0 }, veh = { cur: undefined as undefined | { kind: string } }, said: string[] = []; let money = 0, paid = 0;
  const pen = new Proxy({}, { get: () => () => undefined, set: () => true }), el = (): object => ({ style: {}, append() {}, replaceChildren() {}, getContext: () => pen }); gd.document = { createElement: el, getElementById: el }; (REGION as { id: string }).id = 'pa';
  Object.assign(g, {
    player: me, s, t: 0, scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(), snd: { ui() {} }, world: { T: { at: ground }, meta: { lake: LAKE } }, ui: { banner() {}, toast(t: string) { said.push(t); } }, veh,
    game: { scene: false, save: async () => undefined }, econ: { reward: () => ({ xp: 80 }), money: (n: number, _w: string, k: string) => { money += n; paid++; ok(k.startsWith('air:'), k); } },
  });
  try {
    errands.init(); const f = planes.going, step = (n = 10) => { for (let i = 0; i < n; i++) errands.update(.1); }, go = (o: object) => { Object.assign(f, o); me.p.set(f.x, f.y, f.z); };
    const asks = () => { const L: { label: string; go: () => void }[] = []; if (veh.cur) planes.job!.prompts(L as never); else errands.prompts(L as never); return L; };
    for (const j of AIR) {
      money = paid = 0; veh.cur = undefined; me.p.set(j.board[0], 0, j.board[1]); const q = asks(); ok(q.length === 1 && q[0].label.startsWith(j.n), `${j.id}: ${q.map(e => e.label)}`); q[0].go(); const R = errands.run!; ok(R?.j === j, 'not started');
      step(50); ok(R.t === 0, 'the clock ran on the ground'); veh.cur = { kind: 'plane' }; go({ ground: false, v: 50, path: 0, yaw: 0 }); ok(errands.marks().length === j.legs.length, 'stops on the map');
      for (const [i, l] of j.legs.entries()) {
        ok(R.i === i && !paid, `${j.id}: at ${R.i}, not ${i}`);
        if (l.k === 'ring') { go({ x: l.x, z: l.z, y: LAKE + l.h! + 200, ground: false }); step(); ok(R.i === i, 'counted from far above'); go({ y: LAKE + l.h! }); step(1); }
        if (l.k === 'land') { go({ x: l.x, z: l.z, y: ground(l.x, l.z), ground: true, v: 30 }); step(); ok(R.i === i, 'counted while rolling'); go({ v: 0 }); step(); if (errands.run) go({ ground: false, v: 50 }); }
        if (l.k === 'drop') {
          const b = R.bumps, over = (d: number) => go({ x: l.x, z: l.z - d, y: Math.max(ground(l.x, l.z - d), ground(l.x, l.z)) + 60 }); over(600); ok(asks().length === 1, 'no crate to drop'); asks()[0].go(); step(400); ok(R.i === i && R.bumps === b + 1 && /feet off/.test(said.at(-1)!), `a miss counted: ${said.at(-1)}`);
          over(55); asks()[0].go(); ok(!asks().length, 'two crates at once'); step(400);
        }
      }
      ok(!errands.run && paid === 1 && money >= j.pay && money <= Math.round(j.pay * 1.6), `${j.id} paid $${money} in ${paid}`); ok(s.stats['gig:air:' + j.id] === 1, 'not counted'); step(); ok(paid === 1, 'paid twice');
    }
    veh.cur = undefined; me.p.set(AIR[0].board[0], 0, AIR[0].board[1]); asks()[0].go(); planes.job!.crash(); ok(errands.run?.bumps === 1, 'a crash costs nothing'); errands.stop(); ok(!errands.run && paid === 1, 'a dropped job paid');
    // with a friend: they fly one ring, the player the rest, and the share is what the server says
    const tour = AIR[1], T = together as unknown as { list: unknown[]; hand: unknown; bump: unknown; left: unknown }, had = { hand: T.hand, bump: T.bump, left: T.left }, stops = tour.legs.slice(0, 4).map(l => ({ ...l, done: '', by: '' })), crew = { id: 5, k: 'air', on: 'tour', kind: '', host: 'a', phase: 'run', startAt: 0, n: 2, T: 300, res: null as unknown, who: [{ pid: 'b', slot: 0, done: 0 }, { pid: 'a', slot: 1, done: 0 }], stops }, news = () => { T.list = [{ ...crew, stops: stops.map(q => ({ ...q })), who: crew.who.map(q => ({ ...q })) }]; };
    Object.assign(g, { net: { pid: 'a', members: new Map([['b', { name: 'Bob' }]]), on: true, mode: 'hang', code: 'x', now: () => 0 }, others: { map: new Map(), blocked: new Set() } }); T.left = () => -5; T.bump = () => undefined;
    T.hand = (i: number) => { stops[i].done = 'a'; crew.who[1].done++; if (stops.every(q => q.done)) { crew.phase = 'over'; crew.res = { base: 94, tip: 40, n: 2, late: false }; } news(); return Promise.resolve(true); };
    try {
      money = paid = 0; veh.cur = { kind: 'plane' }; go({ x: tour.board[0], z: tour.board[1], ground: false, v: 50, path: 0 }); news(); step(1); const R = errands.run!; ok(R?.crew === 5 && R.L.length === 4, 'the shared job did not begin'); const first = R.L[R.i], near = [...stops].sort((p, q) => Math.hypot(p.x - me.p.x, p.z - me.p.z) - Math.hypot(q.x - me.p.x, q.z - me.p.z)); ok(first.n === near[1].n, `both begin with ${first.n}`);
      near[0].done = 'b'; crew.who[0].done = 1; news(); step(1); ok(said.some(t => t === `Bob: ${near[0].n}, done.`), 'nobody said so'); ok(errands.marks().length === 3, 'a done stop is still on the map'); for (const l of [near[3], near[1], near[2]]) { go({ x: l.x, z: l.z, y: LAKE + l.h! }); step(3); await new Promise(r => setTimeout(r, 5)); step(1); }
      ok(!errands.run && paid === 1 && money === 134, `the share: $${money} in ${paid}`);
    } finally { Object.assign(T, had, { list: [] }); g.net = g.others = undefined; }
  } finally { errands.stop(); keys.forEach((k, i) => { g[k] = was[i]; }); gd.document = doc; (REGION as { id: string }).id = id; }
}
