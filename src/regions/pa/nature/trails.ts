/** Hiking. Every hike has a sign at its trailhead and a row of low posts. Walk past all the posts, in either direction and in as many visits as it takes, and the hike
 *  is done. Posts still to pass wear orange caps, the others green ones. Only walking counts. Kept in stats: ng:t: + id (times done) and ng:b: + id (posts passed, as bits). */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import { miles } from '../../../ui/dom';
import type { Mark } from '../town';
import { HIKES, along, type Hike } from './ground';
import { fresh, log, put, st, walking, whole } from './log';
import type { Board } from './signs';

/** Posts on a hike: at most 30, so that they fit in one number, and never closer than 45 m. */
export const posts = (h: Hike) => Math.max(5, Math.min(30, Math.round(h.len / 45) + 1));
/** How near counts as passing one. */ export const PASS = 13;
export interface Post { h: Hike; i: number; x: number; z: number; /** Where it stands, beside the path. */ sx: number; sz: number }
export const POSTS: Post[] = HIKES.flatMap(h => { const n = posts(h); return Array.from({ length: n }, (_, i) => { const q = along(h.p, h.len * i / (n - 1)); return { h, i, x: q.x, z: q.z, sx: q.x - q.uz * 1.5, sz: q.z + q.ux * 1.5 }; }); });
const count = (b: number) => { let n = 0; for (; b; b &= b - 1) n++; return n; };
export const times = (h: Hike) => st('t:' + h.id), part = (h: Hike) => count(st('b:' + h.id)) / posts(h);
/** What finishing pays the first time; later days pay a quarter of it. */
export const pay = (h: Hike) => Math.round((40 + h.len * (h.hard === 'Hard' ? .09 : .05)) / 5) * 5;
export const ALL = 500;

const NEW = new THREE.Color('#e8772e'), DONE = new THREE.Color('#4f9a58'), M = new THREE.Matrix4(), SEEN = 260, N = 40;
class Trails {
  private post?: THREE.InstancedMesh; private cap?: THREE.InstancedMesh; private t = 0; private met = new Set<string>();
  private make() { const mk = (g: THREE.BufferGeometry, m: THREE.Material) => { const i = new THREE.InstancedMesh(g, m, N); i.frustumCulled = false; i.castShadow = i.receiveShadow = true; i.count = 0; G.scene.add(i); return i; }; this.post = mk(new THREE.BoxGeometry(.13, 1.3, .13).translate(0, .25, 0), new THREE.MeshStandardMaterial({ color: '#6a5138', roughness: .95 })); this.cap = mk(new THREE.BoxGeometry(.145, .15, .145).translate(0, .83, 0), new THREE.MeshStandardMaterial({ roughness: .6 })); this.cap.setColorAt(0, NEW); }
  update(dt: number) {
    if ((this.t -= dt) > 0) return; this.t = .25; if (!this.post) this.make(); const p = G.player.p, on = walking(); let n = 0;
    for (const q of POSTS) {
      const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > SEEN) continue; const k = 'b:' + q.h.id, bit = 1 << q.i; if (on && d < PASS && Math.abs(G.world.T.at(q.x, q.z) - p.y) < 6 && !(st(k) & bit)) this.pass(q, k, bit);
      if (n < N) { this.post!.setMatrixAt(n, M.makeTranslation(q.sx, G.world.T.at(q.sx, q.sz), q.sz)); this.cap!.setMatrixAt(n, M); this.cap!.setColorAt(n, st(k) & bit ? DONE : NEW); n++; }
    }
    for (const i of [this.post!, this.cap!]) { i.count = n; i.visible = n > 0; i.instanceMatrix.needsUpdate = true; } this.cap!.instanceColor!.needsUpdate = true;
  }
  private pass(q: Post, k: string, bit: number) {
    const h = q.h, was = part(h); put(k, st(k) | bit); const now = part(h);
    if (now >= 1) { this.finish(h); return; }
    if (!this.met.has(h.id) && (q.i === 0 || q.i === posts(h) - 1)) { this.met.add(h.id); G.ui.toast(`${miles(h.len)}, ${h.hard.toLowerCase()}. ${was ? 'You have walked part of it already. ' : ''}Follow the posts.`, 'note', h.n); }
    else if (was < .5 && now >= .5) G.ui.toast(`Halfway along the ${h.n}.`, 'note');
  }
  private finish(h: Hike) { const n = times(h); put('t:' + h.id, n + 1); put('b:' + h.id, 0); this.met.delete(h.id); const paid = fresh('t:' + h.id), cash = !n ? pay(h) : paid ? Math.round(pay(h) / 4) : 0; log(h.n, n ? `Walked it end to end again: ${n + 1} times now.` : `${h.t}\nYou walked all ${miles(h.len)} of it.`, cash, !n ? 40 : paid ? 10 : 0, true); whole('hikes', HIKES.every(times), 'Every hike', ALL); }
  marks(): Mark[] { return HIKES.map(h => ({ x: h.p[0], z: h.p[1], n: h.n, done: !!times(h), c: '#8fd08a' })); }
  /** A sign beside each trailhead, facing whoever arrives. */
  boards(): Board[] { return HIKES.map(h => { const q = along(h.p, 3); return { x: q.x + q.uz * 2.6, z: q.z - q.ux * 2.6, yaw: Math.atan2(-q.ux, -q.uz), lines: [h.n, `${miles(h.len)} · ${h.hard}`], w: 1.7, h: .85, y: 1.45 }; }); }
}
export const trails = new Trails();
