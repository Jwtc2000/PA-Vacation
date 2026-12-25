// Port Angeles's own skies (tools/pa/make_skies.py) are the ones the game asks for, small enough, and turned to where sky.ts expects their sun.
import fs from 'node:fs';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
export function skiesFitTheShader() {
  const D = 'public/assets/sky/', info = JSON.parse(fs.readFileSync(D + 'pa_sky.json', 'utf8')) as Record<string, { sun: number; src: string }>, src = fs.readFileSync('src/world/sky.ts', 'utf8'), old = JSON.parse(fs.readFileSync(D + 'sky.json', 'utf8')) as typeof info, credits = fs.readFileSync('public/assets/credits.json', 'utf8');
  for (const n of ['clear', 'partly', 'cloudy', 'gold']) { const f = `${D}pa_${n}.webp`; ok(fs.existsSync(f) && fs.statSync(f).size < 260e3, `${n} is missing or too large`); ok(src.includes(`vec2(az+${info[n].sun.toFixed(4).slice(1)}`), `${n}: the sun is not where the shader looks for it`); ok(info[n].src !== old[n].src, `${n} is still the original's photo`); ok(credits.includes(info[n].src), `${n} is not credited`); }
  return '4 skies';
}
