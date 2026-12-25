/** The Masonic Temple of 1921 (Earl A. Roberts), 622 South Lincoln Street: concrete block with brick round the windows, and a white portico of four Corinthian columns.
 *  Plan, eaves and roof come from the 2017 lidar, which also shows that the portico stands a little north of the middle. Its make-up is from the National Register form (89000400),
 *  which has the length of the front and of the sides the wrong way round; bays and ornament are from photos of all four sides. The map's own house there (ID) is left out by world.ts.
 *  Local frame: x along the front from south (-) to north (+), y up from the portico's floor, z out of the front wall towards Lincoln Street; the building lies behind it, z < 0. */
import * as THREE from 'three';
import { Col, Geo, type V3 } from '../../world/geo';
import { Kit, KM } from '../../world/kit';
import { archMesh, type Landmark } from '../../world/landmarks';
import { layer, PLAIN } from '../../world/spec';
import { Rng, type Terrain } from '../../world/types';
import { rhododendrons } from './courtyard';
import { soloMs } from './events/calendar';
import { ENTRY, floorOf, place, PORCH, STEPS, TEMPLE, WALK } from './temple_lot';

const { dx, dz, half: H, deep: DP, mid: MX } = TEMPLE, NX = -dz, NZ = dx, P2 = Math.PI / 2;
/** Heights above the portico's floor, which is `floor` above the lawn in front of the wall. */
export const Y = { floor: PORCH, plinth: .6, sill: 1.1, w1: 4.1, spring: 4.4, door: 4.2, w2: [7.3, 9.1], ent: 9.45, frieze: 10.1, bed: 10.9, eaves: 11.62, deck: 15.1, ridge: 15.42 } as const;
/** The columns, from the middle of the portico, and the pitch of the roof. */
export const COLS = [-7.38, -2.46, 2.46, 7.38], PITCH = .41, ROOF = 4.6; // the ceiling of the hall inside, and what lies over it
const BRICK: V3 = [122, 86, 74], WHITE = '#e6e8e8', BLOCK = '#a89e90', CONC = '#8f8b84', BR = PLAIN + layer('brick'), FRONT = 4.95, PH = 7.8, OUT = .8;

/** Rock-faced concrete block, 60 by 30 cm, each a little different: a picture 3.6 m wide and 2.4 m high, and its relief. */
function blocks(): THREE.MeshStandardMaterial {
  const W = 1024, S = W / 3.6, Hh = Math.round(2.4 * S), make = () => { const c = document.createElement('canvas'); c.width = W; c.height = Hh; return c; }, a = make(), b = make(), x = a.getContext('2d')!, y = b.getContext('2d')!; x.fillStyle = '#8e877c'; x.fillRect(0, 0, W, Hh); y.fillStyle = '#555'; y.fillRect(0, 0, W, Hh);
  for (let r = 0; r < 8; r++) for (let i = -1; i < 6; i++) {
    const w = .6 * S, h = .3 * S, X = (i + (r % 2) / 2) * w, Yy = r * h, k = (i + 6) % 6, q = new Rng(r * 97 + k * 13 + 5), l = q.r(-7, 7), t = q.r(-3, 4); x.fillStyle = `rgb(${165 + l + t},${158 + l},${148 + l - t})`; x.fillRect(X + 2, Yy + 2, w - 4, h - 4); const G = y.createLinearGradient(0, Yy, 0, Yy + h); G.addColorStop(0, '#7a7a7a'); G.addColorStop(.25, '#b9b9b9'); G.addColorStop(.75, '#b9b9b9'); G.addColorStop(1, '#707070'); y.fillStyle = G; y.fillRect(X + 3, Yy + 3, w - 6, h - 6);
    for (let j = 0; j < 46; j++) { const u = X + q.r(8, w - 14), v = Yy + q.r(6, h - 12), s = q.r(5, 17), d = q.r(-1, 1); x.fillStyle = d > 0 ? `rgba(196,187,172,${d * .22})` : `rgba(92,84,74,${-d * .2})`; x.fillRect(u, v, Math.min(s, X + w - 4 - u), s * .5); y.fillStyle = d > 0 ? `rgba(255,255,255,${d * .4})` : `rgba(40,40,40,${-d * .4})`; y.fillRect(u, v, Math.min(s, X + w - 4 - u), s * .5); }
  }
  const T = (c: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return new THREE.MeshStandardMaterial({ map: T(a, true), bumpMap: T(b, false), bumpScale: 1.6, roughness: .95 });
}
/** The four block walls, laid so that the courses meet at the corners; the front one is open at the middle door. */
function walls(): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], uv: number[] = [], y0 = Y.plinth - .05, y1 = Y.ent + .1; let s = 0;
  for (const [ax, az, bx, bz, nx, nz] of [[-H, 0, H, 0, 0, 1], [H, 0, H, -DP, 1, 0], [H, -DP, -H, -DP, 0, -1], [-H, -DP, -H, 0, -1, 0]]) { const l = Math.hypot(bx - ax, bz - az), v = (q: number) => (q - Y.plinth) / 2.4; const e = ENTRY.half / l; for (const [t0, t1, lo, hi] of nz === 1 ? [[0, .5 - e, y0, y1], [.5 + e, 1, y0, y1], [.5 - e, .5 + e, ENTRY.top, y1]] : [[0, 1, y0, y1]]) for (const [t, y] of [[t0, lo], [t1, lo], [t1, hi], [t0, lo], [t1, hi], [t0, hi]]) { p.push(ax + (bx - ax) * t, y, az + (bz - az) * t); n.push(nx, 0, nz); uv.push((s + l * t) / 3.6, v(y)); } s += l; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}

