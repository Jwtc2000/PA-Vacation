/** Coming to Port Angeles by ferry and bus: whoever sailed from Edmonds steps off the 123 at Gateway Transit Center, and the bus drives on. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G } from '../../core/ctx';
import { REGION } from '../../core/region';
import { CG, grp } from '../../world/world';
import { busMaker, FLOOR, LEN, WID, type BusView } from '../../vehicles/busmodel';
import { cameFrom } from '../travel';
import { LANE, loadTransit, pointAt, rightOf, signOf, type Pattern } from './transit';

/** Seconds: standing in the open door, the step down, the bus waiting, and when it is gone. */
const HOLD = 1.4, STEP = 1.5, GO = 7, GONE = 40;
class Arrival {
  private t = 0; private v: BusView; private body: RAPIER.RigidBody; private m = new THREE.Matrix4(); private done = false; private s0: number; private want = 0;
  constructor(private p: Pattern, s: number, sign: string) { this.s0 = s; this.v = busMaker()(); this.v.sign(sign); this.v.next.text('Gateway Transit Center'); G.scene.add(this.v.g); this.body = G.phys.createRigidBody(G.R.RigidBodyDesc.kinematicPositionBased()); G.phys.createCollider(G.R.ColliderDesc.cuboid(WID / 2, 1.4, LEN / 2).setTranslation(0, 1.6, 0).setCollisionGroups(grp(CG.CAR, CG.CHAR)), this.body); this.place(0); const P = G.player; P.mode = 'busy'; P.col.setEnabled(false); this.want = P.want; P.want = 3; P.cy = this.v.g.rotation.y - Math.PI / 2 + .75; /* seen from the pavement, looking at the open door */ }
  private place(d: number) { const T = G.world.T, s = this.s0 + d, f = pointAt(this.p, s + LEN * .4), k = pointAt(this.p, s - LEN * .4) ?? f; if (!f || !k) return false; const yaw = Math.hypot(f.x - k.x, f.z - k.z) > 1 ? Math.atan2(f.x - k.x, f.z - k.z) : f.yaw, at = rightOf((f.x + k.x) / 2, (f.z + k.z) / 2, yaw, LANE), yf = T.at(f.x, f.z), yk = T.at(k.x, k.z), g = this.v.g; g.position.set(at.x, (yf + yk) / 2, at.z); g.rotation.set(-Math.atan2(yf - yk, LEN * .8), yaw, 0, 'YXZ'); g.updateMatrixWorld(); this.m.copy(g.matrixWorld); this.body.setNextKinematicTranslation(g.position); this.body.setNextKinematicRotation(new THREE.Quaternion().setFromEuler(g.rotation)); return true; }
  /** False once the bus has gone. */
  update(dt: number) {
    const P = G.player, t = this.t += dt; this.v.doors(t < GO - 1.2 ? 1 : Math.max(0, (GO - t) / 1.2));
    if (!this.done) { // down from the front door onto the pavement
      const k = THREE.MathUtils.smoothstep((t - HOLD) / STEP, 0, 1), x = -.8 - 1.7 * k, o = new THREE.Vector3(x, FLOOR, 4.6).applyMatrix4(this.m), low = P.floor(o.x, o.y + 1, o.z, 4); if (x < -1.35) o.y = Math.max(low, o.y - (x + 1.35) / -1.15 * (o.y - low)); P.yaw = this.v.g.rotation.y - Math.PI / 2; P.carry(o.x, o.y, o.z); P.person.root.position.copy(o); P.person.root.rotation.set(0, P.yaw, 0); P.person.play(t > HOLD && k < 1 ? 'Walk_Loop' : 'Idle_Loop', .2);
      if (k >= 1) { this.done = true; P.mode = 'foot'; P.col.setEnabled(true); P.want = this.want || 4.2; P.teleport(o.x, P.floor(o.x, o.y + 1, o.z, 5), o.z, P.yaw); G.ui.banner('Port Angeles', 'Gateway Transit Center'); G.ui.toast('One ferry and one long bus ride later, you made it. The water is a block north, the mountains are the other way.', 'note', 'Welcome to PA'); }
    }
    if (t < GO) return true; const u = t - GO, d = u < 9 ? .55 * u * u : 44.5 + 9.9 * (u - 9); if (t < GONE && this.place(d)) { for (const w of this.v.wheels) w.rotation.x = d / .48 * (w.parent!.userData.flip as number); return true; }
    this.v.g.removeFromParent(); G.phys.removeRigidBody(this.body); return false;
  }
}
let it: Arrival | null = null, asked = false;
export const arrival = { update(dt: number) {
  if (cameFrom() !== 'edmonds' || !G.playing) return; if (it) { if (!it.update(dt)) it = null; return; } if (asked) return; asked = true;
  void loadTransit(REGION.data).then(d => { const at = d.stops.findIndex(s => /Gateway Transit Center/.test(s[1])); for (const r of d.routes) if (r.n === '123') for (const p of r.pats) { const k = p.stops.find((q, i) => q[0] === at && i < p.stops.length - 1); if (k) { it = new Arrival(p, Math.max(k[1], LEN * .45), signOf(r, p)); return; } } }).catch(e => console.warn('No arrival bus:', e));
} };
