// Falling rain (src/regions/pa/rainfall.ts): how much of it there is, and how it leans.
import { ok } from 'node:assert/strict';
import * as THREE from 'three';
import { drift, drops, FAR, NEAR, rainfall } from '../src/regions/pa/rainfall';

const V = (x: number, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function harderRainHasMoreDrops() { ok(drops(1, false) === NEAR + FAR && drops(.3, false) < drops(.6, false) && drops(1, true) === (NEAR + FAR) / 2 && drops(0, false) === 0); }
/** At a steady 20 m/s the rain leans fully within a second or so; a door or a teleport does not count as speed, and a stop straightens it. */
export function rainLeansWithSpeedAndNotWithJumps() {
  const v = V(0), p = V(0), q = V(0); for (let i = 0; i < 60; i++) { q.copy(p); p.x += 20 / 60; drift(v, q, p, 1 / 60); } ok(Math.abs(v.x - 20) < .1, `${v.x}`);
  drift(v, p, V(500), 1 / 60); ok(v.length() === 0, 'a jump'); for (let i = 0; i < 60; i++) { q.copy(p); p.x += 60 / 60; drift(v, q, p, 1 / 60); } ok(v.length() <= 26.001, 'no faster than this'); for (let i = 0; i < 90; i++) drift(v, p, p, 1 / 60); ok(v.length() < .01, 'standing still'); drift(v.set(5, 0, 0), p, p, 0); ok(v.x === 5, 'a paused clock');
}
/** The names src/world/sky.ts and shelter.ts work with. */
export function skyFindsWhatItSets() { const m = rainfall({ value: 0 }).material; for (const k of ['t', 'a', 'c', 'l']) ok(k in m.uniforms, k); ok(m.vertexShader.includes('p+c') && m.vertexShader.includes('varying float v;') && /}\s*$/.test(m.vertexShader)); }
