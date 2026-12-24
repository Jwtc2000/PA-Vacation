import type { Meter, TrickDef } from '../../src/skate/contracts';
export const TRICKS: readonly Readonly<TrickDef>[];
export function trick(id: string): TrickDef | undefined;
/** Which balance a held trick takes, or null when it takes none (grabs, wallrides, anything done at once). */
export function meterOf(id: string): Meter | null;
