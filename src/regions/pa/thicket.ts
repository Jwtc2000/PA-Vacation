/** The undergrowth of Port Angeles: brambles, salal and bare winter shrubs on the bluffs, down the creek ravines and along the edges of the woods.
 *  Where it stands and how high comes from the 2017 lidar (public/data-pa/brush.bin, made by tools/pa/read_brush.py), in 2 m squares. Which plant
 *  each one is, its turn and its shade are made up. Far off there are fewer, larger plants, so a hillside stays covered for a fraction of the cost.
 *  Garden shrubs and hedges come the same way in 1 m squares, from garden.bin (tools/pa/make_gardens.py).
 *  Nothing here is solid: a player can push through, and the plants around them bend down so that the camera is not buried in leaves. */
import { GLADES } from './nature/ground';
import * as THREE from 'three';
import { WAYS } from './parks/ways';
import { G, clamp } from '../../core/ctx';
import { REGION } from '../../core/region';
import { hidden } from '../../core/lod';
import { Pool } from '../../world/kit';
import { U } from '../../world/materials';
import { Rng, hash } from '../../world/types';
import { dust } from './snow';
import { stops, TOWN_RAILS } from './rails';
import { season, twigTex } from './seasons';

export const CELL = 2, REACH = 280, FULL = 60;
/** Garden shrubs: smaller squares, drawn less far. */
export const BED = 1, NEAR_BY = 170;
const TILE = 32; /* squares along the side of one tile of plants */
export interface Brush { x0: number; z0: number; w: number; h: number; /** Side of a square in metres. */ cell: number; /** Height of the brush in each square, in 25 cm steps; 0 is none. */ v: Uint8Array }

/** Undoes the packing: height and how many squares alike, or for bare ground a second byte with the rest of the count. */
export function unpack(b: ArrayBuffer, cell = CELL): Brush {
  const [x0, z0, w, h] = new Int16Array(b, 0, 4), q = new Uint8Array(b, 8), v = new Uint8Array(w * h); let n = 0;
  for (let i = 0; i < q.length; i++) { const t = q[i] >> 4; if (t) { const e = n + (q[i] & 15) + 1; v.fill(t, n, e); n = e; } else n += ((q[i] & 15) << 8 | q[++i]) + 1; }
  if (n !== v.length) throw new Error('brush.bin or garden.bin is damaged'); return { x0, z0, w, h, cell, v };
}
export const tall = (b: Brush, x: number, z: number) => { const i = Math.floor((x - b.x0) / b.cell), j = Math.floor((z - b.z0) / b.cell); return i < 0 || j < 0 || i >= b.w || j >= b.h ? 0 : b.v[j * b.w + i] * .25; };

/** Takes the brush out of a circle, such as where forest birds feed beside a trail. */
export function clear(b: Brush, x: number, z: number, r: number) { for (let j = Math.floor((z - r - b.z0) / b.cell); j <= (z + r - b.z0) / b.cell; j++) for (let i = Math.floor((x - r - b.x0) / b.cell); i <= (x + r - b.x0) / b.cell; i++) if (i >= 0 && j >= 0 && i < b.w && j < b.h && Math.hypot(b.x0 + (i + .5) * b.cell - x, b.z0 + (j + .5) * b.cell - z) < r) b.v[j * b.w + i] = 0; }

let town: Brush | undefined;
/** Runs of brush in a square of land `size` metres wide: x, z and length of each row, for the ground under it (gen.worker.ts). Nothing grows as lawn there. */
export function shaded(x0: number, z0: number, size: number, b = town): number[] {
  const o: number[] = []; if (b) for (let z = z0; z < z0 + size; z += b.cell) for (let x = x0, from = NaN; x <= x0 + size; x += b.cell) { const on = x < x0 + size && tall(b, x + .1, z + .1) > 0; if (on && from !== from) from = x; else if (!on && from === from) { o.push(from, z, x - from); from = NaN; } } return o;
}

