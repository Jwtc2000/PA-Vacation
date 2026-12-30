/** Leaf and needle pictures of our own, painted once when the game starts: bigleaf maple, red alder, cherry, fir and cedar sprays, and the garden shrubs of shrubs.ts.
 *  Each is one card's worth. Colours are those of the plant in June; the season tints them (seasons.ts). */
import * as THREE from 'three';
import { Rng } from '../../../world/types';

type Ctx = CanvasRenderingContext2D;
const canvas = (n: number, back: string) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d')!; x.fillStyle = back; x.fillRect(0, 0, n, n); x.lineCap = 'round'; return x; };
export const picture = (x: Ctx, flip = true) => { const t = new THREE.CanvasTexture(x.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = flip; return t; };
const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

/** A maple's leaf, stem at 0,0 and pointing up, l long: five lobes, each with a shoulder on both sides. */
export function mapleLeaf(x: Ctx, l: number) {
  const L = [[-2.05, .5], [-1.02, .82], [0, 1], [1.02, .82], [2.05, .5]], cy = -l * .28; x.beginPath(); x.moveTo(0, 0);
  L.forEach(([a, r], i) => {
    const p = (b: number, q: number) => [Math.sin(b) * q * l * .74, cy - Math.cos(b) * q * l * .74] as const; if (i) x.lineTo(...p(a - .5, .33)); // the notch between two lobes
    x.lineTo(...p(a - .26, r * .66)); x.lineTo(...p(a - .1, r * .74)); x.lineTo(...p(a, r)); x.lineTo(...p(a + .1, r * .74)); x.lineTo(...p(a + .26, r * .66));
  }); x.closePath(); x.fill(); x.beginPath(); for (const [a, r] of L) { x.moveTo(0, cy * .5); x.lineTo(Math.sin(a) * r * l * .6, cy - Math.cos(a) * r * l * .6); } x.stroke();
}
/** A plain leaf: `w` is its width to its length, `teeth` how saw-edged it is. */
export function ovalLeaf(x: Ctx, l: number, w = .6, teeth = 0) {
  x.beginPath(); x.moveTo(0, 0); const n = teeth ? 9 : 7, side = (s: number) => { for (let i = 1; i <= n; i++) { const t = s > 0 ? i / n : 1 - i / n, q = Math.sin(Math.PI * t ** .8) * w * l * .5; if (teeth && i < n) x.lineTo(s * (q + teeth * l), -l * (t - s * .02)); x.lineTo(s * q, -l * t); } };
  side(1); side(-1); x.closePath(); x.fill(); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -l * .92); x.stroke();
}
/** Leaves thrown over a round card in layers, dark ones at the back and lit ones on top. */
function clump(n: number, seed: number, back: string, layers: number, each: number, one: (x: Ctx, R: Rng, k: number) => void) {
  const x = canvas(n, back), R = new Rng(seed); for (let k = 0; k < layers; k++) for (let i = 0; i < each; i++) { const a = R.r(0, 6.283), d = Math.sqrt(R.n()) * n * (.43 - k * .015); x.save(); x.translate(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d); x.rotate(R.r(0, 6.283)); one(x, R, k / Math.max(1, layers - 1)); x.restore(); } return x;
}
const lit = (x: Ctx, R: Rng, k: number, h: number, s: number, lo: number, hi: number) => { const l = lo + (hi - lo) * k + R.r(-3, 3), q = h + R.r(-7, 9); x.fillStyle = hsl(q, s + R.r(-5, 6), l); x.strokeStyle = hsl(q - 6, s, l + 11, .55); x.lineWidth = 1.3; };

export const maplePic = () => picture(clump(512, 7, hsl(82, 32, 26, 0), 4, 68, (x, R, k) => { lit(x, R, k, 83, 38, 16, 37); mapleLeaf(x, R.r(36, 58)); }));
export const alderPic = () => picture(clump(512, 19, hsl(92, 28, 24, 0), 4, 120, (x, R, k) => { lit(x, R, k, 92, 30, 15, 34); ovalLeaf(x, R.r(26, 40), .68, .035); }));
export const cherryPic = () => picture(clump(512, 31, hsl(88, 32, 25, 0), 4, 120, (x, R, k) => { lit(x, R, k, 88, 34, 16, 35); ovalLeaf(x, R.r(28, 42), .46, .02); }));
export const blossomPic = () => picture(clump(512, 43, hsl(342, 50, 86, 0), 3, 105, (x, R, k) => {
  const l = R.r(12, 18); x.fillStyle = hsl(342 + R.r(-6, 8), 55 + R.r(-15, 20), 76 + k * 13 + R.r(-3, 3)); for (let i = 0; i < 5; i++) { x.rotate(1.2566); x.beginPath(); x.ellipse(0, l * .62, l * .42, l * .6, 0, 0, 7); x.fill(); } x.fillStyle = hsl(338, 45, 55); x.beginPath(); x.arc(0, 0, l * .16, 0, 7); x.fill();
}));

