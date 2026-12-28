import fs from 'node:fs';
import { deadEnds } from '../src/regions/pa/deadends';
import { graph } from '../src/vehicles/vehicles';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); }, g = graph(JSON.parse(fs.readFileSync('public/data-pa/nav.json', 'utf8')).car), D = deadEnds(g);
/** The end of Lauridsen Boulevard past Ennis Street, beside Peninsula College, gets no traffic; the boulevard itself does. */
export function lauridsenDoesNotFillItsEnd() { const L = g.e.map((e, i) => ({ e, i })).filter(({ e }) => e.n === 'Lauridsen Boulevard'), stub = L.filter(({ i }) => D[i]); ok(stub.length === 1 && stub[0].e.l < 60 && stub[0].e.p[0] > 1350, JSON.stringify(stub)); ok(L.length > 10, `${L.length}`); return `${L.length - 1} of ${L.length} stay busy`; }
/** From every street that keeps its traffic there is a way on, but at the edges of the map. */
export function thereIsAlwaysAWayOn() {
  let ends = 0, km = 0; g.e.forEach((e, i) => { if (D[i] || e.c === 'ser') return; km += e.l / 1000; for (const n of e.o ? [e.b] : [e.a, e.b]) if (!g.adj[n].some(j => j !== i && !D[j] && g.e[j].c !== 'ser' && (!g.e[j].o || g.e[j].a === n))) ends++; });
  ok(ends > 0 && ends < 14, `${ends} ends`); ok(km > 120, `${km} km`); return `${ends} roads leave the map, ${km.toFixed(0)} km with traffic, ${D.filter(Boolean).length} dead ends`;
}
/** A short stub off a main road is a dead end, a long main road that ends is not, and neither is a street round a block. */
export function smallMaps() {
  const e = (a: number, b: number, l: number, c: string) => ({ a, b, l, c, w: 9, p: [0, 0, l, 0] }), m = graph({ n: Array(16).fill(0), e: [e(0, 1, 900, 'pri'), e(1, 2, 200, 'res'), e(2, 3, 200, 'res'), e(3, 1, 200, 'res'), e(2, 4, 50, 'pri'), e(3, 5, 300, 'res')] as never }); ok(JSON.stringify(deadEnds(m)) === '[false,false,false,false,true,true]', JSON.stringify(deadEnds(m))); return 'as expected';
}
