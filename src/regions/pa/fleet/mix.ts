/** What people drive in Port Angeles: more pickups, SUVs, vans and old wagons than a college campus has, fewer small hatchbacks, and log trucks on the main roads.
 *  Every car type the campus parks is still in the list at least once, because the drawing pools are made from it. The weights are a judgement, not a count. */
import { kindOf, type Street } from '../traffic';
/** Models only Port Angeles downloads (tools/bake.json), and what the game calls them. */
export const PA_MODELS: Record<string, string> = { lifted: 'lifted pickup', bokaroo: 'old off-roader', doutrive: 'car with a truck bed', delivery: 'delivery truck', servicetruck: 'road service truck', schoolbus: 'school bus', garbagetruck: 'garbage truck', flatbed: 'tow truck', fireengine: 'fire engine' };
/** The ones that come in any colour. */
export const PA_PAINT = ['lifted', 'bokaroo', 'doutrive', 'delivery'];
/** Added to the end of the list that numbers cars in network packets (WIRE). Only ever add to the end. */
export const PA_WIRE = ['lifted', 'bokaroo', 'doutrive', 'logtruck', 'delivery', 'servicetruck', 'schoolbus', 'garbagetruck', 'flatbed', 'fireengine', 'skiff', 'kayak', 'dirtbike', 'taxi', 'rentaltruck'];
export const PA_PARKED = ['pickup', 'pickup', 'pickup', 'pickup', 'car5', 'car5', 'car5', 'car5', 'car8', 'car8', 'car8', 'car4', 'car4', 'car2', 'car2', 'car9', 'car9', 'wagon', 'wagon', 'van', 'van', 'car3', 'car3', 'sedan', 'sedan2', 'car6', 'car0', 'car1', 'hatch', 'hatch2', 'compact', 'lifted', 'lifted', 'bokaroo', 'bokaroo', 'doutrive'];
export const PA_DRIVING = [...PA_PARKED, 'car8', 'car2', 'pickup', 'car5', 'boxtruck', 'delivery', 'van', 'servicetruck', 'schoolbus', 'garbagetruck', 'flatbed', 'taxi', 'taxi'];
/** The share of cars placed on a main road that are log trucks. They are never placed on feeders and side streets. */
export const LOGS = .05;
export const hauls = (e: Street, r = Math.random()) => kindOf(e) === 0 && r < LOGS;
interface Net { n: number[]; adj: number[][]; e: (Street & { a: number; b: number; o?: number })[] }
/** The main roads a log truck can take: every street and direction from which it can go on for good without a side street or turning round.
 *  A main road that runs out into side streets, or off the map, is left to other traffic. Returns whether it may drive street i in direction d. */
export function haulRoads(g: Net): (i: number, d: number) => boolean {
  const ok = g.e.map(e => kindOf(e) === 0 ? e.o ? 1 : 3 : 0), bit = (d: number) => d > 0 ? 1 : 2; let more = true;
  while (more) { more = false; g.e.forEach((e, i) => { for (const d of [1, -1]) if (ok[i] & bit(d)) { const n = d > 0 ? e.b : e.a; if (!g.adj[n].some(j => j !== i && (g.e[j].a === n && ok[j] & 1 || g.e[j].b === n && ok[j] & 2))) { ok[i] &= ~bit(d); more = true; } } }); }
  return (i, d) => !!(ok[i] & bit(d));
}
