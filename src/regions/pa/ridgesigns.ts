/** Road signs up to Hurricane Ridge: curve warnings, arrows round the tightest bends, tunnel warnings, speed limits, mile markers and brown park signs.
 *  They are worked out from the road's own shape, so they stay right if the road data changes. The shapes and colours are those of ordinary US road signs, drawn
 *  here; there is no agency mark on any of them. One mesh with one texture, on each player's own screen. */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { REGION } from '../../core/region';
import { TUNNELS, beside, walk, type Line } from './ridgeroad';

export type Kind = 'left' | 'right' | 'windy' | 'arrowL' | 'arrowR' | 'tunnel' | 'limit' | `mile ${number}` | `park ${string}`;
/** d: 1 is read by people driving down to town, -1 by people driving up. */
export interface Sign { k: Kind; x: number; z: number; d: 1 | -1; s: number; nx: number; nz: number }
const STEP = 6, OUT = 6.5, MILE = 1609.34;

/** One line from the top of the road to the town, out of the pieces of roads_wide.json. */
export function whole(roads: number[][]): number[] { const far = (p: number[]) => { let l = 0; for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return l; }, L = roads.filter(p => far(p) > 2000).sort((a, b) => b[1] - a[1]); return L.flatMap((p, i) => (i ? p[1] > p[p.length - 1] : p[1] > p[p.length - 1]) ? p : Array.from({ length: p.length / 2 }, (_, k) => [p[p.length - 2 - k * 2], p[p.length - 1 - k * 2]]).flat()); }
/** Bends: how far along they start and end, their tightest radius, and which way they turn for someone driving down (1 is right). */
export function bends(l: Line): { a: number; b: number; r: number; t: 1 | -1 }[] {
  const out: { a: number; b: number; r: number; t: 1 | -1 }[] = [], W = 3, turn = l.map((q, i) => { const p = l[Math.max(0, i - W)], n = l[Math.min(l.length - 1, i + W)]; return Math.asin(Math.max(-1, Math.min(1, p.ux * n.uz - p.uz * n.ux))) / (n.s - p.s || 1); });
  for (let i = 0; i < l.length;) { if (Math.abs(turn[i]) < 1 / 85) { i++; continue; } const t = Math.sign(turn[i]) as 1 | -1; let j = i, m = 0; while (j < l.length && turn[j] * t > 1 / 130) m = Math.max(m, turn[j++] * t); if (l[j - 1].s - l[i].s >= 18) out.push({ a: l[i].s, b: l[j - 1].s, r: 1 / m, t }); i = Math.max(j, i + 1); }
  return out;
}
/** Every sign along the road. */
export function signs(roads: number[][], lots: number[][] = []): Sign[] {
  const l = walk(whole(roads), STEP), L = l[l.length - 1].s, B = bends(l), S: Sign[] = [], at = (s: number) => l[Math.max(0, Math.min(l.length - 1, Math.round(s / L * (l.length - 1))))];
  const bore = TUNNELS.map(([ax, az, bx, bz]) => { const n = (x: number, z: number) => l.reduce((b, q) => Math.hypot(q.x - x, q.z - z) < Math.hypot(b.x - x, b.z - z) ? q : b).s, a = n(ax, az), b = n(bx, bz); return [Math.min(a, b), Math.max(a, b)]; });
  const put = (k: Kind, s: number, d: 1 | -1, side = 1, gap = 24) => {
    if (s < 5 || s > L - 5 || bore.some(([a, b]) => s > a - 8 && s < b + 8)) return; const q = at(s), [x, z] = beside(q, OUT * d * side); if (S.some(o => Math.hypot(o.x - x, o.z - z) < (o.d === d ? gap : 4))) return;
    if (lots.some(p => { for (let i = 0; i < p.length; i += 2) if (Math.hypot(p[i] - x, p[i + 1] - z) < 9) return true; return false; })) return; if (roads.some(p => { for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], u = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(p[i] + dx * u - x, p[i + 1] + dz * u - z) < 5.2) return true; } return false; })) return; S.push({ k, x, z, d, s: q.s, nx: -q.ux * d, nz: -q.uz * d });
  };
  const mi = (m: number) => Math.max(1, Math.round(m / MILE)), lot = l.reduce((b, q) => Math.hypot(q.x + 4700, q.z - 16480) < Math.hypot(b.x + 4700, b.z - 16480) ? q : b).s, gate = l.reduce((b, q) => Math.hypot(q.x, q.z - 8960) < Math.hypot(b.x, b.z - 8960) ? q : b).s;
  put('park Olympic National Park', gate + 160, -1); put(`park Hurricane Ridge ${mi(L - lot)}`, L - 170, -1); put(`park Hurricane Ridge ${mi(gate - lot)}`, gate - 220, -1); put('park Hurricane Ridge', lot + 260, -1); put(`park Port Angeles ${mi(L - lot)}`, lot + 330, 1); put(`park Port Angeles ${mi(L - gate)}`, gate + 60, 1); put("park Heart O' the Hills", gate + 330, -1);
  for (const d of [1, -1] as const) {
    bore.forEach(([a, b], i) => { const o = bore.some(([c, e], j) => j !== i && (d > 0 ? a - e > 0 && a - e < 320 : c - b > 0 && c - b < 320)); if (!o) put('tunnel', d > 0 ? a - 95 : b + 95, d); }); // once, before the first of the three
    for (let s = 300; s < L; s += 4200) put('limit', d > 0 ? s : L - s, d);
  }
  for (let m = 1; m * MILE < L; m++) put(`mile ${m}`, L - m * MILE, -1, 1, 12);
  for (const b of B) if (b.r < 42 && b.b - b.a > 30) { const n = Math.max(3, Math.min(7, Math.round((b.b - b.a) / 15))); for (let i = 0; i < n; i++) for (const d of [1, -1] as const) { const right = b.t * d > 0; put(right ? 'arrowR' : 'arrowL', b.a + (b.b - b.a) * (i + .5) / n, d, right ? -1 : 1, 9); } }
  for (const d of [1, -1] as const) { let quiet = -1e9; const list = d > 0 ? B : B.slice().reverse(); list.forEach((b, i) => { const s = d > 0 ? b.a : L - b.b; if (b.r > 62 || s < quiet) return; const next = list.slice(i + 1, i + 3), more = next.length > 1 && (d > 0 ? next[1].a : L - next[1].b) - s < 330; put(more ? 'windy' : b.t * d > 0 ? 'right' : 'left', d > 0 ? b.a - 62 : b.b + 62, d); quiet = s + (more ? 620 : 210); }); }
  return S;
}

