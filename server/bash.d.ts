export const LOT: { x: number; z: number; yaw: number }; export const NAME: string; export const GOAL: number; export const PRICE: Record<number, number>; export const ENTRY: number;
export const COUNT_MS: number; export const RUN_MS: number; export const END_MS: number; export const DONE_MS: number; export const SWING_MS: number; export const CROWD: number; export const MOST: number;
export function toMap(x: number, z: number): [number, number]; export function toVan(x: number, z: number): [number, number];
export const LONG: number; export const KNOT: number[]; export const SILL: number; export const BELT: number; export const EDGE: number; export const WAIST: number;
export function skin(a: number, t: number): [number, number, number]; export function along(z: number): number;
export interface Pane { n: string; a0: number; a1: number; t0: number; t1: number }
export const WINDOWS: Pane[]; export const PARTS: { id: string; a: number; t: number; r: number; hp: number }[]; export const SLOTS: [number, number][];
export function paneAt(a: number, t: number): number; export function aimFor(i: number, rnd: () => number, body?: boolean): [number, number]; export function inReach(x: number, z: number, a: number, t: number): boolean;
export type Phase = 'open' | 'count' | 'run' | 'end' | 'done';
export interface Basher { id: string; name: string; credit: number; claim: number; in: boolean; cash: number; hits: number }
export interface BashState { phase: Phase; at: number; van: number; raised: number; who: Basher[]; hits?: [number, number, number][]; panes?: number[]; parts?: number[] }
export type BashEvent = { k: 'van' } | { k: 'cash'; d: number; by: string } | { k: 'count' } | { k: 'go' } | { k: 'end'; top: [string, string, number, number][] } | { k: 'done'; d: number }
  | { k: 'hit'; by: string; a: number; t: number; p: number; d: number; /** The slot of one of the crowd. */ n?: number; /** The pane it struck, and what became of it: 1 cracked, 2 gone. */ w?: number; s?: number; /** Parts it knocked off. */ q?: number[] };
export class Bash {
  constructor(rnd?: () => number); phase: Phase; at: number; van: number; raised: number; hits: [number, number, number][]; panes: number[]; parts: number[]; who: Map<string, Basher & { last: number }>;
  fresh(): void; leave(id: string): boolean; buy(id: string, n: number, name?: string): boolean; claim(id: string, i: number, paid: number, name?: string): boolean; go(id: string, now: number, name?: string): boolean; may(id: string): boolean;
  hit(id: string, a: number, t: number, p: number, now: number): boolean; tick(now: number): void; state(all?: boolean): BashState; take(): BashEvent[];
}
