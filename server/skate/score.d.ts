import type { AccessibilityConfig, ComboSnapshot, ScoreRules, TrickEvent } from '../../src/skate/contracts';
export const VERSION: number;
export const TUNE: Readonly<Record<'repeat' | 'floor' | 'sameRail' | 'window' | 'flow' | 'holdFull' | 'holdEnd' | 'specialHold' | 'reverts' | 'quarter' | 'quarters' | 'gap' | 'sloppy' | 'wearStart' | 'wearSame' | 'wearFull' | 'fill' | 'cost' | 'clean' | 'steam' | 'steamTop' | 'baseTop' | 'multTop', number>>;
/** The rules, with the helping settings that change them. While the rider is off the board, holding is { trick: 'run-out', since }, for a countdown.
 *  AccessibilityConfig can be passed as it is. gaps: points by gap id; any other gap is then refused. Left out, every gap is worth TUNE.gap. The browser and the server must be given the same ones. */
export function makeRules(o?: Partial<Pick<AccessibilityConfig, 'alwaysSpecial' | 'perfectBalance'>> & { gaps?: Readonly<Record<string, number>> }): ScoreRules;
export const rules: ScoreRules;
/** Scores a run's events from the start. Null if any was refused. */
export function tally(events: readonly TrickEvent[], r?: ScoreRules): { score: number; best: number; combos: number; last: ComboSnapshot } | null;
/** Slow motion has a meter of its own: it needs a full special meter to start and does not spend it. left: 0 to 1000. scale: what to multiply time by. */
export interface Focus { left: number; on: boolean; scale: number }
export const FOCUS: Readonly<Record<'slow' | 'ease' | 'lasts' | 'fills' | 'start', number>>;
export function newFocus(): Focus;
export function focus(f: Focus, want: boolean, special: number): Focus;
