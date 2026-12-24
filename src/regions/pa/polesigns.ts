/** The shop signs that stand on their own along Port Angeles' main streets: lit cabinets on tall poles, boards with loose letters, panels shared by a row of shops, low signs on
 *  stone or timber, and three billboards. Where they stand, how large and how high they are and their ground colours were measured in street photos (tools/pa/read_shopsigns.py);
 *  tools/pa/make_shopsigns.py writes shopsigns.json. Every name, picture and line on them is ours. The `signfoot` prop under each post is what cars run into. */
import * as THREE from 'three';
import { REGION } from '../../core/region';
import { U } from '../../world/materials';
import { hash } from '../../world/types';
import { EMBLEMS, FACES, SHOPS, shopName } from '../../pa/brands';

/** x, z, turn, width, height, how high the lower edge is, build (see make_shopsigns.py), ground colour, then the names. */
export type PoleSign = [number, number, number, number, number, number, string, string, ...string[]];
type C2 = CanvasRenderingContext2D; type Emblem = keyof typeof EMBLEMS;
export const CELL = 256, COLS = 8, DEEP = .36, FAR = 700;
const INKS = ['#7a2230', '#1f5c4d', '#254a7c', '#8a4b1c', '#2c2f33', '#1f6c7a', '#9c3a24', '#3a3f7a'], PALE = '#f3f0e6';
/** The picture that goes with a trade, from the words in a shop's name. */
const TRADES: [RegExp, Emblem][] = [[/burger|drive-in/i, 'burger'], [/pizza|bbq|diner|grill|kitchen|bistro|trattoria|deli|subs/i, 'loaf'], [/taco|taqueria|cafe|coffee|espresso|bagel|donut/i, 'cup'], [/motel|inn|lodge/i, 'moon'], [/tire|auto|motor|transmission|body shop|car |cycle|fuel/i, 'wheel'],
  [/dental/i, 'tooth'], [/bank|credit|savings|financ|insur|title/i, 'dollar'], [/marin|harbor|boat/i, 'anchor'], [/fitness|yoga|physical|wellness/i, 'weight'], [/salon|hair|nail|beauty|jewel|yarn/i, 'flower'], [/garden|cannabis/i, 'leaf'], [/print|book|law|academy|school|museum|library|gallery|photo/i, 'book'], [/cloth|shop|store|thrift/i, 'coat'], [/tool|hardware|floor|repair/i, 'gear'], [/shoe/i, 'boot'], [/fish|marina|pho|teriyaki|sushi/i, 'fish']];
export const emblem = (n: string): Emblem | null => SHOPS[n]?.e ?? TRADES.find(t => t[0].test(n))?.[1] ?? null;
/** What the loose letters say. */
export const LETTERS: [RegExp, string[][]][] = [[/pizza|burger|bbq|diner|grill|taco|gong|kitchen|cafe|bistro/i, [['SOUP IS HOT', 'SO ARE WE', 'BRING NAPKINS'], ['CHOWDER FRIDAY', 'ALSO THE OTHER', 'SIX DAYS'], ['NOW FRYING', 'WHATEVER THE', 'BOAT BRINGS']]],
  [/motel|inn|lodge/i, [['VACANCY', 'DRY TOWELS', 'NICE FERRY VIEW'], ['HEAT WORKS', 'ASK ABOUT IT']]], [/tire|auto|motor/i, [['SNOW TIRES ARE IN', 'SO IS THE SNOW'], ['YOUR BRAKES', 'SAID TO CALL US']]], [/church/i, [['ALL ARE WELCOME', 'WET COATS TOO'], ['POTLUCK SUNDAY', 'BRING A DISH']]],
  [/bank|credit|savings|title|financ/i, [['FREE CALENDARS', 'WHILE 2 LAST'], ['46 DEGREES', 'DRIZZLE']]], [/./, [['OPEN IN THE RAIN', 'SO ALWAYS'], ['THANK YOU', 'FOR SHOPPING', 'IN TOWN'], ['WINTER HOURS', '10 TO DARK', 'SO 10 TO 4'], ['WE SAW THE SUN', 'ASK US WHEN'], ['GO RIDERS', 'SEE YOU FRIDAY']]]];
