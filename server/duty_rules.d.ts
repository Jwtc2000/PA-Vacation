import type { DutyView, Fare } from './fares.js';
type Answer = { ok: boolean; err?: string; id?: number };
/** Where somebody is and on what, as where() in crew.js has it. */
export interface At { x: number; z: number; kind: string; car: number }
/** The parts that the browser uses (src/regions/pa/dispatch.ts). */
export class Rules {
  constructor(ground: { at(x: number, z: number): number | null; depth(x: number, z: number): number }, houses: [number, number, number, number, string][], radio?: boolean);
  /** Finished rides that are still to be paid. */ due: Fare[];
  start(pid: string, job: unknown): Answer; stop(pid: string, now: number): boolean; town(pid: string, now: number): Answer; quit(pid: string, now: number): Answer; bump(pid: string): boolean; move(pid: string, p: At, now: number): boolean;
  tick(now: number, seen: (pid: string) => At | null, apart?: (a: string, b: string) => boolean): boolean; view(pid: string, shut?: (pid: string) => boolean): DutyView;
}
export function placeName(x: number, z: number, houses: [number, number, number, number, string][]): string;
