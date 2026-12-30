/** Riding along in another player's helicopter: three seats beside and behind the pilot. A player walks up while it stands, gets in, and goes where it goes. They can get out whenever it stands, or jump with a
 *  parachute. Nothing goes through the server but where they are, as mode 'plane' with INSIDE for the number and their seat, and each screen puts them in the nearest helicopter. */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import type { Prompt } from '../../../game/game';
import type { Other } from '../../../net/others';
import type { State } from '../../../net/proto';
import type { Person } from '../../../npc/chars';
import { INSIDE, cab } from '../duty';
import type { Thing } from '../town';
import { FLEET, isCopter } from './flight';
import { planes } from './flying';
import { jumping } from './jumping';

/** Where people sit, the top of the cushion: the pilot, beside them, and the two behind. */
export const SEATS: [number, number, number][] = [[-.36, .98, .78], [.36, .98, .78], [-.36, .98, -.5], [.36, .98, -.5]];
/** Metres: how near one gets in, and how far from a passenger's own place their helicopter may be drawn (both are a little behind, each by its own delay). The hips are HIPS above the soles in the sitting clip. */
const REACH = 3.6, APART = 90, HIPS = .47, at = new THREE.Vector3();
/** Sits someone in a seat of a helicopter's group. */
export function sitUp(p: Person, g: THREE.Object3D, s: [number, number, number]) { p.play('Sitting_Idle_Loop', .2); g.updateWorldMatrix(true, false); p.root.position.set(s[0], s[1] - HIPS, s[2]).applyMatrix4(g.matrixWorld); g.getWorldQuaternion(p.root.quaternion); }
/** The helicopter somebody flies, as drawn here. */
const flown = (o?: Other) => o?.s?.mode === 'plane' && o.s.car !== INSIDE && isCopter(FLEET[o.s.car ?? 0] ?? '') ? o.craft : undefined;
/** The first seat that nobody has. */
export const seat = (taken: number[]) => [1, 2, 3].find(i => !taken.includes(i)) ?? 0;

class Riders implements Thing {
  /** Riding along: with whom, in which seat, and how the helicopter last moved. */ inside: { by: string; name: string; seat: number; lost: number; x: number; y: number; z: number; yaw: number; vx: number; vy: number; vz: number; ground: boolean } | null = null;
  private want = 4.2; private with = new Map<string, string>(); private mates = new Set<string>();
  /** Who sits in the helicopter that this player flies: '' for the player's own. */
  private seated(by: string) { return [...this.with].filter(([, b]) => b === by).map(([pid]) => ({ pid, seat: G.others.map.get(pid)?.s?.paint ?? 0 })); }

