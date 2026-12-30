/** How high the road is on a bridge. The ground sampler only knows the ravine floor below, and a car that took its tilt and its pull downhill
 *  from there stood on its nose in the middle of a level bridge and could not climb off it. The decks are the ones src/world/gen.worker.ts builds. */
import { G } from '../../core/ctx';
import { REGION } from '../../core/region';
import type { ChunkData } from '../../world/types';
import { isRamp } from './fleet/ramps';
import { garageTop } from './parkade';
import { topAt } from './wharfdeck';
import { terminalAt } from './works/yardplan';

export type Deck = NonNullable<ChunkData['d']>[number];
/** The deck is drawn this much above its surveyed line. */ const LIFT = .05;
/** A nose or tail may hang this far past the side or the end. */ const SIDE = 2, END = .6;
/** Farther than this above or below, it is another road's bridge. */ const STOREY = 2;
/** The same for a street that is known to be on a bridge: nav.json has the height of its ends, and the deck may arch or sag between them. */ const LOOSE = 4;

/** The surface of a deck at a place, and which way it runs there; undefined off the deck. */
export function onDeck(b: Deck, x: number, z: number): { y: number; dx: number; dz: number } | undefined {
  const p = b.p, n = p.length; let best = Infinity, o: { y: number; dx: number; dz: number } | undefined;
  for (let i = 0; i + 5 < n; i += 3) {
    const dx = p[i + 3] - p[i], dz = p[i + 5] - p[i + 2], l = Math.hypot(dx, dz); if (l < 1e-3) continue;
    const s = ((x - p[i]) * dx + (z - p[i + 2]) * dz) / l, t = Math.max(0, Math.min(1, s / l)), d = Math.hypot(x - p[i] - dx * t, z - p[i + 2] - dz * t); if (d >= best) continue;
    best = d; const past = i === 0 && s < -END || i + 6 >= n && s > l + END; o = past || d > b.w / 2 + SIDE ? undefined : { y: p[i + 1] + (p[i + 4] - p[i + 1]) * t + LIFT, dx: dx / l, dz: dz / l };
  }
  return o;
}

interface Near { b: Deck; x0: number; z0: number; x1: number; z1: number }
let list: Near[] = [], next = 0;
/** The bridges on the loaded part of the map, looked up again twice a second. */
function around() {
  const now = performance.now(); if (now < next) return list; next = now + 500; list = [];
  for (const c of G.world.chunks.values()) for (const b of c.data.d ?? []) { if (isRamp(b)) continue; const m = b.w / 2 + SIDE, X = b.p.filter((_, i) => i % 3 === 0), Z = b.p.filter((_, i) => i % 3 === 2); list.push({ b, x0: Math.min(...X) - m, z0: Math.min(...Z) - m, x1: Math.max(...X) + m, z1: Math.max(...Z) + m }); }
  return list;
}
function find(x: number, z: number, ok: (q: { y: number; dx: number; dz: number }) => boolean) { let y: number | undefined; for (const n of around()) { if (x < n.x0 || x > n.x1 || z < n.z0 || z > n.z1) continue; const q = onDeck(n.b, x, z); if (q && ok(q) && (y === undefined || q.y > y)) y = q.y; } const w = REGION.id === 'pa' ? topAt(x, z) ?? garageTop(x, z) ?? terminalAt(x, z) : undefined; /* the parking decks at The Wharf and on Front Street, and Terminal 1 */ if (w !== undefined && ok({ y: w, dx: 0, dz: 0 }) && (y === undefined || w > y)) y = w; return y; }

/** The height under a wheel at (x, z) of something that stands at height y: the bridge it is on, or the ground. */
export function under(x: number, z: number, y: number, tol = STOREY) { const g = G.world.T.at(x, z), d = find(x, z, q => Math.abs(q.y - y) < tol); return d === undefined ? g : Math.max(g, d); }
/** The same for a bus, which knows its route but not its height: it is on a bridge that runs its way, and under one that crosses. */
export function along(x: number, z: number, yaw: number) { const g = G.world.T.at(x, z), s = Math.sin(yaw), c = Math.cos(yaw), d = find(x, z, q => Math.abs(q.dx * s + q.dz * c) > .8); return d === undefined ? g : Math.max(g, d); }
/** How much higher the road is `reach` metres ahead than as far behind. */
export function rise(p: { x: number; y: number; z: number }, f: { x: number; z: number }, reach: number) { return under(p.x + f.x * reach, p.z + f.z * reach, p.y) - under(p.x - f.x * reach, p.z - f.z * reach, p.y); }
/** Traffic: `e` is the height its street has here, which only bridges have. */
export function road(x: number, z: number, e: number | undefined, y = e ?? G.world.T.at(x, z)) { const tol = e === undefined ? STOREY : LOOSE, h = under(x, z, y, tol); return e !== undefined && Math.abs(h - y) > tol ? e : h; }
