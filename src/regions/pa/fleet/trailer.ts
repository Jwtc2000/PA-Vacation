/** The trailer of a log truck. It hangs on the tractor's hitch and its wheels follow: round a corner it cuts inside, a tractor that is knocked sideways folds against it, and backing up
 *  with the wheel turned jackknifes it, as far as the cab allows. Every log truck has one: in traffic, parked, driven by the player or by somebody else.
 *  The trailer is drawn and worked out here on each screen from where its tractor is, so nothing about it goes over the network. Other cars stop behind it and run into it;
 *  the trailer of the truck the player drives does not yet push anything aside itself. vehicles.ts calls update() and asks for boxes() and tails(). */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G, angDiff, clamp, damp, lerp } from '../../../core/ctx';
import { CG, grp } from '../../../world/world';
import type { Box } from '../../../vehicles/hit';
import { under } from '../decks';
import { LOG, TRAIL, logTrailer } from './logtruck';

/** Where a trailer's wheels are, which way it points, and the ground under them. */
export interface Tow { x: number; z: number; yaw: number; y: number; /** The hitch. */ hx: number; hy: number; hz: number; roll: number; /** When it was last pulled. */ t: number; col?: RAPIER.Collider }
/** How far a trailer can fold against its tractor, in radians. */ export const FOLD = 1.45;
const TYPE = 'logtruck', NEAR = 6, FAR = 24;
export const hitch = (x: number, z: number, yaw: number): [number, number] => [x + Math.sin(yaw) * LOG.hitch, z + Math.cos(yaw) * LOG.hitch];
/** A trailer straight behind a tractor. */
export function behind(x: number, y: number, z: number, yaw: number): Tow { const [hx, hz] = hitch(x, z, yaw); return { x: hx - Math.sin(yaw) * TRAIL.base, z: hz - Math.cos(yaw) * TRAIL.base, yaw, y, hx, hy: y, hz, roll: 0, t: 0 }; }
/** The tractor has moved: the trailer's wheels roll towards the hitch and never slide sideways. Returns how far they rolled. */
export function pull(t: Tow, x: number, z: number, yaw: number) {
  const [hx, hz] = hitch(x, z, yaw), dx = hx - t.x, dz = hz - t.z, a = yaw + clamp(angDiff(yaw, Math.hypot(dx, dz) > 1e-4 ? Math.atan2(dx, dz) : t.yaw), -FOLD, FOLD), nx = hx - Math.sin(a) * TRAIL.base, nz = hz - Math.cos(a) * TRAIL.base, moved = (nx - t.x) * Math.sin(a) + (nz - t.z) * Math.cos(a);
  t.x = nx; t.z = nz; t.yaw = a; t.hx = hx; t.hz = hz; return moved;
}
/** The middle of a trailer, for drawing it and running into it. */
export const middle = (t: Tow) => ({ x: t.hx - Math.sin(t.yaw) * TRAIL.pin, y: t.hy + (t.y - t.hy) * TRAIL.pin / TRAIL.base, z: t.hz - Math.cos(t.yaw) * TRAIL.pin });

