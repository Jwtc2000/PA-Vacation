/** The taxi's radio for somebody playing alone. Online the server keeps the fares (server/duty.js); alone the same rules run here, on a clock that stands still while the game does.
 *  duty.ts asks this the way it asks the server, and shows whatever comes back in the same way. */
import { PATROL, PATROL_NO, TAXI, TAXI_NO, TRUCK, TRUCK_NO, type DutyView } from '../../../server/fares.js';
import { Rules } from '../../../server/duty_rules.js';
import town from '../../../server/pa_town.json';
import { G } from '../../core/ctx';

/** Who the player is to the rules while alone. */
export const ALONE = 'me';
/** Seconds between two looks at where the car is. */
const LOOK = .1;
const NO: Record<string, number> = { [TAXI]: TAXI_NO, [TRUCK]: TRUCK_NO, [PATROL]: PATROL_NO };

export class Line {
  private D = new Rules({ at: (x, z) => G.world.T.at(x, z), depth: () => 0 }, town.houses as [number, number, number, number, string][], true); private now = 0; private t = 0;
  /** What the server's onDuty() answers, for what a driver can ask. */
  ask(d: Record<string, unknown>): { ok: boolean; err?: string; view?: DutyView; changed: boolean } {
    const D = this.D, n = this.now; if (d.op === 'state') return { ok: true, view: this.view(), changed: false }; if (d.op === 'bump') return { ok: D.bump(ALONE), changed: false };
    if (d.op === 'town') this.look(); /* so that the radio knows where the car is, however soon it is asked */
    const r = d.op === 'start' ? D.start(ALONE, d.job) : d.op === 'stop' ? { ok: D.stop(ALONE, n) } : d.op === 'town' ? D.town(ALONE, n) : d.op === 'quit' ? D.quit(ALONE, n) : { ok: false, err: 'none' }; return { ...r, changed: r.ok };
  }
  view(): DutyView { return this.D.view(ALONE); }
  private look() { const p = G.player.p, c = G.veh.cur; return this.D.move(ALONE, { x: p.x, z: p.z, kind: c?.kind ?? 'foot', car: c?.kind === 'car' ? NO[c.type] ?? 0 : -1 }, this.now); }
  /** Moves the clock on. True when there is something new to show. Finished fares are paid here. */
  step(dt: number) {
    this.now += dt * 1000; if ((this.t -= dt) > 0) return false; this.t = LOOK; let news = this.look(); if (this.D.tick(this.now, () => null)) news = true;
    for (const r of this.D.due.splice(0)) { news = true; const w = r.res!; w.got = w.fare + w.tip; if (w.got) { G.econ.money(w.got, 'Taxi fare', false); G.econ.xp(20, false); /* false: alone, so no server is asked */ } } return news;
  }
}
