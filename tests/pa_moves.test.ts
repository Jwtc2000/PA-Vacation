import fs from 'node:fs'; import * as THREE from 'three'; import { answer, inStep } from '../src/pa/stride'; import { gaits, gaitLoops } from '../src/regions/pa/gaits';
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

/** Arms swing against the legs, far enough to see, and both sides do the same half a step apart. */
export function armsSwing() {
  const up = M.bones, par: Record<string, string> = { pelvis: 'root', spine_01: 'pelvis', spine_02: 'spine_01', spine_03: 'spine_02' }; for (const s of ['_l', '_r']) Object.assign(par, { ['clavicle' + s]: 'spine_03', ['upperarm' + s]: 'clavicle' + s, ['thigh' + s]: 'pelvis' });
  const world = (c: Clip, i: number, b: string): THREE.Quaternion => { const [x, y, z, w] = q(c, i, up.indexOf(b)), o = new THREE.Quaternion(x, y, z, w); return par[b] ? world(c, i, par[b]).multiply(o) : o; }, out: string[] = [];
  for (const [n, least] of [['Walk_Loop', 30], ['Walk_Formal_Loop', 24], ['Jog_Fwd_Loop', 45], ['Sprint_Loop', 80]] as const) {
    const c = M.clips.find(e => e.n === n)!, pitch = (b: string) => Array.from({ length: c.f }, (_, i) => { const e = new THREE.Vector3(0, 0, 1).applyQuaternion(world(c, i, b)); return Math.atan2(-e.y, e.z) * 180 / Math.PI; }), un = (a: number[]) => a.map((v, i) => { let d = v; while (i && d - a[0] > 180) d -= 360; while (i && d - a[0] < -180) d += 360; return d; }), span = (a: number[]) => Math.max(...a) - Math.min(...a), corr = (a: number[], b: number[]) => { const m = (x: number[]) => x.reduce((s, v) => s + v, 0) / x.length, p = m(a), r = m(b); return a.reduce((s, v, i) => s + (v - p) * (b[i] - r), 0) / Math.sqrt(a.reduce((s, v) => s + (v - p) ** 2, 0) * b.reduce((s, v) => s + (v - r) ** 2, 0)); };
    const L = un(pitch('upperarm_l')), R = un(pitch('upperarm_r')), T = un(pitch('thigh_l')); ok(span(L) > least && span(R) > least, `${n}: arms swing only ${span(L) | 0} and ${span(R) | 0} degrees`); ok(corr(L, T) < -.6 && corr(R, T) > .6, `${n}: arms swing with the wrong leg`); out.push(`${n} ${span(L) | 0}°`);
  }
  return out.join(', ');
}
/** A change of pace goes on at the same point of the step, and the body leans into a turn and against a stop. */
export function bodyAnswers() {
  const act = (d: number, t: number) => ({ time: t, getClip: () => ({ duration: d }) }) as unknown as THREE.AnimationAction, a = act(1, .5), b = act(.6, 0); inStep('Walk_Loop', a, 'Jog_Fwd_Loop', b); ok(Math.abs(b.time - .3) < 1e-6, 'steps do not match'); b.time = 0; inStep('Idle_Loop', a, 'Jog_Fwd_Loop', b); ok(b.time === 0, 'standing has no step');
  const left = answer(6.6, 3, 0), stop = answer(3, 0, -20), go = answer(3, 0, 20), wild = answer(6.6, 99, 99); ok(left.roll < -.1 && left.look > .1, 'leans out of the turn'); ok(stop.pitch < 0 && go.pitch > 0, 'leans the wrong way'); ok(Math.abs(wild.roll) <= .171 && wild.pitch <= .1 && wild.look <= .33, 'falls over'); ok(answer(0, 3, 0).roll === 0 || Math.abs(answer(0, 3, 0).roll) < 1e-9, 'leans while standing');
}
