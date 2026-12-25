// The people of Port Angeles (src/regions/pa/people.ts, src/pa/wardrobe.ts, tools/pa/make_people.py).
import fs from 'node:fs';
import type { Look, Manifest } from '../src/npc/chars';
import { eyesOf } from '../src/regions/pa/faces';
import { CLOTH, FACE, GLASSES, HATS, LEGWEAR, atHome, dyes, freshLook, paLooks, worn } from '../src/regions/pa/people';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, json = (f: string) => JSON.parse(fs.readFileSync('public/assets/chars/' + f, 'utf8')) as Manifest, SHAPES = ['f0', 'f1', 'f2', 'm0', 'm1', 'm2'];
const size = (f: string) => { try { return fs.statSync('public/assets/chars/' + f).size; } catch { return 0; } };

/** Every mesh and texture in the list is shipped, small enough, and nothing made for the list is left over. */
export function everyFileIsThere() {
  const p = json('pa_people.json'), glb = new Set<string>(), tex = new Set<string>(); for (const l of Object.values(p.shapes)) for (const o of l) { glb.add(o.glb); for (const q of o.parts) if (q.f) tex.add(q.f); }
  for (const l of Object.values(p.hair)) for (const h of l) { glb.add(h.glb); tex.add(h.f); } for (const l of Object.values(p.extra!)) for (const e of Object.values(l)) { glb.add(e.glb); tex.add(e.f); } for (const l of Object.values(p.skins)) l.forEach(s => tex.add(s)); p.eyes!.forEach(e => tex.add(e)); for (const [f, b] of Object.entries(p.bumps!)) { ok(tex.has(f), `${b} is for ${f}, which nobody wears`); tex.add(b); }
  let n = 0; for (const f of [...[...glb].map(g => g + '.glb'), ...[...tex].map(t => t + '.webp')]) { const b = size(f); ok(b > 0, 'missing ' + f); ok(b < 420e3, `${f} is ${b} bytes`); n += b; }
  const left = fs.readdirSync('public/assets/chars').filter(f => /^([csn]_)?(pw|pa)_/.test(f) && f !== 'pa_people.json' && f !== 'pa_moves.bin' && !glb.has(f.replace('.glb', '')) && !tex.has(f.replace('.webp', ''))); ok(!left.length, 'not used: ' + left.join(' ')); return `${glb.size} meshes, ${tex.size} textures, ${(n / 1e6).toFixed(1)} MB`;
}
/** None of the campus clothes, hair, bodies or skins are left in the list. */
export function nothingFromTheCampus() {
  const p = json('pa_people.json'), u = json('chars.json'), all = (m: Manifest) => [...Object.values(m.shapes).flat().flatMap(o => [o.glb, ...o.parts.map(q => q.f)]), ...Object.values(m.hair).flat().flatMap(h => [h.glb, h.f]), ...Object.values(m.skins).flat()].filter(Boolean) as string[], was = new Set(all(u)); const same = [...new Set(all(p))].filter(f => was.has(f)); ok(!same.length, 'shared with the campus: ' + same.join(' '));
}
/** Every body has every outfit. Other code gives outfits by number: 8 for men and 4 for women has to be a sweater (the gold hoodie), 2 the rain shell (the police). */
export function outfitsKeepTheirNumbers() {
  const p = json('pa_people.json'); for (const s of SHAPES) { const n = p.shapes[s].map(o => o.name); ok(n.length === 12 && new Set(n).size === 12, `${s}: ${n}`); ok(n[s[0] === 'm' ? 8 : 4] === 'Cable Sweater' && n[2] === 'Rain Shell', `${s}: ${n}`); ok(p.hair[s].length === 11 && p.own![s] < 11, `${s} hair`); for (const x of [...HATS, ...GLASSES, ...s[0] === 'm' ? FACE : [], ...p.hair[s].map(h => 'u_' + h.name)]) ok(!!p.extra![s][x], `${s} has no ${x}`); }
}
/** Whatever takes a colour is one that chars.ts knows how to dye, so the colour buttons do something for every outfit. */
export function everyOutfitTakesColour() { for (const [s, l] of Object.entries(json('pa_people.json').shapes)) for (const o of l) for (const q of o.parts) if (/^cloth[01]$/.test(q.r)) ok(!!dyes[q.f!.slice(2)], `${s} ${o.name}: ${q.f} cannot be dyed`); }
/** Every local wears an outfit, hair and extras that their body has, looks different, and fits the crowd's picture sheet of nine pieces. */
export function everyLocalIsDressed() {
  const m = json('pa_people.json'), L = paLooks(16, m); ok(L.length === 16 && paLooks(10, m).length === 10, `${L.length} looks`); ok(m.shapes.m2[L[0].outfit].name === 'Flannel Shirt' && m.shapes.m1[L[4].outfit].name === 'Deckhand Bibs' && m.shapes.f2[L[3].outfit].name === 'Cable Sweater', 'wrong outfits');
  for (const l of L) { const o = m.shapes[l.shape][l.outfit]; ok(!!o && l.skin < (m.skins[l.shape] ?? m.skins[l.shape[0]]).length && l.hair >= 0, `${l.shape} outfit ${l.outfit} skin ${l.skin}`); for (const x of l.x ?? []) ok(!!m.extra![l.shape][x], `${l.shape} has no ${x}`); const n = o.parts.length + 1 + (l.x?.length ?? 0) + 1; ok(n <= 9, `${l.shape} ${o.name} has ${n} pieces`); }
  const n = new Set(L.map(l => [l.shape, l.outfit, l.hair, l.x, l.skin].join())); ok(n.size === 16, `${n.size} different looks`); return `${L.filter(l => l.shape[1] === '2').length} of 16 are older`;
}
/** A new player's first look only uses what their body has. */
export function newPlayersAreDressed() {
  const m = json('pa_people.json'); let s = 1; const r = () => { s = s * 16807 % 2147483647; return s / 2147483647; }, seen = new Set<string>(); for (let i = 0; i < 600; i++) { const l = freshLook(m, r); ok(!!m.shapes[l.shape]?.[l.outfit] && !!m.hair[l.shape][l.hair] && l.skin < 6, JSON.stringify(l)); for (const x of l.x ?? []) ok(!!m.extra![l.shape][x], `${l.shape} has no ${x}`); ok(LEGWEAR.includes(l.pant!) && CLOTH.includes(l.tint!), `${l.tint} ${l.pant}`); seen.add(`${l.shape}${l.outfit}`); } ok(seen.size > 60, `only ${seen.size} of 72 body and outfit pairs`);
}
/** On a map without these bodies and hats, a Port Angeles character falls back to a body the map has and keeps its hair. */
export function campusShowsThemToo() {
  const u = json('chars.json'), l: Look = { shape: 'm2', outfit: 3, hair: 1, skin: 0, x: ['beanie'] }, c = atHome(l, u); ok(c.shape === 'm0' && l.shape === 'm2', c.shape); ok(atHome({ ...l, shape: 'f1' }, u).shape === 'f1', 'changed a body the map has'); ok(!worn(c, u).some(x => x.startsWith('u_')), 'hat hair without a hat');
}
/** The triangles of each part of a dressed person, read from the file's own list. */
const tris = (f: string) => { const b = fs.readFileSync(`public/assets/chars/${f}.glb`), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as { nodes: { name: string; mesh?: number }[]; meshes: { primitives: { indices: number; attributes: Record<string, number> }[] }[]; accessors: { count: number }[] }; return Object.fromEntries(g.nodes.filter(n => n.mesh !== undefined).map(n => { const p = g.meshes[n.mesh!].primitives[0]; return [n.name, { n: g.accessors[p.indices].count / 3, shade: 'COLOR_0' in p.attributes }]; })); };
/** A face needs enough corners to have a mouth and a chin, a phone needs few, and the shaders expect the folds' shadow on every body and garment. */
export function peopleAreFineButNotHeavy() {
  let most = 0, far = 0; for (const [s, l] of Object.entries(json('pa_people.json').shapes)) for (const o of l) {
    const t = tris(o.glb); ok(t.body.n > 4200, `${s} ${o.name}: a body of ${t.body.n}`); for (const [k, q] of Object.entries(t)) if (/^(body|cloth|shoes)/.test(k)) ok(q.shade, `${s} ${o.name}: ${k} has no shadow in it`);
    const sum = (low: boolean) => Object.entries(t).reduce((a, [k, q]) => a + (k.endsWith('_lod') === low ? q.n : 0), 0); most = Math.max(most, sum(false)); far = Math.max(far, sum(true));
  } ok(most < 16200 && far < 3400, `${most} near, ${far} far`); return `at most ${most} triangles near, ${far} far`;
}
/** Eye colour comes from the rest of the look, so everyone online sees the same face. */
export function eyesFollowTheLook() {
  const l: Look = { shape: 'f0', outfit: 0, hair: 0, skin: 0, hairTint: '#cfa464' }, E = json('pa_people.json').eyes!; ok(!!eyesOf(l, E) && eyesOf(l, E) === eyesOf({ ...l, outfit: 5, tint: '#a5322e' }, E), 'new clothes changed the eyes'); ok(new Set(['#cfa464', '#a04c28', '#74502f', '#8f6640', '#85858c', '#a9a9ac'].flatMap(hairTint => [0, 3, 4].map(skin => eyesOf({ ...l, hairTint, skin }, E)))).size > 2, 'everyone has the same eyes');
}
