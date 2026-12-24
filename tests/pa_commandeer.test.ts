import { Commandeer, MOST, PATIENCE, REACH, ROLLING, door, gap, pavement, round, spots } from '../src/regions/pa/commandeer';
import { CARS, SECRET, WIRE } from '../src/vehicles/models';
import { migrate, newState } from '../src/core/state';
import { G } from '../src/core/ctx';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
/** Distance to the bodywork, not to the middle of the car, whichever way it is turned. */
export function distanceToTheCar() { const c = { x: 10, z: 5, yaw: 0 }; ok(gap(10, 5, c, 4, 2) === 0 && near(gap(12, 5, c, 4, 2), 1) && near(gap(10, 9, c, 4, 2), 2), 'facing z'); ok(near(gap(12, 5, { ...c, yaw: Math.PI / 2 }, 4, 2), 0) && near(gap(10, 7, { ...c, yaw: Math.PI / 2 }, 4, 2), 1), 'facing x'); }
/** Cars face +z at yaw 0 and drive on the right (x falls to the right), so the driver's door is on +x. */
export function driverGetsOutOnTheLeft() { const [x, z] = door({ x: 0, z: 0, yaw: 0 }, 2, .5); ok(near(x, 1.5) && near(z, 0), `${x}, ${z}`); }
/** A driver heading for the far pavement goes round the back and never through the car. */
export function driverWalksRoundTheCar() {
  const c = { x: 3, z: -2, yaw: .7 }, L = 4.4, W = 1.9, at = (a: number, b: number): [number, number] => [c.x + Math.cos(c.yaw) * a + Math.sin(c.yaw) * b, c.z - Math.sin(c.yaw) * a + Math.cos(c.yaw) * b]; ok(round(c, L, W, at(6, 0)).length === 1, 'near side should be direct');
  const w = [door(c, W, 1.2), ...round(c, L, W, at(-6, 1))]; ok(w.length === 4, `${w.length} points`); for (let i = 1; i < w.length; i++) for (let k = 0; k <= 1; k += .02) { const x = w[i - 1][0] + (w[i][0] - w[i - 1][0]) * k, z = w[i - 1][1] + (w[i][1] - w[i - 1][1]) * k; ok(gap(x, z, c, L, W) > .2, `leg ${i} goes through the car`); }
}
export function longVehiclesBlockAllAlong() { ok(spots({ x: 0, z: 0, rot: 0 }, 4.4).length === 1, 'a car'); const b = spots({ x: 0, z: 0, rot: 0 }, 12); ok(b.length >= 5 && near(b[0].z, -3.6) && near(b.at(-1)!.z, 3.6) && b.every((p, i) => !i || p.z - b[i - 1].z <= 2.01), JSON.stringify(b)); }
/** Slow cars within reach are offered, fast and distant ones are not, and a nearer parked car wins. */
export function whatIsOffered() {
  const had = G.player, spec = CARS.sedan; CARS.sedan = { name: 'old sedan', len: 4.4, w: 1.9, roof: 1.5, paint: true } as never; try {
    const car = (x: number, v: number) => ({ type: 'sedan', color: 0, p: { x, y: 0, z: 0 }, yaw: 0, pitch: 0, v, s: 0, roll: 0 }) as never, T: never[] = [], c = new Commandeer({ traffic: T, parked: new Map() } as never), set = (...l: never[]) => { T.splice(0, T.length, ...l); }; G.player = { p: { x: 0, y: 0, z: 0 } } as never;
    const parked = (x: number) => ({ x, y: 0, z: 0, rot: 0, type: 'sedan', color: 0 }) as never, drive = { label: 'Drive the old sedan', go: () => {} };
    set(car(2, 0)); ok(c.offer(null, null)?.label === 'Commandeer the old sedan', 'a standing car'); set(car(2, ROLLING + 1)); ok(!c.offer(null, null), 'a fast car'); set(car(.95 + REACH + .1, 0)); ok(!c.offer(null, null), 'too far');
    set(car(2, 0)); ok(c.offer(drive, parked(-1.2)) === drive, 'the parked car is nearer'); ok(c.offer(drive, parked(-2.4)) !== drive, 'the traffic car is nearer');
  } finally { G.player = had; if (spec) CARS.sedan = spec; else delete CARS.sedan; }
}
/** Everything traffic can be has a number for other players' screens, and the secret car keeps the one the server knows. */
export function othersSeeTheRightVehicle() { for (const t of ['police', 'ambulance', 'foodtruck', 'pizzatruck', 'bus']) ok(WIRE.indexOf(t) > WIRE.indexOf(SECRET), t); ok(WIRE.length < 256, 'more cars than a byte holds'); }
/** Also in the middle of a long path, far from both its ends. */
export function driverFindsThePavement() { const g = { n: [], adj: [], e: [{ a: 0, b: 1, p: [0, -200, 0, 200], l: 400, w: 2, c: 'foo' }, { a: 0, b: 1, p: [90, 0, 90, 10], l: 10, w: 2, c: 'foo' }] }, q = pavement(g, 7, 20); ok(!!q && q.e === 0 && Math.abs(q.z - 20) < 1 && Math.abs(q.s - 220) < 1, JSON.stringify(q)); ok(pavement(g, -500, 0) === null, 'nothing near'); }
/** A car that stopped for the player waits while they walk to the door, but not for ever, and not for somebody who only passes by. */
export function stoppedDriversWait() {
  const had = G.player, spec = CARS.sedan; CARS.sedan = { name: 'old sedan', len: 4.4, w: 1.9, roof: 1.5, paint: true } as never; try {
    const p = { x: 0, y: 0, z: 4 }, c = new Commandeer({ traffic: [], parked: new Map() } as never), car = () => ({ type: 'sedan', p: { x: 0, y: 0, z: 0 }, yaw: 0, v: 0 }) as never, a = car(), b = car(); G.player = { p, mode: 'foot' } as never;
    c.waits(a, .1); p.x = 2; p.z = 0; ok(!c.waits(b, .1), 'waits for a passer-by'); let t = 0; while (c.waits(a, .1) && t < 60) t += .1; ok(t > PATIENCE - .5 && t < PATIENCE + .5, `waited ${t} s`);
    p.x = 0; p.z = 4; c.waits(a, .1); p.x = 9; ok(!c.waits(a, .1), 'waits though the player left');
  } finally { G.player = had; if (spec) CARS.sedan = spec; else delete CARS.sedan; }
}
/** A car left off the road survives its part of town being unloaded and the game being closed; one left in a lane does not. */
export function parkedCarsStay() {
  const hp = G.player, hs = G.s, spec = CARS.sedan; CARS.sedan = { name: 'old sedan', len: 4.4, w: 1.9, roof: 1.5, paint: true } as never; try {
    const town = () => { const parked = new Map<string, any[]>(), h = { traffic: [], parked, pool: () => {}, sync: () => {}, inLane: (x: number) => x > 100, unpark: (c: any) => { for (const l of parked.values()) if (l.includes(c)) l.splice(l.indexOf(c), 1); } }; return { parked, c: new Commandeer(h as never) }; };
    const car = (x: number, own?: string) => ({ x, y: 1, z: 5, rot: 0, type: 'sedan', color: 3, own }) as any, load = (t: ReturnType<typeof town>, ...l: any[]) => { t.parked.set('0_0', l); t.c.arrive('0_0', l); return l; };
    G.player = { p: { x: 0, y: 0, z: 0 } } as never; G.s = newState('Ana', { shape: 'f0' } as never); const a = town(), l = load(a), lot = car(20), lane = car(110), mine = car(40, 'car-x'); for (const c of [lot, lane, mine]) { l.push(c); a.c.parked(c); } a.c.update(1);
    ok(G.s.kept!.map(k => k.x).join() === '20,40', `saved ${JSON.stringify(G.s.kept)}`); a.parked.delete('0_0'); a.c.update(1); const l2 = load(a, car(20.5), car(23)); ok(l2.includes(lot) && l2.includes(mine) && !l2.includes(lane), 'after unloading'); ok(l2.length === 3 && l2.some(c => c.x === 23), 'only the car in the same spot makes way'); a.c.arrive('0_0', l2); ok(l2.length === 3, 'added twice');
    G.s = migrate(JSON.parse(JSON.stringify(G.s)))!; const b = town(), l3 = load(b); ok(l3.map(c => c.x + (c.own ?? '')).join() === '20,40car-x', `after closing the game: ${l3.map(c => c.x)}`);
    ok(b.c.forget('car-x') && !b.c.forget('car-x'), 'fetching the own car'); l3[0].gone = true; b.c.update(1); ok(!G.s.kept!.length, 'a car driven off is still saved'); for (let i = 0; i < MOST + 5; i++) { const c = car(i * 2.5); l3.push(c); b.c.parked(c); } b.c.update(1); ok(G.s.kept!.length === MOST, `${G.s.kept!.length} kept`);
  } finally { G.player = hp; G.s = hs; if (spec) CARS.sedan = spec; else delete CARS.sedan; }
}
/** A long truck can be got into at its cab, whose door is far from the middle of the truck; a nearer car wins. */
export function longTrucksOpenAtTheCab() {
  const had = G.player, spec = CARS.logtruck, car = CARS.sedan; CARS.logtruck = { name: 'log truck', len: 11.6, w: 2.4, roof: 3, paint: false } as never; CARS.sedan = { name: 'old sedan', len: 4.4, w: 1.9, roof: 1.5, paint: true } as never; try {
    const p = { x: 2, y: 0, z: 4.6 }, t = { type: 'logtruck', color: 0, x: 0, y: 0, z: 0, rot: 0 } as any, s = { type: 'sedan', color: 0, x: 3.8, y: 0, z: 4.6, rot: 0 } as any, l = [t], c = new Commandeer({ traffic: [], parked: new Map([['0_0', l]]) } as never); G.player = { p, mode: 'foot' } as never;
    ok(c.beside() === t, 'at the cab'); p.x = 1.2 + REACH + .1; ok(c.beside() === null, 'too far from its side'); p.x = 2.4; l.push(s); ok(c.beside() === s, 'the nearer car'); s.gone = true; ok(c.beside() === t, 'a car that was taken'); t.y = 5; ok(c.beside() === null, 'on the deck above');
  } finally { G.player = had; if (spec) CARS.logtruck = spec; else delete CARS.logtruck; if (car) CARS.sedan = car; else delete CARS.sedan; }
}
