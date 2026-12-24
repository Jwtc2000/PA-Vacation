/** Campaign signs in the yards and on the corners of Port Angeles, left over from an election. Every name, office line and slogan is a joke of ours: no real person, party, logo or
 *  measure is on them, and nobody gets more signs than whoever they run against. tools/pa/make_campaign.py says where they stand (made up). A car knocks one flat. */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { REGION } from '../../core/region';

/** race: who runs against whom. art: the picture; bg, ink, hot: the cloth, the letters, the accent. */
export interface Runner { n: string; o: string; s: string; race: number; art: 'waves' | 'stars' | 'hills' | 'gull' | 'fries' | 'fern' | 'bar'; bg: string; ink: string; hot: string }
export const RUNNERS: Runner[] = [
  { n: 'FRENCHFRY', o: 'County Commissioner', s: 'Crisp. Local. Salty.', race: 0, art: 'fries', bg: '#b3262e', ink: '#fff6df', hot: '#f4c02e' },
  { n: 'SEAGULLS', o: 'County Commissioner', s: "He's coming for the fries", race: 0, art: 'gull', bg: '#17507e', ink: '#ffffff', hot: '#f7a531' },
  { n: 'RAMBLE', o: 'Congress', s: 'Goes on. And on.', race: 1, art: 'hills', bg: '#1d6b5c', ink: '#ffffff', hot: '#f3d36b' },
  { n: 'FOXGLOVE', o: 'Congress', s: 'Pretty. Do not eat.', race: 1, art: 'fern', bg: '#6a2f77', ink: '#ffffff', hot: '#f2a7c9' },
  { n: 'FERNBAUM', o: 'State Rep.', s: 'Thrives in the shade', race: 2, art: 'fern', bg: '#f4f1e4', ink: '#1f5b33', hot: '#7fae3e' },
  { n: 'SPRATT', o: 'State Rep.', s: 'Will eat no fat', race: 2, art: 'stars', bg: '#f4f1e4', ink: '#9c2430', hot: '#1e3f77' },
  { n: 'KAYAKER', o: 'State Rep.', s: 'Paddles upstream', race: 3, art: 'waves', bg: '#0f7f8f', ink: '#ffffff', hot: '#bff0e6' },
  { n: 'KELPBED', o: 'State Rep.', s: 'Holds on in a storm', race: 3, art: 'waves', bg: '#3f4a1c', ink: '#f6efc8', hot: '#c2b23a' },
  { n: 'HANDCRAB', o: 'County Assessor', s: 'A firm grip', race: 4, art: 'bar', bg: '#e8732a', ink: '#ffffff', hot: '#6b1f12' },
  { n: 'PRICETAG', o: 'County Assessor', s: 'Everything has one', race: 4, art: 'bar', bg: '#f3cf3a', ink: '#1c2b33', hot: '#c5372c' },
  { n: 'RIGGING', o: 'County Auditor', s: 'Holds it all up', race: 5, art: 'stars', bg: '#14304f', ink: '#ffffff', hot: '#d9473a' },
  { n: 'SHOREGRASS', o: 'County Auditor', s: 'Rooted right here', race: 5, art: 'hills', bg: '#dcead0', ink: '#234d2f', hot: '#5b9440' },
  { n: 'PATCHCORD', o: 'Power Commissioner', s: 'Keeps you plugged in', race: 6, art: 'bar', bg: '#25282d', ink: '#ffe14a', hot: '#ffe14a' },
  { n: 'SPROCKET', o: 'Power Commissioner', s: 'Keeps it turning', race: 6, art: 'stars', bg: '#ffffff', ink: '#28518c', hot: '#e05a2b' },
  { n: 'FERRYGUSON', o: 'Governor', s: 'On time. Mostly.', race: 7, art: 'waves', bg: '#e9eff1', ink: '#0d5a49', hot: '#0d5a49' },
  { n: 'RIPTIDE', o: 'Governor', s: 'Swim sideways', race: 7, art: 'waves', bg: '#8c1f2d', ink: '#ffffff', hot: '#f0e3c8' },
  { n: 'YES ON 12½', o: 'More Ferries', s: 'You are already in line', race: 8, art: 'bar', bg: '#2f8f4e', ink: '#ffffff', hot: '#ffffff' },
  { n: 'NO ON 12½', o: 'More Ferries', s: 'You like it in line', race: 8, art: 'bar', bg: '#c23b2f', ink: '#ffffff', hot: '#ffffff' },
];
/** x, z, the way it faces, which runner. */
export type Spot = [number, number, number, number]; export interface Campaign { yard: Spot[]; big: Spot[] }
/** Width, height, the gap under it, and how far one is seen, in metres. */
export const YARD = { w: .61, h: .46, low: .26, far: 130 }, BIG = { w: 2.44, h: 1.22, low: .62, far: 420 }, COLS = 4, CW = 384, YH = 288, BH = 192, ROWS = Math.ceil((RUNNERS.length + 1) / COLS);
const TALL = ROWS * YH + Math.ceil(RUNNERS.length / COLS) * BH; type C2 = CanvasRenderingContext2D;

