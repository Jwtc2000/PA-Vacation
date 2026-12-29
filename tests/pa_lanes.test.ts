import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { BIKE, DASH, DOTS, DOUBLE, EDGE, FOURS, PAIRS, SKIP, STRIP, TURN_L, TURN_R, WHITE_DOTS, WHITE_PAIRS, YELLOW, cutsLines, paintLines, paintMarks } from '../src/regions/pa/lanes';
import type { ChunkData, RData } from '../src/world/types';

const DIR = 'public/data-pa/c/', chunks = readdirSync(DIR).map(f => JSON.parse(readFileSync(DIR + f, 'utf8')) as ChunkData), roads = new Map<string, RData>(), marks = new Map<string, NonNullable<ChunkData['mk']>[number]>();
for (const c of chunks) { for (const r of c.r ?? []) roads.set(r.c + r.p, r); for (const m of c.mk ?? []) marks.set(m.join(), m); }
const lined = [...roads.values()].filter(r => r.lm?.length /* an empty list: no lines at all, as inside a crossing */), kinds = (r: RData) => r.lm!.filter((_, i) => !(i % 2)), offs = (r: RData) => r.lm!.filter((_, i) => i % 2);

export function linesStayOnTheirStreet() {
  assert.ok(lined.length > 400); for (const r of lined) { assert.equal(r.lm!.length % 2, 0); for (const o of offs(r)) assert.ok(Math.abs(o) <= r.w / 2 + .01, `${o} on a street ${r.w} wide`); const s = offs(r).sort((a, b) => a - b); for (let i = 1; i < s.length; i++) assert.ok(s[i] - s[i - 1] > 1, `lines ${s} too close together`); }
}
export function streetsReadRight() {
  for (const r of lined) { const k = kinds(r); if (r.o) assert.ok(!k.some(q => q === DOUBLE || q === DOTS || q === TURN_L || q === TURN_R), 'no centre line on a one-way street'); else { assert.ok(!k.includes(YELLOW)); assert.equal(k.filter(q => q === DOUBLE || q === TURN_L || q === DOTS || q === FOURS || q === SKIP || q === PAIRS).length, 1, 'one middle'); } assert.equal(k.includes(TURN_L), k.includes(TURN_R)); assert.ok(k.every(q => q >= DASH && q <= WHITE_PAIRS)); }
  const first = lined.find(r => r.c === 'sec' && Math.hypot(r.p[0] + 204.3, r.p[1] + 79.4) < 3)!; assert.equal(first.w, 15.5); assert.equal(kinds(first).filter(k => k === BIKE).length, 2); assert.equal(kinds(first).filter(k => k === EDGE).length, 2); assert.ok(first.o);
}
/** Street photos show rows of small raised markers here, not paint: tools/pa/raised_markers.py is due when this fails. */
export function raisedMarkersWherePhotosShowThem() {
  const at = (c: string, x: number, z: number) => [...roads.values()].filter(r => r.c === c && r.p.some((v, i) => !(i % 2) && Math.hypot(v - x, r.p[i + 1] - z) < 2) && r.lm);
  for (const [c, x, z] of [['sec', -756.8, -365.9], ['res', -1063.2, 650.6], ['ter', -2933.5, 226.3], ['res', -3166.8, -247.3]] as const) assert.ok(at(c, x, z).some(r => kinds(r).includes(DOTS)), `${x}, ${z}`);
  assert.ok(at('sec', -500.2, -389.7).some(r => kinds(r).includes(WHITE_DOTS)));
  const s = canvas(); paintLines(s.p, [0, 0, 10, 0], [DOTS, 0, WHITE_DOTS, 2], q => q); assert.deepEqual(s.strokes.map(q => q.c), ['#ff0', '#f00']); assert.ok(s.strokes.every(q => q.d[0] < .3 && q.d[1] > 5), 'dots far apart');
}
export function carsKeepBetweenTheLines() {
  const nav = JSON.parse(readFileSync('public/data-pa/nav.json', 'utf8')).car.e as { ln?: number; w: number; o?: number }[], e = nav.filter(q => q.ln !== undefined); assert.ok(e.length > 200);
  for (const q of e) { assert.ok(q.ln! + 1 < q.w / 2, 'clear of the kerb'); if (!q.o) assert.ok(q.ln! > 1.2, 'on its own side'); }
}
export function marksLieOnTheRoad() {
  const count = (k: string) => [...marks.values()].filter(m => m[0] === k).length; assert.ok(count('B') > 100 && count('T') > 40 && count('Z') > 30 && count('L') > 10);
  const cars = [...roads.values()].filter(r => !['foo', 'pat', 'ste', 'ped', 'cyc'].includes(r.c));
  const trails = [...roads.values()].filter(r => r.c === 'cyc');                                                       // a bicycle is also painted on a trail
  for (const [k, x, z, , w = 0] of marks.values()) assert.ok((k === 'B' ? [...cars, ...trails] : cars).some(r => { for (let i = 0; i + 3 < r.p.length; i += 2) { const [a, b, c, d] = r.p.slice(i, i + 4), dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - a - dx * t, z - b - dz * t) + w / 2 < r.w / 2 + .1) return true; } return false; }), `${k} at ${x}, ${z}`);
}
/** A canvas that notes strokes and where filled corners land. */
function canvas() {
  const strokes: { c: string; w: number; d: number[] }[] = [], at: number[][] = []; let m = [1, 0, 0, 1, 0, 0], dash: number[] = []; const old: number[][] = [], put = (x: number, y: number) => at.push([m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
  const p = { strokeStyle: '', fillStyle: '', lineWidth: 1, globalCompositeOperation: '', lineCap: 'butt', save() { old.push([...m]); }, restore() { m = old.pop()!; }, translate(x: number, y: number) { m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; }, rotate(a: number) { const c = Math.cos(a), s = Math.sin(a); m = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, m[2] * c - m[0] * s, m[3] * c - m[1] * s, m[4], m[5]]; }, scale() {}, beginPath() {}, moveTo: put, lineTo: put, closePath() {}, arc() {}, fill() {}, fillRect(x: number, y: number, w: number, h: number) { put(x, y); put(x + w, y + h); }, stroke() { strokes.push({ c: p.strokeStyle, w: p.lineWidth, d: dash }); }, setLineDash(d: number[]) { dash = d; } };
  return { p: p as unknown as Parameters<typeof paintMarks>[0], strokes, at };
}
export function arrowsPointTheWayTrafficRuns() {
  for (const [yaw, dx, dz] of [[0, 0, 1], [Math.PI / 2, 1, 0]]) {
    const s = canvas(); paintMarks(s.p, [['S', 50, 20, yaw]]); const tip = s.at.reduce((a, b) => (b[0] - 50) * dx + (b[1] - 20) * dz > (a[0] - 50) * dx + (a[1] - 20) * dz ? b : a); assert.ok(Math.abs((tip[0] - 50) * dx + (tip[1] - 20) * dz - 1.8) < 1e-6, 'its tip leads');
    const l = canvas(); paintMarks(l.p, [['L', 50, 20, yaw]]); const side = l.at.map(q => -(q[0] - 50) * dz + (q[1] - 20) * dx); assert.ok(-Math.min(...side) > Math.max(...side) + .5, 'a left arrow bends left'); // right of travel is positive, as in the street's lines
  }
}
export function turnLaneLinesAreBrokenInside() {
  const s = canvas(), moved: number[] = []; paintLines(s.p, [0, 0, 10, 0], [TURN_L, -2, TURN_R, 2], (q, o) => { moved.push(o); return q; }); const broken = moved.filter((_, i) => s.strokes[i].d.length).sort((a, b) => a - b); assert.deepEqual(broken.map(v => +v.toFixed(2)), [-1.81, 1.81]);
}
export function linesRunOnPastDriveways() {
  assert.ok(!cutsLines({ c: 'ser' })); for (const c of ['res', 'ter', 'sec', 'pri', 'mot']) assert.ok(cutsLines({ c }), c);
  const main = lined.filter(r => r.c === 'pri'), at = new Map<string, Set<string>>(); for (const r of roads.values()) for (let i = 0; i < r.p.length; i += 2) { const k = r.p[i] + ',' + r.p[i + 1]; at.set(k, (at.get(k) ?? new Set()).add(r.c)); }
  let kept = 0; for (const r of main) for (let i = 0; i < r.p.length; i += 2) { const s = [...at.get(r.p[i] + ',' + r.p[i + 1])!].filter(c => c !== r.c); if (s.length && !s.some(c => cutsLines({ c }))) kept++; }
  assert.ok(kept > 100, `${kept} driveways along the highway no longer break its lines`);
}
