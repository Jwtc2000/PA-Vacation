/** Cars parked along quiet streets, where street photos of Port Angeles show them (tools/pa/park_cars.py). They are kept apart from the map's chunks. */
import { REGION } from '../../core/region';

type Row = [number, number, number];
let cars: Record<string, Row[]> = {};
/** Read before the first chunk's cars are parked. Without the file the streets are just empty. */
export async function loadCurbCars() { if (REGION.id === 'pa') try { cars = await (await fetch(REGION.data + 'curb-cars.json')).json(); } catch { cars = {}; } }
/** The cars of one chunk, marked 4 as their fourth number: at the curb of a quiet street, clear of its lanes. */
export const curbCars = (key: string) => (cars[key] ?? []).map(([x, z, rot]) => [x, z, rot, 4] as [number, number, number, number]);
/** Streets where only these cars park, not the ones the map made up. */
export const quiet = (c: string) => REGION.id === 'pa' && (c === 'res' || c === 'unc');
