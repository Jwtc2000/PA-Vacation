/** How fast cars, bikes and boards go, by region. The campus keeps upstream's tuning, which its races, trials and kart ramps are built for.
 *  Elsewhere (PA-Vacation) a standard car tops out at 88 mph, the bigger motor and sprint pull harder toward that instead of raising it,
 *  and a held sprint on a bike or board goes faster and tucks the rider low. */
import { TOP_88 } from '../audio/engine';

/** A car's top speed and how hard it pulls toward it, in m/s and as a factor. base is the campus top (17 for long vehicles, 19 for the couch, 24 for the rest),
 *  std says it is a standard car, top is the bigger motor's factor (G.gear.car().top). */
export function carTop(uw: boolean, base: number, std: boolean, top: number, sprint: boolean): [number, number] { return uw ? [base * top * (sprint ? 1.15 : 1), top] : [std ? TOP_88 : base * top, top * (sprint ? 1.35 : 1)]; }
export interface Sprint { /** Bike top and pull while sprinting. */ bike: number; bikeAcc: number; /** Skateboard top while sprinting. */ board: number; /** The rider crouches into a tuck, which also cuts a board's drag. */ tuck: boolean }
const CAMPUS: Sprint = { bike: 11.5, bikeAcc: 3.4, board: 9.5, tuck: false }, OTHER: Sprint = { bike: 13, bikeAcc: 4.8, board: 11, tuck: true };
export const sprint = (uw: boolean): Sprint => uw ? CAMPUS : OTHER;
