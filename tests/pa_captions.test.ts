// Help for players who don't hear the world or don't tell its colors apart (src/settings/captions.ts and tones.ts). How it looks is played in the browser.
import fs from 'node:fs';
import { AGAIN, LINES, Lines, WORDS, coming, way } from '../src/settings/captions';
import { SEES, matrix, type Tones } from '../src/settings/tones';
import { side } from '../src/audio/variety';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };

/** Every word belongs to a recording there is, and no menu sound or footstep is written. */
export function wordsHaveSounds() { const S = new Set(['sounds.json', 'ours/sounds.json', 'pa/sounds.json'].flatMap(f => Object.keys((JSON.parse(fs.readFileSync('public/assets/snd/' + f, 'utf8')) as { s: object }).s))); for (const k of Object.keys(WORDS)) ok(S.has(k), `no recording ${k}`); ok(!Object.keys(WORDS).some(k => /^(ui|step)_/.test(k)), 'menus or steps'); }
/** Left in words is left in the speakers, whichever way the player looks. */
export function waysAgreeWithTheEars() { for (let i = 0; i < 64; i++) for (let j = 0; j < 8; j++) { const a = i / 64 * 6.283, y = j / 8 * 6.283, dx = Math.sin(a) * 30, dz = Math.cos(a) * 30, w = way(dx, dz, y), s = side(dx, dz, y); if (w === 'to your left') ok(s < -.1, `${i} ${j}: ${s}`); if (w === 'to your right') ok(s > .1, `${i} ${j}: ${s}`); } ok(way(0, 9, 0) === 'ahead' && way(0, -9, 0) === 'behind you' && way(1, 1, 0) === '', 'ahead, behind, here'); }
/** The same sound is not written over and over, few lines stand at once, and they go again. */
export function linesStayShort() { const L = new Lines(); ok(L.add('Gulls', 'ahead', 0) && !L.add('Gulls', 'behind you', AGAIN - 1) && L.now(1).join() === 'Gulls, ahead', 'twice'); ok(L.now(9).length === 0 && L.add('Gulls', '', 9) && L.now(9)[0] === 'Gulls', 'gone, and again'); for (const w of 'abcdef') L.add(w, '', 10); ok(L.now(10).length === LINES, 'too many'); }
/** Only cars that will really be here soon, from where the camera doesn't look. */
export function carsBehind() {
  const c = (x: number, z: number, vx: number, vz: number) => ({ x, z, vx, vz }); ok(coming([c(1, -25, 0, 12)], 0, 0, 0), 'from behind'); ok(!coming([c(1, 25, 0, -12)], 0, 0, 0), 'in plain sight'); ok(!coming([c(1, -25, 0, -12)], 0, 0, 0), 'driving off'); ok(!coming([c(9, -25, 0, 12)], 0, 0, 0), 'the other side of the street'); ok(!coming([c(1, -25, 0, 1)], 0, 0, 0), 'hardly moving'); ok(coming([c(-25, 0, 12, 0)], 0, 0, 0), 'from the side');
}
/** With the help on, somebody with that kind of color blindness sees more difference between colors they mix up, and greys stay grey. */
export function tonesHelp() {
  const on = (M: number[][], c: number[]) => M.map(r => Math.min(1, Math.max(0, r.reduce((s, v, i) => s + v * c[i], 0)))), far = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => Math.cbrt(v) - Math.cbrt(b[i]))), hex = (s: string) => [1, 3, 5].map(i => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2); const said: string[] = [];
  for (const [k, L] of Object.entries({ red: [['#c0392b', '#5a6b2c'], ['#d9562b', '#7a8a2c']], green: [['#c0392b', '#7f7a2a'], ['#c97b4a', '#8f9a4a']], blue: [['#3a78c9', '#2f9a6b'], ['#e8c547', '#e6b8c0']] }) as [Exclude<Tones, 'off'>, string[][]][]) {
    const M = matrix(k); for (const g of [0, .2, .5, 1]) ok(on(M, [g, g, g]).every(v => Math.abs(v - g) < .002), `${k}: grey ${g}`); for (const [a, b] of L) { const was = far(on(SEES[k], hex(a)), on(SEES[k], hex(b))), is = far(on(SEES[k], on(M, hex(a))), on(SEES[k], on(M, hex(b)))); ok(is > was * 1.15, `${k}: ${a} and ${b} ${was.toFixed(3)} to ${is.toFixed(3)}`); said.push(`${k} ×${(is / was).toFixed(1)}`); }
  } return said.join(', ');
}
