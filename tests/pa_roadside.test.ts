// What stands beside the waterfront trail (tools/pa/make_roadside.py): src/regions/pa/roadside/ and the alders of the bluffs.
import fs from 'fs';
import { readGrid } from '../server/grid.js';
import type { ChunkData } from '../src/world/types';
import { Kit } from '../src/world/kit';
import { bankAlder } from '../src/regions/pa/plants/bankalder';
import { type Plan, RUNS, squares, STEP } from '../src/regions/pa/roadside/plan';
import { MODELS } from '../src/regions/pa/roadside/runs';
import { THINGS } from '../src/regions/pa/roadside/things';
import { STREET } from '../src/regions/pa/roadside/street';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); }, D = 'public/data-pa/', m = JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')), h = readGrid(fs.readFileSync(D + 'terrain.bin')) as Uint16Array;
const at = (x: number, z: number) => m.hmin + h[Math.round((z - m.z0) / m.cell - .5) * m.w + Math.round((x - m.x0) / m.cell - .5)] * m.hs, plan = JSON.parse(fs.readFileSync(D + 'roadside.json', 'utf8')) as Plan, C = fs.readdirSync(D + 'c').map(f => JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData);
export function test() {
  // every entry of the plan has a model, whole numbers and a place on land or just off it
  for (const r of plan.runs) { ok(RUNS.includes(r.k) && MODELS[r.k] && STEP[r.k] > 0, `no model for a ${r.k}`); ok(r.p.length >= 4 && r.p.length % 2 === 0 && r.p.every(Number.isFinite), `${r.k} with a bad line`); if (r.y) ok(r.y.length === r.p.length / 2 && r.y.every(Number.isFinite), `${r.k} at ${r.p[0]}: a height for each corner`); }
  for (const t of plan.things) { ok(THINGS[t.k], `no model for a ${t.k}`); ok([t.x, t.z, t.yaw, ...t.n ?? []].every(Number.isFinite), `${t.k} has bad numbers`); for (const b of t.b ?? []) ok(b.w > 0 && b.h > 0 && (!b.t.some(q => /\d/.test(q)) || ['route', 'state', 'marker', 'ahead', 'toward'].includes(b.f ?? '') || /^(SPEED,LIMIT,\d\d|\d\d MPH(,.*)?|\d\d MIN,LIMIT|(West|East|[NSEW]) \d+(st|nd|rd|th) St)$/.test(b.t.join())), 'a sign with a number on it'); }
  // nothing stands in a building
  // (a lid and solar panels lie on its roof)
  const inside = (p: number[], x: number, z: number) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }, B = C.flatMap(c => c.b ?? []);
  for (const t of plan.things) ok(['lid', 'panels', 'brickstack'].includes(t.k) || !B.some(b => Math.abs(b.p[0] - t.x) < 200 && inside(b.p, t.x, t.z)), `${t.k} in a house at ${t.x},${t.z}`);
  // every square builds, with sound geometry and not too much of it
  const S = squares(plan, at); let most = 0, n = 0;
  for (const [k, s] of S) {
    const K = new Kit(), wire: number[] = [], clear: number[] = []; for (const q of s.pieces) MODELS[q.r.k](K, q, wire, clear); for (const t of s.things) THINGS[t.k].make(K, t.n ?? [], t); n += s.things.length; ok([wire, clear].every(m => m.length % 20 === 0 && m.every(Number.isFinite)), `wire in ${k}`); if (!K.parts.length) continue;
    const g = K.geo(), p = g.attributes.position.array as Float32Array; for (let i = 0; i < p.length; i += 7) ok(Number.isFinite(p[i]), `broken geometry in ${k}`); most = Math.max(most, p.length / 9); g.dispose();
  }
  ok(n === plan.things.length, 'every thing is in one square'); ok(most < 90000, `${Math.round(most)} triangles in one square`);
  // the rocks: kinds shore/things.ts knows, none on the trail
  const b = fs.readFileSync(D + 'riprap.bin'); ok(b.length % 8 === 0 && b.length > 800, 'riprap.bin'); for (let i = 0; i < b.length; i += 8) ok(b.readInt16LE(i + 4) >> 8 <= 8 && b.readInt16LE(i + 6) > 0, 'a rock of no kind');
  const trail = C.flatMap(c => (c.r ?? []).filter(r => r.c === 'cyc' && (r.k === 'V' || r.k === 'E'))), off = (x: number, z: number) => { let d = 1e9; for (const r of trail) for (let i = 0; i + 3 < r.p.length; i += 2) { const [ax, az, bx, bz] = r.p.slice(i, i + 4), dx = bx - ax, dz = bz - az; if (Math.abs(ax - x) > 150) continue; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t) - r.w / 2); } return d; };
  ok(trail.length > 25, `${trail.length} pieces of trail`); let on = 0; for (let i = 0; i < b.length; i += 8) if (off(b.readInt16LE(i) / 8, b.readInt16LE(i + 2) / 8) < -.2) on++; ok(on === 0, `${on} rocks on the trail`);
  const props = C.flatMap(c => c.p ?? []).filter(p => p[0] in STREET); ok(props.filter(p => p[0] === 'traillamp').length >= 30, 'the trail has its lamps'); for (const p of props) ok(off(p[1], p[2]) > 0, `${p[0]} on the trail at ${p[1]}`);
  const alders = C.reduce((a, c) => { const t = c.t ?? []; for (let i = 3; i < t.length; i += 5) if (t[i] === 4) { a++; ok(off(t[i - 3], t[i - 2]) > .4, `an alder in the trail at ${t[i - 3]}`); } return a; }, 0); ok(alders > 400, `${alders} alders`);
  for (const leafy of [true, false]) { const t = bankAlder(leafy); ok(t.cr > .1 && t.cr < .6 && t.wood.attributes.position.count < 9000 && t.leaf.attributes.position.count < 9000, 'the alder has a sound size'); }
  return `${plan.runs.length} runs, ${n} things, ${b.length / 8} rocks, ${alders} alders, at most ${Math.round(most / 1000)}k triangles a square`;
}
