/** Walking in Port Angeles: sidewalks lie level enough, and steps can be climbed at any pace. */
import fs from 'fs'; import { spawn } from 'child_process';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); }, D = 'public/data-pa/';
/** The lean from side to side of the ground as it is drawn, every half metre along every sidewalk. Run tools/pa/grade_walks.py after any tool that changes the ground. */
export function sidewalksLieLevel() {
  const M = JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')), b = fs.readFileSync(D + 'terrain.bin'), h = new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), W = JSON.parse(fs.readFileSync(D + 'walks.json', 'utf8')) as { n: number[]; e: [number, number, number, number, number[]?][] };
  ok(M.walks, 'the sidewalks are not graded: run tools/pa/grade_walks.py, then tools/skate/make_rails.py');
  const c = (i: number, j: number) => h[Math.min(M.h - 1, Math.max(0, j)) * M.w + Math.min(M.w - 1, Math.max(0, i))], v = (i: number, j: number) => ((c(i, j) + c(i - 1, j) + c(i, j - 1) + c(i - 1, j - 1)) / 4) * M.hs;
  const at = (x: number, z: number) => { const a = (x - M.x0) / M.cell, q = (z - M.z0) / M.cell, i = Math.floor(a), j = Math.floor(q), s = a - i, t = q - j; return (v(i, j) * (1 - s) + v(i + 1, j) * s) * (1 - t) + (v(i, j + 1) * (1 - s) + v(i + 1, j + 1) * s) * t; };
  let n = 0, over = 0, steep = 0; for (const [a, z, k, , mid] of W.e) { if (k === 2) continue; const p = [W.n[a * 2], W.n[a * 2 + 1], ...(mid ?? []), W.n[z * 2], W.n[z * 2 + 1]].map(q => q / 10); for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz); for (let s = .25; s < l; s += .5) { const x = p[i] + dx * s / l, y = p[i + 1] + dz * s / l, ox = -dz / l * .6, oz = dx / l * .6, lean = Math.abs(at(x + ox, y + oz) - at(x - ox, y - oz)) / 1.2; n++; if (lean > .08) over++; if (lean > .15) steep++; } } }
  ok(over < n * .1 && steep < n * .025, `${(over / n * 100).toFixed(1)}% of the sidewalks lean over 8%, ${(steep / n * 100).toFixed(1)}% over 15%`); return `${(n / 2e3).toFixed(0)} km, ${(over / n * 100).toFixed(1)}% leans over 8%, ${(steep / n * 100).toFixed(1)}% over 15%`;
}
const walk = (name: string) => new Promise<string>((done, bad) => { const p = spawn(process.execPath, ['tests/pa_walk.mjs', name]); let o = '', e = ''; p.stdout.on('data', c => o += c); p.stderr.on('data', c => e += c); p.on('close', c => c ? bad(new Error(e.slice(-3000))) : done(o.trim().split('\n').pop()!)); });
export async function stepsCanBeClimbed() { return (await Promise.all([walk('doors'), walk('stairs'), walk('garden')])).join('; '); }
