/** Crab pots dropped from a boat: anywhere in the harbour or the strait with water enough, one buoy each. They fill like the ones at the fishing spots (trade/sea.ts), and hold more in deep water. */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import type { Prompt } from '../../../game/game';
import { usd } from '../../../game/econ';
import { buoy, drop } from '../trade/models';
import { landed } from '../trade/fishing';
import { nowMs } from '../life/life';
import { POT, haul } from '../trade/sea';
import { T } from '../trade/save';
import type { Mark } from '../town';
import { holds, potAt, potPlace } from './float';

/** Metres: how near the buoy has to be to haul, how far apart pots go, and the least water. Slower than this to handle one. */
const REACH = 4.2, APART = 15, LEAST = 2, SLOW = 2;
class Pots {
  private floats = new Map<string, THREE.Mesh>(); private look = 0; private asked = false;
  private depth(x: number, z: number) { return G.world.meta.lake - G.world.T.at(x, z); }
  private mine() { return T().out.flatMap(o => { const at = potPlace(o.at); return at ? [{ o, x: at[0], z: at[1] }] : []; }); }
  prompts(L: Prompt[]) {
    const r = G.veh.cur; if (!r || Math.abs(r.speed) > SLOW) return; const t = T(), p = r.pos, near = this.mine().map(q => ({ ...q, d: Math.hypot(q.x - p.x, q.z - p.z) })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < REACH) { const m = Math.floor((nowMs() - near.o.t) / 6e4); L.push({ label: m < POT.least ? `Crab pot: down ${m} min, too soon` : `Haul the crab pot (${m < 60 ? `${m} min` : `${Math.floor(m / 60)} h`})`, go: () => this.haul(near.o), d: 1 }); return; }
    const free = t.pots - t.out.length, d = this.depth(p.x, p.z); if (free > 0 && d >= LEAST && !(near && near.d < APART)) L.push({ label: `Drop a crab pot (${free} left, ${usd(POT.bait)} of bait)`, go: () => this.sink(p.x, p.z, r.yaw), d: 2 });
  }
  private sink(x: number, z: number, yaw: number) {
    const t = T(); if (t.out.length >= t.pots) return; const X = x + Math.cos(yaw) * 1.8, Z = z - Math.sin(yaw) * 1.8, d = this.depth(X, Z); if (d < LEAST) { G.ui.toast('Too shallow here. Try further out.', 'note'); return; } if (!G.econ.spend(POT.bait, 'Crab bait')) return;
    t.out.push({ at: potAt(X, Z), t: nowMs() }); G.snd.ui('splash'); this.look = 0; G.ui.toast(`Pot down in ${Math.round(d * 3.28)} feet of water. ${holds(d) > 8 ? 'Deep enough for a full one.' : 'It would hold more further out.'} It is on your map.`, 'note', 'Crabbing'); void G.game.save();
  }
  private haul(o: { at: string; t: number }) {
    const t = T(), min = (nowMs() - o.t) / 6e4; if (min < POT.least) { G.ui.toast('Too soon. The crabs have not even smelled it yet.', 'note'); return; } const [x, z] = potPlace(o.at)!; t.out = t.out.filter(q => q !== o); this.look = 0; G.snd.ui('splash'); landed(haul(min, Math.floor(o.t / 1000), holds(this.depth(x, z))));
  }
  /** Tells once, on the water, what else a boat is for. */
  update(_dt: number) { if (this.asked || G.t < 1) return; const r = G.veh.cur!; if (this.depth(r.pos.x, r.pos.z) < 3.5) return; this.asked = true; if (!T().pots) G.ui.toast('Buy a crab pot at Pier Supply on City Pier and you can drop it out here, where the water is deep.', 'note', 'Crabbing'); }
  draw(dt: number) {
    if ((this.look -= dt) < 0) { this.look = 2; const want = new Set<string>(); for (const { o, x, z } of this.mine()) { want.add(o.at); if (!this.floats.has(o.at)) { const m = buoy(); m.position.set(x, 0, z); G.scene.add(m); this.floats.set(o.at, m); } } for (const [k, m] of this.floats) if (!want.has(k)) { drop(m); this.floats.delete(k); } }
    for (const m of this.floats.values()) { m.position.y = G.world.meta.lake + Math.sin(G.t * 1.7 + m.position.x) * .05; m.rotation.set(Math.sin(G.t * 1.3 + m.position.z) * .16, 0, Math.cos(G.t * 1.1) * .13); }
  }
  marks(): Mark[] { return this.mine().map(q => ({ x: q.x, z: q.z, n: 'Your crab pot', c: '#58c4e8' })); }
}
export const pots = new Pots();
