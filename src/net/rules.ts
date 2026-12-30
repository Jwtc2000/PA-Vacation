/** The game's own numbers and formulas that the server checks online players against (server/book.js). This file only gathers them: `npm run rules` packs what is named here, and
 *  nothing else, into server/rules.gen.js, because the server cannot read TypeScript. A test fails when that file is out of date. */
export { START_MONEY, XP, PAY, SHOP, RESPRAY, levelOf } from '../game/econ.data';
export { PETS } from '../game/pets';
export { ALL as ALL_FISH, kind, bite, weigh, price, haul, makes, hooked, SPOTS, RODS, POT, SEA_POT, holds, potPlace } from '../regions/pa/trade/sea';
export { sell, over, stars, FEE, STAY, TEND } from '../regions/pa/trade/shop';
export { refund, grow, shrink, order, fulfil, book as line } from '../regions/pa/trade/stand';
export { mend } from '../regions/pa/trade/save';
export { HOMES, PIECES, WALLS, FLOORS, DYES, FOREVER, BACK, fits, frame, earned, owns } from '../regions/pa/trade/rooms';
export { WEEK } from '../regions/pa/trade/homes';
export { crate, BUYER } from '../regions/pa/trade/pier';
export { roll } from '../regions/pa/life/life';
export { SKILLS, levelAt, pay as skillPay } from '../regions/pa/life/skills';
export { draw as errands, EACH, STAMPS, CARD } from '../regions/pa/life/today';
export { draw as findsOn, kind as findKind, KINDS as FIND_KINDS, PAY as FIND_PAY, XP as FIND_XP, SET as FIND_SET } from '../regions/pa/life/finds';
export { slot as gathering, PAY as GATHER_PAY, XP as GATHER_XP, STAY as GATHER_STAY, NEAR as GATHER_NEAR } from '../regions/pa/life/gather';
export { SIGHTS, BONUS as SIGHTS_BONUS } from '../regions/pa/places';
export { HIKES } from '../regions/pa/nature/ground';
export { pay as hikePay } from '../regions/pa/nature/trails';
export { GIGS } from '../regions/pa/work';
export { AIR, airKm, shared as airStops, WIDE as AIR_WIDE, TALL as AIR_TALL } from '../regions/pa/planes/jobs';
export { TARGETS as JUMPS, RINGS as JUMP_RINGS } from '../regions/pa/planes/jump';
export { RACES } from '../regions/pa/races';
export { EGG_AT, EGG_WATER } from '../regions/pa/eggs/where';
export { realClock } from '../regions/live';
export { ROOSTS } from '../regions/pa/nature/roosts';
export { rests } from '../regions/pa/nature/ground';
