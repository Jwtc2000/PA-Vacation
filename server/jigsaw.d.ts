export const COLS: number, ROWS: number, PIECES: number, PICTURES: number, REST: number;
export interface JigsawState { n: number; on: number[]; /** Player id to name and pieces placed. */ by: Record<string, [string, number]>; full: number }
export class Jigsaw { constructor(n?: number); n: number; full: number; put(id: string, name: string, i: number, now: number): boolean; tick(now: number): boolean; state(): JigsawState }
