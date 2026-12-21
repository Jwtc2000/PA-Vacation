// Port Angeles with the campus-only systems switched off (src/regions/campus.ts). Its own process, since the region is read from the page address once.
// Run by pa_region.test.ts; on its own: node tests/pa_offcampus.mjs
import { createServer } from 'vite';
globalThis.location = { search: '?region=pa', href: 'http://localhost/' };
const s = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } }), L = p => s.ssrLoadModule(p); let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('FAIL  pa_offcampus', m); } };
try {
  const [{ REGION }, { offCampus }, { STOPS }, { DUCKS, PHOTO_SPOTS, CAST }, { APPS }, { Jobs }, { Errands }, { Races }, { Gubby }, { Foot }, { Sound }, st] = await Promise.all(['/src/core/region.ts', '/src/regions/campus.ts', '/src/game/game.ts', '/src/game/data.ts', '/src/ui/phone.ts', '/src/game/jobs.ts', '/src/mission/errands.ts', '/src/game/race.ts', '/src/mission/gubby.ts', '/src/game/foot.ts', '/src/audio/sound.ts', '/src/core/state.ts'].map(L));
  ok(REGION.id === 'pa', `region ${REGION.id}`); offCampus();
  ok(STOPS.map(q => q.n).join() === REGION.stops.map(q => q.n).join() && STOPS[0].n === 'Gateway Transit Center', `car service stops: ${STOPS.map(q => q.n)}`);
  ok(!DUCKS.length && !PHOTO_SPOTS.length && !Object.keys(CAST).length, 'campus ducks, photo spots or cast left');
  ok(!('jobs' in APPS) && 'uber' in APPS, 'the Gigs app should go and the car service stay');
  const L0 = []; for (const C of [Jobs, Errands, Races, Gubby, Foot]) C.prototype.prompts(L0); ok(!L0.length && Races.prototype.toggle() === undefined, 'campus prompts offered');
  ok(Gubby.prototype.marks().length === 0 && Foot.prototype.mapMarks().length === 0 && await Jobs.prototype.init() === undefined, 'campus map marks or set-up left');
  const heard = [], snd = Object.create(Sound.prototype); snd.smp = k => heard.push(k); snd.bus = {}; snd.ui('bell'); snd.ui('click'); ok(heard.join() === 'ui_click', `heard ${heard}`);
  ok(st.newState('Ana', { shape: 'f0' }).slot === 'region:pa' && st.migrate({ name: 'Ana', look: { shape: 'f0' } }).slot === 'region:pa', 'Port Angeles saves into the campus slot');
} catch (e) { bad++; console.log('FAIL  pa_offcampus', e.message); }
await s.close(); if (!bad) console.log('ok    pa_offcampus'); process.exit(bad ? 1 : 0);
