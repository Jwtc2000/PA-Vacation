// PA-Vacation: the maps a room can play on the server. A room plays one map, players only meet others on the same map, and
// the movement checks measure heights against that map's ground. The original game's campus is not one of them. Only the tests
// of the original's own features open it, with createServer({ campus: true }): their courses, kitchens and stadium stand on it.

/** Region ids a browser may ask for. Anything else is the first map of the game, Edmonds (HOME in src/core/region.ts). */
export const REGIONS = ['pa', 'edmonds'];
export const cleanRegion = (r, campus = false) => REGIONS.includes(r) ? r : campus ? 'uw' : 'edmonds';
/** What only exists on the campus: football, the kitchens, its races, pizza runs, the barbershop, side missions, Husk and Bob, and Royale. A room on any other map does not answer these. */
const CAMPUS = new Set(['foot', 'footin', 'kit', 'kitp', 'race', 'pizza', 'barber', 'snip', 'mis', 'misb', 'pal', 'palp', 'roy']);
export const offMap = (ev, room) => !!room && room.region !== 'uw' && CAMPUS.has(ev);
/** Each region's map folder, under dist/ once built and public/ in the source. The campus's is never built. */
export const DATA = { uw: 'data', pa: 'data-pa', edmonds: 'data-edmonds' };
/** Regions that follow real weather ask these from the browser (src/regions/live.ts), so the page's CSP lets them. */
export const WEATHER_HOSTS = ['https://api.weather.gov', 'https://api.open-meteo.com'];
/** Sends an address that names no map to the host's own (HOME_REGION; without one the game picks, see HOME in src/core/region.ts), keeping the rest of it, such as an invite code. */
export const homeRegion = id => (q, r, next) => { if (!REGIONS.includes(id) || q.query.region !== undefined) return next(); const at = new URL(q.originalUrl, 'http://x'); at.searchParams.set('region', id); r.setHeader('Cache-Control', 'no-cache'); r.redirect(302, '/' + at.pathname.replace(/^\/+/, '') + at.search); };
