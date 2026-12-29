/** Yard fences that give way. A car that runs into one fast enough takes out the lengths it hits: they leave the fence, break into pieces that fall and slide, and the car
 *  loses a little speed. Slower than that a fence is as solid as before. A broken length stands again once nobody is near. Local to each player, like the breakaway posts.
 *  world.ts calls add() and gone() with the chunks near the player, drive.ts calls ram() before its bumper probes, main.ts calls update(). */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G, clamp } from '../../core/ctx';
import { Geo } from '../../world/geo';
import { CG, grp } from '../../world/world';
import type { Box } from '../../vehicles/hit';
import { KINDS, PANEL, yardFence } from './fences';
import { inside } from './posts';

/** Slowest hit that breaks each kind (m/s), the share of its speed a car keeps for each length broken, and how many pieces that makes. Chain link holds longest. */
export const GIVE = { board: { v: 4.5, keep: .93, n: 3 }, link: { v: 8, keep: .85, n: 1 }, picket: { v: 3.5, keep: .97, n: 2 }, slat: { v: 4.5, keep: .93, n: 3 }, rail: { v: 4, keep: .95, n: 2 }, lattice: { v: 3, keep: .98, n: 2 }, metal: { v: 6, keep: .9, n: 2 }, topped: { v: 4.5, keep: .93, n: 3 } };
/** Once a car is breaking through, the rest of what it touches in the next moment gives way far more easily, so that it is not caught halfway by the length beside the gap: slowest speed (m/s) and for how long (s). */
export const THROUGH = { v: 1.5, t: .8 };
/** Whether a length gives way to a car at this speed; since: seconds from the last length it broke. */
export const gives = (k: keyof typeof GIVE, sp: number, since: number) => sp >= (since < THROUGH.t ? THROUGH.v : GIVE[k].v);
/** Pieces lying about at once; seconds and metres before a length stands again. */
const KEEP = 30, BACK_T = 45, BACK_D = 90, LOOSE = 128, UP = new THREE.Vector3(0, 1, 0);

interface Yard { f: number[]; mesh: THREE.Mesh; mat: THREE.Material; out: Set<number>; bodies: RAPIER.Collider[] }
interface Piece { rb: RAPIER.RigidBody; m: THREE.Mesh; t: number; x: number; z: number; free: () => void }
const name = (x: number, z: number) => `${x.toFixed(1)}:${z.toFixed(1)}`;

/** The lengths of fence (their places in the list) that a box touches. */
export function touched(f: number[], b: Box, out: number[] = []) {
  for (let i = 0; i < f.length; i += PANEL) { if (Math.abs(f[i] - b.x) > 9 || Math.abs(f[i + 2] - b.z) > 9 || Math.abs(f[i + 1] - b.y) > 2.5) continue;
    for (let k = -4; k <= 4; k++) if (inside(b, f[i] + f[i + 3] * f[i + 5] * k / 8, f[i + 2] + f[i + 4] * f[i + 5] * k / 8)) { out.push(i); break; } }
  return out;
}

