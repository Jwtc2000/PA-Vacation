/** Stand-ins at a target practice pull-off (src/regions/pa/backroads/practice.ts). The game lets one player shoot, themselves; here every shooter gets a copy of that game to hold, fed with an imaginary player in their place, so rifle, bow, arrows and falling cans are the real ones. */
import * as THREE from 'three';
import { G } from '../../src/core/ctx';
import { practice } from '../../src/regions/pa/backroads/practice';
import { BENCH, TARGETS, toMap, type Arm, type V3 } from '../../src/regions/pa/backroads/range';
import type { Pad } from '../../src/regions/pa/backroads/gravel';
import { ground, stage } from './stage';
type Hidden = { init(): Promise<void>; update(dt: number): void; on: unknown; lanes: unknown; target(): V3; tip: THREE.Vector3; holes: THREE.InstancedMesh };
const none = { free() { } }, elsewhere = { get: () => none, values: () => [], set() { }, delete() { } };
export interface Shots { arm: Arm; u: number; v: number; /** When, in film seconds, and at which entry of TARGETS. */ at: [number, number][] }
export class Marksman {
  private g!: Hidden; private me = Object.create(null) as Record<string, unknown>; private t = -99;
  constructor(private id: string, private s: Pad, private c: Shots) { }
  place() { const [x, z] = toMap(this.s, this.c.u, this.c.v); return { x, z, y: ground(x, z), yaw: this.s.yaw + (this.c.arm === 'bow' ? -1.15 : -.35) }; }
  async init() { this.g = new (practice.constructor as unknown as new () => Hidden)(); await this.g.init(); this.g.lanes = elsewhere; (window as unknown as { practice: unknown }).practice = practice; }
  /** After the stand-ins have moved: raises the arms, and pulls the trigger when its time has come. */
  step(t: number, dt: number, i: number) {
    const o = stage.cast.get(this.id)?.o, lane = practice.lanes.get(i), G2 = G as unknown as { player: unknown; input: { lmb: boolean } }; if (!o?.person || !o.s || !lane) return; const c = this.c, p = this.place(), next = c.at.find(a => a[0] >= t - .12) ?? c.at[c.at.length - 1], T = TARGETS[next[1]], [x, z] = toMap(this.s, T.u, T.v), goal: V3 = [x, ground(x, z) + T.y, z];
    const yaw = Math.atan2(x - p.x, z - p.z), up = Math.atan2(goal[1] - p.y - 1.4, Math.hypot(x - p.x, z - p.z)), old = this.me; const cy0 = old.cy as number | undefined, k = cy0 === undefined ? 1 : 1 - Math.exp(-dt * 7), cy = cy0 === undefined ? yaw + Math.PI : cy0 + Math.atan2(Math.sin(yaw + Math.PI - cy0), Math.cos(yaw + Math.PI - cy0)) * k;
    const me = Object.create(G.player) as Record<string, unknown>; for (const [n, v] of Object.entries({ p: new THREE.Vector3(p.x, p.y, p.z), person: o.person, mode: 'foot', cy, cp: -up + .02, yaw: old.yaw ?? p.yaw, speed: 0, first: false, crouch: { on: true }, frozen: false, rag: null, shake: 0 })) Object.defineProperty(me, n, { value: v, writable: true, enumerable: true });
    this.me = me; if (!this.g.on) this.g.on = { s: this.s, lane, arm: c.arm, left: 99, score: 0, hits: 0, end: 0 }; (this.g.on as { lane: unknown }).lane = lane; this.g.target = () => goal;
    const down = c.arm === 'rifle' ? c.at.some(a => a[0] > t - dt && a[0] <= t) : c.at.some(a => t > a[0] - .95 && t < a[0]), P = G.player, was = G.input.lmb; G2.player = me; G2.input.lmb = down; try { this.g.update(dt); } finally { G2.player = P; G2.input.lmb = was; }
  }
}
export { BENCH };
