// PA-Vacation: the maps a room can play on the server. A room plays one map, players only meet others on the same map, and
// the movement checks measure heights against that map's ground. The campus is the default, as it is in the game (src/core/region.ts).

/** Region ids a browser may ask for. Anything else is the campus. */
export const REGIONS = ['uw', 'pa', 'edmonds'];
export const cleanRegion = r => REGIONS.includes(r) ? r : 'uw';
/** Each region's map folder, under dist/ once built and public/ in the source. */
export const DATA = { uw: 'data', pa: 'data-pa', edmonds: 'data-edmonds' };
/** Regions that follow real weather ask these from the browser (src/regions/live.ts), so the page's CSP lets them. */
export const WEATHER_HOSTS = ['https://api.weather.gov', 'https://api.open-meteo.com'];
/** Sends an address that names no map to the host's own (HOME_REGION; without one the game picks, see HOME in src/core/region.ts), keeping the rest of it, such as an invite code. */
export const homeRegion = id => (q, r, next) => { if (!REGIONS.includes(id) || q.query.region !== undefined) return next(); const at = new URL(q.originalUrl, 'http://x'); at.searchParams.set('region', id); r.setHeader('Cache-Control', 'no-cache'); r.redirect(302, '/' + at.pathname.replace(/^\/+/, '') + at.search); };
