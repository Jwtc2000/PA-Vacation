export type ModeId = 'hang' | 'roleplay';
export const MODES: Record<ModeId, { n: string; t: string; maps: string[] }>;
export function modesOf(region: string): ModeId[];
export function cleanMode(m: unknown, region: string): ModeId;
