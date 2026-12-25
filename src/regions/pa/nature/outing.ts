/** Hikes with friends: at any trailhead, when others are in town, someone can get a group together. The server (server/crew.js) opens it, sees who is where and says when
 *  everybody has reached the next stop, so the quick ones wait for the slow ones. Walking the same trail alone works as before (trails.ts), and a hike with friends counts for that too. */
import * as THREE from 'three';
import type { Crew } from '../../../../server/crew.js';
import { HIKE } from '../../../../server/gigs.js';
import { G } from '../../../core/ctx';
import { usd } from '../../../game/econ';
import type { Prompt } from '../../../game/game';
import { h, miles } from '../../../ui/dom';
import { did } from '../life/life';
import { races } from '../races';
import { together } from '../together';
import type { Mark, Thing } from '../town';
import { work } from '../work';
import { HIKES } from './ground';
import { walking } from './log';

/** Metres from a trailhead that offer it. */ const HEAD = 14;
const hikeOf = (on: string) => HIKES.find(q => q.id === on);
class Outing implements Thing {
  private box?: HTMLElement; private beam?: THREE.Mesh; private seen = ''; private at = 0; private id = 0; private paid = 0; private lobby = 0;
  /** The hike the player is on with others. */
  get run(): Crew | undefined { const M = together.mine; return M?.k === 'hike' && M.phase === 'run' ? M : undefined; }
  init() {
    together.sides.hike = { about: on => { const q = hikeOf(on); return q ? { n: q.n, x: q.p[0], z: q.p[1] } : null; }, bring: c => `Meet at the ${hikeOf(c.on)?.n} trailhead. It is on your map.`, busy: () => !!this.run };
    this.box = h('div', 'race sh'); this.box.style.cssText = 'display:none;padding:8px 14px;border-radius:10px;background:rgba(18,40,50,.55)'; document.getElementById('ui')!.append(this.box);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 60, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ff8a3c', transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false })); this.beam.visible = false; G.scene.add(this.beam);
  }
  prompts(L: Prompt[]) {
    if (!together.company || !walking()) return; const p = G.player.p, q = HIKES.find(e => Math.hypot(e.p[0] - p.x, e.p[1] - p.z) < HEAD); if (!q) return; const M = together.busy;
    if (M) { if (M.k === 'hike' && M.on === q.id && M.phase === 'open') L.push({ label: `${M.host === G.net.pid ? 'Set off' : 'Waiting to set off'}: ${q.n} (${M.who.length} of you)`, go: () => void together.wait(M), d: .5 }); return; }
    if (races.run || work.run) return; const O = together.list.find(c => c.k === 'hike' && c.on === q.id && together.free(c));
    L.push(O ? { label: `Join ${together.name(O.host)}: ${q.n}`, go: () => void together.join(O), d: .5 } : { label: `Hike it with friends: ${q.n}`, go: () => void together.open('hike', q.id), d: .5 });
  }
  private show(t: string, a: string, b: string, c: string) { this.box!.style.display = ''; if (t === this.seen) return; this.seen = t; this.box!.replaceChildren(h('small', '', a), h('b', '', b), h('small', '', c)); }
  update() {
    const M = together.mine?.k === 'hike' ? together.mine : undefined, p = G.player.p; if (!M || M.phase === 'over' || M.phase === 'count') { if (this.box!.style.display !== 'none' && (this.lobby || this.id)) this.box!.style.display = 'none'; this.beam!.visible = false; this.lobby = 0; if (M?.phase === 'over' && this.paid !== M.id) { this.paid = M.id; this.end(M); } this.id = 0; return; }
    const q = hikeOf(M.on)!; if (M.phase === 'open') { this.lobby = M.id; const { t, sub } = together.waiting(M); this.show(t + sub, q.n, t, sub); return; }
    const i = M.stops.findIndex(s => !s.done), s = M.stops[i]; if (!s) return; if (this.id !== M.id) { this.id = M.id; this.at = i; this.lobby = 0; G.snd.ui('found'); G.ui.toast(`Off you go. ${HIKE.rests - 1} stops, and everybody waits for everybody.`, 'note', q.n); }
    if (i !== this.at) { this.at = i; G.snd.ui('good'); G.ui.toast(`Everybody made it to stop ${i - 1}. ${i === M.stops.length - 1 ? 'Next is the end of the trail.' : 'On to the next one.'}`, '', q.n); }
    const d = Math.hypot(s.x - p.x, s.z - p.z), me = together.me(M)!, late = M.who.filter(w => !w.here && w.pid !== G.net.pid).map(w => together.name(w.pid)), there = M.who.filter(w => w.here).map(w => together.name(w.pid));
    const T = me.here ? late.length ? `Waiting for ${late.join(', ')}` : 'All here' : `${miles(d)} to stop ${i} of ${M.stops.length - 1}`, sub = me.here ? 'Look around while you wait' : there.length ? `${there.join(', ')} ${there.length > 1 ? 'are' : 'is'} there already` : together.names(M);
    this.show(T + sub, q.n, T, sub); this.beam!.visible = d > 6; if (this.beam!.visible) this.beam!.position.set(s.x, G.world.T.at(s.x, s.z) + 30, s.z);
  }
  /** What the server worked out: the same for everybody who walked at least half of it. */
  private end(M: Crew) {
    const q = hikeOf(M.on)!, made = together.me(M)?.done ?? 0, w = M.res; if (!w || !made) { G.ui.banner(w ? `${q.n} done` : 'Time is up', w ? 'You joined too late for a share this time.' : 'The hike was not finished.', true); return; }
    G.snd.ui('found'); did('wild', 1); G.econ.money(w.base + w.tip, `Hike with friends: ${q.n}`, 'hike:' + q.id); G.ui.banner(q.n, `${w.n > 1 ? `You walked it together, all ${w.n} of you.` : 'You walked it to the end.'}\n+${usd(w.base + w.tip)}`, true); void G.game.save();
  }
  marks(): Mark[] { const M = this.run, s = M?.stops.find(q => !q.done); return s ? [{ x: s.x, z: s.z, n: `${hikeOf(M!.on)!.n}: ${s.n.toLowerCase()}`, c: '#ff8a3c' }] : []; }
}
export const outing = new Outing();
