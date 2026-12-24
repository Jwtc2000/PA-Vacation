import type { JigsawState } from './jigsaw.js';
export const FERRY: { WAIT: number; ALONE: number; GAP: number; TRIP: number; LATE: number; BERTH: [number, number]; NEAR: number };
export interface FerryState { at: number; by: string; out: [number, number][]; on: Record<string, number>; jig: JigsawState }
