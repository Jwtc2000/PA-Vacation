// Port Angeles's evergreens: which trees they are (tools/pa/tree_kinds.py) and how they look (src/regions/pa/conifers.ts).
import fs from 'node:fs';
import * as THREE from 'three';
import { ok } from 'node:assert/strict';
import { CEDAR, CLEAR, conifer, FIR, frost, keepClear, matte, shrubTree } from '../src/regions/pa/conifers';
import { shorePine } from '../src/regions/pa/plants/shorepine';

const D = 'public/data-pa/c/', SEEN: number[][] = JSON.parse(fs.readFileSync('tools/regions/pa-trees.json', 'utf8')).trees;
/** Trees the photos show stand in the map as the photos show them, and most of the town's trees are green in winter. */
export function photosDecide() {
  const at = new Map<string, number>(); let n = 0, green = 0; for (const f of fs.readdirSync(D)) { const t: number[] = JSON.parse(fs.readFileSync(D + f, 'utf8')).t ?? []; for (let i = 0; i < t.length; i += 5) { at.set(`${t[i].toFixed(1)},${t[i + 1].toFixed(1)}`, t[i + 3] === 7 ? 1 : t[i + 3]); n++; green += +(t[i + 3] === 1 || t[i + 3] === 7); } }
  const q = SEEN.map(([x, z, k]) => [k, at.get(`${x.toFixed(1)},${z.toFixed(1)}`)]).filter(([, g]) => g !== undefined && g !== 2), right = q.filter(([k, g]) => k === g).length;
  ok(q.length > 1400, `${q.length} found`); ok(right / q.length > .99, `run tools/pa/tree_kinds.py: ${right} of ${q.length}`); ok(green / n > .6 && green / n < .85, `${green / n}`); return `${right} of ${q.length}, ${Math.round(green / n * 100)}% evergreen`;
}
/** The small trees of yards and streets are mostly bare in winter, and most of the green ones are round (tools/pa/read_small_trees.py). */
export function smallTreesAreNotAllFirs() {
  const seen: number[][] = JSON.parse(fs.readFileSync('tools/regions/pa-small-trees.json', 'utf8')).trees, at = new Map<string, number>(), n = [0, 0, 0, 0, 0, 0, 0, 0]; for (const f of fs.readdirSync(D)) { const t: number[] = JSON.parse(fs.readFileSync(D + f, 'utf8')).t ?? []; for (let i = 0; i < t.length; i += 5) { at.set(`${t[i].toFixed(1)},${t[i + 1].toFixed(1)}`, t[i + 3]); if (t[i + 2] <= 6 && Math.round(t[i + 4] * 100) % 10 !== 1) n[t[i + 3]]++; } }
  const q = seen.map(([x, z, k]) => [k, at.get(`${x.toFixed(1)},${z.toFixed(1)}`)]).filter(([, g]) => g !== undefined), right = q.filter(([k, g]) => k === g).length, all = n.reduce((a, b) => a + b); ok(q.length > 750, `${q.length} found`); ok(right / q.length > .98, `run tools/pa/tree_kinds.py: ${right} of ${q.length}`);
  ok(n[0] / all > .5 && n[0] / all < .75 && n[1] < n[3], n.join()); return `bare ${n[0]}, conifers ${n[1]}, round ${n[3]}`;
}
/** The shore pine (tree kind 5): a whole tree of unit height, its crown inside the width the map scales it by, and light enough for a row of them. */
export function shorePinesAreWhole() { const c = shorePine(); for (const g of [c.wood, c.leaf]) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) ok(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i)) && p.getY(i) > -.1 && p.getY(i) < 1.03 && Math.hypot(p.getX(i), p.getZ(i)) < c.cr * 1.4); } ok(c.leaf.index!.count / 3 < 6000 && c.leaf.index!.count / 3 > 1000, `${c.leaf.index!.count / 3} triangles`); }
export function gardenEvergreensAreWhole() { const c = shrubTree(); for (const g of [c.wood, c.leaf]) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) ok(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i)) && p.getY(i) > -.1 && p.getY(i) < 1.03 && Math.hypot(p.getX(i), p.getZ(i)) < c.cr * 1.4); } ok(c.leaf.index!.count / 3 < 1500); }
export function conifersAreWhole() {
  for (const S of [FIR, CEDAR]) { const c = conifer(S); for (const g of [c.wood, c.leaf]) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) ok(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i)) && p.getY(i) < 1.03 && Math.hypot(p.getX(i), p.getZ(i)) < S.r * 1.6); } ok(c.leaf.index!.count / 3 < 1500, 'too many needles for a street full of them'); }
}
export function noCedarHangsIntoAStreet() {
  const it = new Float32Array([5, 0, 0, 15, 1, 2.5, 7, 30, 0, 0, 15, 1, 2.5, 7, 5, 0, 0, 15, 0, 2.5, 7]); keepClear(it, [{ k: 'A', c: 'res', w: 8, p: [0, -50, 0, 50] }]); ok(it[6] === 8 && it[13] === 7 && it[20] === 7);
  const bush = new Float32Array([5.4, 0, 0, 5, 3, 1.3, 7, 30, 0, 0, 5, 3, 1.3, 7]); keepClear(bush, [{ k: 'A', c: 'res', w: 8, p: [0, -50, 0, 50] }]); ok(bush[3] < 3.6 && bush[10] === 5, 'a garden evergreen by the street is cut back');
}
/** The camera must not end up inside a dark tree: needles and wood near it both ask how far off the player is. */
export function boughsOpenForTheCamera() {
  for (const f of [matte, frost]) {
    const m = new THREE.MeshStandardMaterial(); f(m); const s = { uniforms: {} as Record<string, unknown>, vertexShader: '', fragmentShader: '#include <common>\n#include <map_fragment>\n#include <alphatest_fragment>\n#include <lights_physical_fragment>' }; m.onBeforeCompile(s as never, null as never);
    ok(s.uniforms.uClear === CLEAR && s.fragmentShader.includes('uniform float uClear') && s.fragmentShader.includes('discard'));
  }
}
