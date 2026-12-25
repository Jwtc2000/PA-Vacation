// Port Angeles's street races (src/regions/pa/races.ts): the courses over the real road network, how fast rivals take them, and a race from the line to the flag.
import { TOWN } from '../server/crew.js';
import { FIELD } from '../server/gigs.js';
import { RACES, Way, checkpoints, grid, pace, races, route } from '../src/regions/pa/races';
import { Router } from '../src/game/route';
import { LAKE, ground, mapped, roads, seg, street, wall } from './pa_ground';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

const g = roads(), R = new Router(g), ways = RACES.map(r => ({ r, w: route(r, (a, b, c, d, o) => R.find(a, b, c, d, o))! }));

/** Every course is one unbroken way along real streets, on dry land, clear of walls, and long enough to be a race. */
export function coursesFollowRealRoads() {
  for (const { r, w } of ways) {
    ok(!!w && w.L > (r.foot ? 1000 : 2500) && w.L < 9000, `${r.n}: ${w?.L.toFixed()} m`); for (let i = 1; i < w.pts.length; i++) ok(w.acc[i] > w.acc[i - 1], `${r.n} stands still at ${i}`);
    for (let s = 0; s <= w.L; s += 25) { const [x, z] = w.at(s); let d = 1e9; for (const e of g.e) for (let i = 0; i + 3 < e.p.length; i += 2) d = Math.min(d, seg(x, z, e.p[i], e.p[i + 1], e.p[i + 2], e.p[i + 3])); ok(d < 1, `${r.n} leaves the road at ${s} m`); if (mapped(x, z)) ok(ground(x, z) > LAKE + .2 && wall(x, z) > 1, `${r.n} is in the water or a wall at ${s} m`); }
  }
  return ways.map(({ r, w }) => `${r.n} ${(w.L / 1000).toFixed(1)} km`).join(', ');
}
/** The server judges races by its own list of checkpoints (server/pa_town.json), which has to follow the roads as they are now, and everybody starts on the road. */
export function theServerKnowsTheCourses() {
  for (const { r, w } of ways) {
    const A = checkpoints(w), B = TOWN.courses[r.id]; ok(A.length === B?.length, `${r.n} has ${A.length} checkpoints, the server ${B?.length}: run node tools/make_pa_crew.mjs`); A.forEach(([x, z], i) => ok(Math.hypot(x - B[i][0], z - B[i][1]) < 6, `${r.n}: checkpoint ${i} has moved. Run node tools/make_pa_crew.mjs`));
    for (let i = 0; i < FIELD; i++) { const [x, z] = grid(w, i); if (mapped(x, z)) ok(street(x, z) < -.5 && wall(x, z) > 1.5, `${r.n}: starting place ${i} is ${street(x, z).toFixed(1)} m off the road`); }
  }
}
/** The downtown loop never runs against a one-way street. */
export function theLoopKeepsToTheOneWays() {
  const { w } = ways.find(q => q.r.id === 'pa-loop')!, one = g.e.filter(e => e.o); let on = 0;
  for (let s = 10; s < w.L - 10; s += 20) { const [x, z] = w.at(s), a = w.dir(s); for (const e of one) for (let i = 0; i + 3 < e.p.length; i += 2) if (seg(x, z, e.p[i], e.p[i + 1], e.p[i + 2], e.p[i + 3]) < .3) { const c = Math.cos(a - Math.atan2(e.p[i + 2] - e.p[i], e.p[i + 3] - e.p[i + 1])); if (Math.abs(c) > .9) { ok(c > 0, `against ${e.n} at ${s} m`); on++; } } }
  ok(on > 60, `${on} spots on one-way streets`);
}
/** Rivals slow for corners, never pass their top speed, and gather speed and brake as a car can. */
export function rivalsTakeCornersSlowly() {
  for (const { r, w } of ways) { const { v, seconds } = pace(w, r.top); ok(Math.max(...v) <= r.top && Math.min(...v.slice(2)) > 4, `${r.n}: ${Math.min(...v)} to ${Math.max(...v)} m/s`); for (let i = 1; i < v.length - 1; i++) ok(v[i] ** 2 - v[i + 1] ** 2 < 61 && v[i + 1] ** 2 - v[i] ** 2 < 41, `${r.n} jerks at ${i * 5} m`); ok(seconds > w.L / r.top && seconds < w.L / r.top * 1.7, `${r.n}: ${seconds.toFixed()} s`); }
  const bend = new Way([[0, 0], [0, 200], [200, 200]]), { v } = pace(bend, 30); ok(v[40] < 10 && v[25] > 15, `corner at ${v[40]?.toFixed()} m/s`); ok(Math.abs(bend.near(150, 205, 200, 400).s - 350) < .1 && bend.near(150, 205, 0, 100).s === 100, 'near');
}
/** A race along the course: counts down, can't be cut short across town, ends at the finish, pays the winner once and keeps the best time. Leaving the road for long, or the scooter, ends it unpaid. */
export async function racingToTheFlag() {
  const [{ G }, THREE] = await Promise.all([import('../src/core/ctx'), import('three')]), q = G as unknown as Record<string, unknown>, keys = ['player', 's', 'econ', 'ui', 'world', 'game', 'scene', 'snd', 't', 'veh', 'trials', 'net'], was = keys.map(k => q[k]), gd = globalThis as unknown as { document?: unknown }, doc = gd.document;
  const s = { trials: {} as Record<string, { t: number }> }, me = { p: new THREE.Vector3(), cy: 0, teleport(x: number, y: number, z: number) { me.p.set(x, y, z); } }, car = { kind: 'scooter', type: 'scooter', speed: 0, yaw: 0, pos: new THREE.Vector3() }, said: string[] = [], got: string[] = [], trials = { run: null as unknown }; let money = 0;
  const pen = new Proxy({}, { get: () => () => undefined, set: () => true }), el = (): object => ({ style: {}, classList: { add() {}, toggle() {} , remove() {} }, append() {}, replaceChildren() {}, getContext: () => pen }); gd.document = { createElement: el, getElementById: el };
  const veh = { cur: car as typeof car | undefined, hold: false, spare: () => ({ g: new THREE.Group(), free() {} }) };
  Object.assign(q, { net: undefined, player: me, s, t: 0, trials, scene: new THREE.Scene(), snd: { ui() {} }, world: { T: { at: () => 0 } }, ui: { banner: (t: string) => said.push(t), toast: (t: string) => said.push(t) }, veh, game: { gps: R, save: async () => undefined }, econ: { reward: (k: string) => { got.push(k); return { xp: 1, money: 0 }; }, money: (n: number) => { money += n; } } });
  try {
    races.init(); ok(races.courses.length === RACES.length, 'courses'); const c = races.courses.find(k => k.r.id === 'pa-loop')!, step = (n: number, dt = .1) => { for (let i = 0; i < n; i++) { q.t = q.t as number + dt; races.update(dt); } }, go = (d: number) => { const [x, z] = c.w.at(d); me.p.set(x, 0, z); };
    const L: { label: string; go: () => void }[] = []; go(0); races.prompts(L as never); ok(L[0]?.label === 'Race: Downtown Loop', `offered ${L[0]?.label}`); L[0].go(); ok(!!races.run && !!trials.run, 'not started'); go(100); step(20); ok(races.run!.s === 0, 'moved off before the flag'); step(15);
    go(2000); step(5); ok(races.run!.s < 200, `skipped to ${races.run!.s}`); for (let d = 0; d < c.w.L && races.run; d += 12) { go(d); step(5); } go(c.w.L); step(2);
    ok(!races.run && !trials.run && got.join() === 'raceWin' && money > 0 && s.trials['pa-loop:scooter']?.t > 60, `${got} $${money} ${JSON.stringify(s.trials).slice(0, 40)}`); ok(said.includes('You beat the clock!'), said.join('; '));
    races.start(c); step(40); me.p.set(9000, 0, 9000); step(90); ok(!races.run && said[said.length - 1] === 'Off course. Race over.', `${said[said.length - 1]}`); go(0); races.start(c); step(40); veh.cur = undefined; step(1); ok(!races.run && got.length === 1, 'got off');
  } finally { races.stop(''); keys.forEach((k, i) => { q[k] = was[i]; }); gd.document = doc; }
}
