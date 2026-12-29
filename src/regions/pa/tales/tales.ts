/** Stories from Port Angeles's own past, as one thing to do for town.ts. Each story is a file beside this one; tale.ts has what they share. */
import { G } from '../../../core/ctx';
import { usd } from '../../../game/econ';
import type { Prompt } from '../../../game/game';
import { races } from '../races';
import type { Mark, Thing } from '../town';
import { work } from '../work';
import { Elwha } from './elwha';
import { Hogback } from './hogback';
import { Strongbox } from './strongbox';
import { ALL, Tale } from './tale';

export const hogback = new Hogback(), strongbox = new Strongbox(), elwha = new Elwha(), TALES = [hogback, strongbox, elwha];
class Tales implements Thing {
  init() { Tale.elsewhere = () => !!work.run || !!races.run; for (const t of TALES) t.init(); }
  prompts(L: Prompt[]) { for (const t of TALES) t.prompts(L); }
  update(dt: number) {
    for (const t of TALES) t.update(dt); if (!G.s.stats['tale:all'] && TALES.every(t => t.over)) { G.s.stats['tale:all'] = 1; G.econ.money(ALL, 'All three town stories', 'tales'); G.ui.banner('Town historian', `You know all three stories. +${usd(ALL)}`, true); void G.game.save(); }
  }
  swapped() { for (const t of TALES) t.swapped(); }
  marks(): Mark[] { return TALES.flatMap(t => t.marks()); }
}
export const tales = new Tales();
/** The stories' rows for the Gigs app (work.ts). A finished one says what really happened. */
export const taleRows = () => TALES.map(t => { const n = t.next(); return { n: t.n, t: n ? n.t : `Done. ${t.fact}`, to: n ? { x: n.x, z: n.z, n: n.n } : null }; });
