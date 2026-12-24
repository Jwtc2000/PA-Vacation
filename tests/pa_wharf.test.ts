// The Wharf's two parking levels: src/regions/pa/wharf.ts builds them, tools/pa/make_wharf.py clears the map for them.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { R, STAND } from '../src/player/crouch';
import { COLUMNS, structure } from '../src/regions/pa/wharf';
import { deckY, DOOR, IN0, IN1, onDeck, place, RAMPS, rampY, STALLS, topAt } from '../src/regions/pa/wharfdeck';
import { readGrid } from '../server/grid.js';
import type { ChunkData } from '../src/world/types';

const D = 'public/data-pa/', J = (f: string) => JSON.parse(fs.readFileSync(D + f, 'utf8')), m = J('world.json'), h = readGrid(fs.readFileSync(D + 'terrain.bin')), C: ChunkData[] = ['0_-3', '0_-2'].map(k => J(`c/${k}.json`));
const T = { at(x: number, z: number) { const c = (x - m.x0) / m.cell - .5, r = (z - m.z0) / m.cell - .5, i = c | 0, j = r | 0, a = c - i, b = r - j, k = j * m.w + i; return m.hmin + m.hs * ((h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + m.w] * (1 - a) + h[k + m.w + 1] * a) * b); } };
const UPC = RAMPS.up.cuts, DOWN = RAMPS.down.cuts;

