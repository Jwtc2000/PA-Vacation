/** Coho in Port Angeles's creeks from October to December: they hold in the current, move up, and jump. Where each fish is follows from the time, so everyone sees the same ones.
 *  At three spots by the road you can help with the count: a minute at the stakes, one press for each fish that goes up past them. They are only for looking at; fishing is another part of the game. */
import * as THREE from 'three';
import { G, clamp } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import type { Prompt } from '../../../game/game';
import { Dust } from '../../../mission/kit';
import { Kit, KM, kitMat } from '../../../world/kit';
import type { Stream } from '../../../world/streams';
import { roll } from '../life/life';
import type { Mark } from '../town';
import { daily, eventMs, far, Hud, pay, put, st } from './common';
import type { Part } from './index';

/** Where counts are made: which stretch of streams.json, how far down it in metres, and which bank the board stands on (1 is left, going downstream). */
export interface Site { id: string; n: string; stretch: number; down: number; side: 1 | -1 }
export const SITES: Site[] = [{ id: 'ennis', n: 'Ennis Creek at the Discovery Trail', stretch: 3, down: -16, side: 1 }, { id: 'valley', n: 'Valley Creek on Valley Street', stretch: 16, down: -125, side: 1 }, { id: 'peabody', n: 'Peabody Creek near downtown', stretch: 27, down: -10, side: 1 }];
/** Creeks only hold fish below this height; they are drawn this near. */
const HIGH = 46, NEAR = 170, MOST = 90;

/** A stretch measured in metres from its upper end. */
export class Reach {
  acc = [0]; L = 0; constructor(public s: Stream) { const p = s.p; for (let i = 3; i < p.length; i += 3) this.acc.push(this.L += Math.hypot(p[i] - p[i - 3], p[i + 2] - p[i - 1])); }
  /** Place, water height and heading upstream at d metres down. */
  at(d: number) { d = clamp(d, 0, this.L); let a = 1, b = this.acc.length - 1; while (a < b) { const m = (a + b) >> 1; if (this.acc[m] < d) a = m + 1; else b = m; } const p = this.s.p, i = a * 3, k = (d - this.acc[a - 1]) / (this.acc[a] - this.acc[a - 1] || 1), f = (o: number) => p[i - 3 + o] + (p[i + o] - p[i - 3 + o]) * k, dx = p[i - 3] - p[i], dz = p[i - 1] - p[i + 2], l = Math.hypot(dx, dz) || 1; return { x: f(0), y: f(1), z: f(2), dx: dx / l, dz: dz / l }; }
}
export const siteAt = (r: Reach, s: Site) => { const d = s.down < 0 ? r.L + s.down : s.down, c = r.at(d), w = r.s.w / 2; return { d, c, w, /** The bank: dx, dz point upstream, so (dz, -dx) is to the right going up. */ bank: (o: number): [number, number] => [c.x + c.dz * s.side * (w + o), c.z - c.dx * s.side * (w + o)] }; };

