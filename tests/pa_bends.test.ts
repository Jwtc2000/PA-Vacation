/** The road up to Hurricane Ridge has no kinks (tools/round_bends.py). */
import { readFileSync } from 'node:fs';
/** OpenStreetMap's few straight pieces a bend are rounded by tools/round_bends.py, so there is no kink in the road to see or steer around. */
export function ridgeRoadBendsAreRound() {
  const w = JSON.parse(readFileSync('public/data-pa/roads_wide.json', 'utf8')) as { e: [number, number, number[], number, number, string][]; ridge: { e: number } }; let most = 0, n = 0;
  for (const e of w.e.slice(w.ridge.e)) { const p = e[2]; if (e[5] === 'ser') continue; for (let i = 2; i + 3 < p.length; i += 2) { const a = Math.atan2(p[i + 1] - p[i - 1], p[i] - p[i - 2]), b = Math.atan2(p[i + 3] - p[i + 1], p[i + 2] - p[i]); most = Math.max(most, Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) * 57.3); n++; } }
  if (most > 10) throw new Error(`a corner of ${most.toFixed(1)} degrees`); return `${n} joints, sharpest ${most.toFixed(1)} degrees`;
}
