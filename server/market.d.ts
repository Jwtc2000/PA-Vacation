export interface Good { n: string; w: number; f: number; home?: boolean }
export type GoodId = 'smoked' | 'cakes' | 'chowder' | 'coffee' | 'soap' | 'taffy' | 'beanie' | 'candle' | 'quilt' | 'drift' | 'print';
export interface Item { k: GoodId; n: number; p: number }
export interface Table { pid: string; slot: number; seq: number; name: [number, number]; items: Item[] }
export interface Placed { k: string; x: number; z: number; r: number }
export interface HomeView { unit: number; wall: number; floor: number; open: boolean; items: Placed[] }
export interface MarketState { tables: Table[]; homes: { pid: string; unit: number }[]; in: [string, string][] }
export const GOODS: Record<GoodId, Good>; export const FACE: number; export const TABLES: [number, number][]; export const KINDS: number; export const MOST: number; export const REACH: number; export const THINGS: number; export const UNITS: number; export const FIRST: string[]; export const LAST: string[];
export function cleanItems(v: unknown): Item[] | null; export function cleanHome(v: unknown): HomeView | null;
export class Market { set(pid: string, d: unknown): { ok: boolean; err?: string; slot?: number; seq?: number }; close(pid: string): boolean; buy(pid: string, d: unknown, x: number, z: number): { ok: boolean; err?: string; k?: GoodId; p?: number; seq?: number }; home(pid: string, v: unknown): boolean; enter(pid: string, of: string | null): HomeView | null | false; gone(pid: string): boolean; state(): MarketState }