interface Parked { x: number; y: number; z: number; rot: number; gone?: boolean }
export class Trailers {
  private of = new WeakMap<object, Tow>(); private live: { k: object; t: Tow; mine: boolean }[] = []; private solid = new Set<Tow>(); private mesh?: THREE.InstancedMesh[]; private stood: Parked[] = []; private tick = 0; private had = false; private M = new THREE.Matrix4();
  private rig(k: object, x: number, y: number, z: number, yaw: number, dt: number, mine = false) {
    let t = this.of.get(k); if (!t) { t = this.adopt(k, x, z, yaw) ?? behind(x, y, z, yaw); this.of.set(k, t); } t.roll += pull(t, x, z, yaw) / LOG.r; t.hy = y; t.y = lerp(t.y, under(t.x, t.z, y), damp(12, dt)); t.t = G.t; this.live.push({ k, t, mine });
  }
  /** A truck that is new here may be one that was here a moment ago under another name: taken out of traffic, parked, or driven off again. Its trailer stays as it was. */
  private adopt(k: object, x: number, z: number, yaw: number) { const [hx, hz] = hitch(x, z, yaw), q = this.live.find(q => q.k !== k && Math.hypot(q.t.hx - hx, q.t.hz - hz) < 2.5 && Math.abs(angDiff(yaw, q.t.yaw)) <= FOLD + .1); if (!q) return undefined; this.of.delete(q.k); return q.t; }
  update(dt: number) {
    const V = G.veh, now: typeof this.live = [], add = (k: object, x: number, y: number, z: number, yaw: number, mine = false) => { this.rig(k, x, y, z, yaw, dt, mine); now.push(this.live.pop()!); }; // this.live stays last frame's until the end: adopt() looks there
    const r = V.cur; if (r?.kind === 'car' && r.type === TYPE) { if (!this.of.has(r)) { r.camD = Math.max(r.camD, 15); r.camH = Math.max(r.camH, 3.4); } add(r, r.pos.x, r.group.position.y, r.pos.z, r.yaw, true); } const has = now.length > 0; if (has !== this.had) this.tick = 0; /* just parked: its trailer goes to the parked truck at once */ this.had = has;
    for (const c of V.traffic) if (c.type === TYPE) add(c, c.p.x, c.p.y, c.p.z, c.yaw);
    if ((this.tick -= dt) < 0) { this.tick = .5; this.stood = V.parkedOf(TYPE); } for (const p of this.stood) { if (!p.gone) add(p, p.x, p.y, p.z, p.rot); else { const t = this.of.get(p); if (t && G.t - t.t < 3) now.push({ k: p, t, mine: false }); } } // one that was knocked loose slides for a moment without its tractor
    for (const o of G.others?.map.values() ?? []) { const c = o.car; if (c?.type === TYPE && o.seen) add(o, c.g.position.x, c.g.position.y, c.g.position.z, c.g.rotation.y); }
    this.live = now; this.walls(); this.draw();
  }
  /** Something to walk into and stand on, near the player. */
  private walls() {
    const P = G.player.p, seen = new Set<Tow>(); for (const { t, mine } of this.live) { const m = middle(t); if (mine || Math.hypot(m.x - P.x, m.z - P.z) > 45) continue; seen.add(t); t.col ??= G.phys.createCollider(G.R.ColliderDesc.cuboid(TRAIL.w, 1.4, TRAIL.half).setCollisionGroups(grp(CG.CAR, CG.CHAR | CG.CAR))); t.col.setTranslation({ x: m.x, y: m.y + 1.7, z: m.z }); t.col.setRotation({ x: 0, y: Math.sin(t.yaw / 2), z: 0, w: Math.cos(t.yaw / 2) }); this.solid.add(t); }
    for (const t of this.solid) if (!seen.has(t)) { if (t.col) G.phys.removeCollider(t.col, false); t.col = undefined; this.solid.delete(t); }
  }
  private draw() {
    if (!this.live.length && !this.mesh) return; this.mesh ??= (b => [b.g, b.lod ?? b.g].map((g, i) => { const q = g.clone(), n = i ? FAR : NEAR; q.setAttribute('aRoll', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); q.setAttribute('aSteer', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); const m = new THREE.InstancedMesh(q, b.roll, n); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.scene.add(m); return m; }))(logTrailer());
    const n = [0, 0], cam = G.cam.position, q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    for (const { t } of this.live) { const m = middle(t), far = Math.hypot(m.x - cam.x, m.z - cam.z) > 45 || n[0] >= NEAR ? 1 : 0, me = this.mesh[far], i = n[far]; if (i >= (far ? FAR : NEAR)) continue; n[far]++; q.setFromEuler(e.set(Math.atan2(t.y - t.hy, TRAIL.base), t.yaw, 0, 'YXZ')); this.M.compose(p.set(m.x, m.y, m.z), q, s); me.setMatrixAt(i, this.M); (me.geometry.attributes.aRoll.array as Float32Array)[i] = t.roll % 6.28318; }
    this.mesh.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; if (n[i]) m.instanceMatrix.needsUpdate = m.geometry.attributes.aRoll.needsUpdate = true; });
  }
  /** The trailers near a point, as boxes other cars run into. Not the one behind `skip`, and not the player's own, which its tractor would hit. */
  boxes(x: number, z: number, r: number, skip?: object): Box[] { const o: Box[] = []; for (const { k, t, mine } of this.live) { if (mine || k === skip) continue; const m = middle(t); if (Math.abs(m.x - x) < r + TRAIL.half && Math.abs(m.z - z) < r + TRAIL.half) o.push({ x: m.x, y: t.hy, z: m.z, yaw: t.yaw, l: TRAIL.half, w: TRAIL.w }); } return o; }
  /** Spots along every trailer for traffic to stop behind, with the room to leave to each. Not its own. */
  tails(skip?: object) { const o: { x: number; z: number; pad: number }[] = []; for (const { k, t } of this.live) { if (k === skip) continue; const m = middle(t), s = Math.sin(t.yaw), c = Math.cos(t.yaw); for (const d of [-2.8, 0, 2.8]) o.push({ x: m.x + s * d, z: m.z + c * d, pad: TRAIL.half - Math.abs(d) + .6 }); } return o; }
  /** How far the trailer of a truck is folded against it, for the tests and the curious. */
  fold(k: object, yaw: number) { const t = this.of.get(k); return t ? angDiff(yaw, t.yaw) : 0; }
}
export const trailers = new Trailers();