/** No brush on a guard rail, nor between it and its street. */
export function mown(b: Brush) {
  for (const r of TOWN_RAILS) for (const q of stops(r.p, .8)) for (let o = -.6; o < 3; o += .6) { const i = Math.floor((q.x + q.uz * o - b.x0) / b.cell), j = Math.floor((q.z - q.ux * o - b.z0) / b.cell); if (i >= 0 && j >= 0 && i < b.w && j < b.h) b.v[j * b.w + i] = 0; }
  for (const { p, w } of WAYS) for (let k = 0; k < p.length; k += 2) for (let u = -w / 2 - .9; u <= w / 2 + .9; u += .5) for (let v = -w / 2 - .9; v <= w / 2 + .9; v += .5) { const i = Math.floor((p[k] + u - b.x0) / b.cell), j = Math.floor((p[k + 1] + v - b.z0) / b.cell); if (i >= 0 && j >= 0 && i < b.w && j < b.h) b.v[j * b.w + i] = 0; } // nor on the trails the parks add
  return b;
}

/** No bush on a sidewalk (walks.json): people walk there, and the camera would hang in the leaves. */
export const PASS = 1.5;
export function swept(b: Brush, w: { n: number[]; e: [number, number, number, number, number[]?][] }) {
  const S = b.cell, far = PASS + S * .2; for (const [a, z, k, , mid] of w.e) { if (k === 2) continue; const p = [w.n[a * 2], w.n[a * 2 + 1], ...(mid ?? []), w.n[z * 2], w.n[z * 2 + 1]]; // in decimetres
    for (let q = 0; q + 3 < p.length; q += 2) { const ax = p[q] / 10, az = p[q + 1] / 10, dx = p[q + 2] / 10 - ax, dz = p[q + 3] / 10 - az, n = Math.ceil(Math.hypot(dx, dz) / S) || 1; for (let t = 0; t <= n; t++) { const x = ax + dx * t / n - b.x0, y = az + dz * t / n - b.z0;
      for (let j = Math.max(0, Math.floor((y - far) / S)); j <= Math.min(b.h - 1, (y + far) / S); j++) for (let i = Math.max(0, Math.floor((x - far) / S)); i <= Math.min(b.w - 1, (x + far) / S); i++) if (b.v[j * b.w + i] && Math.hypot((i + .5) * S - x, (j + .5) * S - y) < far) b.v[j * b.w + i] = 0; } } } return b;
}

/** Which plants stay at a distance (those ranked under this), and how much wider the ones left must be to cover the same ground. */
export const kept = (d: number) => d <= FULL ? 1 : Math.max(.14, (FULL / d) ** 1.4);
export const wider = (d: number) => kept(d) ** -.42;

/** The line from the camera (ax, az) to the player: brush whose leaves reach into it is trodden down to LOW metres. Returns the height to draw. */
export const LOW = .55, CLEARING = 1.1;
export function bent(x: number, z: number, w: number, h: number, ax: number, az: number, bx: number, bz: number) {
  if (h <= LOW) return h; const ex = bx - ax, ez = bz - az, t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1), 0, 1), gap = Math.hypot(x - ax - ex * t, z - az - ez * t) - w - CLEARING, k = clamp(gap / 1.2 + 1, 0, 1); return LOW + (h - LOW) * k * k * (3 - 2 * k);
}

