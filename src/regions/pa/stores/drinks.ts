/** What a drink does to whoever has it: the view leans a little for a minute or two, food and water help, and after a few the bar pours water instead. Kept small on purpose, and gone when the page is. */
export const LIMIT = 4;
/** Seconds one drink takes to wear off. */
const WEAR = 75;
export class Tipsy {
  n = 0; private t = 0;
  private wear(t: number) { this.n = Math.max(0, this.n - Math.max(0, t - this.t) / WEAR); this.t = t; }
  /** How many are still at work at t (seconds). */
  at(t: number) { this.wear(t); return this.n; }
  /** Whether the bar still pours. */
  served(t: number) { return this.at(t) <= LIMIT - 1; }
  drink(t: number, proof: number) { this.wear(t); this.n = Math.min(LIMIT, this.n + proof); }
  /** Food, coffee or water. */
  help(t: number, by = .5) { this.wear(t); this.n = Math.max(0, this.n - by); }
  /** How far the view leans at t, in radians: to the side, and up or down. One drink does nothing you would notice. */
  lean(t: number): [number, number] { const k = Math.max(0, this.at(t) - .75) / (LIMIT - .75); return [Math.sin(t * .8) * .03 * k, Math.sin(t * .53 + 1) * .012 * k]; }
}
