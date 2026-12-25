// The vehicles we drew ourselves (tools/pa/cars) take the place of the original's in Port Angeles and Edmonds, and only there.
import fs from 'fs';
import { baked, CALLED, OWN, OWN_PAINT } from '../src/pa/models';
import { PA_DRIVING, PA_MODELS, PA_PARKED } from '../src/regions/pa/fleet/mix';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/assets/models/x/ours/', json = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));

/** Each one is there, small, rolls on two axles and is about as long as the real thing. */
export function vehiclesAreComplete() {
  const info = json(D + 'info.json') as Record<string, { size: number[]; ax?: number[] }>, bake = json('tools/pa/cars/bake.json'), files = fs.readdirSync(D).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4));
  ok(files.length === OWN.length && OWN.every(n => files.includes(n) && bake[n]?.lod > 0), 'the list, the files and the bake do not agree');
  for (const n of OWN) { const { size: [w, h, l], ax } = info[n]; ok(fs.statSync(D + n + '.glb').size < 130e3, n + ' is too big a file'); ok(ax?.length === 3 && ax[0] > .9 && ax[1] < -.9 && ax[2] > .25 && ax[2] < .55, n + ' has no axles'); const [a, b] = n === 'bus' ? [11.5, 12.7] : n.endsWith('truck') || n === 'ambulance' ? [5.5, 7] : [3.7, 5.95]; ok(l > a && l < b && w < (n === 'bus' ? 3.3 : 3.2) && h > 1.1, `${n} is ${w} by ${h} by ${l} m`); }
  return `${OWN.length} vehicles`;
}
/** Nothing on the streets is still the original's: every kind that parks or drives is ours or one we chose for Port Angeles. */
export function streetsAreOurs() {
  const left = [...new Set([...PA_PARKED, ...PA_DRIVING])].filter(n => !OWN.includes(n) && !(n in PA_MODELS)); ok(!left.length, 'still the original\'s: ' + left);
  ok(baked('sedan', false) === 'ours/sedan' && baked('sedan', true) === 'sedan' && baked('lifted', false) === 'lifted', 'wrong file'); ok([...OWN_PAINT, ...Object.keys(CALLED)].every(n => OWN.includes(n)), 'a name for a car we do not have');
}
