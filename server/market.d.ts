export interface Good { n: string; w: number; f: number; home?: boolean }
export type GoodId = 'smoked' | 'cakes' | 'chowder' | 'coffee' | 'soap' | 'taffy' | 'beanie' | 'candle' | 'quilt' | 'drift' | 'print';
export interface Item { k: GoodId; n: number; p: number }
export interface Table { pid: string; slot: number; name: [number, number]; items: Item[] }
/** c: its color, a number in DYES (src/regions/pa/trade/rooms.ts); left out for the one it is sold in. */
export interface Placed { k: string; x: number; z: number; r: number; c?: number }
export interface HomeView { unit: number; wall: number; floor: number; open: boolean; items: Placed[] }
export interface MarketState { tables: Table[]; /** Places held by someone this player is apart from (blocked). */ taken: number[]; homes: { pid: string; unit: number }[]; in: [string, string][] }
export const GOODS: Record<GoodId, Good>; export const FACE: number; export const ALWAYS: number; export const HERE: number; export const ELSEWHERE: number; export const EACH: number; export function facing(slot: number): number; export const TABLES: [number, number][]; export const KINDS: number; export const MOST: number; export const REACH: number; export const THINGS: number; export const UNITS: number; export const FIRST: string[]; export const LAST: string[];
export function cleanHome(v: unknown): HomeView | null;
export class Market { set(pid: string, name: [number, number], items: Item[], o?: { want?: number; here?: boolean; away?(pid: string): boolean }): boolean; close(pid: string): boolean; home(pid: string, v: unknown): boolean; enter(pid: string, of: string | null): HomeView | null | false; gone(pid: string): boolean; view(apart?: (pid: string) => boolean): MarketState }
