/** The holding cell at the county courthouse, where the jail is in life. Made up, and small: a bunk, a sink, a bench, and bars with an officer behind them.
 *  Getting out takes either the fine or a little patience, so that somebody without money is never stuck. The room stands inside the hollow courthouse and exists only while somebody sits in it. Local to each player. */
import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { G, clamp } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import type { Prompt } from '../../../game/game';
import { usd } from '../../../game/econ';
import type { Person } from '../../../npc/chars';
import { CG, grp } from '../../../world/world';
import { COURT, place } from '../courthouse';

/** Seconds to sit out instead of paying, by stars. */ export const TERM = [0, 20, 40, 60];
/** The room, in the courthouse's own frame: its middle, half its width and depth, height, and where the bars stand (towards the officer). */
const ROOM = { x: 9, z: -11, w: 2.7, d: 2.6, h: 2.9, bars: 1.1, y: 2 };
/** On the walk in front of the steps. */ const OUT: [number, number] = [0, 7.5];
const SAYS = ['Make yourself at home. Not too much.', 'The sink works. Mostly.', 'There’s coffee. It’s for us.', 'Somebody scratched “the chowder is good” in that wall. They were right.'];
const at = (u: number, v: number): [number, number] => place(ROOM.x + u, ROOM.z + v);
/** Is this inside the courthouse's walls? Nobody has any business there without the cell around them. */
export function within(x: number, z: number) { const X = x - COURT.x, Z = z - COURT.z, a = X * COURT.dx + Z * COURT.dz, b = -X * COURT.dz + Z * COURT.dx; return Math.abs(a) < COURT.half && b < 0 && b > -COURT.deep; }

