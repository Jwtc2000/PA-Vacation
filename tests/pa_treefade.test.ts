import type * as THREE from 'three';
import { casters, FADE, KINDS, leafLevels, reach, setReach, TINT } from '../src/regions/pa/treefade';
import { CEDAR, conifer, FIR, shrubTree } from '../src/regions/pa/conifers';
import { shorePine } from '../src/regions/pa/plants/shorepine';
const ok = (c: unknown, m = 'failed') => { if (!c) throw new Error(m); };
const top = (g: THREE.BufferGeometry) => { const p = g.attributes.position; let y = 0; for (let i = 0; i < g.index!.count; i++) y = Math.max(y, p.getY(g.index!.getX(i))); return y; };
/** The nearest trees get the models, whatever order the squares of the map came in. */
export function nearestTreesGetTheModels() {
  ok(reach([400, 100, 900], 5, 50) === 50); ok(reach([900, 100, 400, 1600], 2, 50) === 30); ok(reach([1600, 400, 100, 900], 2, 50) === 30);
  setReach(3, 50); ok(FADE[3].y === 50 && FADE[3].x < 40, 'both are drawn over a stretch of the way'); ok(TINT.length === KINDS);
}
/** The light model is as high as the full one, and the full one starts as the light one ends, or a tree jumps when the player comes near. */
export function lightAndFullModelMeet() {
  for (const g of [conifer(FIR).leaf, conifer(CEDAR).leaf, shrubTree().leaf, shorePine(61).leaf]) {
    const { full, light } = leafLevels(g, 1.35), a = full.attributes.aCard, p = full.attributes.position, q = light.attributes.position, used = new Set(Array.from(light.index!.array)), part = light.index!.count / full.index!.count;
    ok(Math.abs(top(light) - top(full)) < .08, `heights ${top(light)} and ${top(full)}`); ok(part > .4 && part < .6, `${part} of the leaves`);
    for (let i = 0; i < p.count; i++) { ok((a.getW(i) === 2) === used.has(i), 'marked wrong'); if (used.has(i)) ok(Math.abs(a.getX(i) + (p.getX(i) - a.getX(i)) * 1.35 - q.getX(i)) < 1e-4, 'corner off'); }
  }
}
/** A tree that stands apart always throws a shadow; in dense woods some do, and always the same ones. */
export function shadowsInDenseWoods() {
  const row = (x: number, z: number) => [x, 0, z, 20, 1, 3, 0], wood = Array.from({ length: 400 }, (_, i) => row((i % 20) * 4, (i / 20 | 0) * 4)).flat(), it = new Float32Array([...wood, ...row(300, 300)]), a = casters(it), n = a.slice(0, 400).reduce((t, v) => t + v, 0);
  ok(a[400] === 1, 'a lone tree without a shadow'); ok(n > 120 && n < 260, `${n} of 400`); ok(casters(new Float32Array(it)).join() === a.join(), 'not the same trees twice'); return `${n} of 400`;
}
