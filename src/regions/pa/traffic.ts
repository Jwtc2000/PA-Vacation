/** How busy each kind of street is in Port Angeles. The campus fills every street alike; here the highway and the arterials keep that,
 *  and the streets that feed them and the side streets get less. vehicles.ts asks before it puts a car on a street and when a car picks its next turn. */
export interface Street { c: string; n?: string }
/** 0 a highway or arterial, 1 a feeder (collector), 2 a side street. */
export type Kind = 0 | 1 | 2;
/** The map calls these collectors, though they carry the city's through traffic. */
const ARTERIAL = /^(East |West |South |North )?(8th Street|Lauridsen Boulevard|Marine Drive|Race Street|Front Street|1st Street|Lincoln Street)$/;
export const kindOf = (e: Street): Kind => ['mot', 'tru', 'pri', 'sec'].includes(e.c) ? 0 : e.c === 'ter' ? ARTERIAL.test(e.n ?? '') ? 0 : 1 : 2;
/** The share of its old places each kind gets. Main roads used to lose about a third of theirs to cars turning off, and few turn off now (TURN), so .67 leaves them as busy as they were. */
export const KEEP: readonly number[] = [.67, .45, .2];
/** How likely a car is to turn into a street of each kind, against how likely it was: few leave the main road for a quiet one. */
export const TURN: readonly number[] = [1, .45, .2];

/** Shares out the cars around the player. near is the street list traffic is placed from (a street running right past is in it several times), want how many cars it used to get. */
export class Mix {
  private of: unknown = null; private share = [0, 0, 0];
  constructor(private streets: () => readonly Street[]) {}
  /** How many cars of each kind there should be. */
  quota(near: readonly number[], want: number) {
    if (this.of !== near) { this.of = near; const E = this.streets(), n = [0, 0, 0]; for (const i of near) n[kindOf(E[i])]++; this.share = n.map(v => near.length ? v / near.length : 0); }
    return this.share.map((s, k) => want * s * KEEP[k]);
  }
  /** The kinds of street that have room for one more car, or null when there are enough altogether. */
  room(near: readonly number[], want: number, cars: readonly { e: number }[]): boolean[] | null {
    const q = this.quota(near, want); if (cars.length >= Math.round(q[0] + q[1] + q[2])) return null; const E = this.streets(), n = [0, 0, 0]; for (const c of cars) n[kindOf(E[c.e])]++; return q.map((v, k) => n[k] < v);
  }
  turn(e: Street) { return TURN[kindOf(e)]; }
}
