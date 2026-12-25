import * as BUS from '../src/vehicles/busmodel';
import * as CLAM from '../src/regions/pa/fleet/clambus';
import { busTextOf, clamPixel } from '../src/regions/pa/livery';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const px = (c: string) => clamPixel(parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)).map(Math.round);
/** Dawg Metro's purple turns navy and its gold the light-blue stripe; white, black and the orange lamps stay. */
export function clamTransitRepaint() {
  for (const c of ['#4b2e83', '#5a3a99', '#3c2470', '#8f74c9', '#33205c']) { const [r, g, b] = px(c); ok(b > r + 30 && b > g, `${c} -> ${r},${g},${b}`); }
  const [r, g, b] = px('#e8c547'); ok(b > 180 && b > r + 60, `gold -> ${r},${g},${b}`);
  for (const c of ['#ffffff', '#101116', '#f3f1ea', '#ff9d1e', '#c3201a']) ok(px(c).join() === [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join(), `${c} changed to ${px(c)}`);
}
/** The campus keeps every word of Dawg Metro; Port Angeles says nothing about dogs or the Ave. */
export function busWordsByRegion() {
  const c = busTextOf(true), p = busTextOf(false); ok(c.name === 'Dawg Metro' && c.rear === 'How is my barking?' && c.paw && !c.paint && !c.cards, JSON.stringify(c));
  ok(p.name === 'Clam Transit' && !p.paw && !!p.paint && !/dawg|dog|leash|ave\b|husk|geese/i.test([p.left, p.right, p.rear, ...p.ad, ...(p.cards ?? []).map(q => q[2])].join(' ')), JSON.stringify(p));
}
/** Riders, drivers and stops use the measures of the original bus: ours has the same. */
export function ourBusFitsItsRiders() { ok(BUS.LEN === CLAM.LEN && BUS.WID === CLAM.WID && BUS.FLOOR === CLAM.FLOOR, 'sizes differ'); BUS.DOORS.forEach(([, z], i) => ok(CLAM.DOORWAYS[i][0] < z - .4 && CLAM.DOORWAYS[i][1] > z + .4, `door ${i}`)); }
