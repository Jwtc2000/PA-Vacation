import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { propKits } from '../src/world/props';
import { POSTS, shear } from '../src/regions/pa/posts';
import type { ChunkData, Prop } from '../src/world/types';

const D = 'public/data-pa/c/', C = fs.readdirSync(D).map(f => JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData), ALL = ['mailblack', 'mailgrey', 'mailwhite', 'mailtint', 'mailtube', 'mailtube2', 'maillock', 'mailbank', 'booknook'], MAIL = C.flatMap(c => (c.p ?? []).filter(p => ALL.includes(p[0])).map(p => [p, c] as [Prop, ChunkData]));
const L = JSON.parse(fs.readFileSync('tools/regions/pa-mail.json', 'utf8')) as { boxes: [string, string, number, number, number, number][]; seen: number[][] };
/** How far a place is from a line of points, and where on the line. */
const off = (x: number, z: number, p: number[]) => { let d = 1e9, X = 0, Z = 0; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = Math.min(1, Math.max(0, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))), a = p[i] + dx * t, b = p[i + 1] + dz * t, e = Math.hypot(x - a, z - b); if (e < d) { d = e; X = a; Z = b; } } return { d, X, Z }; };

/** Nearly every mailbox seen in a photo stands within a few steps of where it was seen. */
export function photoBoxesStand() {
  let n = 0, far = 0; for (const [, , many, , x, z] of L.boxes) { const near = MAIL.filter(([p]) => Math.hypot(p[1] - x, p[2] - z) < 5.5).length; if (near >= many) n++; else far++; }
  ok(L.boxes.length > 1000 && far < L.boxes.length * .05, `${far} of ${L.boxes.length} are missing`); return `${n} of ${L.boxes.length}`;
}
/** They stand off the road and the sidewalk, outside buildings, and face the street. */
export function boxesFaceTheStreet() {
  let n = 0; for (const [p, c] of MAIL) { const [k, x, z, yaw] = p, at = `${k} at ${x}, ${z}`; let best = { d: 1e9, X: 0, Z: 0 };
    for (const r of c.r ?? []) if (!r.x) { const o = off(x, z, r.p), foot = ['foo', 'pat', 'ste', 'ped', 'cyc'].includes(r.c); ok(o.d > r.w / 2 || (foot && r.w <= .6), `${at} stands on a ${r.c}`); if (!foot && o.d < best.d) best = o; }
    for (const b of c.b ?? []) { let inn = false; for (let i = 0, j = b.p.length - 2; i < b.p.length; j = i, i += 2) if (b.p[i + 1] > z !== b.p[j + 1] > z && x < (b.p[j] - b.p[i]) * (z - b.p[i + 1]) / (b.p[j + 1] - b.p[i + 1]) + b.p[i]) inn = !inn; ok(!inn, `${at} stands in building ${b.i}`); }
    if (best.d < 20 && (Math.sin(yaw) * (best.X - x) + Math.cos(yaw) * (best.Z - z)) / best.d > .8) n++; }
  ok(n > MAIL.length * .93, `${n} of ${MAIL.length} face the street`); return `${n} of ${MAIL.length}`;
}
/** Where photos show a street, only the boxes in them stand there. */
export function noneMadeUpWherePhotosAre() {
  const seen = new Set(L.seen.flatMap(([z, ...r]) => { const o: string[] = []; for (let i = 0; i < r.length; i += 2) for (let x = r[i]; x <= r[i + 1]; x++) o.push(`${x},${z}`); return o; })); let n = 0;
  for (const [p] of MAIL) if (seen.has(`${Math.floor(p[1] / 16)},${Math.floor(p[2] / 16)}`) && !L.boxes.some(b => Math.hypot(b[4] - p[1], b[5] - p[2]) < 8)) n++; ok(n < 25, `${n} made up`); return `${n}`;
}
/** Every kind has a model of the right size, and a car knocks it over without stopping. */
export function boxesGiveWay() {
  const K = propKits(); for (const k of ALL) { ok(K[k], k); const g = K[k].k.geo(); g.computeBoundingBox(); const b = g.boundingBox!; ok(b.min.y > -.05 && b.max.y > 1.2 && b.max.y < 1.8, `${k} is ${b.max.y} m tall`); }
  for (const k of ALL.slice(0, 7)) { ok(POSTS[k], k); ok(shear(k, 0, 1, 12).keep > .97, 'a mailbox stops a car'); }
}
