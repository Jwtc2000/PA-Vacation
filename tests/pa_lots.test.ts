import fs from 'node:fs';
import type { ChunkData } from '../src/world/types';
const ok = (c: unknown, m = 'failed') => { if (!c) throw new Error(m); };
const D = 'public/data-pa/c/', C = fs.readdirSync(D).map(f => JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData);
const hit = (x: number, z: number, p: number[]) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
/** The paved ground of make_lots.py is there, and cars stand on it, on driveways or on pavement and gravel laid from street photos, clear of buildings and of one another. */
export function lotsHoldTheirCars() {
  let lots = 0, cars = 0, off = 0, walls = 0, close = 0; const all = C.flatMap(c => c.v ?? []);
  for (const c of C) {
    const own = (c.a ?? []).filter(a => (a as { lt?: number }).lt || 'APD'.includes(a.k)); lots += own.filter(a => (a as { lt?: number }).lt).length;
    for (const v of c.v ?? []) if (v.length > 4) { cars++; if (!own.some(a => hit(v[0], v[1], a.p))) off++; if ((c.b ?? []).some(b => hit(v[0], v[1], b.p))) walls++; if (all.some(w => w !== v && Math.abs(w[0] - v[0]) < 3 && Math.hypot(w[0] - v[0], w[1] - v[1]) < 1.9)) close++; }
  }
  ok(lots > 1000 && cars > 400, `${lots} lots, ${cars} cars`); ok(!walls && !close && off < cars * .015 /* a few stand on grass or wait at a corner in street photos */, `${off} off the lots, ${walls} in walls, ${close} in one another`); return `${lots} pieces, ${cars} cars`;
}
