/** Streets that lead nowhere. Traffic only passes through, so a car that turns into one drives to the end, turns round there and holds up everybody behind it. Lauridsen Boulevard was
 *  the worst: a few steps past Ennis Street its map ends, and the whole boulevard drove in and queued to turn. */
import type { NavGraph } from '../../vehicles/vehicles';
import { kindOf } from './traffic';

/** A main road that goes on for this many metres before it ends leaves the map: it keeps its traffic. */
const LEAVES = 400;
/** For each street of the map: whether traffic stays out of it because every way on from it ends. */
export function deadEnds(g: Pick<NavGraph, 'e' | 'adj'>): boolean[] {
  const E = g.e, dead = E.map(() => false), on = (n: number, i: number) => g.adj[n].some(j => j !== i && !dead[j] && E[j].c !== 'ser' && (!E[j].o || E[j].a === n)); let more = true;
  while (more) { more = false; E.forEach((e, i) => { if (!dead[i] && e.c !== 'ser' && (!on(e.b, i) || !e.o && !on(e.a, i))) dead[i] = more = true; }); }
  const seen = new Set<number>(), lives = (n: number) => g.adj[n].some(j => !dead[j] && E[j].c !== 'ser'), main = (i: number) => kindOf(E[i]) === 0 || E[i].c === 'ter';
  for (let i = 0; i < E.length; i++) { if (!dead[i] || seen.has(i) || !main(i)) continue; const L = [i]; seen.add(i); let far = 0; for (const j of L) { far += E[j].l; for (const n of [E[j].a, E[j].b]) if (!lives(n)) for (const k of g.adj[n]) if (dead[k] && main(k) && !seen.has(k)) { seen.add(k); L.push(k); } } if (far >= LEAVES) for (const j of L) dead[j] = false; }
  return dead;
}
