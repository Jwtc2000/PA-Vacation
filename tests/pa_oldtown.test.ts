import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Col, Geo } from '../src/world/geo';
import { SIGN } from '../src/world/spec';
import type { BData, ChunkData } from '../src/world/types';
import { BOARD, BOARD_AT, THEATER, cornice, crowned, frontOf, theater, withBoard } from '../src/regions/pa/oldtown';

const DIR = 'public/data-pa/', B = readdirSync(DIR + 'c').flatMap(f => (JSON.parse(readFileSync(DIR + 'c/' + f, 'utf8')) as ChunkData).b ?? []), S = JSON.parse(readFileSync(DIR + 'pois.json', 'utf8')) as { n: string; b: number; x: number; z: number; nx: number; nz: number }[];
const house = B.find(b => b.i === THEATER)!, at = S.findIndex(s => s.b === THEATER), sign = { ...S[at], i: at };

export function theTheaterHasItsMarquee() {
  assert.ok(house && /Theater/.test(sign.n), 'the theater moved'); const f = frontOf(house, sign)!; assert.ok(f.L > 12 && f.L < 15, `${f.L} m of front`);
  const g = new Geo(), col = new Col(), y = house.g; theater(house, sign, g, col, () => y); assert.ok(g.pos.every(Number.isFinite) && g.pos.length / 3 < 6000 && col.i.length > 0);
  let far = 0, low = 99; for (let i = 0; i < g.pos.length; i += 3) { const o = (g.pos[i] - f.x) * f.nx + (g.pos[i + 2] - f.z) * f.nz, a = (g.pos[i] - f.x) * f.ux + (g.pos[i + 2] - f.z) * f.uz; far = Math.max(far, o); if (o > .7) low = Math.min(low, g.pos[i + 1] - y); assert.ok(Math.abs(a) < f.L / 2 + .1, 'past the corner of the building'); }
  assert.ok(far > 2.4 && far < 3, `reaches ${far} m over the sidewalk`); assert.ok(low > 2.8, `${low} m of headroom`);
}
/** Each line of the board is lettered so that it reads from left to right for someone who faces it. */
export function theBoardReadsTheRightWay() {
  const g = new Geo(); theater(house, sign, g, null, () => house.g); const seen = new Set<number>();
  for (let v = 0; v < g.pos.length / 3; v += 4) { if (g.a[v * 4 + 2] !== SIGN || g.a[v * 4 + 3] < BOARD_AT && g.a[v * 4 + 3] !== sign.i) continue; seen.add(g.a[v * 4 + 3]); const p = (k: number) => [g.pos[(v + k) * 3], g.pos[(v + k) * 3 + 2]], n = [g.nor[v * 3], g.nor[v * 3 + 2]], d = [p(1)[0] - p(0)[0], p(1)[1] - p(0)[1]]; assert.ok(d[0] * n[1] - d[1] * n[0] > 0, `sign ${g.a[v * 4 + 3]} is back to front`); }
  assert.equal(seen.size, BOARD.length + 1);
}
export function theSheetHoldsTheBoard() { const t = withBoard(S.map(s => ({ n: s.n, f: -1 }))); assert.equal(t.length, 960); assert.equal(t[BOARD_AT].n, BOARD[0]); assert.equal(t[BOARD_AT - 1].n, '', 'the lit panels need an empty cell'); }
export function oldBlocksHaveCornices() {
  const c = B.filter(b => crowned(b, b.p[0], b.p[1])); assert.ok(c.length > 20 && c.length < 120, `${c.length}`); const g = new Geo(); cornice(c[0], g, c[0].p[0], c[0].p[1], 1, 0, 0, 1, 12, 8); assert.ok(g.pos.length > 0 && g.pos.length / 3 < 2500); for (let i = 1; i < g.pos.length; i += 3) assert.ok(g.pos[i] > 6.8 && g.pos[i] < 8.8); return `${c.length} blocks`;
}
