/** The game's own name and mark. Upstream's NOTICE.md asks changed versions not to use the UW Simulator name or logo (CONTRIBUTING-PA.md rule 3).
 *  The repository is still called PA-Vacation. */
import { REGION } from '../core/region';
import { mark } from './logo';
export const NAME = 'Strait Up: Port Angeles';
/** The big heading on the loading and title screens: the mark, the name, and the place under it. */
export const HEADING = `${mark()}<b>Strait <i>Up</i></b><span>Port Angeles</span>`;
/** Under the title screen's buttons. Keeps the credit to the original game (rule 2). */
export const FOOTER = 'Unofficial fan-made spin-off of UW Simulator by Ryan Panda. Not affiliated with the University of Washington or the City of Port Angeles.' + (REGION.id === 'edmonds' ? ' The ferry line is made up and has nothing to do with any real one.' : '');
/** The original game: where its name in the footer's credit leads. */
export const ORIGINAL = 'https://uwsimulator.com';
/** The title screen leaves out what only the campus has (UW Royale, the campus news) and calls the multiplayer rooms servers. Always on in the game; off only in tests, which run without a page. */
export const HIDE_UW = !REGION.uw;
/** The title screen's classes: Port Angeles lays it out its own way (title.css). */
export const TITLE = HIDE_UW ? 'title paTitle' : 'title';
export const ROOMS = HIDE_UW ? 'Servers' : 'Campuses';
/** The credits' "Maps and measurements" line for Port Angeles and Edmonds, in place of the campus's City of Seattle one. */
export const PA_TERRAIN = REGION.id === 'edmonds' ? 'Building heights and terrain: U.S. Geological Survey lidar and 1 m elevation (3DEP, 2016 Western Washington) and OpenStreetMap. Building types, newer outlines and shop locations: Overture Maps Foundation.' : 'Building heights and terrain: U.S. Geological Survey lidar and 1 m elevation (3DEP, 2017 Olympic Peninsula) and OpenStreetMap. Building types, newer outlines and shop locations: Overture Maps Foundation. Street widths, sidewalks, driveways, street lights, poles and overhead wires: City of Port Angeles public maps.';
/** Lines of the credits page. The original's makers come first and keep their wording (rule 2). */
export const TYPE = 'National Park by the National Park Project authors, Overpass by the Overpass Project authors, and Bricolage Grotesque by Mathieu Triay, all under the SIL Open Font License.';
export const MADE = `UW Simulator was made by Ryan Panda, with help from Arya Gummadi (bulkypanda) and m00grin. ${NAME} is a spin-off of it, built on its code. They do not make, endorse or support it.`;
export const SMALL_PRINT = 'Unofficial parody. Not affiliated with or endorsed by the University of Washington, the City of Port Angeles, Clallam County or the National Park Service. Every person, shop and brand in the game is fictional.';
