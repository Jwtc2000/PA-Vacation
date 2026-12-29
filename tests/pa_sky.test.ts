// Port Angeles's own skies (tools/pa/make_skies.py) are the ones the game asks for, small enough, and turned to where sky.ts expects their sun.
import fs from 'node:fs'; import * as THREE from 'three'; import { Clouds } from '../src/world/clouds';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
export function skiesFitTheShader() {
  const D = 'public/assets/sky/', info = JSON.parse(fs.readFileSync(D + 'pa_sky.json', 'utf8')) as Record<string, { sun: number; src: string }>, src = fs.readFileSync('src/world/sky.ts', 'utf8'), old = JSON.parse(fs.readFileSync(D + 'sky.json', 'utf8')) as typeof info, credits = fs.readFileSync('public/assets/credits.json', 'utf8');
  for (const n of ['clear', 'partly', 'cloudy', 'gold']) { const f = `${D}pa_${n}.webp`; ok(fs.existsSync(f) && fs.statSync(f).size < 260e3, `${n} is missing or too large`); ok(src.includes(`vec2(az+${info[n].sun.toFixed(4).slice(1)}`), `${n}: the sun is not where the shader looks for it`); ok(info[n].src !== old[n].src, `${n} is still the original's photo`); ok(credits.includes(info[n].src), `${n} is not credited`); }
  return '4 skies';
}
/** Plays the clouds with a renderer that only notes what is drawn into: a new map must fade in, never replace the old one in a single frame, and no map may be redrawn while it shows. */
export function cloudsNeverTwitch() {
  let into: THREE.WebGLRenderTarget | null = null; const r = { autoClear: true, getRenderTarget: () => into, setRenderTarget: (t: THREE.WebGLRenderTarget | null) => { into = t; }, render() { if (into && shown().get(into.texture)) throw new Error('a map was redrawn while it shows'); } };
  let on = false; const shown = () => { const m = new Map<THREE.Texture, number>(); if (!on) return m; if (c.mix < 1) m.set(c.old, 1 - c.mix); m.set(c.map, (m.get(c.map) ?? 0) + c.mix); for (const [t, w] of m) if (w < 1e-9) m.delete(t); return m; };
  const c: Clouds = new Clouds(r as unknown as THREE.WebGLRenderer), sun = new THREE.Vector3(.3, .8, .2).normalize(), cam = new THREE.Vector3(); c.update(0, .5, sun, cam); on = true;
  let maps = 0; for (let i = 1; i < 200; i++) { const a = shown(), m = c.map; cam.x += 1.5; c.update(i / 60, .5, sun, cam); if (c.map !== m) maps++; const b = shown(); for (const t of new Set([...a.keys(), ...b.keys()])) ok(Math.abs((a.get(t) ?? 0) - (b.get(t) ?? 0)) < .06, `the sky jumped at frame ${i}`); ok(Math.abs(c.off.x) < 200 && Math.abs(c.off.z) < 300, 'a map is shown too far from where it was drawn'); }
  ok(maps >= 4, 'the sky was not redrawn'); on = false; cam.x += 5000; c.update(4, .5, sun, cam); ok(c.mix === 1 && c.old === c.map && Math.abs(c.off.x) < 1e-6, 'after a jump the old sky still shows'); return `${maps} maps faded in`;
}
