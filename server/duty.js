// Port Angeles: the jobs of duty_rules.js on a server, and what a browser may ask of them.
import { TOWN, where } from './crew.js';
import * as rules from './duty_rules.js';
import { isObj } from './validate.js';

export { AGAIN_MS, COME_MS, QUIET_MS, RIDE_MS, SHOW_MS, WAIT_MS } from './duty_rules.js';
export const placeName = (x, z) => rules.placeName(x, z, TOWN.houses);
export class Duty extends rules.Rules { constructor(ground, radio = false) { super(ground, TOWN.houses, radio); } }
/** One request from member m on server c. Returns the answer, and whether everyone should hear the new state. */
export function onDuty(c, m, d, now) {
  const D = c.duty, no = [{ ok: false, err: 'bad' }, false], ans = r => [r, r.ok]; if (!isObj(d)) return no; const shut = p => { const o = c.members.get(p); return !!o && o !== m && c.apart(m, o); };
  if (d.op === 'state') return [{ ok: true, view: D.view(m.pid, shut) }, false]; if (d.op === 'start') return ans(D.start(m.pid, d.job)); if (d.op === 'stop') return [{ ok: true }, D.stop(m.pid, now)];
  if (d.op === 'call') return ans(![...D.on].some(([p, o]) => !shut(p) && o.job === (where(m)?.kind === 'car' ? 'tow' : 'taxi')) ? { ok: false, err: 'none' } : D.call(m.pid, where(m), d.x, d.z, now)); if (d.op === 'take') { const r = Number.isInteger(d.id) && D.all.get(d.id); return !r || shut(r.who) ? [{ ok: false, err: 'gone' }, false] : ans(D.take(m.pid, d.id, now)); }
  if (d.op === 'town') return ans(D.town(m.pid, now)); if (d.op === 'hop') return ans(D.hop(m.pid, where(m), now)); if (d.op === 'quit') return ans(D.quit(m.pid, now)); if (d.op === 'bump') return [{ ok: D.bump(m.pid) }, false];
  return no;
}