class Jail {
  /** Somebody sits in it. */ on = false; private left = 0; private fine = 0; private done: (() => void) | null = null; private g: THREE.Group | null = null; private walls: RAPIER.Collider[] = []; private guard: Person | null = null; private y = 0; private busy = false;
  get here() { return REGION.id === 'pa'; }
  private build() {
    const g = this.g = new THREE.Group(), yaw = Math.atan2(-COURT.dz, COURT.dx), q = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, [cx, cz] = at(0, 0), { w: W, d: D, h: H, bars: B } = ROOM; this.y = G.world.T.at(...place(0, 2.5)) + ROOM.y; g.position.set(cx, this.y, cz); g.rotation.y = yaw;
    const mats = new Map<string, THREE.MeshStandardMaterial>(), mat = (c: string, e = .22, m = 0) => mats.get(c) ?? mats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: .8, metalness: m, emissive: c, emissiveIntensity: e })).get(c)!;
    const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, solid = false, e?: number, m?: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, e, m)); o.position.set(x, y + h / 2, z); o.receiveShadow = true; g.add(o); if (solid) { const [X, Z] = at(x, z); this.walls.push(G.phys.createCollider(G.R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(X, this.y + y + h / 2, Z).setRotation(q).setCollisionGroups(grp(CG.BUILD, 0xffff)).setFriction(.9))); } };
    box(0, -.3, 0, 2 * W + .4, .3, 2 * D + .4, '#7a7f80', true); box(0, H, 0, 2 * W + .4, .2, 2 * D + .4, '#cfd0c8', true); for (const s of [-1, 1]) { box(s * (W + .1), 0, 0, .2, H, 2 * D + .4, '#b9c2b8', true); box(s * (W + .005), 0, 0, .03, 1.15, 2 * D, '#5f7f86'); box(0, 0, s * (D + .1), 2 * W, H, .2, '#b9c2b8', true); box(0, 0, s * (D + .005), 2 * W, 1.15, .03, '#5f7f86'); }
    for (let i = 0; i <= 36; i++) box(-W + i * W / 18, 0, B, .035, H, .035, '#3c4348', false, .1, .6); for (const y of [.15, 1.05, 2.1]) box(0, y, B, 2 * W, .07, .06, '#3c4348', false, .1, .6); box(.9, .95, B, .2, .26, .1, '#565e63', false, .1, .6);
    { const [X, Z] = at(0, B); this.walls.push(G.phys.createCollider(G.R.ColliderDesc.cuboid(W, H / 2, .06).setTranslation(X, this.y + H / 2, Z).setRotation(q).setCollisionGroups(grp(CG.BUILD, 0xffff)))); }
    box(-W + .45, .42, -1, .85, .08, 2, '#4b5358', true); box(-W + .45, .5, -1, .8, .13, 1.95, '#6d86a0'); box(-W + .45, .63, -1.75, .6, .1, .38, '#dfe2dc'); for (const z of [-1.9, -.1]) box(-W + .45, 0, z, .8, .42, .06, '#4b5358'); // the bunk
    box(W - .28, .72, -1.9, .5, .16, .42, '#d5d9d8', true); box(W - .28, 0, -1.9, .14, .72, .14, '#aeb4b4'); box(W - .1, 1, -1.9, .1, .22, .05, '#8f9698', false, .1, .7); box(W - .24, 0, -.3, .4, .45, 1.5, '#8a6a48', true);
    box(0, H - .06, -.6, 1.4, .05, .3, '#fff6dd', false, 1.6); box(0, H - .06, 1.9, 1, .05, .25, '#fff6dd', false, 1.6); box(1.9, 0, 2.1, .9, .76, .6, '#8a6a48'); box(1.8, .76, 2.1, .3, .22, .2, '#f1ead8'); // the desk out front, and its coffee
    G.scene.add(g);
  }
  private raze() { if (this.g) { this.g.removeFromParent(); this.g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); this.g = null; } for (const c of this.walls) G.phys.removeCollider(c, false); this.walls = []; if (this.guard) this.guard.root.visible = false; this.guard = null; }
  /** Brings the player in. guard stands at the bars; done runs once they are back in the street. */
  async enter(stars: number, fine: number, guard: Person, done: () => void) {
    if (this.on) return; this.on = this.busy = true; this.done = done; this.fine = fine; const P = G.player, S = G.game; S.scene = true;
    try { await G.ui.fade(true); if (P.mode === 'sit') P.stand(); G.rag.up(); /* a bench or a fall would take them straight back to the street */ this.build(); const [x, z] = at(0, -.6), yaw = Math.atan2(at(0, 1)[0] - x, at(0, 1)[1] - z); P.teleport(x, this.y + .05, z, yaw); P.cy = yaw + Math.PI; await G.ui.wait(() => G.world.ready(x, z), 15000); P.teleport(x, this.y + .05, z, yaw); this.guard = guard; const [a, b] = at(-.5, 1.75); guard.root.position.set(a, this.y, b); guard.root.rotation.set(0, yaw + Math.PI, 0); guard.root.visible = true; guard.play('Idle_Loop', .1); await G.ui.fade(false); } finally { S.scene = false; this.busy = false; }
    this.left = TERM[stars]; G.ui.bark(guard.root, SAYS[(Math.random() * SAYS.length) | 0]);
  }
  private async leave(pay: boolean) {
    if (this.busy) return; if (pay) { if (G.s.money < this.fine) return; G.econ.money(-this.fine, 'Fine, paid at the jail'); } this.busy = true; const [x, z] = place(...OUT); await G.game.travel(x, z); this.raze(); const o = place(0, OUT[1] + 5); G.player.yaw = Math.atan2(o[0] - x, o[1] - z); G.player.cy = G.player.yaw + Math.PI; this.on = this.busy = false; this.done?.(); this.done = null; G.ui.toast(pay ? 'Paid in full. Off you go, and drive like your grandmother is watching.' : 'Time served. Nothing to pay.', 'note'); void G.game.save();
  }
  /** Somebody whose game was closed while they sat here starts outside. */
  mend() { const p = G.player.p; if (this.here && !this.on && within(p.x, p.z) && p.y < G.world.T.at(...place(0, 2.5)) + 9) { const [x, z] = place(...OUT); G.player.teleport(x, G.world.T.at(x, z) + .1, z); } }
  update(dt: number) {
    if (!this.on || this.busy) return; this.guard?.update(dt); this.left = Math.max(0, this.left - dt); const P = G.player.p, [x, z] = at(0, 0); if (Math.hypot(P.x - x, P.z - z) > 9) { /* a bus or the map took them away: gone is gone */ this.raze(); this.on = false; this.done?.(); this.done = null; }
  }
  prompts(L: Prompt[]) {
    if (!this.on || this.busy) return; L.length = 0; const n = Math.ceil(this.left); if (!n) L.push({ label: 'Walk out, time served', go: () => void this.leave(false), d: 0 }); else if (G.s.money >= this.fine) L.push({ label: `Pay ${usd(this.fine)} and leave, or wait ${n} s`, go: () => void this.leave(true), d: 0 }); else L.push({ label: `Time to serve: ${n} s`, go: () => {}, d: 0 });
  }
  /** After the sky has set the light: no rain in here, and lamps instead of the sun. */
  light() { if (!this.g) return; G.world.sky.shelter(); G.scene.environmentIntensity = clamp(G.scene.environmentIntensity, 1.1, 1.6); }
}
export const jail = new Jail();
