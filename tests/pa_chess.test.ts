import { CLOSES, OPENS, PLACES } from '../src/regions/pa/chess/tables';
import { PLAYERS as OLD } from '../src/chess/cast';
import { Brain, Chess } from '../src/chess/rules';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
/** Two tables at each place, close enough to be one spot and far enough that their stools never meet. */
export function twoTablesAtEachPlace() {
  ok(PLACES.length === 6 && PLACES.some(p => p.n === 'Peninsula College'), 'places'); ok(OPENS < CLOSES, 'hours');
  for (const p of PLACES) { const d = Math.hypot(p.at[0].x - p.at[1].x, p.at[0].z - p.at[1].z); ok(d > 3.6 && d < 7, `${p.n}: tables ${d.toFixed(1)} m apart`); }
}
/** Nobody from the original's lawn, everybody with something to say, and each a little stronger than the last. */
export function theLocalsAreOurOwn() {
  const L = PLACES.map(p => p.who), old = new Set(OLD.flatMap(p => [p.id, p.n, ...p.n.split(' '), ...p.hello, ...p.idle, p.start, p.win, p.lose])); ok(new Set(L.map(p => p.id)).size === L.length, 'ids');
  for (const p of L) { for (const s of [p.id, p.n, ...p.n.split(' '), ...p.hello, ...p.idle, p.start, p.win, p.lose]) ok(!old.has(s), `${s} is the original's`); for (const s of [...p.hello, ...p.again]) ok(s.startsWith('them|'), s); for (const s of [p.start, p.check, p.takes, p.lost, p.win, p.lose, p.draw]) ok(s.length > 3, p.n); }
  for (let i = 1; i < L.length; i++) ok(L[i].rating > L[i - 1].rating && L[i].lv.depth >= L[i - 1].lv.depth && L[i].lv.noise < L[i - 1].lv.noise, `${L[i].n} is no stronger`);
}
/** Played out: the strongest beats the weakest. */
export function theLastBeatsTheFirst() {
  let s = 4321; const rnd = () => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff, was = Math.random; Math.random = rnd; let w = 0;
  try { for (let k = 0; k < 2; k++) { const g = new Chess(), B = [new Brain(), new Brain()], V = [PLACES.at(-1)!, PLACES[0]].map(p => ({ ...p.who.lv, ms: 80 })); while (!g.end() && g.moves.length < 200) { const me = (g.turn > 0) === !k ? 0 : 1; g.play(B[me].think(g, V[me]).m); } if (g.end() === 'mate' && (g.turn > 0) === !!k) w++; } } finally { Math.random = was; }
  ok(w === 2, `won ${w} of 2`);
}
