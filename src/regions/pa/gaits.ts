/** Port Angeles: more ways to walk down a street, recorded from the same actor as the rest (tools/pa/make_moves.py). */
import { REGION } from '../../core/region';
const MORE = ['Walk_Easy', 'Walk_Back', 'Walk_Phone'];
/** The crowd's walks and how many pictures of each it keeps. */
export const gaitLoops: [string, number][] = REGION.uw ? [] : MORE.map(n => [n, 24]);
/** The names a new walker picks from, on top of the original's. */
export const gaits = REGION.uw ? [] : MORE;
