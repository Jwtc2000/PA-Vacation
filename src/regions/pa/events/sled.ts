/** Snow days at Hurricane Ridge: from the end of November to the end of March there is a rack of sleds at the top lot and a run down the bowl below it, with gates and two snow ramps.
 *  Steer with the movement keys or stick, pull back to brake, jump to hop. At the bottom you are brought back up. The hill's numbers are in hill.ts; the snow itself is in ../snow.ts. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G, angDiff, clamp, damp } from '../../../core/ctx';
import type { Prompt } from '../../../game/game';
import { Dust } from '../../../mission/kit';
import { Kit, KM } from '../../../world/kit';
import { CG, grp } from '../../../world/world';
import { daily, far, Hud, pay, put, st } from './common';
import { DOWN, GATE, GATES, lift, LONG, onRun, RAMPS, spot, WIDE } from './hill';
import type { Part } from './index';

const RACK = spot(-8, 5), START = spot(-3, 0), YAW = DOWN;
/** The start and end of the timed part, metres down. */ const LINE = 2, FINISH = LONG - 8;
/** Seconds added for each gate missed. */ export const MISS = 2;
export interface Body { x: number; y: number; z: number; vx: number; vy: number; vz: number; yaw: number; air: boolean }
/** One step of a sled on snow. h is the ground; steer -1 (left) to 1 (right); push -1 (brake) to 1. */
export function slide(b: Body, dt: number, steer: number, push: number, h: (x: number, z: number) => number) {
  const e = .9, gx = (h(b.x + e, b.z) - h(b.x - e, b.z)) / (2 * e), gz = (h(b.x, b.z + e) - h(b.x, b.z - e)) / (2 * e), v = Math.hypot(b.vx, b.vz);
  if (!b.air) {
    const k = 9.81 / (1 + gx * gx + gz * gz); b.vx -= gx * k * dt; b.vz -= gz * k * dt; const s = Math.hypot(b.vx, b.vz), drag = (9.81 * (push < -.2 ? .5 : .07) + .0165 * s * s) * dt, q = s > drag ? 1 - drag / s : 0; b.vx *= q; b.vz *= q;
    b.yaw -= steer * (1.05 + .9 * clamp(1 - s / 14, 0, 1)) * dt; const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), f = b.vx * fx + b.vz * fz, sx = b.vx - f * fx, sz = b.vz - f * fz, grip = Math.exp(-3.2 * dt), keep = Math.hypot(sx, sz) * (1 - grip) * .55; // what the edge takes from the side goes partly into going forward
    let n = f + (f >= 0 ? keep : -keep); if (push > .2 && n < 3.2) n += 4 * dt; b.vx = fx * n + sx * grip; b.vz = fz * n + sz * grip;
    if (v < 1.5 && Math.abs(steer) < .1) { const w = Math.atan2(-gx, -gz); if (Math.hypot(gx, gz) > .06) b.yaw += angDiff(b.yaw, w) * damp(.8, dt); }
  } else { b.yaw -= steer * 1.4 * dt; b.vy -= 9.81 * dt; }
  const y0 = b.y; b.x += b.vx * dt; b.z += b.vz * dt; const g = h(b.x, b.z);
  if (b.air) { b.y += b.vy * dt; if (b.y <= g) { b.air = false; const lie = gx * b.vx + gz * b.vz, hit = lie - b.vy; b.y = g; b.vy = lie; return Math.max(0, hit); } return 0; }
  // the ground falls away faster than the sled would: it flies
  const fly = y0 + (b.vy - 9.81 * dt) * dt; if (fly > g + .03 && v > 4) { b.air = true; b.vy -= 9.81 * dt; b.y = fly; } else { b.vy = clamp((g - y0) / dt, -14, 9); b.y = g; } return 0;
}

