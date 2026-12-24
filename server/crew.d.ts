export interface Member { pid: string; slot: number; /** The last checkpoint passed. */ gate: number; /** Ms, once finished. */ time: number; /** Stops made. */ done: number }
export interface CrewStop { x: number; z: number; n: string; who?: [number, number]; /** Who made it, or ''. */ done: string; /** Whose it is, or '' for anyone's. */ by: string }
/** A race or a job that players do together. */
export interface Crew { id: number; k: 'race' | 'job'; on: string; /** What it is raced on. */ kind: string; host: string; phase: 'open' | 'count' | 'run' | 'over'; /** On the shared clock, in ms. */ startAt: number; /** How many set off. */ n: number; /** A job's time limit in seconds. */ T: number; res: { base: number; tip: number; n: number; late: boolean } | null; who: Member[]; stops: CrewStop[] }
export const TOWN: { courses: Record<string, [number, number][]>; houses: [number, number, number, number, string][] };
