// The windows of Port Angeles houses (src/regions/pa/houses.ts) and the front doors between them (src/regions/pa/porch.ts).
import { GAP, HOUSE_WALL, HOUSE_WINDOW, KINDS } from '../src/regions/pa/houses';
import { STYLES } from '../src/world/spec';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
/** A framed front door, 1.16 m wide, fits between two windows with their casings, and every window fits its storey and its place. */
export function windowsLeaveRoomForDoors() {
  ok(GAP >= 1.16 + 2 * .16, `${GAP} m between windows`); for (const [w, s, h, x, y] of KINDS) { ok(w <= STYLES.house.bay && w >= .6, `${w} m wide`); ok(s >= .6 && s + h > 1.9 && s + h <= 2.4, `from ${s} to ${s + h} m`); ok(Number.isInteger(x) && Number.isInteger(y) && x > 0 && y > 0, 'panes'); }
}
/** These run in the campus, whose shader must stay as it was. */
export function campusHousesStay() { ok(HOUSE_WINDOW === '' && HOUSE_WALL === '', 'the campus shader has Port Angeles windows'); ok(Object.keys(STYLES)[0] === 'house', 'houses.ts takes style 0 for a house'); }
