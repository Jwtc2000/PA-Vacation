import * as THREE from 'three';
import { ShadowGrid, shadowsDue } from '../src/core/shadows';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

const SR = 85, SIZE = SR * 2 / 2048, sun = (h: number) => new THREE.Vector3(Math.sin(h), .4, Math.cos(h)).normalize();
/** Where a point falls inside its square of the shadow map, as the real shadow camera sees it. */
function phase(at: THREE.Vector3, L: THREE.Vector3, w: THREE.Vector3) {
  const c = new THREE.OrthographicCamera(-SR, SR, SR, -SR, 1, 420); c.position.copy(at).addScaledVector(L, 200); c.lookAt(at); c.updateMatrixWorld();
  const v = w.clone().applyMatrix4(c.matrixWorldInverse); return [v.x / SIZE, v.y / SIZE].map(a => a - Math.floor(a));
}
const slip = (a: number[], b: number[]) => Math.max(...a.map((v, i) => { const d = Math.abs(v - b[i]); return Math.min(d, 1 - d); }));

export function shadowsStayPutWhileWalking() {
  for (const h of [.3, 2, 4.4]) { const g = new ShadowGrid(), w = new THREE.Vector3(-50, 5, -160); let was: number[] | null = null;
    for (let i = 0; i < 300; i++) { const L = sun(h), f = phase(g.place(L, new THREE.Vector3(-52 + i * .023, 6 + i * .003, -165 + i * .011), SIZE), L, w); if (was) ok(slip(f, was) < .01, `slipped by ${slip(f, was)} of a square at step ${i}`); was = f; } }
}
export function shadowsStayPutAsTheRealSunMoves() {
  const g = new ShadowGrid(), p = new THREE.Vector3(3000, 10, -1000); let was: THREE.Vector3 | null = null, moves = 0;
  for (let i = 0; i < 3600; i++) { const c = g.place(sun(1 + i / 60 * 7.27e-5), p, SIZE); if (was && c.distanceTo(was) > 1e-6) moves++; was = c; } // a minute at 60 frames a second
  ok(moves > 0 && moves <= 6, `${moves} moves in a minute`);
}
export function shadowsStayPutAboard() {
  const g = new ShadowGrid(), ship = new THREE.Vector3(200, 0, 90), L0 = sun(1); g.pin = ship; let was: number[] | null = null;
  for (let i = 0; i < 200; i++) { ship.x += 7.6 / 60; ship.z -= 1.3 / 60; const L = L0.clone(), f = phase(g.place(L, ship.clone().add(new THREE.Vector3(2, 9, 40)), SIZE), L, ship.clone().add(new THREE.Vector3(-6, 9, 30))); if (was) ok(slip(f, was) < .01, `slipped aboard at step ${i}`); was = f; }
}
export function shadowsAreDrawnInTimeForWhatMoves() {
  ok(shadowsDue(1, true, 40, 7.6), 'a frame late aboard the ferry'); ok(shadowsDue(1, false, 16.7, 0), 'a frame late with time to spare');
  ok(!shadowsDue(1, true, 16.7, 0) && !shadowsDue(1, false, 30, 1.4), 'no saving left'); ok(shadowsDue(2, true, 40, 0), 'never drawn');
}
