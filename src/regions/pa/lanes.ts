/** Paint on Port Angeles' main streets: bike lanes, centre turn lanes, edge lines, arrows, stop lines and crosswalks. tools/pa/paint_lanes.py works
 *  out what goes where. This draws it into a chunk's paint mask, in metres: red is white paint, red and green together yellow, and
 *  green alone a ramp of distance from a double yellow line, from which the ground shader (src/world/materials.ts) cuts two thin lines. */
import { walk } from './ridgeroad';
type Ctx = Pick<OffscreenCanvasRenderingContext2D, 'save' | 'restore' | 'translate' | 'rotate' | 'scale' | 'beginPath' | 'moveTo' | 'lineTo' | 'closePath' | 'arc' | 'stroke' | 'fill' | 'fillRect' | 'setLineDash' | 'strokeStyle' | 'fillStyle' | 'lineWidth' | 'globalCompositeOperation' | 'lineCap'>;
export const DASH = 0, EDGE = 1, BIKE = 2, DOUBLE = 3, YELLOW = 4, TURN_L = 5, TURN_R = 6, DOTS = 7, WHITE_DOTS = 8, /** Edge lines and markers in groups of four that lie on the road as shapes close by (`onRoad`): the paint mask has 6 dots a metre, too few for a crisp line. */ FOURS = 9, STRIP = 10, /** A single broken yellow middle line: short dashes far apart, as on Marine Drive. */ SKIP = 11, /** Raised markers two by two, yellow in the middle or white between lanes, as on Lauridsen Boulevard; close by they are shapes too. */ PAIRS = 12, WHITE_PAIRS = 13;
const WHITE = '#f00', GOLD = '#ff0';

/** Lane lines stop where streets meet, but run on past driveways, alleys and car park entrances, as street photos show. */
export const cutsLines = (r: { c: string }) => r.c !== 'ser';

/** Lines along a street. `off` moves the street's line sideways, to its right. */
export function paintLines(p: Ctx, q: number[], lm: number[], off: (q: number[], o: number) => number[], near = false) {
  const ln = (o: number, c: string, w: number, dash: number[] = []) => { const l = o ? off(q, o) : q; p.strokeStyle = c; p.lineWidth = w; p.setLineDash(dash); p.beginPath(); p.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) p.lineTo(l[i], l[i + 1]); p.stroke(); p.setLineDash([]); };
  const crisp = isCrisp(lm); for (let i = 0; i < lm.length; i += 2) {
    const k = lm[i], o = lm[i + 1]; if (near && (k === FOURS || k === STRIP || k >= PAIRS || crisp && SHAPED.includes(k))) continue;
    if (k === DOUBLE) { p.globalCompositeOperation = 'lighter'; for (let e = 1; e <= 15; e++) ln(o, '#001100', e / 15 * 1.2); p.globalCompositeOperation = 'source-over'; }
    else if (k === DASH) ln(o, WHITE, .16, [3, 6]); else if (k === EDGE || k === STRIP) ln(o, WHITE, .17); else if (k === BIKE) ln(o, WHITE, .24); else if (k === YELLOW) ln(o, GOLD, .17); else if (k === SKIP) ln(o, GOLD, .16, [3, 9]);
    else if (k === DOTS || k === WHITE_DOTS) ln(o, k === DOTS ? GOLD : WHITE, .24, [.24, 5.76]); // raised markers: tools/pa/raised_markers.py
    else if (k >= PAIRS) for (const e of [-.21, .21]) ln(o + e, k === PAIRS ? GOLD : WHITE, .2, [.2, 1.8]);
    else if (k === FOURS) ln(o, GOLD, .2, [.2, 1.0, .2, 1.0, .2, 1.0, .2, 8.2]); // the same in groups of four, as along Ediz Hook
    else { const s = k === TURN_L ? .19 : -.19; ln(o - s, GOLD, .16); ln(o + s, GOLD, .16, [3, 9]); } // broken on the side of the turn lane
  }
}

/** The lines of a street that are shapes of their own, for the squares close to the player: `quad` takes four corners and a colour, `at` is the ground. On a street with edge lines like that the lines
 *  between its lanes are shapes too, and all of them stop round the places in `cuts` (x, z, reach), where streets meet. */
