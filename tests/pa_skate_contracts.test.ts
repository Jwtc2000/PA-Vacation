// The agreed shapes between the parts of skating (src/skate/contracts, docs/pa/SKATE-PLAN.md).
import { CAPS } from '../server/move.js';
import * as C from '../src/skate/contracts';
import { MODES } from '../src/net/proto';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

/** Every state can be reached from riding, can get back to riding, and can fall except when already down. */
export function noStateIsADeadEnd() {
  const all = Object.keys(C.NEXT) as C.StateKind[]; ok(all.length === 10, `${all.length} states`);
  const reach = (from: C.StateKind) => { const seen = new Set([from]); for (const k of seen) for (const n of C.NEXT[k]) seen.add(n); return seen; };
  for (const k of all) { ok(C.NEXT[k].every(n => all.includes(n) && n !== k), `${k} lists itself or something unknown`); ok(reach('GroundedRiding').has(k), `${k} is never reached`); ok(reach(k).has('GroundedRiding'), `stuck in ${k}`); ok(k === 'Bailed' || C.may(k, 'Bailed'), `${k} cannot fall`); }
}
/** The fixed steps cover the longest frame main.ts allows, and the top speed is one the server's referee accepts. */
export function stepsAndSpeedFitTheGame() { ok(C.MAX_STEPS * C.STEP >= .1 - 1e-9, 'a slow frame would lose time'); ok(CAPS[MODES.indexOf('board')].h >= C.TOP_SPEED * 1.15, 'the server would send a fast rider back'); }
/** Rails keep their length, slope and ends, and slope turns round with the rider. */
export function railsMeasureRight() {
  const g = C.openRail({ id: 'lab:down', kind: 'rail', p: [0, 3, 0, 0, 1.5, 4, 0, 0, 8] })!, want = Math.hypot(3, 8); ok(Math.abs(g.length - want) < .02, `length ${g.length}`); ok(Math.abs(g.pitch + Math.atan2(3, 8)) < 1e-9, 'pitch');
  ok(Math.abs(C.slopeAt(g, 4) - g.pitch) < .01 && Math.abs(C.slopeAt(g, 4, -1) + g.pitch) < .01, 'slope along the rail'); const e = g.curve.getPointAt(1); ok(e.distanceTo(g.curve.points[2]) < 1e-6, 'end'); ok(g.out === null, 'either side');
}
/** A bend no sharper than MAX_BEND stays within 10 cm of the straight pieces it was drawn from, so the board stays on the ledge. */
export function curvesHugTheirCorners() {
  const a = C.MAX_BEND, P = [0, 0, 0, 0, 0, 2, Math.sin(a) * 2, 0, 2 + Math.cos(a) * 2], g = C.openRail({ id: 'lab:bend', kind: 'ledge', p: P })!; let worst = 0;
  for (let i = 0; i <= 200; i++) { const v = g.curve.getPointAt(i / 200), d = [0, 3].map(o => { const dx = P[o + 3] - P[o], dz = P[o + 5] - P[o + 2], t = Math.min(1, Math.max(0, ((v.x - P[o]) * dx + (v.z - P[o + 2]) * dz) / (dx * dx + dz * dz))); return Math.hypot(v.x - P[o] - dx * t, v.z - P[o + 2] - dz * t); }); worst = Math.max(worst, Math.min(...d)); } ok(worst < .1, `${worst.toFixed(3)} m off`);
}
/** Rails that would break the curve are refused. */
export function badRailsAreRefused() { const r = (p: number[], closed = false) => C.openRail({ id: 'x', kind: 'curb', p, closed }); ok(!r([0, 0, 0]) && !r([0, 0, 0, 1, 0]) && !r([0, 0, 0, 0, 0, 0]) && !r([0, 0, 0, NaN, 0, 1]) && !r([0, 0, 0, 1, 0, 0], true), 'took a bad rail'); ok(!!r([0, 0, 0, 1, 0, 0]), 'refused a good one'); }
/** Each button has its own bit, and nothing is pressed at rest. */
export function buttonsDoNotShareBits() { const n = C.BUTTONS.reduce((a, b) => a | C.bit(b), 0); ok(n === 2 ** C.BUTTONS.length - 1, 'bits overlap'); const f = C.idle(7); ok(f.tick === 7 && !f.down && !f.hit && !f.up, 'not idle'); }
/** Any helping setting keeps a run off the shared boards; ones that only change the look do not. */
export function helpIsNotRanked() {
  const a = C.newAccess(); ok(C.ranked(a), 'the plain game does not count'); const off: Partial<C.AccessibilityConfig>[] = [{ perfectBalance: true }, { noBails: true }, { instantRecovery: true }, { alwaysSpecial: true }, { runMinutes: 5 }, { pace: .5 }, { realGrip: true }];
  for (const o of off) ok(!C.ranked({ ...a, ...o }), `${Object.keys(o)[0]} counts`); ok(C.ranked({ ...a, fov: 15, camera: 'far', hud: { ...a.hud, score: false } }), 'look settings do not count');
}
/** What is saved or sent survives being written as text. */
export function plainDataOnly() {
  const s: C.SkaterState = { k: 'GroundedRiding', pos: [1, 2, 3], vel: [0, 0, 5], rot: [0, 0, 0, 1], up: [0, 1, 0], stance: 'regular', since: 0, tick: 9, crouch: 0, ramp: null, linkUntil: 0 }, e: C.TrickEvent = { k: 'hold', seq: 0, tick: 9, trick: 'fifty', stance: 'switch', on: 'lab:down', side: 'front' };
  for (const v of [s, e, C.newStats(), C.newAccess(), C.idle(0)]) ok(JSON.stringify(JSON.parse(JSON.stringify(v))) === JSON.stringify(v), 'lost something'); const t = C.newStats(); t.set.ollie = 9; ok(t.earned.ollie === 3 && C.newStats().set.ollie === 3, 'stats share an object');
}
