// Port Angeles transformer boxes: where tools/pa/make_boxes.py stands them.
import fs from 'fs';
import type { ChunkData } from '../src/world/types';
import { propKits } from '../src/world/props';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/c/', C = fs.readdirSync(D).map(f => JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData), box = C.flatMap(c => (c.p ?? []).filter(p => p[0] === 'padbox' || p[0] === 'padbox3').map(p => [p, c] as const));
/** Hundreds of them, each of a kind the game can draw. */
export function boxesAreDrawn() { const k = propKits(); ok(!!k.padbox && !!k.padbox3, 'a kind of box has no model'); const big = box.filter(([p]) => p[0] === 'padbox3').length; ok(box.length > 300 && big > 50 && big < box.length / 2, `${box.length} boxes, ${big} large`); return `${box.length} boxes, ${big} large`; }
/** None stands in a street, or in a pole, a tree or another box. A failure means those moved: run tools/pa/make_boxes.py again. */
export function boxesStandClear() {
  for (const [p, c] of box) { const [n, x, z] = p, at = `${n} at ${x}, ${z}`; ok(!(c.p ?? []).some(q => q !== p && Math.hypot(q[1] - x, q[2] - z) < .9), `${at} stands in something`); const t = c.t ?? []; for (let i = 0; i < t.length; i += 5) ok(Math.hypot(t[i] - x, t[i + 1] - z) > .9, `${at} stands in a tree`);
    for (const r of c.r ?? []) if (!['foo', 'pat', 'ste', 'ped', 'cyc'].includes(r.c)) for (let i = 0; i + 3 < r.p.length; i += 2) { const [ax, az, bx, bz] = r.p.slice(i, i + 4), dx = bx - ax, dz = bz - az, s = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); ok(Math.hypot(ax + dx * s - x, az + dz * s - z) > r.w / 2 + .5, `${at} stands in a street`); } }
}
