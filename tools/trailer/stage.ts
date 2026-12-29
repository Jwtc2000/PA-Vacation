/** Page side of the trailer (film.mjs loads it through the dev server): the floating camera, the clock, the light, and a cast of stand-ins.
 *  Stand-ins are drawn by the game's own code for other players (src/net/others.ts), so whatever one player can see another do, a stand-in can do here. Nothing in the game itself is changed. */
import * as THREE from 'three';
import { G } from '../../src/core/ctx';
import { Other } from '../../src/net/others';
import type { State } from '../../src/net/proto';
import type { Look } from '../../src/npc/chars';
import { WIRE } from '../../src/vehicles/models';
import { FLEET } from '../../src/regions/pa/planes/flight';
import { past } from '../../src/regions/pa/past';

declare global { interface Window { VT: number; stage: typeof stage } }
export interface Shot { p: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number; /** Where the game thinks the player is, which is what it loads the town around. */ at?: THREE.Vector3; hour: number; light?: number }
type Act = (t: number) => Partial<State> & { x: number; z: number; yaw: number } | null;

const V = new THREE.Vector3();
export const ground = (x: number, z: number) => G.world.T.at(x, z);
/** The highest solid thing under a point: decks and roofs count. */
export function floor(x: number, z: number, from = 200) { const y = ground(x, z), h = G.phys.castRay(new G.R.Ray({ x, y: y + from, z }, { x: 0, y: -1, z: 0 }), from + 2, true); return h ? Math.max(y, y + from - h.timeOfImpact) : y; }
export const carId = (n: string) => WIRE.indexOf(n as never), planeId = (n: string) => FLEET.indexOf(n as never);

class Stage {
  shot: Shot | null = null; private hourWrap = false; private bright = 1; cast = new Map<string, { o: Other; act: Act }>();
  /** Takes the camera away from the player, who becomes an unseen point that the town loads around. */
  begin() { this.bright = G.r.toneMappingExposure;
    const P = G.player; P.person.root.visible = false; P.col.setEnabled(false); P.mode = 'busy'; G.sec.crime = () => { };
    past.view = () => this.aim();
    if (!this.hourWrap) { this.hourWrap = true; const S = G.world.sky, up = S.update.bind(S); S.update = (h, dt, p, c) => up(this.shot?.hour ?? h, dt, p, c); }
  }
  private aim() {
    const s = this.shot, c = G.cam, P = G.player; P.person.root.visible = false; if (!s) return; G.r.toneMappingExposure = this.bright * (s.light ?? 1); c.position.copy(s.p); c.position.y = Math.max(c.position.y, Math.max(ground(s.p.x, s.p.z), G.world.meta.lake) + 1); c.up.set(0, 1, 0); c.lookAt(s.look); if (s.roll) c.rotateZ(s.roll);
    if (c.fov !== s.fov) { c.fov = s.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  /** Before each step of the game. */
  put(s: Shot) { this.shot = s; const P = G.player, a = s.at ?? s.p; P.mode = 'busy'; P.speed = 0; P.p.set(a.x, Math.max(ground(a.x, a.z), G.world.meta.lake), a.z); P.v?.set?.(0, 0, 0); G.s.hour = s.hour; }
  async join(id: string, look: Look, act: Act) { const o = new Other({ pid: 'cast:' + id, slot: 0, name: id, look, on: true }, document.createElement('div')); this.cast.set(id, { o, act }); G.others.map.set('cast:' + id, o); await o.dress(look); return o; }
  leave(id: string) { this.cast.get(id)?.o.free(); this.cast.delete(id); G.others.map.delete('cast:' + id); }
  play(t: number) { for (const { o, act } of this.cast.values()) { const s = act(t); if (s) o.feed({ t: G.net.now(), y: ground(s.x, s.z), clip: 'Idle_Loop', rate: 1, mode: 'foot', ground: true, talk: false, busy: false, away: false, drift: false, flip: 0, lean: 0, push: 0, trick: 0, pitch: 0, wall: 0, wn: 0, wd: 0, body: false, ...s }); } }
  /** How much of the town is still on its way. */
  owing() { const s = G.world.stats(); return s.pending + s.queue; }
}
export const stage = new Stage(); window.stage = stage; Object.assign(window, { THREE, V, ground, floor, carId, planeId });
