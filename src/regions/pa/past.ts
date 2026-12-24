/** Another time, drawn instead of today: a scene of its own that borrows the sun, the sea, the mountains and the player from the game's. While it is on, src/main.ts draws it in place of the town.
 *  The set stands on open water, and the far view is drawn from where the same corner is on today's map, so the mountains and the Hook are where they belong. */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { REGION } from '../../core/region';
import { livePlace } from '../live';

class Past {
  scene: THREE.Scene | null = null; private lent: THREE.Object3D[] = []; private eye = new THREE.PerspectiveCamera(); private off = new THREE.Vector3(); private hour = 9; private decl = 0; private was = 12;
  get on() { return !!this.scene; }
  /** A scene in today's town that needs its own hour and fog (light/light.ts): the hour, and how thick the fog is. The clock carries on underneath. */ evening: { hour: number; fog: number } | null = null; /** Moves the camera after the player's own has read the mouse, for a scene that needs a better view (light/light.ts). */ view: (() => void) | null = null; private day: number | null = null;
  /** x, z: from the set to the same place today. hour and decl (how far north the sun is, in degrees, which is the season) set the light. */
  enter(scene: THREE.Scene, x: number, z: number, hour: number, decl: number) {
    const S = G.world.sky, P = G.player; this.leave(); this.scene = scene; this.off.set(x, 0, z); this.was = G.s.hour; this.hour = hour; this.decl = decl / 57.2958;
    scene.fog = G.scene.fog; this.lent = [S.sun, S.sun.target, S.hemi, S.sea, P.person.root, ...P.light ? [P.light, P.light.target] : []]; scene.add(...this.lent); document.getElementById('ui')?.classList.add('past');
  }
  leave() {
    if (!this.scene) return; G.scene.add(...this.lent); this.scene.fog = null; this.scene.environment = null; this.scene = null; this.lent = []; if (!livePlace(REGION, G.set.live)) G.s.hour = this.was; document.getElementById('ui')?.classList.remove('past');
  }
  /** Right after the game has read its clock, which it does every frame. */
  time() {
    const E = this.evening; if (E) { this.day ??= G.s.hour; G.s.hour = E.hour; const S = G.world.sky; S.weather = 'fog'; S.cur.fog = E.fog; S.cur.cloud = .85; S.cur.rain = S.cur.snow = 0; } else if (this.day !== null) { if (!livePlace(REGION, G.set.live) && !G.net.on) G.s.hour = this.day; this.day = null; G.game.weather(); }
    if (!this.scene) return; G.s.hour = this.hour; const S = G.world.sky; S.sol = { ...S.sol, decl: this.decl };
  }
  /** After the game's own update and right before drawing: the far view from the other place, without today's houses. */
  frame() {
    const s = this.scene, w = G.world; if (!s) return; s.environment = G.scene.environment; s.environmentIntensity = G.scene.environmentIntensity; w.sky.sea.visible = true;
    const e = this.eye; e.copy(G.cam, false); e.position.copy(G.cam.position).add(this.off); w.far.update(w.sky, e, 420, G.t); w.far.town(false);
  }
}
export const past = new Past();
