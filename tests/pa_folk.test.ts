// The named locals (src/regions/pa/folk): who they are, that their days work out on foot, and what they remember.
import fs from 'node:fs';
import { graph } from '../src/vehicles/vehicles';
import { mergeWalks } from '../src/regions/pa/walks';
import { G } from '../src/core/ctx';
import { STAFF } from '../src/regions/pa/stores/goods';
import { CAST, byId, type Local, type Stop } from '../src/regions/pa/folk/cast';
import { FAR, legOf, now, plan, speed, spotOf, state } from '../src/regions/pa/folk/day';
import { along, type Way } from '../src/regions/pa/folk/path';
import { PLACES, type Place } from '../src/regions/pa/folk/spots';
import { KEYS, NEWS, add, answered, level, spoke } from '../src/regions/pa/folk/know';
import { GIFT, XP, clock, opening } from '../src/regions/pa/folk/talk';
import { EARN } from '../server/book.js';
import { haunt } from '../src/regions/pa/folk/app';
import { LAKE, ground, street, wall } from './pa_ground';

const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, J = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const net = () => { const n = J('public/data-pa/nav.json'); mergeWalks(n.ped, J('public/data-pa/walks.json')); return graph(n.ped); };
/** Monday to Monday, with a weekend in between. */ const DAYS = [0, 1, 4, 5, 6, 7];
let G0: ReturnType<typeof net> | undefined; const ways = new Map<string, Way | null>();
const way = (p: Local, a: Stop, b: Stop) => { const k = [p.id, a[0], b[0], a[1], b[1]].join(); if (!ways.has(k)) ways.set(k, legOf(G0 ??= net(), p, a, b)); return ways.get(k)!; };

