/** Skate spots made by hand in Edmonds: the railings and benches of the fishing pier, which pier.ts draws and makes solid. The streets come from the map (tools/skate/make_rails.py). */
import type { RailData, Vec3 } from '../../../skate/contracts';
import type { Built } from '../../../skate/space';
import { PIER } from '../pier';

function pier(): Built {
  const { y, half: H, line: [A, B, C] } = PIER, rails: RailData[] = [], leg = (a: [number, number], b: [number, number]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; return { l, dx, dz, at: (u: number, v: number, h: number): Vec3 => [a[0] + dx * u + dz * v, h, a[1] + dz * u - dx * v] }; }, P = leg(A, B), Q = leg(B, C), turn = Q.dx * P.dz - Q.dz * P.dx > 0 ? 1 : -1, top = y + 1.095, r2 = (v: number) => Math.round(v * 100) / 100;
  const add = (n: string, kind: RailData['kind'], L: typeof P, u0: number, u1: number, v: number, h: number, out = 0) => { const d: RailData = { id: `edmonds:pier/${n}`, kind, p: [...L.at(u0, v, h), ...L.at(u1, v, h)].map(r2) }; if (out) d.out = [L.dz * out, 0, -L.dx * out]; rails.push(d); };
  add('first-out', 'rail', P, 0, P.l + H, -turn * (H - .12), top); add('first-in', 'rail', P, 0, P.l - H, turn * (H - .12), top); add('long-out', 'rail', Q, -H, Q.l, -turn * (H - .12), top); add('long-in', 'rail', Q, H, Q.l, turn * (H - .12), top); add('end', 'rail', { ...Q, at: (u, v, h) => Q.at(Q.l - .1, u, h) }, -H, H, 0, top);
  for (const u of [16, 52, 70, 114]) add(`bench${u}`, 'bench', Q, u - 1, u + 1, -turn * 1.9 + turn * .25, y + .48, turn); for (const u of [35.5, 95]) for (const s of [-1, 1]) add(`shelter${u | 0}${s < 0 ? 'l' : 'r'}`, 'bench', Q, u - 1.6, u + 1.6, s * .62, y + .5, s);
  return { solids: [], bars: [], set: { v: 1, rails, ramps: [], gaps: [] } };
}
export const SPOTS: { id: string; x: number; z: number; r: number; make: () => Built }[] = [{ id: 'pier', x: (PIER.line[0][0] + PIER.line[2][0]) / 2, z: (PIER.line[0][1] + PIER.line[2][1]) / 2, r: 80, make: pier }];