type Side = [number, number, number];
const SIDES = { front: [0, 0, 0], back: [0, -DP, Math.PI], north: [H, -DP / 2, P2], south: [-H, -DP / 2, -P2] } as const satisfies Record<string, Side>;
/** Where the windows of the long sides stand, in metres from the front corner: upstairs with the width of the glass, then downstairs, `true` for an arched one. */
export const LONG: Record<'south' | 'north', { up: [number, number][]; low: [number, number, boolean][]; pipes: number[] }> = {
  south: { up: [[2.9, 1.8], [8.95, 1.15], [15.1, 1.8], [21.1, 1.8], [27.1, .85]], low: [[2.9, 1.8, false], [8.95, 2.2, true], [15.1, 2.2, true], [21.1, 2.2, true]], pipes: [5.9, 24.6] },
  north: { up: [[2.9, 1.8], [8.95, 1.8], [15.1, 1.8], [19.5, .9], [22.8, .9], [25.15, .9], [27.2, .9]], low: [[2.9, 1.8, false], [8.95, 2.2, true], [15.1, 2.2, true], [21.1, 2.2, true], [27.2, 1, false]], pipes: [5.7, 24] },
};

/** An acanthus leaf that stands against the bell of a capital and curls out at the tip: height, width, how far from the middle, and which way it looks. */
function leaf(h: number, w: number, q: number, a: number): THREE.BufferGeometry {
  const rows = 9, p: number[] = [], idx: number[] = [], at = (t: number): [number, number] => t < .72 ? [t / .72 * h * .86, .02 + .07 * t * t] : [h * .86 + Math.sin((t - .72) / .28 * 2.6) * h * .14, .056 + (1 - Math.cos((t - .72) / .28 * 2.6)) * .085];
  for (let i = 0; i <= rows; i++) { const t = i / rows, [y, o] = at(t), b = w / 2 * (.72 + .5 * Math.sin(t * 2.7)) * (t > .85 ? 1 - (t - .85) * 4 : 1) * (i % 2 ? 1.1 : .9); for (const [u, d] of [[-1, 0], [-.5, .035], [0, .012], [.5, .035], [1, 0]]) p.push(u * b, y, q + o + d - Math.abs(u) * b * .22); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < 4; j++) { const c = i * 5 + j; idx.push(c, c + 1, c + 6, c, c + 6, c + 5, c, c + 6, c + 1, c, c + 5, c + 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return f.rotateY(a);
}
/** One side of the pair of scrolls that rise to a corner of the capital. */
function scroll(e: number): THREE.BufferGeometry {
  const c = [[.44, 8.78], [.5, 8.98], [.62, 9.16], [.74, 9.22], [.82, 9.16], [.81, 9.06], [.74, 9.03], [.7, 9.08], [.73, 9.13]].map(([r, y], i) => new THREE.Vector3(e * Math.max(.045, .2 - i * .045), y, r)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 22, .042, 6);
}

/** Everything but the block walls and the lettering: brick, glass and roofs for the shared wall material, the white woodwork as a kit, and the collision. `at` is the ground, in local heights. */
export function temple(gy: number, at: (x: number, z: number) => number) {
  const g = new Geo(TEMPLE.x, TEMPLE.z), k = new Kit(), col = new Col(), Q = (x: number, y: number, z: number): V3 => { const p = place(x, z); return [p[0], gy + y, p[1]]; };
  const hit = (x: number, y: number, z: number, w: number, h: number, d: number) => { const [X, Z] = place(x, z); col.box(X, gy + y, Z, w, h, d, dx, dz); };
  const st = (x: number, y: number, z: number, w: number, h: number, d: number, c = WHITE, r = .6) => k.box(w, h, d, { p: [x, y + h / 2, z], c, g: r });
  // ---- the foot of the walls, and the white entablature that runs round the building and the portico
  /** A band round a block: its half length, back and front, the height it starts at, how high it is and how far it stands out. */
  const band = (cx: number, h: number, z0: number, z1: number, y: number, t: number, o: number, c = WHITE, r = .6, back = true) => { st(cx, y, z1 + o / 2 - .1, 2 * (h + o), t, o + .2, c, r); if (back) st(cx, y, z0 - o / 2 + .1, 2 * (h + o), t, o + .2, c, r); for (const s of [-1, 1]) st(cx + s * (h + o / 2 - .1), y, (z0 + z1) / 2, o + .2, t, z1 - z0, c, r); };
  band(0, H, -DP, 0, -2.4, 2.4, .07, CONC, .95); { const h = Y.plinth, l = H + .07 - ENTRY.half; for (const s of [-1, 1]) { st(s * (ENTRY.half + l / 2), 0, -.065, l, h, .27, CONC, .95); st(s * (H - .065), 0, -DP / 2, .27, h, DP, CONC, .95); } st(0, 0, -DP + .065, 2 * (H + .07), h, .27, CONC, .95); }
  for (const [cx, h, z0, z1, back] of [[0, H, -DP, 0, true], [MX, PH, 0, FRONT, false]] as [number, number, number, number, boolean][]) {
    const B = (y: number, t: number, o: number) => band(cx, h, z0, z1, y, t, o, WHITE, .6, back), e = Y.ent; B(e, .22, .03); B(e + .22, .22, .06); B(e + .44, .2, .1); B(Y.frieze - .02, Y.bed - Y.frieze + .04, .02); B(Y.bed, .06, .07); B(Y.bed + .2, .06, .16); B(Y.bed + .4, .14, .66); B(Y.bed + .54, .18, OUT);
    // small teeth under the cornice, and the brackets that carry it
    const row = (a: number, b: number, gap: number, f: (t: number) => void) => { const n = Math.round((b - a) / gap); for (let i = 0; i <= n; i++) f(a + (b - a) * i / n); };
    const tooth = (x: number, z: number, side: boolean) => k.box(side ? .1 : .13, .13, side ? .13 : .1, { p: [x, Y.bed + .13, z], c: WHITE, g: .6 }), arm = (x: number, z: number, side: boolean) => k.box(side ? .44 : .2, .15, side ? .2 : .44, { p: [x, Y.bed + .335, z], c: WHITE, g: .6 });
    const hid = (x: number) => back && Math.abs(x - MX) < PH; row(-h, h, .26, t => { if (!hid(cx + t)) tooth(cx + t, z1 + .07, false); if (back) tooth(cx + t, z0 - .07, false); }); row(-h - .3, h + .3, .75, t => { if (!hid(cx + t)) arm(cx + t, z1 + .38, false); if (back) arm(cx + t, z0 - .38, false); });
    row(z0, z1, .26, t => { for (const s of [-1, 1]) tooth(cx + s * (h + .07), t, true); }); row(z0 + (back ? 0 : 1), z1, .75, t => { for (const s of [-1, 1]) arm(cx + s * (h + .38), t, true); });
  }
  // the portico's beams inside, its ceiling, and the plain panel over the columns
  st(MX, Y.ent, FRONT - .45, 2 * PH, .6, .9); for (const s of [-1, 1]) st(MX + s * (PH - .45), Y.ent, FRONT / 2, .9, .6, FRONT); st(MX, Y.ent + .45, FRONT / 2, 2 * PH - .2, .1, FRONT - .1, '#cfd2d2'); st(MX, Y.frieze + .17, FRONT + .03, 10.2, .44, .06); for (const s of [-1, 1]) k.cyl(.27, .27, .06, { p: [MX + s * 6.95, Y.frieze + .39, FRONT + .04], r: [P2, 0, 0], c: WHITE, g: .6 }, 20);
  // ---- roofs: a hipped roof cut off flat at the top, and the portico's own, which runs back into it
  const E = Y.eaves - .02, run = (Y.deck - E) / PITCH, hx = H + OUT, zf = OUT, zb = -DP - OUT, ix = hx - run, slate: V3 = [88, 88, 90], up = 1 / Math.hypot(1, PITCH), nrm = (x: number, z: number): V3 => { const l = up * PITCH; return [(dx * x + NX * z) * l, up, (dz * x + NZ * z) * l]; };
  g.set(PLAIN + layer('shingle'), slate); const slope = (a: [number, number], b: [number, number], c: [number, number, number], d: [number, number, number], n: V3) => { const L = Math.hypot(a[0] - b[0], a[1] - b[1]), u = Math.hypot(a[0] - d[0], a[1] - d[1]), q = Math.hypot(c[0] - d[0], c[1] - d[1]), o = (L - q) / 2, v = Math.sqrt(Math.max(0, u * u - o * o)) / up; g.quad(Q(a[0], E, a[1]), Q(b[0], E, b[1]), Q(...([c[0], c[2], c[1]] as V3)), Q(...([d[0], d[2], d[1]] as V3)), n, [0, 0, L, 0, L - o, v, o, v]); };
  const T = Y.deck; slope([-hx, zf], [hx, zf], [ix, zf - run, T], [-ix, zf - run, T], nrm(0, 1)); slope([hx, zb], [-hx, zb], [-ix, zb + run, T], [ix, zb + run, T], nrm(0, -1)); slope([hx, zf], [hx, zb], [ix, zb + run, T], [ix, zf - run, T], nrm(1, 0)); slope([-hx, zb], [-hx, zf], [-ix, zf - run, T], [-ix, zb + run, T], nrm(-1, 0));
  { const w = PH + OUT, z = FRONT + OUT, y = E + w * PITCH, b = zf - run + .2, n = nrm(0, 1); g.tri(Q(MX - w, E, z), Q(MX + w, E, z), Q(MX, y, z - w), n, [0, 0, 2 * w, 0, w, w / up]); for (const s of [-1, 1]) { const m = nrm(s, 0); g.quad(Q(MX + s * w, E, z), Q(MX + s * w, E, b), Q(MX, y, b), Q(MX, y, z - w), m, [0, 0, z - b, 0, z - b, w / up, w, w / up]); } }
  { g.set(PLAIN + layer('gravelroof'), [96, 95, 93]); const a = zf - run, b = zb + run, m = (a + b) / 2, r = 3.5, c: V3 = [0, 1, 0], y = Y.ridge; g.quad(Q(-ix, T, a), Q(-ix, T, b), Q(0, y, m - r), Q(0, y, m + r), c, [0, 0, a - b, 0, a - b - 4, 4.7, 4, 4.7]); g.quad(Q(ix, T, b), Q(ix, T, a), Q(0, y, m + r), Q(0, y, m - r), c, [0, 0, a - b, 0, a - b - 4, 4.7, 4, 4.7]); g.tri(Q(-ix, T, a), Q(ix, T, a), Q(0, y, m + r), c, [0, 0, 9, 0, 4.5, 4]); g.tri(Q(-ix, T, b), Q(ix, T, b), Q(0, y, m - r), c, [0, 0, 9, 0, 4.5, 4]); }
  { const [X, Z] = place(-8.2, -29.7); g.set(BR, [118, 78, 66]); g.box(X, gy + 11.5, Z, .95, 4.6, .95, dx, dz); g.box(X, gy + 16.1, Z, 1.12, .35, 1.12, dx, dz); st(-8.2, 16.45, -29.7, .8, .06, .8, '#4a4743', .95); }
  // ---- openings
  const on = (side: Side) => { const [sx, sz, a] = side, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): [number, number] => [sx + c * u + s * v, sz - s * u + c * v], o = place(...at(0, 0)), m = place(...at(0, 1)), n: V3 = [m[0] - o[0], 0, m[1] - o[1]]; return { n, a, at, W: (u: number, y: number, v: number): V3 => Q(at(u, v)[0], y, at(u, v)[1]),
    p: (u: number, y: number, v: number, w: number, h: number, d: number, col = WHITE, rz = 0, r = .55) => { const q = at(u, v); k.box(w, h, d, { p: [q[0], y, q[1]], r: [0, a, rz], c: col, g: r }); },
    brick: (u: number, y: number, w: number, h: number, d = .16) => { const q = place(...at(u, d / 2 - .08)); g.set(BR, BRICK); g.box(q[0], gy + y, q[1], w, h, d, dx * c + -NX * s, dz * c + -NZ * s, true); } }; };
  /** Bricks round a square opening, with pale blocks at the top corners and over the middle. */
  const frame = (S: ReturnType<typeof on>, t: number, y0: number, y1: number, w: number, b = .36) => { for (const e of [-1, 1]) { S.brick(t + e * (w / 2 + b / 2), y0 - .26, b, y1 - y0 + .6); S.p(t + e * (w / 2 + b - .1), y1 + .27, .1, .2, .16, .05, BLOCK, 0, .95); } S.brick(t, y1, w, .34); S.brick(t, y0 - .26, w, .26, .2); };
  /** Dark panes with a round head where there is an arc. A few rooms have the lights on at night; upstairs, pale curtains hang at the sides. */
  const glass = (S: ReturnType<typeof on>, t: number, y0: number, y1: number, w: number, arc: number, lit: number, drape = false) => {
    const o = { c: '#2b2a27', g: .07, m: .1, e: lit > 2 ? 9 : .5 }, q = S.at(t, .02); k.box(w, y1 - y0, .03, { p: [q[0], (y0 + y1) / 2, q[1]], r: [0, S.a, 0], ...o }); if (arc) k.add(new THREE.CircleGeometry(arc, 18, 0, Math.PI), { p: [S.at(t, .035)[0], y1, S.at(t, .035)[1]], r: [0, S.a, 0], ...o });
    if (drape) for (const e of [-1, 1]) { const l = w * .17, c = S.at(t, .036), h = y1 - y0; k.add(new THREE.ShapeGeometry(new THREE.Shape([[e * w * .5, 0], [e * (w * .5 - l * .45), 0], [e * (w * .5 - l), h * .45], [e * w * .1, h], [e * w * .5, h]].map(v => new THREE.Vector2(v[0], v[1])))), { p: [c[0], y0, c[1]], r: [0, S.a, 0], c: '#8f908c', g: .5, e: lit > 2 ? 1.2 : .1 }); }
  };
  /** Glazing bars across a pane: so many lights wide and high. */
  const bars = (S: ReturnType<typeof on>, t: number, y0: number, y1: number, w: number, nx: number, ny: number) => { for (let i = 1; i < nx; i++) S.p(t - w / 2 + w * i / nx, (y0 + y1) / 2, .045, .03, y1 - y0, .03); for (let i = 1; i < ny; i++) S.p(t, y0 + (y1 - y0) * i / ny, .045, w, .03, .03); };
  const casing = (S: ReturnType<typeof on>, t: number, y0: number, y1: number, w: number, top = true) => { for (const e of [-1, 1]) S.p(t + e * (w / 2 - .03), (y0 + y1) / 2, .06, .1, y1 - y0, .1); S.p(t, y0 + .03, .08, w + .1, .1, .16); if (top) S.p(t, y1 - .04, .06, w, .1, .1); };
  const upper = (S: ReturnType<typeof on>, t: number, w: number, lit: number) => { const [a, b] = Y.w2; frame(S, t, a, b, w); glass(S, t, a, b, w, 0, lit, true); casing(S, t, a, b, w); if (w > 1.5) { S.p(t, (a + b) / 2, .06, .13, b - a, .1); for (const e of [-1, 1]) bars(S, t + e * w / 4, a, b, w / 2 - .12, 2, 4); } else bars(S, t, a, b, w - .1, w > 1 ? 3 : 2, 4); };
  /** The light with crossed bars that sits over the tall windows downstairs. */
  const cross = (S: ReturnType<typeof on>, t: number, y0: number, y1: number, w: number) => { S.p(t, y0, .07, w, .12, .12); S.p(t, (y0 + y1) / 2, .06, .1, y1 - y0, .08); for (const e of [-1, 1]) { const l = w / 2 - .14, h = y1 - y0 - .1, a = Math.atan2(h, l); for (const s of [-1, 1]) S.p(t + e * w / 4, (y0 + y1) / 2 + .02, .045, Math.hypot(l, h), .03, .03, WHITE, s * a); S.p(t + e * w / 4, (y0 + y1) / 2, .045, .03, h, .03); } };
  /** A round head: bricks on edge with a keystone, a frame, and a fan of bars round a half circle. */
  const head = (S: ReturnType<typeof on>, t: number, y: number, r: number, b = .37) => {
    const n = 18, R = r + b, v = .08; g.set(BR, BRICK); const f = (j: number, q: number): [number, number] => [t + Math.cos(j * Math.PI / n) * q, y + Math.sin(j * Math.PI / n) * q];
    for (let i = 0; i < n; i++) { const A = f(i, r), B = f(i + 1, r), C = f(i + 1, R), D = f(i, R), u = i * Math.PI / n * R, u1 = (i + 1) * Math.PI / n * R, m = (i + .5) * Math.PI / n, a = S.W(0, 0, 0), c = S.W(Math.cos(m), Math.sin(m), 0), no: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; g.quad(S.W(A[0], A[1], v), S.W(D[0], D[1], v), S.W(C[0], C[1], v), S.W(B[0], B[1], v), S.n, [u, 0, u, b, u1, b, u1, 0]); g.quad(S.W(D[0], D[1], v), S.W(D[0], D[1], -.02), S.W(C[0], C[1], -.02), S.W(C[0], C[1], v), no, [u, 0, u, .1, u1, .1, u1, 0]); }
    S.p(t, y + r + b / 2 + .03, .08, .26, b + .1, .14, BLOCK, 0, .95); for (const e of [-1, 1]) S.p(t + e * (r + b / 2), y + .02, .08, b + .06, .16, .12, BLOCK, 0, .95);
    const arc = (q: number, w: number, d: number) => { for (let i = 0; i < 14; i++) { const m = (i + .5) * Math.PI / 14; S.p(t + Math.cos(m) * q, y + Math.sin(m) * q, .055, w, q * Math.PI / 14 + .02, d, WHITE, m); } }; arc(r - .04, .1, .1); arc(r * .52, .05, .05); for (let i = 1; i < 6; i++) { const m = i * Math.PI / 6; S.p(t + Math.cos(m) * r / 2, y + Math.sin(m) * r / 2, .045, r, .035, .035, WHITE, m); } S.p(t, y, .07, 2 * r, .14, .13);
  };
  const arched = (S: ReturnType<typeof on>, t: number, w: number, lit: number) => { const a = Y.sill, y = Y.spring; for (const e of [-1, 1]) S.brick(t + e * (w / 2 + .185), a - .26, .37, y - a + .26); S.brick(t, a - .26, w, .26, .2); head(S, t, y, w / 2); glass(S, t, a, y, w, w / 2, lit); casing(S, t, a, y, w, false); cross(S, t, 3.6, y, w); S.p(t, (a + 3.6) / 2, .06, .14, 3.6 - a, .1); S.p(t, 2.3, .05, w, .05, .05); };
  const square = (S: ReturnType<typeof on>, t: number, w: number, lit: number) => { const a = Y.sill, b = Y.w1; frame(S, t, a, b, w); glass(S, t, a, b, w, 0, lit); casing(S, t, a, b, w); if (w < 1.5) { S.p(t, 2.55, .06, w, .07, .08); bars(S, t, 2.6, b, w - .1, 3, 2); return; } cross(S, t, 3.35, b, w); S.p(t, (a + 3.35) / 2, .06, .13, 3.35 - a, .1); for (const e of [-1, 1]) bars(S, t + e * w / 4, a, 3.35, w / 2 - .12, 2, 4); };
  const F = on(SIDES.front as unknown as Side); for (const s of [-1, 1]) { upper(F, s * 10.3, 1.8, 2); square(F, s * 10.3, 1.8, 2); } upper(F, -5, 1.8, 3); upper(F, 0, 1.8, 2);
  frame(F, 5, ...Y.w2, 1.8); // the fourth window upstairs was filled in with blocks
  for (const t of [-5, 0, 5]) { // the three doorways: double doors between narrow lights, tall windows over them, a fan on top
    const y = Y.door, w = 2.8, d = 2.1, way = t === 0, q = w / 2 - ENTRY.half; for (const e of [-1, 1]) F.brick(t + e * (w / 2 + .185), 0, .37, y); head(F, t, y, w / 2); glass(F, t, way ? d + .04 : .04, y, w, w / 2, 3); if (way) for (const e of [-1, 1]) { glass(F, e * (w / 2 - q / 2), .04, d + .04, q, 0, 3); F.p(e * (w / 2 - .03), y / 2, .06, .1, y, .1); } else casing(F, t, .02, y, w, false); F.p(t, d + .16, .08, w, .24, .14); for (const e of [-1, 1]) { F.p(t + e * (way ? 1 : .93), y / 2, .07, .14, y, .12); bars(F, t + e * 1.17, d + .28, y, .36, 1, 4); F.p(t + e * 1.17, .32, .05, .38, .6, .06); bars(F, t + e * 1.17, .62, d, .36, 1, 4); if (way) continue; /* its doors are hung by the room inside */ F.p(t + e * .44, .3, .06, .84, .56, .07); F.p(t + e * .44, d - .02, .06, .84, .12, .07); for (const q of [.07, .81]) F.p(t + e * q, d / 2, .06, .13, d, .07); bars(F, t + e * .44, .58, d - .08, .62, 2, 4); F.p(t + e * .1, 1.02, .13, .035, .3, .04, '#a8803c', 0, .35); } bars(F, t, d + .28, y, 1.72, 6, 4); F.p(t, (d + .28 + y) / 2, .05, .09, y - d - .28, .06);
  }
  let i = 0; for (const s of ['south', 'north'] as const) { const S = on(SIDES[s] as unknown as Side), u = (t: number) => s === 'north' ? t - DP / 2 : DP / 2 - t; for (const [t, w] of LONG[s].up) upper(S, u(t), w, i++ % 3 ? 2 : 3); for (const [t, w, a] of LONG[s].low) (a ? arched : square)(S, u(t), w, i++ % 3 ? 2 : 3); for (const t of LONG[s].pipes) { S.p(u(t), 4.8, .13, .11, 10.8, .11); for (const y of [2, 5.5, 9]) S.p(u(t), y, .1, .19, .05, .18); } }
  for (const x of [-8.75, 9.35]) F.p(x, 4.8, .13, .11, 10.8, .11); const B = on(SIDES.back as unknown as Side), b = (t: number) => H - t; // the back is plain: small windows without bricks. Its u runs from north to south
  for (const [t, y0, y1, w] of [[2.4, 5.8, 7.6, 1.1], [7.1, 7, 8.6, 2.4], [11.9, 6.5, 8, 1.4], [16, 6.4, 7.9, .9], [19.5, 6.4, 7.8, .9], [23, 6.4, 7.8, .9], [2.4, 1.2, 2.9, 1.1]]) { glass(B, b(t), y0, y1, w, 0, 2); casing(B, b(t), y0, y1, w); bars(B, b(t), y0, y1, w - .1, w > 2 ? 3 : 2, w > 2 ? 1 : 3); }
  B.p(b(6.9), 2.3, .04, 1, 1.9, .06, '#b9bab5', 0, .8); B.p(b(19.5), 2, .04, .9, 1.6, .06, '#b9bab5', 0, .8); B.p(b(5.1), 4.8, .13, .11, 10.8, .11);
  { // the side door on 7th Street, under a hood of its own
    const S = on(SIDES.south as unknown as Side), u = DP / 2 - 27.1; for (const e of [-1, 1]) S.brick(u + e * .74, -.3, .36, 2.75); S.p(u, 1, .05, 1.12, 2.5, .08); S.p(u, 1.05, .1, .92, 2.2, .04, '#3b4144'); S.p(u, 1.55, .13, .6, .95, .02, '#141a1d', 0, .15); S.p(u, .9, .13, .7, .05, .03, '#a8803c', 0, .35); S.p(u, 2.75, .16, 2.3, .6, .3); S.p(u, 3.12, .24, 2.6, .14, .5); S.p(u, 3.28, .32, 2.9, .18, .66); S.p(u, 3.5, .14, 1.9, .28, .26); for (const e of [-1, 1]) S.p(u + e * .98, 2.35, .16, .22, .5, .3); S.p(u + .3, -.95, 1, 3.2, 1.3, 2, CONC, 0, .95); hit(-H - 1, -1.6, -27.4, 2, 1.3, 3.2);
// no rails here: they stand at the steps by the sidewalk
  }
  // ---- the portico: floor, four columns, steps between broad stone cheeks with bowls of plants
  const low = Math.min(...[-6, 0, 6].map(x => at(x, STEPS.z1 + .3))), rise = -low / STEPS.n, tread = (STEPS.z1 - STEPS.z0) / STEPS.n, wide = 2 * PH + 1.1; st(MX, -2.6, STEPS.z0 / 2, wide, 2.6, STEPS.z0, '#a19c93', .95);
  for (let j = 0; j < STEPS.n; j++) st(MX, low - .6, STEPS.z0 + tread * (j + .5), wide - 1, -low + .6 - rise * (j + .5), tread + .01, j % 2 ? '#625e58' : '#5a5751', .95);
  for (const c of COLS) {
    const x = MX + c, z = FRONT - .5, r = .5; st(x, 0, z, 1.4, .5, 1.4, '#cfcbc1', .9); k.lathe([[.66, 0], [.68, .06], [.66, .14], [.57, .18], [.56, .24], [.62, .28], [.63, .34], [.58, .4], [.52, .44], [r, .5]], { p: [x, .5, z], c: WHITE, g: .5 }, 28); k.lathe([[r, 0], [r, 2.2], [.485, 4], [.455, 5.6], [.42, 7.05], [.46, 7.1], [.46, 7.16], [.41, 7.2]], { p: [x, 1, z], c: WHITE, g: .5 }, 28);
    k.lathe([[.4, 0], [.41, .5], [.46, .85], [.56, 1.12]], { p: [x, 8.2, z], c: WHITE, g: .55 }, 20);
    for (const [n, h, q, w, o] of [[8, .52, .42, .3, 0], [8, .86, .43, .26, P2 / 4]]) for (let j = 0; j < n; j++) k.add(leaf(h, w, q, o + j * P2 / 2), { p: [x, 8.18, z], c: WHITE, g: .55 }); // two rings of leaves whose tips curl over
    for (let j = 0; j < 4; j++) { const a = P2 / 2 + j * P2; for (const e of [-1, 1]) k.add(scroll(e).rotateY(a), { p: [x, 0, z], c: WHITE, g: .55 }); k.sph(.085, { p: [x + Math.sin(a - P2 / 2) * .58, 9.37, z + Math.cos(a - P2 / 2) * .58], c: WHITE, g: .55, s: [1.2, 1, 1.2] }, 10); }
    { const s: [number, number][] = []; for (let j = 0; j < 4; j++) { const a = P2 / 2 + j * P2, c0 = Math.cos(a), s0 = Math.sin(a), px = -s0, py = c0; for (const e of [-.09, .09]) s.push([c0 * .86 + px * e, s0 * .86 + py * e]); const m = a + P2 / 2; s.push([Math.cos(m) * .54, Math.sin(m) * .54]); } k.ext(s, .15, { p: [x, 9.3, z], r: [-P2, 0, 0], c: WHITE, g: .55 }); }
    hit(x, 0, z, 1, 9.5, 1); hit(x, 0, z, 1.4, .5, 1.4);
    // the cheek: a block level with the floor, then a slope down to the sidewalk between two raised edges
    const a = STEPS.z0 - .05, m = STEPS.z0 + 1.15, e = STEPS.z1 + .15, w = 1.5, top = -.12, foot = low + .28, prof: [number, number][] = [[-a, low - .6], [-a, top], [-m, top], [-m, top - .35], [-e, foot], [-e, low - .6]]; k.ext(prof, w, { p: [x - w / 2, 0, 0], r: [0, P2, 0], c: '#5b5853', g: .97 }); for (const s of [-1, 1]) k.ext([[-m, top - .33], [-m, top - .21], [-e, foot + .12], [-e, foot - .1]], .16, { p: [x + s * (w / 2 - .08) - .08, 0, 0], r: [0, P2, 0], c: '#a09b91', g: .95 }); st(x, top - .02, (a + m) / 2, w + .14, .14, m - a + .14, '#a5a096', .95);
    { const z = (a + m) / 2; k.lathe([[.2, 0], [.26, .03], [.42, .3], [.5, .36], [.46, .38], [.4, .3], [0, .28]], { p: [x, top + .12, z], c: '#5c5b58', g: .9 }, 18); for (let j = 0; j < 30; j++) { const q = j * 2.4, d = .36 * Math.sqrt(j / 30), bloom = j % 6 === 1; k.sph(bloom ? .045 : .1, { p: [x + Math.cos(q) * d, top + .52 + (j % 4) * .04 - d * .2 + (bloom ? .1 : 0), z + Math.sin(q) * d], c: bloom ? '#9c3b36' : ['#33502a', '#3f5a2e', '#2b4526'][j % 3], g: .95, s: [1, .7, 1] }, bloom ? 5 : 6); } hit(x, low - .5, z, w, top - low + .62, m - a); }
    col.quad(Q(x - w / 2, top - .3, m), Q(x + w / 2, top - .3, m), Q(x + w / 2, foot, e), Q(x - w / 2, foot, e));
    for (const s of [-w / 2, w / 2]) col.quad(Q(x + s, low - .6, m), Q(x + s, low - .6, e), Q(x + s, foot, e), Q(x + s, top - .3, m)); // closed at the sides: whoever brushed against it got under the slope, and was lifted on top
    col.quad(Q(x - w / 2, low - .6, e), Q(x + w / 2, low - .6, e), Q(x + w / 2, foot, e), Q(x - w / 2, foot, e));
  }
  for (const c of [-3.9, 1, 5.9]) { // iron pipe rails, one to each flight
    const x = MX + c + .02, y = (z: number) => low * (z - STEPS.z0) / (STEPS.z1 - STEPS.z0), a = STEPS.z0 - .1, e = STEPS.z1 - .2, l = Math.hypot(e - a, y(e) - y(a)), r = Math.atan2(y(a) - y(e), e - a); for (const z of [a, (a + e) / 2, e]) k.cyl(.027, .027, 1, { p: [x, y(z) + .42, z], c: '#8d9294', m: .6, g: .45 }, 8); k.cyl(.027, .027, l, { p: [x, (y(a) + y(e)) / 2 + .92, (a + e) / 2], r: [P2 + r, 0, 0], c: '#8d9294', m: .6, g: .45 }, 8);
  }
  for (const x of [-7.4, -2.5, 2.5, 7.4]) { k.box(.16, .3, .06, { p: [x, 4.2, .05], c: '#17191a', m: .5, g: .5 }); k.box(.06, .06, .2, { p: [x, 4.36, .14], c: '#17191a', m: .5, g: .5 }); k.cyl(.09, .13, .34, { p: [x, 4.12, .25], c: '#ffd9a0', e: 2.2, g: .4 }, 6); k.cyl(.02, .17, .13, { p: [x, 4.35, .25], c: '#17191a', m: .5, g: .5 }, 6); k.cyl(.11, .08, .05, { p: [x, 3.93, .25], c: '#17191a', m: .5, g: .5 }, 6); }
  for (const [y, c] of [[6.85, '#22201d'], [6.55, '#d9d6cc'], [6.25, '#b08a3c']] as [number, string][]) k.sph(.12, { p: [0, y, .16], c, g: .5 }, 12); k.box(.03, .95, .03, { p: [0, 6.6, .06], c: '#17191a' }); st(6.6, .02, 1, 1.5, .44, .42, '#8a857b', .95);
  // ---- solid parts
  // the hall inside is open: walls round it with the doorway left out, the ground under its floor, and everything from its ceiling up
  hit(0, -2.4, -DP / 2, 2 * H, 2.1, DP); hit(0, ROOF, -DP / 2, 2 * H, Y.ent - ROOF, DP); hit(0, -.3, -DP + .1, 2 * H, ROOF + .3, .2); for (const s of [-1, 1]) { hit(s * (H - .1), -.3, -DP / 2, .2, ROOF + .3, DP); hit(s * (ENTRY.half + H) / 2, -.3, -.1, H - ENTRY.half, ROOF + .3, .2); } hit(0, ENTRY.top, -.1, 2 * ENTRY.half, ROOF - ENTRY.top, .2);
  hit(0, Y.ent, -DP / 2, 2 * hx, Y.eaves - Y.ent, DP + 2 * OUT); hit(MX, Y.ent, (FRONT + OUT) / 2, 2 * (PH + OUT), Y.eaves - Y.ent, FRONT + OUT); hit(MX, -2.6, STEPS.z0 / 2, wide, 2.6, STEPS.z0);
  col.quad(Q(MX - PH, 0, STEPS.z0), Q(MX + PH, 0, STEPS.z0), Q(MX + PH, low - .03, STEPS.z1 + .05), Q(MX - PH, low - .03, STEPS.z1 + .05)); col.quad(Q(-hx, E, zf), Q(hx, E, zf), Q(ix, T, zf - run), Q(-ix, T, zf - run)); col.quad(Q(hx, E, zb), Q(-hx, E, zb), Q(-ix, T, zb + run), Q(ix, T, zb + run)); for (const s of [-1, 1]) col.quad(Q(s * hx, E, zf), Q(s * hx, E, zb), Q(s * ix, T, zb + run), Q(s * ix, T, zf - run)); col.quad(Q(-ix, T, zf - run), Q(ix, T, zf - run), Q(ix, T, zb + run), Q(-ix, T, zb + run));
  // ---- the low walls that hold the lawn up beside the sidewalks: three courses of dark weathered stone, each a little behind the one below, with a level top that drops in steps
  const course = (p0: number, p1: number, off: number, out: number, alongX: boolean) => { const m = (p0 + p1) / 2, l = p1 - p0, P = (t: number, o: number): [number, number] => alongX ? [t, off + out * o] : [off + out * o, t], h = [p0 + .2, m, p1 - .2], top = Math.max(...h.map(t => at(...P(t, -.9)))) + .06, foot = Math.min(...h.map(t => at(...P(t, .5)))) - .5, B = (o: number, d: number, y0: number, y1: number, c: string, cut = 0) => { const [x, z] = P(m, o); st(x, y0, z, alongX ? l - cut : d, y1 - y0, alongX ? d : l - cut, c, .97); };
    B(-.02, .34, foot, top - .46, '#3b3b38'); B(-.06, .34, top - .45, top - .24, '#43433f', .01); B(-.1, .34, top - .23, top - .04, '#474742', .01); B(-.12, .4, top - .05, top, '#56564f'); const [x, z] = P(m, -.08); hit(x, foot, z, alongX ? l : .4, top - foot, alongX ? .4 : l); for (let t = p0 + 1.3; t < p1 - .3; t += 1.9) for (const [y, e, o] of [[top - .45, 0, .115], [top - .23, .9, .075]] as const) { if (t + e > p1 - .2) continue; const [a, b] = P(t + e, o); st(a, y, b, alongX ? .025 : .01, .2, alongX ? .01 : .025, '#35322d', 1); } };
  { const zf = STEPS.z1 - .1, S = WALK.wall, N = 20.4; for (const [a, b] of [[S, -15.4], [-15.4, MX - PH - .3], [MX + PH + .3, 15], [15, N]]) course(a, b, zf, 1, true); for (const [a, b] of [[WALK.z + 1.35, -17.5], [-17.5, -9.3], [-9.3, -2.1], [-2.1, 4], [4, zf]]) course(a, b, S, -1, false); for (const [a, b] of [[-16, -8], [-8, 1], [1, zf]]) course(a, b, N, 1, false); }
  // ---- the walk to the side door: steps up from the sidewalk on 7th Street between pipe rails, a concrete path and its landing
  { const z = WALK.z, x0 = WALK.wall, y0 = at(x0 - .9, z) + .02, y1 = Math.max(at(x0 + 1.6, z), at(x0 + 3, z)) + .03, n = Math.max(3, Math.round((y1 - y0) / .15)), t = .32, w = 2.1, xe = x0 - .25 + n * t; for (let i = 0; i < n; i++) st(x0 - .25 + t * (i + .5), y0 - .5, z, t + .01, .5 + (y1 - y0) * (i + 1) / n, w, i % 2 ? '#8b877d' : '#827e75', .95); col.quad(Q(x0 - .5, y0, z - w / 2), Q(x0 - .5, y0, z + w / 2), Q(xe, y1, z + w / 2), Q(xe, y1, z - w / 2));
    const door = -H - 2, m = Math.max(2, Math.round((door - xe) / 1.2)), Y0 = (x: number) => Math.max(at(x, z - .8), at(x, z), at(x, z + .8)) + .035; for (let i = 0; i < m; i++) { const a = xe + (door - xe) * i / m, b = xe + (door - xe) * (i + 1) / m, y = i ? Y0((a + b) / 2) : y1; st((a + b) / 2, y - .3, z, b - a - .02, .3, 1.7, i % 2 ? '#8f8b81' : '#99958b', .96); }
    for (const e of [-1, 1]) for (const [h, r] of [[.92, .026], [.5, .022]]) { const Z = z + e * (w / 2 - .08), a = x0 - .45, b = xe + .3, l = Math.hypot(b - a, y1 - y0); k.cyl(r, r, l, { p: [(a + b) / 2, (y0 + y1) / 2 + h, Z], r: [0, 0, Math.atan2(y1 - y0, b - a) - P2], c: '#a9adad', m: .6, g: .45 }, 8); if (r > .023) for (const [x, y] of [[a, y0], [(a + b) / 2, (y0 + y1) / 2], [b, y1]]) k.cyl(.025, .025, h, { p: [x, y + h / 2, Z], c: '#a9adad', m: .6, g: .45 }, 8); }
    for (const e of [-2, 2.3]) st(-H - .9, -.45, -27.1 + e, 1.9, .5, .5, '#57534c', .95); }
  // ---- iron railings at both ends of the portico, from the wall to the corner columns
  for (const e of [-1, 1]) { const x = MX + e * (PH - .1), z1 = FRONT - 1.25; for (const y of [.1, .92]) k.box(.035, .035, z1 - .1, { p: [x, y, z1 / 2 + .05], c: '#1b1c1d', m: .4, g: .6 }); for (let z = .12; z <= z1; z += .14) k.box(.016, .84, .016, { p: [x, .5, z], c: '#1b1c1d', m: .4, g: .6 }); hit(x, 0, z1 / 2 + .05, .06, 1.05, z1 - .1); }
  // ---- the sign on its blue post, at the corner of the lawn
  { const [x, z] = SIGN, y = at(x, z); k.cyl(.11, .11, 3.6, { p: [x, y + 1.5, z], c: '#24439a', g: .5 }, 12); k.box(.3, 1.75, 2, { p: [x, y + 4.05, z], c: '#1c3480', g: .5 }); k.box(.26, .85, 2, { p: [x, y + 2.72, z], c: '#d8dad8', g: .5 }); hit(x, y - .3, z, .3, 5.2, .3); }
  return { g, k, col };
}
/** Where the post of the sign stands. */
export const SIGN: [number, number] = [-18.6, 5.6];

/** The two faces of the sign and the plate beside the middle door. The lodge's own emblem is left off: a row of columns stands in for it. */
function lettering(at: (x: number, z: number) => number): THREE.Group {
  const pic = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void, glow = 0) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.textAlign = 'center'; x.textBaseline = 'middle'; f(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: .6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow }); };
  const FONT = '"National Park Variable", Georgia, serif', G = new THREE.Group(), sign = pic(512, 680, x => {
    x.fillStyle = '#1f3c94'; x.fillRect(0, 0, 512, 440); x.fillStyle = '#e9ecee'; x.fillRect(0, 448, 512, 232); x.strokeStyle = '#e8edf4'; x.lineWidth = 6; x.strokeRect(16, 16, 480, 408); x.fillStyle = '#e8edf4';
    x.beginPath(); x.moveTo(256, 52); x.lineTo(356, 104); x.lineTo(156, 104); x.fill(); x.fillRect(150, 110, 212, 12); for (let i = 0; i < 4; i++) x.fillRect(166 + i * 54, 128, 20, 78); x.fillRect(142, 210, 228, 12); x.font = `800 74px ${FONT}`; x.fillText('MASONIC', 256, 282, 440); x.fillText('TEMPLE', 256, 358, 440); x.fillStyle = '#1b1d1f'; x.font = `700 54px ${FONT}`; ['BUILT 1921', 'HALL FOR RENT'].forEach((t, i) => x.fillText(t, 256, 520 + i * 88, 460));
  }, .12), plate = pic(256, 330, x => { x.fillStyle = '#33261b'; x.fillRect(0, 0, 256, 330); x.strokeStyle = '#a98a55'; x.lineWidth = 5; x.strokeRect(10, 10, 236, 310); x.fillStyle = '#d2b47a'; ['MASONIC', 'TEMPLE', '1921', 'NATIONAL REGISTER', 'OF HISTORIC PLACES'].forEach((t, i) => { x.font = `700 ${i < 3 ? 42 : 24}px ${FONT}`; x.fillText(t, 128, i < 3 ? 60 + i * 54 : 122 + i * 38, 214); }); });
  const [x, z] = SIGN, y = at(x, z), face = new THREE.PlaneGeometry(2, 2.6); for (const s of [-1, 1]) { const m = new THREE.Mesh(face, sign); m.position.set(x + s * .155, y + 3.61, z); m.rotation.y = s * P2; G.add(m); }
  const p = new THREE.Mesh(new THREE.PlaneGeometry(.62, .8), plate); p.position.set(2.5, 1.85, .04); G.add(p); return G;
}

export function buildTemple(T: Terrain, arch: THREE.Material): Landmark {
  const gy = floorOf(T), at = (x: number, z: number) => T.at(...place(x, z)) - gy, { g, k, col } = temple(gy, at), body = new THREE.Group(), obj = new THREE.Group(); obj.add(archMesh(g, arch), body); body.position.set(TEMPLE.x, gy, TEMPLE.z); body.rotation.y = Math.atan2(-dz, dx);
  body.add(rhododendrons(k, at, new Date(soloMs()).getMonth() + 1, SHRUBS), lettering(at)); const wood = new THREE.Mesh(k.geo(), KM), block = new THREE.Mesh(walls(), blocks()); for (const m of [wood, block]) { m.castShadow = m.receiveShadow = true; body.add(m); }
  const [x, z] = place(0, -DP / 2); return { name: 'Masonic Temple', x, z, r: 22, obj, col, far: 1400 };
}
/** Shrubs against the walls: x, z, half the width, height. */
export const SHRUBS: [number, number, number, number][] = [[-14.6, -1.4, 1.5, 2.1], [-14.1, -14.6, 1.1, 1.7], [10, 1.7, .9, 1], [11.9, 1.6, 1, 1.1], [-19.9, -31.2, 1.7, 1.5]];
