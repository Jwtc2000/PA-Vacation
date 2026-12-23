/** Flying on foot in creative mode. The fly key starts and stops it; the move keys go level in the direction the camera faces, jump climbs, walk
 *  slowly descends, sprint goes faster. Walls and roofs still stop you. Coming down onto the ground lands you. player.ts calls step() in place of walking. */
import * as THREE from 'three';
import { G, angDiff, clamp, damp, lerp } from '../core/ctx';
import type { Player } from '../player/player';
import { alone } from './alone';

/** Metres a second: level and climbing, normal and with sprint held. Highest point above the ground, in metres. */
export const SPEED = { go: 14, fast: 60, climb: 9, dash: 32 }, CEILING = 900;
/** The speed asked for, from the stick (x right, y ahead), the way the camera looks (Player.cy) and the climb keys (-1 to 1). */
export function want(x: number, y: number, cy: number, up: number, fast: boolean) { const s = fast ? SPEED.fast : SPEED.go, sn = Math.sin(cy), cs = Math.cos(cy); return { x: (-sn * y + cs * x) * s, y: clamp(up, -1, 1) * (fast ? SPEED.dash : SPEED.climb), z: (-cs * y - sn * x) * s }; }

class Fly {
  on = false; private told = false; private lean = 0;
  toggle() {
    if (this.on) { this.stop(); return; } const P = G.player; if (!alone() || G.rag.down) return; if (G.veh.cur) G.veh.leave(true); if (P.mode === 'sit') P.stand(); if (P.mode !== 'foot') return;
    this.on = true; P.ground = false; P.v.y = Math.max(P.v.y, 5); P.fall = 0; this.lean = 0; G.snd.foot('jump', 1); const L = (a: 'jump') => G.input.label(a);
    if (!this.told) { this.told = true; G.ui.toast(`${L('jump')} goes up, ${L('walk' as 'jump')} goes down, ${L('sprint' as 'jump')} is faster. ${L('fly' as 'jump')} stops flying.`, 'note', 'Flying'); }
  }
  stop() { this.on = false; }
  /** Moves a flying player. False when they are not flying, and walk as usual. */
  step(P: Player, dt: number, free: boolean) {
    if (!this.on) return false; if (P.rag || !alone()) { this.stop(); return false; }
    const I = G.input, T = G.world.T, sea = G.world.meta.lake, a = free ? I.axis() : { x: 0, y: 0 }, up = free ? (I.held('jump') ? 1 : 0) - (I.held('walk') ? 1 : 0) + I.pad.rt - I.pad.lt : 0, w = want(a.x, a.y, P.cy, up, free && I.held('sprint')), k = damp(4.5, dt), v = P.v;
    if (P.p.y > T.at(P.p.x, P.p.z) + CEILING) w.y = Math.min(w.y, 0); v.set(lerp(v.x, w.x, k), lerp(v.y, w.y, damp(6, dt)), lerp(v.z, w.z, k));
    const m = P.move(new THREE.Vector3(v.x * dt, v.y * dt, v.z * dt)), down = P.ground && up < 0; for (const c of ['x', 'y', 'z'] as const) if (Math.abs(m[c]) < Math.abs(v[c] * dt) * .5) v[c] = m[c] / dt;
    // far from the player there is no solid ground yet, and nobody flies under water
    const ty = T.at(P.p.x, P.p.z), wet = ty < sea, low = wet ? sea + .15 : ty + .02; if (P.p.y < low) { const q = v.clone(); P.carry(P.p.x, low, P.p.z); v.set(q.x, Math.max(0, q.y), q.z); }
    P.speed = Math.hypot(v.x, v.z); P.fall = 0; P.wr.on = false; P.ground = false; if (P.speed > .8) P.yaw += angDiff(P.yaw, Math.atan2(v.x, v.z)) * damp(9, dt); else if (P.first) P.yaw += angDiff(P.yaw, P.cy + Math.PI) * damp(9, dt);
    if (down && !wet) { P.ground = true; v.set(0, 0, 0); this.stop(); G.snd.foot('land', .8); }
    const r = P.person.root; this.lean = lerp(this.lean, this.on ? clamp(P.speed / SPEED.fast, 0, 1) * .3 : 0, damp(6, dt)); P.person.play(P.speed > 2 ? 'Swim_Fwd_Loop' : 'Swim_Idle_Loop', .3, P.speed > 2 ? .6 : .8); P.vis.copy(P.p); r.position.copy(P.p); r.rotation.set(this.lean, P.yaw, 0); return true;
  }
}
export const fly = new Fly();
