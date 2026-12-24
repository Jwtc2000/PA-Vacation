import { along, away } from '../src/vehicles/vehicles';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

/** The distance to a street is to the nearest spot on it, between its corners too, and agrees with walking along it. */
export function nearestSpotOnAStreet() {
  ok(away([0, 0, 100, 0], 50, 7) === 7, 'beside the middle'); ok(away([0, 0, 100, 0], -3, 4) === 5, 'past the end'); ok(away([0, 0, 0, 0, 100, 0], 50, 7) === 7, 'a doubled corner');
  const p = Array.from({ length: 400 }, (_, i) => i % 2 ? Math.sin(i / 9) * 300 : i * 8), l = p.reduce((s, _, i) => i % 2 || i < 2 ? s : s + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]), 0), o = { x: 0, z: 0, dx: 0, dz: 0 };
  for (const [x, z] of [[400, 0], [1500, 500], [3500, -200]]) { let d = Infinity; for (let s = 0; s < l; s += .5) { along({ p, l } as never, s, o); d = Math.min(d, Math.hypot(o.x - x, o.z - z)); } ok(Math.abs(d - away(p, x, z)) < .3, `${d} walking, ${away(p, x, z)} measured`); }
}
