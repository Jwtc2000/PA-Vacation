/** Small tools for the film's script: ways along streets, eased numbers, and a camera path that can hang on to things that move. */
import * as THREE from 'three';
import { G } from '../../src/core/ctx';
import { ground } from './stage';
export type P2 = [number, number]; type At = THREE.Vector3 | ((t: number) => THREE.Vector3);
export const PI = Math.PI, clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a: number, b: number, k: number) => a + (b - a) * k, soft = (k: number) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** A point h metres over the ground (or the sea). */
export const over = (x: number, z: number, h: number) => v3(x, Math.max(ground(x, z), G.world.meta.lake) + h, z);

/** A smooth line through points, measured in metres. */
export class Line {
  p: P2[] = []; L = 0;
  /** round: how far a corner is cut, in metres to either side. */
  constructor(way: P2[], round = 7) {
    const q: P2[] = []; for (let i = 1; i < way.length; i++) { const [a, b] = way[i - 1], [c, d] = way[i], l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l)); for (let j = 0; j < n; j++) q.push([a + (c - a) * j / n, b + (d - b) * j / n]); } q.push(way.at(-1)!);
    const avg = (s: P2[]) => s.map((_, i) => { const r = Math.min(round, i, s.length - 1 - i); let x = 0, z = 0; for (let j = i - r; j <= i + r; j++) { x += s[j][0]; z += s[j][1]; } return [x / (2 * r + 1), z / (2 * r + 1)] as P2; }); this.p = avg(avg(q)); this.L = this.p.length - 1;
  }
  /** Place and heading s metres along; side: metres to the right of it. */
  at(s: number, side = 0) { const i = clamp(Math.floor(s), 0, this.L - 1), k = s - i, a = this.p[i], b = this.p[i + 1], A = this.p[Math.max(0, i - 3)], B = this.p[Math.min(this.L, i + 4)], yaw = Math.atan2(B[0] - A[0], B[1] - A[1]); return { x: mix(a[0], b[0], k) - Math.cos(yaw) * side, z: mix(a[1], b[1], k) + Math.sin(yaw) * side, yaw }; }
}
/** How a car stands on the ground at a place: height, and the lean fore and aft. */
export function stand(x: number, z: number, yaw: number, half = 1.4) { const s = Math.sin(yaw) * half, c = Math.cos(yaw) * half, f = ground(x + s, z + c), b = ground(x - s, z - c); return { y: (f + b) / 2, pitch: -Math.atan2(f - b, half * 2) }; }

export interface Key { t: number; p: At; look: At; fov?: number; roll?: number; hour?: number; /** How much brighter the picture is than in the game: the eye's opening, for the deep shade of the woods. */ light?: number; /** Loads the town around here instead of around the camera. */ at?: At }
const val = (a: At, t: number) => typeof a === 'function' ? a(t) : a;
/** The camera's path: a curve through all keys, by time. A key that is a function is read at the moment asked for, so the camera keeps up with what it follows. */
export class Path {
  constructor(public k: Key[]) { k.sort((a, b) => a.t - b.t); }
  /** Smooth through the keys without swinging out: next to a short way the speed at a key is held down. */
  private curve(t: number, get: (k: Key) => number[]) {
    const K = this.k; let i = 0; while (i < K.length - 2 && K[i + 1].t <= t) i++; const h = K[i + 1].t - K[i].t, u = clamp((t - K[i].t) / h), v = (j: number) => get(K[j]);
    const speed = (j: number) => { if (j < 1 || j > K.length - 2) return v(j).map(() => 0); const a = v(j - 1), b = v(j), c = v(j + 1), g = K[j].t - K[j - 1].t, n = K[j + 1].t - K[j].t, len = (q: number[]) => Math.hypot(...q), m = a.map((q, x) => (c[x] - q) / (g + n)), most = 1.8 * Math.min(len(b.map((q, x) => (q - a[x]) / g)), len(b.map((q, x) => (c[x] - q) / n))), l = len(m); return l > most ? m.map(q => q * most / l) : m; };
    const a = v(i), b = v(i + 1), m = speed(i), n = speed(i + 1), k = 3 * u * u - 2 * u ** 3; return a.map((q, x) => q * (1 - k) + b[x] * k + ((u ** 3 - 2 * u * u + u) * m[x] + (u ** 3 - u * u) * n[x]) * h);
  }
  at(t: number) {
    const vec = (f: (k: Key) => At) => { const [x, y, z] = this.curve(t, k => val(f(k), t).toArray()); return v3(x, y, z); }, num = (f: (k: Key) => number) => this.curve(t, k => [f(k)])[0];
    return { p: vec(k => k.p), look: vec(k => k.look), at: vec(k => k.at ?? k.p), fov: clamp(num(k => k.fov ?? 58), 25, 95), roll: num(k => k.roll ?? 0), hour: num(k => k.hour ?? 15), light: num(k => k.light ?? 1) };
  }
}