export function onRoad(p: number[], lm: number[], at: (x: number, z: number) => number, mine: (x: number, z: number) => boolean, quad: (q: [number, number, number][], c: [number, number, number]) => void, cuts: number[][] = []) {
  const L = walk(p, 2), pt = (i: number, t: number, o: number, y: number): [number, number, number] => { const a = L[i], b = L[i + 1], x = a.x + (b.x - a.x) * t - (a.uz + (b.uz - a.uz) * t) * o, z = a.z + (b.z - a.z) * t + (a.ux + (b.ux - a.ux) * t) * o; return [x, at(x, z) + y, z]; };
  const crisp = isCrisp(lm), line = (i: number, o: number, c: [number, number, number]) => quad([pt(i, 0, o - .06, .045), pt(i, 1, o - .06, .045), pt(i, 1, o + .06, .045), pt(i, 0, o + .06, .045)], c), white: [number, number, number] = [205, 204, 198], gold: [number, number, number] = [206, 152, 40];
  const dot = (i: number, t: number, o: number, c: [number, number, number], rim: [number, number, number]) => { const e = .055 / 2, r = .055, g = (a: number, b: number, y: number, s = 1) => pt(i, t + a * e * s, o + b * r * s, y), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; quad(q.map(([a, b]) => g(a, b, .035, .62)), c); for (let n = 0; n < 4; n++) { const [a, b] = q[n], [u, v] = q[(n + 1) % 4]; quad([g(a, b, .035, .62), g(u, v, .035, .62), g(u, v, .008), g(a, b, .008)], rim); } };
  for (let i = 0; i + 1 < L.length; i++) {
    const m = pt(i, .5, 0, 0); if (!mine(m[0], m[2]) || crisp && cuts.some(q => Math.hypot(q[0] - m[0], q[1] - m[2]) < q[2])) continue;
    for (let k = 0; k < lm.length; k += 2) { const o = lm[k + 1], w = lm[k];
      if (w === STRIP) line(i, o, white);
      else if (w === FOURS) { if (i % 6 < 2) for (const t of [.2, .8]) dot(i, t, o, [214, 158, 38], [170, 120, 24]); }
      else if (w === PAIRS || w === WHITE_PAIRS) for (const e of [-.21, .21]) w === PAIRS ? dot(i, .5, o + e, [214, 158, 38], [170, 120, 24]) : dot(i, .5, o + e, [205, 204, 198], [160, 159, 152]);
      else if (!crisp) continue;
      else if (w === EDGE) line(i, o, white); else if (w === YELLOW) line(i, o, gold);
      else if (w === DOUBLE) for (const e of [-.13, .13]) line(i, o + e, gold);
      else if (w === DASH) { if (i % 6 < 2) line(i, o, white); }
      else if (w === TURN_L || w === TURN_R) { const e = w === TURN_L ? .13 : -.13; line(i, o - e, gold); if (i % 6 < 2) line(i, o + e, gold); }
    }
  }
}
/** Where three or more ends of streets meet, with how far round it no line runs: x, z, reach (as wide as the narrowest street there asks for). A street with `lt` meets the other one without a break in its lines. */
export function meetings(rs: { c: string; w: number; p: number[]; sv?: string; lt?: number }[]) {
  const n = new Map<string, [number, number]>(); for (const r of rs) if (!r.lt && cutsLines(r) && r.w > 3 && !['foo', 'pat', 'ste', 'ped', 'cyc'].includes(r.c) && r.sv !== 'dri' && r.sv !== 'par') for (let i = 0; i < r.p.length; i += 2) { const k = r.p[i] + ',' + r.p[i + 1], o = n.get(k) ?? [0, 99]; n.set(k, [o[0] + (i === 0 || i === r.p.length - 2 ? 1 : 2), Math.min(o[1], r.w)]); }
  return [...n].filter(([, [c]]) => c > 2).map(([k, [, w]]) => [...k.split(',').map(Number), w / 2 + 2]);
}
/** Whether a street's lines are shapes close by: its edge lines are, and then the ones between its lanes too. */
const isCrisp = (lm: number[]) => !lm.includes(FOURS) && lm.some((k, i) => i % 2 === 0 && k === STRIP), SHAPED = [DASH, EDGE, DOUBLE, YELLOW, TURN_L, TURN_R];

/** Marks in the lanes. Traffic runs up the page (minus y) before each is turned to its street; `yaw` is 0 towards +z. */
export function paintMarks(p: Ctx, mk: [string, number, number, number, number?][]) {
  const poly = (q: number[]) => { p.beginPath(); p.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) p.lineTo(q[i], q[i + 1]); p.closePath(); p.fill(); };
  const head = (s: number) => { p.fillRect(s > 0 ? 0 : -.55, -.62, .55, .24); poly([s * .5, -1.05, s * 1.05, -.5, s * .5, .05]); }, up = () => poly([-.38, -.5, 0, -1.8, .38, -.5]);
  for (const [k, x, z, yaw, w = 0] of mk) {
    p.save(); p.translate(x, z); p.rotate(Math.PI - yaw); p.fillStyle = p.strokeStyle = k === 'Z' ? '#000' : WHITE;
    if (k === 'T') p.fillRect(-w / 2, -.25, w, .5);
    else if (k === 'Z') { p.fillRect(-w / 2, -2.6, w, 5.2); p.fillStyle = WHITE; const n = Math.max(3, Math.round(w / 1.2)), s = w / n; for (let i = 0; i < n; i++) p.fillRect(-w / 2 + (i + .24) * s, -1.4, s * .52, 2.8); }
    else if (k === 'B') { // a bicycle under an arrow
      p.lineWidth = .1; for (const e of [-.36, .36]) { p.beginPath(); p.arc(e, .9, .25, 0, 7); p.stroke(); } p.beginPath(); p.moveTo(-.36, .9); p.lineTo(-.14, .45); p.lineTo(.24, .45); p.lineTo(0, .9); p.lineTo(-.36, .9); p.moveTo(0, .9); p.lineTo(-.18, .32); p.moveTo(.36, .9); p.lineTo(.2, .28); p.lineTo(.36, .28); p.stroke();
      p.fillRect(-.07, -1.2, .14, 1); poly([-.3, -1.1, 0, -1.75, .3, -1.1]);
    } else if (k === 'M') { p.fillRect(-.09, .2, .18, 1.5); p.translate(0, .3); p.rotate(-.6); p.fillRect(-.09, -1.3, .18, 1.4); poly([-.38, -1.2, 0, -2.4, .38, -1.2]); // this lane ends: move over to the left
    } else { p.fillRect(-.09, -.62, .18, 2.3); if (k.includes('S')) up(); if (k.includes('L')) head(-1); if (k.includes('R')) head(1); }
    p.restore();
  }
}
