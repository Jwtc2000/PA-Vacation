export type JobId = 'taxi' | 'tow';
export const JOBS: Record<JobId, { most: number; base: number; km: number; max: number; hop: number; needs: 'foot' | 'car' }>;
export const TRUCK: string, TRUCK_NO: number, FITS: number, TIP: number, THERE: number, SHORT: number, STREETS: number;
export function price(m: number, job?: JobId): number;
export interface Spot { x: number; z: number; n: string }
/** A taxi ride, or a car on its way on a tow truck. */
export interface Fare { id: number; job: JobId; /** The passenger, or '' for somebody from town. */ who: string; /** The driver, or ''. */ by: string; phase: 'wait' | 'come' | 'ride' | 'over'; /** Since when, on the shared clock. */ at: number; from: Spot; to: Spot; /** Where somebody from town stands, before and after. */ wait?: [number, number]; off?: [number, number]; /** What it will cost, about. */ est: number; res: { fare: number; tip: number; paid: number; got: number; done: boolean } | null }
export interface DutyView { job: JobId | ''; /** How many are on duty. */ n: Record<JobId, number>; rides: Fare[]; /** Players whose car is on a truck now, each with the truck's driver. */ up: [string, string][] }