/** Where the two sprays are in sprayPic, as left, right, stem end and tip (0 is the top of the picture). */
export const SPRAY = [[.02, .48, .02, .98], [.54, .98, .02, .72]];
/** Flat sprays of an evergreen, stem end up. A fir's needles stand along straight twigs; a cedar's are scales on drooping, branching lace. Greyish and dark where it meets the tree, where no light gets in. */
export function sprayPic(cedar: boolean) {
  const n = 512, x = canvas(n, hsl(105, 12, 34, 0)), R = new Rng(cedar ? 57 : 53);
  for (const [u0, u1, v0, v1] of SPRAY) {
    const cx = (u0 + u1) / 2 * n, top = v0 * n, len = (v1 - v0) * n, wide = (u1 - u0) * n / 2, N = Math.round(len / (cedar ? 27 : 31)), shade = (y: number) => .5 + .5 * Math.min(1, (y - top) / len * 1.6);
    const tuft = (ax: number, ay: number, bx: number, by: number, k: number) => { // one twig with what grows on it
      const L = Math.hypot(bx - ax, by - ay), q = Math.atan2(by - ay, bx - ax), m = Math.round(L / (cedar ? 3.4 : 2.5)); x.strokeStyle = hsl(32, 16, 24 * shade(ay)); x.lineWidth = 2; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
      for (let i = 0; i < m; i++) { const t = (i + .5) / m, px = ax + (bx - ax) * t, py = ay + (by - ay) * t, l = (cedar ? 13 - 7 * t : 13 - 4 * t) * k, s = shade(py); for (const e of [1, -1]) { const w = q + e * (cedar ? R.r(.45, .75) : R.r(.75, 1.15)); x.strokeStyle = hsl((cedar ? 86 : 106) + R.r(-9, 9), 26 + R.r(-4, 6), (cedar ? 26 : 29) * s + R.r(-6, 9) + t * 5); x.lineWidth = cedar ? 3.4 : 1.9; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(w) * l, py + Math.sin(w) * l); x.stroke(); } }
    };
    for (let i = 0; i < N; i++) { const t = i / N, y = top + t * len * .9, reach = wide * Math.min(1, .35 + t * 2.6) * (1 - t) ** .55 * (i % 3 ? R.r(.72, 1) : R.r(.45, .7)); for (const s of [1, -1]) { const ey = y + reach * (cedar ? .75 : .58); if (reach < 10) continue; const K = Math.min(1, reach / 46), bx = cx + s * reach * .93, by = Math.min(top + len - 8, ey); tuft(cx, y, bx, by, K); if (reach > 44) for (const [q, e] of [[.4, 1], [.62, -1]]) { const px = cx + (bx - cx) * q, py = y + (by - y) * q, w = Math.atan2(by - y, bx - cx) + s * e * .62, l = reach * (.62 - q * .45); tuft(px, py, px + Math.cos(w) * l, Math.min(top + len - 8, py + Math.sin(w) * l), K * .85); } } }
    tuft(cx, top, cx, top + len - 12, 1); x.strokeStyle = hsl(30, 16, 20); x.lineWidth = 4; x.beginPath(); x.moveTo(cx, top); x.lineTo(cx, top + len * .8); x.stroke();
  } return picture(x, false);
}
/** One frond of a sword fern, foot at the bottom: up to a hundred narrow blades on a brown rib, longest a third of the way up. */
export function frondPic() {
  const n = 512, x = canvas(n, hsl(104, 32, 24, 0)), R = new Rng(71), rib = (t: number) => n / 2 + Math.sin(t * 2.2) * 5;
  for (let i = 0; i < 58; i++) { const t = .07 + i / 58 * .92, y = n * (1 - t), l = n * .43 * Math.sin(Math.PI * Math.min(1, (t * .93 + .1) ** .72)) ** .8 + 6; for (const s of [1, -1]) { x.save(); x.translate(rib(t), y + (s > 0 ? 2 : -2)); x.rotate(s * R.r(1.12, 1.3)); const L = 26 + R.r(-5, 7) + t * 6; x.fillStyle = hsl(103 + R.r(-7, 7), 34, L); x.strokeStyle = hsl(98, 30, L + 9, .7); x.lineWidth = 1; ovalLeaf(x, l, Math.min(.5, 11 / l), .012); x.restore(); } }
  x.strokeStyle = hsl(30, 34, 25); x.lineWidth = 5; x.beginPath(); for (let i = 0; i <= 20; i++) x.lineTo(rib(i / 20), n * (1 - i / 21)); x.stroke(); return picture(x);
}
/** Shrubs: broad shiny salal, holly-edged Oregon grape (yellow flowers in spring), small round snowberry (white berries from autumn on) and red-flowering currant. */
export const salalPic = () => picture(clump(512, 83, hsl(104, 34, 20, 0), 4, 44, (x, R, k) => { lit(x, R, k, 106, 28, 12, 30); ovalLeaf(x, R.r(46, 66), .62, 0); }));
export const grapePic = (bloom = false) => picture(clump(512, 89, hsl(112, 26, 20, 0), 3, 17, (x, R, k) => {
  if (bloom && k === 1 && R.n() < .22) { for (let i = 0; i < 26; i++) { x.fillStyle = hsl(50 + R.r(-4, 4), 82, 52 + R.r(-8, 8)); x.beginPath(); x.arc(R.r(-9, 9), R.r(-26, 26), R.r(3, 5), 0, 7); x.fill(); } return; }
  const red = R.n() < .045; lit(x, R, k, red ? 18 : 122, red ? 40 : 24, 13, 30); const f = x.fillStyle, s = x.strokeStyle; for (let i = 0; i < 4; i++) for (const e of [1, -1]) { x.save(); x.translate(0, -i * 24); x.rotate(e * 1.15); x.fillStyle = f; x.strokeStyle = s; ovalLeaf(x, 44 - i * 3, .5, .07); x.restore(); } x.save(); x.translate(0, -92); ovalLeaf(x, 40, .5, .07); x.restore(); x.strokeStyle = hsl(20, 30, 25); x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, 12); x.lineTo(0, -94); x.stroke();
}));
export const snowberryPic = (berries = false) => picture(clump(512, 97, hsl(100, 22, 28, 0), 4, 66, (x, R, k) => { lit(x, R, k, 104, 22, 18, 40); ovalLeaf(x, R.r(26, 38), .74, 0); if (berries && k > .6 && R.n() < .16) for (let i = 0; i < 4; i++) { x.fillStyle = hsl(70, 12, 88 + R.r(-6, 4)); x.beginPath(); x.arc(R.r(-9, 9), R.r(-9, 9), R.r(5, 7), 0, 7); x.fill(); } }));
export const currantPic = (bloom = false) => picture(clump(512, 101, hsl(92, 28, 25, 0), 4, 40, (x, R, k) => {
  if (bloom && k > .6 && R.n() < .16) { for (let i = 0; i < 22; i++) { const t = i / 22; x.fillStyle = hsl(342 + R.r(-6, 8), 62, 52 + R.r(-10, 12)); x.beginPath(); x.arc(R.r(-9, 9) * (1 - t * .6), t * 46, R.r(3, 5.5), 0, 7); x.fill(); } return; } lit(x, R, k, 92, 28, 16, 35); mapleLeaf(x, R.r(40, 58));
}));
/** Small leaves without a colour of their own, for bushes that take theirs from a street photo. */
export const palePic = () => picture(clump(512, 113, hsl(80, 5, 46, 0), 4, 150, (x, R, k) => { lit(x, R, k, 80, 6, 34, 78); ovalLeaf(x, R.r(17, 27), .6, 0); }));
/** Garden evergreens that grow into trees: holly, laurel, old rhododendrons. Loose at the rim, so that a crown shows leaves and not round clumps. */
export const laurelPic = () => picture(clump(512, 127, hsl(98, 34, 22, 0), 3, 84, (x, R, k) => { lit(x, R, k, 98, 34, 15, 37); ovalLeaf(x, R.r(28, 46), .5, 0); }));