/** The ramps start at the lot, reach the deck, and nowhere climb or turn too hard for a car. */
export function rampsJoinBothLevels() {
  for (const [c, low, high] of [[UPC, UPC[0], UPC[UPC.length - 1]], [DOWN, DOWN[DOWN.length - 1], DOWN[0]]]) { ok(Math.abs(low.y - T.at(low.x, low.z)) < .25, `foot ${low.y} on ${T.at(low.x, low.z)}`); ok(onDeck(high.x, high.z)); ok(Math.abs(high.y - topAt(high.x, high.z)!) < .15);
    for (let i = 3; i < c.length; i++) { const a = c[i - 3], b = c[i]; ok(Math.abs(b.y - a.y) / Math.hypot(b.x - a.x, b.z - a.z) < .2, `too steep at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`); } }
}
/** Cars and people fit under the deck everywhere. */
export function thereIsRoomBelow() { let low = 9; for (let s = 1; s < 55; s++) for (let o = 0; o < 14; o++) { const [x, z] = place(s, o); low = Math.min(low, deckY(s, o) - .5 - T.at(x, z)); } ok(low > 2.4, `${low}`); return `${low.toFixed(2)} m`; }
/** The old loose ramps are gone, and no tree, car or painted stall stands in the new structure. */
export function mapIsCleared() {
  for (const c of C) { ok(!(c.d ?? []).some(d => onDeck(d.p[0], d.p[2], 1) || rampY(UPC, d.p[0], d.p[2]) !== undefined)); for (let i = 0; i < (c.t ?? []).length; i += 5) ok(topAt(c.t![i], c.t![i + 1]) === undefined);
    for (const [x, z] of c.v ?? []) { for (const k of COLUMNS) { const p = place(k[0], k[1]); ok(Math.hypot(p[0] - x, p[1] - z) > 1.2, 'a column stands in a parked car'); } ok(onDeck(x, z) || rampY(UPC, x, z) === undefined && rampY(DOWN, x, z) === undefined, `a car at ${x}, ${z} is under a ramp`); } }
  for (const c of C) for (const r of c.r ?? []) if (r.c === 'ser' && !r.sv) for (let i = 0; i < r.p.length; i += 2) ok(rampY(DOWN, r.p[i], r.p[i + 1]) === undefined && Math.hypot(r.p[i] - 47.4, r.p[i + 1] + 226.4) > 6, 'a kerb lies across the foot of a ramp');
  for (const s of STALLS) ok(onDeck(s.x, s.z)); ok(STALLS.length === 29);
}
/** The building ends beside the tower and steps back there, and its front wall runs along the edge of the deck without a gap. */
export function buildingMeetsTower() {
  const b = C[0].b!.find(q => q.i === 224)!, p = b.p as number[], near = (s: number, o: number) => { const [x, z] = place(s, o); return Math.min(...Array.from({ length: p.length / 2 }, (_, i) => Math.hypot(p[i * 2] - x, p[i * 2 + 1] - z))); };
  ok(near(IN0 + .1, -1.45) < .1 && near(IN0 + .1, -7.9) < .1, 'run tools/pa/make_wharf.py'); ok(DOOR > -7.9 && IN1 > IN0 + 5);
}
/** A car as wide as a pickup goes up the ramp by the water, along the deck and down on the left, then the covered level is driven through, all with the real collision. */
export async function carsDriveUpAndDown() {
  await RAPIER.init(); const { col, posts } = structure(T), W = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), v: number[] = [], idx: number[] = [], N = 60;
  try {
    W.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(col.v), new Uint32Array(col.i))); for (const [x, y, z, t, r] of posts) W.createCollider(RAPIER.ColliderDesc.cylinder(t / 2, r).setTranslation(x, y + t / 2, z));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = 5 + i * 1.3, z = -305 + j * 1.6; v.push(x, T.at(x, z), z); if (i < N && j < N) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } } W.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(v), new Uint32Array(idx)));
    const F = STAND + R, body = W.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()), me = W.createCollider(RAPIER.ColliderDesc.capsule(STAND, R), body), cc = W.createCharacterController(.02); cc.enableAutostep(.46, .18, true); cc.setMaxSlopeClimbAngle(52 * Math.PI / 180); cc.enableSnapToGround(.45);
    const free = (x: number, y: number, z: number, dx: number, dz: number, far: number) => W.castRay(new RAPIER.Ray({ x, y, z }, { x: dx, y: 0, z: dz }), far, true, undefined, undefined, me)?.timeOfImpact ?? far;
    const go = (path: [number, number][], wide: number) => { const [x0, z0] = path[0], ys: number[] = []; body.setTranslation({ x: x0, y: (topAt(x0, z0) ?? T.at(x0, z0)) + F + .05, z: z0 }, true); W.step();
      for (const [x, z] of path.slice(1)) for (let n = 0; ; n++) { const p = body.translation(), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < .15) break; ok(n < 900, `stuck at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}, ${(p.y - F).toFixed(2)} on the way to ${x.toFixed(1)}, ${z.toFixed(1)}`); const ux = dx / d, uz = dz / d;
        for (const s of [1, -1]) ok(free(p.x, p.y - F + .9, p.z, uz * s, -ux * s, wide) >= wide, `a wall touches the car at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}, ${(p.y - F).toFixed(2)}`); if (wide > .5) for (const y of [.75, 1.25]) ok(free(p.x, p.y - F + y, p.z, ux, uz, 2) >= 2 || d < 2.1, `nose hits at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}, ${(p.y - F).toFixed(2)}`);
        cc.computeColliderMovement(me, { x: ux * .1, y: -.03, z: uz * .1 }); const q = cc.computedMovement(), t = { x: p.x + q.x, y: p.y + q.y, z: p.z + q.z }; body.setNextKinematicTranslation(t); body.setTranslation(t, false); W.step(); ys.push(t.y - F); } return ys; };
    const mid = (c: typeof UPC) => c.filter((_, i) => i % 3 === 0).map((q): [number, number] => [q.x + q.nx * (q.l + q.r) / 2, q.z + q.nz * (q.l + q.r) / 2]);
    const up = go([[47.5, -228], ...mid(UPC), place(31, 9.5)], .95); ok(up[0] < 5.3 && Math.abs(up[up.length - 1] - deckY(31, 9.5)) < .15, `came out at ${up[up.length - 1]}`);
    const along = go([place(50, 9.5), place(4, 10.5), ...mid(DOWN), [49.5, -219.5]], .95); ok(along[0] > 8.3 && along[along.length - 1] < 5.4, `came down to ${along[along.length - 1]}`);
    const below = go([place(58.5, 9), place(-3, 10.8), [40, -231.7], [47.4, -226.4]], .95); ok(Math.max(...below) < 5.6, `${Math.max(...below)}`);
    const steps = go([[67.3, -270.5], [67.3, -279.3], place(47, 17)], .3); ok(steps[0] < 5 && Math.abs(steps[steps.length - 1] - deckY(47, 17)) < .15, 'the stairs do not reach the deck'); go([place(3, 1), [20, -247.6], [13, -248.8]], .3);
    let shut = 0; for (let s = 1; s < 50; s += 1.5) { const [x, z] = place(s, 18.5), y = deckY(s, 18.5) + .9, [a, b] = place(s, 19.5); if (free(x, y, z, a - x, b - z, 4) < 2) shut++; } ok(shut >= 28, `${shut} of 33 places along the water side have a railing`); // open only at the ramp and the stairs
    const door = go([place(41, 8), place(40.75, -6.9)], .3); ok(Math.abs(door[door.length - 1] - deckY(40.75, -1.5)) < .15, 'nobody can walk to the tower door'); { const [x, z] = place(40.75, -6), [a, b] = place(40.75, -7); ok(free(x, deckY(40.75, -1.5) + 1, z, a - x, b - z, 4) < 2, 'the tower has no front'); }
    for (let s = 44.6; s < 55; s += 1.3) { const [x, z] = place(s, 0), [a, b] = place(s, -1); ok(free(x, deckY(s, 0) + .9, z, a - x, b - z, 4) < 2, `no railing at ${s.toFixed(1)}, where the building steps back`); }
  } finally { W.free(); }
}
