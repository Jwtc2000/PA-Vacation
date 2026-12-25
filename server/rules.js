// PA-Vacation: the numbers and names behind the player rules (public/terms.html). The game, the server and the page's test all read them here.

/** The date of the rules. Changing it asks every player to agree again, so change it whenever the rules or the terms change in a way that matters. */
export const RULES = '2026-12-25';
/** Where a player writes to when a decision about them looks wrong. */
export const CONTACT = 'jwtc2k@gmail.com';
/** What a report can be for. */
export const WHY = ['underage', 'harassment', 'threats', 'hate', 'sexual', 'private', 'voice', 'cheating', 'other'];
/** What the owner can do about a player, mildest first, and how long it lasts when nothing else is said. */
export const HOUR = 3600000, DAY = 24 * HOUR, MUTE = DAY, BAN = 7 * DAY, HOLD = 365 * DAY;
/** The longest a mute, a timed closure or a hold can be. */
export const LONGEST = 5 * 365 * DAY;
