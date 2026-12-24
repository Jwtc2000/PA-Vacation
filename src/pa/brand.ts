/** PA-Vacation's own name on the loading and title screens. Upstream's NOTICE.md asks changed versions not to use the UW Simulator name or logo (CONTRIBUTING-PA.md rule 3). */
import { REGION } from '../core/region';
/** The big heading: the second line is drawn in gold. */
export const HEADING = 'PA<span>Vacation</span>';
/** Under the title screen's buttons. Keeps the credit to the original game (rule 2). */
export const FOOTER = 'Unofficial fan-made spin-off of UW Simulator by Ryan Panda. Not affiliated with the University of Washington or the City of Port Angeles.' + (REGION.id === 'edmonds' ? ' The ferry line is made up and has nothing to do with any real one.' : '');
/** The title screen's way back to the original game, opened in a new window. */
export const UW = { label: 'Return to UW', url: 'https://uwsimulator.com' };
/** In Port Angeles the title screen leaves out what only the campus has (UW Royale, the campus news) and calls the multiplayer rooms servers. */
export const HIDE_UW = !REGION.uw;
export const ROOMS = HIDE_UW ? 'Servers' : 'Campuses';
/** The credits' "Maps and measurements" line for Port Angeles and Edmonds, in place of the campus's City of Seattle one. */
export const PA_TERRAIN = REGION.id === 'edmonds' ? 'Building heights and terrain: U.S. Geological Survey lidar and 1 m elevation (3DEP, 2016 Western Washington) and OpenStreetMap. Building types, newer outlines and shop locations: Overture Maps Foundation.' : 'Building heights and terrain: U.S. Geological Survey lidar and 1 m elevation (3DEP, 2017 Olympic Peninsula) and OpenStreetMap. Building types, newer outlines and shop locations: Overture Maps Foundation. Street widths, sidewalks, driveways, street lights, poles and overhead wires: City of Port Angeles public maps.';
