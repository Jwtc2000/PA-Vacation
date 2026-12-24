/** The Wharf's parking downtown: a covered level on the ground and a concrete deck over it. The ramp by the water leads up onto the deck, the one on the left, by the shops, leads down again,
 *  both one way. Shape and heights come from the 2017 lidar (wharf.json), the chain link railings, yellow column feet and lights from street photos. */
import * as THREE from 'three';
import { Col, Geo, type V3 } from '../../world/geo';
import { Kit, KM } from '../../world/kit';
import { archMesh, type Landmark } from '../../world/landmarks';
import { layer, PLAIN } from '../../world/spec';
import type { Terrain } from '../../world/types';
import W from './wharf.json';
import { DEEP, deckY, DOOR, edge, END, IN0, IN1, EAST, LONG, onDeck, OUT, place, RAMPS, rampY, ROWS, STALL, TIP, UP, WEST, type Cut } from './wharfdeck';

const P = (l: Parameters<typeof layer>[0]) => PLAIN + layer(l), TOP: V3 = [150, 148, 141], ROAD: V3 = [126, 125, 121], EDGE: V3 = [138, 134, 126], PAINT: V3 = [206, 206, 198], YELLOW: V3 = [204, 160, 44], BLUE: V3 = [116, 128, 138], SLAB = .5, RAIL = 1.07;
type Ground = Pick<Terrain, 'at'>;
/** Columns: along the edge over the water side and at the head of the stalls under it, always between two stalls. */
export const COLUMNS = [0, 3, 6, 9, 12, 15, 18].flatMap(k => { const s = 3.78 + k * STALL; return [[s, Math.min(19.6, edge(s) - .5)], [s, 14.1]]; }).filter(([s, o]) => s < 50 || o > 14.5);

const { eave: EAVE, ridge: RIDGE, o: [BACK] } = W.tower, MID = (IN0 + IN1) / 2, WIDE = IN1 - IN0;
/** The entrance tower: pale boards with white corners under a steep white roof, its gable dark behind the sign. */
function tower(g: Geo, col: Col, T: Ground) {
  const at = (s: number, o: number, y: number): V3 => { const [x, z] = place(s, o); return [x, y, z]; }, [x, z] = place(MID, (BACK + DOOR) / 2), foot = T.at(...place(MID, DOOR)) - .4, long = DOOR - BACK, slope = (RIDGE - EAVE) / (WIDE / 2), n = Math.hypot(1, slope);
  g.set(P('siding'), [176, 178, 185]); g.box(x, foot, z, long, EAVE - foot, WIDE, OUT[0], OUT[1]); col.box(x, foot, z, long, EAVE - foot, WIDE, OUT[0], OUT[1]);
  g.set(P('siding'), [40, 46, 52]); g.tri(at(IN0, DOOR, EAVE), at(IN1, DOOR, EAVE), at(MID, DOOR, RIDGE), [OUT[0], 0, OUT[1]], [0, 0, WIDE, 0, WIDE / 2, RIDGE - EAVE]);
  for (const k of [-1, 1]) { const low = WIDE / 2 + .35, y = RIDGE - low * slope, up = .16, f = DOOR + .4, q = (e: number, o: number, d: number) => at(MID + k * e, o, (e ? y : RIDGE) + d), nx = UP[0] * k * slope / n, nz = UP[1] * k * slope / n, L = low * n;
    g.set(P('shingle'), [196, 197, 195]); g.quad(q(0, BACK, up), q(low, BACK, up), q(low, f, up), q(0, f, up), [nx, 1 / n, nz], [0, 0, L, 0, L, f - BACK, 0, f - BACK]); col.quad(q(0, BACK, up), q(low, BACK, up), q(low, f, up), q(0, f, up));
    g.set(P('plaster'), [232, 233, 231]); g.quad(q(low, BACK, -.08), q(low, f, -.08), q(low, f, up), q(low, BACK, up), [UP[0] * k, 0, UP[1] * k], [0, 0, long, 0, long, .24, 0, .24]); g.quad(q(0, f, -.12), q(low, f, -.12), q(low, f, up), q(0, f, up), [OUT[0], 0, OUT[1]], [0, 0, L, 0, L, .28, 0, .28]);
    g.quad(q(0, DOOR, -.08), q(low, DOOR, -.08), q(low, f, -.08), q(0, f, -.08), [-nx, -1 / n, -nz], [0, 0, L, 0, L, .4, 0, .4]);
    const [cx, cz] = place(MID + k * (WIDE / 2 - .1), DOOR + .02); g.box(cx, foot, cz, .14, EAVE - foot, .32, OUT[0], OUT[1]); }
}

