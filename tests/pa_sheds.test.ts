// Garages, sheds and small houses: tools/pa/small_roofs.py gives them pitched roofs and a way in.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { garageOf } from '../src/regions/pa/porch';
import type { BData } from '../src/world/types';

const D = 'public/data-pa/c/', B = [...new Map(fs.readdirSync(D).flatMap(f => (JSON.parse(fs.readFileSync(D + f, 'utf8')).b ?? []) as BData[]).map(b => [b.i, b])).values()];
const area = (p: number[]) => { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return Math.abs(a) / 2; };
export function mostShedsHaveAPitchedRoof() {
  const S = B.filter(b => b.s === 'shed' && area(b.p) > 8 && area(b.p) < 110), n = S.filter(b => b.r.t === 'g').length; ok(n / S.length > .75, `run tools/pa/small_roofs.py: ${n} of ${S.length}`);
  for (const b of S) if (b.r.t === 'g') for (const [, , u, v, , y] of b.r.r) ok(u > 0 && v > 0 && y > b.e && y - b.e < v, `building ${b.i}: ridge ${y} over eave ${b.e}`); return `${n} of ${S.length}`;
}
export function noGardenShedIsAsTallAsATree() { const T = B.filter(b => b.s === 'shed' && area(b.p) < 40 && b.tp > 6); ok(T.length < 20, `${T.length}: ${T.slice(0, 4).map(b => b.i)}`); return `${T.length} left`; }
/** Its own roll-up door, or the door its street photo shows (tools/pa/make_openings.py). */
export function mostGaragesHaveADoor() { const S = B.filter(b => b.s === 'shed' && area(b.p) > 17), seen = (b: BData) => Object.values(b.op ?? {}).some(w => w.some(q => q[0] === 'U' || q[0] === 'D')), n = S.filter(b => garageOf(b) || seen(b)).length; ok(n / S.length > .85, `${n} of ${S.length}`); return `${n} of ${S.length}`; }
