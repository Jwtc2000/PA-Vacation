// The first ten minutes with Dot (src/regions/pa/guide.ts): where they happen, how she leads, and that every step goes on to the next or can be left.
import { At, DOOR, DROP, GATE, Line, PIER, SCOOTER, WAY, guide, stride } from '../src/regions/pa/guide';
import { NETTIE } from '../src/regions/pa/caper';
import { RING, work } from '../src/regions/pa/work';
import fs from 'fs';
import { LAKE, ground, street, wall } from './pa_ground';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** Dot, the scooter and the customer stand on dry ground, off the street and clear of walls, and the places are a short trip apart. */
export function everyoneStandsInTheOpen() {
  for (const [n, q] of [['Gateway', GATE], ['the door', DOOR], ['the scooter', SCOOTER], ['the pier', PIER]] as const) ok(ground(q.x, q.z) > LAKE + .5 && wall(q.x, q.z) > .6 && street(q.x, q.z) > .3, `${n}: ${(ground(q.x, q.z) - LAKE).toFixed(1)} m up, ${wall(q.x, q.z).toFixed(1)} m from a wall, ${street(q.x, q.z).toFixed(1)} m from a street`);
  for (const f of fs.readdirSync('public/data-pa/c')) { const t = (JSON.parse(fs.readFileSync(`public/data-pa/c/${f}`, 'utf8')) as { t?: number[] }).t ?? []; for (let i = 0; i < t.length; i += 5) for (const [n, q] of [['Gateway', GATE], ['the door', DOOR], ['the scooter', SCOOTER], ['the pier', PIER]] as const) ok(gap(q, { x: t[i], z: t[i + 1] }) > t[i + 4] + 2.5, `${n} is hidden by the tree at ${t[i]}, ${t[i + 1]}`); }
  ok(gap(DOOR, DROP) < RING + 4 && gap(SCOOTER, DOOR) > 1.5 && gap(SCOOTER, DROP) < 15, 'the scooter is not beside the delivery'); ok(gap(PIER, NETTIE) < 45, `${gap(PIER, NETTIE)} m from Dot to Nettie`);
}
/** Her way is a two-minute walk with no walls in it, and crosses the bus lane and one street. */
export function theWalkIsClear() {
  const w = new Line(WAY); ok(w.L > 80 && w.L < 180, `${w.L} m`); let on = 0, was = false; for (let s = 0; s <= w.L; s += .5) { const q = w.spot(s); ok(wall(q.x, q.z) > 1.2, `a wall at ${s} m`); const st = street(q.x, q.z) < -.5; if (st && !was) on++; was = st; } ok(on >= 1 && on <= 2, `crosses ${on} streets`);
  const T = ['-1_-1', '-1_-2'].flatMap(k => { const t = (JSON.parse(fs.readFileSync(`public/data-pa/c/${k}.json`, 'utf8')) as { t?: number[] }).t ?? []; return Array.from({ length: Math.floor(t.length / 5) }, (_, i) => ({ x: t[i * 5], z: t[i * 5 + 1] })); });
  for (let s = 0; s <= w.L; s += .5) for (const t of T) ok(gap(t, w.spot(s)) > 1, `a tree in the way at ${t.x}, ${t.z}`);
  ok(Math.abs(w.near(...WAY[2]) - (gap({ x: WAY[0][0], z: WAY[0][1] }, { x: WAY[1][0], z: WAY[1][1] }) + gap({ x: WAY[1][0], z: WAY[1][1] }, { x: WAY[2][0], z: WAY[2][1] }))) < 1.1, 'near');
}
/** She stays in front of someone walking, catches up with someone running, and waits for someone who stops. */
export function dotKeepsPace() {
  const walk = (v: number) => { let me = 0, she = 2; for (let i = 0; i < 200; i++) { me += v * .1; she += stride(she - me, Math.abs(she - me)) * .1; } return she - me; };
  ok(walk(3.5) > 0 && walk(3.5) < 9, `walking: ${walk(3.5)}`); ok(walk(0) >= 9 && walk(0) < 17.5, `standing: ${walk(0)}`); ok(walk(1.5) > 0 && walk(1.5) < 17, `strolling: ${walk(1.5)}`);
}
/** New saves are met, old ones are left alone; it can be dropped at any step and asked for again; the first delivery leads to the scooter and the scooter to the pier. */
export async function theStoryGoesOnAndCanBeLeft() {
  const { G } = await import('../src/core/ctx'), g = G as unknown as Record<string, unknown>, keys = ['s', 'player', 'crowd', 'ui', 'game', 'input', 'veh', 'world', 'trials', 'econ', 'snd'], was = keys.map(k => g[k]), gd = globalThis as unknown as { document: unknown }, doc = gd.document;
  const s = { stats: {} as Record<string, number>, waypoint: null as unknown, x: -52, z: -165, onboard: 0, firsts: [] as string[] }, me = { p: { x: 0, y: 0, z: 500 }, mode: 'foot' }, put: string[] = [], el = () => ({ style: {}, append() {}, replaceChildren() {} }); let pick = 0, asked = 0; const actors: { id: string }[] = [];
  gd.document = { createElement: el, getElementById: el };
  Object.assign(g, {
    s, player: me, trials: {}, world: { T: { at: () => 5 } }, input: { mode: 'keys', label: (a: string) => a }, econ: { reward: () => ({ xp: 1, money: 0 }), money() {} }, snd: { ui() {} },
    crowd: { get actors() { return actors; }, setActor(a: { id: string }) { actors.splice(0, 9, a); }, bark() {} }, ui: { toast() {}, banner() {}, dialogue: async (_l: string[], _n: string, o?: string[]) => { asked++; return o ? pick : -1; } },
    game: { scene: false, reroute() {}, mark(x: number, z: number, n: string) { s.waypoint = { x, z, n }; }, save: async () => undefined }, veh: { cur: null, pickable: () => null, putSmall: () => (x: number) => { put.push(String(x)); } },
  });
  const start = work.start, wait = () => new Promise(q => setTimeout(q, 5)), offers = () => { const L: { label: string; go: () => void }[] = []; guide.prompts(L as never); return L; }, stand = (q: { x: number; z: number }) => { me.p.x = q.x; me.p.z = q.z; };
  try {
    s.onboard = 1; guide.init(); ok(guide.at === At.New && !guide.on && !guide.marks().length, 'an old save was put on the tour'); s.onboard = 0; guide.init(); ok(guide.at === At.Meet && guide.marks().length === 1, 'a new one was not');
    stand(GATE); pick = 1; offers()[0].go(); await wait(); ok(guide.at === At.Off && !s.waypoint && !guide.marks().length, `turned down: ${guide.at}`); pick = 0; offers()[0].go(); await wait(); ok(guide.at === At.Walk && !!s.waypoint, `asked again: ${guide.at}`);
    s.stats.guide = At.Job; const [x, z] = WAY[WAY.length - 1]; stand({ x, z }); work.start = g => { work.run = { g } as never; }; ok(/first delivery/.test(offers()[0].label), 'no delivery offered'); offers()[0].go(); await wait(); ok(guide.at === At.Deliver && work.run?.g.id === 'first' && work.run.g.stops().length === 1, 'not started');
    work.run = null; guide.update(.1); ok((guide.at as At) === At.Job, 'a dropped delivery is not offered again'); offers()[0].go(); await wait(); work.run = null; s.stats['gig:first'] = 1; guide.update(.1); ok((guide.at as At) === At.Ride, 'no scooter after it');
    stand(DROP); guide.update(.1); ok(put.length === 1, 'no scooter there'); (G.veh as unknown as { cur: unknown }).cur = {}; guide.update(.1); ok((guide.at as At) === At.Pier && guide.marks()[0].x === PIER.x, 'not sent to the pier');
    (G.veh as unknown as { cur: unknown }).cur = null; stand(PIER); guide.update(.1); const n = asked; offers()[0].go(); await wait(); ok((guide.at as At) === At.Done && asked > n && !guide.on, `the end: ${guide.at}`);
    for (const at of [At.Meet, At.Walk, At.Job, At.Ride, At.Pier]) { s.stats.guide = at; guide.skip(); ok(guide.at === At.Off, `can't leave at ${at}`); }
  } finally { work.start = start; work.run = null; keys.forEach((k, i) => { g[k] = was[i]; }); gd.document = doc; }
}