/** The parts of a mesh's index (first, how many) that are left to draw without some of the fence's lengths. */
export function drawn(f: number[], out: Iterable<number>, total: number) {
  const gone = [...out].map(i => [f[i + 9], f[i + 10]]).sort((a, b) => a[0] - b[0]), r: [number, number][] = []; let at = 0;
  for (const [from, n] of gone) { if (from > at) r.push([at, from - at]); at = from + n; } if (at < total) r.push([at, total - at]); return r;
}
class Fences {
  private yards = new Map<string, Yard>(); private down = new Map<string, { x: number; z: number; t: number }>(); list: Piece[] = []; private last = -1e9;
  add(key: string, f: number[], mesh: THREE.Mesh, body: (d: RAPIER.ColliderDesc) => RAPIER.Collider) {
    const R = G.R, y: Yard = { f, mesh, mat: mesh.material as THREE.Material, out: new Set(), bodies: [] };
    for (let i = 0; i < f.length; i += PANEL) { const a = Math.atan2(-f[i + 4], f[i + 3]), h = f[i + 6] + .5; y.bodies.push(body(R.ColliderDesc.cuboid(f[i + 5] / 2, h / 2, .04).setTranslation(f[i], f[i + 1] - .5 + h / 2, f[i + 2]).setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }))); }
    this.yards.set(key, y); for (let i = 0; i < f.length; i += PANEL) if (this.down.has(name(f[i], f[i + 2]))) this.show(y, i, false);
  }
  gone(key: string) { this.yards.delete(key); }
  /** Takes a length out of the chunk's mesh, or puts it back. The mesh is drawn in parts that skip it: its buffers stay as they are, because writing to one this big stalls some graphics drivers for a tenth of a second or more. */
  private show(y: Yard, i: number, on: boolean) {
    if (on) y.out.delete(i); else y.out.add(i); const g = y.mesh.geometry; g.clearGroups(); y.mesh.material = y.out.size ? [y.mat] : y.mat;
    if (y.out.size) for (const [from, n] of drawn(y.f, y.out, g.index!.count)) g.addGroup(from, n, 0);
    const b = y.bodies[i / PANEL]; b.setEnabled(on); b.setCollisionGroups(on ? grp(CG.BUILD, 0xffff) : 0); /* a body that was just switched off still stops rays until the next physics step, unless its groups say otherwise */
  }
  /** Breaks the lengths the car is about to reach this step. go is how far it will move along f (negative in reverse), v its speed. Returns the share of its speed the car keeps. */
  ram(me: Box, f: THREE.Vector3, go: number, v: number) {
    const sp = Math.abs(v); if (!this.yards.size || sp < THROUGH.v) return 1; const s = Math.sign(v), reach = Math.abs(go) + .4, l = (me.l + reach) / 2; let keep = 1, hits = 0;
    const b: Box = { ...me, x: me.x + f.x * s * l, z: me.z + f.z * s * l, l, w: me.w + .05 };
    for (const y of this.yards.values()) for (const i of touched(y.f, b)) {
      const k = KINDS[y.f[i + 7]], g = GIVE[k]; if (!y.bodies[i / PANEL].isEnabled() || !gives(k, sp * keep, G.t - this.last)) continue; this.last = G.t; this.snap(y, i, f, v * keep); keep *= g.keep; hits++;
    }
    if (hits) { G.snd.crash(clamp(.25 + sp / 45, 0, .9)); G.player.shake = Math.max(G.player.shake, Math.min(.3, sp / 70)); G.veh.smash.dust(b.x + f.x * s * l, me.y, b.z + f.z * s * l, 8); }
    return keep;
  }
  private snap(y: Yard, i: number, d: THREE.Vector3, v: number) {
    const R = G.R, [x, gy, z, ux, uz, s, h, kind, seed] = y.f.slice(i, i + PANEL), k = KINDS[kind], n = GIVE[k].n, w = s / n; this.show(y, i, false); this.down.set(name(x, z), { x, z, t: 0 });
    const g = new Geo(); yardFence(k, g, null, true, 0, 0, 1, 0, w, h, -h / 2, seed); const o = g.out(), turn = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(-uz, ux));
    const b = new THREE.BufferGeometry(); let left = n; for (const [t, a, c] of [['position', o.pos, 3], ['normal', o.nor, 3], ['uv', o.uv, 2], ['aA', o.a, 4], ['aF', o.f, 2]] as const) b.setAttribute(t, new THREE.BufferAttribute(a, c)); b.setAttribute('aC', new THREE.BufferAttribute(o.col, 4, true)); b.setIndex(new THREE.BufferAttribute(o.idx, 1));
    for (let j = 0; j < n; j++) {
      const e = (j + .5) / n - .5, m = new THREE.Mesh(b, y.mat); m.castShadow = m.receiveShadow = true; G.scene.add(m); const r = () => Math.random() - .5, q = Math.abs(v), sg = Math.sign(v), px = x + ux * e * s, pz = z + uz * e * s;
      const rb = G.phys.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(px, gy + h / 2 + .05, pz).setRotation(turn).setLinvel(d.x * v * (.55 + r() * .3) + r() * 2, 1 + Math.min(3.5, q * .14) + r(), d.z * v * (.55 + r() * .3) + r() * 2).setAngvel({ x: d.z * sg * (2 + q * .15) + r() * 2, y: r() * 4, z: -d.x * sg * (2 + q * .15) + r() * 2 }).setLinearDamping(.3).setAngularDamping(1).setCcdEnabled(true));
      G.phys.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, .05).setMass(14).setFriction(.9).setRestitution(.1).setCollisionGroups(grp(LOOSE, CG.TERRAIN | CG.BUILD)), rb); m.position.set(px, gy + h / 2, pz); m.quaternion.copy(turn); this.list.push({ rb, m, t: 0, x, z, free: () => { if (!--left) b.dispose(); } });
    }
    while (this.list.length > KEEP) this.drop(0);
  }
  private drop(i: number) { const p = this.list[i]; G.phys.removeRigidBody(p.rb); p.m.removeFromParent(); p.free(); this.list.splice(i, 1); }
  update(dt: number) {
    if (!this.down.size && !this.list.length) return; const P = G.player.p, far = (x: number, z: number) => Math.hypot(x - P.x, z - P.z) > BACK_D;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i], t = p.rb.translation(), r = p.rb.rotation(); p.t += dt; if (p.t > BACK_T && far(t.x, t.z)) { this.drop(i); continue; }
      const near = !!G.world.chunkOf(t.x, t.z)?.near; if (p.rb.isEnabled() !== near) p.rb.setEnabled(near); if (!near) continue; const g = G.world.T.at(t.x, t.z); if (t.y < g - 1) { p.rb.setTranslation({ x: t.x, y: g + .3, z: t.z }, true); p.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); }
      p.m.position.set(t.x, t.y, t.z); p.m.quaternion.set(r.x, r.y, r.z, r.w);
    }
    for (const [k, o] of this.down) { o.t += dt; if (o.t < BACK_T || !far(o.x, o.z)) continue; this.down.delete(k); for (const y of this.yards.values()) for (let i = 0; i < y.f.length; i += PANEL) if (name(y.f[i], y.f[i + 2]) === k) this.show(y, i, true); }
  }
}
export const fences = new Fences();
