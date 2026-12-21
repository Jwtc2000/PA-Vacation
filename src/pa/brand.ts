/** PA-Vacation's own name on the loading and title screens. Upstream's NOTICE.md asks changed versions not to use the UW Simulator name or logo (CONTRIBUTING-PA.md rule 3). */
import { REGION } from '../core/region';
/** The big heading: the second line is drawn in gold. */
export const HEADING = 'PA<span>Vacation</span>';
/** Under the title screen's buttons. Keeps the credit to the original game (rule 2). */
export const FOOTER = 'Unofficial fan-made spin-off of UW Simulator by Ryan Panda. Not affiliated with the University of Washington or the City of Port Angeles.';
/** The title screen's way back to the original game, opened in a new window. */
export const UW = { label: 'Return to UW', url: 'https://uwsimulator.com' };
/** In Port Angeles the title screen leaves out what only the campus has (UW Royale, the campus news) and calls the multiplayer rooms servers. */
export const HIDE_UW = !REGION.uw;
export const ROOMS = HIDE_UW ? 'Servers' : 'Campuses';