// ---------- drawing
const CELL = 256, COLS = 8, size = (k: Kind): [number, number] => k === 'left' || k === 'right' || k === 'windy' || k === 'tunnel' ? [.92, .92] : k[0] === 'a' ? [.5, .66] : k === 'limit' ? [.66, .84] : k[0] === 'm' ? [.26, .5] : [2.5, .95];
function paint(c: CanvasRenderingContext2D, k: Kind, x: number, y: number) {
  const N = CELL, fill = (s: string) => { c.fillStyle = s; c.fillRect(x, y, N, N); }, text = (t: string, px: number, X: number, Y: number, w = N * .9) => { c.font = `700 ${px}px Overpass, "Highway Gothic", "Arial Narrow", Arial, sans-serif`; c.fillText(t, X, Y, w); }; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (k === 'left' || k === 'right' || k === 'windy' || k === 'tunnel') { // a diamond: the panel itself is turned, so its corners are the cell's corners
    fill('#111'); c.translate(x + N / 2, y + N / 2); c.fillStyle = '#f5c518'; c.fillRect(-N / 2 + 5, -N / 2 + 5, N - 10, N - 10); c.strokeStyle = '#111'; c.lineWidth = 5; c.strokeRect(-N / 2 + 13, -N / 2 + 13, N - 26, N - 26); c.rotate(Math.PI / 4); c.fillStyle = c.strokeStyle = '#111';
    if (k === 'tunnel') { text('TUNNEL', 62, 0, -26, 230); text('LIGHTS ON', 40, 0, 32, 190); } else { if (k === 'left') c.scale(-1, 1); c.lineWidth = 26; c.lineCap = 'butt'; c.beginPath(); if (k === 'windy') { c.moveTo(-8, 104); c.bezierCurveTo(-60, 60, 52, 34, 14, -8); c.bezierCurveTo(-24, -40, 12, -56, 12, -66); } else { c.moveTo(-26, 96); c.lineTo(-26, 34); c.quadraticCurveTo(-26, -14, 22, -40); } c.stroke(); c.beginPath(); if (k === 'windy') { c.moveTo(12, -116); c.lineTo(46, -62); c.lineTo(-22, -62); } else { c.moveTo(66, -66); c.lineTo(40, -6); c.lineTo(4, -66); } c.fill(); }
  } else if (k[0] === 'a') { fill('#f5c518'); if (k === 'arrowL') { c.translate(2 * x + N, 0); c.scale(-1, 1); } c.fillStyle = '#111'; c.beginPath(); for (const [a, b] of [[44, 18], [128, 18], [226, 128], [128, 238], [44, 238], [140, 128]]) c.lineTo(x + a, y + b); c.fill(); }
  else if (k === 'limit') { fill('#f4f4f0'); c.strokeStyle = c.fillStyle = '#111'; c.lineWidth = 7; c.strokeRect(x + 11, y + 11, N - 22, N - 22); text('SPEED', 52, x + N / 2, y + 48); text('LIMIT', 52, x + N / 2, y + 96); text('35', 134, x + N / 2, y + 182); }
  else if (k[0] === 'm') { fill('#0b6b3a'); c.fillStyle = '#fff'; const n = k.slice(5); text('MILE', 74, x + N / 2, y + 46); [...n].forEach((t, i) => text(t, 104, x + N / 2, n.length > 1 ? y + 118 + i * 88 : y + 160)); }
  else { fill('#5a3a22'); c.strokeStyle = c.fillStyle = '#f2ead8'; c.lineWidth = 5; c.strokeRect(x + 7, y + 12, N - 14, N - 24); const t = k.slice(5), m = t.match(/^(.*?)(?: (\d+))?$/)!, w = m[1].split(' '), h = Math.ceil(w.length / 2), rows = w.length > 2 ? [w.slice(0, h).join(' '), w.slice(h).join(' ')] : [m[1]]; c.save(); c.translate(x + (m[2] ? N * .41 : N / 2), y + N / 2); c.scale(.42, 1); rows.forEach((r, i) => text(r, rows.length > 1 ? 82 : 96, 0, (i - (rows.length - 1) / 2) * 94, (m[2] ? 172 : 230) / .42)); c.restore(); if (m[2]) { c.translate(x + N * .88, y + N / 2); c.scale(.42, 1); text(m[2], 104, 0, 0); } }
  c.restore();
}
/** All signs as one mesh. */
export function build(list: Sign[], ground: (x: number, z: number) => number): THREE.Mesh {
  const kinds = [...new Set(list.map(s => s.k))], rows = Math.ceil((kinds.length + 1) / COLS), can = document.createElement('canvas'); can.width = CELL * COLS; can.height = CELL * rows; const c = can.getContext('2d')!; c.fillStyle = '#8f9490'; c.fillRect(0, 0, can.width, can.height);
  kinds.forEach((k, i) => paint(c, k, i % COLS * CELL, (i / COLS | 0) * CELL)); const gi = kinds.length, grey: [number, number] = [(gi % COLS + .5) / COLS, 1 - ((gi / COLS | 0) + .5) / rows];
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], ix: number[] = [], quad = (p: number[][], n: number[], u: number[][]) => { const k = pos.length / 3; p.forEach((v, i) => { pos.push(...v); nor.push(...n); uv.push(...u[i]); }); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }, G4 = [grey, grey, grey, grey];
  for (const s of list) {
    const [w, h] = size(s.k), i = kinds.indexOf(s.k), dia = w === h, y0 = ground(s.x, s.z), mid = s.k[0] === 'm' ? 1.25 : s.k[0] === 'a' ? 1.55 : dia ? 2.35 : s.k[0] === 'p' ? 1.75 : 2.25, base = Math.max(y0, ground(s.x + s.nx * .1, s.z + s.nz * .1)), rx = s.nz, rz = -s.nx; // r: to the reader's right
    const u0 = (i % COLS + .008) / COLS, u1 = (i % COLS + .992) / COLS, v1 = 1 - ((i / COLS | 0) + .008) / rows, v0 = 1 - ((i / COLS | 0) + .992) / rows, P = (a: number, b: number, o: number) => { if (dia) { const k = Math.SQRT1_2; [a, b] = [(a - b) * k, (a + b) * k]; } return [s.x + rx * a + s.nx * o, base + mid + b, s.z + rz * a + s.nz * o]; }, A = w / 2, H = h / 2;
    quad([P(-A, -H, .05), P(A, -H, .05), P(A, H, .05), P(-A, H, .05)], [s.nx, 0, s.nz], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); quad([P(A, -H, .035), P(-A, -H, .035), P(-A, H, .035), P(A, H, .035)], [-s.nx, 0, -s.nz], G4);
    for (const o of s.k[0] === 'p' ? [-w * .36, w * .36] : [0]) { const q = (a: number, b: number, t: number) => [s.x + rx * (o + a) + s.nx * b, base + t, s.z + rz * (o + a) + s.nz * b], T = mid + (dia ? .3 : h * .3), e = .035, D = -2.2; for (const [a0, b0, a1, b1, nr, nf] of [[-e, e, e, e, 0, 1], [e, e, e, -e, 1, 0], [e, -e, -e, -e, 0, -1], [-e, -e, -e, e, -1, 0]]) quad([q(a0, b0, D), q(a1, b1, D), q(a1, b1, T), q(a0, b0, T)], [rx * nr + s.nx * nf, 0, rz * nr + s.nz * nf], G4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const t = new THREE.CanvasTexture(can); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .55, emissive: '#fff', emissiveMap: t, emissiveIntensity: .05 /* reflective sheeting stays readable in the dark */ })); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; return m;
}
let asked = false;
/** Puts the signs up the first time someone plays in Port Angeles. */
export function ridgeSigns() {
  if (asked || REGION.id !== 'pa' || !G.playing) return; asked = true;
  void fetch(REGION.data + 'roads_wide.json').then(r => r.json()).then((w: { e: [number, number, number[]][]; a?: { p: number[] }[]; ridge?: { e: number; to?: number } }) => { if (w.ridge) G.scene.add(build(signs(w.e.slice(w.ridge.e, w.ridge.to).map(e => e[2]), (w.a ?? []).map(a => a.p)), (x, z) => G.world.T.at(x, z))); }).catch(e => console.warn('ridge signs', e));
}
