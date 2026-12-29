// Trash carts, mailboxes, hydrants, manhole covers and drains of the grid south of downtown stand where street photos show them: the lists of tools/regions, stood by tools/pa/photo_curbside.py, make_covers.py, make_trailers.py, make_carts.py and make_mail.py.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { YARD } from '../src/regions/pa/yard';
import { Kit } from '../src/world/kit';
import type { ChunkData, Prop } from '../src/world/types';

const D = 'public/data-pa/', P = fs.readdirSync(D + 'c').flatMap(f => (JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData).p ?? []), R = (f: string) => JSON.parse(fs.readFileSync(`tools/regions/${f}.json`, 'utf8'));
const S = R('pa-curbside-south') as { hydrant: [number, number][]; covers: [string, number, number][] }, AREA = (R('pa-fences-south') as { area: number[][] | number[][][] }).area, near = (L: Prop[], x: number, z: number) => L.reduce((d, p) => Math.min(d, Math.hypot(p[1] - x, p[2] - z)), 1e9);
const inside = (x: number, z: number) => AREA.some(q => { const p = (Array.isArray(q[0]) ? (q as number[][]).flat() : q) as number[]; let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; });

/** Nine carts in ten stand within three metres of their place in the photo. */
export function cartsStandWhereSeen() {
  const L = (R('pa-carts') as { things: [string, number, number][] }).things.filter(q => q[0].startsWith('cart') && inside(q[1], q[2])), G = P.filter(p => p[0].startsWith('cart') && inside(p[1], p[2])); ok(L.length > 1900 && Math.abs(G.length - L.length) < L.length * .05, `${G.length} of ${L.length}`);
  const far = L.filter(q => near(G, q[1], q[2]) > 3).length; ok(far < L.length * .1, `${far} of ${L.length} are more than 3 m off`); return `${G.length} carts, ${far} far from their place`;
}
export function hydrantsStandWhereSeen() { const H = P.filter(p => p[0] === 'hydrant'), far = S.hydrant.filter(q => near(H, ...q) > 2.6); ok(S.hydrant.length > 30 && !far.length, `${far.join(' ')}`); return `${S.hydrant.length}`; }
/** The covers and drains of the photos are in the street, in the shape they have there. */
export function coversLieWhereSeen() {
  const d = JSON.parse(fs.readFileSync(D + 'covers.json', 'utf8')) as number[], K = ['cover', 'grate', 'drain']; let good = 0; for (const [k, x, z] of S.covers) { let hit = false; for (let i = 0; i < d.length && !hit; i += 4) hit = K[d[i + 3]] === k && Math.hypot(d[i] - x, d[i + 1] - z) < 4; if (hit) good++; }
  ok(good > S.covers.length * .85, `${good} of ${S.covers.length}`); return `${good} of ${S.covers.length}`;
}
/** The round trash can and the drum have the size of real ones. */
export function cansHaveASize() { for (const [k, h] of [['can', .8], ['barrel', .87]] as const) { const q = new Kit(); YARD[k].f(q); const g = q.geo(); g.computeBoundingBox(); ok(Math.abs(g.boundingBox!.max.y - h) < .06 && g.boundingBox!.min.y > -.01, `${k} is ${g.boundingBox!.max.y} m tall`); } }
