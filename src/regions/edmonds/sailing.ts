/** The Edmonds to Kingston sailing times of autumn 2026 (20 September to 26 December; the rest of the year repeats them), for the boards at the terminal and for
 *  where the second boat is. Plain functions of the clock, so every player sees the same. The boat at the Edmonds ramp waits for you instead of keeping to this. */

/** Days are 0 Monday to 6 Sunday. A list of times, and the days that each odd one runs. */
type Trip = [string, number[]?];
const WEEK = [0, 1, 2, 3, 4], SIX = [0, 1, 2, 3, 4, 5], END = [4, 5, 6], FS = [4, 6];
const E: Trip[] = [['5:35', SIX], ['6:15', WEEK], ...'7:10 7:55 8:50 9:35 10:20 11:05 11:55 12:40 13:35 14:25 15:15 15:55 16:45 17:25 18:15 19:00 19:40 20:30 21:05'.split(' ').map(t => [t] as Trip), ['21:50', END], ['22:25'], ['23:10', FS], ['23:45']];
const K: Trip[] = [['4:45', SIX], ['5:30', WEEK], ...'6:25 7:00 7:55 8:40 9:35 10:20 11:05 11:55 12:45 13:30 14:30 15:10 16:00 16:40 17:30 18:10 19:00 19:45 20:20'.split(' ').map(t => [t] as Trip), ['21:10', END], ['21:40'], ['22:30', FS], ['23:10']];
const secs = (t: string) => { const [h, m] = t.split(':'); return +h * 3600 + +m * 60; };
/** Departures on a weekday, in seconds after midnight. */
export const sails = (from: 'edmonds' | 'kingston', dow: number) => (from === 'edmonds' ? E : K).filter(t => !t[1] || t[1].includes(dow)).map(t => secs(t[0]));
/** The next n departures from Edmonds: seconds after today's midnight (more than 86400 is tomorrow). */
export function next(sec: number, dow: number, n = 4) { return [...sails('edmonds', dow), ...sails('edmonds', (dow + 1) % 7).map(t => t + 86400)].filter(t => t > sec).slice(0, n); }
/** 14:25 as 2:25 PM. */
export const clock12 = (t: number) => { const m = Math.round(t / 60) % 1440, h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

/** The crossing takes half an hour; the way across in map metres, from just off Edmonds to Kingston. */
export const CROSS = 1800;
const WAY: [number, number][] = [[-560, 60], [-1700, 210], [-4800, 1150], [-8150, 2060]];
const LEG = WAY.slice(1).map((p, i) => Math.hypot(p[0] - WAY[i][0], p[1] - WAY[i][1])), LEN = LEG.reduce((a, b) => a + b, 0);
/** The second boat's place and heading, or null when none is under way. It keeps clear of the ramp, where the first boat lies. */
export function sister(sec: number, dow: number): { x: number; z: number; yaw: number } | null {
  for (const [from, dir] of [['kingston', -1], ['edmonds', 1]] as const) for (const t of sails(from, dow)) {
    const u = (sec - t) / CROSS; if (u < 0 || u > 1) continue; let d = (dir > 0 ? u : 1 - u) * LEN; if (d < 640) continue;
    for (const [i, l] of LEG.entries()) { if (d > l && i < LEG.length - 1) { d -= l; continue; } const a = WAY[i], b = WAY[i + 1], k = d / l; return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, yaw: Math.atan2((b[0] - a[0]) * dir, (b[1] - a[1]) * dir) }; }
  }
  return null;
}
