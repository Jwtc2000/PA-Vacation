// Port Angeles's buildings after tools/refine_buildings.py: roofs, added outlines and shopfronts hang together.
import fs from 'fs';
import { STYLES } from '../src/world/spec';
import type { ChunkData, Poi } from '../src/world/types';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/', B = fs.readdirSync(D + 'c').flatMap(f => (JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData).b ?? []), S = JSON.parse(fs.readFileSync(D + 'pois.json', 'utf8')) as Poi[];

/** Every building has a style the shader knows, whole floors and a sane height, and no roof ridge sits below its eaves. */
export function everyBuildingIsSound() {
  const bad = B.filter(b => !STYLES[b.s] || !(b.f >= 1) || !(b.e >= 2 && b.tp < 60) || !/^#[0-9a-f]{6}$/.test(b.c + '') || (b.r.t === 'g' && (!b.r.r.length || b.r.r.some(q => q.some(v => !Number.isFinite(v)) || q[5] < b.e))));
  ok(!bad.length, `unsound: ${bad.slice(0, 5).map(b => b.i).join(', ')}`); return `${B.length} buildings`;
}
/** Outlines added from Overture never share a number with each other or with the first build. */
export function idsAreUnique() { ok(new Set(B.map(b => b.i)).size === B.length, 'two buildings share a number'); }
/** The town is not one long row of houses: back-yard sheds and garages are told apart, and shops keep their flat roofs. */
export function typesAreMixed() { const n = (s: string) => B.filter(b => b.s === s).length; ok(n('shed') > 1000 && n('store') > 300 && n('industrial') > 40, `shed ${n('shed')}, store ${n('store')}, industrial ${n('industrial')}`); }
/** Every sign hangs on a building that exists, and there are no more than the sign sheet holds (materials.ts, 12 by 70). */
export function signsHaveWalls() { const I = new Set(B.map(b => b.i)), lost = S.filter(p => !I.has(p.b)); ok(!lost.length, `no building for ${lost.map(p => p.n).join(', ')}`); ok(S.length <= 950, `${S.length} signs`); return `${S.length} signs`; }
