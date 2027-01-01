/** Models of our own that take the place of the original's. The files are in public/assets/models/x/ours/, drawn by tools/pa/cars/fleet.py. The build leaves the original's versions out (vite.config.ts). */
export const OWN = ['sedan', 'sedan2', 'wagon', 'pickup', 'hatch', 'hatch2', 'van', 'compact', 'boxtruck', 'ambulance', 'police', 'bus', 'foodtruck', 'pizzatruck', 'taxi', 'rentaltruck', ...Array.from({ length: 10 }, (_, i) => 'car' + i)];
/** The bicycle, the skateboard and the kick scooter: tools/pa/cars/rides.py. */
export const RIDES = ['bikeA', 'board', 'scooter'];
/** The campus's secret car cannot be won here. Its place in the lists other players' games count by is kept by our roadster. */
const own = new Set([...OWN, ...RIDES, 'uwfm']);
/** Where a baked model's file is, below assets/models/x/. */
export const baked = (n: string, uw: boolean) => isOwn(n, uw) ? 'ours/' + (n === 'uwfm' ? 'car7' : n) : n;
export const isOwn = (n: string, uw: boolean) => !uw && own.has(n);
/** Lamps after dark. The original finds them by where they are on the car; on ours they are the glassy parts with a tenth of metal (tools/pa/cars/kit.py), and shine in their own colour. Lamps for backing up stay dark. */
export const GLOW = 'float lz=step(.1,vB.y)*step(vB.y,.2)*step(.05,vB.z)*step(vB.z,.2)*(1.-vB.x)*(vL.z>0.?1.:step(diffuseColor.g*2.,diffuseColor.r));totalEmissiveRadiance+=lz*uNight*diffuseColor.rgb*(vL.z>0.?5.5:4.5);';
/** What our vehicles are called, where the original's name no longer fits. */
export const CALLED: Record<string, string> = { sedan: 'family sedan', wagon: 'square old wagon', car5: 'pickup with a canopy', car6: 'patched-up sedan', car7: 'roadster', car9: 'wagon with a roof box', pizzatruck: 'salmon taco truck', taxi: 'taxi', rentaltruck: 'Shoestring rental truck' };
/** Every one of ours but these comes in any colour. */
const FIXED = ['ambulance', 'police', 'bus', 'foodtruck', 'pizzatruck', 'taxi', 'rentaltruck'];
export const OWN_PAINT = OWN.filter(n => !FIXED.includes(n));
/** What only the campus shows, and the build leaves out: its statues, Seattle's tower, the jet with the university's name on it, the giants and the flying hero of its missions, and baked props that nothing asks for. Below public/assets/. */
export const CAMPUS = [...['bin', 'recycle', 'hoop', 'pc', 'shelf', 'scope', 'pigeon', 'gull', 'crow', 'dog', 'washington', 'needle', 'jet'].map(n => `models/x/${n}.glb`), ...['fig_bust', 'fig_girl', 'fig_man', 'gw'].map(n => `models/${n}.glb`),
  ...['goose', 'chess_pieces', 'chess_set', 'rubber_duck_toy', 'balloon', 'chute', 'blade', 'shrub_01', 'shrub_02', 'shrub_03', 'shrub_04', 'fern_02', 'x/maple2', 'x/pine2', 'x/uwfm', 'husk'].map(n => `models/${n}.glb`), 'models/husk.webp', 'models/husk_fur.webp', 'tex/art.webp',
  'chars/giant_f.glb', 'chars/giant_m.glb', 'chars/s_giant.webp', 'chars/ss.glb', 'chars/s_ss.webp', 'space'];
