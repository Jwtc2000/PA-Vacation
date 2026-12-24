// What each Port Angeles building is (tools/pa/land_use.py): every building has a type, and its looks agree with it.
import fs from 'fs';
import type { ChunkData, Poi } from '../src/world/types';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/', J = (f: string) => JSON.parse(fs.readFileSync(D + f, 'utf8')), B = new Map(fs.readdirSync(D + 'c').flatMap(f => (J('c/' + f) as ChunkData).b ?? []).map(b => [b.i, b])), U = J('uses.json') as Record<string, number[]>, S = J('pois.json') as Poi[];

/** No building is left without a type, and no type names a building that is gone. */
export function everyBuildingHasAType() { const I = new Set(Object.values(U).flat()), none = [...B.keys()].filter(i => !I.has(i)), lost = [...I].filter(i => !B.has(i)); ok(!none.length && !lost.length, `${none.length} without a type, ${lost.length} gone: run tools/pa/land_use.py`); return `${Object.keys(U).length} types`; }
/** Homes look like homes: none is drawn as a shop, and none carries a shop sign. */
export function homesAreNotShops() { const H = new Set(U.home), odd = [...H].filter(i => ['workshop', 'industrial', 'canopy'].includes(B.get(i)!.s)), signs = S.filter(p => H.has(p.b)); ok(!odd.length, `homes that look like works: ${odd.slice(0, 5)}`); ok(!signs.length, `signs on homes: ${signs.slice(0, 5).map(p => p.n)}`); return `${H.size} homes`; }
/** The town has the trades it has: food, nails, hair, schools, churches and motels are all told apart. */
export function tradesAreToldApart() { for (const t of ['pizza', 'nails', 'salon', 'dental', 'church', 'school', 'motel', 'apartments', 'duplex', 'garage', 'mobile home', 'fuel station', 'fire station']) ok(!!U[t]?.length, `no ${t}`); }
