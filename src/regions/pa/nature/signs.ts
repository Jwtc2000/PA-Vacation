/** Wooden signs of the hikes and photo points, all in one mesh with one drawn texture. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../../../core/ctx';

/** yaw: the way the face looks. The first line is large. */
export interface Board { x: number; z: number; yaw: number; lines: string[]; w: number; h: number; /** Height of its middle. */ y: number }
const W = 512, H = 256;
export function boards(list: Board[]): THREE.Mesh {
  const cols = 4, rows = Math.ceil((list.length + 1) / cols), c = document.createElement('canvas'); c.width = W * cols; c.height = H * rows; const x = c.getContext('2d')!; x.fillStyle = '#5d452e'; x.fillRect(0, 0, c.width, c.height);
  const cell = (i: number) => [i % cols * W, Math.floor(i / cols) * H] as const, parts: THREE.BufferGeometry[] = [], blank = list.length;
  list.forEach((b, i) => {
    const [ox, oy] = cell(i); x.fillStyle = '#4a321f'; x.fillRect(ox, oy, W, H); x.strokeStyle = '#e9dcbc'; x.lineWidth = 6; x.strokeRect(ox + 14, oy + 14, W - 28, H - 28); x.fillStyle = '#f3e8cc'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const n = b.lines.length; b.lines.forEach((t, k) => { x.font = `${k ? 600 : 800} ${k ? 34 : 54}px system-ui, sans-serif`; x.fillText(t, ox + W / 2, oy + H / 2 + (k - (n - 1) / 2) * 62 + (k ? 6 : 0), W - 60); });
  });
  const uv = (g: THREE.BufferGeometry, i: number) => { const [ox, oy] = cell(i), a = g.attributes.uv; for (let k = 0; k < a.count; k++) a.setXY(k, (ox + 3 + a.getX(k) * (W - 6)) / c.width, 1 - (oy + 3 + (1 - a.getY(k)) * (H - 6)) / c.height); return g; };
  list.forEach((b, i) => {
    const y = G.world.T.at(b.x, b.z), at = (g: THREE.BufferGeometry) => { g.rotateY(b.yaw); g.translate(b.x, y, b.z); parts.push(g); };
    at(uv(new THREE.PlaneGeometry(b.w, b.h).translate(0, b.y, .036), i)); at(uv(new THREE.BoxGeometry(b.w, b.h, .06), blank).translate(0, b.y, 0));
    for (const s of b.w > 1 ? [-.38, .38] : [0]) at(uv(new THREE.BoxGeometry(.11, b.y + b.h / 2 + .7, .09), blank).translate(s * b.w, (b.y + b.h / 2 - .6) / 2, -.08));
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(mergeGeometries(parts)!, new THREE.MeshStandardMaterial({ map: t, roughness: .85 })); m.frustumCulled = false; m.receiveShadow = true; parts.forEach(g => g.dispose()); return m;
}