function art(c: C2, r: Runner, w: number, h: number) {
  c.fillStyle = r.hot; c.strokeStyle = r.hot; const by = h * .7;
  if (r.art === 'waves') for (let i = 0; i < 2; i++) { c.lineWidth = h * .03; c.beginPath(); for (let x = 0; x <= w; x += 4) c.lineTo(x, by + i * h * .06 + Math.sin(x / w * 25 + i * 1.6) * h * .02); c.stroke(); }
  else if (r.art === 'hills') { c.beginPath(); c.moveTo(0, by + h * .1); [[.12, .02], [.2, .06], [.34, -.05], [.47, .06], [.6, -.02], [.72, .05], [.85, -.04], [1, .06]].forEach(q => c.lineTo(q[0] * w, by + q[1] * h)); c.lineTo(w, by + h * .1); c.fill(); }
  else if (r.art === 'stars') { c.fillRect(0, by, w, h * .025); for (let k = 0; k < 5; k++) { const x = w * (.3 + k * .1), y = by + h * .015; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = h * (i % 2 ? .022 : .052); c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } c.fill(); } }
  else if (r.art === 'gull') { c.lineWidth = h * .035; c.lineCap = 'round'; for (const [x, y, s] of [[.3, .73, 1], [.5, .7, 1.5], [.7, .74, .9]]) { const d = h * .07 * s; c.beginPath(); c.moveTo(x * w - d * 1.5, y * h - d * .2); c.quadraticCurveTo(x * w - d * .7, y * h - d * .9, x * w, y * h); c.quadraticCurveTo(x * w + d * .7, y * h - d * .9, x * w + d * 1.5, y * h - d * .2); c.stroke(); } }
  else if (r.art === 'fries') for (let i = 0; i < 17; i++) { c.save(); c.translate(w * (.1 + i * .05), by + h * .05); c.rotate(Math.sin(i * 7.3) * .3); c.fillRect(-w * .011, -h * .075, w * .022, h * .13); c.restore(); }
  else if (r.art === 'fern') { c.lineWidth = h * .014; c.beginPath(); c.moveTo(w * .12, by + h * .03); c.lineTo(w * .88, by + h * .03); c.stroke(); for (let i = 0; i < 24; i++) for (const s of [1, -1]) { c.save(); c.translate(w * (.14 + i * .031), by + h * .03); c.rotate(s * 1); c.beginPath(); c.ellipse(h * .034, 0, h * .036, h * .011, 0, 0, 7); c.fill(); c.restore(); } }
  else c.fillRect(w * .08, by, w * .84, h * .035);
}
/** One sign: the office over the name, the picture, the slogan and the small print. */
export function draw(c: C2, r: Runner, w: number, h: number) {
  const say = (t: string, y: number, size: number, f: string, k = '800') => { c.fillStyle = f; c.font = `${k} ${Math.round(h * size)}px sans-serif`; c.fillText(t, w / 2, h * y, w * .9); }; c.fillStyle = r.bg; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; art(c, r, w, h);
  c.strokeStyle = r.ink; c.lineWidth = h * .014; c.strokeRect(h * .03, h * .03, w - h * .06, h - h * .06); say(r.o.toUpperCase(), .2, .105, r.ink, '700'); say(r.n, .555, w > h * 1.6 ? .36 : .29, r.ink, '900'); say(r.s, .9, .118, r.ink, 'italic 700');
}
/** Where a sign's picture is on the sheet: u0, v0, u1, v1. Cell 0 is plain white, for stakes. */
export function cell(k: number, big: boolean): [number, number, number, number] { const i = big ? k : k + 1, h = big ? BH : YH, y = (big ? ROWS * YH : 0) + (i / COLS | 0) * h, x = i % COLS * CW, e = 1.5; return [(x + e) / (COLS * CW), 1 - (y + h - e) / TALL, (x + CW - e) / (COLS * CW), 1 - (y + e) / TALL]; }

