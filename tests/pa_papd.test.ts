import { FORGET, GRACE, Heat, PAUSE, Search, TIERS, Timer, breathe, due, notices } from '../src/regions/pa/police/rules';
import { corner, tidy } from '../src/regions/pa/police/cruiser';
import { Way } from '../src/regions/pa/races';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
/** A first slip is a warning and is forgotten; a habit is a star. */
export function warningsFirst() {
  const h = new Heat(); ok(h.add('bump', 0) === 'warning' && !h.stars, 'first bump'); ok(h.add('bump', 1) === null, 'the same bump twice'); ok(h.add('bump', 10) === 'star' && h.stars === 1, 'second bump');
  const q = new Heat(); q.add('bump', 0); q.step(FORGET + 1); ok(q.add('bump', 80) === 'warning', 'not forgotten');
}
/** Hitting a patrol car is a chase at once; so is taking a car or walking into a house. Only touching one is not. */
export function hittingAPatrolCar() { for (const k of ['smash', 'steal', 'trespass', 'crash'] as const) { const h = new Heat(); ok(h.add(k, 0) === 'star' && h.stars === 1, k); } ok(new Heat().add('tap', 0) === 'warning', 'tap'); const h = new Heat(); h.add('smash', 0); ok(h.add('smash', PAUSE + 1) === 'star' && h.stars === 2, 'again'); const p = new Heat(); p.add('patrol', 0); ok(p.stars === 2, 'their car'); }
/** One bad moment is never three stars, and after it is over there is time to get away. */
export function noAvalanche() { const h = new Heat(); let t = 0; for (const k of ['steal', 'crash', 'throw', 'officer', 'smash'] as const) h.add(k, t += .5); ok(h.stars === 1, `${h.stars} stars in ${t} s`); h.clear(10); ok(h.add('steal', 10 + GRACE / 2) === null && h.add('steal', 11 + GRACE) === 'star', 'grace'); for (let i = 0; i < 60; i++) h.add('crash', 40 + i * 10); ok(h.stars === 3, 'more than three'); }
/** The timer needs them close for a while, fills faster when boxed in, and empties again. */
export function timer() {
  const run = (n: number, pin: boolean) => { const q = new Timer(); let t = 0; while (!q.step(.1, n, true, pin) && t < 99) t += .1; return t; }; for (const n of [1, 2, 3]) { const a = run(n, true), b = run(n, false); ok(a > 3 && a < b, `${n}: ${a}, ${b}`); if (n > 1) ok(run(n, true) < run(n - 1, true), 'more stars, less time'); }
  const q = new Timer(); for (let i = 0; i < 8; i++) q.step(.1, 3, true, true); ok(!q.k, 'passing by'); for (let i = 0; i < 20; i++) q.step(.1, 3, true, true); const k = q.k; q.step(1, 3, false, false); ok(k > 0 && q.k < k, 'does not empty');
}
/** In a car it takes standing still: slowing down does nothing, a short stop does nothing, creeping keeps it where it is and driving on empties it. */
export function timerInACar() {
  const go = (q: Timer, v: number, sec: number, near = true) => { let full = false; for (let i = 0; i < sec * 20; i++) full = q.drive(.05, 3, near, v) || full; return full; };
  for (const v of [2, 5, 20]) { const q = new Timer(); ok(!go(q, v, 60) && !q.k, `fills at ${v} m/s`); } const s = new Timer(); go(s, 0, 1.3); ok(!s.k, 'a short stop'); go(s, 6, 1); go(s, 0, 1.3); ok(!s.k, 'two short stops');
  const q = new Timer(); go(q, 0, 3.5); const k = q.k; ok(k > .3 && k < .8, `${k} after 3.5 s`); go(q, 2.5, 3); ok(q.k === k, 'creeping'); q.drive(.05, 3, true, 5); ok(!q.k, 'driving on'); ok(go(q, 0, 7), 'never fills');
}
/** On foot a sprinting player (6.6 m/s) is quicker than any officer, and officers run out of breath. */
export function canBeOutrun() { for (const t of TIERS.slice(1)) ok(t.run < 6.6 && t.jog < t.run, `${t.run}`); const w = { left: 11, spent: false }; let t = 0; while (breathe(w, 11, true, .1)) t += .1; ok(t > 10 && t < 12, `${t} s`); ok(!breathe(w, 11, true, .1), 'gets no breather'); }
/** Out of sight they give up sooner or later, sooner for somebody who left the circle or hides. */
export function search() { const go = (x: number, hid: boolean, n = 2) => { const s = new Search(); s.see(0, 0); let t = 0; while (!s.step(.1, n, x, 0, hid)) t += .1; return t; }; ok(go(0, false) > go(200, false) && go(200, false) > go(200, true) && go(0, false, 3) > go(0, false, 1), `${go(0, false)} ${go(200, false)} ${go(200, true)}`); }
export function eyes() { ok(notices({ d: 20, off: 0 }) && !notices({ d: 20, off: 2.5 }) && !notices({ d: 50, off: 0 }) && notices({ d: 50, off: 0, car: true }), 'where they look'); ok(!notices({ d: 30, off: 0, night: true }) && !notices({ d: 25, off: 0, crouched: true }) && !notices({ d: 5, off: 0, hidden: true }), 'dark, low and hidden'); ok(notices({ d: 20, off: 2, alert: true }), 'on the alert'); }
export function fines() { ok(due(25, 100, true) === 13 && due(75, 40, false) === 40 && due(25, 0, true) === 0, 'fines'); }
/** A patrol car starts ahead of itself, not at the junction behind it, and brakes for corners. */
export function wayThere() {
  const w = tidy([[0, 0], [0, -20], [0, 0], [0, 60], [60, 60]], 0, 0, 0, 60, 60)!; const [x, z] = w.at(0); ok(Math.abs(x) < 1 && z > 4 && z < 12, `starts at ${x}, ${z}`); ok(w.L < 115, `${w.L} m`);
  const b = new Way([[0, 0], [0, 200], [200, 200]]); ok(corner(b, 20, 30) === 30 && corner(b, 190, 30) < 14, `${corner(b, 20, 30)}, ${corner(b, 190, 30)}`);
}