/** Numbers per plant. */
export const EACH = 10;
/** How the ground climbs along x and z at a place, by no more than 45 degrees: plants on a bank lie along it. */
const lean = (at: (x: number, z: number) => number, x: number, z: number) => { const u = (at(x + 1, z) - at(x - 1, z)) / 2, v = (at(x, z + 1) - at(x, z - 1)) / 2, k = 1 / Math.max(1, Math.hypot(u, v)); return [u * k, v * k]; };
/** One plant is x, y, z, turn, width, height, shade, rank and the slope along x and z, and they come in order of rank. `bare` picks the leafless ones, which stand in drifts among the rest. */
export function plants(b: Brush, tx: number, tz: number, bare: boolean, at: (x: number, z: number) => number): Float32Array {
  const o: number[][] = [], bed = b.cell === BED, S = b.cell;
  for (let j = tz * TILE; j < Math.min(b.h, (tz + 1) * TILE); j++) for (let i = tx * TILE; i < Math.min(b.w, (tx + 1) * TILE); i++) {
    const s = j * b.w + i, h = b.v[s] * .25; if (!h) continue; const r = (q: number) => hash(s, q), drift = hash((i >> 2) + 7, (j >> 2) + 3); if ((bed ? drift < .22 : r(0) * .5 + drift * .5 < .57) !== bare) continue;
    if (bed) { const x = b.x0 + i + .25 + r(1) * .5, z = b.z0 + j + .25 + r(2) * .5; o.push([x, at(x, z) - .08, z, r(3) * 6.283, (bare ? .7 + r(4) * .4 : .75 + r(4) * .3) + Math.max(0, h - 1.4) * .25, h * (bare ? .95 + r(5) * .35 : .85 + r(5) * .2), .75 + drift * .35 + r(6) * .12, r(7), ...lean(at, x, z)]); continue; }
    const x = b.x0 + (i + r(1)) * S, z = b.z0 + (j + r(2)) * S; o.push([x, at(x, z) - .12, z, r(3) * 6.283, bare ? 1.3 + r(4) * .9 : 1.6 + r(4) * 1.1, bare ? h * (1 + r(5) * 1.1) + .5 : Math.min(2.7, h * (.45 + r(5) * .8)), .62 + r(6) * .5, r(7), ...lean(at, x, z)]);
  }
  return Float32Array.from(o.sort((a, c) => a[7] - c[7]).flat());
}

/** A mound of leafy sprays, one unit in radius and height. */
export function mound(seed = 12): THREE.BufferGeometry {
  const R = new Rng(seed), p: number[] = [], n: number[] = [], u: number[] = [], ix: number[] = [], V = THREE.Vector3;
  for (let i = 0; i < 17; i++) {
    const ring = i < 9 ? 0 : i < 15 ? 1 : 2, a = (ring ? (i - 9) / 6 : i / 9) * 6.283 + R.r(-.25, .25), r = [.62, .4, .08][ring], y = [.3, .66, .84][ring], out = new V(Math.cos(a), [.35, .9, 3][ring], Math.sin(a)).normalize();
    const j = R.r(.75, 1.2), c = new V(Math.cos(a) * r * j, y * R.r(.7, 1.15), Math.sin(a) * r * j), nr = out.clone().add(new V(R.r(-.4, .4), R.r(-.3, .3), R.r(-.4, .4))).normalize(), s = new V(-nr.z, 0, nr.x).normalize(), t = new V().crossVectors(nr, s), w = [.5, .5, .44][ring] * R.r(.75, 1.3), q = p.length / 3, f = R.n() < .5 ? 1 : -1;
    for (const [e, g] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = c.clone().addScaledVector(s, e * w).addScaledVector(t, g * w * (t.y < 0 ? -1 : 1) * .8), m = v.clone().sub(new V(0, .1, 0)).normalize().lerp(new V(0, 1, 0), .3).normalize(); p.push(v.x, Math.max(-.05, v.y), v.z); n.push(m.x, m.y, m.z); u.push(e * f * .5 + .5, g * .5 + .5); } ix.push(q, q + 1, q + 2, q, q + 2, q + 3);
  }
  return geo(p, n, u, ix);
}
/** Twigs that fan up out of the ground. */
export function fan(): THREE.BufferGeometry {
  const R = new Rng(5), p: number[] = [], n: number[] = [], u: number[] = [], ix: number[] = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 * 2 + R.r(-.2, .2), c = Math.cos(a), s = Math.sin(a), b = R.r(0, .35), w = R.r(.42, .6), h = R.r(.75, 1.02), l = R.r(.1, .4), q = p.length / 3; for (const [e, g] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const o = b + l * g; p.push(c * o - s * e * w, h * g - .03, s * o + c * e * w); n.push(c * .4, .9, s * .4); u.push(e * .5 + .5, g); } ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  return geo(p, n, u, ix);
}
function geo(p: number[], n: number[], u: number[], ix: number[]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeBoundingSphere(); return g; }

