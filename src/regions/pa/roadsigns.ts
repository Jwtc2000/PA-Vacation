/** The plates of Port Angeles' traffic signs: speed limits, crossings, school zones, one-way streets and the rest, where street photos show them (tools/pa/read_signs.py).
 *  tools/pa/make_signs.py stands the posts (the `signpost` prop) and lists in signs.json what hangs on each, from the top down. This draws every kind once, after the
 *  public-domain designs of the federal sign manual, into one texture, and lays all plates out as one mesh. Stop signs and street names are props of their own. */
import * as THREE from 'three';
import { REGION } from '../../core/region';
import type { Prop } from '../../world/world';

/** at: x, z, turn, then the kinds on the post. */
export interface SignData { at: [number, number, number, ...string[]][] }
type C2 = CanvasRenderingContext2D;
const Y = '#f2b51d', G = '#c4ea21', K = '#17191a', W = '#f3f4f1', R = '#b8202a', B = '#1c4f9c', FONT = 'Overpass, "Highway Gothic", "Arial Narrow", Arial, sans-serif';
/** Everything is drawn in centimetres from the middle of the plate. */
const rect = (c: C2, w: number, h: number, bg: string, line?: string, r = 4) => { c.fillStyle = bg; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, r); c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 1.6; c.beginPath(); c.roundRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, r); c.stroke(); } };
const poly = (c: C2, p: number[], fill: string) => { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
const text = (c: C2, t: string, y: number, h: number, w: number, col = K, x = 0) => { c.fillStyle = col; c.font = `700 ${h * 1.38}px ${FONT}`; c.fillText(t, x, y + h * .06, w); };
const line = (c: C2, p: number[], w: number, col = K) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
const dot = (c: C2, x: number, y: number, r: number, col = K) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
/** An arrow of length l that points right, turned by a (clockwise). */
const arrow = (c: C2, l: number, t: number, a = 0, col = K, x = 0, y = 0) => { c.save(); c.translate(x, y); c.rotate(a); const h = t * 1.5; poly(c, [-l / 2, -t / 2, l / 2 - h * 1.2, -t / 2, l / 2 - h * 1.2, -h, l / 2, 0, l / 2 - h * 1.2, h, l / 2 - h * 1.2, t / 2, -l / 2, t / 2], col); c.restore(); };
const D = 53, diamond = (c: C2, bg = Y) => { c.save(); c.rotate(Math.PI / 4); rect(c, 75, 75, bg, K, 5); c.restore(); };
/** Somebody walking, h tall, feet at y. */
const walker = (c: C2, x: number, y: number, h: number) => { const u = h / 10; dot(c, x, y - 9 * u, .95 * u); c.lineCap = c.lineJoin = 'round'; line(c, [x, y - 7.2 * u, x + .1 * u, y - 4.4 * u], 1.9 * u); line(c, [x, y - 4.4 * u, x + 1.2 * u, y - 2.4 * u, x + 1.6 * u, y], 1.05 * u); line(c, [x, y - 4.4 * u, x - .7 * u, y - 2.2 * u, x - 2.1 * u, y - .3 * u], 1.05 * u); line(c, [x, y - 7.3 * u, x + 1.6 * u, y - 5.7 * u, x + 2.4 * u, y - 4.9 * u], .75 * u); line(c, [x, y - 7.3 * u, x - 1.5 * u, y - 5.9 * u, x - 1.7 * u, y - 4.5 * u], .75 * u); c.lineCap = c.lineJoin = 'miter' as 'round'; c.lineCap = 'butt'; };
const speed = (n: number): Kind => [61, 76, c => { rect(c, 61, 76, W, K); text(c, 'SPEED', -26, 10, 46); text(c, 'LIMIT', -11, 10, 46); text(c, `${n}`, 17, 27, 48); }];
const words = (w: number, h: number, bg: string, col: string, t: string[], size: number): Kind => [w, h, c => { rect(c, w, h, bg, col); t.forEach((s, i) => text(c, s, (i - (t.length - 1) / 2) * size * 1.5, size, w - 10, col)); }];
const oneWay = (s: number): Kind => [92, 31, c => { rect(c, 92, 31, K, W, 2); arrow(c, 84, 9.4, s < 0 ? Math.PI : 0, W); c.save(); text(c, 'ONE WAY', 0, 7.4, 48, K, -s * 5); c.restore(); }];
const oneWayTall = (s: number): Kind => [46, 61, c => { rect(c, 46, 61, W, K); text(c, 'ONE', -19, 11, 36); text(c, 'WAY', -3, 11, 36); arrow(c, 34, 5, s < 0 ? Math.PI : 0, K, 0, 16); }];
const banned = (s: number): Kind => [61, 61, c => { rect(c, 61, 61, W, K); c.save(); c.scale(s, 1); line(c, [-8, 17, -8, -7, 4, -7], 6); arrow(c, 14, 6, 0, K, 9, -7); c.restore(); c.strokeStyle = R; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 23, 0, 7); c.stroke(); line(c, [-16 , -16, 16, 16], 5, R); }];
const only = (s: number): Kind => [61, 76, c => { rect(c, 61, 76, W, K); c.save(); c.scale(s, 1); c.strokeStyle = K; c.lineWidth = 7; c.beginPath(); c.moveTo(-8, 14); c.quadraticCurveTo(-8, -10, 4, -18); c.stroke(); arrow(c, 16, 7, -.65, K, 8, -21); c.restore(); text(c, 'ONLY', 26, 10, 46); }];
const turn = (s: number): Kind => [2 * D, 2 * D, c => { diamond(c); c.save(); c.scale(s, 1); line(c, [-12, 24, -12, -8, 6, -8], 9); arrow(c, 24, 9, 0, K, 14, -8); c.restore(); }];
const side = (s: number): Kind => [2 * D, 2 * D, c => { diamond(c); line(c, [0, 28, 0, -28], 10); line(c, [0, 0, s * 24, 0], 10); }];
const plaque = (a: number, w = 61, h = 30, bg = Y, col = K): Kind => [w, h, c => { rect(c, w, h, bg, col, 3); arrow(c, (Math.abs(Math.cos(a)) < .1 ? h : Math.min(w, h * 1.5)) - 10, h * .22, a, col); }];
const chevron = (s: number): Kind => [46, 61, c => { rect(c, 46, 61, Y); poly(c, [-18, -27, 0, -27, 18, 0, 0, 27, -18, 27, 0, 0].map((v, i) => i % 2 ? v : v * s), K); }];
const advise = (n: number): Kind => [46, 46, c => { rect(c, 46, 46, Y, K); text(c, `${n}`, -6, 19, 36); text(c, 'MPH', 14, 8, 30); }];
const lorry = (c: C2) => { poly(c, [-6, -16, 26, -16, 26, 8, -6, 8], K); poly(c, [-9, -8, -9, 8, -27, 8, -27, -1, -18, -2, -15, -8], K); for (const x of [-19, 14]) { dot(c, x, 9, 6, Y); dot(c, x, 9, 4.4); } };
/** Width and height in centimetres, and the drawing. */
export type Kind = [number, number, (c: C2) => void];
export const KINDS: Record<string, Kind> = {
  s15: speed(15), s20: speed(20), s25: speed(25), s30: speed(30), s35: speed(35), s40: speed(40), s45: speed(45),
  ped: [2 * D, 2 * D, c => { diamond(c); walker(c, 0, 30, 58); }],
  school: [91, 91, c => { const p = (s: number) => [0, -45 * s, 45 * s, 0, 45 * s, 45 * s, -45 * s, 45 * s, -45 * s, 0]; poly(c, p(1), G); poly(c, p(.95), K); poly(c, p(.91), G); walker(c, -13, 34, 46); walker(c, 13, 34, 56); }],
  play: [2 * D, 2 * D, c => { diamond(c); c.save(); c.rotate(.3); line(c, [-29, 0, 29, 0], 4.5); for (const s of [-1, 1]) { dot(c, s * 23, -19, 4); line(c, [s * 24, -14, s * 21, -3], 6); line(c, [s * 23, -11, s * 14, -5], 3); } c.restore(); poly(c, [0, 2, 8, 20, -8, 20], K); }],
  dne: [76, 76, c => { rect(c, 76, 76, W); dot(c, 0, 0, 35, R); c.fillStyle = W; c.fillRect(-27, -6, 54, 12); text(c, 'DO NOT', -17, 9, 40, W); text(c, 'ENTER', 18, 9, 40, W); }],
  owL: oneWay(-1), owR: oneWay(1), owvL: oneWayTall(-1), owvR: oneWayTall(1),
  yield: [91, 79, c => { c.lineJoin = 'round'; const p = (s: number, y = 0) => [-45 * s, -39 * s + y, 45 * s, -39 * s + y, 0, 39 * s + y]; poly(c, p(1), R); poly(c, p(.5, -7), W); text(c, 'YIELD', -20, 6.5, 26, R); }],
  np: [31, 46, c => { rect(c, 31, 46, W, R, 3); ['NO', 'PARKING', 'ANY', 'TIME'].forEach((t, i) => text(c, t, -14 + i * 9.4, i ? 6 : 7, 24, R)); }],
  npside: [31, 46, c => { rect(c, 31, 46, W, R, 3); c.fillStyle = R; c.fillRect(-14, -21, 15, 11); text(c, 'NO', -15.5, 7, 12, W, -6.5); ['PARKING', 'THIS', 'SIDE'].forEach((t, i) => text(c, t, -4 + i * 9, 6, 24, R)); }],
  hosp: [61, 61, c => { rect(c, 61, 61, B, W); line(c, [-15, -21, -15, 21], 10, W); line(c, [15, -21, 15, 21], 10, W); line(c, [-15, 0, 15, 0], 10, W); }],
  wave: [61, 61, c => { rect(c, 61, 61, W, B); c.save(); c.beginPath(); c.arc(0, 0, 26, 0, 7); c.clip(); c.fillStyle = B; c.fillRect(-30, 1, 60, 30); c.beginPath(); c.moveTo(-30, 2); c.quadraticCurveTo(-14, -4, -8, -18); c.quadraticCurveTo(4, -29, 19, -16); c.quadraticCurveTo(6, -18, 5, -8); c.quadraticCurveTo(8, 1, 30, 1); c.fill(); c.restore(); text(c, 'EVACUATION', 6, 5.6, 42, W); text(c, 'ROUTE', 15, 5.6, 26, W); }],
  noR: banned(1), noL: banned(-1), onlyL: only(-1), onlyR: only(1),
  bike: [46, 61, c => { rect(c, 46, 61, W, K); c.strokeStyle = K; c.lineWidth = 1.8; for (const x of [-9, 9]) { c.beginPath(); c.arc(x, -14, 6.5, 0, 7); c.stroke(); } line(c, [-9, -14, -4, -23, 6, -23, 0, -14, -9, -14], 1.8); line(c, [0, -14, -5, -25], 1.8); line(c, [9, -14, 5, -26, 9, -26], 1.8); ['YIELD', 'TO', 'PEDS'].forEach((t, i) => text(c, t, 1 + i * 11, 7, 34)); }],
  stopah: [2 * D, 2 * D, c => { diamond(c); arrow(c, 22, 8, -Math.PI / 2, K, 0, -26); poly(c, [...Array(8)].flatMap((_, i) => [Math.cos((i + .5) * Math.PI / 4) * 19, 9 + Math.sin((i + .5) * Math.PI / 4) * 19]), R); }],
  sigah: [2 * D, 2 * D, c => { diamond(c); c.save(); rect(c, 20, 56, K, undefined, 4); c.restore(); dot(c, 0, -18, 7, '#d8262c'); dot(c, 0, 0, 7, '#ffd34a'); dot(c, 0, 18, 7, '#1fa463'); }],
  truck: [2 * D, 2 * D, c => { diamond(c); lorry(c); }], turnR: turn(1), turnL: turn(-1), sideL: side(-1), sideR: side(1),
  both: [91, 46, c => { rect(c, 91, 46, Y, K); arrow(c, 40, 10, 0, K, 19); arrow(c, 40, 10, Math.PI, K, -19); }], left: plaque(Math.PI, 91, 46), right: plaque(0, 91, 46), chevL: chevron(-1), chevR: chevron(1),
  keepR: [61, 76, c => { rect(c, 61, 76, W, K); poly(c, [-23, -28, -5, -28, -5, -14, -14, -4, -23, -14], K); c.strokeStyle = K; c.lineWidth = 7; c.beginPath(); c.moveTo(-8, 30); c.bezierCurveTo(-8, 8, 13, 14, 13, -12); c.stroke(); arrow(c, 18, 7, -Math.PI / 2, K, 13, -20); }],
  lane: words(76, 76, W, K, ['LEFT LANE', 'MUST', 'TURN LEFT'], 11), endsch: words(61, 76, W, K, ['END', 'SCHOOL', 'ZONE'], 12), ferry: words(61, 76, W, K, ['FERRY', 'VEHICLE', 'FARE LANE', 'ONLY'], 10), trucks: words(61, 46, W, K, ['TRUCK', 'ROUTE'], 11),
  mph15: advise(15), mph20: advise(20), plL: plaque(Math.PI * .8), plR: plaque(Math.PI * .2), blU: plaque(-Math.PI / 2, 53, 38, B, W), blL: plaque(Math.PI, 53, 38, B, W), blR: plaque(0, 53, 38, B, W),
};
const CELL = 192, COLS = 8, NAMES = Object.keys(KINDS), ROWS = Math.ceil(NAMES.length / COLS), PAD = 3;
/** Top of the top plate above the ground, the gap between plates, how far the first lies before the post, and how far off a sign is drawn. */
export const TOP = 3.08, GAP = .02, OFF = .04, FAR = 150;

