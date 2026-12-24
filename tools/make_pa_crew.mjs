// Writes server/pa_town.json: the checkpoints of Port Angeles's races and the houses that order pizza, for races and jobs that players do together (server/crew.js).
// Run from the repository root after the roads change: node tools/make_pa_crew.mjs. tests/pa_races.test.ts and pa_work.test.ts say when it is out of date.
import fs from 'node:fs'; import { createServer } from 'vite';
const s = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } }), r2 = v => Math.round(v * 10) / 10;
const { NAV, roads } = await s.ssrLoadModule('/tests/pa_ground.ts'), { Router } = await s.ssrLoadModule('/src/game/route.ts'), { RACES, checkpoints, route } = await s.ssrLoadModule('/src/regions/pa/races.ts'), { house, quiet } = await s.ssrLoadModule('/src/regions/pa/work.ts'), { JOBS } = await s.ssrLoadModule('/server/gigs.js');
const R = new Router(roads()), courses = Object.fromEntries(RACES.map(r => [r.id, checkpoints(route(r, (a, b, c, d, o) => R.find(a, b, c, d, o))).map(p => p.map(r2))]));
const houses = quiet(JOBS.pizza.at, 250, 900, NAV.car.e).map(e => { const h = house(e); return [r2(h.x), r2(h.z), r2(h.who[0]), r2(h.who[1]), e.n]; }); await s.close();
fs.writeFileSync('server/pa_town.json', `{\n"courses": {\n${Object.entries(courses).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n')}\n},\n"houses": [\n${houses.map(h => JSON.stringify(h)).join(',\n')}\n]\n}\n`);
console.log(Object.entries(courses).map(([k, v]) => `${k} ${v.length}`).join(', '), houses.length, 'houses');
