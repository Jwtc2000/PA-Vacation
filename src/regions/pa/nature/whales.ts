/** The orca log: seven whales with names, who has been seen, and where to look now. The whales themselves are shore/orcas.ts; this only watches them.
 *  Seeing one breathe counts once a day. A photo of a whale tells who it is. Kept in stats: ng:w: + n (days seen), ng:who: + n (known) and ng:leap. */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import { PODS, SPEED, orcas, whaleAt } from '../shore/orcas';
import { SIGHTS } from '../places';
import { miles } from '../../../ui/dom';
import { fresh, log, put, st, whole } from './log';

/** Names for each whale in PODS, in the same order. Ours, not those of any real whale. */
export const NAMES: [string, string][][] = [
  [['Captain', 'The big bull. A fin as tall as a person.'], ['Madrona', 'The grandmother. The others go where she goes.'], ['Juniper', 'Always a little to one side.'], ['Fern', 'Never far from Pebble.'], ['Pebble', 'The young one. Leaps for no reason at all.']],
  [['Driftwood', 'Likes the harbor better than the open strait.'], ['Salal', 'Driftwood’s sister, and the faster of the two.']],
];
export const CREW = NAMES.flatMap((p, pod) => p.map(([n, t], i) => ({ pod, i, n, t, k: pod * 8 + i })));
export const days = (k: number) => st('w:' + k), known = (k: number) => !!st('who:' + k);
export const ALL = 500, SIGHTING = 15, FAR = 900;
export interface Seen { x: number; y: number; z: number; size: number; splash: number; k: number; n: string; known(): void }
/** The whales that are up at this moment. */
export function about(): Seen[] {
  const t = G.transit.clock, lake = G.world.meta.lake, L = orcas.list; if (!L.length) return []; return CREW.flatMap(c => { const w = whaleAt(c.pod, c.i, t); if (!w) return []; const q = L.find(o => Math.hypot(o.x - w.x, o.z - w.z) < 3); /* theirs also knows when they hide from the ferry */ if (!q || q.y < -1.1) return []; return [{ x: q.x, y: lake + q.y + .5, z: q.z, size: q.size, splash: q.splash, k: c.k, n: c.n, known: () => meet(c.k) }]; });
}
function meet(k: number) { if (known(k)) return; const c = CREW.find(q => q.k === k)!; put('who:' + k, 1); const n = CREW.filter(q => known(q.k)).length; log(`That was ${c.n}`, `${c.t}\n${n} of ${CREW.length} orcas known by name`, 30, 25, true); whole('orcas', n === CREW.length, 'Every orca by name', ALL); }
const V = new THREE.Vector3();
let wait = 0, due = 0; const met: string[] = []; // they come up one after another, so a sighting is told once for all of them
function tell() { due = 0; const L = met.splice(0), n = L[0]; if (n) log('Orca sighting', `You saw ${L.length > 1 ? `${L.length} orcas` : n}. ${L.some(m => m.startsWith('an ')) ? 'Take a photo to find out who.' : 'Written in your log.'}`, SIGHTING * L.length, 10, false); }
export function watch(dt: number) {
  if (due > 0 && (due -= dt) <= 0) tell(); if ((wait -= dt) > 0) return; wait = .4; if (G.game.scene || G.player.p.z > 700) return; const c = G.cam.position; let leap = false;
  for (const w of about()) { const d = Math.hypot(w.x - c.x, w.z - c.z); if (d > FAR || w.size / (d * Math.tan(G.cam.fov * Math.PI / 360)) < .012) continue; V.set(w.x, w.y, w.z).project(G.cam); if (V.z > 1 || Math.abs(V.x) > .9 || Math.abs(V.y) > .9) continue; if (w.y > G.world.meta.lake + 1.6 && fresh('leap:' + w.k)) leap = true; if (fresh('w:' + w.k)) { put('w:' + w.k, days(w.k) + 1); met.push(known(w.k) ? w.n : 'an orca you do not know yet'); due ||= 9; } }
  if (leap) { put('leap', st('leap') + 1); log('It leapt clear out of the water', 'Five tons, in the air. Written in your log.', 40, 20, false); }
}
/** Metres round each pod's way. */
const LAPS = PODS.map(p => { const c = new THREE.CatmullRomCurve3(p.way.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'); c.arcLengthDivisions = 600; return c.getLength(); });
/** Where a pod is, in words, and a point on the map; or how many minutes until it is back. */
export function whereabouts(pod: number, t: number): { t: string; at?: { x: number; z: number; n: string } } {
  const w = whaleAt(pod, 0, t); if (w) { const near = SIGHTS.map(s => ({ s, d: Math.hypot(s.x - w.x, s.z - w.z) })).sort((a, b) => a.d - b.d)[0]; return { t: `Now about ${miles(near.d)} off ${near.s.n}`, at: { x: near.s.x, z: near.s.z, n: near.s.n } }; }
  const lap = LAPS[pod] / SPEED, left = lap - t % lap; return { t: `Out in the strait. Back in the harbor in about ${Math.max(1, Math.round(left / 60))} minutes` };
}
