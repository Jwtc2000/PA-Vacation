// The game has no UW campus and nothing to do there. Its words are changed at build time (src/pa/reword.ts), so upstream's files stay as they are.
import { CAMPUS } from '../src/pa/models';
import fs from 'node:fs';
import { REWORDS, reword } from '../src/pa/reword';
import { REGIONS, pageRegion } from '../src/core/region';
import { GROUNDS, moveTables } from '../src/regions/games';
import { ROW, HIDE_UW } from '../src/pa/brand';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const UW_WORDS = /\bUW\b|Dawgs|Husky|Suzzallo|Red Square|Kane Hall|\bQuad\b|Lake Washington|campus|professor|midterm|lecture|uwsimulator/i;

/** No address opens the campus. */
export function noAddressOpensTheCampus() { ok(!REGIONS.some(r => r.id === 'uw'), 'the campus is a map of the game'); for (const q of ['', '?region=uw', '?region=UW', '?region=uw&x=1', '?x', '?region=']) ok(pageRegion(q).id === 'edmonds', q); }
/** Every line to change is still in upstream's file, and what replaces it has no campus in it. */
export function campusWordsAreReplaced() { for (const [f, L] of Object.entries(REWORDS)) { const s = reword(f, fs.readFileSync(f, 'utf8')); for (const [was, now] of L) { ok(!s.includes(was), `${f}: ${was}`); ok(s.includes(now) && !UW_WORDS.test(now), `${f}: ${now}`); } } }
/** A line upstream has changed stops the build and is named. */
export function aLostLineIsNoticed() { let m = ''; try { reword('src/ui/social.ts', 'nothing'); } catch (e) { m = String(e); } ok(m.includes('Looking for campuses'), m); }
/** Two players' chess and mog battles are at a place on each map, not at the campus's coordinates. */
export function gamesHaveAPlaceOnEachMap() { for (const r of REGIONS) { const g = GROUNDS[r.id]; ok(!!g, r.id); const L = [{ x: -131.5, z: 76.5 }, { x: -143.5, z: 90 }]; moveTables(r.id, L); for (const s of L) ok(Math.hypot(s.x - g.chess.x, s.z - g.chess.z) < 8, `${r.id} ${s.x},${s.z}`); } }
/** What the build leaves out exists, so that a renamed file is noticed, and is nothing the game loads as it starts. */
export function campusModelsStayOut() { for (const f of CAMPUS) ok(fs.existsSync('public/assets/' + f), f); const start = (fs.readFileSync('src/game/game.ts', 'utf8') + fs.readFileSync('src/world/world.ts', 'utf8') + fs.readFileSync('src/world/trees.ts', 'utf8') + fs.readFileSync('src/npc/mass.ts', 'utf8')).replace(/if \(DUCKS\.length\).*/, '' /* only the campus hides ducks */); for (const f of CAMPUS) ok(!new RegExp(`load(Model|Baked)\\('(x/)?${f.replace(/.*\/|\.\w+$/g, '')}'`).test(start), `${f} is loaded at the start`); return `${CAMPUS.length} left out`; }
