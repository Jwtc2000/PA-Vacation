/** What the rider did, and what it adds up to. The controller only sends events; the score is worked out from them alone, so the browser, the server and a replay all get the same number.
 *  Everything here is whole numbers and text: no clocks, no fractions, nothing random. Points are points, times are steps (HZ in state.ts), shares are thousandths. */
import type { Side, Stance } from './state';

export const FAMILIES = ['flip', 'grab', 'grind', 'manual', 'lip', 'wall', 'link', 'roll', 'foot'] as const;
export type Family = typeof FAMILIES[number];
/** One entry of the trick list (server/skate/tricks.js). */
export interface TrickDef { id: string; n: string; family: Family; /** Points once, and for each second it is held. */ base: number; hold?: number; /** Steps a flip needs before it can be landed. */ steps?: number; /** Needs a full special meter. */ special?: boolean }

interface Ev { /** 0 for the first event of a combo, then one more each time. */ seq: number; tick: number }
export type TrickEvent = Ev & (
  /** A trick is done. on is the rail, ramp or wall. */
  | { k: 'trick'; trick: string; stance: Stance; on?: string; side?: Side }
  /** Sent on touching down or catching a rail, once the whole turn is known: quarter turns, signed, for that time in the air. It counts for the last trick done in it, or alone if there was none. */
  | { k: 'spin'; quarters: number }
  /** A held trick begins and ends: grinds, manuals, lip tricks, grabs. */
  | { k: 'hold'; trick: string; stance: Stance; on?: string; side?: Side }
  | { k: 'release'; trick: string }
  | { k: 'gap'; gap: string }
  /** Off the board with the combo running, and back on. */
  | { k: 'off' } | { k: 'on' }
  /** The combo is over: rolled away, or fell. */
  | { k: 'land'; /** Within a few degrees of straight. */ clean: boolean } | { k: 'bail' });
/** Leaves the numbering to whoever sends the event. */
export type NewEvent = TrickEvent extends infer E ? E extends TrickEvent ? Omit<E, 'seq' | 'tick'> : never : never;

/** The three things that take balance. */
export type Meter = 'grind' | 'manual' | 'lip';
/** One line of the combo, for the screen. */
export interface ComboLink { trick: string; stance: Stance; /** Points after repeats and penalties. */ points: number; /** Quarter turns, signed. */ spin: number; on?: string }
/** Only the latest of these are kept, so a very long combo stays small. The totals still count every link. */
export const LINKS_KEPT = 32;
export interface ComboSnapshot {
  v: 1; status: 'none' | 'open' | 'banked' | 'lost'; /** Of the first and latest event. */ from: number; tick: number; /** The next event's number. */ next: number;
  base: number; mult: number; /** What it is worth if it ends now, and in the end what was banked: 0 when lost. */ total: number;
  links: ComboLink[]; count: number;
  /** Times each trick was done, by stance, over the whole run and not only this combo: 'regular:kickflip'. */ done: Readonly<Record<string, number>>;
  /** Wear on each balance meter, 0 fresh to 1000. It lasts until the combo ends, across ollies. */ wear: Record<Meter, number>;
  /** The held trick going on, if any. */ holding: { trick: string; since: number; on?: string } | null; /** The last rail, for riding the same one twice running. */ lastOn: string | null; /** Linking moves used up. */ reverts: number;
  /** 0 to 1000. Special moves need it full. */ special: number;
}
/** What a run was played with, sent beside its events. */
export interface RunHead { v: 1; rules: number; region: string; /** Where, and which kind of run. */ mode: string; /** False once any helping setting was on: see ranked in settings.ts. */ ranked: boolean; stats: readonly number[] }
