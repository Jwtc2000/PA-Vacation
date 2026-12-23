/** What the buttons are called on a controller and on the touch screen. No imports from the game, so core/input.ts can use it. */
import type { Action } from '../core/input';
const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→'];
export const padName = (i: number) => PAD_NAMES[i] ?? '?';
/** Actions with a button on the screen, as written on it. The rest are behind the ••• button. */
export const TOUCH_NAMES: Partial<Record<Action, string>> = { fwd: 'Stick', back: 'Stick', left: 'Stick', right: 'Stick', sprint: 'Run', jump: 'Jump', crouch: 'Crouch', flip: 'Flip', use: 'Use', ride: 'Ride', sab: 'Grab', phone: 'Phone', map: 'Minimap', cam: 'View', horn: 'Horn', walk: 'Down', cancel: 'Menu' };
