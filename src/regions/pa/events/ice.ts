/** The Winter Ice Village: from November 20 to January 4 there is a covered ice rink in the lot at 121 West Front Street, as there is in the real town (runsignup.com/TicketEvent/PortAngelesWinterIceVillage2026).
 *  Borrow skates at the gate, skate around among the others, or pick up the stars against the clock. The numbers are in rink.ts. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G, angDiff, clamp, damp } from '../../../core/ctx';
import type { Prompt } from '../../../game/game';
import { Dust } from '../../../mission/kit';
import { Person } from '../../../npc/chars';
import { Kit, KM } from '../../../world/kit';
import { CG, grp } from '../../../world/world';
import { daily, far, Folk, Hud, pay, put, someone, st } from './common';
import type { Part } from './index';
import { DESK, GATE, glide, HUT, HX, HZ, lane, MID, REACH, ROUND, spotAt, STARS, TURN, type Skate } from './rink';

/** The others: speed, metres from the boards, where they start. */
const OTHERS: [number, number, number][] = [[2.6, 1.3, 0], [3.4, 2.1, .3], [2.1, 1.2, .52], [3, 1.7, .74], [1.5, 3, .12]];
const BULBS = ['#ff5a4a', '#ffd166', '#5ad1a0', '#6bb7ff', '#ffffff'];
interface Run { b: Skate; t: number; next: number; going: boolean; hop: number; vy: number; oops: number }
class Ice implements Part {
  /** On skates. */ run: Run | null = null; private g?: THREE.Group; private stars: THREE.Mesh[] = []; private hud = new Hud(); private dust?: Dust; private cols: RAPIER.Collider[] = []; private folk?: { p: Person; o: [number, number, number]; x: number; z: number }[]; private y = 0; private cut = 0; private step = 0; private off?: () => void;
  private host = new Folk([{ id: 'ice', n: 'Piper', ...(([x, z]) => ({ x, z }))(spotAt(HUT[0] - .1, HUT[1])), yaw: TURN - Math.PI / 2, anim: 'Idle_Loop', up: .12 }]);
  prompts(L: Prompt[]) {
    if (this.run) { L.length = 0; L.push({ label: 'Give the skates back', go: () => this.leave(), d: 0 }); if (this.run.next >= STARS.length) L.push({ label: `Go for the stars again · best ${st('ice').toFixed(1)} s`, go: () => this.again(), d: .1 }); return; }
    if (this.g && !G.veh.cur && G.player.mode === 'foot' && far(...spotAt(...DESK)) < 2.6) L.push({ label: `Borrow skates${st('ice') ? ` · best ${st('ice').toFixed(1)} s` : ''}`, go: () => this.start(), d: .4 });
  }
  private again() { const r = this.run!; r.next = 0; r.t = 0; r.going = false; G.snd.ui('found'); }
  start() {
    const P = G.player; if (P.mode !== 'foot' || this.run || !this.g) return; P.mode = 'busy'; P.col.setEnabled(false); P.person.play('Idle_Loop', .2); this.run = { b: { x: GATE[0] - 1.2, z: GATE[1], vx: 0, vz: 0, yaw: -Math.PI / 2 }, t: 0, next: 0, going: false, hop: 0, vy: 0, oops: 0 };
    const [x, z] = spotAt(this.run.b.x, this.run.b.z); P.p.set(x, this.y + LIFT, z); P.yaw = TURN - Math.PI / 2; P.cy = P.yaw + Math.PI; P.cp = .3; P.want = Math.max(P.want, 5); this.dust ??= new Dust(300, false); this.off = lace(P.person); G.snd.ui('found'); G.ui.toast('Push the way you want to go, and pull back to stop. Pick up the stars in order: the clock starts with the first one.', 'note', 'Ice Village');
  }
  leave() { const P = G.player, r = this.run; if (!r) return; this.run = null; this.off?.(); this.hud.hide(); P.person.root.rotation.z = 0; P.col.setEnabled(true); if (P.mode === 'busy') P.mode = 'foot'; const [x, z] = spotAt(...DESK); P.teleport(x, G.world.T.at(x, z) + .1, z, TURN + Math.PI / 2); P.person.play('Idle_Loop', .2); }
  private done(r: Run) {
    const best = st('ice'), t = Math.round(r.t * 10) / 10, rec = !best || t < best, first = daily('ice'); if (rec) put('ice', t); this.hud.hide(); G.snd.ui('found');
    G.ui.banner(rec && best ? 'New best round' : 'All the stars', `${t.toFixed(1)} seconds${first ? pay('ice', 30, 40, 'First round of the day at the rink') : rec && best ? pay('ice', 20, 20, 'Best round at the rink') : ''}`, true);
  }
  update(dt: number, on: boolean) {
    const d = far(...MID), near = on && d < 400; if (near && !this.g && d < 300 && G.world.ready(...MID)) this.build(); if (this.g) this.g.visible = near; if ((near && !!this.g) !== this.cols.length > 0) this.solid(near && !!this.g); this.host.set(near && !!this.g && d < 90); this.dust?.update(dt); this.others(dt, near && !!this.g && d < 110);
    const r = this.run, P = G.player; if (!r) return; const b = r.b, w = spotAt(b.x, b.z);
    // the season ended, something else moved the player, or a game began
    if (!near || P.mode !== 'busy' || Math.hypot(P.p.x - w[0], P.p.z - w[1]) > 3) { this.run = null; this.off?.(); this.hud.hide(); P.person.root.rotation.z = 0; P.col.setEnabled(true); if (P.mode === 'busy') { P.mode = 'foot'; if (!near) { const [x, z] = spotAt(...DESK); P.teleport(x, G.world.T.at(x, z) + .1, z); } } return; }
    const I = G.input, a = G.ui.blocking ? { x: 0, y: 0 } : I.axis(), s = Math.sin(P.cy), c = Math.cos(P.cy), X = -s * a.y + c * a.x, Z = -c * a.y - s * a.x, cs = Math.cos(TURN), sn = Math.sin(TURN), wx = X * cs - Z * sn, wz = X * sn + Z * cs, was = b.yaw;
    const n = Math.max(1, Math.ceil(dt / .02)); let hit = 0; for (let i = 0; i < n; i++) hit = Math.max(hit, glide(b, dt / n, wx, wz, !G.ui.blocking && I.held('sprint')));
    if (hit > 1.5) { G.snd.event('body_fall', Math.min(.8, hit * .1), 1.3); P.shake = Math.min(.25, hit * .035); }
    r.oops -= dt; for (const f of this.folk ?? []) { const dx = b.x - f.x, dz = b.z - f.z, l = Math.hypot(dx, dz) || 1; if (l > .75) continue; b.x += dx / l * (.75 - l); b.z += dz / l * (.75 - l); const k = b.vx * dx / l + b.vz * dz / l; if (k < 0) { b.vx -= dx / l * k * 1.2; b.vz -= dz / l * k * 1.2; if (r.oops < 0) { r.oops = 4; G.snd.ui('bad'); G.ui.toast('Sorry! Coming through.', '', 'You'); } } }
    if (!G.ui.blocking && I.consume('jump') && r.hop <= 0) { r.vy = 3.1; G.snd.foot('jump', 1); } r.vy -= 9.81 * dt; r.hop = Math.max(0, r.hop + r.vy * dt); if (!r.hop && r.vy < -1.5) this.spray(b, 14); if (!r.hop) r.vy = Math.max(0, r.vy);
    const v = Math.hypot(b.vx, b.vz), q = spotAt(b.x, b.z), turn = angDiff(was, b.yaw) / Math.max(dt, .001), push = Math.hypot(wx, wz) > .1; P.p.set(q[0], this.y + LIFT + r.hop, q[1]); P.yaw = b.yaw + TURN; P.speed = v; if (v > 2) P.cy += angDiff(P.cy, P.yaw + Math.PI) * damp(.9, dt);
    this.cut += (clamp(-turn * v * .055, -.42, .42) - this.cut) * damp(9, dt); P.person.root.rotation.set(0, P.yaw, this.cut, 'YXZ'); P.person.play(r.hop ? 'Jump_Loop' : push && v > .3 ? 'Walk_Loop' : 'Idle_Loop', .3, .55 + v * .05);
    if ((this.step -= dt * (push ? 1 : .4)) < 0 && v > 1 && !r.hop) { this.step = .62; G.snd.event('step_snow', clamp(v / 14, .12, .4), 1.7); } if (Math.abs(this.cut) > .16 && !r.hop && v > 3) this.spray(b, 1);
    // stars
    const k = STARS[r.next]; if (r.going) r.t += dt; if (k && Math.hypot(b.x - k[0], b.z - k[1]) < REACH + .2) { r.going = true; r.next++; G.snd.ui('hoop'); if (r.next === STARS.length) { r.going = false; this.done(r); } }
    this.stars.forEach((m, i) => { m.visible = i >= r.next; const nxt = i === r.next; m.scale.setScalar(nxt ? 1.35 + Math.sin(G.t * 5) * .12 : .7); m.rotation.y = G.t * 1.6 + i; }); if (r.next < STARS.length) this.hud.show('Ice Village', r.going ? r.t.toFixed(1) : 'Ready', `${r.next} of ${STARS.length} stars`);
  }
  private spray(b: Skate, n: number) { const [x, z] = spotAt(b.x, b.z); for (let i = 0; i < n; i++) this.dust!.add({ x, y: this.y + .04, z, vx: (Math.random() - .5) * 2, vy: .5 + Math.random(), vz: (Math.random() - .5) * 2, s: .04, e: .16, T: .4, c: [.94, .97, 1], a: .5, g: 4, drag: 1 }); }
  private making = false;
  private others(dt: number, on: boolean) {
    if (!on) { if (this.folk) for (const f of this.folk) f.p.root.visible = false; return; }
    if (!this.folk && !this.making) { this.making = true; void Promise.all(OTHERS.map(() => Person.make(someone()))).then(L => { this.folk = L.map((p, i) => { G.scene.add(p.root); p.play('Idle_Loop', 0); p.update(.1); lace(p); p.play('Walk_Loop', 0, .5); p.update(i * .4); return { p, o: OTHERS[i], x: 0, z: 0 }; }); }).catch(() => { }); }
    for (const f of this.folk ?? []) { const q = lane(G.t, ...f.o), [x, z] = spotAt(q.x, q.z), R = f.p.root; f.x = q.x; f.z = q.z; R.visible = true; R.position.set(x, this.y + LIFT, z); R.rotation.set(.05, q.yaw + TURN, Math.sin(G.t * 1.6 + f.o[2] * 9) * .05, 'YXZ'); f.p.setLod(far(x, z) < 26 ? 0 : 1); f.p.update(dt); }
  }
  /** Ice, boards, posts and roof, lights, the rental hut, benches and a sign. Everything is built around the middle of the ice and turned as one. */
  private build() {
    const g = this.g = new THREE.Group(), T = G.world.T, k = new Kit(); let hi = -99; for (let i = -1; i <= 1; i += .25) for (let j = -1; j <= 1; j += .125) hi = Math.max(hi, T.at(...spotAt(i * HX, j * HZ))); this.y = hi + .1; g.position.set(MID[0], this.y, MID[1]); g.rotation.y = TURN; const G0 = (x: number, z: number) => T.at(...spotAt(x, z)) - this.y;
    const S = new THREE.Shape(), a = HX, b = HZ, q = ROUND; S.moveTo(-a + q, -b); S.lineTo(a - q, -b); S.absarc(a - q, -b + q, q, -Math.PI / 2, 0); S.lineTo(a, b - q); S.absarc(a - q, b - q, q, 0, Math.PI / 2); S.lineTo(-a + q, b); S.absarc(-a + q, b - q, q, Math.PI / 2, Math.PI); S.lineTo(-a, -b + q); S.absarc(-a + q, -b + q, q, Math.PI, Math.PI * 1.5);
    const ice = new THREE.Mesh(new THREE.ShapeGeometry(S, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#dcebf4', roughness: .16, metalness: .04, side: THREE.BackSide, map: scratches() })); ice.receiveShadow = true; g.add(ice);
    const L = S.getPoints(9); for (let i = 0; i + 1 < L.length; i++) { const p = L[i], n = L[i + 1], l = p.distanceTo(n), m = Math.max(1, Math.ceil(l / 1.6)); for (let j = 0; j < m; j++) { const u = (j + .5) / m, x = p.x + (n.x - p.x) * u, z = p.y + (n.y - p.y) * u, r = Math.atan2(-(n.y - p.y), n.x - p.x); if (Math.abs(x - GATE[0]) < .2 && Math.abs(z - GATE[1]) < .85) continue; const w = l / m + .02; k.box(w, 1.5, .07, { p: [x, .3, z], r: [0, r, 0], c: '#eef1f2', g: .5 }); k.box(w, .07, .13, { p: [x, 1.07, z], r: [0, r, 0], c: '#2b5d8c', g: .5 }); k.box(w, .2, .085, { p: [x, .12, z], r: [0, r, 0], c: '#e0b43a', g: .5 }); } }
    // a white roof on posts, open at the sides, with strings of lights along the edges and across
    const px = a + .75, top = 4.3, peak = 6.3, bulbs: [number, number, number][] = []; for (const s of [-1, 1]) { for (let i = 0; i <= 4; i++) { const z = -b - .4 + (2 * b + .8) * i / 4, y0 = G0(s * px, z); k.cyl(.07, .07, top - y0, { p: [s * px, (top + y0) / 2, z], c: '#c9ced2', g: .4, m: .5 }, 10); k.cyl(.2, .24, .35, { p: [s * px, y0 + .17, z], c: '#8f9499', g: .9 }, 10); } k.box(.1, .12, 2 * b + 1, { p: [s * px, top, 0], c: '#c9ced2', g: .4, m: .5 }); for (let i = 0; i <= 44; i++) bulbs.push([s * (px + .06), top - .16 - .16 * Math.abs(Math.sin(i / 44 * Math.PI * 4)), -b - .4 + (2 * b + .8) * i / 44]); }
    for (let i = 0; i <= 4; i++) { const z = -b - .4 + (2 * b + .8) * i / 4, w = Math.hypot(px, peak - top); for (const s of [-1, 1]) k.box(w, .08, .08, { p: [s * px / 2, (top + peak) / 2, z], r: [0, 0, -s * Math.atan2(peak - top, px)], c: '#c9ced2', g: .4, m: .5 }); if (i % 2 === 0 || i === 1 || i === 3) for (let j = 1; j < 14; j++) { const x = -px + 2 * px * j / 14; bulbs.push([x, top + .1 - Math.sin(j / 14 * Math.PI) * .5, z]); } }
    { const w = px + .3, h = peak + .06, e = top - .04, z = b + .7, p = [-w, e, -z, 0, h, -z, 0, h, z, -w, e, z, 0, h, -z, w, e, -z, w, e, z, 0, h, z], o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setIndex([0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6]); o.computeVertexNormals(); const m = new THREE.Mesh(o, new THREE.MeshStandardMaterial({ color: '#f3f5f7', roughness: .8, side: THREE.DoubleSide, transparent: true, opacity: .9 })); m.receiveShadow = true; g.add(m); }
    bulbs.forEach(([x, y, z], i) => k.sph(.05, { p: [x, y, z], c: BULBS[i % 5], g: .3, e: 2.4 }, 6));
    // the hut with skates on its shelves, facing the gate, a rubber mat between them, and benches along the boards
    { const [x, z] = HUT, y = G0(x, z), W = '#7a4a32'; k.box(2.2, .12, 3.4, { p: [x, y + .06, z], c: '#6b5a48', g: .9 }); k.box(.08, 2.5, 3.4, { p: [x + 1.06, y + 1.3, z], c: W, g: .85 }); for (const s of [-1.66, 1.66]) k.box(2.2, 2.5, .08, { p: [x, y + 1.3, z + s], c: W, g: .85 }); k.box(.5, 1, 3.3, { p: [x - .85, y + .6, z], c: '#8d5b3d', g: .85 }); k.box(.66, .06, 3.4, { p: [x - .88, y + 1.12, z], c: '#d9c09a', g: .6 }); k.box(2.9, .1, 3.9, { p: [x - .12, y + 2.62, z], r: [0, 0, .09], c: '#33506b', g: .8 });
      for (let i = 0; i < 3; i++) { k.box(.32, .04, 3.2, { p: [x + .86, y + 1.15 + i * .42, z], c: '#d9c09a', g: .7 }); for (let j = 0; j < 7; j++) { const c = i === 1 ? '#f2f2f2' : '#23272c', q = z - 1.35 + j * .45; for (const o of [-.07, .07]) { k.box(.2, .14, .08, { p: [x + .82, y + 1.27 + i * .42, q + o], c, g: .5 }); k.box(.24, .025, .015, { p: [x + .82, y + 1.185 + i * .42, q + o], c: '#cfd6da', g: .2, m: .9 }); } } }
      k.box(1.7, .02, 3, { p: [(GATE[0] + x - 1.1) / 2 + .1, y + .025, GATE[1]], c: '#2a2d30', g: .95 }); sign(g, 'SKATES', 2.4, .42, x - 1.22, y + 2.32, z, -Math.PI / 2); }
    for (const z of [-4.6, -1.2, 2.2]) { const x = a + 1.5, y = G0(x, z); k.box(.42, .06, 1.9, { p: [x, y + .46, z], c: '#a9743f', g: .8 }); for (const s of [-.75, .75]) k.box(.38, .44, .07, { p: [x, y + .22, z + s], c: '#3c4146', g: .7 }); }
    const m = new THREE.Mesh(k.geo(), KM); m.castShadow = m.receiveShadow = true; g.add(m); sign(g, 'WINTER ICE VILLAGE', 8.6, 1, 0, top + .55, -b - .75, Math.PI);
    // stars to pick up
    const o: [number, number][] = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .14 : .32, u = i * Math.PI / 5; return [Math.sin(u) * r, Math.cos(u) * r]; }), star = new THREE.ExtrudeGeometry(new THREE.Shape(o.map(e => new THREE.Vector2(...e))), { depth: .08, bevelEnabled: false }).translate(0, 0, -.04), gold = new THREE.MeshStandardMaterial({ color: '#ffd24a', roughness: .3, metalness: .4, emissive: '#c98a10', emissiveIntensity: .7 }); this.stars = STARS.map(([x, z]) => { const e = new THREE.Mesh(star, gold); e.position.set(x, .75, z); e.scale.setScalar(.7); e.visible = false; g.add(e); return e; });
    G.scene.add(g);
  }
  private solid(on: boolean) {
    for (const c of this.cols) G.phys.removeCollider(c, false); this.cols = []; if (!on) return; const add = (x: number, z: number, a: number, h: number, b: number, r = 0, up = 0) => { const [X, Z] = spotAt(x, z); this.cols.push(G.phys.createCollider(G.R.ColliderDesc.cuboid(a, h, b).setTranslation(X, this.y + h - .4 + up, Z).setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, TURN + r, 0))).setCollisionGroups(grp(CG.PROP, 0xffff)))); };
    for (const s of [-1, 1]) { add(s * HX, 0, .06, .9, HZ - ROUND + .6); add(0, s * HZ, HX - ROUND + .6, .9, .06); for (const q of [-1, 1]) add(s * (HX - ROUND * .3), q * (HZ - ROUND * .3), ROUND * .62, .9, .06, s * q * Math.PI / 4); for (let i = 0; i <= 4; i++) add(s * (HX + .75), -HZ - .4 + (2 * HZ + .8) * i / 4, .12, 2.4, .12); }
    add(...HUT, 1.1, 1.4, 1.7); for (const z of [-4.6, -1.2, 2.2]) add(HX + 1.5, z, .22, .4, .95);
  }
}
/** How far skates lift someone off the ice. */ const LIFT = .07;
let pair: THREE.BufferGeometry | undefined;
/** Puts white skates on somebody's feet, whatever way their foot bones point. Gives back what takes them off. */
function lace(p: Person) {
  if (!pair) { const k = new Kit(); k.rbox(.13, .15, .345, .045, { p: [0, -.03, .075], c: '#f1f1ee', g: .45 }).cyl(.06, .066, .12, { p: [0, .05, -.01], c: '#f1f1ee', g: .45 }, 10).box(.115, .02, .33, { p: [0, -.11, .075], c: '#2a2c30', g: .6 }); for (const z of [-.05, .13]) k.box(.03, .03, .03, { p: [0, -.13, z], c: '#aeb6bb', g: .3, m: .8 }); k.box(.008, .03, .36, { p: [0, -.155, .075], c: '#d6dde1', g: .15, m: 1 }); pair = k.geo(); }
  p.root.updateWorldMatrix(true, true); const R = p.root.getWorldQuaternion(new THREE.Quaternion()), L = ['foot_l', 'foot_r'].flatMap(n => { const b = p.bones[n]; if (!b) return []; const m = new THREE.Mesh(pair!, KM), s = b.getWorldScale(new THREE.Vector3()); m.quaternion.copy(b.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(R)); m.scale.setScalar(1 / (s.x || 1)); m.castShadow = true; m.frustumCulled = false; b.add(m); return [m]; }); return () => { for (const m of L) m.removeFromParent(); };
}
/** Thin white lines that blades leave. */
function scratches() { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!; x.fillStyle = '#f4f9fc'; x.fillRect(0, 0, 512, 512); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { x.strokeStyle = r() < .5 ? '#ffffff' : '#c3d6e2'; x.globalAlpha = .25 + r() * .4; x.lineWidth = .6 + r(); x.beginPath(); x.arc(r() * 512, r() * 512, 40 + r() * 300, r() * 6, r() * 6 + .7); x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.12, .12); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function sign(g: THREE.Group, t: string, w: number, h: number, x: number, y: number, z: number, yaw: number) {
  const c = document.createElement('canvas'), W = c.width = 1024, H = c.height = Math.round(1024 * h / w), q = c.getContext('2d')!; q.fillStyle = '#1d4568'; q.fillRect(0, 0, W, H); q.strokeStyle = '#dff1fb'; q.lineWidth = H * .05; q.strokeRect(H * .08, H * .08, W - H * .16, H * .84); q.fillStyle = '#f4fbff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `900 ${H * .56}px system-ui, sans-serif`; q.fillText(t, W / 2, H * .53, W * .92);
  const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; const e = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: m, roughness: .7, emissive: '#ffffff', emissiveMap: m, emissiveIntensity: .25 })); e.position.set(x, y, z); e.rotation.y = yaw; g.add(e); const b = e.clone(); b.material = new THREE.MeshStandardMaterial({ color: '#2a4660', roughness: .8 }); b.rotation.set(0, yaw + Math.PI, 0); g.add(b);
}
export const iceRink = new Ice();