const pick = <T>(a: readonly T[], i: number, s = 0) => a[(hash(i, 40 + s) * a.length) | 0];

/** Ground and ink, from the colour the photo showed: strong colours stay, pale ones are white, and grey or dark ones take a colour of ours. */
export function tones(col: string, name: string, i: number): { bg: string; ink: string } {
  const own = SHOPS[name]?.c, c = new THREE.Color(col), h = { h: 0, s: 0, l: 0 }; c.getHSL(h, THREE.SRGBColorSpace);
  const v = parseInt(col.slice(1), 16), a = [v >> 16, v >> 8 & 255, v & 255], sat = (Math.max(...a) - Math.min(...a)) / 255;
  if (own) return h.l > .62 ? { bg: PALE, ink: own } : { bg: own, ink: PALE };
  if (h.l > .62 && sat < .3) return { bg: PALE, ink: pick(INKS, i) };
  if (sat > .16) { const d = new THREE.Color().setHSL(h.h, Math.min(.72, Math.max(.42, h.s)), h.l > .6 ? .8 : .32, THREE.SRGBColorSpace); return { bg: `#${d.getHexString()}`, ink: h.l > .6 ? '#5a2410' : PALE }; }
  return { bg: pick(INKS, i, 1), ink: PALE };
}
/** Words in at most n lines, as even as they go. */
export function wrap(t: string, n: number): string[] {
  const w = t.split(' '); let best = [t], len = t.length; const go = (k: number, l: string[]) => { if (k === w.length) { const m = Math.max(...l.map(s => s.length)); if (m < len || m === len && l.length < best.length) { best = l; len = m; } return; } for (let e = k + 1; e <= w.length; e++) if (l.length < n) go(e, [...l, w.slice(k, e).join(' ')]); }; go(0, []); return best;
}
const fit = (c: C2, t: string, x: number, y: number, w: number, h: number, font: string) => { c.font = font.replace(/[\d.]+px/, '100px'); const s = Math.min(w / c.measureText(t).width, h / 76); c.save(); c.translate(x, y); c.scale(s, s); c.fillText(t, 0, 4); c.restore(); };
const stamp = (c: C2, e: Emblem, x: number, y: number, s: number) => { c.save(); c.translate(x - s / 2, y - s / 2); c.scale(s / 24, s / 24); c.fill(new Path2D(EMBLEMS[e]), 'evenodd'); c.restore(); };
/** A name and its picture in a box, all in centimetres. */
function panel(c: C2, x: number, y: number, w: number, h: number, name: string, i: number, bg: string, ink: string, small = false) {
  c.fillStyle = bg; c.fillRect(x, y, w, h); c.fillStyle = ink; const t = shopName(name), e = emblem(name), f = FACES[SHOPS[name]?.f ?? pick(Object.keys(FACES) as (keyof typeof FACES)[], i, 2)], m = Math.min(w, h) * .09; let X = x + m, Y = y + m, W = w - 2 * m, H = h - 2 * m;
  if (e && !small) { if (W > H * 1.75) { const s = Math.min(H * .8, W * .26); stamp(c, e, X + s / 2, Y + H / 2, s); X += s * 1.15; W -= s * 1.15; } else { const s = Math.min(H * .4, W * .62); stamp(c, e, X + W / 2, Y + s / 2, s); Y += s * 1.1; H -= s * 1.1; } }
  const l = wrap(t, small ? 1 : W > H * 2.6 ? 2 : 3); l.forEach((s, k) => fit(c, s, X + W / 2, Y + (k + .5) * H / l.length, W, H / l.length * .84, f));
}
function letters(c: C2, x: number, y: number, w: number, h: number, name: string, i: number) {
  c.fillStyle = '#f4f2ea'; c.fillRect(x, y, w, h); const L = pick(LETTERS.find(l => l[0].test(shopName(name)))![1], i, 3), n = Math.max(3, L.length), r = h / n; c.fillStyle = '#c9c7bf'; for (let k = 1; k < n; k++) c.fillRect(x, y + k * r - 1, w, 1.6); c.fillStyle = '#1b1c1e';
  const o = (n - L.length) / 2; const F = '700 100px Overpass, "Arial Narrow", Arial, sans-serif'; c.font = F; const H = Math.min(r * .7, w * .9 / Math.max(...L.map(t => c.measureText(t).width)) * 76); L.forEach((t, k) => fit(c, t, x + w / 2, y + (k + o + .5) * r, w * 9, H, F)); // every letter comes out of the same box
}
/** A figure of a lit price sign, in strokes: across at the top, middle and foot, then the four uprights. */
const LIT = ['1011111', '0000101', '1110110', '1110101', '0101101', '1111001', '1111011', '1000101', '1111111', '1111101'];
export function price(c: C2, t: string, x: number, y: number, h: number, col: string) {
  const w = h * .5, b = h * .13, step = w * 1.42; c.fillStyle = col; let X = x;
  for (const q of t) { if (q === '.') { c.fillRect(X - step * .19, y + h - b, b, b); X += step * .16; continue; } const on = LIT[+q]; [[0, 0, w, b], [0, (h - b) / 2, w, b], [0, h - b, w, b], [0, 0, b, h / 2], [w - b, 0, b, h / 2], [0, h / 2, b, h / 2], [w - b, h / 2, b, h / 2]].forEach(([a, v, W, H], i) => { if (on[i] === '1') c.fillRect(X + a, y + v, W, H); }); X += step; }
}
/** Fuel, a dollar and tenths a gallon: every station within a few cents of the next. */
export const prices = (i: number) => [4.29, 4.59, 5.19].map((p, k) => (p + (hash(i, 61) * 3 | 0) * .1 + (k ? (hash(i, 62 + k) * 2 | 0) * .1 : 0)).toFixed(2));
/** A fuel station's sign: its name over the prices, or beside each other on a wide one. */
function fuel(c: C2, x: number, y: number, w: number, h: number, name: string, i: number, bg: string, ink: string) {
  const wide = w > h, top = h * (wide ? .5 : w > h * .7 ? .4 : .33), P = prices(i), W = ['REGULAR', 'PLUS', 'DIESEL']; c.fillStyle = PALE; c.fillRect(x, y, w, h); panel(c, x, y, w, top, name, i, bg, ink); const low = wide ? 0 : h * (w > h * .7 ? 0 : .13), r = (h - top - low) / (wide ? 1 : 3);
  P.slice(0, wide ? 2 : 3).forEach((p, k) => { const cw = wide ? w / 2 : w, X = x + (wide ? k * cw : 0), Y = y + top + (wide ? 0 : k * r), m = Math.min(cw, r) * .07; c.fillStyle = '#14171a'; c.fillRect(X + m, Y + m, cw - 2 * m, r - 2 * m); const hh = Math.min(r * .56, cw * .34), pw = hh * .5 * (1.42 * 3 + .16);
    c.fillStyle = PALE; fit(c, wide && k ? 'DIESEL' : W[k], X + cw / 2, Y + m + r * .13, cw * .7, r * .13, FACES.plain); price(c, wide && k ? P[2] : p, X + cw / 2 - pw / 2 - hh * .05, Y + r * .3, hh, k === 2 || wide && k ? '#5be08a' : '#ff5a3a'); });
  if (low) { c.fillStyle = bg; c.fillRect(x, y + h - low, w, low); c.fillStyle = ink; fit(c, 'SNACKS & BAIT', 0, y + h - low / 2, w * .84, low * .5, FACES.round); }
}
const ADS: [string, string[], Emblem][] = [['Puffin Flowers', ['SHE HAS NOTICED', 'THE LACK OF FLOWERS'], 'flower'], ['Cedar Outfitters', ['YES, IT WILL', 'RAIN AGAIN'], 'coat'], ['Orca Chicken', ['THE HEN', 'SAW NOTHING'], 'hen']];
export function face(c: C2, s: PoleSign, i: number, ad = 0) {
  const [, , , wm, hm, , k, col, ...names] = s, w = wm * 100, h = hm * 100, x = -w / 2, y = -h / 2, n = names[0] ?? '', t = tones(col, n, i); c.textAlign = 'center'; c.textBaseline = 'middle';
  if (k === 'B') { const [n, l, e] = ADS[ad % ADS.length], q = SHOPS[n]; c.fillStyle = q.c; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.arc(x + w * .8, y + h * .45, h * .62, 0, 7); c.fill(); c.fillStyle = '#f7d774'; stamp(c, e, x + w * .8, y + h * .42, h * .66); c.fillStyle = PALE; c.font = FACES.chunky.replace(/[\d.]+px/, '100px'); const big = Math.min(h * .24, w * .58 / Math.max(...l.map(t => c.measureText(t).width)) * 76); l.forEach((t, j) => fit(c, t, x + w * .33, y + h * (.22 + j * .27), w, big, FACES.chunky)); c.fillStyle = '#f7d774'; fit(c, q.n, x + w * .33, y + h * .8, w * .5, h * .16, FACES[q.f]); return; }
  if (k === 'W') { c.fillStyle = '#5d5346'; c.fillRect(x, y, w, h); c.fillStyle = '#e9d9a4'; c.beginPath(); c.ellipse(0, 0, w * .47, h * .46, 0, 0, 7); c.fill(); c.fillStyle = '#1d4a34'; c.beginPath(); c.ellipse(0, 0, w * .45, h * .43, 0, 0, 7); c.fill(); c.fillStyle = '#e9d9a4'; fit(c, 'WELCOME TO', 0, -h * .23, w * .42, h * .13, FACES.park); fit(c, 'Port Angeles', 0, h * .04, w * .78, h * .3, FACES.park); fit(c, 'MIND THE GULLS', 0, h * .27, w * .4, h * .09, FACES.plain); return; }
  if (k === 'V' || k === 'N') { c.fillStyle = '#4a3220'; c.fillRect(x, y, w, h); c.strokeStyle = '#efe6cf'; c.lineWidth = 3; c.strokeRect(x + 6, y + 6, w - 12, h - 12); c.fillStyle = '#efe6cf'; const l = wrap(n, 2); l.forEach((q, j) => fit(c, q, 0, y + h * ((k === 'V' ? .1 : .16) + (j + .5) * (k === 'V' ? .27 : .34)), w * .82, h * .22, FACES.park)); if (k === 'V') { c.beginPath(); for (const [a, b] of [[-.26, .24], [.08, .24], [.08, .17], [.26, .29], [.08, .41], [.08, .34], [-.26, .34]]) c.lineTo(a * w, b * h); c.fill(); } return; }
  if (!n) { c.fillStyle = '#eceae3'; c.fillRect(x, y, w, h); return; }                                       // an empty cabinet, as after a shop has closed
  if (n === 'For Lease') { c.fillStyle = PALE; c.fillRect(x, y, w, h); c.fillStyle = '#b3262a'; fit(c, 'FOR LEASE', 0, -h * .12, w * .84, h * .4, FACES.round); c.fillStyle = '#2c2f33'; fit(c, 'NICE VIEW OF THE RAIN', 0, h * .3, w * .8, h * .14, FACES.plain); return; }
  if (n === 'Log Yard Entrance') { c.fillStyle = PALE; c.fillRect(x, y, w, h); c.fillStyle = '#b3262a'; c.beginPath(); for (const [a, b] of [[-.44, -.16], [.3, -.16], [.3, -.32], [.46, .08], [.3, .48], [.3, .32], [-.44, .32]]) c.lineTo(a * w, b * h); c.fill(); c.fillStyle = PALE; fit(c, 'LOG YARD', -w * .06, h * .08, w * .62, h * .3, FACES.round); return; }
  if (k === 'OR') { c.fillStyle = '#f2c23c'; c.beginPath(); c.arc(0, 0, w / 2, 0, 7); c.fill(); const { bg, ink } = tones('#26345c', n, i); c.fillStyle = bg; c.beginPath(); c.arc(0, 0, w * .465, 0, 7); c.fill(); c.fillStyle = '#f2c23c'; stamp(c, emblem(n) ?? 'burger', 0, -h * .17, w * .36); c.fillStyle = ink; wrap(shopName(n), 2).forEach((q, j) => fit(c, q, 0, h * (.12 + j * .18), w * (.74 - j * .14), h * .155, FACES.chunky)); return; }
  if (k[1] === 'F') { fuel(c, x, y, w, h, n, i, t.bg, t.ink); return; }
  if (k[1] === 'C') { const m = h * .02, r = h / names.length; c.fillStyle = '#3a3d40'; c.fillRect(x, y, w, h); names.forEach((q, j) => { const u = j ? tones(j % 2 ? '#ffffff' : '#555555', q, i * 7 + j) : t; panel(c, x + m, y + j * r + m / 2, w - 2 * m, r - m, q, i * 7 + j, u.bg, u.ink, w > r * 3.4 && shopName(q).length < 16); }); return; }
  const r = k[1] === 'R' ? .55 : 1; panel(c, x, y, w, h * r, n, i, t.bg, t.ink); if (r < 1) letters(c, x, y + h * r, w, h * (1 - r), n, i);
  c.strokeStyle = t.ink; c.globalAlpha = .55; c.lineWidth = 2.5; c.strokeRect(x + 4, y + 4, w - 8, h * r - 8); c.globalAlpha = 1;
}

