// Strait Face stands on the original's face battle. If an update renames one of the parts it uses, this says so.
import * as fs from 'node:fs';
import { ROUNDS, RANKS } from '../src/mog/cast';
import { THEM, YOU } from '../src/mog/stage';
import { REWORDS } from '../src/pa/reword';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
export function partsAreThere() {
  const s = fs.readFileSync('src/mog/mog.ts', 'utf8'), own = fs.readFileSync('src/pa/strait/strait.ts', 'utf8'), uses = own.match(/USES = \[(.*?)\]/)![1].match(/\w+/g)!; ok(uses.length > 8, 'the list of parts is gone');
  for (const n of uses) ok(new RegExp(`^  (private )?(async )?${n}\\(`, 'm').test(s), `src/mog/mog.ts has no ${n}() any more; src/pa/strait/strait.ts needs it`);
  for (const n of ['gone', 'fast', 'skippable', 'want', 'keyTo', 'draw', 'shake', 'slow', 'boom', 'bar', 'me', 'it', 'hour']) ok(new RegExp(`\\b${n}(\\??:| =|!:)`).test(s), `src/mog/mog.ts has no field ${n} any more`);
  for (const m of own.matchAll(/private (?:async )?(\w+)[?(:]/g)) ok(!new RegExp(`^  (private )?(async )?${m[1]}\\(|\\b${m[1]}(\\??:| =)`, 'm').test(s.split('// ---- people in the square')[1]), `${m[1]} already means something else in src/mog/mog.ts`);
  for (const n of ['round', 'sudden', 'result']) ok(!new RegExp(`async ${n}\\(`).test(own), `${n}() must stay the original's, both players' games count on it`);
}
export function oneSetOfWords() {
  const now = Object.entries(REWORDS).filter(([f]) => /mog|duel|econ\.ts/.test(f)).flatMap(([, L]) => L.map(l => l[1])).join(' ').replace(/\$\{[^}]*\}/g, ''); ok(!/\bmog(?!:)|\baura\b|red square|quad\b/i.test(now), 'the old words are still in ours'); ok(ROUNDS.length === 8, 'eight rounds');
  const said = JSON.stringify([ROUNDS, RANKS]); ok(!/mogg|aura|campus|jawline|quad/i.test(said), said); ok(YOU !== THEM && YOU === '#ff8a66', 'colours');
}
