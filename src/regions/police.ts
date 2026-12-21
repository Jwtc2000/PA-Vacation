/** Who chases you in each region (src/game/security.ts): campus security on the campus, the Port Angeles Police Department (PAPD) in Port Angeles.
 *  Names only: no badges, patches or city marks (CONTRIBUTING-PA rule 14). */
import { REGION } from '../core/region';
export interface Police { /** Starts a sentence: "… saw that." */ who: string; /** The patrol car's name. */ car: string; /** The nemesis's last rank. */ top: string; /** The nemesis's last catch line. */ mine: string }
export const policeOf = (uw: boolean): Police => uw ? { who: 'Security', car: 'campus patrol car', top: 'Supreme Chief of Campus Justice', mine: 'This campus is mine. MINE.' } : { who: 'The PAPD', car: 'PAPD patrol car', top: 'Supreme Chief of Port Angeles Police', mine: 'This town is mine. MINE.' };
export const POLICE: Police = policeOf(REGION.uw);
