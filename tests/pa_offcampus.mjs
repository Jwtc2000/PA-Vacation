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
  const [{ ACTIONS, DEFAULT_KEYS }, { SPOTS }, { GROUNDS, ring }, { PLACES }] = await Promise.all(['/src/core/input.ts', '/src/chess/cast.ts', '/src/regions/games.ts', '/src/regions/pa/chess/tables.ts'].map(L));
  ok(!['race', 'mission', 'pals'].some(a => Object.keys(ACTIONS).includes(a)) && DEFAULT_KEYS.sense && !Object.values(ACTIONS).some(t => /husky|UW/i.test(t)), `keys: ${Object.values(ACTIONS)}`);
  ok(SPOTS.length === PLACES.length * 2 && SPOTS.every(q => PLACES.some(p => p.at.some(a => a.x === q.x && a.z === q.z))) && ring({ x: 0, z: 0 }) === GROUNDS.pa.ring, 'chess tables or mog ring still on the campus');
  ok(!DUCKS.length && !PHOTO_SPOTS.length && !Object.keys(CAST).length, 'campus ducks, photo spots or cast left');
  ok(!('jobs' in APPS) && !('ss' in APPS) && 'uber' in APPS, 'the Gigs app should go and the car service stay');
  const L0 = []; for (const C of [Jobs, Races, Gubby, Foot]) C.prototype.prompts(L0); ok(!L0.length && Races.prototype.toggle() === undefined, 'campus prompts offered');
  ok(Gubby.prototype.marks().length === 0 && Foot.prototype.mapMarks().length === 0 && await Jobs.prototype.init() === undefined, 'campus map marks or set-up left');
  const heard = [], snd = Object.create(Sound.prototype); snd.smp = k => heard.push(k); snd.bus = {}; snd.ui('bell'); snd.ui('click'); ok(heard.join() === 'ui_click', `heard ${heard}`);
  // race items, the pet stall and Husk and Bob make nothing (each would reach for the page or the world here); a pet of the player's own still follows them
  const [{ Kart }, { Pets }, { Pals }, { G }] = await Promise.all(['/src/game/kart.ts', '/src/game/pets.ts', '/src/pals/pals.ts', '/src/core/ctx.ts'].map(L));
  ok(await Kart.prototype.init() === undefined && await Pets.prototype.stall() === undefined && await Pals.prototype.init() === undefined, 'race items, pet stall or Husk and Bob set up');
  G.player = { p: { x: -577.4, z: -394.5 } }; const L1 = []; Pets.prototype.prompts.call({ show: {} }, L1); ok(!L1.length, `pet stall offered: ${L1.map(q => q.label)}`); ok(typeof Pets.prototype.out === 'function' && Pets.prototype.init.toString().includes('stall'), 'the pet itself was switched off');
  // cars are sold at Port Angeles's own lot, at its office door; no Husky mascot suit in the shop, no level-up notes for campus jobs, errands or trials
  const [{ SHOP, UNLOCKS, unlocksAt }, LOTMOD] = await Promise.all(['/src/game/econ.data.ts', '/src/regions/pa/dealer.ts'].map(L)), { LOT } = LOTMOD;
  const L2 = []; G.player = { p: LOT.desk }; Errands.prototype.prompts(L2); G.player = { p: LOT.sign }; Errands.prototype.prompts(L2);
  ok(L2.map(q => q.label).join() === 'Strait Deal Auto: buy a car', `dealer prompts: ${L2.map(q => q.label)}`);
  ok(!SHOP.some(i => i.id === 'suit-husky') && SHOP.some(i => i.id === 'pet-corgi') && !UNLOCKS.length && !unlocksAt(9).some(n => /husky/i.test(n)), `shop or unlocks: ${unlocksAt(9)}`);
  // every other campus system campus.ts switches off: set-up resolves to nothing, prompts offer nothing, map marks are empty, per-frame work does nothing
  const mods = { '/src/mission/secret.ts': ['Secret', 'init', 'prompts'], '/src/game/trials.ts': ['Trials', 'init'], '/src/game/neighbors.ts': ['Neighbors', 'init', 'prompts'], 
    '/src/mog/mog.ts': ['Mog', 'place'], '/src/npc/geese.ts': ['Geese', 'init'], '/src/game/thieves.ts': ['Thieves', 'init', 'update', 'prompts'], '/src/hero/ss.ts': ['SS', 'init', 'call', 'prompts', 'update'], '/src/chess/rage.ts': ['Rage', 'prep', 'play'], '/src/game/pizza.ts': ['PizzaRun', 'init', 'prompts', 'marks'],
    '/src/game/barber.ts': ['Barber', 'init'], '/src/titan/tumbling.ts': ['Tumbling', 'init', 'prompts'], '/src/mission/rainier.ts': ['Rainier', 'init', 'prompts', 'marks'], '/src/mission/wsu.ts': ['Wsu', 'update', 'late', 'prompts', 'marks'], '/src/mission/costco.ts': ['Costco', 'init', 'update', 'prompts', 'marks'], '/src/mission/pilchuck/hike.ts': ['Pilchuck', 'init', 'update', 'late', 'prompts', 'marks'], '/src/mission/ode.ts': ['StudySpot', 'init', 'update', 'prompts', 'indoors', 'marks'], '/src/world/odegaard/ode.ts': ['Ode', 'update', 'late'], '/src/world/mccarty/mccarty.ts': ['MccartyHall', 'update', 'late'], '/src/world/loop/loop.ts': ['Loop', 'update', 'late'], '/src/undead/undead.ts': ['Undead', 'init', 'prompts'], '/src/ragdoll/slip.ts': ['Slip', 'update'] };
  for (const [p, [name, ...fns]] of Object.entries(mods)) { const C = (await L(p))[name]; for (const f of fns) { const L3 = [], r = await C.prototype[f].call({}, L3, 0); ok(L3.length === 0 && (/marks/i.test(f) ? Array.isArray(r) && !r.length : r === undefined), `${name}.${f} still works in Port Angeles`); } }
  ok(Errands.prototype.init === LOTMOD.carLot && Errands.prototype.prompts === LOTMOD.carPrompts, 'the errands are not the car lot');
  const [{ Barber }, S] = await Promise.all(['/src/game/barber.ts', '/src/regions/pa/stores/stores.ts'].map(L)), L4 = []; Barber.prototype.prompts(L4); ok(Barber.prototype.prompts === S.storePrompts && Barber.prototype.marks === S.storeMarks && Barber.prototype.light === S.updateStores && !L4.length && !S.storeMarks().length, 'the walk-in stores are not in the barber\'s place, or offer something before the map is read');
  // the campus events make way for the town's own things to do, and the town's own Gigs and Postcards apps the campus Gigs app's
  const [{ Extras }, { town, townMarks }] = await Promise.all(['/src/game/extras.ts', '/src/regions/pa/town.ts'].map(L)); ok(['init', 'prompts', 'update'].every(k => Extras.prototype[k] === town[k]), 'the campus events are still on'); ok('cards' in APPS && 'gigs' in APPS, 'no Postcards or Gigs app'); ok((await L('/src/game/trials.ts')).Trials.prototype.prompts === town.prompts, 'nothing on offer from the driver’s seat');
  ok(st.newState('Ana', { shape: 'f0' }).slot === 'region:pa' && st.migrate({ name: 'Ana', look: { shape: 'f0' } }).slot === 'region:pa', 'Port Angeles saves into the campus slot');
} catch (e) { bad++; console.log('FAIL  pa_offcampus', e.message); }
await s.close(); if (!bad) console.log('ok    pa_offcampus'); process.exit(bad ? 1 : 0);
