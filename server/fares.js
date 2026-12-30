// The prices and distances of the town jobs, for the server (duty.js) and the browser (src/regions/pa/duty.ts) alike. Nothing here may need Node.
/** most: how many can hold the job on one server. base, km, max: dollars to start, for each kilometre, and at most. hop: metres from the car or truck to whoever or whatever it picks up.
 *  needs: how the caller travels when they call and when they are picked up. */
export const JOBS = { taxi: { most: 6, base: 5, km: 5, max: 60, hop: 9, needs: 'foot' }, tow: { most: 4, base: 15, km: 6, max: 90, hop: 12, needs: 'car' }, police: { most: 2, base: 10, km: 0, max: 10, hop: 14, needs: '' } };
/** The patrol car's number in WIRE. An officer catches nobody without it. */
export const PATROL = 'police', PATROL_NO = 36;
/** Speeding where an officer is on duty: metres a second (45 mph) kept up for a few seconds. The ticket in dollars, what the town pays the officer for one, and how many a player can get in a day. */
export const LIMIT = 20, TICKET = 20, BOUNTY = 12, TICKETS = 5;
/** Metres within which an officer catches a speeder, ms it takes, ms the speeder has to get away, and ms of peace after getting away and after a ticket. */
export const CATCH = 16, CATCH_MS = 4000, FLEE_MS = 60000, AWAY_MS = 45000, PEACE_MS = 300000;
/** The tow truck's number in WIRE (src/vehicles/models.ts, byte 14 of a driver's packet), and the longest car that fits on it (metres). */
export const TRUCK = 'flatbed', TRUCK_NO = 49, FITS = 6;
/** The cab company's own car and its number in WIRE. Its radio finds fares on every server, and for somebody playing alone. */
export const TAXI = 'taxi', TAXI_NO = 54;
/** The share of the fare that a smooth, finished ride earns the driver on top. */
export const TIP = .5;
/** Metres: from the car to where they are going (it is seldom right on the street), and the shortest and longest ride. */
export const THERE = 30, SHORT = 150, LONG = 20000;
/** What m metres cost. */
export const price = (m, job = 'taxi') => { const j = JOBS[job]; return Math.min(j.max, Math.round(j.base + j.km * m / 1000)); };
/** Streets are longer than a straight line by about this much. Nobody pays for more than the second: driving in circles earns nothing. */
export const STREETS = 1.35, ROUND = 1.8;
