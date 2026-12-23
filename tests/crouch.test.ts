// Crouching (src/player/crouch.ts): the button, the shorter body and the animation others see.
import RAPIER from '@dimforge/rapier3d-compat';
import { Crouch, LOW, R, STAND, crouched, foot } from '../src/player/crouch';
import type { Player } from '../src/player/player';
import { G } from '../src/core/ctx';
import { DEFAULT_KEYS } from '../src/core/input';
import { CLIPS } from '../src/net/proto';
import { CG, grp } from '../src/world/world';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

/** A tap stays down until the next tap. A long press gets up when it ends. */
export function tapOrHold() {
  const c = new Crouch(), rest = (held: boolean, sec: number) => { for (let i = 0; i < sec * 50; i++) c.button(false, held, .02); };
  c.button(true, true, .02); rest(true, .1); rest(false, 1); ok(c.want, 'a tap did not stay down'); c.button(true, true, .02); rest(true, 1); rest(false, .1); ok(!c.want, 'the second tap did not get up');
  c.button(true, true, .02); rest(true, 1); ok(c.want, 'got up while held'); rest(false, .1); ok(!c.want, 'letting go did not get up');
}
/** Crouched, the player walks under a 1.4 m beam that stops them standing, cannot stand up under it, and can again behind it. The feet stay on the ground throughout. */
export async function fitsUnderABeam() {
  await RAPIER.init(); const w = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), old = [G.phys, G.R] as const; G.phys = w; G.R = RAPIER;
  try {
    w.createCollider(RAPIER.ColliderDesc.cuboid(20, .5, 20).setTranslation(0, -.5, 0).setCollisionGroups(grp(CG.TERRAIN, 0xffff))); w.createCollider(RAPIER.ColliderDesc.cuboid(2, .5, 1).setTranslation(0, 1.9, 4).setCollisionGroups(grp(CG.BUILD, 0xffff)));
    const F = STAND + R, b = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, F + .02, 0)), col = w.createCollider(RAPIER.ColliderDesc.capsule(STAND, R).setCollisionGroups(grp(CG.CHAR, 0xffff)), b), cc = w.createCharacterController(.02); cc.enableAutostep(.46, .18, true); cc.enableSnapToGround(.45); w.step();
    const c = new Crouch(), p = { x: 0, y: 0, z: 0 }, P = { p, col } as unknown as Player, go = (m: number) => { for (let i = 0; i < m / .04; i++) { cc.computeColliderMovement(col, { x: 0, y: -.02, z: .04 }); const d = cc.computedMovement(), t = b.translation(), n = { x: t.x + d.x, y: t.y + d.y, z: t.z + d.z }; b.setNextKinematicTranslation(n); b.setTranslation(n, false); Object.assign(p, { x: n.x, y: n.y - F, z: n.z }); c.fit(col); ok(Math.abs(p.y) < .05, `feet at ${p.y}`); w.step(); } };
    go(6); ok(p.z < 3, `walked through standing: ${p.z}`); c.on = true; go(1.5); ok(p.z > 3.5, `stuck crouched: ${p.z}`); ok(!c.room(P), 'could stand inside the beam'); go(3); ok(p.z > 5.5 && c.room(P), 'no room behind it'); c.on = false; go(1); ok(Math.abs(col.halfHeight() - STAND) < 1e-6 && Math.abs(col.translation().y - b.translation().y) < 1e-4, 'did not get its height back');
  } finally { [G.phys, G.R] = old; w.free(); }
  ok(LOW < STAND, 'not shorter');
}
/** The walk joins up: each foot is where it was at the end of a step, and the feet are half a step apart. */
export function stepsJoinUp() { for (const [a, b] of [[.4999, .5], [.9999, 0]]) { const p = foot(a), q = foot(b); ok(Math.abs(p.z - q.z) < .005 && Math.abs(p.y - q.y) < .005 && Math.abs(p.heel - q.heel) < .005, `jumps at ${a}`); } ok(foot(.25).y === 0 && foot(.75).y > .05, 'feet do not lift'); }
/** Both animations can be sent to other players, after all the older ones so that older numbers keep their meaning. */
export function othersSeeIt() { ok(CLIPS.slice(-2).every(crouched) && CLIPS.filter(crouched).length === 2 && CLIPS.length < 256, 'not on the wire'); }
/** Two actions on one key would both happen. */
export function keysAreTheirOwn() { const k = Object.values(DEFAULT_KEYS); ok(new Set(k).size === k.length, 'two actions share a key'); }
