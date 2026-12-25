/** Strait Up's own chess set, turned and carved in code: the rooks are lighthouses, the knights leaping orcas. Light wood against wood stained the green of the strait. In metres, foot on the board, front to +z.
 *  src/chess/lawn.ts asks for each by the name it has in the original's file. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type G = THREE.BufferGeometry; const flat = (g: G) => g.index ? g.toNonIndexed() : g, join = (L: G[]) => { const g = mergeGeometries(L.map(flat))!; g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); g.computeBoundingSphere(); return g; };
/** Turned on a lathe: pairs of radius and height in millimetres. A pair with a third number is a sharp edge. */
const turn = (p: number[][], n = 28) => { const q: THREE.Vector2[] = []; for (const [r, y, hard] of p) { q.push(new THREE.Vector2(r / 1000, y / 1000)); if (hard) q.push(new THREE.Vector2(r / 1000, y / 1000 + 1e-5)); } return new THREE.LatheGeometry(q, n); };
/** The foot every piece stands on, `r` wide: a felt-thin plinth, a round, and a cove up to a collar at `h`. */
const foot = (r: number, h: number, neck: number) => [[0, 0], [r, 0, 1], [r, 2.4, 1], [r * .94, 3.2], [r * .99, 5], [r * .95, 6.8], [r * .78, 8.2, 1], [r * .74, 9], [r * .56, 12.5], [neck, h]];
const ball = (r: number, x: number, y: number, z: number, s: [number, number, number] = [1, 1, 1]) => new THREE.SphereGeometry(r / 1000, 14, 10).scale(...s).translate(x / 1000, y / 1000, z / 1000);
const box = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) => new THREE.BoxGeometry(w / 1000, h / 1000, d / 1000).rotateY(ry).translate(x / 1000, y / 1000, z / 1000);

const pawn = () => turn([...foot(14, 27, 5.2), [4.8, 33], [8.6, 34.6, 1], [8.8, 35.8], [5.6, 37.4], ...Array.from({ length: 11 }, (_, i) => { const a = -1.05 + i / 10 * 2.62; return [8.2 * Math.cos(a), 45.6 + 8.2 * Math.sin(a)]; }), [0, 54]]);
/** New Dungeness Light, down the Strait: a tapering tower, a gallery, a lantern room and its cap. */
const rook = () => join([turn([...foot(16.5, 15, 10.6), [10.8, 16, 1], [8, 40, 1], [11.6, 42, 1], [11.6, 43.6, 1], [6.4, 43.7, 1], [6.2, 52, 1], [8.6, 52.2, 1], [8.2, 53.4], [2, 58.6], [1.5, 60], [0, 61]], 24),
  ...Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2; return box(.9, 4.2, .9, Math.sin(a) * 10.7, 45.6, Math.cos(a) * 10.7, a); }), turn([[10.2, 47.2], [11.2, 47.2], [11.2, 48.1], [10.2, 48.1], [10.2, 47.2]], 24), box(4.2, 7, 2, 0, 18.4, 10.1), box(2.2, 3.4, 1.4, 0, 32, 9.2)]);