const ground = (x: number, z: number) => { const q = onRun(x, z); return G.world.T.at(x, z) + lift(q.s, q.l); };
function sledModel() { const k = new Kit(), w = '#b5793f'; for (let i = 0; i < 4; i++) k.box(.13, .025, 1.15, { p: [-.225 + i * .15, .13, 0], c: w, g: .6 }); for (const z of [-.4, 0, .4]) k.box(.6, .04, .07, { p: [0, .1, z], c: '#8d5a2c' }); for (const s of [-.24, .24]) { k.box(.035, .04, 1.2, { p: [s, .02, 0], c: '#c33b2c', g: .35, m: .3 }); for (const z of [-.4, .4]) k.box(.03, .09, .04, { p: [s, .06, z], c: '#c33b2c', g: .35, m: .3 }); k.add(new THREE.TorusGeometry(.15, .02, 6, 10, Math.PI * .6), { p: [s, .17, .6], r: [Math.PI, -Math.PI / 2, 0], c: '#c33b2c', g: .35, m: .3 }); } k.box(.5, .03, .03, { p: [0, .3, .7], c: '#8d5a2c' }); return k.geo(); }
interface Run { b: Body; t: number; s: number; got: number; gate: number; best: number; still: number; going: boolean; end: number; hop: number; fl: number }
class Sled implements Part {
  /** On the way down, or being brought back up. */ on = false; run: Run | null = null; private g?: THREE.Group; private mesh?: THREE.Mesh; private dust?: Dust; private hud = new Hud(); private cols: RAPIER.Collider[] = []; private spray = 0;
  private get home() { return far(RACK[0], RACK[1]); }
  prompts(L: Prompt[]) {
    if (this.run) { L.length = 0; if (!this.run.end) L.push({ label: 'Get off the sled', go: () => this.finish(''), d: 0 }); return; }
    if (!this.on && !G.veh.cur && Math.min(this.home, far(...START)) < 3.6) L.push({ label: `Take a sled${st('sled') ? ` · best ${st('sled').toFixed(1)} s` : ''}`, go: () => this.start(), d: .4 });
  }
  start() {
    const P = G.player; if (P.mode !== 'foot' || this.run) return; const [x, z] = START; P.mode = 'busy'; P.col.setEnabled(false); P.person.play('Sitting_Idle_Loop', .15); this.on = true; const b: Body = { x, y: ground(x, z), z, vx: 0, vy: 0, vz: 0, yaw: YAW, air: false }; this.run = { b, t: 0, s: 0, got: 0, gate: 0, best: 0, still: 0, going: false, end: 0, hop: 0, fl: 0 };
    P.p.set(x, b.y, z); P.yaw = YAW; P.cy = YAW + Math.PI; P.cp = .3; P.want = Math.max(P.want, 5); if (!this.mesh) { this.mesh = new THREE.Mesh(sledModel(), KM); this.mesh.castShadow = true; G.scene.add(this.mesh); this.dust = new Dust(500, false); } this.mesh.visible = true; G.snd.ui('found'); G.ui.toast('Push off with forward, steer left and right, pull back to brake, jump to hop.', 'note', 'Sledding');
  }
  /** Ends the run: says how it went, waits a moment, then goes back to the top. */
  private finish(why: string) {
    const r = this.run; if (!r || r.end) return; r.end = 1.7; this.hud.hide(); if (why) { G.ui.toast(why, 'warn', 'Sledding'); return; } if (r.s < FINISH) return;
    const time = r.t + MISS * (GATES.length - r.got), best = st('sled'), rec = !best || time < best, first = daily('sled'); if (rec) put('sled', Math.round(time * 10) / 10); G.snd.ui('found');
    G.ui.banner(rec && best ? 'New best run' : 'Down the hill', `${time.toFixed(1)} seconds · ${r.got} of ${GATES.length} gates${first ? pay('snow', 30, 40, 'First sled run of the day') : rec && best ? pay('snow', 20, 20, 'Best sled run') : ''}`, true);
  }
  private async back() { const P = G.player; this.run = null; this.mesh!.visible = false; this.land(); await G.game.travel(...spot(-6, 2)); P.yaw = YAW; P.cy = YAW + Math.PI; this.on = false; }
  private land() { const P = G.player; P.col.setEnabled(true); if (P.mode === 'busy') P.mode = 'foot'; P.teleport(P.p.x, P.p.y + .1, P.p.z); P.person.play('Idle_Loop', .2); }
  update(dt: number, on: boolean) {
    const near = on && this.home < 900; if (this.g) this.g.visible = near; if (near && !this.g && G.world.ready(...RACK)) this.build(); if (near !== this.cols.length > 0) this.solid(near && !!this.g); this.dust?.update(dt);
    const r = this.run, P = G.player; if (!r) return; const b = r.b;
    // something else moved the player: a fast travel, or a game that began
    if (P.mode !== 'busy' || Math.hypot(P.p.x - b.x, P.p.z - b.z) > 3) { this.run = null; this.on = false; this.mesh!.visible = false; this.hud.hide(); P.col.setEnabled(true); if (P.mode === 'busy') P.mode = 'foot'; return; }
    const I = G.input, a = r.end || G.ui.blocking ? { x: 0, y: r.end ? -1 : 0 } : I.axis(); if (!b.air && !r.end && I.consume('jump') && Math.hypot(b.vx, b.vz) > 2) { b.air = true; b.vy = Math.max(0, b.vy) + 3; b.y += .04; G.snd.foot('jump', 1); }
    const n = Math.max(1, Math.ceil(dt / .02)); let hit = 0; for (let i = 0; i < n; i++) hit = Math.max(hit, slide(b, dt / n, a.x, a.y, ground)); const v = Math.hypot(b.vx, b.vz), q = onRun(b.x, b.z); if (b.air) r.fl += dt; else { if (hit > 2) { P.shake = Math.min(.3, hit * .03); G.snd.event('step_snow', 1, .7); this.dust!.burst(b.x, b.y + .1, b.z, 26, 2.4, { s: .16, e: .5, T: .7, c: [.93, .95, 1], a: .6, g: 4, drag: 1.5 }, 1.2); } r.fl = 0; }
    r.s = Math.max(r.s, q.s); if (!r.going && q.s > LINE) r.going = true; if (r.going && !r.end && r.s < FINISH) r.t += dt;
    const g = GATES[r.gate]; if (g && q.s > g[0]) { if (Math.abs(q.l - g[1]) < GATE + .3) { r.got++; G.snd.ui('hoop'); } else G.snd.ui('bad'); r.gate++; }
    if (!r.end) {
      const f = v > 2.5 ? G.phys.castRay(new G.R.Ray({ x: b.x, y: b.y + .55, z: b.z }, { x: b.vx / v, y: 0, z: b.vz / v }), .7 + v * dt, true, undefined, grp(CG.CHAR, CG.BUILD | CG.PROP | CG.CAR), P.col) : null;
      if (f) { this.puff(b, 50); G.snd.event('body_fall', .8); P.shake = .3; b.vx *= -.2; b.vz *= -.2; this.finish('That was solid. Back to the top.'); }
      else if (r.s >= FINISH) this.finish(''); else if (Math.abs(q.l) > 75 || q.s < -26 || q.s > LONG + 60) this.finish('That is the edge of the hill. Back to the top.');
      else if ((r.still = v < .5 && r.t + r.still > 2 ? r.still + dt : 0) > 6) this.finish('Stuck in the snow. Back to the top.');
      if (!r.end) this.hud.show('Sledding', `${r.t.toFixed(1)}`, `${Math.round(v * 2.237)} mph · gates ${r.got} of ${r.gate}`);
    } else if ((r.end -= dt) <= 0) { r.end = .01; if (!G.game.scene) { void this.back(); return; } }
    // the sled lies along the snow, the rider on it
    const e = .5, fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), pitch = b.air ? clamp(-b.vy * .04, -.35, .5) : Math.atan2(ground(b.x - fx * e, b.z - fz * e) - ground(b.x + fx * e, b.z + fz * e), 2 * e), roll = b.air ? 0 : Math.atan2(ground(b.x + fz * e, b.z - fx * e) - ground(b.x - fz * e, b.z + fx * e), 2 * e) + a.x * .12, m = this.mesh!; r.hop += (pitch - r.hop) * damp(b.air ? 4 : 14, dt);
    m.position.set(b.x, b.y, b.z); m.rotation.set(r.hop, b.yaw, roll, 'YXZ'); P.p.set(b.x, b.y - .27, b.z); P.yaw = b.yaw; P.speed = v; if (v > 1.5) P.cy += angDiff(P.cy, Math.atan2(b.vx, b.vz) + Math.PI) * damp(2.6, dt);
    if (!b.air && v > 2 && (this.spray -= dt) < 0) { this.spray = .035; const side = Math.abs(a.x) + (a.y < -.2 ? 1 : 0); for (const s of [-1, 1]) this.dust!.add({ x: b.x + fz * s * .28 - fx * .4, y: b.y + .05, z: b.z - fx * s * .28 - fz * .4, vx: b.vx * .35 + fz * s * (.6 + side) + (Math.random() - .5), vy: .5 + side * .9 + Math.random() * .7, vz: b.vz * .35 - fx * s * (.6 + side) + (Math.random() - .5), s: .09 + side * .05, e: .35 + side * .25, T: .55, c: [.93, .95, 1], a: .45, g: 3.5, drag: 1 }); }
    if (Math.floor(G.t * 2.5) !== Math.floor((G.t - dt) * 2.5) && !b.air && v > 2) G.snd.event('step_snow', clamp(v / 26, .1, .5), .6);
  }
  private puff(b: Body, n: number) { this.dust!.burst(b.x, b.y + .3, b.z, n, 3, { s: .2, e: .7, T: .9, c: [.93, .95, 1], a: .7, g: 4, drag: 1.4 }, 1.6); }
  /** The rack, gates, ramps, a finish banner, a bank of snow to stop in, and two snowmen. */
  private build() {
    const g = this.g = new THREE.Group(), T = G.world.T, k = new Kit(), at = (s: number, l: number): [number, number, number] => { const [x, z] = spot(s, l); return [x, T.at(x, z), z]; };
    GATES.forEach(([s, l], i) => { const c = i % 2 ? '#2f62d9' : '#e2382e'; for (const o of [-GATE, GATE]) { const [x, y, z] = at(s, l + o); k.cyl(.025, .03, 1.7, { p: [x, y + .8, z], c, g: .5 }, 7); k.box(.62, .42, .02, { p: [x + Math.cos(DOWN) * .3, y + 1.4, z - Math.sin(DOWN) * .3], r: [0, DOWN, 0], c, g: .7 }); } });
    { const a = at(FINISH, -WIDE * .55), b = at(FINISH, WIDE * .55); for (const q of [a, b]) k.cyl(.06, .07, 4.6, { p: [q[0], q[1] + 2.1, q[2]], c: '#d9d4c6' }, 8); const w = Math.hypot(b[0] - a[0], b[2] - a[2]), n = 22; for (let i = 0; i < n; i++) for (const j of [0, 1]) { const u = (i + .5) / n, y = a[1] + (b[1] - a[1]) * u + 3.75 + j * .42; k.box(w / n, .42, .03, { p: [a[0] + (b[0] - a[0]) * u, y, a[2] + (b[2] - a[2]) * u], r: [0, Math.atan2(-(b[2] - a[2]), b[0] - a[0]), 0], c: (i + j) % 2 ? '#22262a' : '#f4f2ea', g: .8 }); } }
    for (let i = -7; i <= 7; i++) { const [x, y, z] = at(LONG + 26 + Math.abs(i) * -.35, i * 2.3); k.sph(1, { p: [x, y + .1, z], s: [1.8, 1.25 + (i * 7 % 3) * .12, 1.5], c: '#e9eef6', g: .9 }, 12); }
    { const [x, y, z] = [RACK[0], T.at(...RACK), RACK[1]], c = Math.cos(DOWN), n = Math.sin(DOWN), P = (u: number, h: number, w: number): [number, number, number] => [x + c * u + n * w, y + h, z - n * u + c * w]; for (const u of [-1.5, 1.5]) for (const w of [-.35, .35]) k.box(.1, 1.7, .1, { p: P(u, .8, w), r: [0, DOWN, 0], c: '#6b4a2b', g: .95 }); for (const h of [.55, 1.35]) k.box(3.2, .08, .08, { p: P(0, h, .3), r: [0, DOWN, 0], c: '#6b4a2b', g: .95 }); k.box(3.5, .08, 1.1, { p: P(0, 1.72, 0), r: [-.12, DOWN, 0], c: '#4f6b57', g: .9 }); const S = sledModel(); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(S, KM); m.position.set(...P(-1.15 + i * .46, .62, .02)); m.rotation.set(-1.25, DOWN, 1.45, 'YXZ'); m.scale.setScalar(.95); m.castShadow = true; g.add(m); } }
    for (const [s, l, h] of [[-9, -7, 1], [-11, -9.4, .8]]) { const [x, y, z] = at(s, l), W = '#eef2f8', q = Math.PI + DOWN; k.sph(.5 * h, { p: [x, y + .38 * h, z], c: W, g: .9 }).sph(.36 * h, { p: [x, y + 1.05 * h, z], c: W, g: .9 }).sph(.25 * h, { p: [x, y + 1.55 * h, z], c: W, g: .9 }); const f = (a: number, r: number, yy: number): [number, number, number] => [x + Math.sin(q + a) * r * h, y + yy * h, z + Math.cos(q + a) * r * h]; for (const a of [-.35, .35]) k.sph(.032 * h, { p: f(a, .235, 1.62), c: '#1b1b1b' }, 7); k.cyl(.004, .035 * h, .24 * h, { p: f(0, .34, 1.54), r: [Math.PI / 2, q, 0], c: '#f08a24' }, 8); for (const yy of [.92, 1.08, 1.22]) k.sph(.03 * h, { p: f(0, yy === 1.08 ? .36 : .33, yy), c: '#1b1b1b' }, 7); k.cyl(.27 * h, .27 * h, .09 * h, { p: [x, y + 1.35 * h, z], c: h === 1 ? '#c33b2c' : '#2f7a5a' }); for (const a of [-1.5, 1.5]) k.cyl(.014, .02, .62 * h, { p: f(a, .55, 1.15), r: [0, q + a, 0], c: '#5a4030' }, 5); }
    const m = new THREE.Mesh(k.geo(), KM); m.castShadow = m.receiveShadow = true; g.add(m);
    // the ramps follow the ground and rise from it, a little proud so that no grass shows
    for (const [s, l, n, w] of RAMPS) { const N = 10, M = 6, p: number[] = [], ix: number[] = [], H = (a: number, b: number) => { const [x, z] = spot(a, b); return [x, T.at(x, z) + lift(Math.min(a, s + n - .001), clamp(b, l - w + .001, l + w - .001)) + .02, z]; }; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) p.push(...H(s + n * i / N, l - w + 2 * w * j / M)); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j; ix.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2); }
      const skirt = (L: [number, number][]) => { for (let i = 0; i + 1 < L.length; i++) { const a = H(...L[i]), b = H(...L[i + 1]), o = p.length / 3; p.push(...a, ...b, b[0], b[1] - 1.6, b[2], a[0], a[1] - 1.6, a[2]); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } }; skirt(Array.from({ length: N + 1 }, (_, i) => [s + n * i / N, l - w])); skirt(Array.from({ length: N + 1 }, (_, i) => [s + n * i / N, l + w])); skirt(Array.from({ length: M + 1 }, (_, j) => [s + n, l - w + 2 * w * j / M]));
      const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setIndex(ix); o.computeVertexNormals(); const q = new THREE.Mesh(o, new THREE.MeshStandardMaterial({ color: '#dfe7f3', roughness: .85, side: THREE.DoubleSide })); q.receiveShadow = q.castShadow = true; g.add(q); }
    G.scene.add(g);
  }
  private solid(on: boolean) { for (const c of this.cols) G.phys.removeCollider(c, false); this.cols = []; if (!on) return; const add = (x: number, z: number, a: number, h: number, b: number) => this.cols.push(G.phys.createCollider(G.R.ColliderDesc.cuboid(a, h, b).setTranslation(x, G.world.T.at(x, z) + h, z).setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, DOWN, 0))).setCollisionGroups(grp(CG.PROP, 0xffff)))); add(RACK[0], RACK[1], 1.7, .85, .5); for (const [s, l] of [[-9, -7], [-11, -9.4]]) add(...spot(s, l), .4, .8, .4); }
}
export const sled = new Sled();