/** Four corners for each plate, the kind it shows, and the first plate of each post. */
export function plates(d: SignData, ground: (x: number, z: number) => number) {
  const n = d.at.reduce((s, p) => s + p.length - 3, 0), pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), kind = new Uint8Array(n), first: number[] = []; let i = 0;
  for (const [x, z, r, ...ks] of d.at) {
    const s = Math.sin(r), c = Math.cos(r); let y = ground(x, z) + TOP; first.push(i);
    for (const k of ks) {
      const [w, h] = KINDS[k].map(v => v as number / 200); y -= h; let o = i * 12; kind[i++] = NAMES.indexOf(k);
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.set([x + s * OFF + c * u * w, y + v * h, z + c * OFF - s * u * w], o); nor.set([s, 0, c], o); o += 3; } y -= h + GAP;
    }
  } first.push(i); return { pos, nor, kind, first };
}
let mesh: THREE.Mesh | undefined, data: SignData, home: Float32Array, first: number[];
/** The plates of a post that a car knocks down go with it, and come back with it. */
export function platesOf(p: Prop, gone: boolean) {
  if (p.n !== 'signpost' || !mesh) return; const i = data.at.findIndex(a => Math.abs(a[0] - p.x) < .05 && Math.abs(a[1] - p.z) < .05); if (i < 0) return;
  const a = mesh.geometry.getAttribute('position') as THREE.BufferAttribute, k = first[i] * 12, e = first[i + 1] * 12; if (gone) (a.array as Float32Array).fill(0, k, e); else (a.array as Float32Array).set(home.subarray(k, e), k); a.needsUpdate = true;
}
export function sheet() {
  const can = document.createElement('canvas'); can.width = CELL * COLS; can.height = CELL * ROWS; const c = can.getContext('2d')!;
  NAMES.forEach((k, i) => { const [w, h, draw] = KINDS[k]; c.save(); c.beginPath(); c.rect(i % COLS * CELL, (i / COLS | 0) * CELL, CELL, CELL); c.clip(); c.translate((i % COLS + .5) * CELL, ((i / COLS | 0) + .5) * CELL); c.scale((CELL - PAD * 2) / w, (CELL - PAD * 2) / h); c.textAlign = 'center'; c.textBaseline = 'middle'; draw(c); c.restore(); }); return can;
}
export async function roadsigns(scene: THREE.Object3D, ground: (x: number, z: number) => number) {
  if (REGION.id !== 'pa') return; const r = await fetch(REGION.data + 'signs.json'); if (!r.ok) throw new Error('Missing game data: signs.json'); data = await r.json() as SignData;
  const q = plates(data, ground), n = q.kind.length, uv = new Float32Array(n * 8), ix = new Uint32Array(n * 6), px = PAD / CELL; home = q.pos.slice(); first = q.first;
  q.kind.forEach((k, i) => { const u = (k % COLS + px) / COLS, U = (k % COLS + 1 - px) / COLS, v = 1 - ((k / COLS | 0) + px) / ROWS, V = 1 - ((k / COLS | 0) + 1 - px) / ROWS; uv.set([u, V, U, V, U, v, u, v], i * 8); ix.set([0, 1, 2, 0, 2, 3].map(j => j + i * 4), i * 6); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  const t = new THREE.CanvasTexture(sheet()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, roughness: .5, emissive: '#fff', emissiveMap: t, emissiveIntensity: .05 /* reflective sheeting stays readable in the dark */ });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nif(distance(cameraPosition.xz,position.xz)>${FAR}.)transformed=vec3(0.);/* gone before its post is */`);
    s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=vec3(.36,.38,.39);/* bare metal */').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(!gl_FrontFacing)totalEmissiveRadiance=vec3(0.);');
  };
  mesh = new THREE.Mesh(g, m); mesh.name = 'road signs'; mesh.frustumCulled = false; mesh.receiveShadow = true; scene.add(mesh);
}
