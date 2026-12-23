/** Loose things to spawn in creative mode: crates, balls, dominoes, a ramp. Each is a real body in the physics world: it falls, rolls, stacks, floats or sinks,
 *  can be walked into, driven into, picked up and thrown (game/carry.ts), and knocks over people it hits. Only ever local, since creative mode is for playing alone.
 *  drive.ts calls ram() before its bumper probes; kart.ts reads ramps for jumps. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G, clamp, damp } from '../core/ctx';
import { CG, grp } from '../world/world';
import { KM, Kit } from '../world/kit';
import type { Box } from '../vehicles/hit';
import { CARS } from '../vehicles/models';
import { inside } from '../regions/pa/posts';
import type { Ramp } from '../../server/courses.js';

type Shape = 'box' | 'ball' | 'cyl' | 'hull';
export interface Spec { n: string; /** Kilograms. */ m: number; shape: Shape; bounce?: number; grip?: number; sinks?: boolean; /** Stays where it is put, and cars jump off it. */ ramp?: { l: number; w: number; h: number }; /** Draws it, or names a piece of street furniture to copy. */ make: ((k: Kit) => void) | string }
const WOOD = '#a8794a', DARK = '#7d5630';
const crate = (s: number) => (k: Kit) => { const e = s * .09, q = s / 2 - e / 2; k.box(s * .94, s * .94, s * .94, { c: WOOD, g: .85 }); for (const a of [-q, q]) for (const b of [-q, q]) { k.box(s, e, e, { p: [0, a, b], c: DARK, g: .85 }); k.box(e, s, e, { p: [a, 0, b], c: DARK, g: .85 }); k.box(e, e, s, { p: [a, b, 0], c: DARK, g: .85 }); } };
/** A ball in gores, like a beach ball. */
const ball = (r: number, C: string[]) => (k: Kit) => C.forEach((c, i) => k.add(new THREE.SphereGeometry(r, 5, 18, i / C.length * Math.PI * 2, Math.PI * 2 / C.length), { c, g: .45 }));
export const SPECS: Record<string, Spec> = {
  crate: { n: 'Crate', m: 35, shape: 'box', make: crate(1) },
  bigcrate: { n: 'Big crate', m: 160, shape: 'box', make: crate(2) },
  barrel: { n: 'Barrel', m: 40, shape: 'cyl', make: k => { k.cyl(.3, .3, .9, { c: '#2f6fa8', g: .4, m: .5 }, 24); for (const y of [-.44, -.15, .15, .44]) k.tor(.3, .018, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], c: '#24557f', g: .4, m: .5 }); } },
  cone: { n: 'Traffic cone', m: 4, shape: 'hull', make: k => { k.box(.42, .04, .42, { p: [0, .02, 0], c: '#e8590c' }); k.cyl(.035, .15, .68, { p: [0, .38, 0], c: '#f76707' }, 18); k.cyl(.078, .108, .16, { p: [0, .42, 0], c: '#f4f4f0' }, 18); } },
  beachball: { n: 'Beach ball', m: 2, shape: 'ball', bounce: .8, make: ball(.45, ['#e03131', '#f8f9fa', '#1c7ed6', '#f8f9fa', '#fcc419', '#f8f9fa']) },
  giantball: { n: 'Giant beach ball', m: 14, shape: 'ball', bounce: .8, make: ball(1.6, ['#e03131', '#f8f9fa', '#1c7ed6', '#f8f9fa', '#fcc419', '#f8f9fa']) },
  bowling: { n: 'Wrecking ball', m: 700, shape: 'ball', bounce: .05, sinks: true, make: k => { k.sph(.8, { c: '#2b2f33', g: .35, m: .8 }, 28); } },
  tire: { n: 'Tire', m: 10, shape: 'cyl', bounce: .5, make: k => { k.tor(.24, .11, { r: [Math.PI / 2, 0, 0], c: '#1d1d1f', g: .95 }); } },
  plank: { n: 'Plank', m: 16, shape: 'box', make: k => { k.box(.4, .07, 3.4, { c: WOOD, g: .85 }); } },
  pallet: { n: 'Pallet', m: 20, shape: 'box', make: k => { for (let i = 0; i < 7; i++) for (const y of [-.06, .06]) if (y > 0 || i % 3 === 0) k.box(1.2, .022, .11, { p: [0, y, (i - 3) * .15], c: WOOD, g: .9 }); for (const x of [-.55, 0, .55]) k.box(.09, .1, 1.01, { p: [x, 0, 0], c: DARK, g: .9 }); } },
  log: { n: 'Log', m: 240, shape: 'cyl', make: k => { k.cyl(.36, .36, 3.6, { c: '#5b4128', g: .95 }, 16); for (const y of [-1.805, 1.805]) { k.cyl(.33, .33, .012, { p: [0, y, 0], c: '#c79a63', g: .85 }, 16); k.cyl(.16, .16, .02, { p: [0, y, 0], c: '#b18350', g: .85 }, 16); } } },
  hay: { n: 'Hay bale', m: 22, shape: 'box', make: k => { k.rbox(1.2, .6, .65, .05, { c: '#d3b04c', g: 1 }); for (const x of [-.3, .3]) k.box(.03, .615, .665, { p: [x, 0, 0], c: '#a3472f', g: .9 }); } },
  domino: { n: 'Giant domino', m: 90, shape: 'box', make: k => { k.rbox(1.4, 2.8, .36, .05, { c: '#f3efe4', g: .4 }); for (const z of [-.183, .183]) { k.box(1.2, .04, .01, { p: [0, 0, z], c: '#22252a' }); for (const [x, y] of [[-.4, 1.05], [.4, .35], [0, .7], [-.4, -.35], [.4, -.35], [-.4, -1.05], [.4, -1.05]]) k.cyl(.12, .12, .012, { p: [x, y, z], r: [Math.PI / 2, 0, 0], c: '#22252a' }, 18); } } },
  boulder: { n: 'Boulder', m: 900, shape: 'hull', sinks: true, make: k => { const g = new THREE.IcosahedronGeometry(1.1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = 1 + Math.sin(x * 5.1 + y * 3.3) * .09 + Math.cos(z * 4.7 - y * 2.1) * .09; p.setXYZ(i, x * s, y * s * .85, z * s); } g.computeVertexNormals(); k.add(g, { c: '#7c7f7d', g: .95 }); } },
  block: { n: 'Concrete block', m: 90, shape: 'box', sinks: true, make: 'block' }, picnic: { n: 'Picnic table', m: 110, shape: 'box', make: 'picnic' }, bench: { n: 'Bench', m: 95, shape: 'box', make: 'bench' }, bin: { n: 'Trash can', m: 38, shape: 'box', make: 'bin' },
  ramp: { n: 'Ramp', m: 0, shape: 'hull', ramp: { l: 7, w: 4.4, h: 1.7 }, make: k => { const l = 3.5, w = 2.2, h = 1.7; const g = new THREE.BufferGeometry().setFromPoints(([[-w, .02, -l], [-w, h, l], [w, h, l], [-w, .02, -l], [w, h, l], [w, .02, -l], [-w, -.4, l], [w, -.4, l], [w, h, l], [-w, -.4, l], [w, h, l], [-w, h, l], [-w, -.4, -l], [-w, -.4, l], [-w, h, l], [-w, -.4, -l], [-w, h, l], [-w, .02, -l], [w, -.4, -l], [w, h, l], [w, -.4, l], [w, -.4, -l], [w, .02, -l], [w, h, l]] as const).map(q => new THREE.Vector3(...q))); g.computeVertexNormals(); k.add(g, { c: WOOD, g: .85 }); for (const x of [-w + .12, w - .12]) k.box(.2, .02, 7.18, { p: [x, .875, 0], r: [-Math.atan2(h, l * 2), 0, 0], c: '#e8590c' }); } },
};
/** Its own collision group. While the player drives, props leave the group the car's wall probes see, and a moving body in the shape of the car shoves them instead. */
const LOOSE = 256, ALL = 0xffff, MOST = 100, V = THREE.Vector3, UP = new V(0, 1, 0), Q = new THREE.Quaternion();
/** The share of its speed a car keeps when it runs into something of mass m. */
export const keep = (m: number) => 1200 / (1200 + m);

