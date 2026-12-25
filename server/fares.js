// The prices and distances of the town jobs, for the server (duty.js) and the browser (src/regions/pa/duty.ts) alike. Nothing here may need Node.
/** most: how many can hold the job on one server. base, km, max: dollars to start, for each kilometre, and at most. hop: metres from the car or truck to whoever or whatever it picks up.
 *  needs: how the caller travels when they call and when they are picked up. */
export const JOBS = { taxi: { most: 6, base: 5, km: 5, max: 60, hop: 9, needs: 'foot' }, tow: { most: 4, base: 15, km: 6, max: 90, hop: 12, needs: 'car' } };
/** The tow truck's number in WIRE (src/vehicles/models.ts, byte 14 of a driver's packet), and the longest car that fits on it (metres). */
export const TRUCK = 'flatbed', TRUCK_NO = 49, FITS = 6;
/** The share of the fare that a smooth, finished ride earns the driver on top. */
export const TIP = .5;
/** Metres: from the car to where they are going (it is seldom right on the street), and the shortest and longest ride. */
export const THERE = 30, SHORT = 150, LONG = 20000;
/** What m metres cost. */
export const price = (m, job = 'taxi') => { const j = JOBS[job]; return Math.min(j.max, Math.round(j.base + j.km * m / 1000)); };
/** Streets are longer than a straight line by about this much. Nobody pays for more than the second: driving in circles earns nothing. */
export const STREETS = 1.35, ROUND = 1.8;
