// The two ends of proximity voice, on the audio thread (src/net/voice.ts). A file of its own because the security policy allows no scripts from blob: addresses.
const RATE = 16000, SAMPLES = 960;
/** Microphone: brings the sound down to 16 kHz and hands it over in pieces of 60 ms. */
registerProcessor('near-mic', class extends AudioWorkletProcessor {
  constructor() { super(); this.o = new Float32Array(SAMPLES); this.n = 0; this.t = 0; this.sum = 0; this.k = 0; }
  process([[a]]) {
    if (a) for (const v of a) { this.sum += v; this.k++; this.t += RATE; if (this.t >= sampleRate) { this.t -= sampleRate; this.o[this.n++] = this.sum / this.k; this.sum = this.k = 0; if (this.n === SAMPLES) { this.port.postMessage(this.o.slice()); this.n = 0; } } } return true;
  }
});
/** One voice: starts a little late on purpose so small delays cannot tear it, and drops the oldest sound when too much piles up. */
const WAIT = RATE * .15, MOST = RATE * .6;
registerProcessor('near-ear', class extends AudioWorkletProcessor {
  constructor() { super(); this.q = []; this.have = 0; this.at = 0; this.go = false; this.g = 0; this.end = false; this.last = 0; this.idle = 0; this.port.onmessage = e => { if (!e.data) { this.end = true; return; } this.q.push(e.data); this.have += e.data.length; this.idle = 0; while (this.have > MOST) { this.have -= this.q.shift().length; this.at = 0; } }; }
  process(_i, [[o]]) {
    if (this.end) return false; this.idle += o.length; if (!this.go && this.have && (this.have >= WAIT || this.idle > sampleRate * .2)) this.go = true; const s = RATE / sampleRate;
    for (let i = 0; i < o.length; i++) {
      const b = this.go ? this.q[0] : undefined; if (!b) { this.go = false; this.last *= .995; o[i] = this.last; continue; }
      const k = Math.floor(this.at), f = this.at - k, x = b[k], y = k + 1 < b.length ? b[k + 1] : this.q[1]?.[0] ?? x; this.g = Math.min(1, this.g + .004); o[i] = this.last = (x + (y - x) * f) * this.g; this.at += s; if (this.at >= b.length) { this.at -= b.length; this.have -= b.length; this.q.shift(); }
    } if (!this.go) this.g = 0; return true;
  }
});
