/** The Crab Festival on the lawn by City Pier, one weekend in October: an arch, food and craft tents, a crab as big as a car, a boiling pot, a band, and the grab-a-crab tank.
 *  The tents stand from Friday to Sunday; the people are there from ten in the morning to nine at night. All of the stalls and people are made up. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G, clamp } from '../../../core/ctx';
import type { Prompt } from '../../../game/game';
import { Dust } from '../../../mission/kit';
import { Kit, KM, kitMat } from '../../../world/kit';
import { CG, grp } from '../../../world/world';
import { hourAt, OPEN } from './calendar';
import { daily, eventMs, far, Folk, Hud, pay, put, st, trying } from './common';
import type { Part } from './index';
import { visiting } from './visit';

/** The middle of it, and where things stand: x, z and the way they face. Level lawn, clear of trees and lamps. */
export const MID = { x: 94, z: -196 };
export const TENTS: { x: number; z: number; yaw: number; c: string; n: string }[] = [
  { x: 85.5, z: -205.6, yaw: 0, c: '#d8432f', n: 'CRAB FEED' }, { x: 90.6, z: -205.6, yaw: 0, c: '#2f6fb3', n: 'CHOWDER' }, { x: 95.7, z: -205.6, yaw: 0, c: '#e0a12f', n: 'KETTLE CORN' }, { x: 100.8, z: -205.6, yaw: 0, c: '#3c8f6a', n: 'KITES' },
  { x: 91, z: -187, yaw: Math.PI, c: '#7a4fa3', n: 'WOODCARVING' }, { x: 96.1, z: -187, yaw: Math.PI, c: '#2f8f9f', n: 'BERRY JAM' }, { x: 101.2, z: -187, yaw: Math.PI, c: '#d8432f', n: 'FACE PAINT' },
];
export const TANK = { x: 89.4, z: -196.2, w: 4.2, d: 2.2, h: .82 }, GIANT = { x: 97.2, z: -196.4, yaw: -1.1 }, POT = { x: 83.2, z: -200.4 }, STAGE = { x: 106.2, z: -197.6 }, ARCH = { x: 81.4, z: -192.6, yaw: Math.PI / 2 };
/** The price of a crab dinner. */ const DINNER = 22;

