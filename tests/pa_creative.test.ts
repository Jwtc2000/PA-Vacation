// Creative mode (src/creative): when it is offered, how flying steers, what props weigh, and that every kind is complete.
import { G } from '../src/core/ctx';
import { DEFAULT_KEYS } from '../src/core/input';
import { alone } from '../src/creative/alone';
import { SPEED, want } from '../src/creative/fly';
import { SPECS, keep } from '../src/creative/props';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

/** Only when playing alone, and only when nothing else moves the player or keeps score. */
export function onlyAlone() {
  const was = { ...G }, set = (o: object) => Object.assign(G, { net: { on: false }, game: { scene: false }, player: { mode: 'foot' }, race: { s: { phase: 'idle' } }, trials: {}, foot: undefined, titan: undefined, royale: undefined, mission: undefined, chess: undefined, mog: undefined, ss: undefined }, o);
  try {
    set({}); ok(alone(), 'not offered alone'); set({ player: { mode: 'vehicle' } }); ok(alone(), 'not offered in a car');
    for (const [n, o] of Object.entries({ online: { net: { on: true } }, 'in a scene': { game: { scene: true } }, 'on a bus': { player: { mode: 'busy' } }, 'in a race': { race: { s: { phase: 'run' } } }, 'in a time trial': { trials: { run: {} } }, 'in a mission': { mission: { mine: {} } }, 'at chess': { chess: { on: true } }, 'carried by the hero': { ss: { flying: true } } })) { set(o); ok(!alone(), `offered ${n}`); }
  } finally { for (const k of Object.keys(G)) delete (G as unknown as Record<string, unknown>)[k]; Object.assign(G, was); }
}
/** Forward is away from the camera, right is to its right, and climbing does not change with the camera. */
export function fliesWhereTheCameraFaces() {
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-9, f = want(0, 1, 0, 0, false), r = want(1, 0, 0, 0, false), up = want(0, 0, 1.2, 1, true);
  ok(near(f.x, 0) && near(f.z, -SPEED.go), `forward went ${f.x}, ${f.z}`); ok(near(r.x, SPEED.go) && near(r.z, 0), `right went ${r.x}, ${r.z}`); ok(near(up.y, SPEED.dash) && near(up.x, 0) && near(up.z, 0), 'climbing drifts');
}
/** A cone hardly slows a car; a boulder takes a good part of its speed but never throws it back. */
export function heavyThingsSlowCars() { ok(keep(SPECS.cone.m) > .99, 'a cone slows the car'); ok(keep(SPECS.boulder.m) < .7 && keep(SPECS.boulder.m) > .3, 'a boulder does not'); }
export function everyKindIsComplete() { for (const [k, s] of Object.entries(SPECS)) ok(!!s.n && (!!s.ramp || s.m > 0) && (typeof s.make === 'function' || s.make.length > 0), `${k} is missing something`); }
/** The three new keys do not take one that is in use. */
export function keysAreFree() { const K = Object.values(DEFAULT_KEYS); ok(new Set(K).size === K.length, 'two actions share a key'); }