/** Bramble leaves in threes on arching canes, some darker below and some lit on top. */
function brambleTex(): THREE.CanvasTexture {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d')!, R = new Rng(63); x.fillStyle = 'rgba(48,66,32,0)'; x.fillRect(0, 0, n, n); x.lineCap = 'round';
  const leaf = (l: number, L: number, H: number, S: number) => { x.fillStyle = `hsl(${H},${S}%,${L}%)`; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .5, -l * .35, 0, -l); x.quadraticCurveTo(-l * .5, -l * .35, 0, 0); x.fill(); x.strokeStyle = `hsla(${H - 8},${S}%,${L + 11}%,.6)`; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -l * .9); x.stroke(); };
  for (let k = 0; k < 4; k++) for (let i = 0; i < 110; i++) { // from the shade inside to the light outside
    const a = R.r(0, 6.283), d = Math.sqrt(R.n()) * n * (.45 - k * .012), px = n / 2 + Math.cos(a) * d, py = n / 2 + Math.sin(a) * d, L = 10 + k * 5 + R.r(-3, 5), red = R.n() < .015; x.save(); x.translate(px, py); x.rotate(R.r(0, 6.283));
    if (R.n() < .22) { x.strokeStyle = `hsl(${R.r(8, 30)},28%,${16 + k * 4}%)`; x.lineWidth = 2.2; x.beginPath(); x.moveTo(-30, 0); x.quadraticCurveTo(0, -14, 34, 4); x.stroke(); }
    for (const t of [-1.05, 0, 1.05]) { x.save(); x.rotate(t); leaf(R.r(17, 27), L, red ? R.r(18, 40) : R.r(84, 118), red ? 38 : R.r(24, 38)); x.restore(); } x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function cloth(map: THREE.Texture, color: string, cut: number, snow: number, /** How much light gets in at the foot. */ foot = .38): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map, color, alphaTest: cut, side: THREE.DoubleSide, roughness: .85, envMapIntensity: .7 });
  m.onBeforeCompile = s => {
    s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;varying float vH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position.y;{float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.4,w=position.y*position.y*.012;transformed.x+=sin(uTime*1.3+ph+position.z*5.)*w;transformed.z+=cos(uTime*1.1+ph+position.x*5.)*w;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(' + foot.toFixed(2) + ',1.05,smoothstep(-.05,.8,vH));' /* little light gets in at the foot */).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor*=.25;material.specularF90=0.;' /* leaves seen edge-on would shine like frost */);
    dust(s, U.uSnow, snow, .1, .8);
  };
  if (foot !== .38) m.customProgramCacheKey = () => 'cloth' + foot; return m;
}

