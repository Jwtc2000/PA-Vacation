// The county fair (src/regions/pa/fair/): its days, where it stands, how its rides, games and derby behave.
import fs from 'fs';
import { moment, span, when } from '../src/regions/pa/events/calendar';
import { CARS, COUNT, LIMIT, line, local, placeOf, step, winner } from '../src/regions/pa/fair/derby';
import { BOOTHS, gates, grounds } from '../src/regions/pa/fair/ground';
import { along, seatFree } from '../src/regions/pa/fair/guests';
import { ARCH, ARENA, BELL, BOTTLES, CAROUSEL, CARD, DUCKS, GATES, HALLS, inTent, knock, lean, meter, onCarousel, onSwings, onWheel, pace, PINS, puck, RIDES, RING, SLIDE, slideY, slip, SPIN, STALLS, SWINGS, TENT, TICKETS, WALKS, WHEEL } from '../src/regions/pa/fair/plan';
import { PENS, stalls } from '../src/regions/pa/fair/stalls';
import { Kit } from '../src/world/kit';
import { Signs, Strings } from '../src/regions/pa/fair/make';
import { beast, type Kind } from '../src/regions/pa/fair/animals';
import { ground, street } from './pa_ground';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, H = 3600000, T = { at: ground };
const D = 'public/data-pa/c/', near = [-29, -28, -27, -26].flatMap(i => [-1, 0, 1, 2].map(j => `${D}${i}_${j}.json`)).filter(f => fs.existsSync(f)).map(f => JSON.parse(fs.readFileSync(f, 'utf8')) as { b?: { i: number; p: number[] }[]; t?: number[] });
const B = near.flatMap(c => c.b ?? []).filter(b => !BOOTHS[b.i]), TREES = near.flatMap(c => (c.t ?? []).flatMap((_, i, t) => i % 5 ? [] : [[+t[i], +t[i + 1]]]));
const inside = (p: number[], x: number, z: number) => { let r = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) r = !r; return r; };
const free = (x: number, z: number, what: string, tree = 1) => { const b = B.find(q => inside(q.p, x, z)); ok(!b, `${what}: building ${b?.i} at ${x.toFixed(1)}, ${z.toFixed(1)}`); const t = TREES.find(q => Math.hypot(q[0] - x, q[1] - z) < tree); ok(!t, `${what}: a tree at ${t}`); };
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

