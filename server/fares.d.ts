export type JobId = 'taxi';
export const JOBS: Record<JobId, { most: number }>;
export const HOP: number, THERE: number, SHORT: number, STREETS: number;
export function price(m: number): number;
export interface Spot { x: number; z: number; n: string }
/** A taxi ride. */
export interface Fare { id: number; /** The passenger, or '' for somebody from town. */ who: string; /** The driver, or ''. */ by: string; phase: 'wait' | 'come' | 'ride' | 'over'; /** Since when, on the shared clock. */ at: number; from: Spot; to: Spot; /** Where somebody from town stands, before and after. */ wait?: [number, number]; off?: [number, number]; /** What it will cost, about. */ est: number; res: { fare: number; tip: number; paid: number; got: number; done: boolean } | null }
export interface DutyView { job: JobId | ''; /** How many are on duty. */ n: Record<JobId, number>; rides: Fare[] }
