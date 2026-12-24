/** Songs the player turned off. They are skipped by Next, Previous and when a song ends. */
export interface Song { n: string; a: string; f: string; g?: string }
/** The song to play when i was asked for: i itself, or the next one that is on, going the way the player was going (dir 1 or -1). -1 when every song is off. */
export function pick(all: Song[], off: string[], i: number, dir = 1): number { const n = all.length; for (let k = 0; k < n; k++) { const j = (((i + k * dir) % n) + n) % n; if (!off.includes(all[j].f)) return j; } return -1; }
/** Which way from one song to another: back only for one step back. */
export const way = (from: number, to: number, n: number) => to === from - 1 || (from === 0 && to === n - 1 && n > 2) ? -1 : 1;
