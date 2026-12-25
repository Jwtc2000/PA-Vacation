// Port Angeles' sounds: enough takes of each, none of them campus-only or unlicensed, and the rules that keep them from repeating (src/audio/variety.ts, src/regions/pa/sounds.ts).
import fs from 'node:fs';
import { Bag, dull, fall, Gate, Now, side } from '../src/audio/variety';
import { blast, cruise, hush, kindOf, knock, turns, openWater, townAt } from '../src/regions/pa/sounds';
import { SONGS } from '../src/pa/music';
import { Auto, seek, stretches } from '../src/regions/pa/motor';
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
  const kb = [...have.map(f => fs.statSync('public/assets/snd/' + f).size)].reduce((a, b) => a + b, 0) / 1024; ok(kb < 3800, `${kb | 0} KB`); return `${listed.length} takes, ${kb | 0} KB`;
}
/** Every sound is in the records, as public domain, and on the credits page. */
export function everySoundIsCredited() {
  const L = (JSON.parse(fs.readFileSync('docs/sounds.json', 'utf8')) as { license: string; page: string; used: string[] }[]).filter(r => r.used.some(u => u.startsWith('pa/'))), names = new Set(L.flatMap(r => r.used)); for (const n of Object.keys(M)) ok(names.has('pa/' + n), `no record for ${n}`); ok(L.every(r => r.license === 'CC0 1.0' || r.license === 'CC BY 3.0'), 'a license we do not use');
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
/** Every engine has a recorded stretch for every speed the gearbox asks of it, played near its own pitch, and a steady engine does not keep coming back to the same place. */
export function enginesFindTheirPlace() {
  const all = JSON.parse(fs.readFileSync('public/assets/snd/pa/sounds.json', 'utf8')).car, out: string[] = []; ok(Object.keys(all).sort().join() === Object.keys(turns).sort().join(), 'an engine without a recording');
  for (const k of Object.keys(turns) as (keyof typeof turns)[]) {
    const S = stretches(all[k]); let far = 0; for (const q of S) { let odd = 0; for (let i = 1; i < q.t.length; i++) { const f = (q.t[Math.min(q.t.length - 1, i + 1)] - q.t[i - 1]) ; ok(q.t[i] > q.t[i - 1], 'time runs backwards'); if (f <= 0) odd++; } ok(!odd, `${k}: ${odd}`); ok(q.rpm.every((r, i) => !i || Math.abs(Math.log(r / q.rpm[i - 1])) < .12), `${k}: the count of firings slipped`); }
    for (let r = 800; r < 4200; r += 40) { const w = turns[k](r), { s, i } = seek(S, w); far = Math.max(far, Math.abs(Math.log2(w / S[s].rpm[i]))); } ok(far < .4, `${k}: ${far.toFixed(2)} octaves off`); out.push(`${k} ${far.toFixed(2)}`);
    for (const r of [800, 2200, 3400]) { const was: number[] = [], seen = new Set<number>(); for (let n = 0; n < 40; n++) { const { s, i } = seek(S, turns[k](r), was), t = S[s].t[i]; was.unshift(t); was.length = Math.min(5, was.length); seen.add(Math.round(t * 8)); } ok(seen.size > 2, `${k} at ${r} rpm comes from ${seen.size} places`); }
  } return `octaves off at most: ${out.join(', ')}`;
}
export function carsHaveTheirKind() { ok(kindOf('pickup', 5.4) === 'v8' && kindOf('car7', 4.4) === 'sport' && kindOf('wagon', 4.8) === 'old' && kindOf('car2', 4.6) === 'car' && kindOf('logtruck', 18) === 'truck' && kindOf('schoolbus', 10) === 'truck' && kindOf('foodtruck', 5) === 'truck', 'kinds'); }
/** Flat out it changes up late, gently early; at 60 mph it turns about 2000 rpm; stopped it idles in first. */
export function gearboxDrivesLikePeople() {
  const go = (a: number, th: number, to: number) => { const b = new Auto(); let v = 0, top = 0, n = 0; for (let i = 0; i < 60 * 60; i++) { v = Math.min(to, v + a / 60); const g = b.gear; b.step(v, v < to ? th : .15, 1 / 60); top = Math.max(top, b.rpm); n += Math.abs(b.gear - g); } return { b, top, n }; };
  const hard = go(6, 1, 36), soft = go(2, .3, 26.8); ok(hard.top > 3400 && hard.top < 4600, `flat out to ${hard.top}`); ok(soft.top < 3100, `gently to ${soft.top}`); ok(soft.b.rpm > 1500 && soft.b.rpm < 2300, `60 mph at ${soft.b.rpm}`); ok(hard.n <= 5 && soft.n <= 5, `hunting: ${hard.n}, ${soft.n} changes`);
  for (let i = 0; i < 600; i++) soft.b.step(0, 0, 1 / 60); ok(soft.b.gear === 0 && Math.abs(soft.b.rpm - 800) < 30, `idle ${soft.b.rpm}`); return `${Math.round(hard.top)} flat out, ${Math.round(soft.top)} gently`;
}
/** The menus, the phone and the rewards sound like this game: every sound the interface asks for is ours, files and list agree, and the clips are public domain and credited. */
export function theInterfaceIsOurs() {
  const O = JSON.parse(fs.readFileSync('public/assets/snd/ours/sounds.json', 'utf8')).s as Record<string, { f: string[]; v: number }>, theirs = JSON.parse(fs.readFileSync('public/assets/snd/sounds.json', 'utf8')).s as Record<string, unknown>, have = fs.readdirSync('public/assets/snd/ours').filter(f => f.endsWith('.mp3')).map(f => 'ours/' + f), listed = Object.values(O).flatMap(m => m.f);
  ok(have.length === listed.length && listed.every(f => have.includes(f)), `${have.length} files, ${listed.length} listed`); const left = Object.keys(theirs).filter(n => /^(ui|voice)_|^roy_(note|ping|buzz|pop|fanfare)$/.test(n) && !O[n]); ok(!left.length, `still the original's: ${left}`);
  for (const [n, least] of Object.entries({ ui_click: 4, ui_type: 5, ui_found: 2, voice_m: 5, voice_f: 5 })) ok(O[n].f.length >= least, `${n} has ${O[n].f.length} takes`); // what is heard most must not be one file over and over
  const L = (JSON.parse(fs.readFileSync('docs/sounds.json', 'utf8')) as { license: string; page: string; used: string[] }[]).filter(r => r.used.some(u => u.startsWith('ours/'))), c = new Set((JSON.parse(fs.readFileSync('public/assets/credits.json', 'utf8')).sounds as { source: string }[]).map(s => s.source)); ok(L.length > 9 && L.every(r => r.license === 'CC0 1.0' && c.has(r.page)), 'a clip without a credit');
  const kb = have.reduce((a, f) => a + fs.statSync('public/assets/snd/' + f).size, 0) / 1024; ok(kb < 3000, `${kb | 0} KB`); return `${listed.length} takes, ${kb | 0} KB`;
}
/** The build drops the original's recordings (vite.config.ts), so whatever the town still asks for has to be in our two lists or among the few that stay. */
export function theWorldIsOurs() {
  const O = JSON.parse(fs.readFileSync('public/assets/snd/ours/sounds.json', 'utf8')).s as Record<string, { f: string[]; loop?: string; at?: number; len?: number }>, stay = [...fs.readFileSync('vite.config.ts', 'utf8').match(/!\[('step_snow'[^\]]*)\]/)![1].matchAll(/'(\w+)'/g)].map(m => m[1]);
  for (const n of ['step_floor', 'step_snow', 'step_concrete', 'land', 'door', 'crash', 'bikebell', 'crow', 'gull', 'horn', 'roll_board', 'roll_bike', 'roll_scooter', 'skid', 'cloth', 'body_fall', 'punch', 'impact_heavy', 'dog_bark', 'dog_whine', 'dog_pant', 'dog_sniff', 'dog_howl', 'chess_place', 'chess_knock', 'chess_fall', 'chess_setup', 'heartbeat', 'drone', 'crowd_ooh', 'crowd_cheer', 'hero_whoosh', 'rage_boom', 'roy_firework', 'roy_honk', 'catch', 'gulp', 'pour', 'spray', 'plunge', 'rain', 'wind', 'crowd', 'night', 'birds']) ok(!!(O[n] ?? M[n]) || stay.includes(n), `nobody makes the sound of ${n}`);
  for (const [n, k] of Object.entries({ step_floor: 8, body_fall: 4, dog_bark: 4, crow: 5, chess_place: 8 })) ok(O[n].f.length >= k, `${n} has ${O[n].f.length} takes`); for (const [n, q] of Object.entries(O)) if (q.loop) ok(q.at! > 0 && q.len! >= 1, `${n} has no loop points`); return `${Object.keys(O).length} sounds, ${stay.length} stay`;
}
