/** The taxi's radio for somebody playing alone: src/regions/pa/dispatch.ts, driven without a screen. */
import { G } from '../src/core/ctx';
import { ALONE, Line } from '../src/regions/pa/dispatch';
import { REGIONS } from '../src/core/region';
import { TAXI } from '../server/fares.js';
const ok = (c: unknown, m = '') => { if (!c) throw new Error(m || 'failed'); };
const set = (type: string | null) => { const at = { x: -90, z: -180 }, paid: number[] = [], g = G as unknown as Record<string, unknown>; g.world = { T: { at: () => 10 } }; g.player = { p: at }; g.veh = { cur: type ? { kind: 'car', type } : undefined }; g.econ = { money: (n: number) => paid.push(n), xp() {} };
  const L = new Line(), run = (s: number) => { for (let t = 0; t < s; t += .1) L.step(.1); }; return { L, at, paid, run, drive(x: number, z: number) { const x0 = at.x, z0 = at.z, n = Math.ceil(Math.hypot(x - x0, z - z0) / 2); for (let i = 1; i <= n; i++) { at.x = x0 + (x - x0) * i / n; at.z = z0 + (z - z0) * i / n; run(.1); } run(2); }, get ride() { return L.view().rides[0]; } }; };
export function aFareFromStartToPay() {
  const w = set(TAXI); ok(w.L.ask({ op: 'start', job: 'taxi' }).ok); const r = w.L.ask({ op: 'town' }); ok(r.ok, r.err); const q = w.ride; ok(q.phase === 'come' && q.by === ALONE && q.who === '' && q.wait && q.from.n && q.to.n, JSON.stringify(q)); w.drive(q.from.x, q.from.z); ok(w.ride.phase === 'ride', 'did not get in'); w.drive(q.to.x, q.to.z); const e = w.ride.res!; ok(e.done && e.got === e.fare + e.tip && w.paid.join() === String(e.got), JSON.stringify([e, w.paid]));
  w.run(12); ok(!w.L.view().rides.length, 'the result stays for ever'); ok(w.L.ask({ op: 'town' }).ok, 'no second fare');
}
export function onlyInATaxi() { const w = set('car8'); ok(w.L.ask({ op: 'start', job: 'tow' }).err === 'bad'); ok(w.L.ask({ op: 'start', job: 'taxi' }).ok); ok(w.L.ask({ op: 'town' }).err === 'taxi'); }
/** The clock is the game's, so a paused game loses no fare. */
export function aPauseCostsNothing() { const w = set(TAXI); w.L.ask({ op: 'start', job: 'taxi' }); w.L.ask({ op: 'town' }); for (let i = 0; i < 1e4; i++) w.L.step(0); ok(w.ride?.phase === 'come'); }
export function oneIsParkedByTheTransitCenter() { const L = REGIONS.find(r => r.id === 'pa')!.parked ?? []; ok(L.some(q => q[5] === TAXI)); }