/** Everything as one mesh: corners, which way they face, place on the sheet, colour, and how much they glow after dark. */
export function build(at: PoleSign[], ground: (x: number, z: number) => number) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], glow: number[] = [], ix: number[] = [], rows = Math.ceil((at.length + 1) / COLS), C = new THREE.Color();
  const cell = (n: number, a: number, b: number) => [(n % COLS + (a * (CELL - 4) + 2) / CELL) / COLS, 1 - ((n / COLS | 0) + ((1 - b) * (CELL - 4) + 2) / CELL) / rows];
  at.forEach((s, i) => {
    const [x, z, r, w, h, foot, k, bg, ...names] = s, sn = Math.sin(r), cs = Math.cos(r), p = (a: number, y: number, o: number) => [x + cs * a + sn * o, y, z - sn * a + cs * o], n = (a: number, y: number, o: number) => [cs * a + sn * o, y, -sn * a + cs * o];
    const g0 = ground(x, z), y0 = g0 + foot, low = foot < 2, two = 'DMBWVN'.includes(k[0]), wood = k[1] === 'L' || 'VN'.includes(k), stone = k === 'M' || k === 'W', d = (wood ? .1 : stone ? .3 : k === 'B' ? .5 : DEEP) / 2;
    const quad = (q: number[][], m: number[], c: string, t?: number[][], e = 0) => { const o = pos.length / 3; C.set(c); q.forEach((v, j) => { pos.push(...v); nor.push(...m); uv.push(...(t ? t[j] : cell(0, .5, .5))); col.push(C.r, C.g, C.b); glow.push(e); }); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const box = (a: number, b: number, y: number, Y: number, o: number, O: number, c: string) => {
      for (const f of [1, -1]) { const q = f > 0 ? O : o, l = f > 0 ? a : b, m = f > 0 ? b : a; quad([p(l, y, q), p(m, y, q), p(m, Y, q), p(l, Y, q)], n(0, 0, f), c); const u = f > 0 ? b : a, v = f > 0 ? O : o, V = f > 0 ? o : O; quad([p(u, y, v), p(u, y, V), p(u, Y, V), p(u, Y, v)], n(f, 0, 0), c); }
      quad([p(a, Y, O), p(b, Y, O), p(b, Y, o), p(a, Y, o)], [0, 1, 0], c); quad([p(a, y, o), p(b, y, o), p(b, y, O), p(a, y, O)], [0, -1, 0], c);
    };
    const paint = wood ? '#5b4430' : pick(['#3b3f42', '#8d9293', '#2a2c2e', tones(bg, names[0] ?? '', i).bg, '#d9d8d2'], i, 5), rim = wood ? '#4a3626' : stone ? '#7d766a' : pick(['#33363a', '#b9bbb8', '#e4e2da'], i, 6);
    const t = wood ? .08 : k === 'B' ? .24 : Math.min(.2, .07 + w * .025 + foot * .008), top = low ? y0 + h : y0 + .05;
    if (stone) box(-w / 2 - .22, w / 2 + .22, Math.min(ground(...(([a, , b]) => [a, b] as const)(p(-w / 2, 0, 0))), g0, ground(...(([a, , b]) => [a, b] as const)(p(w / 2, 0, 0)))) - .3, y0, -d - .12, d + .12, '#8b8479');
    else if (k[0] === 'E') { const a = -w / 2 - .24, q = p(a, 0, 0); box(a - .22, a + .22, ground(q[0], q[2]) - .3, y0 + h + .35, -.26, .26, '#7d868c'); } // one broad column down its edge
    else for (const a of two ? [-.36 * w, .36 * w] : [0]) { const q = p(a, 0, 0), e = ground(q[0], q[2]) - .3; box(a - t, a + t, e, wood ? y0 + h + .12 : top, -t, t, paint); }
    if (k === 'B') { box(-w / 2, w / 2, y0 - .22, y0 - .14, -d - .8, d + .8, '#55595b'); for (const a of [-.4, -.13, .13, .4]) for (const f of [1, -1]) { const o = f * (d + .7), O = f * (d + .78); box(a * w - .04, a * w + .04, y0 - .14, y0 + .12, Math.min(o, O), Math.max(o, O), '#d8d8d2'); } }
    const E = k[1] === 'F' ? .8 : low ? .28 : k === 'B' ? .5 : names[0] === '' ? .25 : 1;
    if (k === 'OR') { const N = 28, R = w / 2, c = y0 + R; for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2, b = (j + 1) / N * Math.PI * 2, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)]; quad([p(R * A[0], c + R * A[1], d), p(R * A[0], c + R * A[1], -d), p(R * B[0], c + R * B[1], -d), p(R * B[0], c + R * B[1], d)], n((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0), rim);
      for (const f of [1, -1]) { const q = [[0, 0], A, B].map(([u, v]) => [p(R * u * f, c + R * v, f * d), cell(i + 1, .5 + u * .5, .5 + v * .5)]); quad([q[0][0], q[1][0], q[2][0], q[2][0]], n(0, 0, f), '#ffffff', [q[0][1], q[1][1], q[2][1], q[2][1]], E); } } return; }
    box(-w / 2, w / 2, y0, y0 + h, -d, d, rim); const m = wood ? 0 : .05;
    for (const f of [1, -1]) { const o = f * (d + .012 + (wood ? t - d + .01 : 0)), a = (w / 2 - m) * f; quad([p(-a, y0 + m, o), p(a, y0 + m, o), p(a, y0 + h - m, o), p(-a, y0 + h - m, o)], n(0, 0, f), '#ffffff', [cell(i + 1, 0, 0), cell(i + 1, 1, 0), cell(i + 1, 1, 1), cell(i + 1, 0, 1)], E); }
  });
  return { pos, nor, uv, col, glow, ix, rows };
}
export function sheet(at: PoleSign[], rows: number) {
  const can = document.createElement('canvas'); can.width = CELL * COLS; can.height = CELL * rows; const c = can.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, CELL, CELL); let ad = 0;
  at.forEach((s, i) => { const n = i + 1; c.save(); c.beginPath(); c.rect(n % COLS * CELL, (n / COLS | 0) * CELL, CELL, CELL); c.clip(); c.translate((n % COLS + .5) * CELL, ((n / COLS | 0) + .5) * CELL); c.scale((CELL - 4) / s[3] / 100, (CELL - 4) / s[4] / 100); face(c, s, i, s[6] === 'B' ? ad++ : 0); c.restore(); }); return can;
}
export async function polesigns(scene: THREE.Object3D, ground: (x: number, z: number) => number) {
  if (REGION.id !== 'pa') return; const r = await fetch(REGION.data + 'shopsigns.json'); if (!r.ok) throw new Error('Missing game data: shopsigns.json'); const at = (await r.json() as { at: PoleSign[] }).at, q = build(at, ground);
  await Promise.all(Object.values(FACES).map(f => document.fonts.load(f))).catch(() => { /* the plain system lettering will do */ });
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', q.pos, 3], ['normal', q.nor, 3], ['uv', q.uv, 2], ['color', q.col, 3], ['glow', q.glow, 1]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(q.ix);
  const t = new THREE.CanvasTexture(sheet(at, q.rows)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .5 });
  m.onBeforeCompile = s => {
    s.uniforms.uNight = U.uNight; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;varying float vGlow;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvGlow=glow;if(distance(cameraPosition.xz,position.xz)>${FAR}.)transformed=vec3(0.);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;varying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vGlow*(.04+uNight*1.1);/* lamps behind the plastic */');
  };
  const mesh = new THREE.Mesh(g, m); mesh.name = 'shop signs'; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
}