/** How hard water pushes back on something fully under, against its own weight: light things ride high, stone goes down. */
export const lift = (s: Spec, z: { x: number; y: number; z: number }) => s.sinks ? .6 : clamp(z.x * z.y * z.z * 500 / s.m, 1.3, 4);

export interface Thing { id: string; s: Spec; rb: RAPIER.RigidBody; col: RAPIER.Collider; g: THREE.Group; size: THREE.Vector3; held: boolean; was: number; hush: number; bump: number; hit: Set<object>; solid: boolean; ramp?: Ramp }
interface Pusher { rb: RAPIER.RigidBody; h: number; on: boolean }

class Props {
  list: Thing[] = []; private geo = new Map<string, { g: THREE.BufferGeometry; size: THREE.Vector3 }>(); private push = new Map<object, Pusher>();
  /** The ramps that are out, for cars to jump off (game/kart.ts). */ get ramps() { const o: { r: Ramp }[] = []; for (const t of this.list) if (t.ramp) o.push({ r: t.ramp }); return o; }
  /** The model of a kind, centred on its middle (a ramp on the ground under it), and its size. */
  model(id: string) {
    let q = this.geo.get(id); if (!q) { const s = SPECS[id], g = typeof s.make === 'string' ? G.world.propMeshes(s.make)[0].geometry.clone() : (k => { (s.make as (k: Kit) => void)(k); return k.geo(); })(new Kit()); g.computeBoundingBox(); const b = g.boundingBox!; if (!s.ramp) { const c = b.getCenter(new V()); g.translate(-c.x, -c.y, -c.z); g.computeBoundingBox(); } g.computeBoundingSphere(); this.geo.set(id, q = { g, size: b.getSize(new V()) }); }
    return q;
  }
  mesh(id: string) { const m = new THREE.Mesh(this.model(id).g, KM); m.castShadow = m.receiveShadow = true; return m; }
  private shape(id: string) {
    const R = G.R.ColliderDesc, s = SPECS[id], { g, size: z } = this.model(id), hull = () => R.convexHull(new Float32Array(g.attributes.position.array as Float32Array))!;
    return s.shape === 'ball' ? R.ball(z.x / 2) : s.shape === 'cyl' ? R.cylinder(z.y / 2, z.x / 2) : s.shape === 'hull' ? hull() : R.cuboid(z.x / 2, z.y / 2, z.z / 2);
  }
  /** Puts one at a point: its middle, or the ground under a ramp. */
  spawn(id: string, p: THREE.Vector3, yaw: number): Thing {
    const R = G.R, s = SPECS[id], g = new THREE.Group(); g.add(this.mesh(id)); G.scene.add(g); Q.setFromAxisAngle(UP, yaw);
    const rb = G.phys.createRigidBody((s.ramp ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic().setCcdEnabled(true).setLinearDamping(.08).setAngularDamping(s.shape === 'box' ? .5 : .35)).setTranslation(p.x, p.y, p.z).setRotation(Q));
    const d = this.shape(id).setFriction(s.grip ?? .7).setRestitution(s.bounce ?? .12).setCollisionGroups(s.ramp ? grp(CG.TERRAIN, ALL) : grp(CG.PROP | LOOSE, ALL)); if (!s.ramp) d.setMass(s.m); const col = G.phys.createCollider(d, rb);
    g.position.copy(p); g.quaternion.copy(Q); const t: Thing = { id, s, rb, col, g, size: this.model(id).size, held: false, was: 0, hush: .3, bump: 0, hit: new Set(), solid: true, ramp: s.ramp && { x: p.x, z: p.z, yaw, ...s.ramp } }; this.list.push(t); if (this.list.length > MOST) this.remove(this.list.find(q => !q.held)!); return t;
  }
  /** Lifts the point where a box of this kind fits, on top of what is there already, so spawning again builds a stack. */
  room(id: string, p: THREE.Vector3, yaw: number) { const z = this.model(id).size, sh = new G.R.Cuboid(z.x / 2, z.y / 2, z.z / 2); Q.setFromAxisAngle(UP, yaw); for (let i = 0; i < 60; i++) { if (!G.phys.intersectionWithShape(p, Q, sh, undefined, grp(CG.CHAR, CG.PROP | CG.CAR | CG.CHAR))) break; p.y += .25; } return p; }
  remove(t: Thing) { const i = this.list.indexOf(t); if (i < 0) return false; if (t.held) { G.carry.drop(false); t.held = false; } this.list.splice(i, 1); G.phys.removeRigidBody(t.rb); t.g.removeFromParent(); return true; }
  clear() { for (const t of [...this.list]) this.remove(t); }

