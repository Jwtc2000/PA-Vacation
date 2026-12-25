// Still water inland: levels from tools/pa/make_ponds.py, surfaces from src/regions/pa/still.ts.
import fs from 'node:fs';
import { ok, equal } from 'node:assert/strict';
import * as THREE from 'three';
import { readGrid } from '../server/grid';
import { cut, DECK, still } from '../src/regions/pa/still';
import { Terrain, type AData, type ChunkData, type WorldMeta } from '../src/world/types';

const D = 'public/data-pa/', W = JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')) as WorldMeta, T = new Terrain(W, readGrid(fs.readFileSync(D + 'terrain.bin')), readGrid(fs.readFileSync(D + 'outer.bin')), undefined as never);
const C = fs.readdirSync(D + 'c').map(f => { const [x, z] = f.slice(0, -5).split('_').map(Number); return { x0: x * 128, z0: z * 128, d: JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData }; }), H = C.flatMap(c => (c.d.a ?? []).filter(a => a.k === 'H').map(a => ({ ...c, a })));
const inside = (p: number[], x: number, z: number) => { let o = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) o = !o; return o; };
const wet = H.filter(h => h.a.y !== undefined);

/** Ponds have water near the height of their ground, and one level through all squares of the map they lie in. */
export function pondsHaveWater() {
  ok(wet.length > 30, `${wet.length}`); let under = 0;
  for (const h of wet) { const a = h.a, x = (Math.min(...a.p.filter((_, i) => !(i % 2))) + Math.max(...a.p.filter((_, i) => !(i % 2)))) / 2, z = (Math.min(...a.p.filter((_, i) => i % 2)) + Math.max(...a.p.filter((_, i) => i % 2))) / 2; ok(a.y! > W.lake + 1); ok(Math.abs(a.y! - T.at(x, z)) < 2.5, `${x} ${z}: water at ${a.y}, ground ${T.at(x, z).toFixed(1)}`); if (a.y! > T.at(x, z)) under++; for (const o of wet) if (o !== h && [0, 2, 4].some(i => inside(o.a.p, a.p[i], a.p[i + 1]))) equal(o.a.y, a.y); }
  ok(under > wet.length * .7, `${under} of ${wet.length}`); return `${wet.length} pieces`;
}
/** No tree grows out of the water, and no car stands on the pool's deck. */
export function nothingStandsInTheWater() {
  let n = 0; for (const { a, d } of wet) for (let i = 0; i < (d.t?.length ?? 0); i += 5) { const [x, z] = [d.t![i], d.t![i + 1]]; if (!inside(a.p, x, z) || (a.h ?? []).some(h => inside(h, x, z))) continue; n++; let far = 99; for (const p of [a.p, ...a.h ?? []]) for (let k = 0; k < p.length; k += 2) { const j = (k + 2) % p.length, ux = p[j] - p[k], uz = p[j + 1] - p[k + 1], t = Math.max(0, Math.min(1, ((x - p[k]) * ux + (z - p[k + 1]) * uz) / (ux * ux + uz * uz || 1))); far = Math.min(far, Math.hypot(x - p[k] - ux * t, z - p[k + 1] - uz * t)); } ok(far < 1.1, `a tree at ${x}, ${z}`); }
  for (const { d } of C) for (const v of d.v ?? []) ok(!DECK.parasols.some(p => Math.hypot(p[0] - v[0], p[1] - v[1]) < 2.5), `a car at ${v[0]}, ${v[1]}`); return `${n} on the banks`;
}
/** Every piece is drawn inside its own square of the map, where the outline is, and the two pools and the fountain have a rim. */
export function waterIsDrawnWhereItIs() {
  let rims = 0; for (const { a, x0, z0 } of H) {
    const o = still(a, x0, z0, true, (x, z) => T.at(x, z)); if (a.y === undefined) { equal(o.length, 0); continue; } if (cut(a.p, x0, z0).length < 6) continue; const g = (o[0] as THREE.Mesh).geometry.getAttribute('position'); ok(g.count >= 3);
    for (let i = 0; i < g.count; i++) { const x = g.getX(i), z = -g.getY(i); ok(x > -.02 && x < 128.02 && z > -.02 && z < 128.02, `${x} ${z}`); } if (a.wa) { rims++; ok(o.length > 1); } equal(still(a, x0, z0, false, () => 0).length, 1);
  } ok(rims >= 3, `${rims}`); const s = cut([-2, 10, 10, 10, 10, 20, -2, 20], 0, 0); equal(s.length, 8); equal(Math.min(...s.filter((_, i) => !(i % 2))), 0); return `${rims} with a rim`;
}
