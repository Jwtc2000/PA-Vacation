/** The Coast Guard airfield on Ediz Hook (tools/pa/make_airfield.py): its paint, the lights along the runway, a windsock and rescue helicopters. Models in metres, base at y = 0, nose toward +z. */
import { BufferAttribute, BufferGeometry } from 'three';
import type { Kit } from '../../world/kit';

type Ctx = Pick<OffscreenCanvasRenderingContext2D, 'beginPath' | 'moveTo' | 'lineTo' | 'closePath' | 'fill' | 'fillStyle'>;
/** Paint in any shape, into a chunk's paint mask: red is white paint, red and green together yellow. */
export function paintShapes(p: Ctx, pt: [number, number[]][]) {
  for (const [y, q] of pt) { p.fillStyle = y ? '#ff0' : '#f00'; p.beginPath(); p.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) p.lineTo(q[i], q[i + 1]); p.closePath(); p.fill(); }
}

const RED = '#c8381c', WHITE = '#e9e8e2', BLACK = '#16181a', GLASS = '#1a2329', GREY = { c: '#6d7376', g: .5, m: .4 }, RUB = { c: '#17181a', g: .9 };
/** The body, nose to tail: how far along, height of the middle, half the width, half the height. */
const RIBS = [[4.7, 1.3, .06, .08], [4.45, 1.32, .5, .36], [3.9, 1.42, .82, .62], [3.1, 1.6, .98, .86], [2.3, 1.68, 1.02, .96], [.8, 1.7, 1.02, .98], [-.9, 1.72, 1, .96], [-1.8, 1.86, .8, .76], [-2.7, 2.02, .46, .46], [-4.2, 2.12, .32, .32], [-6, 2.2, .24, .26]], N = 20;
const colour = (z: number, y: number) => z > 4.2 ? BLACK : z > 2.75 && z < 4 && y > .12 && y < .86 ? GLASS : z > 1.5 && z < 2.6 && y > .1 && y < .66 ? GLASS : z > -.5 && z < .6 && y > .1 && y < .6 ? GLASS : z < -2.7 && z > -4.2 ? WHITE : RED;
function body(k: Kit) {
  const by: Record<string, number[]> = {}, ring = (z: number) => { let i = 0; while (i < RIBS.length - 2 && RIBS[i + 1][0] > z) i++; const a = RIBS[i], b = RIBS[i + 1], t = (a[0] - z) / (a[0] - b[0]); return Array.from({ length: N + 1 }, (_, j) => { const w = j / N * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), m = (n: number) => a[n] + (b[n] - a[n]) * t, sq = (v: number) => Math.sign(v) * Math.abs(v) ** .72; return [sq(c) * m(2), m(1) + sq(s) * m(3), z, sq(s)]; }); };
  const cuts = [4.7, 4.45, 4.2, 3.9, 3.5, 3.1, 2.75, 2.6, 2.05, 1.5, .8, .6, 0, -.5, -.9, -1.8, -2.7, -4.2, -6], R = cuts.map(ring);
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < N; j++) { const a = R[i][j], b = R[i][j + 1], c = R[i + 1][j + 1], d = R[i + 1][j], col = colour((cuts[i] + cuts[i + 1]) / 2, (a[3] + b[3]) / 2); for (const v of [a, c, b, a, d, c]) (by[col] ??= []).push(v[0], v[1], v[2]); }
  for (const [c, v] of Object.entries(by)) { const f = new BufferGeometry(); f.setAttribute('position', new BufferAttribute(new Float32Array(v), 3)); f.computeVertexNormals(); k.add(f, { c, g: c === GLASS ? .1 : .35, m: c === GLASS ? .3 : 0 }); }
}

export const AIRFIELD: Record<string, [number, (k: Kit) => void]> = {
  rwylight: [700, k => { k.cyl(.05, .07, .3, { p: [0, .15, 0], c: '#c9a227', g: .7 }, 8); k.sph(.1, { p: [0, .36, 0], c: '#fff1d6', e: 8 }, 8); }],
  rwygreen: [700, k => { k.cyl(.05, .07, .3, { p: [0, .15, 0], c: '#c9a227', g: .7 }, 8); k.sph(.1, { p: [0, .36, 0], c: '#3dff8a', e: 8 }, 8); }],
  windsock: [700, k => { k.cyl(.05, .09, 6, { p: [0, 3, 0], c: '#e4e4df', g: .5 }, 10); for (let i = 0; i < 5; i++) k.cyl(.42 - i * .055, .42 - (i + 1) * .055, .56, { p: [0, 5.75 - i * i * .035, .42 + i * .55], r: [-Math.PI / 2 + i * .07, 0, 0], c: i % 2 ? '#e9e8e2' : '#e0611a', g: .9 }, 14); }],
  copter: [900, k => {
    body(k); k.rbox(1.15, .62, 2.9, .22, { p: [0, 2.82, -.35], c: RED, g: .35 }); for (const e of [-1, 1]) { k.cyl(.2, .2, .5, { p: [e * .42, 2.85, -1.9], r: [Math.PI / 2, 0, 0], c: '#2a2c2e', g: .6 }, 12); k.box(.03, .3, .9, { p: [e * .59, 2.85, .1], c: '#2a2c2e', g: .8 }); }
    k.cyl(.12, .16, .7, { p: [0, 3.42, 0], ...GREY }); k.cyl(.3, .3, .16, { p: [0, 3.72, 0], ...GREY }, 12); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; k.box(.38, .035, 5.6, { p: [Math.sin(a) * 3.1, 3.7, Math.cos(a) * 3.1], r: [0, a, 0], c: '#2b2e30', g: .7 }); }
    // The tail: a fan inside a round shroud, a swept fin over it, and a level tailplane with a small fin on each end
    k.cyl(.68, .68, .34, { p: [0, 2.25, -6.3], r: [0, 0, Math.PI / 2], c: RED, g: .35 }, 24); k.cyl(.52, .52, .36, { p: [0, 2.25, -6.3], r: [0, 0, Math.PI / 2], c: '#101214', g: .8 }, 24); for (let i = 0; i < 5; i++) k.box(.37, .98, .1, { p: [0, 2.25, -6.3], r: [i * Math.PI / 5, 0, 0], c: '#54595c', g: .5 });
    k.ext([[5.7, 2.6], [6.75, 2.6], [7.35, 3.95], [6.8, 3.95]], .16, { p: [.08, 0, 0], r: [0, Math.PI / 2, 0], c: WHITE, g: .35 }); k.box(3.1, .07, .62, { p: [0, 2.2, -4.9], c: RED, g: .35 }); for (const e of [-1, 1]) k.box(.07, .95, .75, { p: [e * 1.55, 2.3, -5], r: [-.2, 0, 0], c: WHITE, g: .35 });
    for (const e of [-1, 1]) { k.cyl(.05, .05, .7, { p: [e * .95, .55, -.75], ...GREY }, 8); k.cyl(.24, .24, .18, { p: [e * 1, .24, -.75], r: [0, 0, Math.PI / 2], ...RUB }, 14); k.box(.03, 1.3, .03, { p: [e * 1.03, 1.65, .75], c: '#7c2413' }); k.cyl(.17, .17, .12, { p: [e * .13, .17, 2.75], r: [0, 0, Math.PI / 2], ...RUB }, 12); }
    k.cyl(.05, .05, .6, { p: [0, .5, 2.75], ...GREY }, 8); k.cyl(.14, .14, .7, { p: [1.05, 2.75, .9], r: [Math.PI / 2, 0, 0], ...GREY }, 10); k.box(.012, .1, 2.6, { p: [0, 2, 0], c: WHITE }); }],
};
