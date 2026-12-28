// The grandstand and light towers of Civic Field: src/regions/pa/landmarks/civic.ts.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { R, STAND } from '../src/player/crouch';
import { civic, FRAMES, roofY, rowY, TOWERS } from '../src/regions/pa/landmarks/civic';
import { LOTS, place } from '../src/regions/pa/landmarks/lots';
import { readGrid } from '../server/grid.js';
import { Terrain, type ChunkData, type WorldMeta } from '../src/world/types';

const D = 'public/data-pa/', T = new Terrain(JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')) as WorldMeta, readGrid(fs.readFileSync(D + 'terrain.bin')), new Uint16Array(), undefined as never), L = LOTS.civic;

/** Heights against the 2017 lidar, and head room over the top row. */
export function itsHeightsAreReal() {
  ok(Math.abs(L.y + roofY(-2) - 45) < .15 && Math.abs(L.y + roofY(12.5) - 48.6) < .15, 'the roof'); ok(FRAMES.length === 12 && Math.abs(FRAMES[11] + FRAMES[0]) < 1e-9, 'eleven bays'); ok(roofY(-1) - rowY(13) > 2.2, 'no head room');
}
/** Every tower stands on the ground, no street lamp or tree is left in its place. */
export function theTowersReplaceTheStreetLamps() {
  for (const [x, z, y0, y1, lamps] of TOWERS) { ok(Math.abs(T.at(x, z) - y0) < 1, `tower at ${x}, ${z}: ground at ${T.at(x, z).toFixed(1)}`); ok(lamps < y1 && y1 - y0 > 20, 'its height');
    const c = JSON.parse(fs.readFileSync(`${D}c/${Math.floor(x / 128)}_${Math.floor(z / 128)}.json`, 'utf8')) as ChunkData & { p?: [string, number, number, number][] }; ok(!(c.p ?? []).some(p => p[0] === 'polelamp' && Math.hypot(p[1] - x, p[2] - z) < 4), `a street lamp in the tower at ${x}, ${z}: run tools/pa/photo_walls.py`); }
}
/** Somebody walks up from Race Street, round the north end, up to the top row, and down to the field. All with the real collision. */
export async function peopleReachTheirSeats() {
  await RAPIER.init(); const s = civic(T), W = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), v: number[] = [], idx: number[] = [], N = 90;
  try {
    W.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(s.col.v), new Uint32Array(s.col.i))); for (const [x, y, z, h, r] of s.posts) W.createCollider(RAPIER.ColliderDesc.cylinder(h / 2, r).setTranslation(x, y + h / 2, z));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = 705 + i, z = 770 + j; v.push(x, T.at(x, z), z); if (i < N && j < N) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } } W.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(v), new Uint32Array(idx)));
    const F = STAND + R, body = W.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()), me = W.createCollider(RAPIER.ColliderDesc.capsule(STAND, R), body), cc = W.createCharacterController(.02); cc.enableAutostep(.46, .18, true); cc.setMaxSlopeClimbAngle(52 * Math.PI / 180); cc.enableSnapToGround(.45);
    const [x0, z0] = place(L, 30.5, -8); body.setTranslation({ x: x0, y: T.at(x0, z0) + F + .05, z: z0 }, true); W.step();
    const go = (...path: [number, number][]) => { for (const [a, b] of path) { const [x, z] = place(L, a, b); for (let n = 0; ; n++) { const p = body.translation(), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < .12) break; ok(n < 1200, `stuck on the way to ${a}, ${b}, ${d.toFixed(1)} m short at ${(p.y - F - L.y).toFixed(2)}`); cc.computeColliderMovement(me, { x: dx / d * .1, y: -.03, z: dz / d * .1 }); const m = cc.computedMovement(), t = { x: p.x + m.x, y: p.y + m.y, z: p.z + m.z }; body.setNextKinematicTranslation(t); body.setTranslation(t, false); W.step(); } } return body.translation().y - F - L.y; };
    go([30.5, -1.3], [44.5, -1.3], [44.5, 11.6]); const deck = go([36, 11.6]); ok(Math.abs(deck - 1.3) < .15, `the walk is at ${deck}`); const top = go([33, 11.6], [33, -1.2]); ok(Math.abs(top - rowY(13)) < .2, `the top row is at ${top}`); go([25, -1.2], [18.3, -1.2], [18.3, 11.6], [1.7, 11.6]); const field = go([1.7, 17]); ok(field < .8, `the field is at ${field}`);
  } finally { W.free(); }
}
