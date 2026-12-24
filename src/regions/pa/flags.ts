/** Cloth in the streets of Port Angeles: the banners on the lamp posts downtown and on Lincoln Street, and the tall feather flags in front of shops. Street photos show where they
 *  hang (tools/regions/pa-flags.json, tools/pa/make_flags.py). The pictures on them are ours. All of it is one mesh that sways in the shader; a banner goes when a car fells its post. */
import * as THREE from 'three';
import { REGION } from '../../core/region';
import { U } from '../../world/materials';
import { hash } from '../../world/types';
import { posts } from './posts';

export interface Flags { lamps: [number, number, number, string][]; feathers: [number, number, number, string][] }
export const COLS = 10, FAR = 380, LOW = 4.35; const CW = 128, CH = 512, PICS = ['waves', 'firs', 'star', 'park'], CLOTH = ['#c8283c', '#f0c419', '#1f4fa0', '#e4572e', '#2b8a57', '#7a2c8f'];
type C2 = CanvasRenderingContext2D; type V3 = [number, number, number];

/** One picture, 128 by 512. Cell 0 is plain white, for poles and arms. */
function banner(c: C2, k: string) {
  const w = CW, h = CH, fill = (f: string, x: number, y: number, a: number, b: number) => { c.fillStyle = f; c.fillRect(x, y, a, b); }, foot = (a: string, b: string) => { fill('#15191b', 0, h - 78, w, 78); c.fillStyle = '#f3ead2'; c.textAlign = 'center'; c.font = '700 22px sans-serif'; c.fillText(a, w / 2, h - 46, w - 12); c.fillText(b, w / 2, h - 18, w - 12); };
  if (k === 'star') { fill('#dfe4e6', 0, 0, w, h); for (let i = 0; i < 5; i++) fill(i % 2 ? '#dfe4e6' : '#c33a3f', 0, h - 60 + i * 12, w, 12); c.fillStyle = '#2458b8'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 21 : 54; c.lineTo(w / 2 + Math.sin(a) * r, 160 - Math.cos(a) * r); } c.fill(); c.textAlign = 'center'; c.font = '700 25px sans-serif'; c.fillText('LINCOLN', w / 2, 290, w - 14); c.fillText('STREET', w / 2, 320, w - 14); return; }
  if (k === 'park') { fill('#14181a', 0, 0, w, h); c.fillStyle = '#f1efe6'; c.textAlign = 'center'; c.font = '800 74px sans-serif'; [...'PARK'].forEach((q, i) => c.fillText(q, w / 2, 170 + i * 84)); c.lineWidth = 5; c.strokeStyle = '#f1efe6'; for (const y of [48, 64]) { c.beginPath(); for (let x = 14; x <= w - 14; x += 4) c.lineTo(x, y + Math.sin(x * .13) * 7); c.stroke(); } return; }
  const sky = c.createLinearGradient(0, 0, 0, h * .7); sky.addColorStop(0, k === 'firs' ? '#e9a01f' : '#d8472b'); sky.addColorStop(1, k === 'firs' ? '#f6df7a' : '#f7b54a'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
  const sx = k === 'firs' ? 78 : 50, sy = 92; c.strokeStyle = '#fbe7a6'; c.lineWidth = 6; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; c.beginPath(); c.moveTo(sx + Math.cos(a) * 44, sy + Math.sin(a) * 44); c.lineTo(sx + Math.cos(a) * 190, sy + Math.sin(a) * 190); c.globalAlpha = .4; c.stroke(); c.globalAlpha = 1; } c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(sx, sy, 33, 0, 7); c.fill();
  c.fillStyle = '#5b6f9c'; c.beginPath(); c.moveTo(0, 262); [[24, 214], [40, 236], [66, 186], [88, 226], [104, 206], [128, 248], [128, 440], [0, 440]].forEach(q => c.lineTo(q[0], q[1])); c.fill(); c.fillStyle = '#eef3f4'; for (const [x, y] of [[66, 186], [24, 214], [104, 206]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10, y + 19); c.lineTo(x, y + 13); c.lineTo(x - 9, y + 19); c.fill(); }
  if (k === 'firs') for (const [x, y, s, f] of [[24, 292, 1, '#2f7a4c'], [104, 300, .95, '#2f7a4c'], [64, 252, 1.2, '#145238']] as [number, number, number, string][]) { c.fillStyle = f; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x, y + i * 30 * s); c.lineTo(x + (15 + i * 7) * s, y + (52 + i * 30) * s); c.lineTo(x - (15 + i * 7) * s, y + (52 + i * 30) * s); c.fill(); } }
  else ['#2a8f9c', '#17687f', '#0f4a66', '#0b3650'].forEach((f, i) => { const y = 290 + i * 38; c.fillStyle = f; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 4) c.lineTo(x, y + Math.sin(x * .07 + i * 1.9) * 15); c.lineTo(w, h); c.fill(); c.strokeStyle = '#eaf6f3'; c.lineWidth = 4; c.beginPath(); for (let x = 0; x <= w; x += 4) c.lineTo(x, y + Math.sin(x * .07 + i * 1.9) * 15); c.stroke(); });
  foot('DOWNTOWN', 'PORT ANGELES');
}
function feather(c: C2, say: string, i: number) {
  const bg = CLOTH[i % CLOTH.length], ink = bg === '#f0c419' ? '#a3202c' : '#ffffff'; c.fillStyle = bg; c.fillRect(0, 0, CW, CH); c.fillStyle = ink; c.globalAlpha = .9; c.fillRect(0, CH - 26, CW, 9); c.globalAlpha = 1; // the words run down the flag, one letter under another when they are short
  c.textAlign = 'center'; c.textBaseline = 'middle'; const L = [...say]; if (L.length <= 6) { const s = Math.min(80, 370 / L.length); c.font = `800 ${s}px sans-serif`; L.forEach((q, j) => c.fillText(q, CW * .5, 96 + (j + .5) * (380 / L.length), CW * .8)); } else { c.save(); c.translate(CW * .5, 292); c.rotate(-Math.PI / 2); c.font = '800 72px sans-serif'; c.fillText(say, 0, 4, 390); c.restore(); }
}
export const cells = (f: Flags) => [...PICS, ...f.feathers.map(q => q[3])];

