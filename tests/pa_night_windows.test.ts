// Lit windows of homes at night (src/regions/pa/indoors/window.ts).
import { ok } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HOME_ROOM } from '../src/regions/pa/indoors/window';

/** The wall shader works out its office light first, lets a home change it, and uses it after that. */
export function homesSetTheirOwnLight() {
  const s = readFileSync('src/world/materials.ts', 'utf8'), tone = s.indexOf('vec3 tone=mix('), home = s.indexOf('${HOME_ROOM}'), used = s.indexOf('tone*(.25+.75*uNight)'); ok(tone > 0 && tone < home && home < used, 'order');
  if (HOME_ROOM) for (const k of ['uNight', 'uTime', 'vA.w', 'tone=mix(tone,glow,uNight)']) ok(HOME_ROOM.includes(k), k); ok(/uniform float uNight,uWet,uTime/.test(s), 'the clock is there');
}
/** Warm light: more red than green than blue, and never so bright that it pales to white. */
export function lampsAreWarm() { if (!HOME_ROOM) return; const m = HOME_ROOM.match(/glow=mix\(vec3\(([^)]+)\),vec3\(([^)]+)\)/)!; for (const q of [m[1], m[2]]) { const [r, g, b] = q.split(',').map(Number); ok(r > g && g > b && r <= 1, q); } }
