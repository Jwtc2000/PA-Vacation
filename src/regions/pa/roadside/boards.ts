/** The faces of the waterfront's signs: every different board is painted once on a shared sheet. The words are our own or plain road words, never a name, a number or a logo from a photo. */
import * as THREE from 'three';
import { CORNERED, PICTURES } from './highway';
import type { Plate, Thing } from './plan';

const cornered = (p: Plate) => p.f === 'dia' || p.f === 'walk' || CORNERED.includes(p.f ?? '');
const SIDE = 2048;
type Spot = [number, number, number, number];
const id = (p: Plate) => JSON.stringify([p.w, p.h, p.c, p.i, p.t, p.b, p.f]);
/** Puts every different board on the sheet, in rows, tallest first; scale: pixels per metre. */
export function pack(ps: Plate[], side = SIDE): { at: Map<string, Spot>; scale: number } {
  const all = [...new Map(ps.map(p => [id(p), p])).entries()].sort((a, b) => b[1].h - a[1].h || (a[0] < b[0] ? -1 : 1));
  for (let scale = 300; ; scale *= .88) { const at = new Map<string, Spot>(); let x = 8, y = 4, row = 0; for (const [k, p] of all) { const w = Math.ceil(p.w * scale), h = Math.ceil(p.h * scale); if (x + w + 4 > side) { x = 4; y += row + 4; row = 0; } at.set(k, [x, y, w, h]); x += w + 4; row = Math.max(row, h); } if (y + row + 4 < side || scale < 4) return { at, scale }; }
}
function paint(x: CanvasRenderingContext2D, p: Plate, [X, Y, W, H]: Spot) {
  x.save(); x.translate(X, Y); const m = Math.min(W, H);
  if (p.f && PICTURES[p.f]) { PICTURES[p.f](x, W, H, p.t); x.restore(); return; }
  if (p.f === 'dots') { x.fillStyle = p.c; x.fillRect(0, 0, W, H); x.fillStyle = p.i; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(W * (i + .5) / 3, H / 2, m * .3, 0, 7); x.fill(); } x.restore(); return; }
  x.fillStyle = p.c; if (p.f === 'round') { x.beginPath(); x.arc(W / 2, H / 2, m / 2, 0, 7); x.fill(); } else x.fillRect(0, 0, W, H); if (p.b) { x.strokeStyle = p.i; x.lineWidth = Math.max(2, m * .03); const e = m * .05; x.strokeRect(e, e, W - e * 2, H - e * 2); }
  if (p.f === 'walk') { /* on its corner on the sheet too, so the figure leans back upright */ x.fillStyle = p.i; x.strokeStyle = p.i; x.lineCap = x.lineJoin = 'round'; x.translate(W / 2, H / 2); x.scale(W * .01, H * .01); x.beginPath(); x.arc(2, -27, 5.5, 0, 7); x.fill(); const line = (w: number, ...q: number[]) => { x.lineWidth = w; x.beginPath(); for (let i = 0; i < q.length; i += 2) if (i) x.lineTo(q[i], q[i + 1]); else x.moveTo(q[i], q[i + 1]); x.stroke(); }; line(9, 1, -14, -1, 3); line(5, 0, 4, 7, 14, 9, 29); line(5, -1, 4, -5, 17, -13, 27); line(4, 1, -16, 10, -6, 15, -8); line(4, 1, -16, -9, -8, -10, 2); x.restore(); return; }
  if (p.f === 'chev' || p.f === 'arrow') { x.fillStyle = p.i; x.translate(W / 2, H / 2); x.scale(W * .01, H * .01); x.beginPath(); (p.f === 'chev' ? [[24, -38], [-8, -38], [-30, 0], [-8, 38], [24, 38], [2, 0]] : [[-40, 0], [-20, -30], [-20, -11], [40, -11], [40, 11], [-20, 11], [-20, 30]]).forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.fill(); x.restore(); return; }
  x.fillStyle = p.i; x.textAlign = 'center'; x.textBaseline = 'middle'; const n = p.t.length; let size = H * (p.f === 'dia' ? .5 : .8) / Math.max(1, n); for (const s of p.t) { x.font = `700 ${size}px sans-serif`; const w = x.measureText(s).width, max = W * (p.f === 'dia' ? .62 : .88); if (w > max) size *= max / w; } x.font = `700 ${size}px sans-serif`; const step = Math.min(size * 1.12, H * .86 / Math.max(1, n)); if (n === 3 && /^\d\d$/.test(p.t[2])) { /* a speed */ [[.2, .2], [.4, .2], [.72, .46]].forEach(([y, h], i) => { x.font = `700 ${H * h}px sans-serif`; x.fillText(p.t[i], W / 2, H * y, W * .84); }); x.restore(); return; }
  p.t.forEach((s, i) => x.fillText(s, W / 2, H / 2 + (i - (n - 1) / 2) * step)); x.restore();
}
export class Boards {
  readonly mat: THREE.MeshStandardMaterial; private at: Map<string, Spot>;
  constructor(ps: Plate[]) {
    const { at } = pack(ps); this.at = at; const c = document.createElement('canvas'); c.width = c.height = SIDE; const x = c.getContext('2d')!; x.fillStyle = '#8d9394'; x.fillRect(0, 0, SIDE, SIDE); const by = new Map(ps.map(p => [id(p), p])); for (const [k, s] of at) paint(x, by.get(k)!, s);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.mat = new THREE.MeshStandardMaterial({ map: t, roughness: .5, metalness: .05 });
  }
  /** The boards of these things as one mesh, or null. The back is the grey of the sheet's corner. */
  geo(ts: Thing[], ground: (t: Thing) => number): THREE.BufferGeometry | null {
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], ix: number[] = [];
    for (const t of ts) for (const [n, p] of (t.b ?? []).entries()) {
      const [X, Y, W, H] = this.at.get(id(p))!, y = ground(t) + p.y, c = Math.cos(t.yaw), s = Math.sin(t.yaw), r = cornered(p) ? Math.PI / 4 : 0, C = Math.cos(r), S = Math.sin(r), P = (a: number, b: number, d: number) => { const u = a * p.w / 2, v = b * p.h / 2, q = u * C - v * S, h = u * S + v * C; return [t.x + c * q + s * d, y + h, t.z - s * q + c * d]; };
      const face = (d: number, k: number) => { const o = pos.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(...P(a, b, d)); nor.push(s * k, 0, c * k); if (k < 0) uv.push(1 / SIDE, 1 - 1 / SIDE); else { /* the words of a diamond stay level */ const g = cornered(p) ? [(a - b) / 2 * .5 * 1.0, (a + b) / 2 * .5] : [a / 2, b / 2]; uv.push((X + (.5 + g[0]) * W) / SIDE, 1 - (Y + (.5 - g[1]) * H) / SIDE); } } ix.push(...(k > 0 ? [o, o + 1, o + 2, o, o + 2, o + 3] : [o, o + 2, o + 1, o, o + 3, o + 2])); };
      face(.012 + n * .012, 1); face(-.012, -1); // one board over another keeps clear of it
    }
    if (!pos.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
  }
}
