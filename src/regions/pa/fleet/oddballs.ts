/** Port Angeles's joke vehicles, in the places of the original's: a cedar hot tub, a sockeye salmon and a geoduck, all on wheels. Built in code to the same shape as the baked car models, so they drive, park and show up for other players like any car.
 *  The driver sits outside, on the seats listed in SEAT (src/vehicles/jokes.ts): keep something to sit on there. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bakedMat, type Baked } from '../../../core/assets';
import { blob } from '../../../npc/blob';

type V = [number, number, number];
/** Name: roughness, metalness. A lamp is a stuff whose paint share is 0: it lights up at night. */
const STUFF = { cedar: [.7, 0], band: [.35, .8], water: [.08, 0], iron: [.55, .5], tyre: [.92, 0], hub: [.3, .8], lamp: [.3, 0], flesh: [.42, 0], head: [.38, 0], fin: [.5, 0], shell: [.62, 0], pearl: [.25, 0], mantle: [.45, 0], neck: [.55, 0], duck: [.4, 0], bill: [.45, 0], dark: [.5, 0], canvas: [.9, 0], brass: [.28, .9], tail: [.3, 0], soak: [.6, 0], run: [.6, 0], dig: [.6, 0], towel: [.95, 0] } as const satisfies Record<string, readonly [number, number]>;
type Stuff = keyof typeof STUFF; const NAMES = Object.keys(STUFF) as Stuff[], CELL = 256, N = 5;
let atlas: THREE.CanvasTexture | undefined;
function picture() {
  if (atlas) return atlas; const c = document.createElement('canvas'); c.width = c.height = CELL * N; const x = c.getContext('2d')!, S = CELL; let q = 23; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  const fade = (...s: string[]) => { const g = x.createLinearGradient(0, 0, 0, S); s.forEach((k, i) => g.addColorStop(i / (s.length - 1), k)); x.fillStyle = g; x.fillRect(0, 0, S, S); }, dots = (n: number, col: string, a: number, b: number, h = S) => { x.fillStyle = col; for (let i = 0; i < n; i++) { x.beginPath(); x.ellipse(r() * S, r() * h, a * (.5 + r()), b * (.5 + r()), r() * 3, 0, 7); x.fill(); } };
  const DRAW: Partial<Record<Stuff, () => void>> = {
    cedar() { fade('#b8784a', '#9c5f38'); for (let i = 0; i < 16; i++) { const X = i * S / 16; x.fillStyle = ['#c08556', '#a96b42', '#b47549', '#98603a'][i * 7 % 4]; x.fillRect(X, 0, S / 16 - 1.5, S); x.strokeStyle = '#6d3f2255'; x.lineWidth = 1; for (let j = 0; j < 4; j++) { const a = X + 2 + r() * 11; x.beginPath(); x.moveTo(a, 0); x.bezierCurveTo(a + r() * 4 - 2, S / 3, a + r() * 4 - 2, S * .66, a, S); x.stroke(); } x.fillStyle = '#4b2a16'; x.fillRect(X + S / 16 - 1.5, 0, 1.5, S); } },
    water() { fade('#3fa3a8', '#58bdbd'); x.strokeStyle = '#d8f4ee'; x.globalAlpha = .55; x.lineWidth = 2.5; for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(r() * S, r() * S, 8 + r() * 22, 5 + r() * 12, r() * 3, 0, 2 + r() * 4); x.stroke(); } x.globalAlpha = .8; dots(120, '#f3fffc', 3, 3); x.globalAlpha = 1; },
    // a sockeye in its spawning colours: dark back, red side, pale belly, half moons of scales
    flesh() { fade('#5d1a18', '#a52a1f', '#d23b28', '#d8462f', '#e0705a', '#eac3ad'); for (let b = 0; b < 22; b++) for (let a = 0; a < 24; a++) { x.strokeStyle = b < 16 ? '#7d1c1666' : '#c98a7455'; x.lineWidth = 1.4; x.beginPath(); x.arc((a + (b % 2) / 2) * 11.2, b * 12, 6.4, .2, Math.PI - .2); x.stroke(); } x.strokeStyle = '#7d1c16aa'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, S * .44); x.lineTo(S, S * .44); x.stroke(); dots(34, '#2f0f0f', 3, 2.2, S * .3); },
    head() { fade('#2c3f2c', '#47603c', '#6c8450', '#aebb8e', '#dfe0c8'); dots(40, '#1f2d20', 3, 2.4, S * .4); }, fin() { fade('#7a1f19', '#b8382a'); x.strokeStyle = '#5a1512'; x.lineWidth = 2; for (let i = 0; i < 18; i++) { x.beginPath(); x.moveTo(i * 15, 0); x.lineTo(i * 15 + 8, S); x.stroke(); } },
    // growth rings around the hinge, which sits at the middle of the shell's lower edge
    shell() { fade('#d9c8a4', '#e6d9bb'); for (let i = 26; i > 0; i--) { const k = i / 26; x.fillStyle = i % 3 ? (i % 2 ? '#dccba6' : '#e9ddc0') : '#b99f74'; x.beginPath(); x.ellipse(S * .46, S * .62, S * .6 * k, S * .66 * k, 0, 0, 7); x.fill(); } x.globalAlpha = .5; dots(130, '#8d744f', 5, 1.6); x.globalAlpha = 1; },
    pearl() { fade('#f7f1e6', '#efe1d6', '#e4e8ea'); }, mantle() { fade('#d9ab84', '#c08c66'); dots(80, '#a8734f55', 9, 4); }, neck() { fade('#c99d74', '#d8b48c'); for (let i = 0; i < 40; i++) { x.strokeStyle = i % 2 ? '#8f6646aa' : '#efd5b0aa'; x.lineWidth = 1 + r() * 2.5; x.beginPath(); const y = i * 6.6; x.moveTo(0, y); x.bezierCurveTo(S / 3, y + r() * 8 - 4, S * .66, y + r() * 8 - 4, S, y); x.stroke(); } },
    tyre() { fade('#1b1c1d', '#1b1c1d'); x.fillStyle = '#2d2f31'; for (let i = 0; i < 32; i++) x.fillRect(i * 8, 0, 4, S); }, towel() { fade('#eef3ef', '#eef3ef'); x.fillStyle = '#11596b'; for (const y of [30, 60, 190, 220]) x.fillRect(0, y, S, 16); }, canvas() { fade('#ff8a66', '#ea6f4b'); }
  };
  const FLAT: Partial<Record<Stuff, string>> = { band: '#8f979c', iron: '#23282b', hub: '#c3c9cc', lamp: '#fff0cf', duck: '#f6c630', bill: '#ea7a24', dark: '#14181a', brass: '#c99b4a', tail: '#c81f1a' }, PLATE: Partial<Record<Stuff, string>> = { soak: 'SOAKIN', run: 'UPSTRM', dig: 'DIG IT' };
  NAMES.forEach((n, i) => {
    x.save(); x.translate(i % N * CELL, Math.floor(i / N) * CELL); x.beginPath(); x.rect(0, 0, S, S); x.clip(); const t = PLATE[n];
    if (t) { fade('#cfe3ea', '#f5f7f4', '#f5f7f4'); x.fillStyle = '#11596b'; x.beginPath(); x.moveTo(0, 90); for (const [a, b] of [[40, 58], [70, 76], [112, 34], [150, 70], [190, 48], [256, 88]]) x.lineTo(a, b); x.lineTo(S, 104); x.lineTo(0, 104); x.fill(); x.fillStyle = '#0b2530'; x.font = "800 82px 'National Park Variable',system-ui"; x.textAlign = 'center'; x.fillText(t, S / 2, 200, 236); }
    else if (DRAW[n]) DRAW[n]!(); else { x.fillStyle = FLAT[n]!; x.fillRect(0, 0, S, S); } x.restore();
  });
  atlas = new THREE.CanvasTexture(c); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4; return atlas;
}
/** Gathers parts into one mesh. Each part takes its picture from the side it is widest on; 'side' always looks from the left. axle: 0 still, 1 front wheel, 2 rear wheel. */
class Yard {
  l: THREE.BufferGeometry[] = [];
  add(g0: THREE.BufferGeometry, s: Stuff, p: V = [0, 0, 0], r: V = [0, 0, 0], k: V = [1, 1, 1], o: { side?: boolean; axle?: number } = {}) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(); for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    g.computeBoundingBox(); const b = g.boundingBox!, z = b.getSize(new THREE.Vector3()), P = g.attributes.position, M = g.attributes.normal, n = P.count, uv = new Float32Array(n * 2), aB = new Float32Array(n * 4), i = NAMES.indexOf(s), [ro, me] = STUFF[s], cu = i % N, cv = N - 1 - Math.floor(i / N), fit = (t: number) => .015 + Math.min(1, Math.max(0, t)) * .97;
    for (let t = 0; t < n; t += 3) { const m = [0, 0, 0]; for (let j = t; j < t + 3; j++) { m[0] += M.getX(j); m[1] += M.getY(j); m[2] += M.getZ(j); } const [ax, ay, az] = m.map(Math.abs), side = o.side || (ax >= ay && ax >= az), top = !o.side && ay > ax && ay >= az; for (let j = t; j < t + 3; j++) { const X = (P.getX(j) - b.min.x) / (z.x || 1), Y = (P.getY(j) - b.min.y) / (z.y || 1), Z = (P.getZ(j) - b.min.z) / (z.z || 1); uv.set([(cu + fit(side ? (!o.side && m[0] > 0 ? 1 - Z : Z) : m[2] < 0 && !top ? 1 - X : X)) / N, (cv + fit(top ? Z : Y)) / N], j * 2); aB.set([s === 'lamp' || s === 'tail' ? 0 : 1, ro, me, o.axle === 1 ? .35 : o.axle === 2 ? .7 : 0], j * 4); } }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aB', new THREE.BufferAttribute(aB, 4)); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...k))); this.l.push(g); return this;
  }
  box(w: number, h: number, d: number, s: Stuff, p: V, r?: V) { return this.add(new THREE.BoxGeometry(w, h, d), s, p, r); }
  rod(r: number, h: number, s: Stuff, p: V, t?: V, r2 = r, n = 16) { return this.add(new THREE.CylinderGeometry(r2, r, h, n), s, p, t); }
  ball(r: number, s: Stuff, p: V, k?: V) { return this.add(new THREE.SphereGeometry(r, 22, 16), s, p, undefined, k); }
  hose(pts: V[], r: number, s: Stuff, n = 32) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), n, r, 12), s); }
  /** A flat shape in the side view, [forward, up], given some thickness. */
  sheet(pts: [number, number][], t: number, s: Stuff, p: V, r?: V) { const h = new THREE.Shape(); h.moveTo(...pts[0]); h.splineThru(pts.slice(1).map(q => new THREE.Vector2(...q))); return this.add(new THREE.ExtrudeGeometry(h, { depth: t, bevelEnabled: true, bevelSize: t * .5, bevelThickness: t * .5, bevelSegments: 2, curveSegments: 20 }).translate(0, 0, -t / 2).rotateY(-Math.PI / 2), s, p, r); }
  clay(parts: { a: V; b?: V; r: number; r2?: number; f?: V; k?: number }[], cell: number, s: Stuff, side = false) { return this.add(blob(parts.map(q => ({ ...q, b: q.b ?? q.a, r2: q.r2 ?? q.r, f: q.f ?? [1, 1, 1] as V, k: q.k ?? .1, bone: 'b', c: '#fff' })), [{ n: 'b', p: [0, 0, 0] }], cell).g, s, undefined, undefined, undefined, { side }); }
  /** Four wheels with spokes, the front pair at z = f and the rear at z = b. */
  wheels(x: number, f: number, b: number, r: number, w: number) {
    for (const [z, axle] of [[f, 1], [b, 2]]) { this.rod(.035, x * 2, 'iron', [0, r, z], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) {
      const at: V = [s * x, r, z], e: V = [0, 0, Math.PI / 2], o = { axle }; this.add(new THREE.TorusGeometry(r - w * .48, w * .48, 12, 30).rotateY(Math.PI / 2), 'tyre', at, undefined, undefined, o).add(new THREE.CylinderGeometry(r - w * .85, r - w * .85, w * .8, 26, 1, true), 'hub', at, e, undefined, o).add(new THREE.CylinderGeometry(w * .3, w * .3, w * 1.05, 14), 'brass', at, e, undefined, o).add(new THREE.CylinderGeometry(r - w * .9, r - w * .9, w * .2, 26), 'dark', at, e, undefined, o);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, m = (r - w * .8) / 2; this.add(new THREE.BoxGeometry(w * .5, m * 2, w * .24), 'hub', [at[0], r + Math.cos(a) * m, z + Math.sin(a) * m], [a, 0, 0], undefined, o); }
    } } return this;
  }
  /** A small ship's wheel leaning toward the driver. */
  helm(x: number, y: number, z: number, r = .15) { this.add(new THREE.TorusGeometry(r * .82, .017, 10, 28), 'cedar', [x, y, z], [.95, 0, 0]); for (let i = 0; i < 3; i++) this.add(new THREE.CylinderGeometry(.01, .01, r * 2.2, 8).rotateZ(i * Math.PI / 3), 'brass', [x, y, z], [.95, 0, 0]); return this.rod(.022, .4, 'iron', [x, y - .16, z + .115], [-.62, 0, 0]); }
  bake(name: string, f: number, b: number, r: number): Baked { const g = mergeGeometries(this.l)!; g.computeBoundingBox(); g.computeBoundingSphere(); const size = g.boundingBox!.getSize(new THREE.Vector3()), map = picture(), ax = [f, b, r, 0, 0]; return { name, g, lod: g, map, ax, size, m: bakedMat(map, ax, size.z / 2, false, 0, true), roll: bakedMat(map, ax, size.z / 2, true, size.x, true) }; }
}
/** A cedar soaking tub with its wood stove still lit. */
function tub() {
  const k = new Yard(), W: V = [1.12, 1, .94]; k.add(new THREE.CylinderGeometry(1, .92, .72, 48, 1, true), 'cedar', [0, .64, 0], undefined, W).add(new THREE.CylinderGeometry(.9, .9, .7, 48, 1, true).scale(-1, 1, 1), 'cedar', [0, .66, 0], undefined, W).add(new THREE.CylinderGeometry(.92, .92, .05, 48), 'iron', [0, .29, 0], undefined, W).add(new THREE.CylinderGeometry(.92, .92, .02, 48), 'water', [0, .8, 0], undefined, W);
  k.add(new THREE.TorusGeometry(.97, .055, 10, 56), 'cedar', [0, 1.0, 0], [Math.PI / 2, 0, 0], [1.12, .94, .8]); for (const y of [.42, .84]) k.add(new THREE.TorusGeometry(.94 + (y - .3) * .1, .016, 8, 56), 'band', [0, y, 0], [Math.PI / 2, 0, 0], [1.13, .95, 2]);
  // the stove at the back, with its pipe
  k.rod(.24, .5, 'iron', [.45, .62, -1.12], undefined, .22, 24).box(.24, .16, .03, 'lamp', [.45, .6, -1.36]).rod(.06, 1.15, 'iron', [.45, 1.42, -1.12]).add(new THREE.ConeGeometry(.13, .1, 18), 'iron', [.45, 2.06, -1.12]);
  k.box(.9, .06, .5, 'cedar', [.3, .33, -1.1]).box(.34, .06, .3, 'cedar', [1.28, .36, .1]).box(.05, .3, .28, 'cedar', [1.2, .5, .1]); // the stove's shelf and a step
  // a duck, a towel, lanterns and a bucket
  k.ball(.11, 'duck', [.45, .84, .3], [1, .75, 1.25]).ball(.07, 'duck', [.45, .97, .39]).ball(.035, 'bill', [.45, .96, .46], [1, .5, 1.1]).box(.34, .035, .2, 'towel', [.5, 1.055, -.8]).box(.34, .3, .025, 'towel', [.5, .92, -.935], [-.06, 0, 0]);
  for (const s of [-1, 1]) k.rod(.02, .34, 'iron', [s * .52, .78, .93]).ball(.085, 'lamp', [s * .52, .97, .95]).rod(.1, .05, 'iron', [s * .52, 1.06, .95], undefined, .03).ball(.055, 'tail', [s * .82, .5, -.72], [1, 1, .6]);
  return k.helm(-.58, 1.0, .42).box(.32, .16, .014, 'soak', [-.35, .42, -.945], [0, Math.PI, 0]).box(.32, .16, .014, 'soak', [0, .52, .915], [-.1, 0, 0]).wheels(1.06, .56, -.56, .29, .14).bake('couch', .56, -.56, .29);
}
/** A sockeye on its way home, saddled. */
function salmon() {
  const k = new Yard(), F: V = [.76, .86, 1];
  k.clay([{ a: [0, .92, 1.0], b: [0, .98, -.3], r: .5, r2: .5, f: F }, { a: [0, .98, -.3], b: [0, 1.0, -1.35], r: .49, r2: .24, f: F }, { a: [0, 1.0, -1.35], b: [0, 1.02, -1.95], r: .24, r2: .15, f: [.62, 1.05, 1] }], .055, 'flesh', true);
  k.clay([{ a: [0, .93, 1.12], b: [0, .97, 1.7], r: .5, r2: .31, f: [.77, .88, 1], k: .16 }, { a: [0, 1.04, 1.7], b: [0, 1.0, 2.12], r: .22, r2: .09, f: [.8, .9, 1] }, { a: [0, 1.0, 2.12], b: [0, .87, 2.2], r: .085, r2: .045 }], .045, 'head', true).clay([{ a: [0, .76, 1.6], b: [0, .72, 2.05], r: .15, r2: .075, f: [1, .7, 1] }, { a: [0, .73, 2.05], b: [0, .82, 2.13], r: .065, r2: .035 }], .03, 'head', true);
  for (const s of [-1, 1]) {
    k.ball(.085, 'brass', [s * .23, 1.13, 1.68], [.5, 1, 1]).ball(.06, 'dark', [s * .262, 1.13, 1.69], [.5, 1, 1]); for (let i = 0; i < 4; i++) k.add(new THREE.ConeGeometry(.018, .06, 8), 'pearl', [s * .075, .86, 1.82 + i * .085], [Math.PI, 0, 0]);
    k.sheet([[0, 0], [-.18, .1], [-.55, -.04], [-.5, -.16], [-.12, -.12], [0, 0]], .03, 'fin', [s * .4, .8, .92], [0, s * .6, s * -.6]).sheet([[0, 0], [-.12, .06], [-.36, -.1], [-.3, -.18], [0, 0]], .025, 'fin', [s * .2, .56, -.5], [0, s * .3, s * -.3]);
    k.hose([[s * .27, 1.24, 1.16], [s * .39, .96, 1.04], [s * .3, .65, 1.14]], .018, 'dark', 16).ball(.09, 'lamp', [s * .3, .62, 1.62], [1, 1, .6]).rod(.1, .1, 'iron', [s * .3, .62, 1.55], [Math.PI / 2, 0, 0]).ball(.05, 'tail', [s * .27, .47, -1.26], [1, 1, .6]); }
  k.sheet([[.05, 0], [-.05, .34], [-.32, .28], [-.5, 0], [-.2, -.08], [.05, 0]], .03, 'fin', [0, 1.3, -.72]).sheet([[0, 0], [-.1, .14], [-.2, .1], [-.14, 0], [0, 0]], .03, 'fin', [0, 1.2, -1.42]).sheet([[0, 0], [-.16, -.2], [-.36, -.14], [-.3, .04], [0, 0]], .03, 'fin', [0, .7, -1.2]).sheet([[.05, .1], [-.3, .5], [-.52, .52], [-.36, .02], [-.52, -.46], [-.3, -.44], [.05, -.1], [.05, .1]], .045, 'fin', [0, 1.02, -1.98]);
  // the saddle, a windscreen of driftwood and the frame underneath
  k.clay([{ a: [0, 1.32, .16], b: [0, 1.32, -.42], r: .16, r2: .2, f: [1.5, .5, 1] }, { a: [0, 1.46, -.5], r: .15, f: [1.5, 1, .5] }], .035, 'canvas').hose([[-.3, 1.42, .52], [-.2, 1.66, .5], [.2, 1.66, .5], [.3, 1.42, .52]], .028, 'cedar').helm(0, 1.64, .3, .13).box(.62, .1, 2.5, 'iron', [0, .43, 0]);
  for (const s of [-1, 1]) k.hose([[s * .24, 1.33, .05], [s * .4, 1.08, .1], [s * .44, .86, .14]], .012, 'dark', 12).box(.12, .03, .2, 'brass', [s * .45, .84, .15]); k.box(.34, .17, .014, 'run', [0, .5, -1.27], [0, Math.PI, 0]).box(.34, .17, .014, 'run', [0, .47, 1.27]);
  return k.wheels(.6, 1.0, -.95, .36, .18).bake('hotdog', 1.0, -.95, .36);
}
/** A geoduck, neck out. */
function clam() {
  const k = new Yard(), half = (r: number) => new THREE.SphereGeometry(r, 40, 24, 0, Math.PI).rotateY(Math.PI / 2);
  for (const s of [-1, 1]) { k.add(s > 0 ? half(1) : half(1).rotateY(Math.PI), 'shell', [s * .3, .82, -.12], [.06, 0, s * -.1], [.42, .56, 1.28], { side: true }).add(new THREE.CircleGeometry(1, 44).rotateY(-s * Math.PI / 2), 'pearl', [s * .3, .82, -.12], [.06, 0, s * -.1], [1, .55, 1.27]).add(new THREE.TorusGeometry(1, .022, 8, 56).rotateY(Math.PI / 2), 'neck', [s * .3, .82, -.12], [.06, 0, s * -.1], [1, .555, 1.275]); }
  k.clay([{ a: [0, .56, -.95], b: [0, .56, .8], r: .32, r2: .34, f: [1, .62, 1], k: .2 }, { a: [0, .62, .75], b: [0, .98, 1.12], r: .3, r2: .27, k: .2 }], .05, 'mantle');
  const neck: V[] = [[0, .9, 1.0], [0, 1.2, 1.34], [0, 1.62, 1.44], [0, 2.02, 1.34], [0, 2.34, 1.42], [0, 2.52, 1.66]], R = [.27, .22, .19, .175, .17, .185]; k.clay(neck.slice(1).map((b, i) => ({ a: neck[i], b, r: R[i], r2: R[i + 1], k: .08 })), .04, 'neck');
  for (const s of [-1, 1]) { k.ball(.07, 'dark', [s * .078, 2.6, 1.79], [.8, .8, .8]).ball(.085, 'lamp', [s * .34, .72, 1.12], [1, 1, .6]).rod(.1, .09, 'iron', [s * .34, .72, 1.07], [Math.PI / 2, 0, 0]).ball(.055, 'tail', [s * .4, .66, -1.24], [1, 1, .6]); for (const z of [.78, -.82]) k.add(new THREE.SphereGeometry(.4, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), 'shell', [s * .74, .32, z], undefined, [.36, .92, 1], { side: true }); }
  // a bench, a helm, and a clam gun and bucket for the tide
  k.box(.52, .1, .46, 'canvas', [0, .69, -.46]).box(.52, .5, .1, 'canvas', [0, .98, -.76], [-.2, 0, 0]).helm(0, 1.05, .06, .15).box(.5, .08, 2.3, 'iron', [0, .34, 0]).rod(.05, .62, 'hub', [.16, 1.2, -1.08], [-.35, 0, 0]).rod(.018, .3, 'cedar', [.16, 1.51, -1.19], [0, 0, Math.PI / 2]).rod(.11, .22, 'band', [-.12, .92, -1.0], undefined, .14, 20);
  k.box(.32, .16, .014, 'dig', [0, .52, -1.42], [0, Math.PI, 0]).rod(.02, .3, 'iron', [0, .4, -1.3], [Math.PI / 2, 0, 0]);
  return k.wheels(.74, .78, -.82, .32, .16).bake('swan', .78, -.82, .32);
}
const MAKE = { couch: tub, hotdog: salmon, swan: clam };
export const oddball = (n: keyof typeof MAKE): Baked => MAKE[n]();
