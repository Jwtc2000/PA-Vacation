/** Playing an event on any day, from the Events page. It is this player's own choice: nobody else's sky, snow or festival changes, online or alone, and nothing of it is saved.
 *  The real dates stay what the calendar says and pay extra (common.ts). No import of the game here, because the shaders' side (snow.ts) reads it too. */
import { ridgeSnow, SHOW, showAt, when, type EventId } from './calendar';

/** What can be played: the events, and the marmots of Hurricane Ridge, who sleep outside the summer. */
export type Treat = EventId | 'marmot';
let now: Treat | null = null;
export const visiting = () => now;
export const visit = (t: Treat | null) => { now = t; };

/** Whether an event is there for this player: on its own days, or because they asked for it. Snow and marmots don't share the ridge: whichever was asked for has it. */
export const active = (id: EventId, ms: number) => now === id || when(id, ms).on && !(id === 'snow' && now === 'marmot');
/** Meters of snow line and all, as in calendar.ts, for this player. */
export const snowAt = (ms: number, y: number) => ridgeSnow(ms, y, active('snow', ms));

/** The show someone asks for is the last four minutes of the big one, finale included. */
export const ENCORE = 4 * 60;
/** Seconds into the show for someone who started it `ran` seconds ago (null when they didn't), or -1. The real one goes first. */
export function showFor(ms: number, ran: number | null) { const t = showAt(ms); return t >= 0 || ran === null ? t : ran < ENCORE + 12 ? SHOW - ENCORE + ran : -1; }

/** The hour of the day a treat is best seen at. Fireworks need the dark; creeks, slopes and marmots need daylight, which is only brought when it is dark. */
export const bestHour = (t: Treat, dark: boolean): number | null => t === 'fourth' ? dark ? null : 22 : t === 'crab' || t === 'ice' || t === 'fair' ? null : t === 'dip' ? dark ? 10 : null : dark ? 13 : null;
