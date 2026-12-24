/** Port Angeles' measured beaches and sea bed (tools/pa/shore_floor.py). */
import fs from 'node:fs';
import { ground, LAKE } from './pa_ground';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, D = 'public/data-pa/';
const up = (x: number, z: number) => ground(x, z) - LAKE;

/** The marina's west breakwater, the old mill's spit and the beach at the tip of Ediz Hook stand out of the water, with the harbour mouth open between the breakwaters. */
export function shoreIsWhereTheSurveyPutsIt() {
  if (!JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')).shore) throw new Error('run tools/pa/shore_floor.py');
  const best = (x: number, z: number, r = 14) => { let y = -9; for (let i = -r; i <= r; i += 2) for (let j = -r; j <= r; j += 2) y = Math.max(y, up(x + i, z + j)); return y; };
  for (const [x, z] of [[-1850, -1055], [-1780, -1010], [-1700, -950], [-1645, -905]]) ok(best(x, z) > 1, `breakwater at ${x}, ${z}: ${best(x, z).toFixed(1)} m`);
  ok(best(-1595, -895, 6) < -1, `the marina is shut: ${best(-1595, -895, 6).toFixed(1)}`); ok(best(1440, -50) > .4, `mill spit ${best(1440, -50).toFixed(1)}`);
}
/** Off the beaches the bed shelves gently, as it does, instead of dropping 4 m within a few steps. */
export function bedShelvesGently() {
  let n = 0, shallow = 0; for (let x = 700; x < 3500; x += 20) { let z = -300; while (z < 700 && up(x, z) < 0) z += 2; if (z > 690) continue; n++; if (up(x, z - 14) > -2) shallow++; }
  ok(n > 100 && shallow / n > .75, `${shallow} of ${n} shelve gently`); return `${shallow} of ${n}`;
}
/** Boats and masts the lidar took for trees do not grow on the breakwater. */
export function breakwaterIsBare() {
  let t = 0; for (const k of ['-15_-9', '-14_-9', '-14_-8', '-13_-8']) { const q = (JSON.parse(fs.readFileSync(`${D}c/${k}.json`, 'utf8')).t ?? []) as number[]; for (let i = 0; i < q.length; i += 5) if (q[i] > -1880 && q[i] < -1620 && q[i + 1] < -890 && up(q[i], q[i + 1]) > 0 && q[i + 1] > -1080) t++; } ok(t === 0, `${t} trees`);
}
