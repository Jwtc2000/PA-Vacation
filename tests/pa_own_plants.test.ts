// Models of our own that stand in for the original's: trees in leaf, the chess set, the goose.
import { ok } from 'node:assert/strict';
import type * as THREE from 'three';
import { TALL } from '../src/chess/lawn';
import { chessman } from '../src/pa/chessmen';
import { gooseSkin } from '../src/regions/pa/nature/goose';
import { inLeaf } from '../src/regions/pa/plants/broadleaf';

const whole = (g: THREE.BufferGeometry, n: string) => { for (const k of ['position', 'normal']) { const a = g.attributes[k].array; for (let i = 0; i < a.length; i++) ok(Number.isFinite(a[i]), `${n} ${k}`); } g.computeBoundingBox(); return g.boundingBox!; };
/** Far trees are pictures as wide as the tree is tall (Trees.bake): a wider crown would be cut off at the sides. */
export function crownsFitTheirPictures() { const o: string[] = []; for (const [k, s] of [['maple', 101], ['alder', 108], ['maple', 115], ['cherry', 122]] as const) { const t = inLeaf(k, s), b = whole(t.leaf, k), w = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z); whole(t.wood, k); ok(w < .56 && t.cr < .5, `${k} ${s}: ${w}`); ok(Math.abs(b.max.y - 1) < .01 && b.min.y > .1, k); ok(t.leaf.index!.count / 3 < 4000, k); o.push(`${k} ${t.cr.toFixed(2)}`); } return o.join(', '); }
/** Hands pick a piece up by its height, and pieces stand inside their squares. */
export function chessPiecesFitTheBoard() { ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'].forEach((n, i) => { const b = whole(chessman(n + '_white').g, n); ok(Math.abs(b.min.y) < 1e-4 && Math.abs(b.max.y - TALL[i + 1]) < .008, `${n} is ${b.max.y} tall`); ok(Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) < .0289, `${n} is too wide`); }); }
/** The goose stands on the ground, and each of its five bones moves something. */
export function theGooseHoldsTogether() { const g = gooseSkin(), b = whole(g, 'goose'); ok(Math.abs(b.min.y) < .02 && b.max.y > .9 && b.max.y < 1.1, `${b.min.y} to ${b.max.y}`); const si = g.attributes.skinIndex, w = g.attributes.skinWeight, on = [0, 0, 0, 0, 0]; for (let i = 0; i < si.count; i++) for (let j = 0; j < 4; j++) on[si.getComponent(i, j)] += w.getComponent(i, j); ok(on.every(q => q > 20), on.join()); }
