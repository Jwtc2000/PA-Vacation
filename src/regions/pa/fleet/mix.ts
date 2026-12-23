/** What people drive in Port Angeles: more pickups, SUVs, vans and old wagons than a college campus has, fewer small hatchbacks, and log trucks on the main roads.
 *  Every car type the campus parks is still in the list at least once, because the drawing pools are made from it. The weights are a judgement, not a count. */
import { kindOf, type Street } from '../traffic';
/** Models only Port Angeles downloads (tools/bake.json), and what the game calls them. */
export const PA_MODELS: Record<string, string> = { lifted: 'lifted pickup', bokaroo: 'old off-roader', doutrive: 'car with a truck bed', delivery: 'delivery truck', servicetruck: 'road service truck', schoolbus: 'school bus', garbagetruck: 'garbage truck', flatbed: 'tow truck', fireengine: 'fire engine' };
/** The ones that come in any colour. */
export const PA_PAINT = ['lifted', 'bokaroo', 'doutrive', 'delivery'];
/** Added to the end of the list that numbers cars in network packets (WIRE). Only ever add to the end. */
export const PA_WIRE = ['lifted', 'bokaroo', 'doutrive', 'logtruck', 'delivery', 'servicetruck', 'schoolbus', 'garbagetruck', 'flatbed', 'fireengine'];
export const PA_PARKED = ['pickup', 'pickup', 'pickup', 'pickup', 'car5', 'car5', 'car5', 'car5', 'car8', 'car8', 'car8', 'car4', 'car4', 'car2', 'car2', 'car9', 'car9', 'wagon', 'wagon', 'van', 'van', 'car3', 'car3', 'sedan', 'sedan2', 'car6', 'car0', 'car1', 'hatch', 'hatch2', 'compact', 'lifted', 'lifted', 'bokaroo', 'bokaroo', 'doutrive'];
export const PA_DRIVING = [...PA_PARKED, 'car8', 'car2', 'pickup', 'car5', 'boxtruck', 'delivery', 'van', 'servicetruck', 'schoolbus', 'garbagetruck', 'flatbed'];
/** The share of cars placed on a main road that are log trucks. They are never placed on feeders and side streets. */
export const LOGS = .05;
export const hauls = (e: Street, r = Math.random()) => kindOf(e) === 0 && r < LOGS;
