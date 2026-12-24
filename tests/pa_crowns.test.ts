import fs from 'node:fs';
import type { ChunkData } from '../src/world/types';
import { bare } from '../src/regions/pa/seasons';
const ok = (c: unknown, m = 'failed') => { if (!c) throw new Error(m); };
/** Crowns have the widths measured in the lidar. A failure means the trees came back from an older tool: run tools/pa/make_crowns.py again. */
export function crownsAreMeasured() {
  const w: number[][] = [[], []], D = 'public/data-pa/c/'; for (const f of fs.readdirSync(D)) { const t = (JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData).t ?? []; for (let i = 0; i < t.length; i += 5) { ok(t[i + 4] >= .8 && t[i + 4] <= 10.52, `${f}: ${t[i + 4]} m`); if (t[i + 3] < 2 && t[i + 2] > 6) w[t[i + 3]].push(t[i + 4] / t[i + 2]); } }
  const mid = w.map(a => a.sort((p, q) => p - q)[a.length >> 1]); ok(mid[0] > .22 && mid[0] < .4 && mid[1] > .18 && mid[1] < .3, mid.join()); return `half width for height: broadleaf ${mid[0].toFixed(2)}, evergreen ${mid[1].toFixed(2)}`;
}
/** Bare trees fork low, spread wide and stay cheap enough to draw by the dozen. */
export function bareTreesSpread() {
  let most = 0; for (const s of [101, 108, 115]) { const b = bare(s), p = b.wood.attributes.position, tris = (b.wood.index!.count + b.leaf.index!.count) / 3; most = Math.max(most, tris); ok(b.cr > .3 && b.cr < .8, `${s} reaches ${b.cr}`); let low = 1; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) > .12) low = Math.min(low, p.getY(i)); ok(low < .4 && low > .05, `${s} forks at ${low}`); } ok(most < 4200, `${most} triangles`); return `${most} triangles`;
}