/** Plants of one kind near the camera. It makes them tile by tile from the map of brush, so world.ts only has to call update(). */
export class Thicket extends Pool {
  private seen = -1;
  constructor(scene: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, max: number, private b: Brush, private bare: boolean, private at: (x: number, z: number) => number, /** Wider and lower, for a shrub in leaf. */ private full = false, private reach = REACH) { super(scene, [{ g, m }], max, reach, false, true); this.meshes[0].name = b.cell === BED ? 'garden' : bare ? 'twigs' : 'brambles'; }
  override update(cx: number, cz: number, fx: number, fz: number, scale = 1) {
    const b = this.b, S = b.cell * TILE, R = Math.ceil(this.reach / S), ax = Math.floor((cx - b.x0) / S), az = Math.floor((cz - b.z0) / S), here = ax * 4096 + az;
    if (here !== this.seen) { this.seen = here; for (const k of [...this.items.keys()]) { const [x, z] = k.split(':').map(Number); if (Math.abs(x - ax) > R + 1 || Math.abs(z - az) > R + 1) this.items.delete(k); } }
    const a = this.meshes[0].instanceMatrix.array as Float32Array, c = this.meshes[0].instanceColor!.array as Float32Array, D = this.reach * scale, me = G.player?.p, P = me && Math.hypot(me.x - cx, me.z - cz) < 12 ? me : { x: cx, z: cz }; let n = 0, made = this.items.size ? 0 : -400;
    for (let ring = 0; ring <= R; ring++) for (let j = -ring; j <= ring; j++) for (let i = -ring; i <= ring; i += Math.abs(j) === ring ? 1 : ring * 2 || 1) { // nearest tiles first, so a full pool drops the far ones
      const tx = ax + i, tz = az + j; if (tx < 0 || tz < 0 || tx * TILE >= b.w || tz * TILE >= b.h) continue; const mx = b.x0 + (tx + .5) * S - cx, mz = b.z0 + (tz + .5) * S - cz, md = Math.hypot(mx, mz); if (md - S * .71 > D || (md > S && hidden(mx, mz, md, fx, fz, S * .75))) continue;
      const k = tx + ':' + tz; let it = this.items.get(k); if (!it) { if (made++ > 3) continue; this.items.set(k, it = plants(b, tx, tz, this.bare, this.at)); }
      const most = kept(md - S * .71); for (let e = 0; e < it.length && n < this.max; e += EACH) {
        if (it[e + 7] > most) break; const dx = it[e] - cx, dz = it[e + 2] - cz, d = Math.hypot(dx, dz), grow = Math.min(1, d < FULL ? 1 : (kept(d) - it[e + 7]) / kept(d) * 6, (D - d) / 25); if (grow <= .05 || (d > 12 && hidden(dx, dz, d, fx, fz, 5))) continue;
        const w = it[e + 4] * wider(d) * (.4 + .6 * grow) * (this.full ? 1.3 : 1), tall = it[e + 5] * grow * (this.full ? .6 : 1), h = d < 16 ? bent(it[e], it[e + 2], w, tall, cx, cz, P.x, P.z) : tall, q = Math.cos(it[e + 3]) * w, s = Math.sin(it[e + 3]) * w, gx = it[e + 8], gz = it[e + 9], o = n * 16;
        a[o] = q; a[o + 1] = gx * q - gz * s; a[o + 2] = -s; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = h; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = s; a[o + 9] = gx * s + gz * q; a[o + 10] = q; a[o + 11] = 0; a[o + 12] = it[e]; a[o + 13] = it[e + 1]; a[o + 14] = it[e + 2]; a[o + 15] = 1; const v = it[e + 6], warm = it[e + 3] * .06; c[n * 3] = v * (.86 + warm); c[n * 3 + 1] = v; c[n * 3 + 2] = v * (1.05 - warm); n++;
      }
    }
    this.n = n; const m = this.meshes[0]; m.count = n; m.visible = n > 0; for (const t of [m.instanceMatrix, m.instanceColor!]) { t.clearUpdateRanges(); t.addUpdateRange(0, n * t.itemSize); t.needsUpdate = true; }
  }
}
/** The town's undergrowth, for world.ts to keep up to date with its other pools. Empty anywhere else. */
export async function overgrown(scene: THREE.Object3D, at: (x: number, z: number) => number): Promise<Pool[]> {
  if (REGION.id !== 'pa') return []; const get = async (n: string) => { const r = await fetch(REGION.data + n); if (!r.ok) throw new Error('Missing game data: ' + n); return r; }, walks = get('walks.json').then(r => r.json()), load = async (n: string, cell: number) => swept(mown(unpack(await (await get(n)).arrayBuffer(), cell)), await walks);
  const [b, q] = await Promise.all([load('brush.bin', CELL), load('garden.bin', BED)]), leafless = season() === 'winter'; for (const [x, z] of Object.values(GLADES)) clear(b, x, z, 9); town = b;
  return [new Thicket(scene, mound(44), cloth(brambleTex(), '#b9c08c', .42, .75), 6000, q, false, at, false, NEAR_BY), new Thicket(scene, leafless ? fan() : mound(31), leafless ? cloth(twigTex(), '#8d8072', .3, .4) : cloth(brambleTex(), '#f2ffd2', .42, .75), 3000, q, true, at, !leafless, NEAR_BY), new Thicket(scene, mound(), cloth(brambleTex(), leafless ? '#a5a67a' : '#dfe8c4', .42, .75), 9000, b, false, at), new Thicket(scene, leafless ? fan() : mound(31), leafless ? cloth(twigTex(), '#978b7c', .3, .4) : cloth(brambleTex(), '#f2ffd2', .42, .75), 9000, b, true, at, !leafless)];
}
