export const FIELD: { x: number; z: number; yaw: number; L: number; W: number };
export const NAME: string; export const TEAMS: string[]; export const COLORS: string[];
export const SPEED: number; export const FALL: number; export const RATE: number; export const HOPPER: number; export const LIFE: number;
export const WINS: number; export const SIDE: number; export const OPEN_MS: number; export const COUNT_MS: number; export const ROUND_MS: number; export const REST_MS: number; export const SHOW_MS: number;
export const WIDE: number; export const TALL: number; export const LOW: number; export const NET: number;
export function toWorld(u: number, v: number): [number, number];
export function toField(x: number, z: number): [number, number];
export function facing(way: number): number;
export interface Bunker { k: 'can' | 'wedge' | 'wall' | 'low' | 'pots' | 'logs'; u: number; v: number; t: number; r?: number; a?: number; b?: number; h: number; cs: number; sn: number }
export const BUNKERS: Bunker[];
export const COVER: { u: number; v: number; back: number; low: boolean }[];
export function inBunker(u: number, v: number, y: number, pad?: number): Bunker | null;
export function inField(u: number, v: number, pad?: number): boolean;
export function spawn(team: number, slot: number): [number, number, number];
export function bench(team: number, slot: number): [number, number, number];
export type V3 = [number, number, number];
export interface Ball { id: number; by: string; team: number; o: V3; d: V3; t0: number; t: number }
export function ballAt(b: { o: V3; d: V3 }, t: number): V3;
export function sees(a: V3, b: V3, base?: number): boolean;
export interface Where { x: number; y: number; z: number; low: boolean }
export interface Member { id: string; name: string; team: number; slot: number; out: boolean; balls: number; hits: number }
export type Phase = 'idle' | 'open' | 'count' | 'run' | 'rest' | 'over';
export interface PaintState { phase: Phase; round: number; score: [number, number]; startAt: number; endAt: number; host: string; won: number; who: Member[] }
export type PaintEvent = { k: 'shot'; id: number; by: string; team: number; o: V3; d: V3; t0: number } | { k: 'splat'; id: number; team: number; on: 'player' | 'ground' | 'net' | 'bunker' | 'gone'; p: V3; d: V3; who?: string } | { k: 'out'; id: string; by: string } | { k: 'go'; round: number } | { k: 'count' } | { k: 'round'; win: number; late: boolean } | { k: 'end'; win: number };
export class Paint {
  constructor(ground: (x: number, z: number) => number | null);
  phase: Phase; who: Map<string, Member & { shotAt: number }>; score: [number, number]; round: number; startAt: number; endAt: number; balls: Ball[]; host: string; won: number; last: number;
  reset(): void; join(id: string, now: number, name?: string, team?: number): boolean; leave(id: string): boolean; go(id: string, now: number): boolean; sides(): boolean; alive(team: number): number;
  shoot(id: string, o: V3, d: V3, now: number, p: Where | null): boolean; tick(now: number, seen: (id: string) => Where | null): boolean; state(): PaintState; take(): PaintEvent[];
}
