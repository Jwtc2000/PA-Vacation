// The people of Port Angeles (src/regions/pa/people.ts, tools/pa/make_people.py).
import fs from 'node:fs';
import type { Manifest } from '../src/npc/chars';
import { paLooks } from '../src/regions/pa/people';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, json = (f: string) => JSON.parse(fs.readFileSync('public/assets/chars/' + f, 'utf8')) as Manifest, there = (f: string) => fs.existsSync('public/assets/chars/' + f);
/** The two lists put together as addPeople does in Port Angeles. */
const both = () => { const m = json('chars.json'), p = json('pa_people.json'); for (const s in p.shapes) m.shapes[s] = [...m.shapes[s] ?? [], ...p.shapes[s]]; return Object.assign(m, { hair: { ...m.hair, ...p.hair }, skins: { ...m.skins, ...p.skins }, extra: p.extra }); };

/** Every mesh and texture in the list is shipped. */
export function everyFileIsThere() {
  const p = json('pa_people.json'), glb = new Set<string>(), tex = new Set<string>(); for (const l of Object.values(p.shapes)) for (const o of l) { glb.add(o.glb); for (const q of o.parts) if (q.f) tex.add(q.f); }
  for (const l of Object.values(p.hair)) for (const h of l) { glb.add(h.glb); tex.add(h.f); } for (const l of Object.values(p.extra!)) for (const e of Object.values(l)) { glb.add(e.glb); tex.add(e.f); } for (const l of Object.values(p.skins)) l.forEach(s => tex.add(s));
  for (const g of glb) ok(there(g + '.glb'), 'missing ' + g); for (const t of tex) ok(there(t + '.webp'), 'missing ' + t); return `${glb.size} meshes, ${tex.size} textures`;
}
/** Every local wears an outfit, hair, hat and beard that their body really has, and nobody wears a campus print. */
export function everyLocalIsDressed() {
  const m = both(), L = paLooks(16, m); ok(L.length === 16 && paLooks(10, m).length === 10, `${L.length} looks`);
  for (const l of L) { const o = m.shapes[l.shape][l.outfit]; ok(!!o && l.skin < (m.skins[l.shape] ?? m.skins[l.shape[0]]).length, `${l.shape} outfit ${l.outfit} skin ${l.skin}`); for (const x of l.x ?? []) ok(!!m.extra![l.shape][x], `${l.shape} has no ${x}`); ok(!o.parts.some(p => /c_(male_casualsuit0[26]|female_casualsuit02)$/.test(p.f ?? '')), `${o.name} has a campus print`); ok(l.hair >= 0 || !!l.x?.includes('under'), 'a hat with no hair under it'); }
  const n = new Set(L.map(l => [l.shape, l.outfit, l.hair, l.x, l.skin].join())); ok(n.size === 16, `${n.size} different looks`); return `${L.filter(l => l.shape[1] === '2').length} of 16 are older`;
}
/** The names in the list are the ones asked for: a renamed outfit would quietly fall back to the first. */
export function outfitsAreFoundByName() { const m = both(), L = paLooks(16, m); ok(m.shapes.m2[L[0].outfit].name === 'Flannel Shirt' && m.shapes.f0[L[1].outfit].name === 'Harbor Hoodie' && m.shapes.m1[L[4].outfit].name === 'Facilities', 'wrong outfits'); }
