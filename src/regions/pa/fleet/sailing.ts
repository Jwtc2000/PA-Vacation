/** When the Victoria ferry is where. Plain functions of a clock, like the buses in ../transit.ts: every player sees the same ship at the same place,
 *  and it keeps Port Angeles time. The sailing times are the published ones for autumn 2026; the rest of the year repeats the nearest pattern. */

/** Port calls in seconds after midnight: when it arrives and when it leaves. A stay with leave < arrive lasts overnight. */
export type Call = [number, number];
const h = (a: number, m = 0) => a * 3600 + m * 60;
const TWO: Call[] = [[h(12), h(14)], [h(17, 30), h(8, 20)]], THREE_: Call[] = [[h(12), h(12, 45)], [h(16, 30), h(17, 15)], [h(21), h(8, 20)]];
/** In high summer the ship spends the night in Victoria. */
const FOUR: Call[] = [[h(7, 40), h(8, 20)], [h(12), h(12, 45)], [h(16, 30), h(17, 15)], [h(21), h(21, 30)]];
/** Port calls on a date, given as month times 100 plus day. Published: 15 Aug to 3 Jan. The others are a guess at the same pattern. */
export const calls = (md: number): Call[] => md >= 1013 || md < 313 ? TWO : md >= 910 || md < 615 ? THREE_ : FOUR;

/** The ship's middle when it is tied up, and its heading (atan2(dx, dz), the game's yaw): from the aerial photograph, stern to the ramp (landmarks/ferryhall.ts). Our ship is squarer aft than the real one, so it lies 3 m farther out. */
export const BERTH = { x: 37.7, z: -445.4, yaw: Math.atan2(43.4, -86) };
const F = [Math.sin(BERTH.yaw), Math.cos(BERTH.yaw)];
/** The way out: straight ahead off the berth, then OpenStreetMap's ferry line past the end of Ediz Hook and into the Strait. */
const WAY: [number, number][] = [[BERTH.x, BERTH.z], [BERTH.x + F[0] * 90, BERTH.z + F[1] * 90], [BERTH.x + F[0] * 180, BERTH.z + F[1] * 180], [222.9, -716.5], [469.4, -955.1], [803.5, -1129.1], [1500, -1240], [2190.5, -1389.6], [2779.8, -1733.6], [3140.9, -2305.6], [3251.9, -2918.2], [3100, -5700]];
/** The path as points every few metres, so that the ship turns smoothly. */
const PATH = (() => { const o: [number, number, number][] = []; let s = 0; for (let i = 0; i < WAY.length - 1; i++) { const p = [WAY[Math.max(0, i - 1)], WAY[i], WAY[i + 1], WAY[Math.min(WAY.length - 1, i + 2)]], n = Math.ceil(Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]) / 12); for (let j = 0; j < n; j++) { const t = j / n, c = (k: 0 | 1) => { const m1 = (p[2][k] - p[0][k]) / 2, m2 = (p[3][k] - p[1][k]) / 2, d = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]), a = d / (Math.hypot(p[2][0] - p[0][0], p[2][1] - p[0][1]) / 2 || 1), b = d / (Math.hypot(p[3][0] - p[1][0], p[3][1] - p[1][1]) / 2 || 1); return (2 * t ** 3 - 3 * t * t + 1) * p[1][k] + (t ** 3 - 2 * t * t + t) * m1 * a + (3 * t * t - 2 * t ** 3) * p[2][k] + (t ** 3 - t * t) * m2 * b; }, q: [number, number] = [c(0), c(1)]; if (o.length) s += Math.hypot(q[0] - o[o.length - 1][0], q[1] - o[o.length - 1][1]); o.push([q[0], q[1], s]); } } return o; })();
const END = PATH[PATH.length - 1][2];
/** Where the ship is `s` metres out from its berth, and the way the path runs there (heading out). */
export function along(s: number) { s = Math.min(Math.max(s, 0), END - 1); let lo = 1, hi = PATH.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (PATH[m][2] < s) lo = m + 1; else hi = m; } const at = (i: number) => { const a = PATH[Math.max(0, i - 1)], b = PATH[Math.min(PATH.length - 1, i + 1)]; return Math.atan2(b[0] - a[0], b[1] - a[1]); }; const a = PATH[lo - 1], b = PATH[lo], k = (s - a[2]) / (b[2] - a[2] || 1), y0 = at(lo - 1); let dy = at(lo) - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, yaw: y0 + dy * k }; }

/** 15 knots, and the seconds it takes to reach them. */
const V = 7.7, UP = 150;
const out = (t: number) => t < UP ? V * t * t / (2 * UP) : V * UP / 2 + V * (t - UP);
/** Arriving: it stops TURN metres off the berth, swings round in SWING seconds, and backs in over BACK seconds. */
const TURN = 185, SWING = 110, BACK = 170;
const soft = (k: number) => k * k * (3 - 2 * k);
export interface Ship { x: number; z: number; yaw: number; /** Metres a second through the water, negative going astern. */ v: number; docked: boolean }
/** The ship at `sec` seconds after midnight on a date, or null while it is out of sight in the Strait or in Victoria. */
export function shipAt(sec: number, md: number): Ship | null {
  const C = calls(md);
  for (const [arr, dep] of C) {
    if (arr < dep ? sec >= arr && sec < dep : sec >= arr || sec < dep) return { ...BERTH, v: 0, docked: true };
    const u = sec - dep; if (u >= 0 && out(u) < END) { const s = out(u); return { ...along(s), v: Math.min(V, V * u / UP), docked: false }; }
    const t = arr - sec; if (t <= 0) continue;
    if (t < BACK) { const s = TURN * (1 - soft(1 - t / BACK)), k = 1 - t / BACK; return { ...along(s), v: -TURN * 6 * k * (1 - k) / BACK, docked: false }; }
    if (t < BACK + SWING) { const p = along(TURN), k = soft(1 - (t - BACK) / SWING); return { ...p, yaw: p.yaw + Math.PI * (1 - k), v: 0, docked: false }; }
    const w = t - BACK - SWING, s = TURN + out(w); if (s < END) { const p = along(s); return { ...p, yaw: p.yaw + Math.PI, v: Math.min(V, V * w / UP), docked: false }; }
  }
  return null;
}
