/** Words the menus use that only fit the campus. A shared online world is a "campus" there and a "server" elsewhere (the title screen's Servers button, src/pa/brand.ts); the phone's shop and photo apps get local parody names. */
import { REGION } from '../core/region';
export const wordsOf = (uw: boolean) => uw ? { one: 'campus', One: 'Campus', many: 'campuses', Many: 'Campuses', shop: 'Dawgmart', insta: 'Instadawg', alone: 'You have campus to yourself now.', onThis: 'on this campus' } : { one: 'server', One: 'Server', many: 'servers', Many: 'Servers', shop: 'Strait Mart', insta: 'Instaclam', alone: 'You have the server to yourself now.', onThis: 'on this server' };
export const WORDS = wordsOf(REGION.uw);
