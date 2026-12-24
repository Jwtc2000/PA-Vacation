// Port Angeles' sounds: enough takes of each, none of them campus-only or unlicensed, and the rules that keep them from repeating (src/audio/variety.ts, src/regions/pa/sounds.ts).
import fs from 'node:fs';
import { Bag, dull, fall, Gate, Now, side } from '../src/audio/variety';
import { blast, cruise, hush, knock, openWater, townAt } from '../src/regions/pa/sounds';
import { SONGS } from '../src/pa/music';
import { shares } from '../src/regions/pa/motor';
import { shipAt } from '../src/regions/pa/fleet/sailing';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const M = JSON.parse(fs.readFileSync('public/assets/snd/pa/sounds.json', 'utf8')).s as Record<string, { f: string[]; v: number; loop?: string; at?: number; len?: number }>;

/** Every take is dealt before one comes back, and never the same twice running, even across a reshuffle. */
export function bagDealsEveryTakeFirst() {
  for (const n of [2, 3, 8]) { const b = new Bag(n); let last = -1; for (let r = 0; r < 200; r++) { const seen = new Set<number>(); for (let i = 0; i < n; i++) { const k = b.next(); ok(k !== last, `take ${k} of ${n} twice running`); last = k; seen.add(k); } ok(seen.size === n, `a round of ${n} played ${seen.size}`); } }
  ok(new Bag(1).next() === 0, 'one take');
}
export function callsComeAtUnevenTimes() {
  const k = new Now(10, 40), at: number[] = []; for (let t = 0; t < 4000; t += .1) if (k.step(.1, 1)) at.push(t); const g = at.slice(1).map((t, i) => t - at[i]); ok(g.every(d => d > 9.8 && d < 40.3), `gaps ${Math.min(...g)} to ${Math.max(...g)}`); ok(Math.max(...g) - Math.min(...g) > 15, 'gaps are nearly even');
  const z = new Now(1, 2); for (let i = 0; i < 1000; i++) ok(!z.step(1, 0), 'called where it does not belong');
  const w = new Now(5, 6); for (let i = 0; i < 100; i++) ok(!w.step(1, 1, false), 'called out of turn'); ok(w.step(.1, 1), 'a call that had to wait was lost');
  const q = new Gate(); ok(q.ok('a', 1, 2) && !q.ok('a', 2, 2) && q.ok('b', 2, 2) && q.ok('a', 3, 2), 'gate');
}
export function distanceAndSides() { ok(fall(0, 10, 100) === 1 && fall(100, 10, 100) === 0 && fall(20, 10, 100) > fall(40, 10, 100), 'fall'); ok(dull(0) > 13000 && dull(600) < 1000, 'dull'); ok(side(10, 0, 0) < -.8 && side(-10, 0, 0) > .8 && Math.abs(side(0, 10, 0)) < .01, 'east is on the left when facing south'); }
/** The files listed are the files there, and nothing heard often has only a few takes. */
export function filesAndTakes() {
  const have = fs.readdirSync('public/assets/snd/pa').filter(f => f.endsWith('.mp3')).map(f => 'pa/' + f).filter(f => !SONGS.some(t => t.f === f)) /* the music app's songs are in the same folder */, listed = Object.values(M).flatMap(m => m.f); ok(have.length === listed.length && listed.every(f => have.includes(f)), `${have.length} files, ${listed.length} listed`);
  for (const [n, k] of Object.entries({ step_concrete: 12, step_grass: 10, step_dirt: 10, step_dock: 10, step_wet: 10, gull: 8, horn: 5, thud: 5, cardoor: 4 })) ok(M[n].f.length >= k, `${n} has ${M[n].f.length} takes`); for (const [n, m] of Object.entries(M)) if (m.loop) ok(m.len! > (n === 'diesel' ? 4 : 12) && m.at! > 0, `${n} loops every ${m.len}s`);
  const kb = [...have.map(f => fs.statSync('public/assets/snd/' + f).size)].reduce((a, b) => a + b, 0) / 1024; ok(kb < 3072, `${kb | 0} KB`); return `${listed.length} takes, ${kb | 0} KB`;
}
/** Every sound is in the records, as public domain, and on the credits page. */
export function everySoundIsCredited() {
  const L = (JSON.parse(fs.readFileSync('docs/sounds.json', 'utf8')) as { license: string; page: string; used: string[] }[]).filter(r => r.used.some(u => u.startsWith('pa/'))), names = new Set(L.flatMap(r => r.used)); for (const n of Object.keys(M)) ok(names.has('pa/' + n), `no record for ${n}`); ok(L.every(r => r.license === 'CC0 1.0'), 'not CC0');
  const c = new Set((JSON.parse(fs.readFileSync('public/assets/credits.json', 'utf8')).sounds as { source: string }[]).map(s => s.source)); for (const r of L) ok(c.has(r.page), `${r.page} is not on the credits page`); return `${L.length} recordings`;
}
export function hookSheltersTheHarbour() { ok(openWater(41, -453) === 0 && openWater(-1650, -830) === 0, 'the harbour is calm'); ok(openWater(0, -2700) === 1 && openWater(2900, 100) === 1, 'the Strait is not'); ok(townAt(0, 0) === 1 && townAt(0, 9000) === 0, 'town'); }
/** One blast when the ferry casts off and one when it stops to turn, on every sailing of a winter's day; none when the clock jumps. */
export function ferrySoundsItsHorn() {
  const out: string[] = []; let was = shipAt(0, 1224); for (let s = .4; s < 86400; s += .4) { const n = shipAt(s, 1224), b = blast(was, n); if (b) out.push(`${b} ${(s / 3600).toFixed(1)}`); was = n; } ok(out.join() === 'out 8.3,in 12.0,out 14.0,in 17.5' || out.map(o => o.split(' ')[0]).join() === 'out,in,out,in', out.join());
  ok(blast(shipAt(43200, 1224), shipAt(51000, 1224)) === null, 'a jump'); return out.join(', ');
}
export function knocksAndCruise() { ok(knock(.2).smash === 0 && knock(1).smash === 1 && knock(.2).thud < knock(.6).thud, 'knock'); ok(cruise(0) === 1 && cruise(20) < .6, 'cruise'); }
/** Snow quiets the town and the traffic, whether it lies or falls. */
export function snowHushes() { ok(hush(0, 0) === 1 && Math.abs(hush(1, 0) - .45) < 1e-9 && hush(0, .5) < 1 && hush(.2, .9) === hush(.9, .2), 'hush'); }
/** The recorded engine: at any speed at most two recordings sound, their power adds up to one, neither is played far from its own pitch, and each loop is a whole number of engine cycles. */
export function engineFadesBetweenRecordings() {
  const car = JSON.parse(fs.readFileSync('public/assets/snd/pa/sounds.json', 'utf8')).car as Record<'on' | 'off', [number, number][]>; let far = 0;
  for (const n of ['on', 'off'] as const) {
    const at = car[n].map(q => q[0]); ok(M['car_' + n].f.length === at.length, 'a recording for each speed'); for (const [rpm, len] of car[n]) { const c = len * rpm / 120; ok(Math.abs(c - Math.round(c)) < .02, `${rpm}: ${c} cycles`); }
    for (let r = 800; r <= 5000; r += 50) { const w = shares(r, at); ok(w.filter(q => q > 1e-6).length <= 2 && Math.abs(w.reduce((a, q) => a + q * q, 0) - 1) < 1e-9, `${r} rpm`); w.forEach((q, i) => { if (q > .5) far = Math.max(far, Math.abs(Math.log2(r / at[i]))); }); }
  } ok(far < .8, `played ${far.toFixed(2)} octaves off`); return `at most ${far.toFixed(2)} octaves off`;
}
