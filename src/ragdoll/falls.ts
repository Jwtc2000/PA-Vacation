import { REGION } from '../core/region';

/** What it takes to knock the player off their feet, in metres a second: landing from a drop, riding into a wall, and being run into by somebody riding. Away from the campus it takes a really hard one;
 *  anything less is a stumble and a shake. The campus keeps the original's numbers. */
export const FALL = REGION.uw ? { drop: 11, wall: 7.5, board: 7, rider: 0, player: 3.5, again: 4, land: .82 } : { drop: 15, wall: 11, board: 11, rider: 5.5, player: 6.5, again: 8, land: .6 };