  // ---------------- by hand
  /** The nearest one that can be lifted, for game/carry.ts: a stand-in of about the same weight sets how it slows you and how far it flies. */
  pick(p: THREE.Vector3) {
    let b: Thing | null = null, bd = 1.1; for (const t of this.list) { const q = t.rb.translation(); if (t.ramp || t.held || t.s.m > 250 || Math.abs(q.y - p.y - .8) > 1.1 + t.size.y / 2) continue; const d = Math.hypot(q.x - p.x, q.z - p.z) - Math.max(t.size.x, t.size.z) / 2; if (d < bd) { bd = d; b = t; } }
    if (!b) return null; const t = b, m = t.s.m, k = m < 20 ? 'aframe' as const : m < 50 ? 'bin' as const : m < 75 ? 'recycle' as const : m < 100 ? 'block' as const : 'picnic' as const, out = () => { t.held = false; t.rb.setEnabled(true); };
    return { label: t.s.n.toLowerCase(), take: () => { t.held = true; t.rb.setEnabled(false); return { k, g: t.g, size: t.size, mid: new V(), free: () => { out(); }, /** Thrown or put down: it is a loose body again, with its own shape. */ toss: (at: THREE.Vector3, v: THREE.Vector3, yaw: number, set: boolean) => {
      out(); G.scene.add(t.g); Q.setFromAxisAngle(UP, yaw); if (set) { at.y += t.size.y / 2 + .05; const far = Math.max(t.size.x, t.size.z) / 2; at.x += Math.sin(yaw) * far; at.z += Math.cos(yaw) * far; } else at.y += t.size.y / 2; t.rb.setTranslation(at, true); t.rb.setRotation(Q, true); t.rb.setLinvel(v, true); t.rb.setAngvel(set ? { x: 0, y: 0, z: 0 } : { x: v.z * .3, y: .8, z: -v.x * .3 }, true); t.hit.clear(); t.was = 0; t.hush = .15; } }; } };
  }

