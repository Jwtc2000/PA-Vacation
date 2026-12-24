import fs from 'node:fs';
import type { ChunkData, BData } from '../src/world/types';
import { Geo } from '../src/world/geo';
import { MOST, raised, railing } from '../src/regions/pa/stoop';
const ok = (c: unknown, m = 'failed') => { if (!c) throw new Error(m); };
const D = 'public/data-pa/c/', B = new Map<number, BData>(); for (const f of fs.readdirSync(D)) for (const b of (JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData).b ?? []) if (b.s === 'house') B.set(b.i, b);
/** Floors go up by a metre at most, only where the storeys still fit under the eaves, and never on the campus. */
export function floorsFitUnderEaves() {
  let up = 0; for (const b of B.values()) { const y = b.g + .1, nf = Math.max(1, b.f), r = raised(b, y, nf, false); ok(r >= y && r <= y + MOST + 1e-9, `${b.i} ${r - y}`); if (r > y) { up++; ok(b.g + b.e - r > (b.hd ? 2.94 : 2.59) + (nf - 1) * 2.7, `${b.i} ceiling`); } ok(raised(b, y, nf, true) === y, 'campus'); }
  ok(up > B.size * .4 && up < B.size * .95, `${up}`); return `${up} of ${B.size} houses raised`;
}
/** Railings stand beside the steps, follow them down, and are left out where there is only a step or two. */
export function railingsFollowTheSteps() {
  let n = 0; for (const b of [...B.values()].slice(0, 200)) {
    const g = new Geo(); railing(b, g, (a, o) => [a, o], 1, 0, 0, 1, 1, 0, 1, 2.2, .65); ok(g.pos.length && g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite)); n++;
    for (let i = 0; i < g.pos.length; i += 3) { const [x, y, z] = [g.pos[i], g.pos[i + 1], g.pos[i + 2]], s = 1 - Math.max(0, Math.min(1, (z - 1) / 1.2)); ok(Math.abs(x) > .6 && Math.abs(x) < .8, `side ${x}`); ok(y > s - .25 && y < s + 1.15, `height ${y} at ${z}`); ok(z > .9 && z < 2.3, `out ${z}`); }
  }
  const g = new Geo(); railing([...B.values()][0], g, (a, o) => [a, o], 1, 0, 0, 1, .3, 0, 1, 1.3, .65); ok(!g.pos.length, 'a single step needs none'); return `${n} railings`;
}