/** A Dungeness crab, 1 across the shell. Its front is +z. */
function crab(k: Kit, x: number, y: number, z: number, s: number, yaw: number, c = '#b5522c') {
  const C = Math.cos(yaw), S = Math.sin(yaw), P = (a: number, b: number, d: number): [number, number, number] => [x + (a * C + d * S) * s, y + b * s, z + (-a * S + d * C) * s], pale = '#e3b487', M = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler();
  // a tapering limb between two points
  const limb = (a: [number, number, number], b: [number, number, number], r0: number, r1: number, col = c) => { const A = new THREE.Vector3(...P(...a)), B = new THREE.Vector3(...P(...b)), d = B.clone().sub(A), l = d.length(); q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); E.setFromQuaternion(q); void M; k.cyl(r1 * s, r0 * s, l, { p: [(A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2], r: [E.x, E.y, E.z], c: col, g: .45 }, 7); k.sph(r1 * s * 1.05, { p: [B.x, B.y, B.z], c: col, g: .45 }, 7); };
  k.sph(1, { p: P(0, .34, 0), r: [0, yaw, 0], s: [.5 * s, .15 * s, .33 * s], c, g: .4 }, 20).sph(1, { p: P(0, .29, .01), r: [0, yaw, 0], s: [.46 * s, .12 * s, .3 * s], c: pale, g: .5 }, 16); for (const e of [-1, 1]) {
    for (let i = 0; i < 5; i++) k.sph(.035 * s, { p: P(e * (.2 + i * .068), .345, .285 - i * i * .014), c, g: .45 }, 6); limb([e * .07, .36, .3], [e * .08, .43, .34], .016, .014, '#3a2a22'); k.sph(.026 * s, { p: P(e * .08, .445, .345), c: '#15110f', g: .2 }, 8);
    for (let i = 0; i < 4; i++) { const a = .22 - i * .4, R = .62 - Math.abs(i - 1.2) * .04, u = Math.cos(a), w = Math.sin(a); limb([e * .36 * (1 - i * .04), .3, .14 - i * .13], [e * R * u, .44, R * w + .04], .05, .035); limb([e * R * u, .44, R * w + .04], [e * (R + .24) * u, .2, (R + .24) * w + .02], .035, .024); limb([e * (R + .24) * u, .2, (R + .24) * w + .02], [e * (R + .34) * u, 0, (R + .34) * w], .024, .006, pale); }
    limb([e * .34, .3, .2], [e * .58, .34, .4], .055, .06); limb([e * .58, .34, .4], [e * .47, .32, .58], .075, .085); limb([e * .47, .33, .58], [e * .24, .34, .72], .06, .012, pale); limb([e * .45, .27, .6], [e * .24, .27, .71], .04, .01, pale); }
}
function label(n: string, c: string) { const e = document.createElement('canvas'), W = e.width = 512, H = e.height = 96, x = e.getContext('2d')!; x.fillStyle = c; x.fillRect(0, 0, W, H); x.fillStyle = '#fff8e6'; x.textAlign = 'center'; x.font = '900 60px system-ui'; x.fillText(n, W / 2, 69, W - 30); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

const BALE = '#c9a95a', WOOD = '#6b4a2b';
interface Pinch { x: number; z: number; v: number; dir: number; gone: number; lane: number }
/** Whether a net dropped at x, z has a crab under it: the nearest within its ring. */
export const under = (L: Pinch[], x: number, z: number) => L.filter(c => !c.gone && Math.hypot(c.x - x, c.z - z) < NET).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
export const NET = .3, LENGTH = 40;
/** What so many crabs pay. */
export const prize = (n: number) => ({ cash: 5 * n, xp: 4 * n });
interface Grab { t: number; n: number; x: number; z: number; drop: number; caught: number; held: boolean }

/** A tune of our own for the band, in steps of a fifth of a second: semitones above D, or null for a rest. */
const TUNE = '7.7.9.b.e...b.9.7.4.7...b.b.9.7.9...4.7.7...7.9.b.e.g.e.b.9.b...9.7.4.7.9.b.9.7.4.2.0...', NOTE: Record<string, number> = { 0: 0, 2: 2, 4: 4, 7: 7, 9: 9, b: 11, e: 14, g: 16 };

class Festival implements Part {
  private g?: THREE.Group; private crabs?: THREE.InstancedMesh; private net?: THREE.Group; private steam?: Dust; private cols: RAPIER.Collider[] = []; private hud = new Hud(); private L: Pinch[] = []; private o = new THREE.Object3D(); private puff = 0; private beat = 0; private shown = false; private seen = false;
  game: Grab | null = null;
  private folk = new Folk([
    { id: 'cook', n: 'Lou', x: 85.5, z: -206.1, yaw: 0, anim: 'Idle_Talking_Loop' }, { id: 'host', n: 'Tansy', x: 86.4, z: -195.2, yaw: 1.4, anim: 'Idle_Loop' }, { id: 'corn', n: 'Marge', x: 95.7, z: -206.1, yaw: 0, anim: 'Idle_Loop' }, { id: 'carver', n: 'Birk', x: 91, z: -186.5, yaw: Math.PI, anim: 'Idle_FoldArms_Loop' },
    { id: 'band1', n: 'Ray', x: 105.7, z: -199.4, up: .58, yaw: -1.57, anim: 'Dance_Sway' }, { id: 'band2', n: 'Dot', x: 105.4, z: -197.6, up: .58, yaw: -1.57, anim: 'Dance_DJ' }, { id: 'band3', n: 'Hal', x: 105.7, z: -195.8, up: .58, yaw: -1.57, anim: 'Dance_Sway' },
    { id: 'g1', n: 'Ines', x: 101.6, z: -198.6, yaw: 1.5, anim: 'Dance_Sway' }, { id: 'g2', n: 'Corwin', x: 101.9, z: -196.7, yaw: 1.7, anim: 'Idle_Loop' }, { id: 'g3', n: 'Bea', x: 88, z: -202.9, yaw: 2.9, anim: 'Idle_TalkingPhone_Loop' }, { id: 'g4', n: 'Theo', x: 96.6, z: -189.8, yaw: .2, anim: 'Idle_FoldArms_Loop' },
  ]);
  /** Someone who asked for the festival finds it open at any hour. */ private get open() { if (visiting() === 'crab') return true; const h = hourAt(eventMs()); return h >= OPEN[0] && h < OPEN[1]; }
  prompts(L: Prompt[]) {
    const q = this.game; if (q) { L.length = 0; L.push({ label: 'Drop the net', go: () => { if (!q.drop) q.drop = .001; }, d: 0 }); return; } if (G.veh.cur || !this.open || !this.g) return;
    if (far(TANK.x, TANK.z + 1.7) < 1.9) L.push({ label: `Grab-a-crab${st('crab') ? ` · best ${st('crab')}` : ''}`, go: () => this.start(), d: .2 });
    if (far(TENTS[0].x, TENTS[0].z + 2.2) < 2) L.push({ label: `Crab dinner · $${DINNER}`, go: () => this.eat(), d: .2 });
  }
  private eat() { if (!trying() && !G.econ.spend(DINNER, 'Crab dinner')) return; G.snd.ui('eat'); const n = this.folk.npc('cook'); if (n) G.crowd.bark(n, ['Mind the shells!', 'Butter’s on the table.', 'Caught this morning. Well, somebody did.'][Math.floor(Math.random() * 3)]); const f = daily('dinner'); if (f) pay('crab', 0, 25, ''); G.ui.toast(`Half a crab, corn and a roll. Worth every napkin.${f ? ' A little XP too.' : ''}`, '', 'Crab feed'); }
  start() {
    const P = G.player; if (P.mode !== 'foot' || this.game) return; P.mode = 'busy'; const z = TANK.z + TANK.d / 2 + .45; P.p.set(TANK.x, G.world.T.at(TANK.x, z), z); P.yaw = Math.PI; P.cy = 0; P.cp = .82; P.want = 3.1; P.first = false; P.person.play('Idle_Loop', .2); P.speed = 0;
    this.game = { t: 0, n: 0, x: 0, z: 0, drop: 0, caught: 0, held: false }; G.snd.ui('found'); G.ui.banner('Grab-a-crab', 'Move the net, then drop it on a crab. They hear it coming.', true);
  }
  private stop(done: boolean) {
    const q = this.game!; this.game = null; this.hud.hide(); const P = G.player; if (P.mode === 'busy') { P.mode = 'foot'; P.teleport(P.p.x, P.p.y, P.p.z); P.cp = .18; P.want = 4.2; } if (!done) return;
    const w = prize(q.n), rec = q.n > st('crab'), f = daily('tank', 3); if (rec) put('crab', q.n); G.snd.ui(q.n ? 'found' : 'good'); G.ui.banner(q.n >= 10 ? 'Crab whisperer' : q.n >= 5 ? 'Good haul' : 'They were quick', `${q.n} crab${q.n === 1 ? '' : 's'}${rec ? ', your best' : ''}${f && q.n ? pay('crab', w.cash, w.xp, 'Grab-a-crab') : ''}. They all went back in the tank.`, true);
  }
  update(dt: number, on: boolean) {
    const d = far(MID.x, MID.z), near = on && d < 420; if (near && !this.g && G.world.ready(MID.x, MID.z)) this.build(); if (this.g && this.shown !== near) { this.shown = near; this.g.visible = near; this.solid(near); }
    this.folk.set(on && d < 95 && this.open); if (!near || !this.g) { if (this.game) this.stop(false); return; }
    if (d < 90) this.tank(dt); if (this.open) { this.pot(dt, d); if (d < 60) this.play(dt); if (d < 16 && !this.seen && !G.game.scene) { this.seen = true; if (daily('fest')) G.ui.toast(`Eat something, grab a crab, hear the band.${pay('crab', 40, 30, 'Crab Festival')}`, '', 'Welcome to the Crab Festival'); } }
  }
  private tank(dt: number) {
    const W = TANK.w / 2 - .25, D = TANK.d / 2 - .22, q = this.game; if (!this.L.length) for (let i = 0; i < 9; i++) this.L.push({ x: (Math.random() * 2 - 1) * W, z: (i / 8 * 2 - 1) * D, v: .25 + Math.random() * .4, dir: i % 2 ? 1 : -1, gone: 0, lane: (i / 8 * 2 - 1) * D });
    if (q) {
      const P = G.player, I = G.input, a = G.ui.blocking ? { x: 0, y: 0 } : I.axis(); if (P.mode !== 'busy' || G.game.scene) { this.stop(false); return; } q.t += dt; if (!q.drop) { q.x = clamp(q.x + a.x * 1.9 * dt, -W, W); q.z = clamp(q.z - a.y * 1.7 * dt, -D, D); }
      // the net takes a moment to fall, and crabs near it bolt
      if (q.drop) { const was = q.drop; q.drop += dt; if (was < .22 && q.drop >= .22) { const c = under(this.L, q.x, q.z); G.snd.event('ui_splash', .6, 1.2); if (c) { c.gone = 2.2; q.n++; q.held = true; G.snd.ui('hoop'); } else q.held = false; } if (q.drop > .75) { q.drop = 0; q.held = false; } }
      this.hud.show('Grab-a-crab', String(q.n), `${Math.max(0, Math.ceil(LENGTH - q.t))} seconds left`); if (q.t >= LENGTH) this.stop(true);
    }
    const y = G.world.T.at(TANK.x, TANK.z) + TANK.h - .16, N = this.net!, h = q?.drop ? q.drop < .22 ? 1 - q.drop / .22 : Math.min(1, (q.drop - .3) / .4) : 1; N.visible = !!q; if (q) N.position.set(TANK.x + q.x, y + .08 + Math.max(0, h) * .55, TANK.z + q.z);
    this.L.forEach((c, i) => {
      if (c.gone) { c.gone = Math.max(0, c.gone - dt); if (!c.gone) { c.x = -c.dir * W; } } const scared = q && q.drop && q.drop < .22 && Math.hypot(c.x - q.x, c.z - q.z) < .75; c.x += c.dir * c.v * (scared ? 3 : q ? 1 + q.t / LENGTH * .8 : .6) * dt; if (Math.random() < dt * .25) c.dir *= -1; if (Math.abs(c.x) > W) { c.x = Math.sign(c.x) * W; c.dir = -Math.sign(c.x); } c.z = c.lane + Math.sin(G.t * .8 + i * 2) * .09;
      const o = this.o, held = c.gone > 1.7 && q; o.position.set(TANK.x + (held ? q.x : c.x), held ? N.position.y : y + Math.abs(Math.sin(G.t * 9 + i)) * .008, TANK.z + (held ? q.z : c.z)); o.rotation.set(0, Math.sin(G.t + i) * .3, Math.sin(G.t * 11 + i) * .05); o.scale.setScalar(c.gone && !held ? 0 : .3); o.updateMatrix(); this.crabs!.setMatrixAt(i, o.matrix);
    }); this.crabs!.instanceMatrix.needsUpdate = true;
  }
  private pot(dt: number, d: number) { if (d < 160 && (this.puff -= dt) < 0) { this.puff = .16; this.steam!.add({ x: POT.x + (Math.random() - .5) * .7, y: G.world.T.at(POT.x, POT.z) + 1.35, z: POT.z + (Math.random() - .5) * .7, vx: .25, vy: .8 + Math.random() * .4, vz: .1, s: .4, e: 1.9, T: 2.8, c: [.9, .91, .92], a: .22, g: -.05, drag: .2 }); } this.steam!.update(dt); }
  /** The band: one tune, then a rest of the same length. */
  private play(dt: number) { const was = Math.floor(this.beat / .2); this.beat += dt; const i = Math.floor(this.beat / .2); if (i === was) return; const c = TUNE[i % (TUNE.length * 2)]; if (!c || c === '.') return; const d = far(STAGE.x, STAGE.z); G.snd.pluck(293.7 * 2 ** (NOTE[c] / 12), 4 + d); if (i % 8 === 0) G.snd.pluck(146.8, 6 + d); }
  private build() {
    const g = this.g = new THREE.Group(), T = G.world.T, k = new Kit(), Y = (x: number, z: number) => T.at(x, z), sign = (n: string, c: string, w: number, h: number, x: number, y: number, z: number, yaw: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: label(n, c), roughness: .8, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = yaw; g.add(m); };
    const tops: THREE.Vector3[] = [];
    for (const t of TENTS) {
      const y = Y(t.x, t.z), f = Math.cos(t.yaw), at = (a: number, h: number, b: number): [number, number, number] => [t.x + a * f, y + h, t.z + b * f]; for (const a of [-1.5, 1.5]) for (const b of [-1.5, 1.5]) k.cyl(.035, .035, 2.4, { p: at(a, 1.15, b), c: '#e9e9e4', m: .4, g: .4 }, 8);
      // a pointed top in stripes, with a valance
      const n = 12, tri: number[][] = [], S = 1.62; for (let s = 0; s < 4; s++) for (let i = 0; i < n / 2; i++) { const e = (j: number) => { const u = (j / (n / 2) * 2 - 1) * S; return s === 0 ? [u, S] : s === 1 ? [S, -u] : s === 2 ? [-u, -S] : [-S, u]; }, A = e(i), B = e(i + 1); tri.push([...A, ...B, i % 2]); }
      for (const w of [0, 1]) { const p: number[] = []; for (const [ax, az, bx, bz, q] of tri) if (q === w) p.push(ax, 2.3, az, bx, 2.3, bz, 0, 3.35, 0, ax, 2.02, az, bx, 2.02, bz, bx, 2.3, bz, ax, 2.02, az, bx, 2.3, bz, ax, 2.3, az); const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G2.computeVertexNormals(); k.add(G2, { p: [t.x, y, t.z], c: w ? '#f6f2e6' : t.c, g: .85 }); const back = new THREE.BufferGeometry(), r: number[] = []; for (let i = 0; i < p.length; i += 9) r.push(...p.slice(i, i + 3), ...p.slice(i + 6, i + 9), ...p.slice(i + 3, i + 6)); back.setAttribute('position', new THREE.Float32BufferAttribute(r, 3)); back.computeVertexNormals(); k.add(back, { p: [t.x, y, t.z], c: w ? '#d9d5ca' : t.c, g: .9 }); }
      k.sph(.07, { p: [t.x, y + 3.4, t.z], c: '#f2c14e', e: 2 }, 8); tops.push(new THREE.Vector3(t.x, y + 3.3, t.z)); k.box(2.8, .06, .75, { p: at(0, .92, 1.15), c: '#c9a877', g: .9 }); k.box(2.82, .82, .05, { p: at(0, .5, 1.5), c: t.c, g: .9 }); sign(t.n, t.c, 2.5, .46, ...at(0, 1.98 - .02, 1.66), t.yaw);
      for (let i = 0; i < 7; i++) { const a = -1.15 + i * .38, c = ['#d8432f', '#f2c14e', '#7fb069', '#e9e4d4', '#4a78b3'][(i * 3 + TENTS.indexOf(t)) % 5]; if (t.n === 'CRAB FEED') { if (i % 2) crab(k, ...at(a, .95, 1.15), .3, t.yaw, '#d2542a'); } else if (i % 3 === 2) k.sph(.1, { p: at(a, 1.03, 1.1), c }, 9); else k.cyl(.065, .06, .17, { p: at(a, 1.03, 1.1 + (i % 2) * .16), c }, 9); }
    }
    { // the tank
      const { x, z, w, d, h } = TANK, y = Y(x, z); k.box(w + .16, h - .5, d + .16, { p: [x, y + (h - .5) / 2, z], c: WOOD, g: .95 }); k.box(w, .05, d, { p: [x, y + h - .28, z], c: '#cdbf9b', g: .9 }); for (const s of [-1, 1]) { k.box(w + .2, .56, .08, { p: [x, y + h - .2, z + s * (d / 2 + .02)], c: '#3f7f93', g: .6 }); k.box(.08, .56, d + .2, { p: [x + s * (w / 2 + .02), y + h - .2, z], c: '#3f7f93', g: .6 }); }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5fb0b8', transparent: true, opacity: .34, roughness: .08, depthWrite: false })); m.position.set(x, y + h - .06, z); g.add(m); sign('GRAB-A-CRAB', '#d8432f', 2.6, .46, x, y + 2.35, z - d / 2 - .1, 0); for (const s of [-1.36, 1.36]) k.cyl(.04, .04, 2.7, { p: [x + s, y + 1.3, z - d / 2 - .1], c: WOOD, g: .95 }, 7);
      const n = new Kit(); n.tor(NET, .022, { r: [Math.PI / 2, 0, 0], c: '#f2c14e', g: .4 }); n.tor(NET * .72, .008, { p: [0, .16, 0], r: [Math.PI / 2, 0, 0], c: '#f4f2ea' }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; n.cyl(.007, .007, .34, { p: [Math.cos(a) * NET * .62, .15, Math.sin(a) * NET * .62], r: [-Math.sin(a) * .95, 0, Math.cos(a) * .95], c: '#f4f2ea' }, 4); } n.cyl(.02, .02, 1.5, { p: [0, .36, .78], r: [1.25, 0, 0], c: WOOD }, 7); this.net = new THREE.Group(); this.net.add(new THREE.Mesh(n.geo(), KM)); g.add(this.net);
      const c = new Kit(); crab(c, 0, 0, 0, 1, 0, '#8f4a2c'); this.crabs = new THREE.InstancedMesh(c.geo(), kitMat(true), 9); this.crabs.frustumCulled = false; g.add(this.crabs);
    }
    { const { x, z, yaw } = GIANT, y = Y(x, z); k.cyl(1.75, 1.95, .5, { p: [x, y + .2, z], c: '#8a8d8c', g: .95 }, 22); crab(k, x, y + .45, z, 3.1, yaw, '#c4552b'); }
    { const { x, z } = POT, y = Y(x, z); for (let i = 0; i < 3; i++) { const a = i * 2.09; k.box(.1, .5, .1, { p: [x + Math.cos(a) * .6, y + .2, z + Math.sin(a) * .6], c: '#33363a' }); } k.cyl(.78, .7, .95, { p: [x, y + .87, z], c: '#8d959a', m: .8, g: .35 }, 24); k.tor(.78, .035, { p: [x, y + 1.34, z], r: [Math.PI / 2, 0, 0], c: '#a9b1b5', m: .8, g: .3 }); k.cyl(.72, .72, .02, { p: [x, y + 1.27, z], c: '#7d8f86', g: .15 }, 24); k.cyl(.45, .4, .16, { p: [x, y + .16, z], c: '#ff7a2a', e: 3 }, 12); for (let i = 0; i < 4; i++) crab(k, x + Math.cos(i * 1.7) * .36, y + 1.22, z + Math.sin(i * 1.7) * .36, .34, i * 2, '#d2542a'); }
    { const { x, z } = STAGE, y = Y(x, z); k.box(4, .55, 6.4, { p: [x, y + .27, z], c: '#5b4634', g: .95 }); k.box(4.04, .06, 6.44, { p: [x, y + .55, z], c: '#8a6a48', g: .9 }); for (const s of [-3.1, 3.1]) { k.cyl(.06, .06, 3.6, { p: [x + 1.8, y + 2.3, z + s], c: '#3a3f44' }, 8); k.box(.55, 1.1, .5, { p: [x - 1.5, y + 1.1, z + s * .92], c: '#1d1f22', g: .8 }); } k.box(.06, 2.6, 6.2, { p: [x + 1.8, y + 2.5, z], c: '#24516b', g: .9 }); sign('LOW TIDE RAMBLERS', '#24516b', 5.4, .8, x + 1.74, y + 3.1, z, -Math.PI / 2); for (const s of [-1.8, 0, 1.8]) { k.cyl(.015, .015, 1.4, { p: [x - 1.35, y + 1.25, z + s], c: '#222' }, 6); k.sph(.05, { p: [x - 1.35, y + 1.98, z + s], c: '#333' }, 8); } tops.push(new THREE.Vector3(x + 1.8, y + 4, z - 3.1), new THREE.Vector3(x + 1.8, y + 4, z + 3.1)); }
    { const { x, z, yaw } = ARCH, y = Y(x, z); for (const s of [-3.4, 3.4]) { k.box(.4, 4.2, .4, { p: [x, y + 1.9, z + s], c: '#24516b', g: .85 }); crab(k, x, y + 4, z + s, .8, -yaw, '#c4552b'); } sign('CRAB FESTIVAL', '#d8432f', 6.4, 1.1, x - .22, y + 3.5, z, -yaw); sign('SEE YOU NEXT YEAR', '#24516b', 6.4, 1.1, x + .22, y + 3.5, z, yaw); k.box(.36, 1.2, 6.5, { p: [x, y + 3.5, z], c: '#24516b', g: .85 }); tops.push(new THREE.Vector3(x, y + 4.1, z - 3.4), new THREE.Vector3(x, y + 4.1, z + 3.4)); }
    for (const [x, z, a] of [[93.2, -192, .2], [99.8, -192.4, -.3], [93.6, -200.8, .1], [100.6, -201.6, .5]]) { const y = Y(x, z); k.box(1.1, .46, .55, { p: [x, y + .23, z], r: [0, a, 0], c: BALE, g: 1 }); }
    // lights strung from a pole in the middle of the lawn to every top
    const hub = new THREE.Vector3(93, Y(93, -198.6) + 5.6, -198.6), bulbs: THREE.Vector3[] = [], wire: number[] = []; k.cyl(.07, .1, 5.7, { p: [hub.x, hub.y - 2.85, hub.z], c: '#d9d4c6' }, 9);
    for (const t of tops) { const n = Math.ceil(hub.distanceTo(t) / .9); let was = hub; for (let i = 1; i <= n; i++) { const u = i / n, p = hub.clone().lerp(t, u); p.y -= Math.sin(u * Math.PI) * .7; wire.push(was.x, was.y, was.z, p.x, p.y, p.z); if (i < n) bulbs.push(p); was = p; } }
    const B = new THREE.InstancedMesh(new THREE.SphereGeometry(.055, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), bulbs.length), M = new THREE.Matrix4(); bulbs.forEach((p, i) => { B.setMatrixAt(i, M.makeTranslation(p.x, p.y - .06, p.z)); B.setColorAt(i, new THREE.Color(['#ffd27a', '#ff8a6a', '#fff0c8', '#8fd0ff'][i % 4]).multiplyScalar(1.5)); }); B.frustumCulled = false; g.add(B); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#2a2a2a' })));
    const m = new THREE.Mesh(k.geo(), KM); m.castShadow = m.receiveShadow = true; g.add(m); this.steam = new Dust(60, false); G.scene.add(g);
  }
  private solid(on: boolean) {
    for (const c of this.cols) G.phys.removeCollider(c, false); this.cols = []; if (!on) return;
    const box = (x: number, z: number, a: number, h: number, b: number) => this.cols.push(G.phys.createCollider(G.R.ColliderDesc.cuboid(a, h, b).setTranslation(x, G.world.T.at(x, z) + h, z).setCollisionGroups(grp(CG.PROP, 0xffff))));
    for (const t of TENTS) box(t.x, t.z + Math.cos(t.yaw) * 1.15, 1.5, .5, .42); box(TANK.x, TANK.z, TANK.w / 2 + .08, TANK.h / 2, TANK.d / 2 + .08); box(GIANT.x, GIANT.z, 1.6, 1.1, 1.6); box(POT.x, POT.z, .75, .7, .75); box(STAGE.x, STAGE.z, 2, .275, 3.2); for (const s of [-3.4, 3.4]) box(ARCH.x, ARCH.z + s, .2, 2, .2); box(93, -198.6, .1, 2, .1);
  }
}
export const festival = new Festival();