  // ---------------- cars
  /** Slows the player's car for what it is about to run into this step. go is how far it will move along f, v its speed. Returns the share of its speed it keeps. */
  ram(me: Box, f: THREE.Vector3, go: number, v: number) {
    let k = 1; if (!this.list.length || Math.abs(v) < 1.5) return k; const s = Math.sign(v);
    for (const t of this.list) { if (t.ramp || t.held || t.bump > 0) continue; const q = t.rb.translation(), r = Math.min(t.size.x, t.size.z) / 2, u = t.rb.linvel(); if (q.y - t.size.y / 2 > me.y + 1.6 || q.y + t.size.y / 2 < me.y + .1 || (u.x * f.x + u.z * f.z) * s > Math.abs(v) - 1.5) continue;
      if (!inside({ ...me, x: me.x + f.x * go, z: me.z + f.z * go, l: me.l + r + .1, w: me.w + r }, q.x, q.z)) continue; k *= keep(t.s.m); t.bump = .35; if (t.s.m > 10) { G.snd.crash(clamp(Math.abs(v) / 30 + t.s.m / 900, .15, 1)); G.player.shake = Math.max(G.player.shake, Math.min(.4, Math.abs(v) * t.s.m / 9000)); } }
    return k;
  }
  /** A body in the shape of each moving car near a prop, driven at the car's own speed, so the physics does the shoving. */
  private pushers(dt: number) {
    for (const p of this.push.values()) p.on = false; const c = G.veh.cur;
    const at = (key: object, x: number, y: number, z: number, yaw: number, l: number, w: number, h: number) => {
      if (!this.list.some(t => !t.ramp && !t.held && Math.hypot(t.g.position.x - x, t.g.position.z - z) < l + 5 + t.size.x / 2)) return; Q.setFromAxisAngle(UP, yaw); const to = { x, y: y + .12 + h / 2, z }; let p = this.push.get(key);
      if (!p) { const rb = G.phys.createRigidBody(G.R.RigidBodyDesc.kinematicVelocityBased().setTranslation(to.x, to.y, to.z).setRotation(Q)); G.phys.createCollider(G.R.ColliderDesc.cuboid(w, h / 2, l).setFriction(.3).setCollisionGroups(grp(LOOSE, LOOSE)), rb); this.push.set(key, p = { rb, h, on: true }); }
      p.on = true; const o = p.rb.translation(), d = [to.x - o.x, to.y - o.y, to.z - o.z]; p.rb.setRotation(Q, true); if (Math.hypot(...d) > 6) { p.rb.setTranslation(to, true); p.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); } else p.rb.setLinvel({ x: d[0] / dt, y: d[1] / dt, z: d[2] / dt }, true);
    };
    if (this.list.length) { if (c?.kind === 'car') { const s = CARS[c.type]; at(c, c.pos.x, c.pos.y, c.pos.z, c.yaw, s.len / 2, s.w / 2, Math.max(.8, s.roof - .1)); } for (const q of G.veh.traffic) if (q.v > .2) { const s = CARS[q.type]; at(q, q.p.x, q.p.y, q.p.z, q.yaw, s.len / 2, s.w / 2, s.roof - .1); } for (const b of G.transit?.buses ?? []) at(b, b.p.x, b.p.y, b.p.z, b.yaw, 6.1, 1.3, 2.9); }
    for (const [k, p] of this.push) if (!p.on) { G.phys.removeRigidBody(p.rb); this.push.delete(k); }
  }

  update(dt: number) {
    this.pushers(dt); if (!this.list.length) return; const P = G.player, T = G.world.T, sea = G.world.meta.lake, solid = G.veh.cur?.kind !== 'car';
    for (const t of this.list) {
      t.hush -= dt; t.bump -= dt; if (t.held || t.ramp) continue; const rb = t.rb, x = rb.translation(), r = rb.rotation(); t.g.position.set(x.x, x.y, x.z); t.g.quaternion.set(r.x, r.y, r.z, r.w);
      const near = !!G.world.chunkOf(x.x, x.z)?.near; if (rb.isEnabled() !== near) rb.setEnabled(near); if (!near) continue; // no solid ground out there: it waits
      if (solid !== t.solid) { t.solid = solid; t.col.setCollisionGroups(grp(solid ? CG.PROP | LOOSE : LOOSE, ALL)); }
      const ty = T.at(x.x, x.z); if (x.y < ty - 2) { rb.setTranslation({ x: x.x, y: ty + t.size.y / 2 + .1, z: x.z }, true); rb.setLinvel({ x: 0, y: 0, z: 0 }, true); }
      if (rb.isSleeping()) { t.hit.clear(); continue; } const u = rb.linvel(), sp = Math.hypot(u.x, u.y, u.z), far = Math.hypot(x.x - P.p.x, x.z - P.p.z);
      if (ty < sea - .2) { const h = Math.min(t.size.x, t.size.y, t.size.z), under = clamp((sea - x.y + h / 2) / h, 0, 1); if (under > 0) { const k = 1 - damp(1.8, dt) * under, w = rb.angvel(); rb.setLinvel({ x: u.x * k, y: u.y * k + 9.81 * dt * under * lift(t.s, t.size), z: u.z * k }, true); rb.setAngvel({ x: w.x * k, y: w.y * k, z: w.z * k }, true); } }
      if (sp > 2.6 && t.s.m > 3) for (const n of G.crowd.list) if (n.on && !n.actor && !t.hit.has(n) && !G.rag.has(n) && Math.hypot(n.x - x.x, n.z - x.z) < .35 + Math.max(t.size.x, t.size.z) * .45 && x.y + t.size.y / 2 > n.y && x.y - t.size.y / 2 < n.y + 1.8) { t.hit.add(n); G.rag.hit(n, new V(u.x * .55, 2, u.z * .55), true); }
      if (t.was - sp > 1.8 && t.hush <= 0 && far < 60) { t.hush = .25; const k = clamp((t.was - sp) / 12, .08, .8) * (1 - far / 60); if (t.s.m < 20) G.snd.foot('land', k); else G.snd.crash(k * clamp(t.s.m / 80, .3, 1)); } t.was = sp;
    }
  }
}
export const props = new Props();
