import fs from 'node:fs';
import { Col, Geo } from '../src/world/geo';
import { inPoly, type BData, type ChunkData } from '../src/world/types';
import { doorOf, frontDoor, garageOf, walkOf } from '../src/regions/pa/porch';
import { doorEave } from '../src/regions/pa/wings';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const dir = 'public/data-pa/c/', chunks = () => fs.readdirSync(dir).map(f => ({ f, d: JSON.parse(fs.readFileSync(dir + f, 'utf8')) as ChunkData }));

/** Nearly every house gets a door, on its wall and facing out. */
export function housesHaveFrontDoors() {
  let n = 0, got = 0; for (const { d } of chunks()) for (const b of (d.b ?? []) as BData[]) if (b.s === 'house') { n++; const o = doorOf(b); if (!o) continue; got++; const out = .4 + (b.po?.[3] ?? 0); ok(!inPoly(o.x + o.nx * out, o.z + o.nz * out, b.p) && inPoly(o.x - o.nx * .2, o.z - o.nz * .2, b.p), 'door inside out on ' + b.i); }
  ok(n > 7000 && got / n > .8, `${got} doors on ${n} houses`);
}
/** Front walks stay in their own square of the map and never go through a building. */
export function frontWalksReachThePavement() {
  let n = 0; for (const { f, d } of chunks()) { const [cx, cz] = f.replace('.json', '').split('_').map(Number); for (const b of (d.b ?? []) as BData[]) { const p = walkOf(b, d, cx * 128, cz * 128, 128); if (!p) continue; n++; ok(p[2] >= cx * 128 && p[2] <= cx * 128 + 128 && p[3] >= cz * 128 && p[3] <= cz * 128 + 128, 'walk leaves its square'); ok(!d.b!.some(q => q !== b && inPoly((p[0] + p[2]) / 2, (p[1] + p[3]) / 2, q.p)), 'walk through a house'); } }
  ok(n > 1000, `only ${n} front walks`);
}
/** The steps reach the ground on a slope, and stop short of a street. */
export function stepsMeetTheGround() {
  const b = { i: 5, p: [0, 0, 0, 8, 10, 8, 10, 0], g: 0, e: 3.2, s: 'house', f: 1, c: '#fff', rc: '#444444', en: [[5, 0, 0, -1, 1]] } as unknown as BData, slope = (_x: number, z: number) => z * .3 - .6;
  const far = (r: ChunkData['r']) => { const g = new Geo(), c = new Col(); frontDoor(b, g, c, 0, 3.2, slope, [], r); let z = 0; for (let i = 2; i < c.v.length; i += 3) z = Math.min(z, c.v[i]); return z; };
  ok(far([]) < -2.2, 'no steps down the slope'); ok(far([{ k: 'S', w: 4, p: [-20, -3.6, 20, -3.6] }] as unknown as ChunkData['r']) > -1.7, 'steps in the street');
}
/** A lean-to with a low eave behind a taller house does not take the front door away; and a porch at the back doesn't take it from the wall where the photo has it. */
export function lowBacksKeepTheirDoor() {
  const b = { i: 5, p: [0, 0, 0, 12, 10, 12, 10, 0], g: 0, gm: 1.5, e: 2.4, tp: 7, s: 'house', f: 1, c: '#fff', rc: '#444444', en: [[5, 0, 0, -1, 1]], r: { t: 'g', r: [[5, 4, 10, 8, 0, 7, 0, 4.9], [5, 10, 10, 4, 0, 2.4, 2]] } } as unknown as BData;
  ok(doorEave(b) === 4.9 && doorEave({ ...b, en: [[5, 12, 0, 1, 1]] } as BData) === 2.4, 'not the eave over the door');
  const drawnAt = (top: number) => { const g = new Geo(); frontDoor(b, g, null, 1.8, top, () => 1.8, []); return g.pos.length; }; ok(!drawnAt(b.e) && drawnAt(doorEave(b)) > 0, 'no door');
  const seen = { ...b, po: [1, 3, 6, 2, 0] } as unknown as BData; ok(doorOf(seen)!.nz > 0, 'door not in the porch'); ok(doorOf({ ...seen, op: { 3: [['W', 1, 2, 1, 2, '#ffffff', 1, 1]] } } as unknown as BData)!.nz < 0, 'door not where the photo has it');
}
/** Garages big enough for a car get a door a car fits through, inside the wall it hangs on. */
export function garagesHaveDoors() {
  let n = 0, cars = 0; for (const { d } of chunks()) for (const b of (d.b ?? []) as BData[]) { const o = garageOf(b); if (!o) continue; n++; if (o.w > 2) cars++; ok(o.lo + o.w / 2 < 0 && o.hi - o.w / 2 > 0 && !inPoly(o.x + o.nx * .4, o.z + o.nz * .4, b.p), 'door off its wall on ' + b.i); }
  ok(n > 2000 && cars > 1200, `${n} doors, ${cars} for cars`);
}
