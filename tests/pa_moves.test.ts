import fs from 'node:fs'; import { gaits, gaitLoops } from '../src/regions/pa/gaits';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
type Clip = { n: string; f: number; d: number; o: number };
const read = (f: string) => { const b = fs.readFileSync('public/assets/chars/' + f), n = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + n).toString()) as { bones: string[]; clips: Clip[] }; return { ...h, b, at: 4 + n }; };
const M = read('pa_moves.bin'), q = (c: Clip, i: number, j: number) => [0, 1, 2, 3].map(k => M.b.readInt16LE(M.at + c.o + (i * M.bones.length + j) * 8 + k * 2) / 32767), hip = (c: Clip, i: number) => [0, 1, 2].map(k => M.b.readFloatLE(M.at + c.o + c.f * M.bones.length * 8 + i * 12 + k * 4));
const src = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? src(d + '/' + e.name) : e.name.endsWith('.ts') ? [d + '/' + e.name] : []);
/** Every name the game plays from the original's library is in ours, and the bones match. */
export function nothingFallsBackToStanding() {
  const old = read('anims.bin'), have = new Set(M.clips.map(c => c.n)), text = src('src').map(f => fs.readFileSync(f, 'utf8')).join('\n'); ok(M.bones.join() === old.bones.join(), 'bones differ');
  const lost = old.clips.map(c => c.n).filter(n => text.includes(`'${n}'`) && !have.has(n)); ok(!lost.length, 'missing: ' + lost); for (const n of gaits) ok(have.has(n) && gaitLoops.some(g => g[0] === n), n); return `${have.size} movements`;
}
/** Loops end where they begin, turns are whole and nobody's hips leave the ground they should be on. */
export function loopsClose() {
  for (const c of M.clips) {
    for (let j = 0; j < M.bones.length; j++) { for (const i of [0, c.f >> 1, c.f - 1]) ok(Math.abs(Math.hypot(...q(c, i, j)) - 1) < .01, `${c.n} ${M.bones[j]}`); if (/Loop|Walk_/.test(c.n)) { const a = q(c, 0, j), b = q(c, c.f - 1, j); ok(Math.abs(a.reduce((s, v, k) => s + v * b[k], 0)) > .9999, `${c.n} jumps at ${M.bones[j]}`); } }
    if (/^(Walk|Idle|Jog|Sprint)/.test(c.n)) for (let i = 0; i < c.f; i++) { const y = hip(c, i)[1]; ok(y > .8 && y < 1.02, `${c.n} hips at ${y}`); } if (/^(Sitting|Driving)/.test(c.n)) ok(Math.abs(hip(c, 0)[1] - .56) < .02, `${c.n} floats over the seat`);
  }
  return `${(M.b.length / 1024) | 0} KB`;
}
/** The actor's recording is CC BY: its author is named. */
export function actorIsCredited() { for (const f of ['NOTICE.md', 'docs/assets.json', 'public/assets/credits.json']) ok(fs.readFileSync(f, 'utf8').includes('Ian Mason'), f); }
