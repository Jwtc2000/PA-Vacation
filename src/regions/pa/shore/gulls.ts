/** Gulls along the Port Angeles waterfront: some wheel over the water, some stand on the marina's and City Pier's piles and on driftwood, and those lift off when
 *  someone walks up. Like the eagle they are scenery, each screen has its own, and by night they all sit. One model in two poses (tools/pa/make_crow.mjs),
 *  drawn in two calls however many there are. */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { layout, piles, RED, type XZ } from '../fleet/berths';
import { parts, shore } from './things';

/** Birds at once, how far from the player they find a place to stand, and how close is too close. */
const N = 18, REACH = 130, SHY = 7, rnd = (a: number, b: number) => a + Math.random() * (b - a), turn = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));
type Perch = [number, number, number];
interface Gull { p: THREE.Vector3; yaw: number; bank: number; v: number; st: 'fly' | 'land' | 'sit'; perch: Perch | null; /** The circle it flies. */ c: THREE.Vector3; r: number; dir: number; t: number; ph: number; beat: number; s: number }
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S = new THREE.Vector3();
class Gulls {
  private asked = false; private fly?: THREE.InstancedMesh; private stand?: THREE.InstancedMesh; private flap!: THREE.InstancedBufferAttribute; private birds: Gull[] = []; private poles: XZ[] = []; private spots: Perch[] = []; private look = 0; private cry = 6; private at = new THREE.Vector3(1e9, 0, 0);
  private async load() {
    const L = await parts('gull'), a = L.get('fly')!, b = L.get('stand')!, m = b.m, w = m.clone(); this.flap = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); a.g.setAttribute('flap', this.flap);
    w.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float flap;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float k=max(0.,abs(transformed.x)-.09);transformed.y+=flap*k*(.75+k*.9)+.1*k;transformed.x*=1.-abs(flap)*k*.3;}'); };
    const make = (g: THREE.BufferGeometry, q: THREE.Material) => { const i = new THREE.InstancedMesh(g, q, N); i.count = 0; i.visible = false; i.frustumCulled = false; i.castShadow = i.receiveShadow = true; G.scene.add(i); return i; }; this.fly = make(a.g, w); this.stand = make(b.g, m); this.poles = piles(layout().floats);
  }
  /** Places to stand near the player: pile caps and the tops of logs. */
  private scout(x: number, z: number) { const y = G.world.meta.lake + PILE; this.spots = [...this.poles.filter(q => Math.hypot(q[0] - x, q[1] - z) < REACH).map((q): Perch => [q[0], y, q[1]]), ...RED.filter(q => Math.hypot(q[0] - x, q[1] - z) < REACH).map((q): Perch => [q[0], 6.42, q[1]]), ...shore.logs(x, z, REACH)]; }
  private free(far: number) { const p = G.player.p, L = this.spots.filter(q => Math.hypot(q[0] - p.x, q[2] - p.z) > far && !this.birds.some(b => b.perch && Math.hypot(b.perch[0] - q[0], b.perch[2] - q[2]) < 1)); return L.length ? L[(Math.random() * L.length) | 0] : null; }
  private circle(b: Gull) { const q = this.spots[(Math.random() * this.spots.length) | 0]; b.st = 'fly'; b.perch = null; b.c.set(q[0] + rnd(-25, 25), q[1] + rnd(7, 22), q[2] + rnd(-25, 25)); b.r = rnd(12, 30); b.dir = Math.random() < .5 ? 1 : -1; b.t = rnd(12, 45); }
  private place() {
    this.birds = []; const night = G.world.sky.night > .6; for (let i = 0; i < N; i++) { const b: Gull = { p: new THREE.Vector3(), yaw: rnd(0, 6.28), bank: 0, v: 8, st: 'fly', perch: null, c: new THREE.Vector3(), r: 20, dir: 1, t: 0, ph: rnd(0, 9), beat: rnd(0, 4), s: rnd(.92, 1.08) }, q = i < N * .55 || night ? this.free(SHY + 3) : null; if (q) { b.st = 'sit'; b.perch = q; b.p.set(...q); b.t = rnd(15, 90); } else if (night) continue; else { this.circle(b); const a = rnd(0, 6.28); b.p.set(b.c.x + Math.sin(a) * b.r, b.c.y, b.c.z + Math.cos(a) * b.r); b.yaw = a + Math.PI / 2 * b.dir; } this.birds.push(b); }
  }
  update(dt: number) {
    if (REGION.id !== 'pa' || !G.playing) return; const p = G.player.p; if (!this.asked) { if (p.z > 900) return; this.asked = true; void this.load().catch(e => console.warn('gulls', e)); } const F = this.fly, T = this.stand; if (!F || !T) return;
    if ((this.look -= dt) < 0 || p.distanceTo(this.at) > 60) { const far = p.distanceTo(this.at) > REACH * 1.5; this.look = 2; this.at.copy(p); this.scout(p.x, p.z); if (this.spots.length < 4) this.birds = []; else if (far || !this.birds.length) this.place(); }
    const night = G.world.sky.night > .6; let f = 0, s = 0;
    for (const b of this.birds) {
      const d = Math.hypot(b.p.x - p.x, b.p.z - p.z); b.t -= dt; b.ph += dt;
      if (b.st === 'sit') { if (d < SHY && Math.abs(b.p.y - p.y) < 6) { if (this.spots.length) this.circle(b); b.yaw = Math.atan2(b.p.x - p.x, b.p.z - p.z); b.v = 5; b.beat = -3; this.call(d); } else if (b.t < 0) { if (night || !this.spots.length) b.t = 30; else { this.circle(b); b.v = 4; b.beat = -2; } } if (Math.sin(b.ph * .7) > .995) b.yaw += rnd(-.5, .5); }
      if (b.st === 'fly' && (b.t < 0 || night)) { const q = this.free(SHY + 5); if (q) { b.perch = q; b.st = 'land'; b.t = 40; } else b.t = 10; } if (b.st === 'fly' && d > REACH * 1.8 && this.spots.length) this.circle(b);
      if (b.st === 'land' && b.perch && (Math.hypot(b.perch[0] - p.x, b.perch[2] - p.z) < SHY || b.t < 0) && this.spots.length) this.circle(b);
      if (b.st !== 'sit') {
        const q = b.st === 'land' ? b.perch! : null, dx = (q ? q[0] : b.c.x) - b.p.x, dz = (q ? q[2] : b.c.z) - b.p.z, l = Math.hypot(dx, dz); let want = Math.atan2(dx, dz); if (!q) want += l > b.r * 1.6 ? 0 : (Math.PI / 2 - Math.max(-1, Math.min(1, (l - b.r) / b.r * 2))) * -b.dir;
        const w = Math.max(-1, Math.min(1, turn(want - b.yaw) * 1.6)) * (q && l < 14 ? 3 : 1.1); b.yaw += w * dt; b.bank += (-w * .55 - b.bank) * (1 - Math.exp(-3 * dt)); const go = q ? Math.max(1.6, Math.min(9, l * .8)) : 8.5; b.v += (go - b.v) * (1 - Math.exp(-1.8 * dt)); const step = Math.min(b.v * dt, q ? l : 9); if (q && l < 5) { b.p.x += dx / (l || 1) * step; b.p.z += dz / (l || 1) * step; } else { b.p.x += Math.sin(b.yaw) * step; b.p.z += Math.cos(b.yaw) * step; }
        const y = q ? q[1] + Math.min(14, l * .22) : b.c.y + Math.sin(b.ph * .4) * 1.5, floor = Math.max(G.world.meta.lake, G.world.T.at(b.p.x, b.p.z)) + (q ? .1 : 5); b.p.y += Math.max(-3 * dt, Math.min(3.2 * dt, Math.max(y, q && l < 5 ? -9 : floor) - b.p.y)); if (q && l < .12 && Math.abs(b.p.y - q[1]) < .15) { b.p.set(...q); b.st = 'sit'; b.t = rnd(20, 100); b.bank = 0; }
        b.beat += dt; if (b.beat > 5) b.beat = -rnd(1, 2.6); const hard = b.beat < 0 || q && l < 9 || b.p.y < y - 1; E.set(q && l < 6 ? -.35 : 0, b.yaw, b.bank); this.flap.setX(f, hard ? Math.sin(b.ph * 17) * .75 : .12 + Math.sin(b.ph * 1.3) * .05); F.setMatrixAt(f++, M.compose(b.p, Q.setFromEuler(E), S.setScalar(b.s)));
      } else { E.set(0, b.yaw, 0); T.setMatrixAt(s++, M.compose(b.p, Q.setFromEuler(E), S.setScalar(b.s))); }
    }
    F.count = f; F.visible = f > 0; T.count = s; T.visible = s > 0; F.instanceMatrix.needsUpdate = T.instanceMatrix.needsUpdate = this.flap.needsUpdate = true;
    if (f && (this.cry -= dt) < 0) { this.cry = rnd(7, 22); this.call(30); }
  }
  private call(d: number) { G.snd.shore('gull', Math.min(.7, 9 / (d + 8))); }
  /** For tests in the page. */
  stats() { const n = (s: string) => this.birds.filter(b => b.st === s).length; return { fly: n('fly'), land: n('land'), sit: n('sit'), spots: this.spots.length, at: this.birds.map(b => [...b.p.toArray().map(v => +v.toFixed(1)), b.st]) }; }
}
/** Height of a pile's cap over the water, as src/regions/pa/fleet/harbour.ts builds it. */
const PILE = 4.83;
export const gulls = new Gulls();
