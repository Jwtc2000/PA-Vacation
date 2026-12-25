// Motels with outside walkways: tools/pa/make_motels.py puts them in the map data, src/regions/pa/motels.ts draws them.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { R, STAND } from '../src/player/crouch';
import { motelWall, roomsOn } from '../src/regions/pa/motels';
import { Col, Geo } from '../src/world/geo';
import { areaOf, inPoly, pts, type BData, type ChunkData } from '../src/world/types';

const D = 'public/data-pa/c/', C = fs.readdirSync(D).map(f => JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData), all = C.flatMap(c => c.b ?? []), M = all.filter(b => b.mo);
const wallOf = (b: BData, e: number) => { const q = pts(b.p), [ax, az] = q[e], [bx, bz] = q[(e + 1) % q.length], L = Math.hypot(bx - ax, bz - az), s = areaOf(b.p) > 0 ? 1 : -1; return { ax, az, bx, bz, L, nx: (bz - az) / L * s, nz: -(bx - ax) / L * s }; };

/** Every walkway is on a wall that is there and runs along open ground. */
export function walkwaysAreOutside() {
  ok(M.length >= 129, `${M.length}`); let n = 0;
  for (const b of M) for (const w of b.mo!.walls) { ok(w.e < b.p.length / 2 && w.k <= w.n, `${b.i}`); const { ax, az, bx, bz, L, nx, nz } = wallOf(b, w.e); let shut = 0; n++;
    for (let k = 1; k < 10; k++) { const x = ax + (bx - ax) * k / 10 + nx, z = az + (bz - az) * k / 10 + nz; if (all.some(o => Math.hypot(o.p[0] - x, o.p[1] - z) < 300 && inPoly(x, z, o.p))) shut++; } ok(shut < 3, `${b.i} wall ${w.e}: another building stands in its walkway`); ok(roomsOn(L) >= 1); }
  return `${M.length} motels, ${n} walls`;
}
/** Decks can be stood on, a storey up, and the stairs get there without a step too steep to climb. */
export function stairsReachTheDecks() {
  let flights = 0;
  for (const b of M) for (const w of b.mo!.walls) { if (w.k < 2) continue; const { ax, az, bx, bz, nx, nz } = wallOf(b, w.e), g = new Geo(), col = new Col(), top = b.g + b.e, floor = b.g + .2; motelWall(b, w.e, g, col, true, ax, az, bx, bz, nx, nz, b.g - 1, floor, top, () => b.g, []);
    ok(g.pos.every(Number.isFinite) && col.v.every(Number.isFinite), `${b.i}`); const ys = col.v.filter((_, k) => k % 3 === 1), roof = w.h ? b.g + w.h : top; ok(ys.some(y => y > floor + 2.3 && y < roof - 2), `${b.i} has no deck`);
    let best = 0; for (let k = 0; k < col.i.length; k += 3) { const [p, q, r] = [0, 1, 2].map(j => col.v.slice(col.i[k + j] * 3, col.i[k + j] * 3 + 3)), u = q.map((v, j) => v - p[j]), v = r.map((x, j) => x - p[j]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], up = Math.abs(c[1]) / (Math.hypot(c[0], c[1], c[2]) || 1); if (up > .1 && up < .98) best = Math.max(best, Math.acos(up) * 57.3); }
    if (w.st !== undefined) { ok(best > 15 && best < 48, `${b.i} wall ${w.e}: stairs at ${best.toFixed(0)} degrees`); flights++; } }
  return `${flights} stairs`;
}
/** Somebody walks up: along the stairs, over the landing, through the gap in the railing and along the deck, and is stopped by the railing on the far side. */
export async function peopleCanWalkUp() {
  await RAPIER.init(); let n = 0;
  for (const b of M) for (const w of b.mo!.walls) { if (w.st === undefined) continue; const { ax, az, bx, bz, L, nx, nz } = wallOf(b, w.e), ux = (bx - ax) / L, uz = (bz - az) / L, top = b.g + (w.h ?? b.e), col = new Col(), W = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), floor = b.g + .1;
    motelWall(b, w.e, new Geo(), col, true, ax, az, bx, bz, nx, nz, b.g - 1, floor, b.g + b.e, () => b.g, []); const o = [ax, b.g, az], v = new Float32Array(col.v.map((q, k) => q - o[k % 3]));
    try { W.createCollider(RAPIER.ColliderDesc.trimesh(v, new Uint32Array(col.i))); W.createCollider(RAPIER.ColliderDesc.cuboid(300, .5, 300).setTranslation(0, -.5, 0)); W.createCollider(RAPIER.ColliderDesc.cuboid(L, 9, .1).setTranslation(-nx * .1 + ux * L / 2, 9, -nz * .1 + uz * L / 2).setRotation({ x: 0, y: Math.sin(-Math.atan2(uz, ux) / 2), z: 0, w: Math.cos(-Math.atan2(uz, ux) / 2) }));
      const F = STAND + R, dir = w.st ? -1 : 1, a0 = (w.st ? L - .5 : .5) - dir * 1.2, out = 2.05, body = W.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(ux * a0 + nx * out, F + .02, uz * a0 + nz * out)), me = W.createCollider(RAPIER.ColliderDesc.capsule(STAND, R), body), cc = W.createCharacterController(.02); cc.enableAutostep(.46, .18, true); cc.setMaxSlopeClimbAngle(52 * Math.PI / 180); cc.enableSnapToGround(.45); W.step();
      const go = (m: number, da: number, dn: number, until?: () => boolean) => { for (let i = 0; i < m / .04 && !until?.(); i++) { cc.computeColliderMovement(me, { x: (ux * da + nx * dn) * .04, y: -.02, z: (uz * da + nz * dn) * .04 }); const d = cc.computedMovement(), t = body.translation(), q = { x: t.x + d.x, y: t.y + d.y, z: t.z + d.z }; body.setNextKinematicTranslation(q); body.setTranslation(q, false); W.step(); } }, at = () => { const t = body.translation(); return { y: t.y - F, a: t.x * ux + t.z * uz, o: t.x * nx + t.z * nz }; };
      const deck = at().y + (top - b.g - .3) / w.n; go(9, dir, 0, () => at().y > deck - .12); let was = 0, level = 0; go(4, dir, 0, () => { const y = at().y; level = Math.abs(y - was) < .002 ? level + 1 : 0; was = y; return level > 7; }); const up = at(); ok(up.y > 2.2, `${b.i} wall ${w.e}: stuck on the stairs at ${up.y.toFixed(2)} m`); go(1.4, 0, -1); const on = at(); ok(on.o < 1.2 && on.y > 2.2, `${b.i} wall ${w.e}: no way onto the deck, ${on.o.toFixed(2)} m out`); go(1.5, -dir, 0); go(3, 0, 1); const end = at(); ok(end.y > 2.2 && end.o < 1.5, `${b.i} wall ${w.e}: fell off the deck`); n++;
    } finally { W.free(); } }
  return `${n} stairs`;
}
/** A lot is not a building: none has another whole building inside it, except its own upper part (100000 and up: tools/pa/photo_walls.py). */
export function noBuildingHoldsAnother() {
  const big = all.filter(b => Math.abs(areaOf(b.p)) > 400); for (const o of all) { const q = pts(o.p), x = q.reduce((a, p) => a + p[0], 0) / q.length, z = q.reduce((a, p) => a + p[1], 0) / q.length; for (const b of big) if (b !== o && o.i % 100000 !== b.i && Math.abs(areaOf(b.p)) > Math.abs(areaOf(o.p)) && inPoly(x, z, b.p) && !b.h?.some(h => inPoly(x, z, h))) ok(!q.every(p => inPoly(p[0], p[1], b.p)), `${b.i} holds ${o.i}`); }
}
/** The roof over the way in is high enough for what drives or walks under it, and its posts stand clear of the streets. */
export function entranceRoofsAreClear() {
  const S = C.flatMap(c => c.r ?? []).filter(r => !['foo', 'pat', 'ste', 'ped', 'cyc', 'ser'].includes(r.c)), G = M.filter(b => b.mo!.gate); ok(G.length >= 3, `${G.length}`);
  for (const b of G) { const q = b.mo!.gate!, { ax, az, bx, bz, L, nx, nz } = wallOf(b, q.e), at = (a: number, o: number) => [ax + (bx - ax) / L * a + nx * o, az + (bz - az) / L * a + nz * o], col = new Col(), g = new Geo(); motelWall(b, q.e, g, col, true, ax, az, bx, bz, nx, nz, b.g - 1, b.g + .2, b.g + b.e, () => b.g, []); ok(g.pos.every(Number.isFinite), `${b.i}`);
    ok(q.h >= 2.6 && (q.o < 7 || q.h >= 3.6), `${b.i}: too low`);
    for (const a of [q.a + .5, q.b - .5]) { const [x, z] = at(a, q.o - .5); for (const r of S) for (let i = 0; i + 3 < r.p.length; i += 2) { const [px, pz, sx, sz] = r.p.slice(i, i + 4), dx = sx - px, dz = sz - pz, s = Math.min(1, Math.max(0, ((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz || 1))); ok(Math.hypot(px + dx * s - x, pz + dz * s - z) > r.w / 2, `${b.i}: a post stands in a street (${r.c})`); } } }
  return `${G.length} entrance roofs`;
}
