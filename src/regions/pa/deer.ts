/** Black-tailed deer along the road to Hurricane Ridge. Small groups graze on the slopes beside the road and bolt when someone comes close,
 * and now and then, while someone drives the road, one sprints across it ahead of them. The deer are scenery: they have no collider, so they
 * never stop a car, and one that is about to be run into leaps clear. They only appear outside the town, near the ridge road in roads_wide.json
 * (the part tools/make_ridge.py wrote, from its "ridge" marker on), and only in Port Angeles. One skin is made from capsules (npc/blob.ts)
 * and shared by a small pool of deer that are reused as the player moves. */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { REGION } from '../../core/region';
import { blob, rig, type BoneDef, type Part, type Skin } from '../../npc/blob';

const mixTo = (a: number, b: number, r: number, dt: number) => a + (b - a) * (1 - Math.exp(-r * dt));
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** The town ends about here (z grows to the south, up the hill); deer stay beyond it. */
const TOWN_Z = 2700;
/** Deer kept at once, groups grazing at once, how far from the player a group appears and is let go. */
const POOL = 9, GROUPS = 3, NEAR = 110, FAR = 230, DROP = 300;

/* ---------- the body: a buck or doe about 0.95 m at the shoulder, front is +z ---------- */
let skin: Skin | undefined;
export function deerSkin(): Skin {
  if (skin) return skin;
  const C = '#7d6249', D = '#5e4836', B = '#cbb79c', W = '#ece4d6', K = '#1d1612', P: Part[] = [], y = .9;
  P.push({ a: [0, y, -.45], b: [0, y + .02, .3], r: .19, r2: .21, bone: 'body', c: C, f: [.82, 1, 1], k: .08 }, { a: [0, y - .05, .36], r: .19, bone: 'body', c: C, f: [.85, 1, 1], k: .07 }, { a: [0, y, -.52], r: .2, bone: 'body', c: C, f: [.88, 1, 1], k: .07 }, { a: [0, y - .13, -.25], b: [0, y - .14, .3], r: .1, bone: 'body', c: B, k: .08 });
  P.push({ a: [0, y + .06, .42], b: [0, y + .36, .66], r: .1, r2: .07, bone: 'neck', c: C, f: [.85, 1, 1], k: .06 }, { a: [0, y + .02, .5], b: [0, y + .28, .7], r: .055, bone: 'neck', c: W, k: .05 });
  P.push({ a: [0, y + .45, .7], r: .085, bone: 'head', c: C, f: [.9, .92, 1.1], k: .04 }, { a: [0, y + .42, .76], b: [0, y + .36, .9], r: .06, r2: .036, bone: 'head', c: D, k: .04 }, { a: [0, y + .355, .93], r: .028, bone: 'head', c: K, k: .015 });
  for (const s of [1, -1]) P.push({ a: [s * .055, y + .52, .68], b: [s * .17, y + .6, .64], r: .045, r2: .022, bone: s > 0 ? 'earL' : 'earR', c: D, f: [1, 1, .42], k: .02 });
  const LG: [string, number, number][] = [['FL', .1, .3], ['FR', -.1, .3], ['HL', .11, -.5], ['HR', -.11, -.5]];
  for (const [n, x, z] of LG) { const h = n[0] === 'H'; P.push({ a: [x, y - .08, z], b: [x, .46, z + (h ? -.06 : 0)], r: h ? .1 : .065, r2: .042, bone: 'up' + n, c: C, k: .05 }, { a: [x, .46, z + (h ? -.06 : 0)], b: [x, .05, z], r: .03, r2: .025, bone: 'lo' + n, c: D, k: .02 }, { a: [x, .03, z + .02], r: .032, bone: 'lo' + n, c: K, f: [1, .9, 1.3], k: .01 }); }
  P.push({ a: [0, y + .06, -.7], b: [0, y - .1, -.8], r: .055, r2: .04, bone: 'tail', c: K, f: [1.1, 1, .8], k: .03 });
  const bones: BoneDef[] = [{ n: 'body', p: [0, y, -.45] }, { n: 'neck', p: [0, y + .05, .42], up: 'body' }, { n: 'head', p: [0, y + .38, .66], up: 'neck' }, { n: 'earL', p: [.055, y + .52, .68], up: 'head' }, { n: 'earR', p: [-.055, y + .52, .68], up: 'head' }, { n: 'tail', p: [0, y + .06, -.68], up: 'body' }];
  for (const [n, x, z] of LG) bones.push({ n: 'up' + n, p: [x, y - .08, z], up: 'body' }, { n: 'lo' + n, p: [x, .46, z + (n[0] === 'H' ? -.06 : 0)], up: 'up' + n });
  /* a white rump patch and the white underside of the black tail */
  const white = new THREE.Color(W); return skin = blob(P, bones, .026, (p, n, c) => { if (p.z < -.64 && (p.y < y + .02 || n.y < -.2)) c.lerp(white, .85); });
}
/** A buck's small forked antlers, on the head bone. */
function antlers() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#d6c6a4', roughness: .7 }), beam = new THREE.CylinderGeometry(.012, .018, .3, 6), tine = new THREE.CylinderGeometry(.008, .013, .14, 5);
  for (const s of [1, -1]) { const b = new THREE.Mesh(beam, m); b.position.set(s * .1, .2, .04); b.rotation.set(.35, 0, -s * .45); const t = new THREE.Mesh(tine, m); t.position.set(s * .13, .26, .12); t.rotation.set(.9, 0, -s * .2); const u = new THREE.Mesh(tine, m); u.position.set(s * .18, .32, .02); u.rotation.set(-.2, 0, -s * .3); g.add(b, t, u); }
  return g;
}

