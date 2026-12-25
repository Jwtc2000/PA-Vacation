// The two-level parking garage on Front Street: src/regions/pa/landmarks/garage.ts builds it, tools/pa/level_lots.py digs its covered level into the ground.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { R, STAND } from '../src/player/crouch';
import { garage, STAIR } from '../src/regions/pa/landmarks/garage';
import { deckH, END, garageTop, L, local, place, STALLS, U0, U1, V0, V1 } from '../src/regions/pa/parkade';
import { readGrid } from '../server/grid.js';
import { Terrain, type ChunkData, type WorldMeta } from '../src/world/types';

const D = 'public/data-pa/', T = new Terrain(JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')) as WorldMeta, readGrid(fs.readFileSync(D + 'terrain.bin')), new Uint16Array(), undefined as never);
const C = JSON.parse(fs.readFileSync(D + 'c/-1_-2.json', 'utf8')) as ChunkData;

/** The top level meets the sidewalk on Front Street, cars and people fit under it, and it is nowhere so low over the ground that a car could not tell the two levels apart. */
export function bothLevelsFit() {
  for (let u = U0 + .5; u < U1; u++) { const [x, z] = place(u, V1 + .6), [a, b] = place(u, V1 - .1); ok(Math.abs(T.at(x, z) - garageTop(a, b)!) < .25, `a step of ${(garageTop(a, b)! - T.at(x, z)).toFixed(2)} m at Front Street, ${u}`); }
  let low = 9; for (let u = -6; u < 9; u++) for (let v = V0 + 1; v < END - 1; v++) { const [x, z] = place(u, v); low = Math.min(low, L.y + deckH(u, v) - .28 - T.at(x, z)); } ok(low > 2.3, `only ${low.toFixed(2)} m: run tools/pa/level_lots.py`); return `${low.toFixed(2)} m of room`;
}
export function theMapIsClear() {
  const [u, v] = local(...place(3, -20)); ok(Math.abs(u - 3) < 1e-6 && Math.abs(v + 20) < 1e-6, 'local undoes place'); const t = C.t ?? [], on = (x: number, z: number) => garageTop(x, z) !== undefined;
  for (let i = 0; i < t.length; i += 5) ok(!on(t[i], t[i + 1]), `a tree at ${t[i]}, ${t[i + 1]}`); for (const [x, z] of C.v ?? []) ok(!on(x, z), `a car at ${x}, ${z}`); for (const s of STALLS) ok(on(s.x, s.z) && s.v < V1 - 1, 'a stall hangs over the edge'); ok(STALLS.filter(s => s.car).length > 15, 'nobody parks here');
}
/** A car as wide as a pickup drives in from Front Street to the far end of the top level and out again, another from Railroad Avenue through the covered one; somebody takes the stair. All with the real collision. */
export async function carsUseBothLevels() {
  await RAPIER.init(); const { col } = garage(T), W = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), v: number[] = [], idx: number[] = [], N = 80;
  try {
    W.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(col.v), new Uint32Array(col.i)));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = -105 + i * 1.4, z = -248 + j * 1.5; v.push(x, T.at(x, z), z); if (i < N && j < N) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } } W.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(v), new Uint32Array(idx)));
    const F = STAND + R, body = W.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()), me = W.createCollider(RAPIER.ColliderDesc.capsule(STAND, R), body), cc = W.createCharacterController(.02); cc.enableAutostep(.46, .18, true); cc.setMaxSlopeClimbAngle(52 * Math.PI / 180); cc.enableSnapToGround(.45);
    const free = (x: number, y: number, z: number, dx: number, dz: number, far: number) => W.castRay(new RAPIER.Ray({ x, y, z }, { x: dx, y: 0, z: dz }), far, true, undefined, undefined, me)?.timeOfImpact ?? far;
    const go = (path: [number, number][], y: number, wide: number) => { const q = path.map(p => place(...p)), ys: number[] = []; body.setTranslation({ x: q[0][0], y: y + F + .05, z: q[0][1] }, true); W.step();
      for (const [x, z] of q.slice(1)) for (let n = 0; ; n++) { const p = body.translation(), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), at = () => local(p.x, p.z).map(e => e.toFixed(1)).join(', ') + ` at ${(p.y - F).toFixed(2)}`; if (d < .15) break; ok(n < 1200, `stuck at ${at()}`); const ux = dx / d, uz = dz / d; for (const s of [1, -1]) ok(free(p.x, p.y - F + .9, p.z, uz * s, -ux * s, wide) >= wide, `a wall touches the car at ${at()}`);
        cc.computeColliderMovement(me, { x: ux * .1, y: -.03, z: uz * .1 }); const m = cc.computedMovement(), t = { x: p.x + m.x, y: p.y + m.y, z: p.z + m.z }; body.setNextKinematicTranslation(t); body.setTranslation(t, false); W.step(); ys.push(t.y - F); } return ys; };
    const g = (u: number, w: number) => T.at(...place(u, w)), end = (y: number[]) => y[y.length - 1];
    const up = go([[.5, 50], [1.6, 40], [1.6, -36]], g(.5, 50), .95); ok(Math.abs(end(up) - L.y - deckH(1.6, -36)) < .12, `the way in ends at ${end(up)}`); const out = go([[1.6, -36], [1.6, 40], [.5, 50]], L.y + deckH(1.6, -36), .95); ok(Math.abs(end(out) - g(.5, 50)) < .15, `the way out ends at ${end(out)}`);
    const below = go([[1.7, -50], [1.7, 8], [1.7, -50]], g(1.7, -50), .95); ok(Math.max(...below) < L.y + 1.1, `climbed to ${Math.max(...below)} in the covered level`);
    const m = (STAIR.u0 + STAIR.u1) / 2, walk = go([[m + .8, STAIR.to + 1.6], [m, STAIR.to + .5], [m, -39.6], [6, -39.6]], g(m + .8, STAIR.to + 1.6), .3); ok(Math.abs(end(walk) - L.y - deckH(6, -39.6)) < .15, `the stair leads to ${end(walk)}`);
    const shut = (u: number, w: number, du: number, dw: number) => { const [x, z] = place(u, w), [a, b] = place(u + du, w + dw); return free(x, L.y + deckH(u, w) + .9, z, a - x, b - z, 4) < 2.5; };
    for (let w = V0 + 1; w < V1 - 1; w += .9) { ok(shut(U0 + 1.2, w, -1, 0), `no railing on the left at ${w.toFixed(1)}`); if (w < STAIR.top - .3 || w > STAIR.from + .4) ok(shut(U1 - 1.2, w, 1, 0), `no railing on the right at ${w.toFixed(1)}`); } for (let u = U0 + .6; u < U1; u += .9) ok(shut(u, V0 + 1.5, 0, -1), `no railing at the end, ${u.toFixed(1)}`);
  } finally { W.free(); }
}