/** Corners, normals, places on the sheet, how far and which way each corner blows, and which post holds it (-1 for none). */
export function build(f: Flags, ground: (x: number, z: number) => number) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], blow: number[] = [], post: number[] = [], ix: number[] = [], rows = Math.ceil((cells(f).length + 1) / COLS), C = new THREE.Color();
  const cell = (n: number, a: number, b: number) => [(n % COLS + .02 + a * .96) / COLS, 1 - ((n / COLS | 0) + .005 + (1 - b) * .99) / rows];
  const one = (x: number, z: number, r: number, id: number) => {
    const s = Math.sin(r), k = Math.cos(r), y = ground(x, z), P = (a: number, h: number, o: number) => [x + k * a + s * o, y + h, z - s * a + k * o], N = (a: number, o: number) => [k * a + s * o, 0, -s * a + k * o];
    /** Four corners in any order round the edge: it is turned to face the way of the normal. */
    const quad = (q: V3[], n: V3, c: string, t: number[][] = [], w = [0, 0, 0, 0], sway: V3 = [0, 0, 1]) => {
      const o = pos.length / 3, m = N(n[0], n[2]), v = N(sway[0], sway[2]), [e, d] = [1, 3].map(i => q[i].map((a, k) => a - q[0][k])), back = (e[1] * d[2] - e[2] * d[1]) * n[0] + (e[2] * d[0] - e[0] * d[2]) * n[1] + (e[0] * d[1] - e[1] * d[0]) * n[2] < 0; C.set(c);
      q.forEach((p, j) => { pos.push(...P(...p)); nor.push(m[0], n[1], m[2]); uv.push(...(t[j] ?? cell(0, .5, .5))); col.push(C.r, C.g, C.b); blow.push(v[0] * w[j], v[2] * w[j]); post.push(id); }); ix.push(...(back ? [o, o + 2, o + 1, o, o + 3, o + 2] : [o, o + 1, o + 2, o, o + 2, o + 3]));
    };
    /** A square rod from a to b. */
    const rod = (a: V3, b: V3, t: number, c: string, w = [0, 0]) => {
      const long = [0, 1, 2].reduce((m, i) => Math.abs(b[i] - a[i]) > Math.abs(b[m] - a[m]) ? i : m, 0), [u, v] = [0, 1, 2].filter(i => i !== long);
      for (const [f, g] of [[u, v], [v, u]]) for (const e of [1, -1]) { const n: V3 = [0, 0, 0]; n[f] = e; const p = (q: V3, k: number): V3 => { const r: V3 = [...q]; r[f] += e * t; r[g] += k * t; return r; }; quad([p(a, -1), p(a, 1), p(b, 1), p(b, -1)], n, c, [], [w[0], w[0], w[1], w[1]]); }
    };
    return { quad, rod };
  };
  f.lamps.forEach(([x, z, r, k], id) => { // hung between two arms, on the side of the street
    const { quad, rod } = one(x, z, r, id), n = PICS.indexOf(k) + 1, a = .16, b = .92, h = 1.9; for (const y of [LOW, LOW + h]) rod([0, y, 0], [0, y, b + .05], .018, '#3a3f42');
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const y0 = LOW + h * i / 6, y1 = LOW + h * (i + 1) / 6, w = (t: number) => Math.sin(t / 6 * Math.PI) * .05, A = s > 0 ? b : a, B = s > 0 ? a : b; quad([[s * .008, y0, A], [s * .008, y0, B], [s * .008, y1, B], [s * .008, y1, A]], [s, 0, 0], '#ffffff', [cell(n, 0, i / 6), cell(n, 1, i / 6), cell(n, 1, (i + 1) / 6), cell(n, 0, (i + 1) / 6)], [w(i), w(i), w(i + 1), w(i + 1)], [1, 0, 0]); }
  });
  f.feathers.forEach(([x, z, r], i) => { // a bent rod in a weighted foot, with the cloth sewn along it
    const { quad, rod } = one(x, z, r, -1), n = PICS.length + 1 + i, H = 3.7 + hash(i, 3) * .7, S = 12, lean = (t: number) => .5 * Math.max(0, (t - .68) / .32) ** 2, w = (t: number) => t * t * .16; rod([-.32, .05, 0], [.32, .06, 0], .03, '#24282a'); quad([[-.3, .07, .3], [.3, .07, .3], [.3, .07, -.3], [-.3, .07, -.3]], [0, 1, 0], '#24282a');
    for (let j = 0; j < 8; j++) { const t = j / 8, u = (j + 1) / 8; rod([lean(t), H * t, 0], [lean(u), H * u, 0], .016, '#b9bdbd', [w(t), w(u)]); }
    const y0 = .62, edge = (t: number) => lean(t) + .02 + .74 * Math.sqrt(Math.max(0, 1 - ((t - .7) / .3) ** 2 * (t > .7 ? 1 : 0))) * (1 - lean(t) * .6);
    for (const s of [1, -1]) for (let j = 0; j < S; j++) { const T = (q: number) => (y0 + (H - y0) * q) / H, t = T(j / S), u = T((j + 1) / S), p = (q: number, e: number): V3 => [e ? edge(q) : lean(q) + .012, H * q + (e ? .16 * (1 - (H * q - y0) / (H - y0)) : 0), s * .006], A = s > 0 ? 0 : 1, B = 1 - A;
      quad([p(t, A), p(t, B), p(u, B), p(u, A)], [0, 0, s], '#ffffff', [cell(n, 0, j / S), cell(n, 1, j / S), cell(n, 1, (j + 1) / S), cell(n, 0, (j + 1) / S)], [w(t) + A * .09, w(t) + B * .09, w(u) + B * .09, w(u) + A * .09]); }
  });
  return { pos, nor, uv, col, blow, post, ix, rows };
}
export function sheet(f: Flags, rows: number) {
  const a = document.createElement('canvas'); a.width = CW * COLS; a.height = CH * rows; const c = a.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, CW, CH);
  cells(f).forEach((k, i) => { const n = i + 1; c.save(); c.translate(n % COLS * CW, (n / COLS | 0) * CH); c.beginPath(); c.rect(0, 0, CW, CH); c.clip(); if (i < PICS.length) banner(c, k); else feather(c, k, i - PICS.length); c.restore(); }); return a;
}
export async function flags(scene: THREE.Object3D, ground: (x: number, z: number) => number) {
  if (REGION.id !== 'pa') return; const r = await fetch(REGION.data + 'flags.json'); if (!r.ok) throw new Error('Missing game data: flags.json'); const f = await r.json() as Flags, q = build(f, ground), g = new THREE.BufferGeometry();
  for (const [n, a, k] of [['position', q.pos, 3], ['normal', q.nor, 3], ['uv', q.uv, 2], ['color', q.col, 3], ['blow', q.blow, 2]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); const up = new THREE.Float32BufferAttribute(new Float32Array(q.post.length).fill(1), 1); g.setAttribute('up', up); g.setIndex(q.ix);
  const t = new THREE.CanvasTexture(sheet(f, q.rows)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .85 });
  m.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 blow;attribute float up;uniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{float p=position.x*.31+position.z*.17;transformed.xz+=blow*(sin(uTime*1.7+p+position.y*1.6)+.45*sin(uTime*4.3+p*2.+position.y*3.1));}\nif(up<.5||distance(cameraPosition.xz,position.xz)>${FAR}.)transformed=vec3(0.);`); };
  const mesh = new THREE.Mesh(g, m); mesh.name = 'flags'; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); let was = '';
  mesh.onBeforeRender = () => { const down = posts.list.map(p => p.home), now = down.map(p => p.x + ',' + p.z).join(); if (now === was) return; was = now; const off = f.lamps.map(l => down.some(p => Math.hypot(p.x - l[0], p.z - l[1]) < .3)); q.post.forEach((p, i) => up.setX(i, p >= 0 && off[p] ? 0 : 1)); up.needsUpdate = true; };
}
