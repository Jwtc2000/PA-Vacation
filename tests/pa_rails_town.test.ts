import { ok } from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { stops, townRails, TOWN_RAILS } from '../src/regions/pa/rails';
import { Col, Geo } from '../src/world/geo';
import type { ChunkData } from '../src/world/types';

const DIR = 'public/data-pa/c/', chunks = readdirSync(DIR).map(f => JSON.parse(readFileSync(DIR + f, 'utf8')) as ChunkData), WALK = ['foo', 'pat', 'ste', 'ped', 'cyc'];
const roads = new Map(chunks.flatMap(c => c.r ?? []).filter(r => !WALK.includes(r.c)).map(r => [r.c + r.p, r])), builds = new Map(chunks.flatMap(c => c.b ?? []).map(b => [b.i, b.p]));
/** Distance to a piece, and which side of (ux, uz) its nearest place lies on. */
function near(p: number[], x: number, z: number): [number, number, number] { let o: [number, number, number] = [1e9, 0, 0]; for (let i = 0; i + 3 < p.length; i += 2) { const [a, b, c, d] = p.slice(i, i + 4), dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))), D = Math.hypot(x - a - dx * t, z - b - dz * t); if (D < o[0]) o = [D, a + dx * t, b + dz * t]; } return o; }

export function railsStandBesideTheirStreets() {
  const bad: string[] = [];
  for (const r of TOWN_RAILS) { const l = stops(r.p); let left = 0;
    for (const q of l) { let faced = false; for (const s of roads.values()) { const [d, x, z] = near(s.p, q.x, q.z); if (d < s.w / 2 + .05) bad.push(`${q.x.toFixed(1)}, ${q.z.toFixed(1)} is ${(s.w / 2 - d).toFixed(1)} m into a street`); if (d - s.w / 2 < 8 && (x - q.x) * q.uz - (z - q.z) * q.ux > 0) faced = true; } if (faced) left++; }
    if (left < l.length / 2) bad.push(`${r.p[0]}, ${r.p[1]} faces no street`);
  } ok(!bad.length, bad.join('\n'));
}
export function railsKeepClearOfWalls() {
  for (const r of TOWN_RAILS) for (const q of stops(r.p)) for (const p of builds.values()) if (Math.abs(p[0] - q.x) < 150 && Math.abs(p[1] - q.z) < 150) ok(near([...p, p[0], p[1]], q.x, q.z)[0] > .6, `${q.x}, ${q.z}`);
}
export function everyRailIsDrawnOnceAndStopsCars() {
  const g = new Geo(0, 0), col = new Col(); townRails(() => 0, g, col, () => true, true); const all = col.i.length; ok(all >= TOWN_RAILS.reduce((s, r) => s + stops(r.p).length - 1, 0) * 6);
  let sum = 0; for (let x = -30; x < 30; x++) for (let z = -15; z < 15; z++) { const c = new Col(); townRails(() => 0, new Geo(0, 0), c, (a, b) => Math.floor(a / 128) === x && Math.floor(b / 128) === z, false); sum += c.i.length; } ok(sum === all, `${sum} of ${all}`);
}
export function nothingStandsInARail() {
  const bad: string[] = []; for (const c of chunks) for (const [k, x, z] of (c.p ?? []) as [string, number, number][]) for (const r of TOWN_RAILS) if (Math.abs(r.p[0] - x) < 60 && near(r.p, x, z)[0] < .3) bad.push(`${k} ${x}, ${z}`); ok(!bad.length, bad.join('\n'));
}
