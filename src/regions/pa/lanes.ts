/** Paint on Port Angeles' main streets: bike lanes, centre turn lanes, edge lines, arrows, stop lines and crosswalks. tools/pa/paint_lanes.py works
 *  out what goes where. This draws it into a chunk's paint mask, in metres: red is white paint, red and green together yellow, and
 *  green alone a ramp of distance from a double yellow line, from which the ground shader (src/world/materials.ts) cuts two thin lines. */
type Ctx = Pick<OffscreenCanvasRenderingContext2D, 'save' | 'restore' | 'translate' | 'rotate' | 'scale' | 'beginPath' | 'moveTo' | 'lineTo' | 'closePath' | 'arc' | 'stroke' | 'fill' | 'fillRect' | 'setLineDash' | 'strokeStyle' | 'fillStyle' | 'lineWidth' | 'globalCompositeOperation' | 'lineCap'>;
export const DASH = 0, EDGE = 1, BIKE = 2, DOUBLE = 3, YELLOW = 4, TURN_L = 5, TURN_R = 6, DOTS = 7, WHITE_DOTS = 8;
const WHITE = '#f00', GOLD = '#ff0';

/** Lane lines stop where streets meet, but run on past driveways, alleys and car park entrances, as street photos show. */
export const cutsLines = (r: { c: string }) => r.c !== 'ser';

/** Lines along a street. `off` moves the street's line sideways, to its right. */
export function paintLines(p: Ctx, q: number[], lm: number[], off: (q: number[], o: number) => number[]) {
  const ln = (o: number, c: string, w: number, dash: number[] = []) => { const l = o ? off(q, o) : q; p.strokeStyle = c; p.lineWidth = w; p.setLineDash(dash); p.beginPath(); p.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) p.lineTo(l[i], l[i + 1]); p.stroke(); p.setLineDash([]); };
  for (let i = 0; i < lm.length; i += 2) {
    const k = lm[i], o = lm[i + 1];
    if (k === DOUBLE) { p.globalCompositeOperation = 'lighter'; for (let e = 1; e <= 15; e++) ln(o, '#001100', e / 15 * 1.2); p.globalCompositeOperation = 'source-over'; }
    else if (k === DASH) ln(o, WHITE, .16, [3, 6]); else if (k === EDGE) ln(o, WHITE, .17); else if (k === BIKE) ln(o, WHITE, .24); else if (k === YELLOW) ln(o, GOLD, .17);
    else if (k === DOTS || k === WHITE_DOTS) ln(o, k === DOTS ? GOLD : WHITE, .24, [.24, 5.76]); // raised markers: tools/pa/raised_markers.py
    else { const s = k === TURN_L ? .19 : -.19; ln(o - s, GOLD, .16); ln(o + s, GOLD, .16, [3, 9]); } // broken on the side of the turn lane
  }
}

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
