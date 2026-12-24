/** The Clallam County Courthouse of 1914 (Francis W. Grant), 319 Lincoln Street: red brick with cast stone, a portico of two tall Ionic columns, and a clock tower with a red dome.
 *  Plan and roof height come from the 2017 lidar, the tower's 82 ft above the street, its 16 ft square and the 100 in dials from the National Register form (87001459),
 *  bays and ornament from street photos. The four dials show the game's time and glow at night. tools/pa/split_courthouse.py takes the box this replaces off the map.
 *  Local frame: x along the front from north (-) to south (+), y up from the lawn, z out of the front wall towards Lincoln Street; the building lies behind it, z < 0. */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { Col, Geo, type V3 } from '../../world/geo';
import { Kit, KM } from '../../world/kit';
import { archMesh, type Landmark } from '../../world/landmarks';
import { U } from '../../world/materials';
import { rhododendrons, yard, yardSign } from './courtyard';
import { soloMs } from './events/calendar';
import { GLASS, layer, PLAIN } from '../../world/spec';
import type { Terrain } from '../../world/types';

/** The middle of the front wall, the way the front looks, half its length and the depth of the building. */
export const COURT = { x: -198.58, z: 263.55, dx: -.516, dz: .8567, half: 15.75, deep: 20, tower: -4.6 };
const { dx, dz, half: H, deep: DP } = COURT, NX = -dz, NZ = dx;
export const place = (x: number, z: number): [number, number] => [COURT.x + dx * x + NX * z, COURT.z + dz * x + NZ * z];
/** Heights above the lawn: water table, the two floors' windows, cornice and parapet, and the stages of the tower. */
export const Y = { band: 1.9, w1: [3, 5.35], w2: [7.45, 9.35], frieze: 9.7, cornice: 10.3, top: 11.6, shaft: 17.7, belfry: 19.3, eaves: 21.4, dome: 23.3, tip: 24.2 } as const;
const BRICK: V3 = [150, 104, 84], CREAM = '#e4dcc4', RED = '#8f3a2c', DARK = '#3b2a22', DOOR = '#4a2c1e', BR = PLAIN + layer('brick');
const P2 = Math.PI / 2;

