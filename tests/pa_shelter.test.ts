import fs from 'fs';
import { inBore } from '../src/regions/pa/shelter';
import { plan } from '../src/regions/pa/ridgeroad';
const ok = (v: unknown, m: string) => { if (!v) throw new Error(m); };

/** The road inside each tunnel is under cover, from wall to wall, and the road before and after it is not. */
export function tunnelsStayDry() {
  const w = JSON.parse(fs.readFileSync('public/data-pa/roads_wide.json', 'utf8')) as { e: [number, number, number[]][]; ridge: { e: number } }, pl = plan(() => 0, w.e.slice(w.ridge.e).map(e => e[2]), []); let n = 0;
  ok(pl.bores.length === 3, `${pl.bores.length} tunnels`);
  for (const { l, a, b } of pl.bores) for (let i = Math.max(0, a - 8); i <= Math.min(l.length - 1, b + 8); i++) {
    const q = l[i], in_ = i > a + 1 && i < b - 1, out = i < a - 1 || i > b + 1;
    for (const o of [-4, 0, 4]) { const x = q.x - q.uz * o, z = q.z + q.ux * o; if (in_) { ok(inBore(x, z), `snow at ${x | 0}, ${z | 0}`); n++; } if (out && !pl.bores.some(p => p.l === l && i >= p.a - 1 && i <= p.b + 1)) ok(!inBore(x, z), `no snow at ${x | 0}, ${z | 0}`); }
  }
  ok(!inBore(-52, -165), 'the bus station is not a tunnel'); return `${n} places under cover`;
}
