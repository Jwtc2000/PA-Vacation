// The taxi's prices and distances, for the server (duty.js) and the browser (src/regions/pa/duty.ts) alike. Nothing here may need Node.
/** most: how many can hold the job on one server. */
export const JOBS = { taxi: { most: 6 } };
/** Dollars to get in and for each kilometre, the most a ride costs, and the share that a smooth, finished ride earns the driver on top. */
export const FARE = { base: 5, km: 5, max: 60, tip: .5 };
/** Metres: from the car to whoever gets in, from the car to where they are going (it is seldom right on the street), and the shortest and longest ride. */
export const HOP = 9, THERE = 30, SHORT = 150, LONG = 20000;
/** What m metres cost. */
export const price = m => Math.min(FARE.max, Math.round(FARE.base + FARE.km * m / 1000));
/** Streets are longer than a straight line by about this much. Nobody pays for more than the second: driving in circles earns nothing. */
export const STREETS = 1.35, ROUND = 1.8;
