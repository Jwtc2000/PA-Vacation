/** Which key, controller button and touch button does what on a skateboard. This table is the only place that says so. */
import { PAD, type Action, type Input, type Mode } from '../../core/input';
import { padName } from '../../controls/names';
import { BUTTONS, type SkateButton } from '../contracts';

/** key: the existing action whose key is used, so the player's own bindings carry over. pad: a button on a standard controller, or two pressed together. touch: what the button on the screen says; it presses the same action as the key. */
export interface Place { key: Action; pad: number | readonly [number, number]; touch: string | null }
export const LAYOUT: Record<SkateButton, Place> = {
  pop: { key: 'jump', pad: 0, touch: 'Ollie' },
  flip: { key: 'use', pad: 2, touch: 'Flip' },
  grab: { key: 'sab', pad: 1, touch: 'Grab' },
  grind: { key: 'sense', pad: 3, touch: 'Grind' },
  /* on a touch screen a swipe in the air spins */
  spinL: { key: 'walk', pad: 4, touch: null },
  spinR: { key: 'sprint', pad: 5, touch: null },
  low: { key: 'crouch', pad: 6, touch: 'Low' },
  flat: { key: 'flip', pad: 7, touch: 'Flat' },
  focus: { key: 'horn', pad: [10, 11], touch: 'Focus' },
  dismount: { key: 'ride', pad: [4, 5], touch: 'Exit' },
};
/** The game's own action on each controller button: skating takes the press away from it. */
export const padActions = (input: object, i: number): Action[] => { const P = (input as { pads?: Partial<Record<Action, number>> }).pads ?? PAD /* the player's own buttons, once settings can change them */; return (Object.keys(P) as Action[]).filter(a => P[a] === i); };

/** Where a touch button sits, in CSS pixels from the bottom right corner inside the safe area, and how wide it is. The thumb rests on Ollie; the way off the board is the furthest reach, so it is not hit by mistake. */
export interface Spot { r: number; b: number; size: number }
export const SPOTS: Partial<Record<SkateButton, Spot>> = {
  pop: { r: 0, b: 0, size: 80 }, flip: { r: 88, b: 0, size: 64 }, grind: { r: 74, b: 70, size: 64 }, grab: { r: 4, b: 88, size: 64 },
  low: { r: 160, b: 0, size: 54 }, focus: { r: 146, b: 64, size: 54 }, flat: { r: 80, b: 142, size: 54 }, dismount: { r: 8, b: 162, size: 50 },
};
const onScreen = BUTTONS.filter(b => LAYOUT[b].touch && SPOTS[b]);
/** The buttons to show, in the shape src/controls/touch.ts uses. */
export const touchButtons = (): Partial<Record<Action, string>> => Object.fromEntries(onScreen.map(b => [LAYOUT[b].key, LAYOUT[b].touch!]));
/** Style rules that put them in their places while the touch layer has the class `skate`. Grind gets the colour Flip and Grab already have. */
export const touchCss = () => onScreen.map(b => { const s = SPOTS[b]!; return `#ui .tc.skate .tb-${LAYOUT[b].key}{right:calc(var(--r) + ${s.r}px);bottom:calc(var(--b) + ${s.b}px);width:${s.size}px;height:${s.size}px}`; }).join('') + `#ui .tb-${LAYOUT.grind.key}{background:#4b2e83d9;border-color:var(--gold)}`;

/** What to call a button in a hint, on the device in use. */
export function buttonName(b: SkateButton, input: Pick<Input, 'label' | 'mode'>, m: Mode = input.mode) {
  const p = LAYOUT[b]; if (m === 'keys') return input.label(p.key, 'keys'); if (m === 'touch') return p.touch ?? (b === 'spinL' ? 'Swipe left' : 'Swipe right');
  return typeof p.pad === 'number' ? padName(p.pad) : p.pad.map(padName).join(' + ');
}
