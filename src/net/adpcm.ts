/** IMA ADPCM: four bits a sample, so 16 kHz speech takes 64 kbit/s. Each packet starts with the decoder's state and stands on its own. Works in every browser, unlike the built-in encoders. */
const STEP = Int16Array.from({ length: 89 }, (_, i) => [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767][i]);
const MOVE = [-1, -1, -1, -1, 2, 4, 6, 8];
/** Samples in a packet (60 ms), their rate, and the packet's size in bytes. server/voice.js checks the size. */
export const RATE = 16000, SAMPLES = 960, FRAME = 3 + SAMPLES / 2;
/** Carried from one packet to the next by the speaker. */
export interface Coder { p: number; i: number }
const step = (c: Coder, n: number) => { const s = STEP[c.i]; let d = s >> 3; if (n & 1) d += s >> 2; if (n & 2) d += s >> 1; if (n & 4) d += s; c.p = Math.max(-32768, Math.min(32767, c.p + (n & 8 ? -d : d))); c.i = Math.max(0, Math.min(88, c.i + MOVE[n & 7])); };
export function encode(a: Float32Array, c: Coder): Uint8Array<ArrayBuffer> {
  const o = new Uint8Array(FRAME); new DataView(o.buffer).setInt16(0, c.p, true); o[2] = c.i;
  for (let k = 0; k < SAMPLES; k++) { const v = Math.max(-1, Math.min(1, a[k] || 0)) * 32767, s = STEP[c.i]; let d = v - c.p, n = 0; if (d < 0) { n = 8; d = -d; } if (d >= s) { n |= 4; d -= s; } if (d >= s >> 1) { n |= 2; d -= s >> 1; } if (d >= s >> 2) n |= 1; step(c, n); o[3 + (k >> 1)] |= n << (k & 1) * 4; } return o;
}
/** Null for a packet of the wrong size. Any other bytes give sound of some kind, never an error. */
export function decode(b: Uint8Array): Float32Array<ArrayBuffer> | null {
  if (b.length !== FRAME) return null; const c: Coder = { p: new DataView(b.buffer, b.byteOffset).getInt16(0, true), i: Math.min(88, b[2]) }, o = new Float32Array(SAMPLES);
  for (let k = 0; k < SAMPLES; k++) { step(c, b[3 + (k >> 1)] >> (k & 1) * 4 & 15); o[k] = c.p / 32768; } return o;
}