/** Where a fish is at t seconds: metres down the stretch, sideways -1 to 1, and how far through a jump (or -1). */
export function swim(L: number, k: number, i: number, t: number) {
  const a = roll(k, i), b = roll(k + 99, i), c = roll(k + 7, i + 50), go = .22 + .3 * b, up = (a * L + go * t + 1.6 * Math.sin(t * .23 + a * 40) + .3 * Math.sin(t * .9 + b * 20)) % L, T = 11 + 16 * c, n = Math.floor(t / T + b), u = (t / T + b - n) * T / .95;
  return { d: L - (up + L) % L, w: Math.sin(t * .11 + c * 30) * .75, leap: u < 1 && roll(n, i + k) < .55 ? u : -1, size: .85 + .35 * b };
}
function fish() {
  const k = new Kit(), red = '#a5352b', back = '#4d5236', jaw = '#5d6147';
  k.sph(1, { s: [.07, .115, .3], p: [0, 0, 0], c: red, g: .35 }, 12).sph(1, { s: [.052, .06, .27], p: [0, .062, 0], c: back, g: .35 }, 10).sph(1, { s: [.05, .075, .12], p: [0, .005, .25], c: jaw, g: .35 }, 10).cyl(.012, .034, .1, { p: [0, -.005, .36], r: [Math.PI / 2 + .15, 0, 0], c: jaw, g: .4 }, 8);
  const fin = (q: [number, number][], p: [number, number, number], c = back) => k.ext(q, .012, { p: [p[0] - .006, p[1], p[2]], r: [0, -Math.PI / 2, 0], c, g: .5 }); // drawn in x (forward) and y (up)
  fin([[0, 0], [-.13, .13], [-.1, 0], [-.13, -.13]], [0, 0, -.26], '#6a3a2c'); fin([[.06, 0], [-.05, .085], [-.09, 0]], [0, .1, 0]); fin([[.02, 0], [-.05, -.07], [-.06, 0]], [0, -.09, -.12], '#8a3a2c');
  return k.geo();
}
function board(n: string) {
  const c = document.createElement('canvas'), W = c.width = 512, H = c.height = 320, x = c.getContext('2d')!; x.fillStyle = '#23423a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#d9c48a'; x.lineWidth = 8; x.strokeRect(12, 12, W - 24, H - 24); x.textAlign = 'center'; x.fillStyle = '#f4eccf'; x.font = '900 62px system-ui'; x.fillText('SALMON COUNT', W / 2, 92, W - 60); x.font = '600 32px system-ui'; x.fillText(n, W / 2, 148, W - 60); x.font = '28px system-ui'; x.fillText('One minute. One press for each', W / 2, 218, W - 60); x.fillText('fish that passes the stakes.', W / 2, 256, W - 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const g = new THREE.Group(), k = new Kit(); for (const s of [-.62, .62]) k.box(.09, 1.75, .09, { p: [s, .82, -.05], c: '#5f4a33', g: .95 }); k.box(1.5, .98, .05, { p: [0, 1.32, -.03], c: '#5f4a33', g: .95 }); const f = new THREE.Mesh(k.geo(), KM), m = new THREE.Mesh(new THREE.PlaneGeometry(1.42, .89), new THREE.MeshStandardMaterial({ map: t, roughness: .8 })); m.position.set(0, 1.32, .001); f.castShadow = true; g.add(f, m); return g;
}
/** Fish for one count: when each reaches the stakes, in seconds, and how far across. */
export function plan(rnd = Math.random) { const n = 7 + Math.floor(rnd() * 8), L: { t: number; w: number }[] = []; for (let i = 0; i < n; i++) L.push({ t: 3 + 54 * (i + .15 + .7 * rnd()) / n, w: rnd() * 1.5 - .75 }); return L; }
/** What a count earns by how far off it was. */
export const worth = (off: number) => off === 0 ? { cash: 60, xp: 50, say: 'Exactly right' } : off <= 2 ? { cash: 35, xp: 30, say: 'Very close' } : { cash: 15, xp: 15, say: 'Thanks for helping' };
const SECONDS = 60, SPEED = 1.1;

class Salmon implements Part {
  private R: Reach[] = []; private asked = false; private mesh?: THREE.InstancedMesh; private dust?: Dust; private list: { r: Reach; k: number; n: number }[] = []; private look = 0; private boards = new Map<string, THREE.Group>(); private splashed = new Map<string, number>(); private hud = new Hud();
  /** The count that is running. */ run: { s: Site; t: number; n: number; L: ReturnType<typeof plan>; pressed: number } | null = null; private o = new THREE.Object3D(); private spots: { s: Site; x: number; z: number; to: { x: number; z: number } }[] = [];
  private async load() { this.asked = true; try { this.set((await (await fetch(REGION.data + 'streams.json')).json()).s); } catch { this.asked = false; this.look = 20; } }
  /** The creeks are known, so that nearest() is right. */ async ready() { if (!this.R.length) await this.load(); }
  set(L: Stream[]) { this.R = L.map(s => new Reach(s)); this.spots = SITES.map(s => { const q = siteAt(this.R[s.stretch], s), [x, z] = q.bank(1.4); return { s, x, z, to: q.c }; }); }
  /** The nearest place to count. */
  nearest() { const L = this.spots.map(q => ({ x: q.x, z: q.z, n: q.s.n, to: q.to })); return L.sort((a, b) => far(a.x, a.z) - far(b.x, b.z))[0] ?? { x: -50, z: 166, n: 'Peabody Creek', to: { x: -50, z: 160 } }; }
  marks(): Mark[] { return this.spots.map(q => ({ x: q.x, z: q.z, n: `Salmon count: ${q.s.n}` })); }
  prompts(L: Prompt[]) {
    if (G.veh.cur) return; const r = this.run; if (r) { L.unshift({ label: `Count a fish · ${r.n}`, go: () => { r.n++; r.pressed = .25; }, d: -9 }); return; }
    const q = this.spots.find(q => far(q.x, q.z) < 3.2); if (q) L.push({ label: 'Count salmon for a minute', go: () => this.start(q.s), d: .5 });
  }
  start(s: Site) { this.run = { s, t: 0, n: 0, L: plan(), pressed: 0 }; G.snd.ui('found'); G.ui.banner('Salmon count', 'Press once for every fish that passes the two stakes.', true); }
  private end(done: boolean) {
    const r = this.run!; this.run = null; this.hud.hide(); if (!done) { G.ui.toast('You walked away from the creek, so that count was dropped.', 'note', 'Salmon count'); return; }
    const n = r.L.length, w = worth(Math.abs(n - r.n)), first = daily('count', 3); put('counts', st('counts') + 1); G.snd.ui(r.n === n ? 'found' : 'good'); G.ui.banner(w.say, `${n} coho went by and you counted ${r.n}${first ? pay('salmon', w.cash, w.xp, 'Salmon count') : ' · Paid three times a day'}`);
  }
  update(dt: number, on: boolean) {
    if (!on) { if (this.mesh) this.mesh.visible = false; for (const b of this.boards.values()) b.visible = false; if (this.run) this.end(false); return; } if (!this.asked && this.look <= 0) void this.load(); const p = G.player.p;
    if ((this.look -= dt) < 0) {
      this.look = .7; this.list = this.R.flatMap((r, k) => { const q = r.s.p; if (q[q.length - 2] > HIGH) return []; for (let i = 0; i < q.length; i += 15) if (Math.hypot(q[i] - p.x, q[i + 2] - p.z) < NEAR) return [{ r, k, n: Math.min(60, Math.floor(r.L / 9)) }]; return []; });
      for (const q of this.spots) { const near = far(q.x, q.z) < 240 && G.world.ready(q.x, q.z), b = this.boards.get(q.s.id); if (near && !b) this.stand(q.s); else if (b) b.visible = near; }
    }
    if (!this.list.length && !this.run) { if (this.mesh) this.mesh.visible = false; this.dust?.update(dt); return; }
    if (!this.mesh) { this.mesh = new THREE.InstancedMesh(fish(), kitMat(true), MOST); this.mesh.frustumCulled = false; this.mesh.castShadow = true; G.scene.add(this.mesh); this.dust = new Dust(260, false); }
    const t = eventMs() / 1000 % 86400; let c = 0; const c0 = G.cam.position;
    const lay = (r: Reach, d: number, w: number, leap: number, size: number, id: string, wag: number) => {
      const q = r.at(d); if (q.y > HIGH || Math.hypot(q.x - c0.x, q.z - c0.z) > NEAR || c >= MOST) return; const s = w * (r.s.w / 2 - .5), o = this.o, up = leap >= 0 ? 4 * leap * (1 - leap) * .62 : 0, ends = clamp(Math.min(d, r.L - d) / 3, 0, 1);
      o.position.set(q.x + q.dz * s, q.y - .035 + up, q.z - q.dx * s); o.rotation.set(leap >= 0 ? -(1 - 2 * leap) * .95 : 0, Math.atan2(q.dx, q.dz) + Math.sin(t * wag + d) * (leap >= 0 ? .1 : .16), leap >= 0 ? Math.sin(leap * 6) * .3 : 0, 'YXZ'); o.scale.setScalar(size * ends); o.updateMatrix(); this.mesh!.setMatrixAt(c++, o.matrix);
      // out and back in again: a splash each time
      const stage = leap < 0 ? 0 : leap < .5 ? 1 : 2, was = this.splashed.get(id) ?? 0; if (stage !== was) { this.splashed.set(id, stage); if (stage !== 2 && !(stage === 1 && was === 2)) this.splash(q.x + q.dz * s, q.y, q.z - q.dx * s, stage === 0); }
    };
    for (const { r, k, n } of this.list) for (let i = 0; i < n; i++) { const f = swim(r.L, k, i, t); lay(r, f.d, f.w, f.leap, f.size, k + '_' + i, 6); }
    const R = this.run; if (R) {
      R.t += dt; R.pressed -= dt; const r = this.R[R.s.stretch], at = siteAt(r, R.s); for (const f of R.L) { const u = f.t - R.t; if (Math.abs(u) < 9) lay(r, at.d + u * SPEED, f.w, -1, 1.12 * clamp((9 - Math.abs(u)) / 1.5, 0, 1), 'run', 9); }
      this.hud.show('Salmon count', String(R.n), `${Math.max(0, Math.ceil(SECONDS - R.t))} seconds left`); if (far(at.c.x, at.c.z) > 16 || G.veh.cur || G.game.scene) this.end(false); else if (R.t >= SECONDS) this.end(true);
    }
    this.mesh.count = c; this.mesh.visible = c > 0; this.mesh.instanceMatrix.needsUpdate = true; this.dust!.update(dt);
  }
  private splash(x: number, y: number, z: number, big: boolean) { const d = far(x, z); if (d > 70) return; this.dust!.burst(x, y + .03, z, big ? 12 : 7, .9, { s: .05, e: .16, T: .5, c: [.86, .92, .95], a: .75, g: 6, drag: 1 }, big ? 1.3 : .9); if (d < 34) G.snd.event('ui_splash', (big ? .5 : .25) / (1 + d * .16), 1.25); }
  /** The board and the two stakes. */
  private stand(s: Site) {
    const q = siteAt(this.R[s.stretch], s), g = new THREE.Group(), T = G.world.T, b = board(s.n.split(/ (?:at|on|near) /)[0]), [X0, Z0] = q.bank(2.1), x = X0 + q.c.dx * 3.4, z = Z0 + q.c.dz * 3.4 /* beside where you stand, not behind you */; b.position.set(x, T.at(x, z), z); b.rotation.y = Math.atan2(q.c.x - X0, q.c.z - Z0) + Math.PI; g.add(b);
    for (const o of [1, -1]) { const X = q.c.x + q.c.dz * o * (q.w + .1), Z = q.c.z - q.c.dx * o * (q.w + .1), k = new Kit(); k.cyl(.035, .045, 1.7, { p: [0, .55, 0], c: '#f2efe6', g: .7 }, 8).cyl(.047, .047, .3, { p: [0, 1.15, 0], c: '#ff5a2a', g: .6 }, 8); const m = new THREE.Mesh(k.geo(), KM); m.position.set(X, Math.max(T.at(X, Z), q.c.y - .1), Z); m.castShadow = true; g.add(m); }
    G.scene.add(g); this.boards.set(s.id, g);
  }
}
export const salmon = new Salmon();
