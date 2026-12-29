// The garages, sheds and small houses that street photos show and the map lacked, and those that are gone (tools/pa/photo_sheds.py, tools/regions/pa-sheds-south.json).
import fs from 'fs';
import type { ChunkData } from '../src/world/types';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const J = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), L = J('tools/regions/pa-sheds-south.json') as { gone: number[]; new: { i: number; p: number[]; e: number; tp: number }[] };
const B = fs.readdirSync('public/data-pa/c').flatMap(f => (J('public/data-pa/c/' + f) as ChunkData).b ?? []), at = new Map(B.map(b => [b.i, b]));
const inside = (x: number, z: number, p: number[]) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };

/** Every building of the list stands once, as the list has it, and none of the gone ones is left. */
export function theListIsOnTheMap() { for (const v of L.new) { const b = B.filter(q => q.i === v.i); ok(b.length === 1, `${v.i} stands ${b.length} times`); ok(JSON.stringify(b[0].p) === JSON.stringify(v.p) && b[0].e === v.e, `${v.i} differs from the list: run tools/pa/photo_sheds.py south`); } for (const i of L.gone) ok(!at.has(i), `${i} is gone in the photos`); return `${L.new.length} new, ${L.gone.length} gone`; }
/** None of them stands inside another building, and none of the others reaches into it. */
export function theyStandClear() { for (const v of L.new) for (const b of B) { if (b.i === v.i || Math.hypot(b.p[0] - v.p[0], b.p[1] - v.p[1]) > 80) continue; for (let k = 0; k < v.p.length; k += 2) ok(!inside(v.p[k], v.p[k + 1], b.p), `${v.i} stands in ${b.i}`); for (let k = 0; k < b.p.length; k += 2) ok(!inside(b.p[k], b.p[k + 1], v.p), `${b.i} stands in ${v.i}`); } }
/** They are the size of a garage, a shed or a small house. */
export function theyAreSmallBuildings() { for (const v of L.new) { const s = [0, 2, 4, 6].map(k => Math.hypot(v.p[k] - v.p[(k + 2) % 8], v.p[k + 1] - v.p[(k + 3) % 8])); ok(Math.min(...s) > 1.4 && Math.max(...s) < 22, `${v.i} is ${s.map(q => q.toFixed(1))} m`); ok(v.tp >= v.e && v.tp < 9.5, `${v.i} is ${v.tp} m high`); } }
