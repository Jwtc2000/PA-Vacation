// The vehicles we drew ourselves (tools/pa/cars) take the place of the original's in Port Angeles and Edmonds, and only there.
import fs from 'fs';
import { baked, CALLED, OWN, OWN_PAINT, RIDES } from '../src/pa/models';
import { ownProps } from '../src/pa/props';
import { PA_DRIVING, PA_MODELS, PA_PARKED } from '../src/regions/pa/fleet/mix';
import { Kit } from '../src/world/kit';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/assets/models/x/ours/', json = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));

/** Each one is there, small, rolls on two axles and is about as long as the real thing. */
export function vehiclesAreComplete() {
  const info = json(D + 'info.json') as Record<string, { size: number[]; ax?: number[] }>, bake = json('tools/pa/cars/bake.json'), files = fs.readdirSync(D).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4));
  const all = [...OWN, ...RIDES]; ok(files.length === all.length && all.every(n => files.includes(n) && bake[n]?.lod > 0), 'the list, the files and the bake do not agree');
  for (const n of OWN) { const { size: [w, h, l], ax } = info[n]; ok(fs.statSync(D + n + '.glb').size < 130e3, n + ' is too big a file'); ok(ax?.length === 3 && ax[0] > .9 && ax[1] < -.9 && ax[2] > .25 && ax[2] < .55, n + ' has no axles'); const [a, b] = n === 'bus' ? [11.5, 12.7] : n.endsWith('truck') || n === 'ambulance' ? [5.5, 7] : [3.7, 5.95]; ok(l > a && l < b && w < (n === 'bus' ? 3.3 : 3.2) && h > 1.1, `${n} is ${w} by ${h} by ${l} m`); }
  return `${OWN.length} vehicles`;
}
/** Nothing on the streets is still the original's: every kind that parks or drives is ours or one we chose for Port Angeles. */
export function streetsAreOurs() {
  const left = [...new Set([...PA_PARKED, ...PA_DRIVING])].filter(n => !OWN.includes(n) && !(n in PA_MODELS)); ok(!left.length, 'still the original\'s: ' + left);
  ok(baked('sedan', false) === 'ours/sedan' && baked('sedan', true) === 'sedan' && baked('lifted', false) === 'lifted', 'wrong file'); ok([...OWN_PAINT, ...Object.keys(CALLED)].every(n => OWN.includes(n)), 'a name for a car we do not have');
}
/** The bicycle, skateboard and scooter keep the sizes the riders' poses were made for. */
export function ridesFitTheirRiders() {
  const { bikeA, board, scooter } = json(D + 'info.json') as Record<string, { size: number[]; ax?: number[] }>, near = (a: number, b: number, e: number, m: string) => ok(Math.abs(a - b) < e, `${m} is ${a}, not ${b}`);
  ok(bikeA.ax?.length === 5, 'the bicycle has lost its crank'); near(bikeA.ax![0] - bikeA.ax![1], 1.1, .05, 'the wheelbase'); near(bikeA.ax![2], .345, .01, 'the bicycle\'s wheel'); near(bikeA.size[1], .97, .04, 'the bicycle\'s height'); near(scooter.ax![2], .11, .01, 'the scooter\'s wheel'); near(scooter.size[1], 1.1, .06, 'the scooter\'s height'); near(board.size[2], .8, .01, 'the board\'s length');
}
/** Street furniture stands on the ground and stays light enough to draw a town of it; what other code lights or sits on is where it was. */
export function furnitureStandsRight() {
  const K: Record<string, Kit> = {}; ownProps((n, f) => f(K[n] = new Kit())); const out: string[] = [], top: Record<string, number> = { streetlamp: 9.06, lamp: 4.37, stop: 2.74, busstop: 3.05, bench: 1, picnic: .78, signal: 6.25, hydrant: .82, postbox: 1.38 };
  for (const n in K) { const g = K[n].geo(), t = g.attributes.position.count / 3; g.computeBoundingBox(); const b = g.boundingBox!; ok(b.min.y > -.45 && b.min.y < .05, `${n} starts at ${b.min.y}`); ok(t < 3800, `${n} has ${t} triangles`); if (top[n]) ok(Math.abs(b.max.y - top[n]) < .06, `${n} is ${b.max.y} tall`); out.push(n); }
  return `${out.length} things`;
}
