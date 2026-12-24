/** The seams between the pieces of skating. Each piece is written and tested against these, with a stand-in on the other side, and they meet in one small file. */
import type { InputFrame } from './input';
import type { AccessibilityConfig, SkaterStats } from './settings';
import type { GapData, GrindSpline, RampData } from './spline';
import type { SkaterState, Vec3 } from './state';
import type { ComboSnapshot, Meter, NewEvent, TrickDef, TrickEvent } from './trick';

export interface Hit { point: Vec3; /** Facing whoever asked. */ normal: Vec3; /** Metres from the start. */ dist: number; /** The tagged ramp it belongs to. */ ramp: string | null; what: 'ground' | 'wall' | 'thing' }
/** The solid world, as the rider feels it. The game's version asks Rapier; the tests' version is a few flat and curved shapes. The board's own body is never hit. */
export interface SkateSpace {
  ray(from: Vec3, dir: Vec3, reach: number): Hit | null;
  /** A ball pushed along a line, for walls and landings that a ray would slip past. */ ball(from: Vec3, to: Vec3, r: number): Hit | null;
  /** Rails with any part within r. */ rails(at: Vec3, r: number): readonly GrindSpline[];
  ramps(at: Vec3, r: number): readonly RampData[]; ramp(id: string): RampData | null; gaps(at: Vec3): readonly GapData[];
}
export interface InputSource { /** Once a frame, before the steps, after Input.poll. */ frame(): void; /** Once a step. */ step(tick: number): InputFrame }

/** Balance, -1 to 1: past either end is a fall. drift is its speed. */
export interface Balance { at: number; drift: number }
/** The rules of points and balance (server/skate/score.js). Pure: the same arguments always give the same answer, and none are changed. */
export interface ScoreRules {
  /** Goes up whenever the same events could give another score. */ readonly version: number;
  trick(id: string): TrickDef | undefined;
  /** before is the finished combo of the same run, whose repeats and special meter carry on. */ fresh(before?: ComboSnapshot): ComboSnapshot;
  /** An event that cannot follow (wrong number, a release with nothing held, a step back in time) leaves the snapshot as it was. */ add(c: ComboSnapshot, e: TrickEvent): ComboSnapshot;
  /** What the combo is worth at a step, with the held trick counted so far. */ worth(c: ComboSnapshot, tick: number): number;
  /** One step of a balance meter. lean is the player's push, -1 to 1; wear comes from the snapshot. */ balance(b: Balance, meter: Meter, lean: number, wear: number, stat: number, held: number): Balance;
}
export interface RiderSetup { stats: SkaterStats; access: AccessibilityConfig; goofy: boolean }
export interface Rider {
  readonly state: SkaterState; readonly combo: ComboSnapshot; /** Null when nothing is being balanced. */ readonly balance: Balance | null;
  /** One fixed step. Returns what happened, already counted in combo. */ step(i: InputFrame): readonly TrickEvent[];
  /** From outside: a car, another player, a gap closing. */ tell(e: NewEvent): void; /** Starts again somewhere else, with no combo. */ place(pos: Vec3, yaw: number): void;
}
export type MakeRider = (space: SkateSpace, rules: ScoreRules, setup: RiderSetup) => Rider;