/** Thursday to Sunday, as the real fair was in 2023, 2025 and 2026. */
export function fairIsInTheRightWeek() {
  for (const [y, d] of [[2023, 17], [2025, 14], [2026, 20]]) ok(span('fair', y)[0] === moment(y, 8, d), `the fair of ${y}`);
  const [a, b] = span('fair', 2026); ok(a === moment(2026, 8, 20) && b === moment(2026, 8, 24), 'dates in 2026'); for (let y = 2026; y < 2046; y++) { const [f, t] = span('fair', y); ok(new Date(f + 12 * H).getUTCDay() === 4 && t - f === 96 * H && when('fair', f).on && !when('fair', t).on, `year ${y}`); }
}
/** Rides, booths, tents and paths stand on open ground, clear of each other. */
export function fairStandsOnOpenGround() {
  for (const r of RIDES) if (r.r) for (let a = 0; a < 6.3; a += .3) for (const k of [.4, .8, 1]) free(r.x + Math.sin(a) * r.r * k, r.z + Math.cos(a) * r.r * k, r.n, 2); for (let s = -3; s < SLIDE.len + 3; s++) for (const u of [-2.5, 0, 2.5]) free(SLIDE.x + u, SLIDE.z + s, 'slide', 2);
  const discs: [string, number, number, number][] = [...RIDES.filter(r => r.r).map(r => [r.n, r.x, r.z, r.r] as [string, number, number, number]), ...[0, 7, 14, 21].map(s => ['slide', SLIDE.x, SLIDE.z + s, 3] as [string, number, number, number]), ['tickets', TICKETS.x, TICKETS.z, 1.8], ['bell', BELL.x, BELL.z, 1.2], ['bottles', BOTTLES.x, BOTTLES.z, 2.9], ['ducks', DUCKS.x, DUCKS.z, 2.9], ['arch', ARCH.x, ARCH.z - ARCH.w / 2, .3], ['arch', ARCH.x, ARCH.z + ARCH.w / 2, .3]];
  discs.forEach(([n, x, z, r], i) => discs.slice(i + 1).forEach(([m, X, Z, R]) => ok(n === m || Math.hypot(x - X, z - Z) > r + R, `${n} and ${m} overlap`))); for (const b of STALLS) free(b.x, b.z, b.n); for (let i = 0; i < STALLS.length; i++) for (let j = 0; j < i; j++) ok(Math.hypot(STALLS[i].x - STALLS[j].x, STALLS[i].z - STALLS[j].z) > 4.4, `${STALLS[i].n} and ${STALLS[j].n}`);
  for (let s = -TENT.len / 2; s <= TENT.len / 2; s += 1.5) for (let t = -TENT.w / 2; t <= TENT.w / 2; t += 1.25) free(...inTent(s, t), 'stock tent'); for (let a = 0; a < 6.3; a += .1) { const u = Math.cos(a) * (ARENA.a + 2), v = Math.sin(a) * (ARENA.b + 2); free(ARENA.x + ARENA.dx * u - ARENA.dz * v, ARENA.z + ARENA.dz * u + ARENA.dx * v, 'arena'); }
  let m = 0; for (const L of WALKS) for (let s = 0; s < 400; s += 1) { const [x, z] = along(L, s); free(x, z, 'a path', .7); m++; for (const b of STALLS) ok(Math.hypot(x - b.x, z - b.z) > 2, `a path through ${b.n} at ${x}, ${z}`); } return `${m} steps walked, ${B.length} buildings and ${TREES.length} trees looked at, street ${street(RIDES[0].x, RIDES[0].z).toFixed(0)} m from the wheel`;
}
/** Riders stay above the ground and come back to where they got on; nothing jumps. */
export function ridesAreRidable() {
  for (const r of RIDES) if (r.id !== 'slide') { ok(pace(0, r.len) === 0 && pace(r.len, r.len) === 0 && pace(r.len / 2, r.len) === 1, r.n); } let lo = 99, hi = 0; for (let i = 0; i < WHEEL.n; i++) for (let a = 0; a < 6.3; a += .1) { const s = onWheel(i, a); lo = Math.min(lo, s.y); hi = Math.max(hi, s.y); } ok(lo > .3 && lo < .8 && hi > 16, `wheel from ${lo} to ${hi}`);
  ok(lean(0) < .001 && lean(SPIN) > .4 && lean(SPIN) < .9, `chains lean ${lean(SPIN)}`); for (let w = 0; w <= SPIN; w += .1) { const s = onSwings(0, 1, w); ok(s.y > .9 && Math.hypot(s.x - SWINGS.x, s.z - SWINGS.z) < RIDES[2].r, `swing at ${w}: ${s.y}`); } for (let i = 0; i < CAROUSEL.n; i++) { const s = onCarousel(i, .7); ok(s.r < CAROUSEL.r - .7, 'animal off the platform'); const q = onCarousel(i, .71), f = Math.atan2(q.x - s.x, q.z - s.z); ok(Math.cos(f - s.yaw) > .999, 'an animal runs sideways'); }
  let s = 0, v = 1, t = 0, top = 0; while (s < SLIDE.len && t < 60) { [s, v] = slip(s, v, .02); t += .02; top = Math.max(top, v); } ok(t > 2.5 && t < 9 && top < 11, `slide: ${t} s, ${top} m/s`); for (let q = 0; q < SLIDE.len; q += .2) ok(slideY(q) > .1, 'slide under the ground'); return `wheel ${lo.toFixed(1)} to ${hi.toFixed(1)} m, slide ${t.toFixed(1)} s at up to ${top.toFixed(1)} m/s`;
}
/** Forty derbies: each one ends, with cars inside the arena, and no car always wins. */
export function derbyHasAWinner() {
  const won = new Map<number, number>(); let long = 0, short = 999; for (let k = 0; k < 40; k++) { const L = line(); let t = 0; while (winner(L) === -1 && t < LIMIT) { step(L, .025, null, rnd); t += .025; for (const c of L) { const [u, v] = local(c.x, c.z); ok(Number.isFinite(c.x + c.z + c.yaw + c.v), 'broken numbers'); ok(Math.hypot(u / ARENA.a, v / ARENA.b) < 1.12, `a car left the arena: ${u}, ${v}`); } } long = Math.max(long, t); short = Math.min(short, t); const w = winner(L); if (w >= 0) { won.set(w, (won.get(w) ?? 0) + 1); ok(placeOf(L, w) === 1, 'the winner is first'); } }
  ok(short > 12 && long < LIMIT, `derbies of ${short.toFixed(0)} to ${long.toFixed(0)} s`); ok(won.size >= 4 && Math.max(...won.values()) < 24, `winners ${[...won]}`); const L = line(); for (let i = 0; i < 40; i++) step(L, .025, { x: 0, y: 1 }, rnd); ok(L[0].v > 2, 'the player can drive'); ok(L.length === CARS && COUNT > 0, 'cars'); return `${short.toFixed(0)} to ${long.toFixed(0)} s, winners ${[...won].map(q => q.join(':')).join(' ')}`;
}
export function gamesAreFair() {
  const all = PINS.map(() => true); ok(knock(all, 0, 9).every(Boolean), 'a miss knocks nothing over'); ok(knock(all, 0, .5).filter(q => !q).length >= 4, 'a low hit in the middle'); ok(knock(all, 0, 2.5).filter(q => !q).length === 1, 'only the top one'); let u = all; for (const x of [0, -1, 1]) u = knock(u, x, .5); ok(!u.some(Boolean), 'three good balls clear the table');
  let ring = 0; for (let t = 0; t < 12; t += .01) { const m = meter(t); ok(m >= 0 && m <= 1, 'meter'); if (m >= RING) ring++; } ok(ring > 20 && ring < 160, `the bell can be rung ${ring} of 1200 moments`); ok(puck(1) === 1 && puck(.5) < .6, 'puck'); ok(new Set(CARD.map(c => c[0])).size === 5, 'card');
}
/** What stands there is whole and light enough, and all signs fit on their sheet. */
export function fairIsSoundAndNotTooHeavy() {
  const k = new Kit(), s = new Signs(), b = stalls(T, k, s, new Strings()), g = k.geo(), n = g.attributes.position.count / 3, P = g.attributes.position.array; ok(P.every(Number.isFinite) && b.every(q => q.every(Number.isFinite)), 'broken numbers'); ok(n < 330000, `${n} triangles`); const kinds: Kind[] = ['cow', 'calf', 'horse', 'pig', 'piglet', 'sheep', 'goat', 'alpaca', 'hen', 'rabbit']; let m = 0; for (const q of kinds) { const a = beast(q), c = a.body.attributes.position; let lo = 9, hi = -9; for (let i = 0; i < c.count; i++) { lo = Math.min(lo, c.getY(i)); hi = Math.max(hi, c.getY(i)); } ok(lo > -.08 && lo < .05, `${q} stands at ${lo}`); ok(a.at[1] > 0 && a.at[2] > 0, q); m += (c.count + a.head.attributes.position.count) / 3; }
  for (const [n] of [...HALLS, ...GATES, ...Array(16).fill(['spare'])]) s.add(n as string, '#000', 1, 1, [0, 0, 0], 0); // throws when the sheet is full
  ok(PENS.length >= 4 && seatFree(3) && !seatFree(0), 'pens and seats'); return `${Math.round(n)} triangles of stalls, ${Math.round(m)} for ten kinds of animals`;
}
/** The map draws the fence straight across the drives; each has an opening now, and the rest of the fence is still there. */
export function drivesHaveGates() {
  const p = [0, 0, 20, 0, 20, 30], cut = gates(p, [{ p: [10, -5, 10, 5], w: 6 }]); ok(cut.length === 2 && cut[0][2] < 6.5 && cut[1][0] > 13.5 && cut[1].length === 6, JSON.stringify(cut)); ok(JSON.stringify(gates(p, [])) === JSON.stringify([p]), 'a fence without a road stays');
  let n = 0; for (const c of [-29, -28, -27, -26]) for (const j of [-1, 0, 1]) { const f = `${D}${c}_${j}.json`; if (!fs.existsSync(f)) continue; const a = JSON.parse(fs.readFileSync(f, 'utf8')), b = JSON.parse(fs.readFileSync(f, 'utf8')); grounds(b, c, j); n += (b.w ?? []).length - (a.w ?? []).length; for (const w of b.w ?? []) ok(w.p.every(Number.isFinite) && w.p.length >= 4, 'broken fence'); } ok(n >= 4, `${n} gates`); return `${n} openings`;
}
