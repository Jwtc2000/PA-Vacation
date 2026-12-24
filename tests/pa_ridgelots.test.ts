/** The lots on the road up to Hurricane Ridge (src/regions/pa/ridgelots.ts): cars stand inside them, off the road and off each other. */
import { readFileSync } from 'node:fs';
import { layLots, lotsIn } from '../src/regions/pa/ridgelots';
const w = JSON.parse(readFileSync('public/data-pa/roads_wide.json', 'utf8')) as { e: [number, number, number[]][]; a: { p: number[] }[]; ridge: { e: number } };
const roads = w.e.slice(w.ridge.e).map(e => e[2]), L = layLots(w.a.map(a => a.p), roads, () => 0), ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const off = (x: number, z: number) => { let b = 1e9; for (const p of roads) for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); b = Math.min(b, Math.hypot(p[i] + dx * t - x, p[i + 1] + dz * t - z)); } return b; };
export function carsParkClearOfTheRoad() {
  const cars = L.stalls.filter(s => s.car); let least = 1e9; for (const s of cars) for (const f of [-2.4, 0, 2.4]) least = Math.min(least, off(s.x + Math.sin(s.rot) * f, s.z + Math.cos(s.rot) * f));
  ok(L.stalls.length > 200 && cars.length > 60 && cars.length < L.stalls.length / 2, `${L.stalls.length} stalls, ${cars.length} cars`); ok(least > 4.4, `a car ${least.toFixed(1)} m from the centre line`);
  cars.forEach((s, i) => cars.slice(i + 1).forEach(o => ok(Math.hypot(s.x - o.x, s.z - o.z) > 2.2, `two cars in one place at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`))); return `${L.stalls.length} stalls, ${cars.length} cars, ${L.props.length} benches, tables and bins, nearest car ${least.toFixed(1)} m from the centre line`;
}
export function furnitureStandsOffTheRoad() { for (const [k, x, z] of L.props) ok(off(x, z) > 6, `${k} in the road at ${x.toFixed(0)}, ${z.toFixed(0)}`); }
export function everyCarIsInOneChunk() { const seen = new Set(L.stalls.map(s => `${Math.floor(s.x / 128)}_${Math.floor(s.z / 128)}`)); let n = 0; for (const k of seen) { const [x, z] = k.split('_').map(Number); n += lotsIn(L, x, z).v!.length; } ok(n === L.stalls.filter(s => s.car).length, `${n} cars in the chunks`); }