/** Hour and minute hands, clockwise from twelve. */
export const hands = (hour: number): [number, number] => [(hour % 12) / 12 * Math.PI * 2, hour % 1 * Math.PI * 2];
function dial() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!, disc = (r: number, f: string) => { g.fillStyle = f; g.beginPath(); g.arc(S / 2, S / 2, r * S / 2, 0, 7); g.fill(); };
  g.fillStyle = '#eee9da'; g.fillRect(0, 0, S, S); disc(.9, '#aab5b0'); disc(.6, '#eee9da'); disc(.565, '#a3afaa'); g.fillStyle = '#14171a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${S * .115}px Georgia, "Times New Roman", serif`;
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { g.save(); g.translate(S / 2, S / 2); g.rotate(i * Math.PI / 6); g.scale(1, 1.15); g.fillText(t, 0, -S * .33, S * .15); g.restore(); });
  for (let i = 0; i < 60; i++) { g.save(); g.translate(S / 2, S / 2); g.rotate(i * Math.PI / 30); g.fillRect(-S * .003, -S * .447, S * .006, S * (i % 5 ? .013 : .022)); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Everything but the clock: brick, glass and roofs for the shared wall material, stone and wood as a kit, and the collision. */
export function courthouse(gy: number) {
  const g = new Geo(COURT.x, COURT.z), k = new Kit(), col = new Col(), S = { c: CREAM, g: .85 };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number) => { const [X, Z] = place(x, z); g.box(X, gy + y, Z, w, h, d, dx, dz); };
  const hit = (x: number, y: number, z: number, w: number, h: number, d: number) => { const [X, Z] = place(x, z); col.box(X, gy + y, Z, w, h, d, dx, dz); };
  const st = (x: number, y: number, z: number, w: number, h: number, d: number, c = CREAM) => k.box(w, h, d, { p: [x, y + h / 2, z], c, g: .85 });
  /** A run of stone along all four sides: y, height, and how far it stands out. */
  const girdle = (y: number, h: number, o: number) => { for (const [z, s] of [[0, 1], [-DP, -1]]) st(0, y, z + s * o / 2, 2 * H + 2 * o, h, o); for (const s of [-1, 1]) st(s * (H + o / 2), y, -DP / 2, o, h, DP); };
  // ---- the body and the bay that stands out in front, with the entry set back between the columns
  const PW = 5.35, PZ = 1.3, EW = 2.95; g.set(BR, BRICK); box(0, -1.5, -DP / 2, 2 * H, Y.top + 1.3, DP); for (const s of [-1, 1]) box(s * (PW + EW) / 2, -1.5, PZ / 2 - .05, PW - EW, Y.top + 1.3, PZ + .1); box(0, 9.5, PZ / 2 - .05, 2 * EW, Y.top - 9.7, PZ + .1); box(0, -1.5, PZ / 2 - .05, 2 * EW, 3.5, PZ + .1);
  g.set(PLAIN + layer('gravelroof'), [120, 118, 114]); { const r = [[-H, 0], [H, 0], [H, -DP], [-H, -DP]].flatMap(([x, z]) => place(x, z)); g.flat(r, undefined, gy + Y.top - .19); }
  girdle(-1.5, 1.95, .1); girdle(Y.band - .25, .36, .16); girdle(Y.frieze, .2, .08); girdle(Y.cornice, .3, .72); girdle(Y.cornice + .3, .14, .5); girdle(Y.top - .22, .22, .12);
  // the bay's own bands: a plain architrave and cornice over the columns, then a low gable
  for (const [y, h, o] of [[-1.5, 1.95, .1], [Y.frieze - .1, .42, .12], [Y.cornice, .3, .72], [Y.cornice + .3, .14, .5]]) st(0, y, PZ + o / 2 - .3, 2 * PW + 2 * o, h, o + .6); for (const s of [-1, 1]) st(s * (PW + EW) / 2, Y.band - .25, PZ / 2 + .08, PW - EW + .32, .36, PZ + .16);
  { const Q = (x: number, y: number, z: number): V3 => { const p = place(x, z); return [p[0], gy + y, p[1]]; }, n: V3 = [NX, 0, NZ]; g.set(BR, BRICK); g.quad(Q(-PW, 10.7, PZ), Q(PW, 10.7, PZ), Q(PW, Y.top - .1, PZ), Q(-PW, Y.top - .1, PZ), n, [0, 0, 10.7, 0, 10.7, .8, 0, .8]); g.tri(Q(-2.9, Y.top - .1, PZ), Q(2.9, Y.top - .1, PZ), Q(0, Y.top + .95, PZ), n, [0, 0, 5.8, 0, 2.9, 1]); }
  for (const s of [-1, 1]) { st(s * (PW + 2.9) / 2, Y.top - .22, PZ / 2, PW - 2.7, .24, PZ + .24); k.box(3.15, .24, PZ + .24, { p: [s * 1.45, Y.top + .43, PZ / 2], r: [0, 0, -s * .35], ...S }); }
  // modillions under the cornice, all round
  const dent = (x: number, z: number, side: boolean) => k.box(side ? .5 : .24, .26, side ? .24 : .5, { p: [x, Y.cornice - .14, z], ...S });
  for (let i = 0; i < 40; i++) { const x = -H + .4 + i * (2 * H - .8) / 39; if (Math.abs(x) > PW + .3) dent(x, .25, false); dent(x, -DP - .25, false); } for (let i = 0; i < 26; i++) for (const s of [-1, 1]) dent(s * (H + .25), -.35 - i * (DP - .7) / 25, true);
  // ---- windows: glass set in a stone frame, a transom and a mullion, a sill on two blocks, and the pattern of small stones below it
  type Side = [number, number, number]; const SIDES: Record<string, Side> = { w: [0, 0, 0], e: [0, -DP, Math.PI], s: [H, -DP / 2, P2], n: [-H, -DP / 2, -P2] };
  const win = (side: Side, t: number, y0: number, y1: number, w: number, o = 0, sill = true, stones = false, plain = false) => {
    const [sx, sz, a] = side, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): [number, number] => [sx + c * u + s * (v + o), sz - s * u + c * (v + o)], h = y1 - y0;
    const p = (u: number, y: number, v: number, W: number, hh: number, d: number, col = CREAM, rz = 0) => { const q = at(u, v); k.box(W, hh, d, { p: [q[0], y, q[1]], r: [0, a, rz], c: col, g: .8 }); };
    const A = place(...at(t - w / 2, .02)), B = place(...at(t + w / 2, .02)), n = place(...at(t, 1)), m = place(...at(t, 0)); g.set(GLASS, [70, 66, 60], w, h, (t * 7 + y0 * 3 | 0) % 3 ? 2 : 3); g.wall(A[0], A[1], B[0], B[1], gy + y0, gy + y1, n[0] - m[0], n[1] - m[1], gy + y0);
    for (const e of [-1, 1]) p(t + e * (w / 2 + .03), (y0 + y1) / 2, .07, .12, h, .14); p(t, y1 + .05, .08, w + .24, .16, .18); if (!plain) { p(t, y1 - h * .27, .06, w, .09, .1); if (w > 1.2) p(t, y0 + h * .365, .06, .12, h * .73, .1); }
    if (sill) { p(t, y0 - .09, .14, w + .5, .2, .3); for (const e of [-1, 1]) p(t + e * (w / 2 + .08), y0 - .3, .08, .2, .24, .18); }
    if (stones) { for (const u of [-.62, -.36, .36, .62]) for (const v of [-.72, -1.02]) p(t + u, y0 + v - (Math.abs(u) > .5 ? 0 : .12), .03, .15, .15, .07); p(t, y0 - .84, .03, .25, .25, .07, CREAM, Math.PI / 4); }
  };
  for (const [sd, ts] of [['w', [-12.4, -8.3, 8.3, 12.4]], ['e', [-13, -8.4, 8.4, 13]], ['s', [-7.6, -3.8, 0, 3.8, 7.6]], ['n', [-7.6, -3.8, 0, 3.8, 7.6]]] as const) for (const t of ts) { win(SIDES[sd], t, Y.w1[0], Y.w1[1], 1.5); win(SIDES[sd], t, Y.w2[0], Y.w2[1], 1.5, 0, true, true); win(SIDES[sd], t, .55, 1.6, 1.3, 0, false, false, true); }
  for (const s of [-1, 1]) { win(SIDES.w, s * 4.15, Y.w1[0], Y.w1[1], .85, PZ); win(SIDES.w, s * 4.15, Y.w2[0], Y.w2[1], .85, PZ, false); st(s * 4.15, 6.65, PZ + .2, 1.35, .7, .4); st(s * 4.15, 7.33, PZ + .24, 1.55, .12, .5); for (const e of [-1, 1]) st(s * 4.15 + e * .5, 6.3, PZ + .12, .18, .38, .24); }
  // ---- the entry: doors under a stone hood, a pattern of stones, and a wide window above
  for (const e of [-1, 1]) { k.box(.92, 2.5, .08, { p: [e * .47, 3.25, .05], c: DOOR, g: .5 }); k.box(.56, 1.4, .02, { p: [e * .47, 3.6, .1], c: '#1b2226', g: .15, m: .3 }); k.box(.05, .4, .05, { p: [e * .1, 3.1, .13], c: '#b08d3f', m: .8, g: .3 }); st(e * 1.75, 2, .12, .34, 2.9, .24); st(e * 1.05, 2, .08, .2, 2.6, .16); k.box(.42, 2.1, .04, { p: [e * 1.37, 3.3, .04], c: '#1b2226', g: .15, m: .3 }); }
  st(0, 4.6, .1, 2.3, .22, .2); st(0, 4.9, .3, 4.3, .3, .6); st(0, 5.2, .12, 2.9, 1.15, .24); for (const e of [-1, 1]) { st(e * 1.95, 5.2, .1, .3, .75, .2); for (const u of [.75, 1.15, 1.65, 2.05]) for (const v of [6.55, 6.85]) st(e * u, v, .04, .17, .17, .08); } k.box(.24, .24, .08, { p: [0, 6.8, .04], r: [0, 0, Math.PI / 4], ...S });
  win(SIDES.w, 0, 7.4, 9.3, 1.9, 0, false); for (const e of [-1, 1]) win(SIDES.w, e * 1.65, 7.4, 9.3, .55, 0, false, false, true); st(0, 7.12, .18, 4.6, .2, .36); st(0, 9.42, .5, 2 * EW, .1, 1.2, '#6e4437');
  for (const e of [-1, 1]) { // the two fluted columns, on plinths, with their scrolls
    const x = e * 2.42, z = PZ - .28, r = .42, fl: [number, number][] = [...Array(48)].map((_, i) => { const a = i * Math.PI / 24, q = i % 2 ? r : r * .9; return [Math.cos(a) * q, Math.sin(a) * q]; }); st(x, 1.98, z, 1.1, .24, 1.1); k.cyl(.5, .54, .2, { p: [x, 2.32, z], ...S }, 24); k.ext(fl, 6.75, { p: [x, 2.42, z], r: [-P2, 0, 0], ...S }); k.cyl(.46, .4, .16, { p: [x, 9.24, z], ...S }, 24);
    for (const f of [-1, 1]) k.cyl(.19, .19, .95, { p: [x + f * .42, 9.24, z], r: [P2, 0, 0], ...S }, 16); st(x, 9.36, z, 1.12, .16, 1.0);
  }
  // ---- eleven steps, their cheek walls and the two globe lamps
  for (let i = 0; i < 11; i++) k.box(4.2, .182 * (11 - i) + .6, .34, { p: [0, (.182 * (11 - i) - .6) / 2, PZ + .17 + i * .33], c: '#8d8a83', g: .95 });
  for (const e of [-1, 1]) { g.set(BR, BRICK); box(e * 2.5, -1, PZ + .9, .8, 2.6, 1.8); st(e * 2.5, 1.6, PZ + .95, 1, .3, 2); box(e * 2.5, -1, PZ + 2.75, .6, 1.6, 1.9); st(e * 2.5, .6, PZ + 2.75, .75, .2, 2); k.lathe([[.3, 1.9], [.3, 2.05], [.16, 2.2], [.13, 3.7], [.22, 3.8], [.2, 3.9]], { p: [e * 2.5, 0, PZ + 1.35], ...S }, 16); k.sph(.27, { p: [e * 2.5, 4.13, PZ + 1.35], c: '#f4efe0', g: .4, e: 2.5 }); }
  { const q = (x: number, y: number, z: number): V3 => { const p = place(x, z); return [p[0], gy + y, p[1]]; }; col.quad(q(-2.1, 2, PZ), q(2.1, 2, PZ), q(2.1, -.1, PZ + 3.7), q(-2.1, -.1, PZ + 3.7)); for (const e of [-1, 1]) hit(e * 2.5, -1, PZ + 1.8, .8, 2.7, 3.7); }
  hit(0, -1.5, -DP / 2, 2 * H, Y.top + 1.5, DP); for (const s of [-1, 1]) hit(s * (PW + EW) / 2, -1.5, PZ / 2, PW - EW, Y.top + 1.5, PZ); hit(0, 9.5, PZ / 2, 2 * EW, Y.top - 9.5, PZ); hit(0, -1.5, PZ / 2, 2 * EW, 3.5, PZ); for (const e of [-1, 1]) hit(e * 2.42, 2, PZ - .28, .84, 7.5, .84);
  // ---- roof lights and the row of solar panels
  st(-8.5, Y.top - .2, -9, 5, .9, 3.4); k.box(5.3, .12, 3.7, { p: [-8.5, Y.top + .76, -9], c: '#dfe3e2', g: .4 }); for (let i = 0; i < 9; i++) k.box(1.1, .05, 2, { p: [2 + i * 1.3, Y.top + .35, -13.5], r: [.5, 0, 0], c: '#15233f', g: .15, m: .5 });
  // ---- the tower: a brick shaft that narrows a little, the cornice, an open belfry and the dome
  const tz = COURT.tower, B0 = 3, B1 = 2.72, y0 = Y.top - 1, q = (sx: number, sz: number, b: number, y: number): V3 => { const p = place(sx * b, tz + sz * b); return [p[0], gy + y, p[1]]; }; g.set(BR, BRICK);
  for (const [a, b, n] of [[[-1, 1], [1, 1], [0, 1]], [[1, 1], [1, -1], [1, 0]], [[1, -1], [-1, -1], [0, -1]], [[-1, -1], [-1, 1], [-1, 0]]]) { const o = place(0, 0), m = place(n[0], n[1]), h = Y.shaft - y0; g.quad(q(a[0], a[1], B0, y0), q(b[0], b[1], B0, y0), q(b[0], b[1], B1, Y.shaft), q(a[0], a[1], B1, Y.shaft), [m[0] - o[0], 0, m[1] - o[1]], [0, 0, 2 * B0, 0, 2 * B0, h, 0, h]); }
  hit(0, y0, tz, 2 * B0, Y.belfry - y0, 2 * B0); hit(0, Y.belfry, tz, 3.8, Y.dome - Y.belfry, 3.8);
  for (const [y, h, b] of [[Y.shaft - .05, .5, 2.86], [Y.shaft + .45, .16, 3.05], [Y.shaft + .61, .2, 3.16], [Y.shaft + .81, .79, 2.92], [Y.belfry - .12, .14, 3], [Y.eaves - .35, .3, 2], [Y.eaves - .06, .12, 2.14], [Y.eaves + .06, .08, 2.24]]) st(0, y, tz, 2 * b, h, 2 * b);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // corner piers, set aslant, each with a pair of columns and a spike on top
    k.box(1, Y.eaves - Y.belfry, .6, { p: [sx * 1.6, (Y.eaves + Y.belfry) / 2, tz + sz * 1.6], r: [0, sx * sz * Math.PI / 4, 0], ...S }); for (const e of [-1, 1]) k.cyl(.13, .15, 1.75, { p: [sx * (1.8 + e * .2), Y.belfry + .88, tz + sz * (1.8 - e * .2)], ...S }, 12);
    k.box(1.15, .2, .7, { p: [sx * 1.8, Y.eaves + .03, tz + sz * 1.8], r: [0, sx * sz * Math.PI / 4, 0], ...S }); k.cyl(.02, .15, .6, { p: [sx * 1.82, Y.eaves + .42, tz + sz * 1.82], ...S }, 8);
  }
  for (let i = 0; i < 4; i++) { // each side: an arch between two narrow openings
    const h = Y.eaves - Y.belfry - .3, s = new THREE.Shape([[-1.35, 0], [1.35, 0], [1.35, h], [-1.35, h]].map(v => new THREE.Vector2(v[0], v[1]))), a = new THREE.Path(); a.moveTo(-.4, .25); a.lineTo(.4, .25); a.lineTo(.4, 1.12); a.absarc(0, 1.12, .4, 0, Math.PI, false); a.lineTo(-.4, .25); s.holes.push(a);
    for (const e of [-1, 1]) s.holes.push(new THREE.Path([[e * .72, .25], [e * .98, .25], [e * .98, 1.12], [e * .72, 1.12]].map(v => new THREE.Vector2(v[0], v[1])))); const an = i * P2; k.add(new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: false, curveSegments: 10 }), { p: [Math.sin(an) * 1.45, Y.belfry, tz + Math.cos(an) * 1.45], r: [0, an, 0], ...S });
  }
  k.lathe([[.62, 0], [.56, .12], [.4, .5], [.33, .85], [.2, 1], [0, 1.03]], { p: [0, Y.belfry + .45, tz], c: '#4a4a44', m: .6, g: .5 }, 20); k.box(2.9, .14, .14, { p: [0, Y.belfry + 1.5, tz], c: DARK });
  k.cyl(1.62, 1.72, .42, { p: [0, Y.eaves + .34, tz], ...S }, 28); k.lathe([[1.62, 0], [1.6, .28], [1.45, .7], [1.12, 1.06], [.68, 1.29], [.2, 1.37]], { p: [0, Y.eaves + .53, tz], c: RED, g: .55 }, 28); k.lathe([[.24, 0], [.3, .08], [.16, .2], [.14, .3], [0, 1]], { p: [0, Y.dome - .05, tz], ...S }, 10);
  return { g, k, col };
}