/** Everything of concrete, the collision, and the lines the railings follow. */
export function structure(T: Ground) {
  const g = new Geo(45, -258), col = new Col(), rails: V3[][] = [], posts: NonNullable<Landmark['posts']> = [], at = (s: number, o: number, y = 0): V3 => { const [x, z] = place(s, o); return [x, deckY(s, o) + y, z]; };
  const face = (a: V3, b: V3, c: V3, d: V3, up = 1, hard = true) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = (Math.hypot(...n) || 1) * (n[1] * up < 0 ? -1 : 1); g.quad(a, b, c, d, [n[0] / l, n[1] / l, n[2] / l], [a[0], a[2], b[0], b[2], c[0], c[2], d[0], d[2]]); if (hard) col.quad(a, b, c, d); };
  const side = (a: V3, b: V3, y0: number, y1: number, nx: number, nz: number, hard = true) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]); g.quad([a[0], a[1] + y0, a[2]], [b[0], b[1] + y0, b[2]], [b[0], b[1] + y1, b[2]], [a[0], a[1] + y1, a[2]], [nx, 0, nz], [0, 0, L, 0, L, y1 - y0, 0, y1 - y0]); if (hard) col.quad([a[0], a[1] + y0, a[2]], [b[0], b[1] + y0, b[2]], [b[0], b[1] + y1, b[2]], [a[0], a[1] + y1, a[2]]); };
  /** A low concrete kerb from a to b, `w` wide towards n. */
  const kerb = (a: V3, b: V3, nx: number, nz: number, w = .24, h = .15) => { const q = (p: V3, k: number, y: number): V3 => [p[0] + nx * w * k, p[1] + y, p[2] + nz * w * k]; g.set(P('concrete'), EDGE); face(q(a, 0, h), q(b, 0, h), q(b, 1, h), q(a, 1, h)); side(q(a, 1, 0), q(b, 1, 0), 0, h, nx, nz); };

  // ---- the deck: top, underside and the edge all round
  const S = [...Array.from({ length: 27 }, (_, i) => LONG * i / 26), (LONG + END) / 2, END], O = [WEST, 0, 2.5, 5, 7.5, 10, 12.5, 15, 17.5, EAST];
  for (let i = 0; i + 1 < S.length; i++) for (let j = 0; j + 1 < O.length; j++) { const c = (s: number, o: number, y = 0) => at(s, Math.min(o, edge(s)), y), a = S[i], b = S[i + 1]; if (O[j] >= edge(a) && O[j] >= edge(b)) continue; g.set(P('concrete'), TOP); face(c(a, O[j]), c(b, O[j]), c(b, O[j + 1]), c(a, O[j + 1])); g.set(P('concrete'), [112, 111, 107]); face(c(a, O[j], -SLAB), c(b, O[j], -SLAB), c(b, O[j + 1], -SLAB), c(a, O[j + 1], -SLAB), -1); }
  for (const [s0, s1] of [[IN0, (IN0 + IN1) / 2], [(IN0 + IN1) / 2, IN1]]) { g.set(P('concrete'), TOP); face(at(s0, DOOR), at(s1, DOOR), at(s1, WEST), at(s0, WEST)); g.set(P('concrete'), [112, 111, 107]); face(at(s0, DOOR, -SLAB), at(s1, DOOR, -SLAB), at(s1, WEST, -SLAB), at(s0, WEST, -SLAB), -1); }
  const ring = [[0, WEST], [0, EAST], [LONG, EAST], [END, TIP], [END, WEST], [IN1, WEST], [IN1, DOOR]], [lx0, lz0, lx1, lz1] = W.landing, open = (x: number, y: number, z: number) => [RAMPS.up, RAMPS.down].some(r => Math.abs((rampY(r.cuts, x, z, .1) ?? 99) - y) < .5) || (x > lx0 && x < lx1 && z > lz0 && z < lz1); let run: V3[] = [];
  for (let i = 0; i + 1 < ring.length; i++) {
    const [a, b] = [ring[i], ring[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / .5), os = -(b[1] - a[1]) / L, oo = (b[0] - a[0]) / L, nx = UP[0] * os + OUT[0] * oo, nz = UP[1] * os + OUT[1] * oo; // n points off the deck
    for (let k = 0; k < n; k++) { const p = at(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n), q = at(a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n), mx = (p[0] + q[0]) / 2, mz = (p[2] + q[2]) / 2; g.set(P('concrete'), EDGE); side(p, q, -SLAB, 0, nx, nz); const shut = open(mx, (p[1] + q[1]) / 2, mz) || !i && L * (k + .5) / n < W.walk[2][0] - W.walk[1][0] + .6;
      if (shut) { if (run.length > 1) rails.push(run); run = []; continue; } kerb(p, q, -nx, -nz); if (!run.length) run.push([p[0] - nx * .12, p[1], p[2] - nz * .12]); run.push([q[0] - nx * .12, q[1], q[2] - nz * .12]); }
  } if (run.length > 1) rails.push(run);
  for (const r of ROWS) for (let k = 0; k <= r.n; k++) { const s = r.from + k * STALL, w = .05; g.set(P('plaster'), PAINT); face(at(s - w, r.o - DEEP / 2, .015), at(s + w, r.o - DEEP / 2, .015), at(s + w, r.o + DEEP / 2, .015), at(s - w, r.o + DEEP / 2, .015), 1, false); }

  // ---- the ramps: a roadway between kerbs, on a solid foot where it is low and open below where cars pass under
  for (const { cuts, solid } of [RAMPS.up, RAMPS.down]) {
    const pt = (c: Cut, o: number, y = 0): V3 => { const x = c.x + c.nx * o, z = c.z + c.nz * o; return [x, Math.max(c.y, T.at(x, z) + .04) + y, z]; }, low = (c: Cut) => c.y - SLAB - T.at(c.x, c.z) < solid, line: [V3[], V3[]] = [[], []];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = cuts[i], b = cuts[i + 1], foot = low(a) && low(b); if ([[a, a.l], [a, a.r], [b, b.l], [b, b.r]].every(([c, o]) => onDeck((c as Cut).x + (c as Cut).nx * (o as number), (c as Cut).z + (c as Cut).nz * (o as number), -.6))) continue;
      const lift = (c: Cut, o: number): V3 => { const p = pt(c, o); if (onDeck(p[0], p[2])) p[1] -= .03; return p; }, mid = (a.l + a.r) / 2;
      for (const [o0, o1, p0, p1] of [[a.l, mid, b.l, mid], [mid, a.r, mid, b.r]]) { g.set(P('concrete'), ROAD); face(lift(a, o0), lift(b, p0), lift(b, p1), lift(a, o1)); if (!foot) { g.set(P('concrete'), [112, 111, 107]); face(pt(a, o0, -SLAB), pt(b, p0, -SLAB), pt(b, p1, -SLAB), pt(a, o1, -SLAB), -1); } }
      if (low(a) !== low(b)) { const c = low(a) ? a : b, u = low(a) ? 1 : -1; g.set(P('concrete'), EDGE); const p = pt(c, c.l), q = pt(c, c.r); side(p, q, T.at(c.x, c.z) - .4 - c.y, -.05, c.nz * u, -c.nx * u); }
      for (const e of [0, 1]) { const oa = e ? a.r : a.l, ob = e ? b.r : b.l, p = pt(a, oa), q = pt(b, ob), k = e ? 1 : -1, inside = onDeck(p[0], p[2], .05) && onDeck(q[0], q[2], .05); if (inside) { if (line[e].length > 1) rails.push(line[e]); line[e] = []; continue; }
        const h = Math.min(p[1] - T.at(p[0], p[2]), q[1] - T.at(q[0], q[2])); g.set(P('concrete'), EDGE); side(p, q, foot ? -h - .5 : -SLAB, 0, a.nx * k, a.nz * k); kerb(p, q, -a.nx * k, -a.nz * k); if (h < .22) { if (line[e].length > 1) rails.push(line[e]); line[e] = []; continue; } // no railing where the ramp meets the lot
        const w = (c: Cut, v: V3): V3 => [v[0] - c.nx * k * .12, v[1], v[2] - c.nz * k * .12]; if (!line[e].length) line[e].push(w(a, p)); line[e].push(w(b, q)); }
    }
    for (const l of line) if (l.length > 1) rails.push(l);
  }
  // an arrow on each ramp, the way it goes
  for (const [c, i] of [[RAMPS.up.cuts, 12], [RAMPS.down.cuts, 22]] as const) { const a = c[i], m = (a.l + a.r) / 2, q = (f: number, o: number): V3 => { const x = a.x + a.nx * (m + o) + a.nz * f, z = a.z + a.nz * (m + o) - a.nx * f; return [x, (rampY(c, x, z) ?? a.y) + .02, z]; }; g.set(P('plaster'), YELLOW); face(q(-1.1, -.09), q(.2, -.09), q(.2, .09), q(-1.1, .09), 1, false); g.tri(q(.2, -.36), q(1.1, 0), q(.2, .36), [0, 1, 0], [0, 0, 1, 0, 0, 1]); }

  // ---- what carries it: columns, and the painted wall at the end of the covered stalls
  const feet: V3[] = [], post = (x: number, z: number, top: number) => { const y = T.at(x, z) - .1; feet.push([x, y, z]); posts.push([x, y, z, top - y, .26]); };
  for (const [s, o] of COLUMNS) { const [x, z] = place(s, o); post(x, z, deckY(s, o) - SLAB + .02); }
  { const c = RAMPS.down.cuts.find(q => q.z > -235.2)!; post(c.x + c.nx * (c.r - .4), c.z + c.nz * (c.r - .4), c.y - SLAB + .02); }
  { const s = .22, o0 = 14.3, o1 = 19.9, o = (o0 + o1) / 2, [x, z] = place(s, o), y = T.at(x, z) - .2, h = deckY(s, o) - SLAB - y + .02; g.set(P('plaster'), BLUE); g.box(x, y, z, o1 - o0, h, .2, OUT[0], OUT[1]); col.box(x, y, z, o1 - o0, h, .2, OUT[0], OUT[1]); }

  for (const o of [-5, -2]) { const [x, z] = place(IN1 - .4, o); post(x, z, deckY(IN1, o) - SLAB + .02); }
  tower(g, col, T);

  // ---- the walkway along the shops' front, from the deck to the doors upstairs
  { const w = W.walk as [number, number][], y = deckY(0, WEST), f = w.flat(); g.set(P('concrete'), TOP); g.flat(f, undefined, y); col.flat(f, undefined, y); g.set(P('concrete'), [112, 111, 107]); g.flat(f, undefined, y - .3, -1);
    for (const [a, b] of [[w[2], w[3]], [w[3], w[4]], [w[4], w[0]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; g.set(P('concrete'), EDGE); side([a[0], y, a[1]], [b[0], y, b[1]], -.3, 0, nx, nz); }
    rails.push([w[2], w[3], w[4], w[0]].map(([x, z], i): V3 => [x + (i > 1 ? .1 : 0), y, z - (i < 3 ? .1 : 0)])); post(12, -248.5, y - .28); post(21.6, -247.1, y - .28); }

  // ---- the stairs down to the lot at the north-east corner
  { const y = at(49, EAST)[1], [x0, x1] = W.stairs.x, [z0, z1] = W.stairs.z, x = (x0 + x1) / 2, foot = T.at(x, z1) + .02, n = 22, r = (y - foot) / n, d = (z1 - z0) / n; g.set(P('concrete'), EDGE); g.box((lx0 + lx1) / 2, y - .3, (lz0 + lz1) / 2, lx1 - lx0, .29, lz1 - lz0, 1, 0, true); col.box((lx0 + lx1) / 2, y - .3, (lz0 + lz1) / 2, lx1 - lx0, .29, lz1 - lz0);
    for (let k = 0; k < n; k++) g.box(x, y - (k + 1) * r - .16, z0 + (k + .5) * d, x1 - x0, .16, d + .03, 1, 0, true); g.set(P('metal'), [96, 100, 102]); for (const e of [x0, x1]) g.beam([e, y - .2, z0], [e, foot - .1, z1], .2);
    col.quad([x0, y, z0], [x1, y, z0], [x1, foot, z1], [x0, foot, z1]); for (const e of [x0 + .04, x1 - .04]) rails.push([[e, y, z0], [e, foot, z1]]); rails.push([[lx0 + 1.25, y, lz0 + .08], [lx1 - .05, y, lz0 + .08], [lx1 - .05, y, lz1]], [[lx0 + .35, y, lz1 - .06], [x0, y, lz1 - .06]]); post(lx1 - .3, lz0 + .3, y - .28); }

  for (const l of rails) for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], h = 1.45; col.quad([a[0], a[1] - .1, a[2]], [b[0], b[1] - .1, b[2]], [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]]); }
  return { g, col, rails, feet, posts };
}

