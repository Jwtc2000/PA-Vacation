import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { BED, CELL, EACH, FULL, LOW, REACH, bent, kept, mown, plants, shaded, swept, tall, unpack, wider } from '../src/regions/pa/thicket';
import { stops, TOWN_RAILS } from '../src/regions/pa/rails';

const raw = readFileSync('public/data-pa/brush.bin'), b = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer);
const DIR = 'public/data-pa/c/', chunks = readdirSync(DIR).map(f => JSON.parse(readFileSync(DIR + f, 'utf8')));

export function undergrowthStandsOnTheBluffsAndNotDowntown() {
  const near = (x: number, z: number, r: number) => { let n = 0, all = 0; for (let i = -r; i <= r; i += 2) for (let j = -r; j <= r; j += 2) { all++; if (tall(b, x + i, z + j)) n++; } return n / all; };
  assert.ok(near(93, -10, 8) > .5, 'the bluff above Front Street'); assert.ok(near(224, 25, 8) > .5, 'the slope below Front Street');
  assert.ok(near(-150, -130, 60) < .02, 'downtown'); assert.equal(tall(b, -9000, 0), 0); let n = 0, top = 0; for (const h of b.v) if (h) { n++; top = Math.max(top, h); } assert.ok(n * CELL * CELL / 1e4 > 300 && n * CELL * CELL / 1e4 < 700); assert.ok(top * .25 < 4);
}
export function noneGrowsInAHouseOrAStreet() {
  let inside = 0, middle = 0, seen = 0;
  for (const c of chunks) {
    for (const q of c.b ?? []) { let x = 0, z = 0; for (let i = 0; i < q.p.length; i += 2) { x += q.p[i]; z += q.p[i + 1]; } const n = q.p.length / 2; x /= n; z /= n; let odd = false; for (let i = 0, j = q.p.length - 2; i < q.p.length; j = i, i += 2) if ((q.p[i + 1] > z) !== (q.p[j + 1] > z) && x < (q.p[j] - q.p[i]) * (z - q.p[i + 1]) / (q.p[j + 1] - q.p[i + 1]) + q.p[i]) odd = !odd; if (odd) { seen++; if (tall(b, x, z)) inside++; } }
    for (const r of c.r ?? []) for (let i = 0; i < r.p.length; i += 2) if (tall(b, r.p[i], r.p[i + 1])) middle++;
  }
  assert.ok(seen > 5000); assert.ok(inside <= 3, `${inside} buildings with brush in the middle`); assert.ok(middle <= 3, `${middle} street points with brush on them`);
}
export function eachSquareGrowsOnePlantOfOneKind() {
  let x = 0, z = 0, most = 0; for (let j = 0; (j + 1) * 32 < b.h; j += 3) for (let i = 0; (i + 1) * 32 < b.w; i += 3) { let q = 0; for (let e = 0; e < 1024; e += 5) if (b.v[(j * 32 + (e >> 5)) * b.w + i * 32 + (e & 31)]) q++; if (q > most) { most = q; x = i; z = j; } } let n = 0; for (let j = z * 32; j < (z + 1) * 32; j++) for (let i = x * 32; i < (x + 1) * 32; i++) if (b.v[j * b.w + i]) n++;
  const at = () => 5, leafy = plants(b, x, z, false, at), bare = plants(b, x, z, true, at); assert.ok(n > 50); assert.equal((leafy.length + bare.length) / EACH, n); assert.deepEqual(plants(b, x, z, false, at), leafy);
  for (const o of [leafy, bare]) for (let i = 0; i < o.length; i += EACH) { if (i) assert.ok(o[i + 7] >= o[i + 7 - EACH], 'in order of rank'); assert.ok(o[i + 5] > .1 && o[i + 5] < 9); assert.ok(tall(b, o[i], o[i + 2]) > 0, 'inside its own square'); }
}
export function farHillsidesStayCovered() {
  assert.equal(kept(10), 1); assert.equal(wider(10), 1); let last = 1;
  for (let d = FULL; d < REACH; d += 10) { const k = kept(d); assert.ok(k <= last); last = k; assert.ok(k * wider(d) ** 2 > .7, 'fewer but wider plants cover nearly as much'); assert.ok(wider(d) < 2.5); }
}
export function damagedFilesAreNoticed() { const v = new Uint8Array(12); new Int16Array(v.buffer, 0, 4).set([0, 0, 2, 2]); v.set([0x30, 0, 0, 0x20], 8); assert.throws(() => unpack(v.buffer)); }
export function brushBendsAwayFromTheCameraAndPlayer() {
  const at = (x: number, z: number, h = 3) => bent(x, z, 1.5, h, 0, 0, 0, 5); for (const [x, z] of [[0, 0], [0, 2.5], [1, 5], [-1.3, 3]]) assert.equal(at(x, z), LOW, `${x}, ${z}`);
  assert.equal(at(5, 2), 3); assert.equal(at(0, 9), 3); assert.equal(at(0, 2, .4), .4, 'low brush is left alone'); let was = LOW; for (let x = 0; x < 6; x += .1) { const h = at(x, 2); assert.ok(h >= was && h - was < .5, 'no jump'); was = h; }
}