  prompts(L: Prompt[]) {
    const P = G.player; if (REGION.id !== 'pa' || this.inside || P.mode !== 'foot' || G.veh.cur || cab.inside || !G.net?.on) return;
    for (const [pid, o] of G.others.map) { const g = flown(o); if (!g || !o.s!.ground || o.sp > 1) continue; const p = g.position, d = Math.hypot(p.x - P.p.x, p.z - P.p.z); if (d > REACH || Math.abs(p.y - P.p.y) > 2) continue; const free = seat(this.seated(pid).map(q => q.seat)); L.push({ label: free ? `Ride along with ${o.name}` : `${o.name}'s helicopter is full`, go: () => { if (free) this.enter(pid, free); }, d: -3 }); }
  }
  private enter(by: string, n: number) {
    const o = G.others.map.get(by), g = flown(o), P = G.player; if (!g || this.inside) return; if (G.carry.busy) G.carry.drop(false); const p = g.position; this.inside = { by, name: o!.name, seat: n, lost: 0, x: p.x, y: p.y, z: p.z, yaw: g.rotation.y, vx: 0, vy: 0, vz: 0, ground: true };
    P.mode = 'busy'; P.v.set(0, 0, 0); P.speed = 0; P.col.setEnabled(false); this.want = P.want; P.want = Math.max(P.want, 9); P.first = false; P.carry(p.x, p.y, p.z); G.snd.ui('found'); G.ui.toast('Sit back. Get out whenever it stands, or jump with a parachute from high up.', 'note', `With ${o!.name}`);
  }
  /** Back on their own feet, wherever something else put them. */
  private end() { const P = G.player; this.inside = null; P.want = this.want; P.person.root.rotation.set(0, P.yaw, 0); if (P.mode === 'busy') { P.mode = 'foot'; P.col.setEnabled(true); P.person.play('Idle_Loop', .2); } }
  /** Out of the door: beside it on the ground, under a parachute in the air. */
  private out() {
    const o = this.inside; if (!o) return; const P = G.player; this.end(); if (!o.ground) { jumping.begin(o.x, o.y, o.z, o.yaw, Math.cos(o.yaw) * o.vz + Math.sin(o.yaw) * o.vx, o.vy); return; }
    const s = planes.beside(o, [[1.8, .3], [-1.8, .3], [1.8, -1.2], [-1.8, -1.2], [2.6, .3], [-2.6, .3], [0, 4]]) ?? { x: o.x + Math.cos(o.yaw) * 1.8, y: planes.under(o.x + Math.cos(o.yaw) * 1.8, o.y, o.z - Math.sin(o.yaw) * 1.8), z: o.z - Math.sin(o.yaw) * 1.8 }; P.teleport(s.x, s.y, s.z, o.yaw);
  }
  /** The pilot is no longer flying it. */
  private over(o: Other | undefined) {
    const i = this.inside!; if (i.ground) { G.ui.toast(`${i.name} got out.`, 'note'); this.out(); return; }
    // after a crash the pilot is back at the field on foot, and so is everybody else
    const s = o?.s, P = G.player; if (s?.mode === 'foot' && Math.hypot(o!.x - i.x, o!.z - i.z) > 20) { this.end(); P.teleport(o!.x + 1.2, planes.under(o!.x + 1.2, o!.y, o!.z), o!.z, o!.yaw); P.shake = .9; G.snd.crash(.8); G.ui.toast('That was not a landing. Everybody is fine, and back where the helicopter lives.', 'warn'); return; }
    G.ui.toast(s ? `${i.name} left the helicopter up here. Good thing you wear a parachute.` : `${i.name} is gone, and the helicopter too. Good thing you wear a parachute.`, 'warn'); this.out();
  }
  /** While riding along nothing else is on offer. */
  aboard(L: Prompt[]) {
    const o = this.inside; if (!o) return false; if (o.ground) L.push({ label: 'Get out', go: () => this.out(), d: 0 }); else { const J: Prompt[] = []; jumping.offer(o.x, o.y, o.z, () => this.out(), J); for (const { label, go } of J) L.push({ label, go, d: 0 }); } return true;
  }
  /** Once every helicopter has been placed for this frame (main.ts): puts everybody who rides along in their seat, the player too. */
  late(dt: number) {
    if (REGION.id !== 'pa') return; this.mine(dt); const own = isCopter(planes.cur?.type ?? '') ? planes.cur!.group : undefined;
    for (const pid of this.with.keys()) if (G.others.map.get(pid)?.s?.car !== INSIDE || G.others.map.get(pid)?.s?.mode !== 'plane') this.with.delete(pid);
    for (const [pid, o] of G.others.map) {
      const s = o.s; if (s?.mode !== 'plane' || s.car !== INSIDE || !o.person) continue; const craft = (by: string) => by ? flown(G.others.map.get(by)) : own, far = (g?: THREE.Object3D) => g ? Math.hypot(g.position.x - s.x, g.position.y - s.y, g.position.z - s.z) : Infinity;
      let by = this.with.get(pid); if (by === undefined || far(craft(by)) > APART) { by = undefined; let d = 25; for (const k of ['', ...G.others.map.keys()]) { const e = far(craft(k)); if (e < d) { d = e; by = k; } } if (by === undefined) this.with.delete(pid); else this.with.set(pid, by); }
      const g = by === undefined ? undefined : craft(by); if (g) { sitUp(o.person, g, SEATS[Math.min(3, Math.max(1, s.paint ?? 1))]); at.copy(o.person.root.position); o.x = at.x; o.y = at.y - .35; o.z = at.z; } o.person.root.visible = o.seen && o.dist < 200;
    }
    const now = new Set(own ? this.seated('').map(q => q.pid) : []); for (const p of now) if (!this.mates.has(p)) G.ui.toast(`${G.others.map.get(p)!.name} is riding along.`, 'note', 'Helicopter'); this.mates = now;
  }
  private mine(dt: number) {
    const i = this.inside; if (!i) return; const P = G.player, o = G.others.map.get(i.by), g = flown(o);
    if (P.mode !== 'busy' || Math.hypot(P.p.x - i.x, P.p.z - i.z) > 60) { this.end(); return; } // something else moved the player: a fast travel, or a game that began
    if (!g) { if (o?.s || (i.lost += dt) > 1.5) this.over(o); return; } i.lost = 0; const p = g.position, far = Math.hypot(p.x - i.x, p.y - i.y, p.z - i.z) > 60;
    if (dt > 0 && !far) { const k = 1 - Math.exp(-6 * dt); i.vx += ((p.x - i.x) / dt - i.vx) * k; i.vy += ((p.y - i.y) / dt - i.vy) * k; i.vz += ((p.z - i.z) / dt - i.vz) * k; } i.x = p.x; i.y = p.y; i.z = p.z; i.yaw = g.rotation.y; i.ground = !!o!.s!.ground;
    // two who got in at once: the one whose name on the wire comes later moves over
    const others = this.seated(i.by), clash = others.find(q => q.seat === i.seat && q.pid < G.net.pid); if (clash) { const n = seat(others.map(q => q.seat)); if (!n) { G.ui.toast('Somebody else took the last seat.', 'note'); this.out(); return; } i.seat = n; }
    P.carry(p.x, p.y, p.z); P.yaw = i.yaw; P.ground = i.ground; P.speed = Math.hypot(i.vx, i.vz); sitUp(P.person, g, SEATS[i.seat]); P.person.root.visible = true;
  }
  /** For this player's packet (src/net/others.ts). */
  wire(): Partial<State> | null { return this.inside ? { mode: 'plane', car: INSIDE, paint: this.inside.seat } : null; }
}
export const riders = new Riders();
