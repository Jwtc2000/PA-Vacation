/** Creative mode, for playing alone: fly (fly.ts), spawn vehicles and physics props (props.ts), and take them away again. The menu is in menu.ts.
 *  Nothing here is saved or sent: other players could not see it, so joining them clears what was spawned. main.ts calls update(). */
import * as THREE from 'three';
import { G } from '../core/ctx';
import { CG, grp } from '../world/world';
import { CARS } from '../vehicles/models';
import { push } from '../vehicles/hit';
import { alone } from './alone';
import { fly } from './fly';
import { SPECS, props } from './props';
import { creativeMenu } from './menu';

const V = THREE.Vector3, CARS_OUT = 24;
interface Made { n: string; car: boolean; /** Takes it away. False when it is already gone. */ undo: () => boolean }
class Creative {
  private made: Made[] = []; private n = 0; private told = false;
  get count() { return this.made.length; }
  /** Where the camera points, up to `far` metres from the player and at least `near`: the spot, and whether it is on something or in the air. */
  private aim(near: number, far: number) {
    const P = G.player, d = G.cam.getWorldDirection(new V()), o = P.p.clone().setY(P.p.y + 1.5), h = G.phys.castRay(new G.R.Ray(o, d), far, true, undefined, grp(CG.CHAR, CG.TERRAIN | CG.BUILD), P.col), p = o.clone().addScaledVector(d, h ? h.timeOfImpact : far), fx = -Math.sin(P.cy), fz = -Math.cos(P.cy);
    if (h) p.addScaledVector(d, -.05); const flat = Math.hypot(p.x - P.p.x, p.z - P.p.z); if (flat < near && Math.abs(p.y - P.p.y) < 3) { p.x = P.p.x + fx * near; p.z = P.p.z + fz * near; } return { p, air: !h };
  }
  prop(id: string) {
    if (!alone()) return false; const s = SPECS[id], P = G.player, z = props.model(id).size, r = Math.hypot(z.x, z.z) / 2, yaw = P.cy + Math.PI; let { p, air } = this.aim(r + 1.1, 11 + r);
    if (s.ramp) { p.y = P.floor(p.x, p.y + 1.5, p.z, 400); if (p.y < G.world.meta.lake) return this.no('A ramp needs dry ground.'); } else { const y = P.floor(p.x, p.y + .6, p.z, 40) + z.y / 2 + .03; p.y = air ? Math.max(p.y, y) : y; props.room(id, p, yaw); }
    const t = props.spawn(id, p, yaw); this.add({ n: s.n, car: false, undo: () => props.remove(t) }); G.snd.foot('land', .6); return true;
  }
  /** Parks a vehicle in front of the player, side on, in the nearest free spot. */
  vehicle(id: string, color: number) {
    if (!alone()) return false; const P = G.player, W = G.world, small = id === 'scooter' || id === 'bike', l = small ? .9 : CARS[id].len / 2, w = small ? .35 : CARS[id].w / 2, rot = P.cy + Math.PI + Math.PI / 2, { p, air } = this.aim(small ? 1.05 : w + 1.3, small ? 1.15 : 3.3) /* close enough to get in without a walk */, me = G.veh.solidOf(), top = (air ? P.p.y : p.y) + 1.2; // looked for from just above, so not on the roof of a bus shelter
    const ok = (x: number, z: number): number | null => {
      const y = P.floor(x, top, z, 1000), b = { x, y, z, yaw: rot, l: l + .15, w: w + .15 }; if (y < W.meta.lake + .1 || W.outside(x, z) || Math.hypot(W.T.at(x + 1, z) - W.T.at(x - 1, z), W.T.at(x, z + 1) - W.T.at(x, z - 1)) > 1.6) return null;
      if (push(b, { x: P.p.x, y: P.p.y, z: P.p.z, yaw: rot, l: .4, w: .4 }) || me && push(b, me) || G.veh.solids(x, z, 16).some(o => push(b, o))) return null;
      return G.phys.intersectionWithShape({ x, y: y + 1.05, z }, new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), rot), new G.R.Cuboid(w, .55, l), undefined, grp(CG.CHAR, CG.BUILD | CG.PROP), P.col) ? null : y;
    };
    let at: [number, number, number] | null = null; for (let r = 0; r <= 24 && !at; r += 1.5) { const n = r ? Math.ceil(r * 3) : 1; for (let i = 0; i < n && !at; i++) { const a = rot + i / n * Math.PI * 2, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, y = ok(x, z); if (y !== null) at = [x, y, z]; } }
    if (!at) return this.no('No room for that here. Try a street or a parking lot.'); const [x, y, z] = at;
    if (small) { const kind = id as 'scooter' | 'bike'; G.veh.putSmall(kind, '#f2d31b', color % 6)(x, y, z, rot); this.add({ n: id, car: false, undo: () => { const s = G.veh.pickable(x, y, z, .6, kind); s?.take(); return !!s; } }); }
    else { const own = `creative:${this.n++}`; G.veh.park(id, color, x, y, z, rot, own); this.add({ n: CARS[id].name, car: true, undo: () => { if (G.veh.cur && G.veh.owned === own) G.veh.leave(true); G.veh.shove?.settle(); return G.veh.unpark(own); } }); const c = this.made.filter(m => m.car); if (c.length > CARS_OUT) { c[0].undo(); this.made.splice(this.made.indexOf(c[0]), 1); } }
    G.snd.foot('land', .8); return true;
  }
  private no(t: string) { G.ui.toast(t, 'warn'); return false; }
  private add(m: Made) { this.made.push(m); }
  /** Takes away the newest thing that is still there. */
  undo() { for (let m = this.made.pop(); m; m = this.made.pop()) if (m.undo()) { G.ui.toast(`Removed: ${m.n}`); return; } G.ui.toast('Nothing left to remove.', 'note'); }
  clear() { for (const m of this.made.splice(0).reverse()) m.undo(); props.clear(); }
  update(dt: number) {
    const I = G.input, open = !G.ui.blocking && !G.player.frozen; props.update(dt);
    if (G.net.on) { fly.stop(); if (this.made.length || props.list.length) this.clear(); }
    else if (alone()) { if (!this.told) { this.told = true; G.ui.toast(`${I.label('creative')} spawns vehicles and props. ${I.label('fly')} flies.`, 'note', 'Creative'); } if (open) { if (I.consume('fly')) fly.toggle(); if (I.consume('undo')) this.undo(); if (I.consume('creative')) creativeMenu(G.ui); } }
  }
}
export const creative = new Creative();
