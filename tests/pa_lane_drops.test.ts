import fs from 'node:fs';
import type { NavEdge } from '../src/vehicles/vehicles';
import { lanesOf } from '../src/regions/pa/steer';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const E = JSON.parse(fs.readFileSync('public/data-pa/nav.json', 'utf8')).car.e as (NavEdge & { n?: string })[];
const at = (x: number, z: number) => { const e = E.find(e => e.c === 'pri' && Math.hypot((e.p[0] + e.p[e.p.length - 2]) / 2 - x, (e.p[1] + e.p[e.p.length - 1]) / 2 - z) < 6); ok(!!e, `no highway at ${x}, ${z}`); return e!; };

/** Jordan: roads go from two lanes to one at random. On Highway 101 the map had pieces 10.9 m wide between ones of 17 to 20 m: tools/pa/paint_lanes.py (FIX). */
export function theHighwayKeepsItsWidth() {
  for (const [x, z, w] of [[-3366, 1403.5, 15.5], [2129, 1300.5, 17], [2172, 1306.8, 17]]) ok(at(x, z).w === w, `the piece at ${x}, ${z} is ${at(x, z).w} m wide`);
  for (const e of E) if (e.c === 'pri' && (e.n === 'Olympic Highway' || e.n === 'East 1st Street') && !e.o && e.l > 30) ok(e.w > 7.5, `${e.n} is only ${e.w} m wide at ${e.p[0]}, ${e.p[1]}`);
}
/** East of Benson Road one lane runs east and two west, all the way: no lane comes and goes. By Golf Course Road two run each way with a turn lane between. */
export function theHighwaysLanesRunOn() {
  const west = E.filter(e => e.n === 'Olympic Highway' && Math.min(e.p[0], e.p[e.p.length - 2]) >= -3458 && Math.max(e.p[0], e.p[e.p.length - 2]) <= -2678); ok(west.length > 10, 'few pieces');
  for (const e of west) { const d = e.p[0] < e.p[e.p.length - 2] ? 1 : -1; ok(lanesOf(e, d).length === 1 && lanesOf(e, -d as 1 | -1).length === 2, `lanes change at ${e.p[0]}, ${e.p[1]}`); }
  for (const [x, z] of [[2129, 1300.5], [2172, 1306.8]]) { const e = at(x, z); ok(lanesOf(e, 1).length === 2 && lanesOf(e, -1).length === 2 && e.lt !== undefined, `not two lanes each way at ${x}`); }
}
