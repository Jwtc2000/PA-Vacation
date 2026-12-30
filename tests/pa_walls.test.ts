// The real wall colours of Port Angeles buildings, read from street photos (tools/pa/read_walls.py, tools/pa/wall_colors.py).
import fs from 'fs';
import type { ChunkData } from '../src/world/types';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/c/', B = fs.readdirSync(D).flatMap(f => (JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData).b ?? []), W = JSON.parse(fs.readFileSync('tools/regions/pa-walls.json', 'utf8')) as Record<string, string>;
const OWN = ['brick', 'brickmod', 'stone', 'canopy', 'firehall'];

/** Every building that a photo shows wears the colour read from it. */
export function photoColoursAreOnTheMap() { const s = B.filter(b => W[b.i] && !OWN.includes(b.s) && !b.mo && !b.fa /* walls measured on photos */ && !(b.s === 'house' && b.mt) /* brick houses have the colour of their brick */), off = s.filter(b => b.c !== W[b.i]); ok(s.length > 2500 && !off.length, `${s.length} buildings, ${off.length} in another colour, such as ${off[0]?.i}`); return `${s.length} buildings`; }
/** They are paint: none is black, none is glaring, and the town has more than one. */
export function coloursArePaint() {
  const L = Object.entries(W).map(([i, h]) => { ok(/^#[0-9a-f]{6}$/.test(h), `${i}: ${h}`); return [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)); }), odd = L.filter(c => Math.max(...c) < 50 || Math.max(...c) - Math.min(...c) > 190); ok(odd.length < L.length * .005, `${odd.length} odd ones, such as ${odd[0]}`);
  const grey = L.filter(c => Math.max(...c) - Math.min(...c) < 26).length / L.length; ok(grey > .3 && grey < .85, `${Math.round(grey * 100)}% white or grey`); return `${Math.round(grey * 100)}% white or grey`;
}
/** The photos are credited where the game shows its credits. */
export function photosAreCredited() { for (const f of ['NOTICE.md', 'docs/assets.json', 'public/assets/credits.json']) { const s = fs.readFileSync(f, 'utf8'); ok(s.includes('mapillary.com') && s.includes('CC BY-SA 4.0'), f); } }
/** Mapillary's terms (section 11) ask for its logo with a link home: on the full map and on the credits page. */
export function mapillaryLogoIsShown() { const r = (f: string) => fs.readFileSync(f, 'utf8'), s = r('src/pa/mapcredit.ts'); ok(r('public/assets/pa/mapillary.svg').startsWith('<svg'), 'no logo'); ok(s.includes("'https://www.mapillary.com/'") && s.includes("'assets/pa/mapillary.svg'"), 'no link or logo'); ok(r('src/ui/map.ts').includes("onMap(h('div', 'credit'"), 'not on the map'); ok(r('src/ui/menu.ts').includes('rows.push(...creditRow())'), 'not on the credits page'); }
