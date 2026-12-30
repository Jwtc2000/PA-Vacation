/** Lamp posts, stop signs and street-name signs that break off. A car that runs into one at more than a crawl shears it at the base, as real breakaway posts do, and the
 *  post becomes a loose body: it falls, rolls, lies in the road, gets shoved about by the player's car and by traffic, and knocks over people it hits.
 *  Ragdolls and the player on foot bump into it. Slower than BREAK the post is as solid as before. Posts stand again once nobody is near.
 *  Local to each player, like the traffic. drive.ts calls ram() before its bumper probes; main.ts calls update(). Not on the campus. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G, clamp } from '../../core/ctx';
import { REGION } from '../../core/region';
import { CG, grp } from '../../world/world';
import type { Box } from '../../vehicles/hit';
import { YARD_LIGHT } from './yard';

/** What breaks: height, pole radius, mass in kg, and the arm that carries the light (how far out along +z, at what height). */
export const POSTS: Record<string, { h: number; r: number; m: number; arm?: [number, number] }> = {
  streetlamp: { h: 8.6, r: .11, m: 95, arm: [2.2, 8.9] }, arclamp: { h: 8.6, r: .11, m: 105, arm: [2.6, 10] }, lamp: { h: 4.2, r: .09, m: 45 }, avelamp: { h: 4.8, r: .1, m: 55 }, hooklamp: { h: 5.6, r: .07, m: 60, arm: [.6, 5] }, swanlamp: { h: 5.1, r: .07, m: 60, arm: [.58, 4.2] }, belllamp: { h: 5.6, r: .07, m: 60, arm: [.6, 5] }, disclamp: { h: 6.7, r: .1, m: 80 }, armlamp: { h: 8.6, r: .11, m: 95, arm: [1.95, 8.6] }, stop: { h: 2.7, r: .05, m: 14 }, nameplate: { h: 3, r: .05, m: 13 }, signpost: { h: 3.05, r: .05, m: 14 },
  cart: { h: 1.15, r: .3, m: 20 }, cartblue: { h: 1.15, r: .3, m: 18 }, cartgreen: { h: 1.15, r: .3, m: 24 }, // the roll-out trash carts of the alleys: they tip over and roll
  ...YARD_LIGHT, // garden chairs, pots, bicycles, small signs and grills (yard.ts)
  mailblack: { h: 1.26, r: .07, m: 9 }, mailgrey: { h: 1.26, r: .07, m: 9 }, mailwhite: { h: 1.26, r: .07, m: 9 }, mailtint: { h: 1.26, r: .07, m: 9 }, mailtube: { h: 1.26, r: .07, m: 10 }, mailtube2: { h: 1.26, r: .07, m: 10 }, maillock: { h: 1.36, r: .1, m: 18 }, // curbside mailboxes
};
/** Slowest hit that breaks a post (m/s, about 8 mph); posts lying about at once; seconds and metres before one stands again. */
export const BREAK = 3.5, KEEP = 24, BACK_T = 45, BACK_D = 90;
/** A loose post's own collision group, for while the player drives: the capsule inside the car and the bumper probes then pass it, and shove() moves it. */
const LOOSE = 128, ALL = 0xffff;
const V = THREE.Vector3, UP = new V(0, 1, 0);

/** What a car does to the post it breaks: speed lost, and the post's velocity and spin. The base goes with the car, so the top swings back over it. */
export function shear(kind: string, fx: number, fz: number, v: number) {
  const p = POSTS[kind], s = Math.abs(v), g = Math.sign(v), dx = fx * g, dz = fz * g, spin = clamp(s * 1.1 / p.h, .5, 5);
  return { keep: 1 - p.m / (p.m + 900), v: { x: dx * s * .6, y: 1 + Math.min(3.5, s * .12), z: dz * s * .6 }, w: { x: -dz * spin, y: 0, z: dx * spin } };
}
/** How far a point is inside a car's box, and which way out is shortest (a unit vector on the ground), or null. */
export function inside(b: Box, x: number, z: number): { d: number; x: number; z: number } | null {
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), dx = x - b.x, dz = z - b.z, a = dx * s + dz * c, r = dx * c - dz * s, da = b.l - Math.abs(a), dr = b.w - Math.abs(r); if (da <= 0 || dr <= 0) return null;
  if (dr < da) { const k = r < 0 ? -1 : 1; return { d: dr, x: c * k, z: -s * k }; } const k = a < 0 ? -1 : 1; return { d: da, x: s * k, z: c * k };
}

