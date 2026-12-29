/** The faces of highway signs with more than words on them: route markers, arrows, warning diamonds with a road drawn on, striped markers at a bridge. Drawn after the public-domain designs of the
 *  federal and the state's sign manuals, each for a board of the plan (boards.ts); `t` holds the words that change. Upright on the sheet; a diamond is the square's inscribed one. */
type X2 = CanvasRenderingContext2D;
const W = '#e9ebe6', K = '#17191a', G = '#0f7a4d', Y = '#e3a51a', FONT = 'Overpass, "Highway Gothic", "Arial Narrow", Arial, sans-serif';
const text = (x: X2, s: string, cx: number, cy: number, h: number, w: number, c = W) => { x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${h * 1.38}px ${FONT}`; x.fillText(s, cx, cy + h * .06, w); };
const poly = (x: X2, p: number[], c: string) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); x.fill(); };
const way = (x: X2, p: number[], w: number, c = K) => { x.strokeStyle = c; x.lineWidth = w; x.lineJoin = 'miter'; x.lineCap = 'butt'; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
/** An arrow of length l round (cx, cy), turned by a (0 points right, clockwise). */
const arrow = (x: X2, cx: number, cy: number, l: number, t: number, a: number, c = W) => { x.save(); x.translate(cx, cy); x.rotate(a); poly(x, [-l / 2, -t / 2, l * .08, -t / 2, l * .08, -t * 1.5, l / 2, 0, l * .08, t * 1.5, l * .08, t / 2, -l / 2, t / 2], c); x.restore(); };
const field = (x: X2, w: number, h: number, c: string, line = W) => { x.fillStyle = c; x.fillRect(0, 0, w, h); const e = Math.min(w, h) * .035; x.strokeStyle = line; x.lineWidth = e * .8; x.beginPath(); x.roundRect(e, e, w - 2 * e, h - 2 * e, e * 2); x.stroke(); };
/** The white shield of a federal road, s wide, with its number. */
const shield = (x: X2, cx: number, cy: number, s: number, n: string) => { x.save(); x.translate(cx, cy); x.scale(s / 100, s / 100); x.fillStyle = W; x.beginPath(); x.moveTo(-34, -40); x.quadraticCurveTo(-16, -34, 0, -42); x.quadraticCurveTo(16, -34, 34, -40); x.lineTo(48, -24); x.quadraticCurveTo(38, -8, 47, 10); x.quadraticCurveTo(48, 30, 22, 33); x.quadraticCurveTo(8, 34, 0, 44); x.quadraticCurveTo(-8, 34, -22, 33); x.quadraticCurveTo(-48, 30, -47, 10); x.quadraticCurveTo(-38, -8, -48, -24); x.closePath(); x.fill(); x.restore(); text(x, n, cx, cy, s * .36, s * .72, K); };
/** The state road's marker: the outline of a head in a wig, s wide, with its number. */
const head = (x: X2, cx: number, cy: number, s: number, n: string, on = W, ink = K) => { x.save(); x.translate(cx, cy); x.scale(s / 100, s / 100); x.fillStyle = on; x.beginPath(); x.arc(0, -8, 40, 0, 7); x.fill(); poly(x, [-40, -8, -48, 14, -38, 30, -26, 28, -34, 46, 34, 46, 26, 28, 38, 30, 48, 14, 40, -8], on); x.restore(); text(x, n, cx, cy + s * .02, s * .27, s * .62, ink); };
const diamond = (x: X2, w: number, h: number) => { x.fillStyle = Y; x.fillRect(0, 0, w, h); const e = w * .05; way(x, [w / 2, e, w - e, h / 2, w / 2, h - e, e, h / 2, w / 2, e, w - e, h / 2], w * .014); };
/** Those that stand on their corner. */
export const CORNERED = ['wind', 'cross', 'ahead', 'tee'];
export const PICTURES: Record<string, (x: X2, w: number, h: number, t: string[]) => void> = {
  /** A federal route, its direction, what it is called and an arrow or a distance: number, direction, name, distance or nothing. */
  route: (x, w, h, [n, dir, name, far]) => { field(x, w, h, G); shield(x, w * .27, h * .3, w * .27, n); text(x, dir, w * .66, h * .28, h * .105, w * .34); text(x, name, w / 2, h * .6, h * .09, w * .74); if (far) text(x, far, w / 2, h * .8, h * .085, w * .5); else arrow(x, w * .5, h * .82, h * .26, h * .085, -Math.PI / 4); },
  exit: (x, w, h) => { field(x, w, h, G); text(x, 'EXIT', w / 2, h * .28, h * .17, w * .8); arrow(x, w / 2, h * .66, h * .44, h * .11, -Math.PI / 4); },
  /** The state route's number on its marker, with a word over it and more below. */
  state: (x, w, h, [n, over, ...under]) => { field(x, w, h, G); const top = over ? .13 : 0, s = Math.min(w * .5, h * .4); if (over) text(x, over, w / 2, h * .13, h * .075, w * .8); head(x, w / 2, h * (top + .06) + s * .5, s, n, W, K); const y0 = top + .1 + s / h; under.forEach((q, i) => text(x, q, w / 2, h * (y0 + (i + .5) * (.94 - y0) / under.length), h * Math.min(.1, (.94 - y0) / under.length * .62), w * .86)); },
  marker: (x, w, h, [n]) => { x.fillStyle = K; x.fillRect(0, 0, w, h); head(x, w / 2, h / 2, Math.min(w, h) * .92, n); },
  /** Yellow and black stripes that slant down to the road: to the left, or with `r` to the right. */
  stripes: (x, w, h, [r]) => { x.fillStyle = Y; x.fillRect(0, 0, w, h); x.save(); x.beginPath(); x.rect(0, 0, w, h); x.clip(); const e = r ? 1 : -1; for (let y = -h; y < h * 2; y += w * 1.0) way(x, [0, y - e * w * .5, w, y + e * w * .5], w * .42); x.restore(); },
  /** Two street names with their arrows. */
  names: (x, w, h, [a, b]) => { x.fillStyle = Y; x.fillRect(0, 0, w, h); text(x, a, w * .4, h * .29, h * .23, w * .68, K); arrow(x, w * .88, h * .29, w * .16, h * .09, 0, K); arrow(x, w * .12, h * .72, w * .16, h * .09, Math.PI, K); text(x, b, w * .58, h * .72, h * .23, w * .68, K); },
  wind: (x, w, h) => { diamond(x, w, h); way(x, [w * .56, h * .74, w * .56, h * .58, w * .42, h * .5, w * .42, h * .36], w * .075); arrow(x, w * .42, h * .3, h * .16, w * .075, -Math.PI / 2, K); },
  cross: (x, w, h) => { diamond(x, w, h); way(x, [w / 2, h * .24, w / 2, h * .76], w * .1); way(x, [w * .24, h / 2, w * .76, h / 2], w * .1); },
  tee: (x, w, h, [l]) => { diamond(x, w, h); way(x, [w / 2, h * .24, w / 2, h * .76], w * .1); way(x, [w / 2, h / 2, w * (l ? .24 : .76), h / 2], w * .1); },
  /** A lower speed limit is coming. */
  ahead: (x, w, h, [, , n]) => { diamond(x, w, h); arrow(x, w / 2, h * .25, h * .18, w * .06, -Math.PI / 2, K); x.fillStyle = W; x.fillRect(w * .36, h * .37, w * .28, h * .37); x.strokeStyle = K; x.lineWidth = w * .008; x.strokeRect(w * .37, h * .38, w * .26, h * .35); text(x, 'SPEED', w / 2, h * .43, h * .05, w * .22, K); text(x, 'LIMIT', w / 2, h * .505, h * .05, w * .22, K); text(x, n, w / 2, h * .63, h * .13, w * .2, K); },
  /** An old wooden board with a white oval on it that leaves nothing to read. */
  oval: (x, w, h) => { x.fillStyle = '#4a2f27'; x.fillRect(0, 0, w, h); for (const [r, c] of [[.4, '#2b1c18'], [.375, '#dcdad0'], [.345, '#8a8376'], [.335, '#dcdad0']] as const) { x.fillStyle = c; x.beginPath(); x.ellipse(w * .47, h * .52, w * r * 1.08, h * r, 0, 0, 7); x.fill(); } },
  /** The sign at the city's edge: the outline of the state in white, and in it the city's name. */
  city: (x, w, h, t) => { field(x, w, h, G); poly(x, [.08, .2, .13, .24, .2, .22, .21, .32, .24, .2, .22, .1, .92, .1, .92, .82, .62, .82, .42, .88, .3, .84, .22, .72, .1, .66, .12, .44].map((v, i) => v * (i % 2 ? h : w)), W); t.forEach((q, i) => text(x, q, w * .56, h * (.33 + i * .24), h * .13, w * .6, G)); },
  /** The middle lane is for turning, from both sides. */
  middle: (x, w, h) => { field(x, w, h, W, K); text(x, 'CENTER', w / 2, h * .13, h * .085, w * .82, K); text(x, 'LANE', w / 2, h * .26, h * .085, w * .7, K); text(x, 'ONLY', w / 2, h * .88, h * .085, w * .7, K); for (const e of [-1, 1]) { x.strokeStyle = K; x.lineWidth = w * .1; x.beginPath(); x.moveTo(w * (.5 + e * .13), h * (.56 + e * .2)); x.quadraticCurveTo(w * (.5 + e * .13), h * .56, w * (.5 - e * .1), h * (.56 - e * .05)); x.stroke(); arrow(x, w * (.5 - e * .22), h * (.56 - e * .075), w * .26, w * .1, e > 0 ? Math.PI + .3 : .3, K); } },
};
