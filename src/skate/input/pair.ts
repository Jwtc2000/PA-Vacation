/** Two controller buttons that mean something else when pressed together. */

/** Steps to wait for the other button before one counts alone. */
export const TOGETHER = 8;
export interface Press { hit: boolean; held: boolean }
type Two<T> = [T, T];

export class Pair {
  /** 0: up, or used up by a press together. 1: waiting for the other one. 2: counts alone. */
  private s: Two<0 | 1 | 2> = [0, 0]; private since: Two<number> = [0, 0]; private on = false;
  /** n counts steps. both only starts when the two go down within TOGETHER of each other, and then neither counts alone until it is let go and pressed again. */
  read(raw: Two<Press>, n: number): { one: Two<Press>; both: Press } {
    const { s, since } = this, hit: Two<boolean> = [false, false]; let both = false;
    for (const i of [0, 1]) if (raw[i].hit) { s[i] = 1; since[i] = n; }
    if (s[0] === 1 && s[1] === 1 && Math.abs(since[0] - since[1]) <= TOGETHER) { s[0] = s[1] = 0; this.on = both = true; }
    for (const i of [0, 1]) if (s[i] === 1 && (!raw[i].held || n - since[i] >= TOGETHER)) { s[i] = 2; hit[i] = true; }
    const one = raw.map((r, i) => ({ hit: hit[i], held: s[i] === 2 && r.held })) as Two<Press>;
    for (const i of [0, 1]) if (!raw[i].held) s[i] = 0;
    if (!raw[0].held || !raw[1].held) this.on = false; return { one, both: { hit: both, held: this.on } };
  }
  clear() { this.s = [0, 0]; this.on = false; }
}
