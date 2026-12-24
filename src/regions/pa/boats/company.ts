/** Orcas and boats. A motor going fast near a pod sends it down; drifting, idling along or paddling, a boat can keep them company, which goes into the Field Guide once a day. */
import { G } from '../../../core/ctx';
import { miles } from '../../../ui/dom';
import { fresh, log } from '../nature/log';
import { PODS, SCARES, whaleAt } from '../shore/orcas';
import { WHALES } from './float';
import { boats } from './boating';

const HEAD = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
/** The way to go from one place to another, in words. North is -z. */
export const bearing = (dx: number, dz: number) => HEAD[(Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) + 8) % 8];
class Company {
  /** Seconds each pod still stays down. */ private shy = PODS.map(() => 0); private with = 0; private look = 0; private said = -1e9; private hint = 45; private done = false;
  constructor() { SCARES.push(pod => this.shy[pod] > 0); }
  update(dt: number) {
    for (const i of this.shy.keys()) this.shy[i] = Math.max(0, this.shy[i] - dt); if ((this.look -= dt) > 0) return; const step = .25 - this.look; this.look = .25;
    const r = boats.cur, me = r ? { x: r.pos.x, z: r.pos.z, v: Math.hypot(boats.going.vx, boats.going.vz), id: r.type } : null, L = [...me ? [me] : [], ...boats.others()]; if (!L.length) return; const t = G.transit.clock; let close = false, far = Infinity, to = '';
    for (const pod of PODS.keys()) {
      const w = whaleAt(pod, 0, t); if (!w) continue; for (const b of L) { const d = Math.hypot(b.x - w.x, b.z - w.z); if (b === me && d < far) { far = d; to = bearing(w.x - b.x, w.z - b.z); } if (d > WHALES.near) continue; if (b.id === 'skiff' && b.v > WHALES.slow) { this.shy[pod] = WHALES.shy; if (b === me && G.t - this.said > 40) { this.said = G.t; G.ui.toast('The orcas dove. Go slowly within 300 yards of them and they will come back up.', 'note', 'Too fast'); } } else if (b === me && d < WHALES.close && !this.shy[pod]) close = true; }
    }
    if (!me) return; if (close) { this.with += step; if (this.with > WHALES.stay && !this.done) { this.done = true; if (fresh('boat')) log('In good company', 'You kept slow and quiet, and the orcas let you come along. Written in your log.', 60, 30, true); } } else if (far > WHALES.near) { this.with = 0; this.done = false; }
    if (this.hint > 0 && (this.hint -= step) <= 0 && far > WHALES.near && far < 6000) G.ui.toast(`There are orcas about ${miles(far)} to the ${to}. Keep slow when you get near.`, 'note', 'Word on the radio');
  }
}
export const company = new Company();
