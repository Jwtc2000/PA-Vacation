export interface Spot { x: number; z: number; n: string; who?: [number, number] }
export type JobId = 'pizza' | 'flowers' | 'parts' | 'ride' | 'beach';
export const SPOT: Record<'sail' | 'hook' | 'court' | 'veterans' | 'salmon' | 'otter' | 'college' | 'park', Spot>;
export const JOBS: Record<JobId, { at: [number, number]; each: number; km: number; need?: 'wheels' | 'car' | 'foot'; most: number }>;
export const RING: number; export const BAG: number; export const PACE: Record<string, number>; export const SLACK: number; export const TIP: number; export const TEAM: number; export const GATE: number; export const FIELD: number; export const OPEN_MS: number; export const COUNT_MS: number;
export function pay(each: number, n: number, perKm: number, km: number, t: number, T: number, bumps: number): { base: number; tip: number };
export const AFOOT: string[]; export const HIKE: { rests: number; near: number; wait: number; ms: number; most: number; base: number; km: number };
