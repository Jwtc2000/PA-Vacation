// Proximity voice: the sound format, how it fades, and that nothing can connect players to each other again.
import fs from 'node:fs'; import path from 'node:path';
import { FRAME, RATE, SAMPLES, decode, encode, type Coder } from '../src/net/adpcm';
import { FAR, NEAR, loud } from '../src/net/voice';
import { FRAME as S_FRAME, RANGE } from '../server/voice.js';
const ok = (v: unknown, m: string) => { if (!v) throw new Error(m); };

export function soundSurvivesThePacket() {
  const c: Coder = { p: 0, i: 0 }, w = (k: number) => .3 * Math.sin(k / RATE * 2 * Math.PI * 300) + .15 * Math.sin(k / RATE * 2 * Math.PI * 1900); let err = 0, sig = 0;
  for (let f = 0; f < 20; f++) { const a = Float32Array.from({ length: SAMPLES }, (_, i) => w(f * SAMPLES + i)), b = encode(a, c), d = decode(b)!; ok(b.length === FRAME, 'size'); if (f > 1) a.forEach((v, i) => { err += (v - d[i]) ** 2; sig += v * v; }); }
  const db = 10 * Math.log10(sig / err); ok(db > 20, `signal to noise ${db}`); return `${db.toFixed(1)} dB`;
}
export function anyBytesAreSafeToPlay() {
  ok(decode(new Uint8Array(10)) === null && decode(new Uint8Array(FRAME + 1)) === null, 'wrong size'); for (let n = 0; n < 200; n++) { const d = decode(Uint8Array.from({ length: FRAME }, () => Math.random() * 256))!; ok(d.every(v => v >= -1 && v <= 1), 'out of range'); }
  ok(encode(new Float32Array(SAMPLES).fill(NaN), { p: 0, i: 0 }).length === FRAME, 'NaN');
}
export function bothEndsAgree() { ok(S_FRAME === FRAME && RANGE === FAR, 'server and browser differ'); ok(loud(0) === 1 && loud(NEAR) === 1 && loud(FAR) === 0 && loud(99) === 0 && loud(10) > loud(20), 'fade'); }
/** Direct connections between browsers show players each other's address. If an update from upstream brings them back, this fails. */
export function playersNeverConnectToEachOther() {
  const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? walk(path.join(d, f.name)) : /\.(ts|js|mjs)$/.test(f.name) ? [path.join(d, f.name)] : []);
  const bad = [...walk('src'), ...walk('server'), 'public/voice-worklet.js'].filter(f => /RTCPeerConnection|RTCIceServer|iceServers|['"]stun:|['"]turns?:/.test(fs.readFileSync(f, 'utf8'))); ok(!bad.length, bad.join());
}