export function buildCourthouse(T: Terrain, arch: THREE.Material): Landmark {
  const gy = T.at(...place(0, 2.5)), { g, k, col } = courthouse(gy), body = new THREE.Group(), obj = new THREE.Group(); obj.add(archMesh(g, arch), body); body.position.set(COURT.x, gy, COURT.z); body.rotation.y = Math.atan2(-dz, dx);
  const at = (x: number, z: number) => T.at(...place(x, z)) - gy; yard(k, col, at, (x, y, z) => { const p = place(x, z); return [p[0], gy + y, p[1]]; }); body.add(rhododendrons(k, at, new Date(soloMs()).getMonth() + 1), yardSign(at));
  const stone = new THREE.Mesh(k.geo(), KM); stone.castShadow = stone.receiveShadow = true; body.add(stone);
  const t = dial(), face = new THREE.MeshStandardMaterial({ map: t, emissive: '#ffe9bd', emissiveMap: t, emissiveIntensity: 0, roughness: .35 }), black = new THREE.MeshStandardMaterial({ color: '#101214', roughness: .5 }), rimK = new Kit(); rimK.tor(1.33, .09, { c: CREAM, g: .8 }); const rim = rimK.geo(), disc = new THREE.CircleGeometry(1.33, 40);
  const hand = (l: number, w: number, z: number) => { const s = new THREE.Shape([[-w / 2, -.22], [w / 2, -.22], [w * .7, l * .72], [0, l], [-w * .7, l * .72]].map(v => new THREE.Vector2(v[0], v[1]))), q = new THREE.ShapeGeometry(s); q.translate(0, 0, z); return q; }, hg = hand(.72, .13, .05), mg = hand(1.12, .09, .07), hs: THREE.Mesh[] = [], ms: THREE.Mesh[] = [];
  const cy = 15.75, lean = Math.atan2(3 - 2.72, Y.shaft - Y.top + 1), b = 3 - (cy - Y.top + 1) * Math.tan(lean) + .05;
  for (let i = 0; i < 4; i++) { const a = i * P2, f = new THREE.Group(); f.position.set(Math.sin(a) * b, cy, COURT.tower + Math.cos(a) * b); f.rotation.set(-lean, a, 0, 'YXZ'); const h = new THREE.Mesh(hg, black), m = new THREE.Mesh(mg, black); f.add(new THREE.Mesh(disc, face), new THREE.Mesh(rim, KM), h, m); hs.push(h); ms.push(m); body.add(f); }
  stone.onBeforeRender = () => { const [h, m] = hands(G.s?.hour ?? 10.15); for (const q of hs) q.rotation.z = -h; for (const q of ms) q.rotation.z = -m; face.emissiveIntensity = U.uNight.value * .9; };
  const [x, z] = place(0, -DP / 2); return { name: 'Clallam County Courthouse', x, z, r: 20, obj, col, far: 1400 };
}