/** Points no more than `gap` metres apart along a railing, always with its ends. */
export function stepped(l: V3[], gap: number): V3[] {
  const d = [0]; for (let i = 1; i < l.length; i++) d.push(d[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][2] - l[i - 1][2])); const L = d[d.length - 1], n = Math.max(1, Math.ceil(L / gap)), o: V3[] = []; let j = 0;
  for (let k = 0; k <= n; k++) { const t = L * k / n; while (j < l.length - 2 && d[j + 1] < t) j++; const u = (t - d[j]) / (d[j + 1] - d[j] || 1); o.push([0, 1, 2].map(q => l[j][q] + (l[j + 1][q] - l[j][q]) * u) as V3); } return o;
}
function wire() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); for (const [a, b, p, q] of [[-4, 28, 36, 68], [28, -4, 68, 36], [-4, 36, 36, -4], [28, 68, 68, 28]]) { g.moveTo(a, b); g.lineTo(p, q); } g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
/** The red letters in the tower's gable. The name is made up. */
const NAME = 'PILINGS';
function letters() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 176; const g = c.getContext('2d')!; g.fillStyle = '#17090a'; g.fillRect(0, 0, 512, 176); g.font = '900 128px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ff2f2a'; g.shadowColor = '#ff2f2a'; g.shadowBlur = 16; g.fillText(NAME, 256, 94, 476);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** What hangs on the tower's front: windows, the pale board between them, the doors and the sign. `a` runs from its left corner, as you stand before it. */
function front(k: Kit, obj: THREE.Group, X: number, Z: number) {
  const r: [number, number, number] = [0, Math.atan2(OUT[0], OUT[1]), 0], put = (a: number, y: number, w: number, h: number, c: string, out: number, g = .8, d = .06) => { const [x, z] = place(IN0 + a, DOOR + out); k.box(w, h, d, { p: [x - X, y, z - Z], r, c, g }); }, deck = deckY(MID, WEST);
  const pane = (a: number, y: number, w: number, h: number) => { put(a, y, w + .16, h + .16, '#e6e7e4', .03); put(a, y, w, h, '#1b252c', .06, .12); };
  for (const [a, w] of [[.62, .5], [1.75, .5], [2.35, .5], [3.45, .5], [4.05, .5]]) { pane(a, EAVE - 1.45, w, 1.6); pane(a, EAVE - 4.1, w, .9); }
  put(2.95, EAVE - 2.95, 3.1, .95, '#d3d6d6', .08, .7, .12); put(MID - IN0, deck + 1.12, 2.1, 2.24, '#e6e7e4', .03); for (const e of [-.49, .49]) { put(MID - IN0 + e, deck + 1.08, .9, 2.04, '#22303a', .06, .12); put(MID - IN0 + e * .3, deck + 1.05, .04, .5, '#b8bcbd', .12, .3); }
  const [x, z] = place(MID, DOOR + .14), t = letters(), s = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.065), new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.3, roughness: .5 })); s.position.set(x, EAVE + .62, z); s.rotation.y = r[1]; put(MID - IN0, EAVE + .62, 3.2, 1.16, '#1c1f22', .08, .6, .1); obj.add(s);
}
export function buildWharf(T: Terrain, arch: THREE.Material): Landmark {
  const X = 45, Z = -258, { g, col, rails, feet, posts } = structure(T), obj = new THREE.Group(), k = new Kit(), pos: number[] = [], uv: number[] = [], S = { c: '#8d9395', m: .5, g: .5 };
  for (const l of rails) { let run = 0; const q = stepped(l, 2.4), fine = stepped(l, .8);
    for (const [x, y, z] of q) k.cyl(.03, .03, RAIL + .1, { p: [x - X, y + RAIL / 2 - .05, z - Z], ...S }, 6);
    for (let i = 0; i + 1 < fine.length; i++) { const a = fine[i], b = fine[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), yaw = Math.atan2(dx, dz), tilt = Math.PI / 2 - Math.asin(dy / L); for (const [h, t] of [[RAIL, .028], [.14, .018]]) { const e = new THREE.CylinderGeometry(t, t, L + .02, 6, 1, true); e.rotateX(tilt); e.rotateY(yaw); k.add(e, { p: [(a[0] + b[0]) / 2 - X, (a[1] + b[1]) / 2 + h, (a[2] + b[2]) / 2 - Z], ...S }); }
      const f = (p: V3, h: number, u: number) => { pos.push(p[0] - X, p[1] + h, p[2] - Z); uv.push(u / .16, h / .16); }; f(a, .14, run); f(b, .14, run + L); f(b, RAIL, run + L); f(a, .14, run); f(b, RAIL, run + L); f(a, RAIL, run); run += L; } }
  for (let i = 0; i < feet.length; i++) { const [x, y, z] = feet[i], h = posts[i][3]; k.cyl(.23, .23, h, { p: [x - X, y + h / 2, z - Z], c: '#b9b6ad', g: .9 }, 14); k.cyl(.238, .238, 1.05, { p: [x - X, y + .6, z - Z], c: '#d3a22c', g: .7 }, 14); }
  // lamps: under the deck, and on poles over it
  for (const s of [6, 16, 26, 36, 46, 53]) for (const o of [4.2, 10.4]) { const [x, z] = place(s, o); k.box(.34, .1, .34, { p: [x - X, deckY(s, o) - SLAB - .05, z - Z], c: '#fff1cf', g: .4, e: 2.4 }); }
  for (const [s, o] of [[9.55, 19.6], [25.2, 19.6], [44.35, 19.6], [55.1, 6.5]]) { const [x, z] = place(s, o), y = deckY(s, o); posts.push([x, y, z, 5.4, .1]); k.cyl(.055, .075, 5.4, { p: [x - X, y + 2.7, z - Z], c: '#4a4f52', m: .4, g: .5 }, 10); k.cyl(.17, .2, .3, { p: [x - X, y + .15, z - Z], c: '#b9b6ad' }, 12); for (const e of [-1, 1]) { const [hx, hz] = [x + OUT[0] * e * .5 - X, z + OUT[1] * e * .5 - Z], r: [number, number, number] = [0, Math.atan2(OUT[0], OUT[1]), 0]; k.box(.3, .12, .62, { p: [hx, y + 5.42, hz], r, c: '#3a3f42', m: .3, g: .5 }); k.box(.22, .02, .46, { p: [hx, y + 5.35, hz], r, c: '#fff1cf', e: 3 }); } }
  front(k, obj, X, Z);
  const m = new THREE.Mesh(k.geo(), KM); m.position.set(X, 0, Z); m.castShadow = m.receiveShadow = true; obj.add(archMesh(g, arch), m);
  const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); n.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); n.computeVertexNormals(); const net = new THREE.Mesh(n, new THREE.MeshStandardMaterial({ color: '#8d9395', alphaMap: wire(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .5, metalness: .4 })); net.position.set(X, 0, Z); net.receiveShadow = true; obj.add(net);
  return { name: 'The Wharf parking', x: X, z: Z, r: 48, obj, col, far: 750, posts };
}
