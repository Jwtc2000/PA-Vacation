import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CELL, FULL, LOW, REACH, bent, kept, plants, tall, unpack, wider } from '../src/regions/pa/thicket';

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
  const x = 3800 / 2 / 32 | 0, z = 2950 / 2 / 32 | 0; let n = 0; for (let j = z * 32; j < (z + 1) * 32; j++) for (let i = x * 32; i < (x + 1) * 32; i++) if (b.v[j * b.w + i]) n++;
  const at = () => 5, leafy = plants(b, x, z, false, at), bare = plants(b, x, z, true, at); assert.ok(n > 50); assert.equal((leafy.length + bare.length) / 8, n); assert.deepEqual(plants(b, x, z, false, at), leafy);
  for (const o of [leafy, bare]) for (let i = 0; i < o.length; i += 8) { if (i) assert.ok(o[i + 7] >= o[i - 1], 'in order of rank'); assert.ok(o[i + 5] > .1 && o[i + 5] < 9); assert.ok(tall(b, o[i], o[i + 2]) > 0, 'inside its own square'); }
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
