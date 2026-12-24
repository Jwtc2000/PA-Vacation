/** Black-tailed deer along the road to Hurricane Ridge. Small groups graze on the slopes beside the road and bolt when someone comes close,
 * and now and then, while someone drives the road, one sprints across it ahead of them. The deer are scenery: they have no collider, so they
 * never stop a car, and one that is about to be run into leaps clear. They only appear outside the town, near the ridge road in roads_wide.json
 * (the part tools/make_ridge.py wrote, from its "ridge" marker on), and only in Port Angeles. One model
 * (tools/pa/make_wildlife.mjs) is shared by a small pool of deer that are reused as the player moves; a doe is the buck without its antlers. */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { REGION } from '../../core/region';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { gltf } from '../../core/assets';

const mixTo = (a: number, b: number, r: number, dt: number) => a + (b - a) * (1 - Math.exp(-r * dt));
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** The town ends about here (z grows to the south, up the hill); deer stay beyond it. */
const TOWN_Z = 2700;
/** Deer kept at once, groups grazing at once, how far from the player a group appears and is let go. */
const POOL = 9, GROUPS = 3, NEAR = 110, FAR = 230, DROP = 300;

type Mode = 'graze' | 'walk' | 'flee' | 'cross';
class Deer {
  root = new THREE.Group(); x = 0; z = 0; yaw = 0; speed = 0; mode: Mode = 'graze'; live = false; group = -1; private B: Record<string, THREE.Bone>; private horns: THREE.Object3D;
  private v = 0; private ph = Math.random() * 9; private t = Math.random() * 9; private head = 1; private alert = 0; private next = 0; private goal = { x: 0, z: 0 }; private until = 0; private flag = 0; private air = 0;
  constructor(model: THREE.Object3D) { const m = clone(model); this.B = {}; m.traverse(o => { if ((o as THREE.Bone).isBone) this.B[o.name] = o as THREE.Bone; if ((o as THREE.Mesh).isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); this.root.add(m); this.horns = m.getObjectByName('antlers')!; this.root.rotation.order = 'YXZ'; this.root.visible = false; }
  place(x: number, z: number, yaw: number, mode: Mode, group: number) { this.x = x; this.z = z; this.yaw = yaw; this.mode = mode; this.group = group; this.live = this.root.visible = true; this.v = this.speed = mode === 'cross' ? 11 : 0; this.horns.visible = Math.random() < .3; this.next = rnd(2, 6); this.alert = 0; this.flag = 0; this.air = 0; const s = rnd(.9, 1.08); this.root.scale.setScalar(s); this.root.position.set(x, G.world.T.at(x, z), z); this.root.rotation.y = yaw; }
  free() { this.live = this.root.visible = false; this.group = -1; }
  /** Bolt away from a point, for a few seconds. */
  flee(px: number, pz: number) { if (this.mode === 'flee') return; this.mode = 'flee'; this.yaw = Math.atan2(this.x - px, this.z - pz) + rnd(-.5, .5); this.until = rnd(4, 7); }
  /** Run across: from where it stands, to a point beyond the road. */
  cross(tx: number, tz: number) { this.mode = 'cross'; this.goal = { x: tx, z: tz }; this.yaw = Math.atan2(tx - this.x, tz - this.z); this.until = 9; }
  update(dt: number, px: number, pz: number, fast: number) {
    const T = G.world.T, d = Math.hypot(this.x - px, this.z - pz); this.t += dt; this.next -= dt;
    if ((this.mode === 'graze' || this.mode === 'walk') && (d < 24 || fast > 3 && d < 45)) this.flee(px, pz);
    if (this.mode === 'graze') { this.speed = 0; if (this.next < 0) { if (Math.random() < .35) { this.mode = 'walk'; this.yaw += rnd(-1.2, 1.2); this.next = rnd(2, 5); } else this.next = rnd(3, 8); } }
    else if (this.mode === 'walk') { this.speed = 1.1; if (this.next < 0) { this.mode = 'graze'; this.next = rnd(4, 9); } }
    else if (this.mode === 'flee') { this.speed = 11; this.until -= dt; this.yaw += Math.sin(this.t * 1.3) * .25 * dt; if (this.until < 0) { this.mode = 'walk'; this.next = rnd(1, 3); } }
    else { this.speed = 12; this.until -= dt; this.yaw = Math.atan2(this.goal.x - this.x, this.goal.z - this.z); if (Math.hypot(this.goal.x - this.x, this.goal.z - this.z) < 3 || this.until < 0) { this.mode = 'flee'; this.until = rnd(3, 5); } }
    /* about to be run into: one leap to the side */ if (fast > 3 && d < 5 && this.air <= 0) { this.air = .7; this.yaw += Math.random() < .5 ? 1.6 : -1.6; this.mode = 'flee'; this.until = 4; }
    this.v = mixTo(this.v, this.speed, this.mode === 'cross' ? 8 : 3.5, dt); this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt; this.air = Math.max(0, this.air - dt);
    const fy = T.at(this.x + Math.sin(this.yaw) * .6, this.z + Math.cos(this.yaw) * .6), by = T.at(this.x - Math.sin(this.yaw) * .6, this.z - Math.cos(this.yaw) * .6), hop = this.air > 0 ? Math.sin(this.air / .7 * Math.PI) * 1.1 : 0;
    this.root.position.set(this.x, (fy + by) / 2 + hop, this.z); this.root.rotation.set(-Math.atan2(fy - by, 1.2) * .8, this.yaw, 0); this.pose(dt);
  }
  /** Legs, neck and tail: a walk, a bounding run, and grazing with the head down. */
  private pose(dt: number) {
    const B = this.B, run = Math.min(1, this.v / 6), go = Math.min(1, this.v / .3), lope = run > .5 ? 1 : 0; this.ph += dt * (5.2 + Math.sqrt(this.v) * 1.6) * go;
    const p = this.ph, sw = (.28 + run * .62) * go, leg = (n: string, o: number) => { B['up' + n].rotation.x = Math.sin(p + o) * sw - B.body.rotation.x * (1 - lope); B['lo' + n].rotation.x = Math.max(0, Math.cos(p + o)) * sw * (n[0] === 'F' ? 1.5 : 1.1); };
    B.body.position.y = .9 + Math.abs(Math.sin(p)) * .07 * run * go; B.body.rotation.x = Math.sin(p) * .09 * lope * go + this.head * .16;
    leg('FL', 0); leg('FR', lope ? .35 : Math.PI); leg('HL', Math.PI); leg('HR', lope ? Math.PI + .35 : 0);
    const graze = this.mode === 'graze' && this.alert <= 0; if (this.mode === 'graze' && Math.random() < dt * .25) this.alert = rnd(1.5, 4); this.alert -= dt;
    this.head = mixTo(this.head, graze ? 1 : 0, 2.5, dt); const look = Math.sin(this.t * .6) * (1 - go) * (1 - this.head);
    B.neck.rotation.x = this.head * 1.75 + run * .15; B.head.rotation.set(this.head * -.15 - run * .1, look * .7, 0);
    const tw = Math.max(0, Math.sin(this.t * 2.1) * 10 - 9.3); B.earL.rotation.set(-.3 * run, 0, -tw * .5 - (1 - this.head) * .1); B.earR.rotation.set(-.3 * run, 0, tw * .4 + (1 - this.head) * .1);
    this.flag = mixTo(this.flag, this.mode === 'flee' || this.mode === 'cross' ? 1 : 0, 6, dt); B.tail.rotation.x = this.flag * 1.6 - 1.1 + Math.sin(this.t * 3) * .08;
  }
}

/** The ridge road as one list of points, with how far along each one is. */
interface Road { x: Float32Array; z: Float32Array; s: Float32Array }
class Herd {
  private deer: Deer[] = []; private roads: Road[] = []; private ready = false; private asked = false; private t = 0; private crossT = rnd(25, 50); private groups = 0;
  private async load() {
    const w = await (await fetch(REGION.data + 'roads_wide.json')).json() as { e: [number, number, number[], ...unknown[]][]; ridge?: { e: number } };
    if (!w.ridge) return;
    for (const e of w.e.slice(w.ridge.e)) { const p = e[2], n = p.length / 2; if (n < 20) continue; const r: Road = { x: new Float32Array(n), z: new Float32Array(n), s: new Float32Array(n) }; for (let i = 0; i < n; i++) { r.x[i] = p[i * 2]; r.z[i] = p[i * 2 + 1]; r.s[i] = i ? r.s[i - 1] + Math.hypot(r.x[i] - r.x[i - 1], r.z[i] - r.z[i - 1]) : 0; } this.roads.push(r); }
    const model = (await gltf.loadAsync('assets/models/pa/deer.glb')).scene; for (let i = 0; i < POOL; i++) { const d = new Deer(model); G.scene.add(d.root); this.deer.push(d); }
    this.ready = true;
  }
  /** Where they are, for the Field Guide's camera. */
  here() { return this.deer.filter(d => d.live).map(d => ({ x: d.x, y: d.root.position.y + .9, z: d.z })); }
  /** The nearest point of the ridge road: which road, the point's index, and the distance. */
  private near(x: number, z: number) { let best = { r: -1, i: 0, d: 1e9 }; this.roads.forEach((r, k) => { for (let i = 0; i < r.x.length; i += 2) { const d = Math.hypot(r.x[i] - x, r.z[i] - z); if (d < best.d) best = { r: k, i, d }; } }); return best; }
  /** A point along road r at s metres from its start, with the road's direction there. */
  private at(r: Road, s: number) { s = Math.max(0, Math.min(r.s[r.s.length - 1], s)); let i = 1; while (i < r.s.length - 1 && r.s[i] < s) i++; const k = (s - r.s[i - 1]) / Math.max(.01, r.s[i] - r.s[i - 1]), dx = r.x[i] - r.x[i - 1], dz = r.z[i] - r.z[i - 1], l = Math.hypot(dx, dz) || 1; return { x: r.x[i - 1] + dx * k, z: r.z[i - 1] + dz * k, tx: dx / l, tz: dz / l }; }
  private free() { return this.deer.find(d => !d.live); }
  update(dt: number) {
    if (REGION.id !== 'pa' || !G.playing) return; if (!this.asked) { this.asked = true; void this.load().catch(e => console.warn('deer', e)); } if (!this.ready) return;
    const P = G.player, px = P.p.x, pz = P.p.z, car = G.veh.cur, fast = car ? Math.abs(car.speed) : Math.hypot(P.v.x, P.v.z);
    for (const d of this.deer) if (d.live) { d.update(dt, px, pz, fast); if (Math.hypot(d.x - px, d.z - pz) > DROP) d.free(); }
    this.t -= dt; if (this.t > 0) return; this.t = 1;
    const here = this.near(px, pz); if (pz < TOWN_Z - 200 || here.d > 400) { this.crossT = Math.max(this.crossT, 10); return; }
    const r = this.roads[here.r], s0 = r.s[here.i];
    /* grazing groups beside the road, ahead of or behind the player */
    const groups = new Set(this.deer.filter(d => d.live && d.group >= 0).map(d => d.group)); if (groups.size < GROUPS && Math.random() < .5) {
      const s = s0 + (Math.random() < .65 ? 1 : -1) * rnd(NEAR, FAR), q = this.at(r, s), side = Math.random() < .5 ? 1 : -1, off = rnd(16, 60), cx = q.x - q.tz * side * off, cz = q.z + q.tx * side * off, g = ++this.groups, n = 1 + Math.floor(Math.random() * 3);
      if (cz > TOWN_Z) for (let k = 0; k < n; k++) this.free()?.place(cx + rnd(-6, 6), cz + rnd(-6, 6), rnd(0, Math.PI * 2), 'graze', g);
    }
    /* now and then, one runs across the road ahead of someone driving it */
    this.crossT -= 1; if (this.crossT <= 0 && fast > 6 && here.d < 20) {
      const d = this.free(), hx = car ? Math.sin(car.yaw) : P.v.x, hz = car ? Math.cos(car.yaw) : P.v.z, q0 = this.at(r, s0), dir = hx * q0.tx + hz * q0.tz >= 0 ? 1 : -1, q = this.at(r, s0 + dir * rnd(70, 105)), side = Math.random() < .5 ? 1 : -1;
      if (d && q.z > TOWN_Z) { d.place(q.x - q.tz * side * 26, q.z + q.tx * side * 26, 0, 'cross', -1); d.cross(q.x + q.tz * side * 30, q.z - q.tx * side * 30); this.crossT = rnd(40, 90); }
    }
  }
}
export const deer = new Herd();
