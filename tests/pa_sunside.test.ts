// Which faces of a building throw its shadow (src/regions/pa/sunside.ts).
import { ok } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { sunlitSide } from '../src/regions/pa/sunside';

/** Buildings throw their shadow from the faces in the sun, and look the same otherwise. */
export function decksShadeTheWallBelow() {
  const m = new THREE.MeshStandardMaterial(), side = m.side; ok(m.shadowSide === null, 'three.js picks the far side by itself'); ok(sunlitSide(m) === m && m.shadowSide === THREE.FrontSide && m.side === side, 'side');
  ok(readFileSync('src/world/materials.ts', 'utf8').includes('REGION.uw ? m : sunlitSide(m)'), 'the building material');
}