type Mode = 'graze' | 'walk' | 'flee' | 'cross';
class Deer {
  root = new THREE.Group(); x = 0; z = 0; yaw = 0; speed = 0; mode: Mode = 'graze'; live = false; group = -1; private B: Record<string, THREE.Bone>; private horns: THREE.Group;
  private v = 0; private ph = Math.random() * 9; private t = Math.random() * 9; private head = 1; private alert = 0; private next = 0; private goal = { x: 0, z: 0 }; private until = 0; private flag = 0; private air = 0;
  constructor(m: THREE.Material) { const { mesh, B } = rig(deerSkin(), m); this.B = B; this.root.add(mesh); this.horns = antlers(); B.head.add(this.horns); this.root.rotation.order = 'YXZ'; this.root.visible = false; }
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
    const p = this.ph, sw = (.28 + run * .62) * go, leg = (n: string, o: number) => { B['up' + n].rotation.x = Math.sin(p + o) * sw; B['lo' + n].rotation.x = Math.max(0, Math.cos(p + o)) * sw * (n[0] === 'F' ? 1.5 : 1.1); };
    leg('FL', 0); leg('FR', lope ? .35 : Math.PI); leg('HL', Math.PI); leg('HR', lope ? Math.PI + .35 : 0);
    B.body.position.y = .9 + Math.abs(Math.sin(p)) * .07 * run * go; B.body.rotation.x = Math.sin(p) * .09 * lope * go;
    const graze = this.mode === 'graze' && this.alert <= 0; if (this.mode === 'graze' && Math.random() < dt * .25) this.alert = rnd(1.5, 4); this.alert -= dt;
    this.head = mixTo(this.head, graze ? 1 : 0, 2.5, dt); const look = Math.sin(this.t * .6) * (1 - go) * (1 - this.head);
    B.neck.rotation.x = this.head * 1.25 - run * .2; B.head.rotation.set(this.head * .35 + run * .1, look * .7, 0);
    const tw = Math.max(0, Math.sin(this.t * 2.1) * 10 - 9.3); B.earL.rotation.set(-.3 * run, 0, -tw * .5 - (1 - this.head) * .1); B.earR.rotation.set(-.3 * run, 0, tw * .4 + (1 - this.head) * .1);
    this.flag = mixTo(this.flag, this.mode === 'flee' || this.mode === 'cross' ? 1 : 0, 6, dt); B.tail.rotation.x = this.flag * 1.6 + Math.sin(this.t * 3) * .08;
  }
}

/** The ridge road as one list of points, with how far along each one is. */
interface Road { x: Float32Array; z: Float32Array; s: Float32Array }
class Herd {
  private deer: Deer[] = []; private roads: Road[] = []; private ready = false; private asked = false; private t = 0; private crossT = rnd(25, 50); private groups = 0; private m?: THREE.Material;
  private async load() {
    const w = await (await fetch(REGION.data + 'roads_wide.json')).json() as { e: [number, number, number[], ...unknown[]][]; ridge?: { e: number } };
    if (!w.ridge) return;
    for (const e of w.e.slice(w.ridge.e)) { const p = e[2], n = p.length / 2; if (n < 20) continue; const r: Road = { x: new Float32Array(n), z: new Float32Array(n), s: new Float32Array(n) }; for (let i = 0; i < n; i++) { r.x[i] = p[i * 2]; r.z[i] = p[i * 2 + 1]; r.s[i] = i ? r.s[i - 1] + Math.hypot(r.x[i] - r.x[i - 1], r.z[i] - r.z[i - 1]) : 0; } this.roads.push(r); }
    this.m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }); for (let i = 0; i < POOL; i++) { const d = new Deer(this.m); G.scene.add(d.root); this.deer.push(d); }
    this.ready = true;
  }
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
