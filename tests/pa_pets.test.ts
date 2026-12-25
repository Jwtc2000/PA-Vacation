// The pets and birds of Port Angeles (src/regions/pa/nature/beast.ts and wings.ts, tools/pa/make_beasts.py and make_crow.mjs).
import fs from 'node:fs';
import { Beast, type BeastKind } from '../src/regions/pa/nature/beast';
import { reword } from '../src/pa/reword';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, DIR = 'public/assets/models/pa/';
globalThis.fetch = (async (f: string) => { const b = fs.readFileSync('public/' + f); return { arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }) as unknown as typeof fetch;
const inner = (b: Beast) => b as unknown as { P: Record<string, { x: number; y: number; z: number }>; at: Record<string, { x: number; y: number; z: number }> };

/** At every speed and in every trick, paws stay out of the ground, joints stay finite and legs keep their length. */
export async function pawsStayOnTheGround() {
  let n = 0; for (const k of ['dog', 'beagle', 'cat'] as BeastKind[]) {
    const b = new Beast(k); await b.ready; const { P, at } = inner(b), toes = ['toeFL', 'toeFR', 'toeHL', 'toeHR'], len = (o: typeof P, a: string, c: string) => Math.hypot(o[a].x - o[c].x, o[a].y - o[c].y, o[a].z - o[c].z);
    for (const [v, sit, t] of [[0, 0, ''], [.6, 0, ''], [2, 0, ''], [4, 0, ''], [7.5, 0, ''], [0, 1, ''], [0, 1, 'shake'], [0, 0, 'roll'], [0, 0, 'dead'], [0, 0, '']] as const) {
      b.speed = v; b.sit = sit; b.perform(t); for (let i = 0; i < 150; i++) { b.update(1 / 60); for (const q of toes) { ok(P[q].y > -.03, `${k} ${v} ${t}: ${q} is ${P[q].y.toFixed(3)} m high`); ok(Math.abs(len(P, 'up' + q.slice(3), 'lo' + q.slice(3)) - len(at, 'up' + q.slice(3), 'lo' + q.slice(3))) < 1e-4, 'a leg changed length'); n++; } ok(Object.values(P).every(p => Number.isFinite(p.x + p.y + p.z)), `${k} ${v} ${t}: lost a joint`); }
    }
    for (const q of toes) ok(Math.abs(P[q].y - at[q].y) < .01 && Math.abs(P[q].z - at[q].z) < .01, `${k} does not stand as it stood before: ${q}`);
  } return `${n} paws`;
}
/** A paw on the ground goes back exactly as fast as the animal goes forward, or it would slide. The frames around landing and lifting off (a tenth) are left out. */
export async function pawsDoNotSlide() {
  const b = new Beast('dog'); await b.ready; const { P } = inner(b), out: string[] = []; for (const v of [1, 2.2]) { b.speed = v; for (let i = 0; i < 180; i++) b.update(1 / 120); const all: number[] = []; let was = { ...P.toeHL }; for (let i = 0; i < 240; i++) { b.update(1 / 120); const p = P.toeHL; if (p.y < .024 && was.y < .024 && p.z < was.z) { const s = (was.z - p.z) * 120; all.push(Math.abs(s - v)); } was = { x: p.x, y: p.y, z: p.z }; } all.sort((a, c) => a - c); const n = all.length, worst = all[Math.floor(n * .9)]; ok(n > 40 && worst < v * .25, `at ${v} m/s a paw slides ${worst.toFixed(2)} m/s`); out.push(`${v}: ${worst.toFixed(2)}`); } return out.join(', ');
}
/** Small files, and the shop names what you get. */
export function filesAndNames() {
  for (const [f, kb] of [['beasts.bin', 950], ['crow.glb', 700], ['gull.glb', 150]] as const) { const s = fs.statSync(DIR + f).size / 1024; ok(s < kb, `${f} is ${s | 0} KB`); }
  const s = reword('src/game/pets.ts', fs.readFileSync('src/game/pets.ts', 'utf8')); ok(s.includes("what: 'beagle'") && !/husky|loaf/.test(s), 'the pets keep their old names'); return 'ok';
}
