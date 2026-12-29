/** The demolition derby in the arena: seven tired cars, dents where they were hit, smoke, and a winner. It runs by itself when someone is about; the player can drive car 1. */
import * as THREE from 'three';
import { G, clamp } from '../../../core/ctx';
import { Dust } from '../../../mission/kit';
import { CARS as MODELS, rideMesh } from '../../../vehicles/models';
import { far } from '../events/common';
import { CARS, COUNT, LIMIT, line, placeOf, step, winner, type Wreck } from './derby';
import { ARENA } from './plan';

const KINDS = ['sedan', 'wagon', 'pickup', 'hatch', 'sedan2', 'compact', 'hatch2'], PAINT = ['#ff8a66', '#3f7fbf', '#e8c33a', '#5f9f4f', '#d9d9d2', '#8f5fb0', '#c43a32'];
export const NAMES = ['You', 'Rusty Gull', 'The Lawnmower', 'Aunt Verna', 'Spare Parts', 'Lil’ Dent', 'Old Reliable'];
interface Car { m: THREE.InstancedMesh; g: THREE.Group; from: Float32Array; pos: THREE.BufferAttribute; size: THREE.Vector3; roll: number; puff: number }
export class Derby {
  L: Wreck[] = line(); /** Seconds since the start signal; under 0 the count. */ t = -COUNT; over = 0; place = 0; group = new THREE.Group(); private cars: Car[] = []; private smoke = new Dust(260, false); private dirt = new Dust(260, false); private mine = false; private vroom = 0; onWin?: (i: number) => void; onBang?: (v: number, me: boolean) => void;
  constructor() {
    KINDS.forEach((k, i) => { const b = (MODELS[k] ?? MODELS.sedan).b, m = rideMesh(b, PAINT[i]), g = new THREE.Group(), p = m.geometry.attributes.position, from = new Float32Array(p.count * 3); for (let j = 0; j < p.count; j++) { from[j * 3] = p.getX(j); from[j * 3 + 1] = p.getY(j); from[j * 3 + 2] = p.getZ(j); } const pos = new THREE.BufferAttribute(from.slice(), 3); m.geometry.setAttribute('position', pos); const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#f7efdc'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = '#1d1e1f'; x.font = '900 96px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62), new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .8 })); q.position.set(s * (b.size.x / 2 - .02 - (k === 'pickup' ? 0 : .02)), b.size.y * .42, -.15); q.rotation.y = s * Math.PI / 2; g.add(q); } g.add(m); this.group.add(g); this.cars.push({ m, g, from, pos, size: b.size, roll: 0, puff: 0 }); });
    G.scene.add(this.group);
  }
  /** Beaten back into shape, in a ring, waiting for the signal. */
  reset(mine = false) { this.L = line(CARS); this.t = -COUNT; this.over = 0; this.place = 0; this.mine = mine; for (const c of this.cars) { (c.pos.array as Float32Array).set(c.from); c.pos.needsUpdate = true; } }
  /** Pushes the bodywork in round the place that was hit. */
  private dent(i: number, x: number, z: number, v: number) {
    const w = this.L[i], c = this.cars[i], dx = x - w.x, dz = z - w.z, s = Math.sin(w.yaw), q = Math.cos(w.yaw); let lx = q * dx - s * dz, lz = s * dx + q * dz; const k = Math.min(c.size.x / 2 / (Math.abs(lx) + .01), c.size.z / 2 / (Math.abs(lz) + .01)); lx *= k; lz *= k; const D = Math.min(.3, v * .03), R = 1.05, a = c.pos.array as Float32Array, y0 = c.size.y * .4;
    for (let j = 0; j < a.length; j += 3) { const ex = a[j] - lx, ey = (a[j + 1] - y0) * .8, ez = a[j + 2] - lz, d2 = ex * ex + ey * ey + ez * ez; if (d2 > R * R || a[j + 1] < .12) continue; const f = 1 - Math.sqrt(d2) / R, n = Math.sin(a[j] * 9 + a[j + 1] * 13) * Math.sin(a[j + 2] * 11) * .5 + .8, L = Math.hypot(lx, lz) || 1, most = .5 - Math.hypot(a[j] - c.from[j], a[j + 2] - c.from[j + 2]); if (most <= 0) continue; const p = Math.min(most, D * f * n); a[j] -= lx / L * p; a[j + 2] -= lz / L * p; a[j + 1] += Math.sin(a[j] * 7 + a[j + 2] * 5) * p * .25; } c.pos.needsUpdate = true;
  }
  update(dt: number, drive: { x: number; y: number } | null) {
    const T = G.world.T, d = far(ARENA.x, ARENA.z), /* it fades out before the midway */ loud = clamp(1.25 - d / 72, 0, 1) ** 1.5, was = this.t; this.t += dt; if (d < 90) for (let i = 1; i <= 3; i++) if (was < -i && this.t >= -i) G.snd.event('roy_ping', .5, 1); if (was < 0 && this.t >= 0 && d < 120) { G.snd.event('horn', .6, .8); G.snd.event('crowd_cheer', clamp(1 - d / 130, .1, .7)); }
    if (this.t > 0 && !this.over) {
      const n = Math.max(1, Math.ceil(dt / .025)); for (let i = 0; i < n; i++) for (const b of step(this.L, dt / n, this.mine ? drive ?? { x: 0, y: 0 } : null)) { const mine = this.mine && (!b.a || !b.b), vol = clamp(b.v / 11, .15, 1) * loud; if (vol > .02) { G.snd.event(b.v > 7 ? 'crash' : b.v > 4 ? 'bash_metal' : 'bash_clank', vol, .8 + Math.random() * .4); } if (b.b >= 0) { this.dent(b.a, b.x, b.z, b.v); this.dent(b.b, b.x, b.z, b.v); this.dirt.burst(b.x, T.at(b.x, b.z) + .5, b.z, Math.min(22, b.v * 2 | 0), 2.4, { s: .25, e: 1, T: .9, c: [.55, .46, .36], a: .5, g: 2, drag: 1.5 }, .8); } this.onBang?.(b.v, mine); }
      const w = winner(this.L); if (this.mine && !this.place && this.L[0].hp <= 0) this.place = Math.max(2, placeOf(this.L, 0)); if (w !== -1 || this.t > LIMIT) { this.over = .001; const best = w >= 0 ? w : this.L.reduce((b, c, i) => c.hp > this.L[b].hp || c.hp === this.L[b].hp && c.out < this.L[b].out ? i : b, 0); if (this.mine && !this.place) this.place = best === 0 ? 1 : placeOf(this.L, 0); this.onWin?.(best); }
    } else if (this.over) { this.over += dt; for (const c of this.L) { c.v *= Math.exp(-2 * dt); c.x += Math.sin(c.yaw) * c.v * dt; c.z += Math.cos(c.yaw) * c.v * dt; } }
    // the motors: a few low notes, louder close by
    if (this.t > 0 && !this.over && loud > .05 && (this.vroom -= dt) < 0) { this.vroom = .9 + Math.random() * 1.4; G.snd.event('skid', .16 * loud, .7 + Math.random() * .3); }
    this.L.forEach((c, i) => { const m = this.cars[i], e = m.size.z * .34, w = m.size.x * .4, s = Math.sin(c.yaw), q = Math.cos(c.yaw), h = (a: number, b: number) => T.at(c.x + s * a + q * b, c.z + q * a - s * b), y = (h(e, 0) + h(-e, 0)) / 2, sp = Math.hypot(c.v, c.sx, c.sz); m.g.position.set(c.x, y + (c.hp > 0 && this.t > -COUNT ? Math.sin(G.t * 31 + i) * .006 : -.05), c.z); m.g.rotation.set(Math.atan2(h(-e, 0) - h(e, 0), 2 * e), c.yaw, Math.atan2(h(0, w) - h(0, -w), 2 * w) + c.spin * .03, 'YXZ'); m.roll += c.v / .33 * dt; (m.m.geometry.attributes.aRoll.array as Float32Array)[0] = m.roll; m.m.geometry.attributes.aRoll.needsUpdate = true;
      if (d < 150 && (m.puff -= dt) < 0) { const hurt = 1 - c.hp; m.puff = hurt > .35 ? .1 + (1 - hurt) * .16 : .2; const fx = c.x + s * m.size.z * .36, fz = c.z + q * m.size.z * .36; if (hurt > .35) { const g = c.hp <= 0 ? .13 : .62 - hurt * .3; this.smoke.add({ x: fx, y: y + .95, z: fz, vx: (Math.random() - .5) * .4 + .3, vy: 1 + Math.random() * .7, vz: (Math.random() - .5) * .4, s: .35, e: 1.9 + hurt, T: 2.2, c: [g, g, g], a: .16 + hurt * .22, g: -.1, drag: .3 }); } if (sp > 2.5) this.dirt.add({ x: c.x - s * 1.5, y: y + .15, z: c.z - q * 1.5, vx: (Math.random() - .5), vy: .6, vz: (Math.random() - .5), s: .4, e: 1.7, T: 1.3, c: [.6, .51, .41], a: .3, g: .2, drag: 1 }); } });
    this.smoke.update(dt); this.dirt.update(dt);
  }
  /** Where the driver of car 1 sits, and the turn of the car. */
  seat() { const c = this.L[0], b = this.cars[0].size, s = Math.sin(c.yaw), q = Math.cos(c.yaw), a = .2, w = b.x * .2; return { x: c.x + s * a + q * w, y: this.cars[0].g.position.y - .22, z: c.z + q * a - s * w, yaw: c.yaw, v: c.v }; }
  hide() { this.group.visible = false; this.smoke.pts.visible = this.dirt.pts.visible = false; }
}