const y = readFileSync('public/data-pa/garden.bin'), beds = unpack(y.buffer.slice(y.byteOffset, y.byteOffset + y.byteLength) as ArrayBuffer, BED), YARDS: Record<string, number[]> = JSON.parse(readFileSync('tools/regions/pa-yards.json', 'utf8'));
/** Bushes drawn one by one from the street photos (`bu`), which took the place of many shrubs of the air survey: by 8 m square. */
const DRAWN = new Map<string, number[][]>(); for (const c of chunks) for (const q of c.bu ?? []) { const k = `${Math.floor(q[0] / 8)},${Math.floor(q[1] / 8)}`; if (!DRAWN.has(k)) DRAWN.set(k, []); DRAWN.get(k)!.push(q); }
const drawn = (x: number, z: number) => { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const q of DRAWN.get(`${Math.floor(x / 8) + i},${Math.floor(z / 8) + j}`) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < Math.max(q[3] / 2, .8)) return true; return false; };
/** Shrubs of either kind stand where the photos show plants, and hardly ever where they show a fence, a car or open ground. */
export function gardensFollowThePhotos() {
  const part = (k: string) => { const q = YARDS[k]; let n = 0; for (let i = 0; i < q.length; i += 2) if (tall(beds, q[i] + .5, q[i + 1] + .5) || drawn(q[i] + .5, q[i + 1] + .5)) n++; return n / (q.length / 2); };
  const p = part('plants'), f = part('fence'), v = part('vehicle'), o = part('none of these'); assert.ok(p > .3, `${p} of the plants`); assert.ok(f < .1 && v < .1 && o < .1, `${f} ${v} ${o}`); let n = 0; for (const h of beds.v) if (h) n++; assert.ok(n > 50000 && n < 300000); return `${Math.round(p * 100)}% of the plants, ${n} squares`;
}
export function noShrubInAStreetOrADoorway() {
  let street = 0, door = 0; for (const c of chunks) { for (const r of c.r ?? []) for (let i = 0; i < r.p.length; i += 2) if (tall(beds, r.p[i], r.p[i + 1])) street++; for (const q of c.b ?? []) for (const e of q.en ?? []) if (tall(beds, e[0] + e[2] * 1.5, e[1] + e[3] * 1.5)) door++; }
  assert.ok(street <= 3, `${street} street points`); assert.ok(door <= 3, `${door} doors`);
}
export function gardenPlantsKeepToTheirSquare() {
  let k = 0; for (let j = 20; j < 60 && k < 3; j++) for (let i = 20; i < 90 && k < 3; i++) for (const bare of [false, true]) { const o = plants(beds, i, j, bare, () => 5); if (o.length) k++; for (let q = 0; q < o.length; q += EACH) { assert.ok(tall(beds, o[q], o[q + 2]) > 0); assert.ok(o[q + 4] < 1.8 && o[q + 5] < 5); } } assert.ok(k);
}
export function guardRailsStandClear() { const l = TOWN_RAILS.flatMap(r => stops(r.p, .8)), m = mown({ ...b, v: b.v.slice() }), n = l.filter(q => tall(b, q.x, q.z)).length; assert.ok(n > 10, `${n} places cleared`); assert.ok(l.every(q => !tall(m, q.x, q.z))); }
/** Nobody has to walk through a bush on a sidewalk, and the gardens beside it stay. */
export function sidewalksStandClear() { const w = JSON.parse(readFileSync('public/data-pa/walks.json', 'utf8')), t0 = performance.now(); return [b, beds].map(q => { const m = swept({ ...q, v: q.v.slice() }, w), ms = performance.now() - t0; let was = 0, all = 0, gone = 0; for (const [a, z, k, , mid] of w.e) { if (k === 2) continue; const p = [w.n[a * 2], w.n[a * 2 + 1], ...mid, w.n[z * 2], w.n[z * 2 + 1]].map((v: number) => v / 10); for (let i = 0; i + 3 < p.length; i += 2) for (const u of [0, .3, .5, .8]) { const x = p[i] + (p[i + 2] - p[i]) * u, y = p[i + 1] + (p[i + 3] - p[i + 1]) * u; if (tall(q, x, y)) was++; assert.equal(tall(m, x, y), 0); } } q.v.forEach((v, i) => { if (v) { all++; if (!m.v[i]) gone++; } }); assert.ok(gone < all * .06, `${gone} of ${all} gone`); return `${was} places cleared, ${gone} of ${all} squares, ${ms.toFixed(0)} ms`; }).join('; '); }

