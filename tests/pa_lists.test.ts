// The three lists that most Port Angeles map tools change (shop signs, building types, overhead wires) are kept with one entry on each line
// (tools/pa/shared_lists.py), so two changes to different entries merge by themselves instead of clashing on one long line.
import fs from 'fs';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/', T = (f: string) => fs.readFileSync(D + f, 'utf8'), lines = (s: string) => s.split('\n').length - 1, FIX = ': run python3 tools/pa/shared_lists.py, and write the file with its save()';
const STEP: Record<string, number> = { poles: 2, lines: 3, drops: 4, cans: 3, guys: 3 };

/** One shop sign on each line. */
export function signsAreOneToALine() { const s = T('pois.json'), n = (JSON.parse(s) as unknown[]).length; ok(lines(s) === n + 2, `pois.json has ${lines(s)} lines for ${n} signs${FIX}`); }
/** One building number on each line, under its type. */
export function typesAreOneBuildingToALine() { const s = T('uses.json'), U = JSON.parse(s) as Record<string, number[]>, k = Object.keys(U).length, n = Object.values(U).reduce((a, v) => a + v.length, 0); ok(lines(s) === n + 2 * k + 2, `uses.json has ${lines(s)} lines for ${n} buildings of ${k} types${FIX}`); }
/** One pole, span, drop, transformer or guy wire on each line. */
export function wiresAreOneToALine() { const s = T('wires.json'), W = JSON.parse(s) as Record<string, number[]>, k = Object.keys(W).length, n = Object.entries(W).reduce((a, [q, v]) => a + Math.ceil(v.length / (STEP[q] ?? 1)), 0); ok(lines(s) === n + 2 * k + 2, `wires.json has ${lines(s)} lines for ${n} entries${FIX}`); }
