/** From any bus stop straight to any other, picked on the map. It costs nothing, as on the real buses here, which carry everyone free. Online it is a trip like the car service's:
 *  the server allows a few in a row and then one every so often (TOWN.trips in server/move.js), and sends back whoever asks for more. rider.ts offers it. */
import { G } from '../../core/ctx';
import { miles } from '../../ui/dom';
import { take } from '../teleport';
import { stopName, type TransitData } from './transit';

/** Metres from its sign within which someone is at a stop. */
export const AT_STOP = 3.5;
/** Shelters come from the map and signs from the timetable, so a stop's shelter can stand this far from its sign (59 m at the most, across a junction). In the shelter is at the stop too. */
export const SHELTER = 70;
/** Two signs with one name this close together, on either side of a street or a station, are one place to go to. */
const PAIR = 90;
/** A place to go to: its name, the routes that call there, and its signs (i: index into the timetable's stops). The first is where people arrive. */
export interface Place { n: string; routes: string[]; at: { i: number; x: number; z: number }[] }

/** Every place that buses call at and players can reach. */
export function places(d: TransitData, open: (stop: number) => boolean): Place[] {
  const L: Place[] = []; for (const [i, [, name, x, z]] of d.stops.entries()) {
    if (!open(i)) continue; const n = stopName(name).replace(/^Port Angeles /, ''), routes = d.routes.filter(r => r.pats.some(p => p.stops.some(([k]) => k === i))).map(r => r.n);
    const p = L.find(q => q.n === n && Math.hypot(q.at[0].x - x, q.at[0].z - z) < PAIR); if (p) { p.at.push({ i, x, z }); p.routes.push(...routes.filter(r => !p.routes.includes(r))); } else L.push({ n, routes, at: [{ i, x, z }] });
  }
  // two different places with one name are told apart by a number
  for (const p of [...L]) { const same = L.filter(q => q.n === p.n); if (same.length > 1) same.forEach((q, k) => { q.n += ` (${k + 1})`; }); } return L;
}
/** The sign of the stop someone at x, z is at: the one beside them, or the one that the shelter they stand in belongs to. */
export function stopAt(all: Place[], x: number, z: number, shelter?: { x: number; z: number }) {
  const near = (a: number, b: number, r: number) => { let best = r, s: Place['at'][0] | undefined; for (const p of all) for (const q of p.at) { const d = Math.hypot(q.x - a, q.z - b); if (d < best) { best = d; s = q; } } return s; };
  return near(x, z, AT_STOP) ?? (shelter && near(shelter.x, shelter.z, SHELTER));
}
/** Where someone steps off: beside the sign rather than inside its pole, looking at the street as the sign does (yaw). */
export const beside = (s: { x: number; z: number }, yaw: number): [number, number] => [s.x + Math.cos(yaw) * 1.2, s.z - Math.sin(yaw) * 1.2];

/** Shows the stops on the map and goes to the chosen one. `still`: whether the player may still leave, asked again after choosing. */
export async function ride(all: Place[], here: { x: number; z: number }, still: () => boolean, facing: (stop: number) => number) {
  const far = (p: Place) => Math.hypot(p.at[0].x - here.x, p.at[0].z - here.z), to = all.filter(p => !p.at.some(s => s.x === here.x && s.z === here.z)).sort((a, b) => far(a) - far(b));
  const got = await new Promise<{ x: number; z: number } | null>(ok => G.ui.map({ title: 'Where to?', verb: 'Go', ok, from: to.map(p => ({ x: p.at[0].x, z: p.at[0].z, n: p.n, s: `${miles(far(p))}, ${p.routes.length > 1 ? 'routes' : 'route'} ${p.routes.join(', ')}` })) }));
  const p = got && to.find(q => q.at[0].x === got.x && q.at[0].z === got.z); if (!p) return; if (!still()) { G.ui.toast('You are no longer at the stop.', 'note', 'Clam Transit'); return; }
  const s = p.at[0], yaw = facing(s.i), P = G.player; await take(...beside(s, yaw)); P.yaw = yaw; P.cy = yaw + Math.PI;
  if (G.net.on) await new Promise(ok => setTimeout(ok, 800)); // the server may have said no, and then it has already said why
  if (Math.hypot(P.p.x - s.x, P.p.z - s.z) < 60) G.ui.toast(`${p.n}. Mind the step.`, 'note', 'Clam Transit');
}
