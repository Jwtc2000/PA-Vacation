/** Little River Road and the roads that lead to it, for the town's list of things (town.ts): dust, riders, dirt bikes to borrow, signs, and the barricades where US 101 and Highway 112 leave the map. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G } from '../../../core/ctx';
import { CARS, WIRE } from '../../../vehicles/models';
import { CG, grp } from '../../../world/world';
import type { Thing } from '../town';
import { bends } from '../ridgesigns';
import { walk } from '../ridgeroad';
import { back, loadBack, onGravel, type Track } from './roads';
import { dust } from './dust';
import { dirtRiders } from './riders';
import { toMap } from './range';

export type SignKind = 'left' | 'right' | 'windy' | 'name' | 'gravel' | 'closed';
/** One sign beside the road, read by whoever drives towards yaw + 180 degrees: it faces the way yaw points. */
export interface Sign { k: SignKind; x: number; z: number; yaw: number }
/** Signs along the gravel: a name and a warning at both ends, and a curve warning before each run of tight bends, in both directions. */
export function trailSigns(t: Track): Sign[] {
  const out: Sign[] = [], put = (k: SignKind, s: number, d: 1 | -1) => { if (s < 8 || s > t.length - 8) return; const q = t.at(s), o = t.w / 2 + 1.15, x = q.x - q.dz * d * o, z = q.z + q.dx * d * o; if (out.some(p => Math.hypot(p.x - x, p.z - z) < 14)) return; out.push({ k, x, z, yaw: Math.atan2(-q.dx * d, -q.dz * d) }); };
  for (const d of [1, -1] as const) { const from = (m: number) => d > 0 ? m : t.length - m; put('name', from(16), d); put('gravel', from(46), d); }
  const l = walk(t.p, 6), L = l[l.length - 1].s, B = bends(l).filter(b => b.r < 45); for (const d of [1, -1] as const) { let quiet = 90; for (const b of d > 0 ? B : B.slice().reverse()) { const a = d > 0 ? b.a : L - b.b; if (a < quiet) continue; const more = B.filter(o => { const c = d > 0 ? o.a : L - o.b; return c > a && c < a + 260; }).length > 1; put(more ? 'windy' : b.t * d > 0 ? 'right' : 'left', d > 0 ? b.a - 45 : b.b + 45, d); quiet = a + (more ? 520 : 200); } }
  return out;
}
const CELL = 256, ORDER: SignKind[] = ['left', 'right', 'windy', 'name', 'gravel', 'closed'], SIZE: Record<SignKind, [number, number]> = { left: [.76, .76], right: [.76, .76], windy: [.76, .76], gravel: [.76, .76], name: [1.5, .42], closed: [1.4, .7] };
function sheet() {
  const c = document.createElement('canvas'); c.width = CELL * 4; c.height = CELL * 2; const x = c.getContext('2d')!; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#8b8f8c'; x.fillRect(0, 0, c.width, c.height); const N = CELL;
  ORDER.forEach((k, i) => { x.save(); x.translate(i % 4 * N, (i >> 2) * N); x.beginPath(); x.rect(0, 0, N, N); x.clip(); const F = (px: number) => { x.font = `700 ${px}px Overpass, "Arial Narrow", Arial, sans-serif`; };
    if (k === 'name') { x.fillStyle = '#0b6b3a'; x.fillRect(0, 0, N, N); x.strokeStyle = '#f4f4f0'; x.lineWidth = 7; x.strokeRect(8, 8, N - 16, N - 16); x.fillStyle = '#f4f4f0'; x.scale(.5, 1.55); F(78); x.fillText('Little River Rd', N, N / 3.05, 470); }
    else if (k === 'closed') { x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, N, N); x.strokeStyle = x.fillStyle = '#111'; x.lineWidth = 6; x.strokeRect(8, 8, N - 16, N - 16); x.scale(.55, 1); F(96); x.fillText('ROAD', N / 1.1, 80, 420); x.fillText('CLOSED', N / 1.1, 180, 420); }
    else { x.fillStyle = '#f5c518'; x.fillRect(0, 0, N, N); x.strokeStyle = x.fillStyle = '#111'; x.lineWidth = 5; x.strokeRect(9, 9, N - 18, N - 18); x.translate(N / 2, N / 2); x.rotate(Math.PI / 4); if (k === 'gravel') { F(46); x.fillText('GRAVEL', 0, -28, 220); x.fillText('ROAD', 0, 26, 220); } else { if (k === 'left') x.scale(-1, 1); x.lineWidth = 24; x.beginPath(); if (k === 'windy') { x.moveTo(-6, 100); x.bezierCurveTo(-58, 58, 50, 34, 14, -8); x.bezierCurveTo(-22, -38, 12, -54, 12, -64); } else { x.moveTo(-26, 92); x.lineTo(-26, 34); x.quadraticCurveTo(-26, -14, 20, -38); } x.stroke(); x.beginPath(); const P = k === 'windy' ? [[12, -112], [44, -60], [-20, -60]] : [[58, -58], [36, -4], [2, -64]]; for (const [a, b] of P) x.lineTo(a, b); x.fill(); } }
    x.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** Paint of the bikes that stand at the pull-offs: numbers in PAINT (vehicles/models.ts). */
const BIKES: [number, number, number, number][] = [[-7.6, 7.4, .5, 5], [-6.5, 7.8, .35, 4], [6.2, 8.6, -.5, 9]];
class Trail implements Thing {
  private lot = 0; private ready = false;
  async init() {
    await loadBack(); const t = back.gravel; if (!t) return; dust.init(); this.signs(trailSigns(t)); this.ready = true;
    if (new URLSearchParams(location.search).has('debug')) (window as unknown as { trail: object }).trail = { dust, dirtRiders, back, onGravel }; // for tests that play it
  }
  /** Every sign and barricade, as two meshes. */
  private signs(S: Sign[]) {
    const T = G.world.T, front: THREE.BufferGeometry[] = [], post: THREE.BufferGeometry[] = [], stripe: THREE.BufferGeometry[] = [], M = (x: number, y: number, z: number, yaw: number) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), add = (l: THREE.BufferGeometry[], g: THREE.BufferGeometry, m: THREE.Matrix4) => { l.push(g.toNonIndexed().applyMatrix4(m)); };
    const plate = (k: SignKind, m: THREE.Matrix4, y: number, off = .035) => { const [w, h] = SIZE[k], i = ORDER.indexOf(k), g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let j = 0; j < 4; j++) uv.setXY(j, (i % 4 + .01 + uv.getX(j) * .98) / 4, 1 - ((i >> 2) + 1 - .01 - uv.getY(j) * .98) / 2); const turn = h === w, b = new THREE.BoxGeometry(w, h, .008); for (const [q, z] of [[g, off], [b, off - .007]] as const) { if (turn) q.rotateZ(Math.PI / 4); q.translate(0, y, z); } add(front, g, m); add(post, b, m); };
    for (const s of S) { const m = M(s.x, T.at(s.x, s.z), s.z, s.yaw), y = s.k === 'name' ? 2.35 : 1.95; add(post, new THREE.BoxGeometry(.07, y + .5, .05).translate(0, (y + .5) / 2 - .3, 0), m); plate(s.k, m, y); }
    for (const b of back.info?.shut ?? []) { // three boards on stands, right across, with a gap for nothing
      const n = Math.max(3, Math.round((b.w + 3) / 2.6)), W = (b.w + 3) / n, f = [Math.sin(b.yaw), Math.cos(b.yaw)]; for (let i = 0; i < n; i++) { const u = (i + .5 - n / 2) * W, x = b.x - f[1] * u, z = b.z + f[0] * u, y = T.at(x, z), m = M(x, y, z, b.yaw + Math.PI); for (const h of [.5, .92, 1.34]) { const g = new THREE.BoxGeometry(W - .25, .2, .03).translate(0, h, 0), uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setX(j, uv.getX(j) * 5); add(stripe, g, m); } for (const e of [-1, 1]) { add(post, new THREE.BoxGeometry(.05, 1.5, .05).translate(e * (W / 2 - .3), .75, -.03), m); add(post, new THREE.BoxGeometry(.06, .06, 1.1).translate(e * (W / 2 - .3), .04, 0), m); }
        if (i === n >> 1) plate('closed', m, 1.62, .06); G.phys.createCollider(G.R.ColliderDesc.cuboid(W / 2, .8, .12).setTranslation(x, y + .8, z).setRotation({ x: 0, y: Math.sin(b.yaw / 2), z: 0, w: Math.cos(b.yaw / 2) }).setCollisionGroups(grp(CG.PROP, 0xffff))); }
    }
    const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d')!; x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#d2451c'; for (const o of [-32, 32]) { x.beginPath(); x.moveTo(o, 32); x.lineTo(o + 32, 0); x.lineTo(o + 64, 0); x.lineTo(o + 32, 32); x.fill(); } const st = new THREE.CanvasTexture(c); st.wrapS = THREE.RepeatWrapping; st.colorSpace = THREE.SRGBColorSpace;
    for (const [l, m] of [[front, new THREE.MeshStandardMaterial({ map: sheet(), roughness: .55 })], [post, new THREE.MeshStandardMaterial({ color: '#7f8683', roughness: .6, metalness: .3 })], [stripe, new THREE.MeshStandardMaterial({ map: st, roughness: .6 })]] as const) { if (!l.length) continue; const o = new THREE.Mesh(mergeGeometries(l)!, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; G.scene.add(o); }
  }
  /** Bikes stand at each pull-off for anyone to take. One that was ridden away is replaced once the player is well away from there. */
  private bikes() {
    const N = back.info?.spots ?? [], s = N[this.lot = (this.lot + 1) % N.length]; if (!s) return; const p = G.player.p, d = Math.hypot(s.x - p.x, s.z - p.z); if (d > 260) return; const list = G.veh.parkedOf('dirtbike'); BIKES.forEach(([u, v, turn, paint], i) => { const [x, z] = toMap(s, u, v); if (list.some(q => Math.hypot(q.x - x, q.z - z) < 1.6)) return; if (this.stood.has(this.lot + '.' + i) && d < 150) return; this.stood.add(this.lot + '.' + i); G.veh.park('dirtbike', paint, x, G.world.T.at(x, z), z, s.yaw + Math.PI + turn, `trail:${this.lot}.${i}`); });
  }
  private stood = new Set<string>(); private t = 0;
  update(dt: number) {
    if (!this.ready || dt <= 0) return; const r = G.veh.cur, P = G.player; dirtRiders.update(dt); if ((this.t -= dt) < 0) { this.t = .4; this.bikes(); }
    const raise = (who: unknown, type: string, x: number, y: number, z: number, yaw: number, v: number, side: number) => { const c = CARS[type], o = c.b.ax?.[1] ?? -c.len * .3, X = x + Math.sin(yaw) * o, Z = z + Math.cos(yaw) * o; if (onGravel(X, Z)) dust.behind(who, X, y, Z, yaw, type === 'dirtbike' ? .02 : c.w * .4, v, side, dt); };
    if (r?.kind === 'car' && P.ground) raise('me', r.type, r.pos.x, r.pos.y, r.pos.z, r.yaw, r.speed, G.veh.shove?.side ?? 0); for (const c of G.veh.traffic) if (Math.abs(c.p.x - P.p.x) < 130 && Math.abs(c.p.z - P.p.z) < 130) raise(c, c.type, c.p.x, c.p.y, c.p.z, c.yaw, c.v, 0);
    for (const [id, o] of G.others?.map ?? []) if (o.s?.mode === 'car' && o.dist < 130) raise(id, WIRE[o.s.car ?? 0] ?? 'hatch', o.x, o.y, o.z, o.yaw, o.sp, 0); dust.update();
  }
}
export const trail = new Trail();