/** Twenty people with names of their own, clothes that exist, and days in order. */
export function everybodyIsSomebody() {
  const M = J('public/assets/chars/pa_people.json'); ok(CAST.length === 20, `${CAST.length} people`);
  const first = CAST.map(p => p.n.split(' ')[0]), taken = ['Nettie', 'Walt', 'Gus', 'Opal', 'June', 'Dot', 'Earl', 'Josie', ...Object.values(STAFF).map(s => s.n.split(' ')[0])]; ok(new Set([...first, ...taken]).size === 20 + new Set(taken).size, 'a first name is used twice'); ok(new Set(CAST.map(p => p.id)).size === 20, 'an id is used twice');
  for (const p of CAST) {
    ok(M.shapes[p.look.shape].some((o: { name: string }) => o.name === p.outfit), `${p.n} wears ${p.outfit}`); for (const x of p.look.x ?? []) ok(!!M.extra[p.look.shape][x], `${p.n}: no ${x}`); ok(!!byId(p.pal[0]) && p.pal[0] !== p.id, `${p.n} talks about nobody`);
    for (const L of [p.wk, p.we]) L.forEach((s, i) => { ok(s[0] >= 0 && s[0] < 24 && (!i || s[0] > L[i - 1][0]), `${p.n}: ${s[0]} is out of order`); if (s[1] === 'home' || s[1] === 'away') return ok(s[3] === 'in', `${p.n} stands about at home`); const q: Place = PLACES[s[1]]; ok(s[3] === 'in' ? !!q.door : s[3] === 'sit' ? !!q.seat?.[s[2]] : !!q.at[s[2]], `${p.n}: no such spot at ${s[1]}`); });
    ok(p.hi.length > 1 && p.hey.length > 1 && p.day.length > 2, `${p.n} has little to say`); ok(haunt(p).length > 3, 'nowhere to find them');
  }
}
/** Every spot is dry, open and out of the traffic; every bench is there; every door is by a wall. */
export function theSpotsAreOpenGround() {
  const bad: string[] = [], seats: number[][] = []; for (const f of fs.readdirSync('public/data-pa/c')) for (const p of J('public/data-pa/c/' + f).p ?? []) if (['bench', 'trailbench', 'parkbench', 'slingbench', 'picnic', 'plazatable'].includes(p[0])) seats.push([p[1], p[2]]);
  for (const [k, q] of Object.entries(PLACES) as [string, Place][]) {
    q.at.forEach(([x, z], i) => { if (!(ground(x, z) > LAKE + .5 && wall(x, z) > .8 && street(x, z) > .4)) bad.push(`${k} ${i}: ${(ground(x, z) - LAKE).toFixed(1)} m up, ${wall(x, z).toFixed(1)} m from a wall, ${street(x, z).toFixed(1)} m from a street`); });
    q.seat?.forEach(([x, z], i) => { if (!seats.some(s => Math.hypot(s[0] - x, s[1] - z) < .3)) bad.push(`${k}: bench ${i} is gone`); }); if (q.door && !(wall(...q.door) > -.3)) bad.push(`${k}: the door is inside`);
  }
  for (const p of CAST) { const [x, z] = p.home; if (!(ground(x, z) > LAKE + 1 && wall(x, z) > .5 && wall(x, z) < 4 && street(x, z) > .5)) bad.push(`${p.n}'s door: ${wall(x, z).toFixed(1)} m from a wall`); } ok(!bad.length, bad.join('; '));
}
/** Every walk of every day can be walked, on dry land and around the buildings, before it is time for the next one. */
export function everyWalkWorks() {
  const bad: string[] = []; let n = 0, far = 0;
  for (const p of CAST) for (const d of DAYS) { const L = plan(p, d); L.forEach((s, i) => { const { from } = now(p, d, s[0]); if ([s[1], from[1]].includes('away') || s[1] === 'home' && from[1] === 'home') return; const w = way(p, from, s), name = `${p.id} ${from[1]} to ${s[1]}`; if (!w) { bad.push(`${name}: no way`); return; }
    const t = w.l / speed(s), left = ((L[i + 1]?.[0] ?? 24 + plan(p, d + 1)[0][0]) - s[0]) * 3600; n++; far = Math.max(far, t); if (t > FAR) bad.push(`${name}: ${(w.l).toFixed()} m`); if (t > left * .8) bad.push(`${name}: ${(t / 60).toFixed()} min of ${(left / 60).toFixed()}`);
    let hit = 0, at = ''; for (let q = 2; q < w.l - 2; q += 1.5) { const o = along(w, q); if (wall(o.x, o.z) < .1 || ground(o.x, o.z) < LAKE + .3) { hit++; at ||= `${o.x.toFixed()}, ${o.z.toFixed()}`; } } if (hit > 2) bad.push(`${name}: ${hit} steps through a wall or water at ${at}`); }); }
  ok(!bad.length, `${bad.length}: ${[...new Set(bad)].join('; ')}`); return `${n} walks, the longest ${(far / 60).toFixed()} min`;
}
/** Nobody stands in anybody else, and there is somebody to meet at every waking hour. */
export function thereIsRoomForEverybody() {
  const bad = new Set<string>(); let least = 99;
  for (const d of [1, 5]) for (let h = 0; h < 24; h += 1 / 12) {
    const L = CAST.map(p => ({ p, s: state(p, d, h, (a, b) => way(p, a, b)) })).filter(q => !q.s.gone); if (h > 9 && h < 17) least = Math.min(least, L.length); const S = L.filter(q => !q.s.way).map(q => ({ id: q.p.id, at: spotOf(q.p, q.s.s) }));
    S.forEach((a, i) => S.slice(i + 1).forEach(b => { if (Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) < 1.2) bad.add(`${a.id} and ${b.id} at ${clock(h)} on day ${d}`); }));
  }
  ok(!bad.size, [...bad].join('; ')); ok(least >= 7, `only ${least} people out`); return `at least ${least} out between 9 and 5`;
}
/** Nobody jumps: from one second to the next they move as far as they walk. */
export function nobodyJumps() {
  for (const p of CAST) for (const d of [1, 5]) { let was: [number, number] | null = null; for (let t = 0; t < 86400; t += 20) { const s = state(p, d, t / 3600, (a, b) => way(p, a, b)), q = s.way ? along(s.way, s.at) : null, at: [number, number] = q ? [q.x, q.z] : spotOf(p, s.s); if (was && !s.gone) ok(Math.hypot(at[0] - was[0], at[1] - was[1]) < 20 * 3.2 + 1, `${p.n} jumps ${Math.hypot(at[0] - was[0], at[1] - was[1]).toFixed()} m at ${clock(t / 3600)}`); was = s.gone ? null : at; } }
}
/** They know whether you have met, how long ago, what you answered, and what you have done. */
export function theyRemember() {
  const g = G as unknown as Record<string, unknown>, was = g.s, p = byId('hazel')!, s = { name: 'Ada', stats: {} as Record<string, number>, found: [] as string[] }; g.s = s;
  try {
    ok(opening(p, 100).some(t => t.includes(p.hi[1])) && level(p) === 0, 'the first time'); add(p); spoke(p, 100); ok(level(p) === 1 && !opening(p, 100).some(t => t.includes(p.hi[1])), 'the same day'); const next = opening(p, 101)[0]; ok(p.hey.some(t => next.includes(t)), 'the next day'); ok(opening(p, 120)[0].includes('20 days'), 'after a long while');
    answered(p, 1); ok(opening(p, 101).some(t => t.includes(p.b[1])), 'their question'); s.stats['folk:hazel:b'] = 1; s.stats.caper = 5; ok(opening(p, 101).some(t => t.includes(NEWS[0].t)), 'the news'); for (const k of Object.keys(s.stats)) ok(k === 'caper' || KEYS.includes(k.slice('folk:hazel'.length)), k); ok(NEWS.length < 31, 'too much news for one number');
  } finally { g.s = was; }
  ok(clock(9.25) === '9:15 AM' && clock(0) === '12 AM' && clock(23.75) === '11:45 PM' && clock(12) === '12 PM', 'the time');
}
/** The game server pays for each of them what the game says, for a talk a day and for one present. */
export function theServerPaysTheSame() {
  const ids = CAST.map(p => p.id).join(); for (const q of [EARN.folk, EARN.present]) ok(q.in.join() === ids, 'server/book.js does not list the same people'); ok(EARN.folk.xp === XP && EARN.folk.day === 1 && EARN.present.cash === GIFT && EARN.present.once, 'server/book.js pays something else');
}
