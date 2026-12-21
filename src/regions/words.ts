/** Words the menus use that only fit the campus. A shared online world is a "campus" there and a "room" elsewhere; the phone's shop and photo apps get local parody names. */
import { REGION } from '../core/region';
export const wordsOf = (uw: boolean) => uw ? { one: 'campus', One: 'Campus', many: 'campuses', Many: 'Campuses', shop: 'Dawgmart', insta: 'Instadawg', alone: 'You have campus to yourself now.', onThis: 'on this campus' } : { one: 'room', One: 'Room', many: 'rooms', Many: 'Rooms', shop: 'Strait Mart', insta: 'Instaclam', alone: 'You have the room to yourself now.', onThis: 'in this room' };
export const WORDS = wordsOf(REGION.uw);