/** Lots that run on down a bluff behind the house are as wild there as the rest of the slope. */
export function banksBehindHousesAreOvergrown() { for (const [x, z] of [[-1279, -365], [-1247, -109], [-1441, 111], [-369, -95], [-1273, 765]]) { let n = 0; for (let i = -6; i <= 6; i += 2) for (let j = -6; j <= 6; j += 2) if (tall(b, x + i, z + j)) n++; assert.ok(n > 20, `${n} of 49 squares at ${x}, ${z}`); } }
export function plantsLieAlongTheSlope() {
  let x = 0, z = 0; for (let k = 0; k < b.v.length; k += 7) if (b.v[k]) { x = Math.floor(k % b.w / 32); z = Math.floor(Math.floor(k / b.w) / 32); break; }
  const o = plants(b, x, z, false, (u, v) => u * .5 - v * .25), steep = plants(b, x, z, false, u => u * 4); assert.ok(o.length && Math.abs(o[8] - .5) < 1e-3 && Math.abs(o[9] + .25) < 1e-3); assert.ok(Math.abs(steep[8] - 1) < 1e-3, 'never more than 45 degrees');
}
export function theGroundUnderBrushIsNotLawn() {
  let n = 0; const o = shaded(-1408, -512, 128, b); for (let i = 0; i < o.length; i += 3) { assert.ok(o[i] >= -1408 && o[i] + o[i + 2] <= -1280 && o[i + 1] >= -512 && o[i + 1] < -384); for (let e = 1; e < o[i + 2]; e += 2) { n++; assert.ok(tall(b, o[i] + e, o[i + 1] + 1)); } }
  let all = 0; for (let i = 1; i < 128; i += 2) for (let j = 1; j < 128; j += 2) if (tall(b, -1408 + i, -512 + j)) all++; assert.ok(all > 100); assert.equal(n, all); assert.deepEqual(shaded(0, 0, 128, undefined), [], 'none before the map of brush is read');
}
/** Both are easily lost: read_brush.py writes the whole map of brush again, and clear_bridges.py has to run after it. */
export function newBeachesStayClear() { const { rows } = JSON.parse(readFileSync('tools/regions/pa-shore-bare.json', 'utf8')) as { rows: number[][] }; assert.ok(rows.length > 300); for (const [x, z, l] of rows) for (let e = 1; e < l; e += 2) assert.equal(tall(b, x + e, z + 1), 0, `${x + e}, ${z}`); }
