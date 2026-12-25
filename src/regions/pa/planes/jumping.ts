/** Jumping out of a plane with a parachute. This takes the player from the plane's door to the ground: a free fall that can be steered, a canopy that opens on the jump key or by itself, and painted targets around
 *  town that pay for landing close to the middle. How it falls and where the targets are is jump.ts. The plane goes home by itself. Other players see it too (src/net/others.ts). */
import * as THREE from 'three';
import { G, angDiff, clamp, damp } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { usd } from '../../../game/econ';
import type { Prompt } from '../../../game/game';
import type { Person } from '../../../npc/chars';
import { miles } from '../../../ui/dom';
import { CG, grp } from '../../../world/world';
import { Hud } from '../events/common';
import type { Mark } from '../town';
import { feet } from './flight';
import { LOW, RINGS, TARGETS, air, drop, leap, nearest, ring, type Fall, type Target } from './jump';

/** Metres: how far off a target's paint and its beam are drawn. */
const SEEN = 3000, V = THREE.Vector3, l = new V(), r = new V();
const best = (t: Target) => G.s.stats['jump:' + t.id];

class Jumping {
  /** On the way down. */ run: Fall | null = null; private chute?: THREE.Group; private hud = new Hud(); private paint = new Map<string, THREE.Group>(); private beam = new THREE.MeshBasicMaterial({ color: '#ff5a00', transparent: true, opacity: .4, depthWrite: false, side: THREE.DoubleSide, fog: false }); private told = false; private blown = 0; private want = 4.2; private cp = 0; private lookT = 0; private stayT = 0; private wide = 0;
  /** Whether a player in a plane at this height above the ground may jump. The plane asks, and lets them out. */
  offer(x: number, y: number, z: number, go: () => void, L: Prompt[]) { if (y - this.below(x, z) < LOW) return; const { t, d } = nearest(x, z); L.push({ label: `Jump out with a parachute${d < 2500 ? ` · ${t.n}, ${miles(d)}` : ''}`, go, d: 9, key: 'ride' }); }
  private below(x: number, z: number) { return Math.max(G.world.T.at(x, z), G.world.meta.lake); }
  /** Out of the door. */
  begin(x: number, y: number, z: number, yaw: number, v: number, up: number) {
    const P = G.player; this.run = leap(x + Math.cos(yaw) * 2.5, y - 1.5, z - Math.sin(yaw) * 2.5, yaw, v, up); P.mode = 'busy'; P.col.setEnabled(false); P.ground = false; this.want = P.want; P.want = Math.max(P.want, 8); P.cp = .3; P.person.play('Emote_Skydive', .2); this.cp = P.cp; this.blown = this.wide = this.lookT = 0; G.snd.event('cloth', 1);
    const K = G.input.label('jump'); if (!this.told) { this.told = true; G.ui.toast(G.input.mode === 'touch' ? 'The stick turns you, and pushing it forward dives. Jump opens the canopy. It opens by itself if you forget.' : `Turn left and right, forward to dive. ${K} opens the canopy. It opens by itself if you forget.`, 'note', 'Skydiving'); }
  }
  /** What is under the player: the ground, the water or a roof. */
  private floor(f: Fall) { const g = this.below(f.x, f.z); if (f.y - g > 90) return g; const h = G.phys.castRay(new G.R.Ray({ x: f.x, y: f.y + 1, z: f.z }, { x: 0, y: -1, z: 0 }), 90, true, undefined, grp(CG.CHAR, CG.BUILD)); return h ? Math.max(g, f.y + 1 - h.timeOfImpact) : g; }
  update(dt: number) {
    if (REGION.id !== 'pa') return; this.targets(); const f = this.run, P = G.player; if (!f) { air.rush = 0; return; }
    // something else moved the player: a fast travel, or a game that began
    if (P.mode !== 'busy' || Math.hypot(P.p.x - f.x, P.p.z - f.z) > 60) { this.end(); return; } if (dt <= 0) return;
    const I = G.input, hold = P.frozen || G.ui.blocking, a = hold ? { x: 0, y: 0 } : I.axis(), pull = { turn: a.x, push: a.y }, was = f.open; let floor = this.floor(f), up = f.y - floor;
    if (!hold && I.consume('jump') && !f.open && f.t > .8) f.open = .01;
    if (G.world.outside(f.x, f.z) && up < 900) { const h = nearest(f.x, f.z).t, w = angDiff(f.yaw, Math.atan2(h.x - f.x, h.z - f.z)); pull.turn = clamp(-w * 2, -1, 1); pull.push = Math.max(0, pull.push); if ((this.wide -= dt) < 0) { this.wide = 20; G.ui.toast('The wind carries you back toward town.', 'note', 'Skydiving'); } }
    const n = Math.max(1, Math.ceil(dt / .02)); let down = false; for (let i = 0; i < n && !down; i++) { const x = f.x, z = f.z; if (up < 40 && !G.world.ready(f.x, f.z)) { f.vx = f.vz = f.vy = 0; break; } /* the ground below is still loading */ drop(f, pull, up, dt / n); if (up < 45) this.wall(f, x, z); floor = this.floor(f); up = f.y - floor; down = up <= 0; }
    if (!was && f.open) { G.snd.event('cloth', 1.4, .6); P.shake = Math.max(P.shake, .25); P.person.play('Emote_Glide', .25); this.chute ??= canopy(); this.chute.visible = true; G.scene.add(this.chute); }
    const v = Math.hypot(f.vx, f.vy, f.vz); air.rush = clamp(v / 55, 0, 1) * (f.open ? .5 : 1); if (down) { f.y = floor; this.land(f); return; }
    P.p.set(f.x, f.y, f.z); P.vis.copy(P.p); P.yaw = f.yaw; P.speed = Math.hypot(f.vx, f.vz); P.ground = false; if (!I.rmb && P.speed > 1) P.cy += angDiff(P.cy, f.yaw + Math.PI) * damp(f.open ? 1.1 : 1.6, dt); if (!f.open && G.set.shake) P.shake = Math.max(P.shake, clamp((v - 30) / 700, 0, .05)); this.pose(P.person, f, a);
    const { t, d } = nearest(f.x, f.z);
    // the camera looks down at a target below, unless the player just moved it
    if (Math.abs(P.cp - this.cp) > .004) this.lookT = 2; this.lookT -= dt; if (this.lookT < 0 && !I.rmb) P.cp += ((f.open && d < 400 ? clamp(Math.atan2(up + 4, d + 6) * .85, .3, 1.05) : .3) - P.cp) * damp(1.2, dt); this.cp = P.cp;
    const k = Math.atan2(t.x - f.x, t.z - f.z) - f.yaw, w = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][Math.round(((k / (Math.PI / 4)) % 8 + 8) % 8) % 8]; this.hud.show(f.open ? 'Under the canopy' : 'Free fall', `${feet(up).toLocaleString('en-US')} ft`, d < 5000 ? `${w} ${t.n} ${d < 300 ? `${Math.round(d * 3.28084)} ft` : miles(d)}` : `${Math.round(v * 2.237)} mph`);
  }
  /** Buildings stop the player from the side: they slide down along the wall. */
  private wall(f: Fall, x: number, z: number) { const dx = f.x - x, dz = f.z - z, d = Math.hypot(dx, dz); if (d < 1e-4) return; const h = G.phys.castRay(new G.R.Ray({ x, y: f.y + 1, z }, { x: dx / d, y: 0, z: dz / d }), d + .5, true, undefined, grp(CG.CHAR, CG.BUILD)); if (!h) return; f.x = x; f.z = z; f.vx *= -.3; f.vz *= -.3; if (G.t - this.blown > 1) { this.blown = G.t; G.snd.fall(.4); } }
  /** Face down in free fall, hanging from the risers under the canopy. */
  private pose(p: Person, f: Fall, a: { x: number; y: number }) {
    // the player's own code stands them upright each frame; it runs before this
    const q = f.open ? .1 + .1 * Math.max(0, a.y) : 1.15 + .3 * Math.max(0, a.y), R = p.root; R.rotation.set(q, f.yaw, f.open ? -a.x * .2 : -a.x * .35, 'YXZ'); R.position.set(f.x - Math.sin(q) * Math.sin(f.yaw), f.y + 1 - Math.cos(q), f.z - Math.sin(q) * Math.cos(f.yaw));
    const c = this.chute; if (c?.visible) { hands(c, p); c.rotation.set(-.12 * Math.max(0, -a.y), f.yaw, -a.x * .25, 'YXZ'); const s = .15 + .85 * f.open; c.scale.set(s, .5 + .5 * f.open, s); }
  }
  /** The server put the player back a little on the way down: they fall on from there. */
  moved(x: number, y: number, z: number) { const f = this.run; if (!f) return false; Object.assign(f, { x, y, z }); G.player.p.set(x, y, z); return true; }
  private end() { this.run = null; air.rush = 0; this.hud.hide(); if (this.chute) this.chute.visible = false; const P = G.player; P.person.root.rotation.set(0, P.yaw, 0); if (P.mode === 'busy') { P.mode = 'foot'; P.col.setEnabled(true); } P.want = this.want; }
  private land(f: Fall) {
    const P = G.player, wet = G.world.T.at(f.x, f.z) < G.world.meta.lake - .3 && f.y <= G.world.meta.lake + .05, hard = -f.vy; this.end(); this.stayT = G.t + 25; /* time to see how close it was */ if (wet) { G.snd.shore('splash', .8); void this.fished(f); return; }
    P.teleport(f.x, f.y + .05, f.z, f.yaw); P.person.once('Jump_Land', undefined, 1.5); G.snd.foot('land', 1.1); P.shake = hard > 4 ? .3 : .12; const N = (k: string) => G.s.stats[k] = (G.s.stats[k] ?? 0) + 1; N('jump:n');
    const { t, d } = nearest(f.x, f.z), q = f.y - this.below(f.x, f.z) < 1 ? ring(d) : undefined, away = `${Math.max(1, Math.round(d * 3.28084))} ${Math.round(d * 3.28084) > 1 ? 'feet' : 'foot'} from the middle`;
    if (q) { const b = best(t), rec = b === undefined || d < b; if (rec) G.s.stats['jump:' + t.id] = Math.round(d * 10) / 10; G.snd.ui('found'); G.econ.money(q.cash, `Parachute jump, ${t.n}`, 'jump:' + t.id); G.econ.xp(q.xp, 'jump:' + t.id); G.ui.banner(q.n, `${t.n[0].toUpperCase()}${t.n.slice(1)}, ${away}${rec && b !== undefined ? '. Your best there' : ''} · +${usd(q.cash)} · +${q.xp} XP`, true); }
    else G.ui.toast(d < 150 ? `${away}. The paint starts at ${Math.round(RINGS.at(-1)!.r * 3.28)}.` : 'Down in one piece. Targets to land on are marked on the map while you fly.', 'note', hard < 3.2 ? 'A soft landing' : 'Landed'); void G.game.save();
  }
  /** Down in the water: a boat brings them to the nearest beach target. */
  private async fished(f: Fall) { const P = G.player; P.teleport(f.x, G.world.meta.lake, f.z, f.yaw); const b = TARGETS.find(t => t.id === 'beach')!; await G.game.travel(b.x, b.z); G.ui.toast('You came down in the water. A skiff picked you up and left you on the beach.', 'note', 'Skydiving'); }

  // ---------------- the targets
  /** Drawn only while they are any use: from a plane in the air, and on the way down. */
  private aloft = false; private targets() {
    const c = G.cam.position, on = !!this.run || this.aloft || G.t < this.stayT; this.aloft = false; for (const t of TARGETS) {
      let g = this.paint.get(t.id); const d = Math.hypot(t.x - c.x, t.z - c.z), show = on && d < SEEN; if (!show) { if (g) g.visible = false; continue; } if (!g) { g = this.draw(t); this.paint.set(t.id, g); G.scene.add(g); } g.visible = true;
      const near = Math.hypot(c.x - t.x, c.y - g.position.y, c.z - t.z); g.children[1].visible = near > 150; }
    this.beam.opacity = .38;
  }
  /** The plane is in the air: called by flying.ts each frame that it is. */
  watch() { this.aloft = true; }
  private draw(t: Target) {
    const g = new THREE.Group(), y0 = G.world.T.at(t.x, t.z), P: number[] = [], C: number[] = [], N = 40, R = [0, 1, 2, 3.3, 4.7, 6, 7.5, 9, 10.5, 12], col = (a: number) => new THREE.Color(a < 2 ? '#ff5a00' : a < 6 ? '#fdfaf0' : a < 10.5 ? '#1557ff' : '#fdfaf0');
    const at = (a: number, r: number) => { const x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, G.world.T.at(t.x + x, t.z + z) - y0 + .14, z]; }; for (let i = 0; i + 1 < R.length; i++) { const c = col((R[i] + R[i + 1]) / 2); for (let j = 0; j < N; j++) { const a = j / N * 6.28319, b = (j + 1) / N * 6.28319, q = [at(a, R[i]), at(b, R[i]), at(b, R[i + 1]), at(a, R[i + 1])]; for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k]); C.push(c.r, c.g, c.b); } } }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); e.computeVertexNormals(); const m = new THREE.Mesh(e, new THREE.MeshStandardMaterial({ color: '#c4c4c4', vertexColors: true, roughness: .95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.receiveShadow = true;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 260, 10, 1, true), this.beam); b.position.y = 130; g.add(m, b); g.position.set(t.x, y0, t.z); g.name = 'target:' + t.id; return g;
  }
  marks(): Mark[] { return this.run || this.shown() ? TARGETS.map(t => ({ x: t.x, z: t.z, n: `Parachute target: ${t.n}${best(t) !== undefined ? ` (best ${Math.round(best(t)! * 3.28084)} ft)` : ''}`, c: '#ff5a00' })) : []; }
  private shown() { return [...this.paint.values()].some(g => g.visible) || G.veh?.cur?.kind === 'plane'; }

  // ---------------- as others see it
  wire(): 'fly' | 'glide' | '' { return this.run ? this.run.open ? 'glide' : 'fly' : ''; }
  /** A canopy over another player who hangs from one. root is where they stand. */
  remote(root: THREE.Object3D, on: boolean, p: Person) { let c = root.userData.canopy as THREE.Group | undefined; if (!on && !c) return; if (!c) { c = canopy(); root.add(c); root.userData.canopy = c; } c.visible = on; if (on) hands(c, p); }
}
/** Puts the risers in a person's hands. */
function hands(c: THREE.Object3D, p: Person) { p.root.updateWorldMatrix(true, true); p.bones.hand_l.getWorldPosition(l); p.bones.hand_r.getWorldPosition(r); l.add(r).multiplyScalar(.5); c.position.copy(c.parent && c.parent !== G.scene ? c.parent.worldToLocal(l) : l); }
/** Nine cells of cloth in an arc, with a rounded nose, and the lines down to two risers. The middle between the hands is 0, 0, 0. */
export function canopy() {
  const g = new THREE.Group(), CELLS = 9, SPAN = .56, RAD = 6.6, CH = 2.5, UP = 4.3, P: number[] = [], C: number[] = [], tint = ['#ff7a3d', '#fbf7ec', '#1f8a8a'].map(c => new THREE.Color(c)), prof: [number, number][] = [[1, .06], [.93, .24], [.7, .36], [.35, .33], [0, .2], [-.4, .1], [-1, 0], [-.4, -.03], [.35, -.03], [.93, -.02], [1, .06]];
  const at = (u: number, [z, h]: [number, number], puff: number): number[] => { const a = u * SPAN, k = RAD + h * (1 + puff * .35); return [Math.sin(a) * k, UP - RAD + Math.cos(a) * k, z * CH / 2 + .35 - Math.abs(u) * .1]; }, SUB = 3;
  for (let i = 0; i < CELLS * SUB; i++) { const a = i / (CELLS * SUB) * 2 - 1, b = (i + 1) / (CELLS * SUB) * 2 - 1, pf = (j: number) => Math.sin((j % SUB) / SUB * Math.PI), c = tint[[0, 1, 2, 1][Math.floor(i / SUB) % 4]]; for (let j = 0; j + 1 < prof.length; j++) { const q = [at(a, prof[j], pf(i)), at(b, prof[j], pf(i + 1)), at(b, prof[j + 1], pf(i + 1)), at(a, prof[j + 1], pf(i))]; for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k]); C.push(c.r, c.g, c.b); } } }
  for (const s of [-1, 1]) for (let j = 1; j + 1 < prof.length - 1; j++) { P.push(...at(s, prof[0], 0), ...at(s, prof[j], 0), ...at(s, prof[j + 1], 0)); for (let k = 0; k < 3; k++) C.push(tint[0].r, tint[0].g, tint[0].b); }
  const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); e.computeVertexNormals(); const m = new THREE.Mesh(e, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide })); m.castShadow = true; m.frustumCulled = false;
  const L: number[] = []; for (const s of [-1, 1]) for (let i = 0; i <= 4; i++) for (const z of [.75, .1, -.75]) { const u = s * (.12 + i * .22); L.push(s * .34, 0, 0, ...at(u, [z, 0], 0)); }
  const n = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(L, 3)), new THREE.LineBasicMaterial({ color: '#d9d4c6' })); n.frustumCulled = false; g.add(m, n); return g;
}
export const jumping = new Jumping();