export interface Built { pos: number[]; nor: number[]; uv: number[]; col: number[]; hub: number[]; ix: number[]; at: { x: number; z: number; r: number; from: number; n: number; big: boolean }[] }
/** All signs as one mesh. hub: the foot of the sign each corner belongs to, and how far off it is still drawn. */
export function build(d: Campaign, ground: (x: number, z: number) => number): Built {
  const q: Built = { pos: [], nor: [], uv: [], col: [], hub: [], ix: [], at: [] };
  for (const big of [false, true]) for (const [x, z, r, k] of big ? d.big : d.yard) {
    const S = big ? BIG : YARD, s = Math.sin(r), c = Math.cos(r), y = ground(x, z), from = q.pos.length / 3, P = (a: number, h: number, o: number) => [x + c * a + s * o, y + h, z - s * a + c * o];
    const quad = (a: number, b: number, lo: number, hi: number, o: number, f: number, uv: number[], tint: number) => { const i = q.pos.length / 3; q.pos.push(...P(a, lo, o), ...P(b, lo, o), ...P(b, hi, o), ...P(a, hi, o)); for (let j = 0; j < 4; j++) { q.nor.push(s * f, 0, c * f); q.col.push(tint, tint, tint); q.hub.push(x, z, S.far); } q.uv.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); q.ix.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const e = cell(k, big), w = cell(-1, false), m = [(w[0] + w[2]) / 2, (w[1] + w[3]) / 2], W = [m[0], m[1], m[0], m[1]], hw = S.w / 2; quad(-hw, hw, S.low, S.low + S.h, .012, 1, e, 1); quad(hw, -hw, S.low, S.low + S.h, -.012, -1, e, 1);
    for (const a of [-hw * .62, hw * .62]) { const t = big ? .045 : .006, top = big ? S.low + S.h + .1 : S.low + .02, back = big ? -.06 : 0; for (const f of [1, -1]) quad(a - t * f, a + t * f, -.15, top, back, f, W, big ? .5 : .33); }
    q.at.push({ x, z, r, from, n: q.pos.length / 3 - from, big });
  }
  return q;
}
/** Lays a sign flat, away from what hit it. */
export function flatten(p: ArrayLike<number> & { [i: number]: number }, a: Built['at'][number], y: number, way: number) {
  const s = Math.sin(a.r), c = Math.cos(a.r); for (let i = a.from; i < a.from + a.n; i++) { const X = p[i * 3] - a.x, Z = p[i * 3 + 2] - a.z, h = p[i * 3 + 1] - y, side = X * c - Z * s, o = (X * s + Z * c) * way; p[i * 3] = a.x + c * side + s * way * h; p[i * 3 + 1] = y + .05 - o; p[i * 3 + 2] = a.z - s * side + c * way * h; }
}
function sheet() {
  const a = document.createElement('canvas'); a.width = COLS * CW; a.height = TALL; const c = a.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, CW, YH);
  RUNNERS.forEach((r, k) => { for (const big of [false, true]) { const i = big ? k : k + 1, h = big ? BH : YH; c.save(); c.translate(i % COLS * CW, (big ? ROWS * YH : 0) + (i / COLS | 0) * h); c.beginPath(); c.rect(0, 0, CW, h); c.clip(); draw(c, r, CW, h); c.restore(); } }); return a;
}
export async function campaign(scene: THREE.Object3D, ground: (x: number, z: number) => number) {
  if (REGION.id !== 'pa') return; const r = await fetch(REGION.data + 'campaign.json'); if (!r.ok) throw new Error('Missing game data: campaign.json'); const q = build(await r.json() as Campaign, ground), g = new THREE.BufferGeometry();
  for (const [n, a, k] of [['position', q.pos, 3], ['normal', q.nor, 3], ['uv', q.uv, 2], ['color', q.col, 3], ['hub', q.hub, 3]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(q.ix);
  const t = new THREE.CanvasTexture(sheet()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .6 });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 hub;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif(distance(cameraPosition.xz,hub.xy)>hub.z)transformed=vec3(0.);'); };
  const mesh = new THREE.Mesh(g, m); mesh.name = 'campaign'; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); const down = new Set<number>(), at = g.getAttribute('position') as THREE.BufferAttribute;
  mesh.onBeforeRender = () => {
    const c = G.veh?.cur; if (!c || Math.abs(c.speed) < 1.5) return; const s = Math.sin(c.yaw), k = Math.cos(c.yaw);
    q.at.forEach((a, i) => { const X = a.x - c.pos.x, Z = a.z - c.pos.z; if (Math.abs(X) > 5 || Math.abs(Z) > 5 || down.has(i) || Math.abs(X * s + Z * k) > 2.6 || Math.abs(X * k - Z * s) > (a.big ? 1.9 : 1.25) || Math.abs(c.pos.y - ground(a.x, a.z)) > 2.5) return;
      down.add(i); flatten(at.array as Float32Array, a, ground(a.x, a.z), (s * Math.sin(a.r) + k * Math.cos(a.r)) * Math.sign(c.speed) < 0 ? -1 : 1); at.needsUpdate = true; });
  };
}
