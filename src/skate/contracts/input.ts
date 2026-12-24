/** The rider's controls for one step, the same from a keyboard, a controller or a touch screen. It sits on top of src/core/input.ts, which stays the only thing that listens to devices. */
export const BUTTONS = ['pop', 'flip', 'grab', 'grind', 'spinL', 'spinR', 'low', 'flat', 'focus', 'dismount'] as const;
/** pop: crouch and ollie. grind: rails, lips and walls. spinL, spinR: turn faster in the air. low: change grind or grab stance, and revert on landing. flat: flatland. focus: slow motion. dismount: on or off the board. */
export type SkateButton = typeof BUTTONS[number];
export const bit = (b: SkateButton) => 1 << BUTTONS.indexOf(b);
/** Eight ways and none, from the rider's point of view: which flip or grind a button gives. */
export type Way = '' | 'u' | 'd' | 'l' | 'r' | 'ul' | 'ur' | 'dl' | 'dr';

export interface InputFrame {
  tick: number; /** Right and forward are positive, as in Input.axis(). -1 to 1. */ x: number; y: number; way: Way;
  /** Sums of bit(). down: held now. hit and up: went down or came up on this step. A press shorter than a frame still gives one hit and one up, and a press is never given twice when one frame makes several steps. */
  down: number; hit: number; up: number;
  /** For a button in hit: how many quick presses in a row this makes, 1 to 3. */ taps: Readonly<Partial<Record<SkateButton, 1 | 2 | 3>>>;
  /** For a button in down or up: steps since it went down. A longer press is a pressure flip. */ held: Readonly<Partial<Record<SkateButton, number>>>;
  device: 'keys' | 'pad' | 'touch' | 'replay';
}
/** How long a press is remembered and how close double presses are, in steps (HZ in state.ts). */
export interface Buffering { /** Before a rail, a landing or a pop. */ press: number; /** Between presses of a double or triple tap. */ tap: number; /** Holding a flip this long makes it a pressure flip. */ press2: number }
export const BUFFERING: Buffering = { press: 18, tap: 30, press2: 24 };
/** Nothing pressed: what the rider gets while a window is open. */
export const idle = (tick: number, device: InputFrame['device'] = 'keys'): InputFrame => ({ tick, x: 0, y: 0, way: '', down: 0, hit: 0, up: 0, taps: {}, held: {}, device });
