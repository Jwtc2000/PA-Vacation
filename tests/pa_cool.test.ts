// Keeping phones cool (src/settings/heat.ts, src/core/matrices.ts): how many pictures a second are drawn, and that the savings do not change where anything is.
import * as THREE from 'three';
import { G } from '../src/core/ctx';
import { onlyShown } from '../src/core/matrices';
import { freshSettings } from '../src/core/state';
import { localClock } from '../src/regions/pa/transit';
import { pace, skipFrame } from '../src/settings/apply';
import { behind, COOL, rate, size } from '../src/settings/heat';
import { older } from '../src/settings/model';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const set = (o: object) => { (G as unknown as Record<string, unknown>).set = { ...freshSettings(), ...o }; };
let clock = 1e6;
/** Frames drawn a second on a screen of hz whose timing is off by up to 1.5 ms. */
const drawn = (hz: number) => { let n = 0; const t0 = clock += 1000; for (let i = 0; i < hz * 10; i++) { clock = t0 + i * 1000 / hz + Math.sin(i * 7.3) * 1.5; if (!skipFrame(clock)) n++; } return n / 10; };

export function limitsHoldOnEveryScreen() {
  for (const [cap, hz, want] of [[60, 60, 60], [60, 120, 60], [60, 90, 60], [30, 60, 30], [30, 120, 30], [60, 30, 30], [0, 120, 120]]) { set({ fpsCap: cap }); const n = drawn(hz); ok(Math.abs(n - want) <= 1.5, `limit ${cap} on ${hz} Hz drew ${n}`); }
}
export function coolModeOnlyLowers() {
  set({ cool: true, fpsCap: 60, scale: 1 }); ok(rate() === COOL.fps && size() === COOL.scale && pace() === COOL.fps / 60, 'cool'); ok(drawn(60) <= COOL.fps + 1, 'too many'); set({ cool: true, fpsCap: 0 }); ok(rate() === COOL.fps, 'without a limit'); set({ cool: true, fpsCap: 20 }); ok(rate() === 20, 'a lower limit of the player stays'); set({ fpsCap: 60, scale: 1.2 }); ok(rate() === 60 && size() === 1.2, 'off');
}
/** While playing nothing is left out, and a world that goes on behind a window is not shown as a slide show. */
export function behindMenus() { for (const p of [true, false]) ok(behind(true, false, true, p) === 0 && behind(true, true, true, p) >= 24 && behind(true, true, false, p) > 0, 'play'); ok(behind(false, false, false, false) === 0, 'the title screen on a computer'); }
/** Phones that saved their settings before there was a limit get it once; a player who took it off later keeps it off. */
export function phonesFromBefore() { const o = (w: object, p: boolean) => (older(w, p) as { fpsCap: number }).fpsCap; ok(o({ fpsCap: 0 }, true) === 60, 'old phone'); ok(o({ fpsCap: 0 }, false) === 0, 'computer'); ok(o({ fpsCap: 0, cool: false }, true) === 0, 'taken off'); ok(o({ fpsCap: 30 }, true) === 30, 'own limit'); }

/** Everything that shows is where three.js would put it, whatever was hidden, moved and shown again before. */
export function hiddenThingsComeBackInPlace() {
  let r = 11; const next = () => (r = r * 48271 % 2147483647) / 2147483647, make = () => { const s = new THREE.Scene(), L: THREE.Object3D[] = [s]; for (let i = 0; i < 60; i++) { const o = new THREE.Group(); L[i * 7 % L.length].add(o); L.push(o); if (i % 5 === 0) o.matrixAutoUpdate = false; } return { s, L }; };
  const a = make(), b = make(); onlyShown(a.s); let left = 0;
  for (let step = 0; step < 300; step++) {
    for (let k = 0; k < 4; k++) { const i = 1 + Math.floor(next() * 60), x = next() * 9, y = next() * 6, v = next() > .45; for (const w of [a, b]) { const o = w.L[i]; o.position.x = x; o.rotation.y = y; o.visible = v; if (!o.matrixAutoUpdate) { o.updateMatrix(); o.matrixWorldNeedsUpdate = true; } } }
    a.s.updateMatrixWorld(); b.s.updateMatrixWorld(true);
    a.L.forEach((o, i) => { let shown = true; for (let p = o.parent; p; p = p.parent) shown &&= p.visible; const e = o.matrixWorld.elements, f = b.L[i].matrixWorld.elements, off = e.some((q, j) => Math.abs(q - f[j]) > 1e-9); if (shown) ok(!off, `object ${i} is out of place at step ${step}`); else if (off) left++; });
  }
  ok(left > 0, 'nothing was saved'); const g = a.L[1]; g.visible = false; g.updateMatrixWorld(true); g.traverse(o => { if (o.parent && o !== g) ok(o.matrixWorld.equals(new THREE.Matrix4().multiplyMatrices(o.parent.matrixWorld, o.matrix)), 'asked for directly, a hidden thing is worked out in full'); });
}
/** The clock that is looked up once a minute agrees with one looked up every time, also over both changes of the clocks. */
export function clockIsRight() {
  const tz = 'America/Los_Angeles', f = new Intl.DateTimeFormat('en-US', { timeZone: tz, month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  for (const t0 of [Date.UTC(2026, 2, 8, 9, 58), Date.UTC(2026, 10, 1, 8, 58), Date.UTC(2026, 11, 25, 7, 58)]) for (let t = t0; t < t0 + 240e3; t += 730) { const p = Object.fromEntries(f.formatToParts(new Date(t)).map(q => [q.type, q.value])), c = localClock(t, tz); ok(c.ymd.slice(4) === p.month + p.day && Math.abs(c.sec - (+p.hour * 3600 + +p.minute * 60 + +p.second + t % 1000 / 1000)) < 1e-6, `${new Date(t).toISOString()} ${JSON.stringify(c)}`); }
}