interface Post { kind: string; rb: RAPIER.RigidBody; cols: RAPIER.Collider[]; g: THREE.Group; mesh: THREE.InstancedMesh; home: { n: string; x: number; z: number; key: string }; t: number; was: number; hush: number; hit: Set<object>; solid: boolean }
const q = new THREE.Quaternion(), a = new V(), v3 = new V();

class Posts {
  list: Post[] = []; private geo = new Map<string, THREE.BufferGeometry>();
  /** Breaks any post the car is about to reach this step. go is the distance it will move along f (negative in reverse), v its speed. Returns the share of its speed the car keeps. */
  ram(me: Box, f: THREE.Vector3, go: number, v: number) {
    if (REGION.uw || Math.abs(v) < BREAK) return 1; const s = Math.sign(v), reach = Math.abs(go) + .4; let keep = 1;
    for (let n = 0; n < 4; n++) {
      const p = this.ahead(me, f, s, reach); if (!p) break; const k = shear(p.n, f.x, f.z, v * keep), yaw = this.yaw(p); this.loosen(p, yaw, k.v, k.w); keep *= k.keep;
      G.snd.crash(clamp(.3 + Math.abs(v) / 40 + POSTS[p.n].m / 300, 0, 1)); G.player.shake = Math.max(G.player.shake, Math.min(.35, Math.abs(v) / 60)); G.veh.smash.burst(p.x, this.foot(p) + .4, p.z, f, Math.abs(v), .35);
    }
    return keep;
  }
  /** A standing post in the strip the front (or rear) bumper sweeps, or under the car already. */
  private ahead(me: Box, f: THREE.Vector3, s: number, reach: number) {
    const W = G.world, l = (me.l + reach) / 2, x = me.x + f.x * s * l, z = me.z + f.z * s * l;
    for (const n in POSTS) if (!(n in YARD_LIGHT)) for (const c of [0, -.7, .7]) { const p = W.loose(x + f.z * me.w * c, me.y, z - f.x * me.w * c, l + .1, { [n]: 1 }); if (p && inside({ ...me, x, z, l, w: me.w + POSTS[n].r + .08 }, p.x, p.z)) return p; }
    for (const c of [0, -.7, .7]) { const p = W.loose(x + f.z * me.w * c, me.y, z - f.x * me.w * c, l + .1, YARD_LIGHT); if (p && inside({ ...me, x, z, l, w: me.w + POSTS[p.n].r + .08 }, p.x, p.z)) return p; }
    return null;
  }
  private data(p: { n: string; x: number; z: number; key: string }) { return G.world.chunks.get(p.key)?.data.p?.find(o => o[0] === p.n && Math.abs(o[1] - p.x) < .05 && Math.abs(o[2] - p.z) < .05); }
  private yaw(p: { n: string; x: number; z: number; key: string }) { return this.data(p)?.[3] ?? 0; }
  /** The ground at its foot, or the bridge it stands on. */
  private foot(p: { n: string; x: number; z: number; key: string }) { return this.data(p)?.[5] ?? G.world.T.at(p.x, p.z); }
  /** The post's own model with its light out. */
  private dark(kind: string) { let g = this.geo.get(kind); if (!g) { g = G.world.propMeshes(kind)[0].geometry.clone(); const k = g.getAttribute('aK'); for (let i = 0; i < k.count; i++) k.setZ(i, 0); this.geo.set(kind, g); } return g; }
  loosen(p: { n: string; x: number; z: number; key: string }, yaw: number, vel: RAPIER.Vector3 | { x: number; y: number; z: number }, spin: { x: number; y: number; z: number }) {
    const R = G.R, W = G.world, k = POSTS[p.n], mid = k.h / 2, y = this.foot(p) + .06; W.hide(p, true);
    const mesh = new THREE.InstancedMesh(this.dark(p.n), W.propMeshes(p.n)[0].material, 1); mesh.setMatrixAt(0, new THREE.Matrix4()); mesh.setColorAt(0, W.hue(p)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.position.y = -mid; const g = new THREE.Group(); g.add(mesh); G.scene.add(g);
    q.setFromAxisAngle(UP, yaw); const rb = G.phys.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x, y + mid, p.z).setRotation(q).setLinvel(vel.x, vel.y, vel.z).setAngvel(spin).setCcdEnabled(true).setLinearDamping(.12).setAngularDamping(.6));
    const add = (d: RAPIER.ColliderDesc, m: number) => G.phys.createCollider(d.setMass(m).setFriction(.8).setRestitution(.12).setCollisionGroups(grp(LOOSE, ALL)), rb), cols = [add(R.ColliderDesc.capsule(mid - k.r, k.r), k.m * (k.arm ? .85 : 1))];
    if (k.arm) cols.push(add(R.ColliderDesc.cuboid(.13, .07, .4).setTranslation(0, k.arm[1] - mid, k.arm[0]), k.m * .15)); else if (p.n === 'stop') cols.push(add(R.ColliderDesc.cuboid(.36, .36, .02).setTranslation(0, 2.35 - mid, .05), 3));
    this.list.push({ kind: p.n, rb, cols, g, mesh, home: p, t: 0, was: 0, hush: .4, hit: new Set(), solid: false }); while (this.list.length > KEEP) this.drop(this.far());
  }
  private far() { const P = G.player.p; let b = 0, d = -1; this.list.forEach((p, i) => { const t = p.rb.translation(), e = Math.hypot(t.x - P.x, t.z - P.z); if (e > d) { d = e; b = i; } }); return b; }
  private drop(i: number) { const p = this.list[i]; G.phys.removeRigidBody(p.rb); p.g.removeFromParent(); p.mesh.dispose(); G.world.hide(p.home, false); this.list.splice(i, 1); }
  /** A car's body pushes a post out of itself, no slower than the car is moving that way. */
  private shove(p: Post, b: Box, vx: number, vz: number) {
    const k = POSTS[p.kind], t = p.rb.translation(); let best: { d: number; x: number; z: number } | null = null, at = 0;
    for (let i = 0; i <= 12; i++) { const o = (i / 12 - .5) * k.h; a.set(0, o, 0).applyQuaternion(q); const y = t.y + a.y - b.y; if (y < -.3 || y > 1.7) continue; const h = inside(b, t.x + a.x, t.z + a.z); if (h && (!best || h.d > best.d)) { best = h; at = o; } }
    if (!best) return; const sp = Math.hypot(vx, vz); if (sp > .5 && best.x * vx + best.z * vz < 0) return; // the car is leaving it behind: it rolls out from under
    a.set(0, at, 0).applyQuaternion(q); const c = { x: t.x + a.x, y: t.y + a.y, z: t.z + a.z }, u = p.rb.linvel(), w = p.rb.angvel(), pv = v3.set(w.x, w.y, w.z).cross(a), vn = (u.x + pv.x) * best.x + (u.z + pv.z) * best.z, want = Math.max(0, vx * best.x + vz * best.z) * 1.05 + Math.min(2, best.d * 5), j = clamp(want - vn, 0, 30) * k.m * .4;
    if (j > 0) p.rb.applyImpulseAtPoint({ x: best.x * j, y: j * .06, z: best.z * j }, c, true);
  }
  /** People a moving post reaches go down; a fast one takes the player off their feet too. */
  private people(p: Post) {
    const k = POSTS[p.kind], t = p.rb.translation(), u = p.rb.linvel(), w = p.rb.angvel(), P = G.player;
    for (let i = 0; i <= 8; i++) {
      a.set(0, (i / 8 - .5) * k.h, 0).applyQuaternion(q); const pv = v3.set(w.x, w.y, w.z).cross(a), vx = u.x + pv.x, vy = u.y + pv.y, vz = u.z + pv.z, sp = Math.hypot(vx, vy, vz); if (sp < 2.2) continue; const x = t.x + a.x, y = t.y + a.y, z = t.z + a.z;
      for (const n of G.crowd.list) if (n.on && !n.actor && !p.hit.has(n) && !G.rag.has(n) && Math.hypot(n.x - x, n.z - z) < .5 && y > n.y - .2 && y < n.y + 1.9) { p.hit.add(n); G.rag.hit(n, new V(vx * .55, 1.6, vz * .55), true); }
      if (sp > 3 && P.mode === 'foot' && !p.hit.has(P) && p.t > .5 && G.rag.open && Math.hypot(P.p.x - x, P.p.z - z) < .5 && y > P.p.y - .2 && y < P.p.y + 1.9) { p.hit.add(P); P.shake = .5; G.rag.launch(new V(vx * .5, 2.6, vz * .5)); }
    }
  }
  update(dt: number) {
    if (!this.list.length) return; const P = G.player, T = G.world.T, c = G.veh.cur, drive = c?.kind === 'car';
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i], t = p.rb.translation(), r = p.rb.rotation(), far = Math.hypot(t.x - P.p.x, t.z - P.p.z); p.t += dt; p.hush -= dt;
      if (p.t > BACK_T && far > BACK_D && Math.hypot(p.home.x - P.p.x, p.home.z - P.p.z) > BACK_D) { this.drop(i); continue; }
      const near = !!G.world.chunkOf(t.x, t.z)?.near; if (p.rb.isEnabled() !== near) p.rb.setEnabled(near); if (!near) continue; // no solid ground out there: it waits
      const solid = !drive; if (solid !== p.solid) { p.solid = solid; for (const o of p.cols) o.setCollisionGroups(grp(solid ? CG.PROP | LOOSE : LOOSE, ALL)); }
      q.set(r.x, r.y, r.z, r.w); p.g.position.set(t.x, t.y, t.z); p.g.quaternion.copy(q);
      const floor = T.at(t.x, t.z); if (t.y < floor - 2) { p.rb.setTranslation({ x: t.x, y: floor + .5, z: t.z }, true); p.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); }
      for (const b of G.veh.solids(t.x, t.z, 11)) if (b.car && b.car.v > .3) this.shove(p, b, Math.sin(b.yaw) * b.car.v, Math.cos(b.yaw) * b.car.v);
      if (drive && far < 11) { const K = this.box(c!); this.shove(p, K, Math.sin(K.yaw) * c!.speed, Math.cos(K.yaw) * c!.speed); }
      if (p.rb.isSleeping()) { p.hit.clear(); continue; } this.people(p);
      const u = p.rb.linvel(), sp = Math.hypot(u.x, u.y, u.z); if (p.was - sp > 1.6 && p.hush <= 0) { p.hush = .3; if (far < 60) G.snd.crash(clamp((p.was - sp) / 12, .1, .7) * (1 - far / 60)); } p.was = sp;
    }
  }
  private box(c: NonNullable<typeof G.veh.cur>): Box { return { x: c.pos.x, y: c.pos.y, z: c.pos.z, yaw: c.yaw, ...this.size }; }
  /** The player's car, as drive.ts last measured it. */ size = { l: 2.2, w: .9 };
}
export const posts = new Posts();
