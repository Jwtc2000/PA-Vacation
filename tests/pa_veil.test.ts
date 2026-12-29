// Fog, rain and snow hide the sky (src/regions/pa/veil.ts).
import { ok } from 'node:assert/strict';
import * as THREE from 'three';
import { hidden, LAMP_MIST, lampMist, VEIL, veil } from '../src/regions/pa/veil';

/** Densities are those of WX in src/world/sky.ts. */
export function thickerAirHidesMore() {
  for (const dry of [.00045, .0005, .0008]) ok(hidden(dry, .1) === 0, 'dry weather keeps its sky');
  const o = [.0013, .0018, .0026, .0062].map(f => [hidden(f, 0), hidden(f, .3), hidden(f, 1)]); for (const [low, mid, top] of o) ok(low > mid && mid > top, 'more along the horizon than overhead');
  for (let i = 1; i < o.length; i++) ok(o[i][2] > o[i - 1][2], 'thicker hides more'); ok(o[3][1] > .99 && o[3][2] > .85, 'fog hides the clouds'); ok(o[0][2] < .25, 'drizzle leaves the clouds overhead'); return o.map(q => q.map(n => n.toFixed(2)).join('/')).join(' ');
}
export function theStormKeepsItsOwnSky() { const u = new THREE.Vector4(), c = new THREE.Color(.5, .6, .7); veil(u, c, .0062); ok(u.w > 1 && u.x === c.r); veil(u, c, .0062, 1); ok(u.w === 0); ok(VEIL.includes('vec3 veil(')); }
export function lampsGlowInFogAtNight() { ok(lampMist(.0062, 1) > .8 && lampMist(.0062, 0) === 0, 'only at night'); ok(lampMist(.0018, 1) > .2 && lampMist(.0018, 1) < .4, 'a little in rain'); ok(lampMist(.0008, 1) === 0, 'not in dry air'); ok(LAMP_MIST(.9).includes('1.111111')); }
