// The game's own name, colours and brands: no trace of the original's name or logo in them, and nothing changed on the campus.
import fs from 'fs';
import { recolor } from '../src/pa/recolor';
import { C, SWAP } from '../src/pa/palette';
import { EMBLEMS, FACES, FEED_PA, OURS, SHOPS } from '../src/pa/brands';
import { FULL, SMALL, line, mark } from '../src/pa/logo';
import { FOOTER, HEADING, MADE, NAME } from '../src/pa/brand';
import { SONGS } from '../src/pa/music';
import { signsNear } from '../src/pa/signs';
import { swap } from '../src/pa/tint';
import type { Poi } from '../src/world/types';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const read = (f: string) => fs.readFileSync(f, 'utf8'), CSS = read('src/ui/style.css'), THEME = read('src/pa/theme.css');
const lum = (c: string) => { const f = (i: number) => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(1) + .7152 * f(3) + .0722 * f(5); };
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

/** One name everywhere, the original credited, and its name nowhere in ours. */
export function oneName() {
  for (const f of ['index.html', 'public/assets/pa/site.webmanifest', 'public/privacy.html', 'README.md']) ok(read(f).includes(NAME), `${f} has another name`);
  ok(HEADING.replace(/<svg.*<\/svg>/s, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() === 'Strait Up Port Angeles', HEADING); ok(/UW Simulator by Ryan Panda/.test(FOOTER) && /Ryan Panda.*Arya Gummadi.*m00grin/.test(MADE), 'the original is not credited'); ok(!/uw|simulator/i.test(NAME), NAME);
}
/** On the campus the stylesheet's variables hold what was written there before, and no old colour is left outside them. */
export function campusKeepsItsColours() {
  const out = recolor(CSS), root = (k: string) => CSS.match(new RegExp(`--${k}:(#[\\da-f]{6})`))![1];
  ok(root('purple') === '#4b2e83' && root('gold') === '#e8c547' && root('ink') === '#1b1133' && root('ink2') === '#2b1d4d' && root('lav') === '#c9b8f2' && root('paper') === '#f4f2ee' && root('paper2') === '#e9e4d8' && root('rule') === '#cfc6ad', 'upstream changed a colour: update recolor.ts');
  ok(out.includes(CSS.match(/:root\{[^}]*\}/)![0]), 'the variables themselves were rewritten'); const rest = out.replace(/--[\w-]+:[^;}]+/g, ''); ok(!/#4b2e83|#e8c547|27,17,51|"Bricolage/i.test(rest), rest.match(/.{40}(#4b2e83|#e8c547|27,17,51|"Bricolage).{20}/i)?.[0] ?? '');
  ok(recolor('a{color:#4b2e83f0;b:rgba(27,17,51,.82);c:#123456}') === 'a{color:color-mix(in srgb,var(--purple) 94.1%,transparent);b:color-mix(in srgb,var(--ink) 82%,transparent);c:#123456}', recolor('a{color:#4b2e83f0;b:rgba(27,17,51,.82);c:#123456}'));
}
/** The stylesheet and palette.ts agree, and what is read can be read. */
export function coloursAgree() {
  const v = (k: string) => THEME.match(new RegExp(`--${k}:(#[\\da-f]{6})`))![1]; for (const [k, c] of [['ink', C.ink], ['ink2', C.ink2], ['purple', C.sea], ['lav', C.fog], ['gold', C.sockeye], ['paper', C.snow], ['paper2', C.drift], ['rule', C.rule], ['brick', C.beacon], ['ok', C.firDark]]) ok(v(k) === c, `--${k} is ${v(k)}, palette.ts says ${c}`);
  for (const [a, b, n] of [[C.ink, C.snow, 'text'], [C.snow, C.sea, 'buttons'], [C.sockeye, C.ink, 'sockeye on ink'], [C.beacon, C.snow, 'beacon on snow'], [C.fog, C.ink, 'fog'], ['#ffffff', C.beacon, 'delete']]) ok(contrast(a, b) >= 4.5, `${n}: ${contrast(a, b).toFixed(1)}`);
  ok(swap('#E8C547 "Bricolage Grotesque Variable"') === `${C.sockeye} "National Park Variable"`, 'swap'); ok(Object.values(SWAP).every(c => !(c in SWAP)), 'a colour is swapped twice');
}
/** Every line of the mark is drawn in one stroke, and they don't cross. */
export function markIsWhole() { ok(mark().includes('<svg'), 'no mark'); for (const s of [FULL, SMALL]) { const Y = Array.from({ length: s.lines }, (_, i) => line(i, s, -4, 104)).map(d => { ok(d.split('M').length === 2, 'a broken line'); return d.match(/-?[\d.]+ (-?[\d.]+)/g)!.map(p => +p.split(' ')[1]); }); for (let i = 1; i < Y.length; i++) ok(Y[i].every((y, k) => y < Y[i - 1][k]), `lines ${i - 1} and ${i} cross`); } }
/** Each brand is a real sign on the map with a kind of business to match its picture, is not used twice, can be read, and names nobody real that we know of. */
export function shopsAreOnTheMap() {
  const P = JSON.parse(read('public/data-pa/pois.json')) as Poi[], N = new Set(P.map(p => p.n)), S = Object.entries(SHOPS), out = S.map(([, s]) => s.n);
  for (const [k, s] of S) { ok(N.has(k), `no sign says ${k}`); ok(s.n.length <= 24, `${s.n} is too long for a sign`); ok(s.f in FACES && s.e in EMBLEMS, k); ok(contrast('#ffffff', s.c) >= 4, `${s.n}: ${contrast('#ffffff', s.c).toFixed(1)}`); ok(!N.has(s.n), `${s.n} is already a shop`); }
  ok(new Set(out).size === out.length, 'two shops share a name'); ok(!/hook (&|and) line|next door|kokopelli|swain|barhop|dawg|husky|starbucks/i.test([...out, ...Object.values(OURS), ...FEED_PA.flat()].join('|')), 'a real or campus name'); return `${S.length} shops`;
}
/** Every shop sign in town reaches the square of the map that holds its building. */
export function everySignFindsItsWall() {
  const D = 'public/data-pa/', P = JSON.parse(read(D + 'pois.json')) as Poi[], at = new Map<number, string>(); for (const f of fs.readdirSync(D + 'c')) for (const b of JSON.parse(read(D + 'c/' + f)).b ?? []) at.set(b.i, f.replace('.json', ''));
  const all = new Map<string, Poi[]>(); for (const p of P) { const k = Math.floor((p.x - p.nx) / 128) + '_' + Math.floor((p.z - p.nz) / 128); (all.get(k) ?? all.set(k, []).get(k)!).push(p); }
  let was = 0, now = 0; for (const p of P) { const k = at.get(p.b)!, [x, z] = k.split('_').map(Number); if (!signsNear(all, x, z, k, false).includes(p)) was++; if (!signsNear(all, x, z, k, true).includes(p)) now++; } ok(now === 0, `${now} signs are never drawn`); return `${was} signs were never drawn before`;
}
/** Every song has its file and its author and license in all three records, under a license that lets a game use it. */
export function songsAreCredited() {
  const snd = JSON.parse(read('docs/sounds.json')) as { file: string; author: string; license: string; used: string[] }[], docs = JSON.parse(read('docs/assets.json')) as { id: string; use: string; license: string; authors: string[] }[], shown = (Object.values(JSON.parse(read('public/assets/credits.json'))) as unknown[]).flat() as { id?: string; authors?: string[]; license: string }[];
  for (const s of SONGS) { ok(fs.statSync('public/assets/snd/' + s.f).size > 1e5, s.f); const L = [snd.find(d => d.file === s.n && d.used.includes('music') && d.author.startsWith(s.a))?.license, docs.find(d => d.id === s.n && d.use === 'sound music' && d.authors[0].startsWith(s.a))?.license, shown.find(d => d.id === s.n && d.authors?.[0].startsWith(s.a))?.license]; ok(!!L[0] && L[0] === L[1] && L[1] === L[2] && /^CC (0|BY \d\.\d)/.test(L[0]), `${s.n}: ${L.join(', ')}`); }
  ok(new Set(SONGS.map(s => s.f)).size === SONGS.length, 'a song is listed twice'); return `${SONGS.length} songs, ${new Set(SONGS.map(s => s.g)).size} kinds`;
}