const bishop = () => turn([...foot(16, 34, 5.4), [5, 47], [9.6, 49, 1], [9.8, 50.4], [6.2, 52, 1], [6.4, 53], [9.4, 59], [9.7, 61, 1], [8.7, 61.8, 1], [8.7, 62.6, 1], [9.6, 63.4, 1], [9, 65.4], [6.4, 71.5], [2.2, 78], [1.6, 79.4], [2.9, 81], [2.9, 83.4], [1.6, 85.4], [0, 86]]);
const crown = (r: number, y: number, n: number) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return ball(2.1, Math.sin(a) * r, y, Math.cos(a) * r); });
const queen = () => join([turn([...foot(18, 38, 6), [5.4, 56], [10.8, 58.4, 1], [11, 60], [6.6, 62, 1], [6.8, 63.4], [8.6, 72], [12, 80, 1], [10.4, 80.6, 1], [8, 78.6], [6.4, 82.6], [0, 85.4]]), ...crown(11, 80.6, 9), ball(2.9, 0, 87, 0)]);
/** The king wears a mariner's star. */
const king = () => join([turn([...foot(18.6, 40, 6.6), [6, 58], [11.4, 60.4, 1], [11.6, 62.2], [7, 64.4, 1], [7.2, 66], [9.4, 75], [11.8, 81, 1], [10.8, 82], [5.4, 85.4], [1.6, 86.2], [0, 86.4]]), ...[0, 1, 2, 3].map(i => new THREE.OctahedronGeometry(.001).scale(1.7, i % 2 ? 4.4 : 7, 1.7).rotateZ(i * Math.PI / 4).translate(0, .0925, 0))]);
/** An orca out of the water on a turned foot, back arched, looking ahead. */
function knight() {
  const S: [number, number, number, number, number][] = [[14, -1, 3.6, 3.2, .35], [21, -4, 5.6, 5.2, .28], [30, -5.8, 7.8, 7.6, .02], [40, -5, 9, 9.4, -.28], [49, -2.4, 8.7, 9.4, -.55], [57, 3.2, 7.8, 8.8, -.82], [62.4, 9, 6.4, 7.2, -1.05], [65, 14, 4.4, 4.8, -1.2], [65.8, 17.4, 1.6, 1.8, -1.3]], n = 18, p: number[] = [], u: number[] = [], ix: number[] = [];
  S.forEach(([y, z, w, h, t], j) => { for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a) * h; p.push(Math.sin(a) * w / 1000, (y - Math.sin(t) * c) / 1000 * 1, (z - Math.cos(t) * c) / 1000); u.push(i / n, j / 8); } }); // rings across the back's line; c points to the back
  for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } const k = p.length / 3; p.push(0, .0659, .0186); u.push(.5, 1); for (let i = 0; i < n; i++) ix.push(k - n - 1 + i, k, k - n + i);
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); body.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); body.setIndex(ix); body.computeVertexNormals();
  const fin = (pts: number[][], th: number) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x / 1000, y / 1000) : s.moveTo(x / 1000, y / 1000)); return new THREE.ExtrudeGeometry(s, { depth: th / 1000, bevelEnabled: true, bevelSize: .0006, bevelThickness: .0006, bevelSegments: 1, steps: 1 }).translate(0, 0, -th / 2000); };
  const back = fin([[0, -6], [0, 6], [7, 8.4], [15.5, 14], [12, 5], [8, -3]], 1.6).rotateY(Math.PI / 2).translate(0, .042, -.0125); // the tall dorsal fin
  const arm = (s: number) => fin([[0, -3.4], [0, 3.4], [6, 3.6], [10.5, 0], [8, -3.4]], 1.5).rotateX(-.5).rotateZ(-.55).scale(s, 1, 1).translate(s * .0068, .0435, .0045);
  const right = arm(1), left = arm(-1).toNonIndexed(); { const P = left.attributes.position, N = left.attributes.normal; for (let i = 0; i < P.count; i += 3) for (const A of [P, N, left.attributes.uv]) for (let c = 0; c < A.itemSize; c++) { const t = A.getComponent(i, c); A.setComponent(i, c, A.getComponent(i + 1, c)); A.setComponent(i + 1, c, t); } }
  return join([turn([...foot(16.6, 14, 9), [8, 16], [5, 17], [0, 17.4]]), body, back, right, left, ball(1.1, 5.9, 58.6, 8.6), ball(1.1, -5.9, 58.6, 8.6)]);
}
function board(): { g: G; mt: THREE.MeshStandardMaterial } {
  const n = 1024, W = .53, SQ = .057888 / W * n, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d')!; let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const wood = (X: number, Y: number, w: number, h: number, a: string, b: string, up: boolean) => { x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.fillStyle = a; x.fillRect(X, Y, w, h); x.strokeStyle = b; for (let i = 0; i < 16; i++) { x.globalAlpha = .08 + r() * .2; x.lineWidth = 1 + r() * 2.4; const q = r(), k = (r() - .5) * 9; x.beginPath(); if (up) { x.moveTo(X + q * w, Y); x.quadraticCurveTo(X + q * w + k, Y + h / 2, X + q * w - k, Y + h); } else { x.moveTo(X, Y + q * h); x.quadraticCurveTo(X + w / 2, Y + q * h + k, X + w, Y + q * h - k); } x.stroke(); } x.restore(); };
  wood(0, 0, n, n, '#4a3020', '#22130b', true); const o = (n - SQ * 8) / 2; x.strokeStyle = '#ff8a66'; x.lineWidth = 4; x.strokeRect(o - 12, o - 12, SQ * 8 + 24, SQ * 8 + 24);
  for (let f = 0; f < 8; f++) for (let k = 0; k < 8; k++) { const dark = (f + 7 - k) % 2 === 0; wood(o + f * SQ, o + k * SQ, SQ, SQ, dark ? '#4b7f80' : '#d8bd90', dark ? '#1f4a50' : '#9a7748', dark); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.BoxGeometry(W, .0174, W).translate(0, .0087, 0), U = g.attributes.uv; for (let i = 0; i < 24; i++) if (i < 8 || i > 11) U.setXY(i, U.getX(i), .004 + U.getY(i) * .02); return { g, mt: new THREE.MeshStandardMaterial({ map: t, roughness: .7 }) };
}
const MEN: Record<string, () => G> = { pawn, knight, bishop, rook, queen, king }, cut = new Map<string, G>(), paint: Record<string, THREE.MeshStandardMaterial> = {};
/** `board`, or a piece and its side, as in `rook_white`. */
export function chessman(n: string): { g: G; mt: THREE.MeshStandardMaterial } {
  if (n === 'board') return board(); const [k, side] = n.split('_'); let g = cut.get(k); if (!g) cut.set(k, g = MEN[k]()); return { g, mt: paint[side] ??= new THREE.MeshStandardMaterial({ color: side === 'white' ? '#dcc095' : '#12333b', roughness: .42 }) };
}
