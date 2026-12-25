// Port Angeles's odd jobs (src/regions/pa/work.ts): where they start and stop, what they pay, and a delivery from start to finish.
import { GIGS, RING, houses, litter, work } from '../src/regions/pa/work';
import type { NavEdge } from '../src/vehicles/vehicles';
import { TOWN } from '../server/crew.js';
import { ground, LAKE, NAV, street, wall } from './pa_ground';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, E = NAV.car.e as unknown as NavEdge[];

/** Boards stand on open ground off the street, rings reach the street, and every stop can be driven up to. */
export function jobsStartAndStopInTheOpen() {
  ok(new Set(GIGS.map(g => g.id)).size === GIGS.length, 'two jobs share an id');
  for (const g of GIGS) {
    const [bx, bz] = g.board; ok(ground(bx, bz) > LAKE + .5 && wall(bx, bz) > .8 && street(bx, bz) > .3, `${g.n}: board ${wall(bx, bz).toFixed(1)} m from a wall, ${street(bx, bz).toFixed(1)} m from a street`); ok(Math.hypot(g.at[0] - bx, g.at[1] - bz) < 3.5, `${g.n}: the board is out of the ring's reach`);
    if (g.need !== 'foot') ok(street(...g.at) < 0, `${g.n}: a car can't stop at the start`);
    if (g.id === 'pizza' || g.id === 'beach') continue; for (let i = 0; i < 12; i++) for (const s of g.stops()) { ok(street(s.x, s.z) < 0 && wall(s.x, s.z) > 1, `${s.n}: not on a street`); ok(!!s.who && Math.hypot(s.who[0] - s.x, s.who[1] - s.z) < RING && wall(...s.who) > .5, `${s.n}: nobody waiting at the ring`); }
  }
}
/** Pizza goes to three different streets near the shop, each stop on the pavement edge of a real one; litter lies on the sand, clear of the water. */
export function deliveriesAndLitterAreScattered() {
  const from: [number, number] = [-28.6, -75]; for (let i = 0; i < 20; i++) {
    const L = houses(3, from, 250, 900, E); ok(L.length === 3 && new Set(L.map(s => s.n)).size === 3, `houses: ${L.map(s => s.n)}`); for (const s of L) ok(TOWN.houses.some(h => Math.hypot(h[0] - s.x, h[1] - s.z) < 1), `the server does not know ${s.n} (run tools/make_pa_crew.mjs)`); for (const s of L) ok(street(s.x, s.z) < -1 && Math.hypot(s.x - from[0], s.z - from[1]) < 910, `${s.n} at ${s.x.toFixed()}, ${s.z.toFixed()}`);
    const B = litter(10, ground, LAKE); ok(B.length === 10 && B.every(s => ground(s.x, s.z) > LAKE + .3 && wall(s.x, s.z) > 1 && street(s.x, s.z) > 1), `litter: ${B.length}`);
  }
}
/** The tip is whole when on time, gone when very late, and each bump takes a quarter of it. The pay for the work itself never shrinks. */
export function tipsGoWithTime() {
  const g = GIGS.find(q => q.id === 'ride')!, L = [{ x: 0, z: 0, n: 'x' }], p = (t: number, bumps = 0) => work.pay({ g, L, km: 2, T: 200, t, bumps }), a = p(150);
  ok(a.base === 57 && a.tip === 34, `on time: ${a.base} + ${a.tip}`); ok(p(220).tip < a.tip && p(400).tip === 0 && p(400).base === 57, 'late'); ok(p(100, 1).tip === 26 && p(100, 9).tip < 4, `bumped: ${p(100, 1).tip}`);
}
/** Flowers from the shop to the last stop: starts at the board, needs a full stop in each ring, pays once, and leaves the board open again. */
export async function flowersFromShopToDoor() {
  const [{ G }, THREE] = await Promise.all([import('../src/core/ctx'), import('three')]), g = G as unknown as Record<string, unknown>, keys = ['player', 's', 'econ', 'ui', 'world', 'game', 'scene', 'snd', 't', 'crowd', 'veh'], was = keys.map(k => g[k]), gd = globalThis as unknown as { document?: unknown }, doc = gd.document;
  const s = { stats: {} as Record<string, number>, waypoint: null as null | { x: number; z: number; n: string } }, me = { p: new THREE.Vector3() }, car = { kind: 'scooter', speed: 0 }, crowd = { actors: [] as { id: string; n?: object }[], setActor(a: { id: string }) { crowd.actors.push(a); }, removeActor(id: string) { crowd.actors = crowd.actors.filter(a => a.id !== id); }, bark() {} }; let money = 0;
  const pen = new Proxy({}, { get: () => () => undefined, set: () => true }), el = (): object => ({ style: {}, append() {}, replaceChildren() {}, getContext: () => pen }); gd.document = { createElement: el, getElementById: el };
  Object.assign(g, {
    player: me, s, t: 0, scene: new THREE.Scene(), snd: { ui() {} }, world: { T: { at: () => 0 }, meta: { lake: 1 } }, ui: { banner() {}, toast() {} }, crowd, veh: { cur: car, car: { e: E } },
    game: { scene: false, reroute() {}, mark(x: number, z: number, n: string) { s.waypoint = { x, z, n }; }, save: async () => undefined, gps: { find: () => ({ l: 300, p: [] }) } }, econ: { reward: () => ({ xp: 80 }), money: (n: number) => { money += n; } },
  });
  try {
    work.init(); const gig = GIGS.find(q => q.id === 'flowers')!, asks = () => { const L: { label: string; go: () => void }[] = []; work.prompts(L as never); return L; }, step = (n = 8) => { for (let i = 0; i < n; i++) work.update(.1); };
    me.p.set(0, 0, 500); ok(!asks().length, 'offered from far away'); me.p.set(gig.at[0], 0, gig.at[1]); ok(asks()[0]?.label === `Flower delivery · ${gig.place}`, `offered ${asks()[0]?.label}`); asks()[0].go(); ok(!!work.run && work.run.L.length === 3 && !asks().length && s.waypoint?.n === work.run.L[0].n, 'not started');
    for (const [i, q] of work.run!.L.entries()) { me.p.set(q.x + 2, 0, q.z); car.speed = 9; step(); ok(work.run?.i === i, 'handed over while driving past'); car.speed = 0; step(); }
    ok(!work.run && money > 50 && s.stats['gig:flowers'] === 1 && !s.waypoint, `paid ${money}`); const paid = money; step(); ok(money === paid && work.marks().length === GIGS.length, 'paid twice');
    const parts = GIGS.find(q => q.id === 'parts')!, clean = GIGS.find(q => q.id === 'beach')!, ride = GIGS.find(q => q.id === 'ride')!; ok(work.lacks(ride) === 'come back in a car' && !work.lacks(parts) && !!work.lacks(clean), 'what a job needs');
    work.start(parts); ok(work.marks().length === 2, 'stops on the map'); work.stop(); ok(!work.run && !s.waypoint && money === paid, 'a dropped job paid');
  } finally { work.stop(); keys.forEach((k, i) => { g[k] = was[i]; }); gd.document = doc; }
}
