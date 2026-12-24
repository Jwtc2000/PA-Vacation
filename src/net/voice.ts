/** Proximity voice chat. The sound goes through the game server and nowhere else: players never connect to each other, so nobody can learn another player's address.
 * The server decides who hears it (server/voice.js). This side records, plays, and fades each voice with distance. Voice is off until the player turns it on. */
import { G, clamp } from '../core/ctx';
import { RATE, SAMPLES, decode, encode, type Coder } from './adpcm';

/** Meters: full volume up to NEAR, silent at FAR, where the server stops sending too. */
export const NEAR = 4, FAR = 30;
/** Loudness of a voice this far away. */
export const loud = (d: number) => clamp(1 - (d - NEAR) / (FAR - NEAR), 0, 1) ** 1.6;
/** Remembers that the player has read what voice chat does. */
const OK = 'pa-voice-ok', PIECE = SAMPLES / RATE;
interface Ear { node: AudioWorkletNode; low: BiquadFilterNode; gain: GainNode; pan: StereoPannerNode; at: number; vol: number }

export class Voice {
  /** Voice is on: the player can hear others, and be heard once the microphone works. */ on = false; mic: 'off' | 'asking' | 'on' | 'denied' | 'none' = 'off'; /** Open mic, but muted for now. */ hush = false; /** Sound is going out right now. */ talking = false; level = 0;
  /** Everyone who can hear the player now, as the server says. */ can: string[] = []; ears = new Map<string, Ear>();
  private busy = false; private stream?: MediaStream; private rec: AudioNode[] = []; private code: Coder = { p: 0, i: 0 }; private hang = 0; private prev?: Float32Array; private ready?: Promise<boolean>;
  /** True while the player wants to be heard. Never while the game is in the background. */
  get live() { return this.on && this.mic === 'on' && !document.hidden && G.net.on && !G.net.lost && (G.set.mic === 'open' ? !this.hush : G.input.raw('mic') && !(document.activeElement instanceof HTMLInputElement)); }
  private why(e: string) { G.ui.toast(e === 'voice-off' ? 'Voice chat is turned off on this server.' : e === 'age' ? 'Voice chat is for players who are 18 or older.' : 'Voice chat could not start. Try again in a moment.', 'warn'); }
  /** The talk key was pressed. */
  async key() {
    if (!this.on) { await this.join(); return; } if (this.mic !== 'on') { await this.ask(); return; } if (G.set.mic === 'open') { this.hush = !this.hush; G.snd.ui('click'); }
  }
  /** Turns voice on. Only ever called because the player pressed something. */
  async join(): Promise<boolean> {
    if (this.on) return true; if (this.busy) return false; if (!G.net.on || !G.net.voice) { this.why('voice-off'); return false; } this.busy = true; const seat = G.net.pid;
    try {
      let known = false; try { known = !!localStorage.getItem(OK); } catch { /* storage blocked: explain it again */ } if (!known) { if (!await G.ui.soc.voiceInfo()) return false; try { localStorage.setItem(OK, '1'); } catch { /* storage blocked */ } }
      if (!await this.load()) { G.ui.toast('This browser cannot play voice chat. It needs a secure page (https).', 'warn'); return false; }
      const e = await G.net.speak(this.state(true)); if (e) { this.why(e); return false; } if (G.net.pid !== seat) return false; this.on = true;
    } finally { this.busy = false; }
    await this.ask(); return true;
  }
  /** Turns voice off and gives the microphone back to the system. */
  leave() { if (this.on) void G.net.speak(this.state(false)); this.reset(); }
  /** A new seat, or none: voice stays off until the player asks for it again. */
  reset() { this.on = this.hush = false; this.can = []; this.stop(); this.mic = 'off'; for (const p of [...this.ears.keys()]) this.gone(p); }
  private state(on: boolean) { return { on, mute: [...G.others.muted] }; }
  /** Repeats to the server whom the player mutes, and that voice is on, after a change or a dropped line. */
  tell() { if (this.on) void G.net.speak(this.state(true)).then(e => { if (e === 'age' || e === 'voice-off') { this.reset(); this.why(e); } }); }
  near(can: string[]) { this.can = this.on && Array.isArray(can) ? can : []; }

  private load(): Promise<boolean> { const c = G.snd.ctx; if (!c?.audioWorklet) return Promise.resolve(false); return this.ready ??= c.audioWorklet.addModule('voice-worklet.js').then(() => true, e => { console.warn('voice', e); this.ready = undefined; return false; }); }
  private async ask() {
    if (this.mic === 'asking') return; if (!navigator.mediaDevices?.getUserMedia) { this.mic = 'none'; G.ui.toast('Voice needs a secure page (https) and a browser with microphone support.', 'warn'); return; } this.mic = 'asking';
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }), t = s.getAudioTracks()[0], c = G.snd.ctx; if (!this.on || !c) { s.getTracks().forEach(q => q.stop()); this.mic = 'off'; return; }
      t.enabled = false; t.onended = () => { this.stop(); this.mic = 'off'; G.ui.toast('The microphone was unplugged or taken by another app.', 'warn'); }; this.stream = s; const src = c.createMediaStreamSource(s), low = c.createBiquadFilter(), node = new AudioWorkletNode(c, 'near-mic', { channelCount: 1, channelCountMode: 'explicit' }), sink = c.createGain(); low.frequency.value = 7000; sink.gain.value = 0; node.port.onmessage = e => this.piece(e.data as Float32Array); src.connect(low).connect(node).connect(sink).connect(c.destination); this.rec = [src, low, node, sink];
      this.mic = 'on'; this.hush = false; const k = G.input.label('mic'); G.ui.toast(G.set.mic === 'open' ? `Your mic is on. ${k} mutes it.` : `Voice is on. Hold ${k} to talk to people near you.`);
    } catch (e) { const n = (e as DOMException).name; this.mic = n === 'NotFoundError' ? 'none' : 'denied'; if (this.on) G.ui.toast(this.mic === 'none' ? 'No microphone found. You can still hear people near you.' : 'The browser blocked the microphone. You can still hear people near you. To talk, allow it from the icon beside the address and press the key again.', 'warn'); }
  }
  private stop() { this.stream?.getTracks().forEach(t => { t.onended = null; t.stop(); }); this.stream = undefined; for (const n of this.rec) { if (n instanceof AudioWorkletNode) n.port.onmessage = null; n.disconnect(); } this.rec = []; this.cut(); }
  private cut() { this.talking = false; this.level = 0; this.hang = 0; this.prev = undefined; }
  /** 60 ms from the microphone. Only sent while the player wants to be heard and is making a sound; the piece before the first one goes along so no word loses its start. */
  private piece(a: Float32Array) {
    if (!this.live) { this.cut(); return; } let e = 0; for (const v of a) e += v * v; const r = Math.sqrt(e / a.length); this.level = Math.max(r, this.level * .6); this.hang = r > .008 ? .36 : this.hang - PIECE; const was = this.talking; this.talking = this.hang > 0;
    if (this.talking && this.can.length) { if (!was) { this.code = { p: 0, i: 0 }; if (this.prev) this.send(this.prev); } this.send(a); } this.prev = a;
  }
  private send(a: Float32Array) { G.net.emit('vc', encode(a, this.code)); }

  /** A packet from the server: the speaker's seat number, then the sound. */
  recv(b: ArrayBuffer) {
    if (!this.on) return; const u = new Uint8Array(b), m = [...G.net.members.values()].find(q => q.slot === u[0]); if (!m || G.others.muted.has(m.pid) || G.others.blocked.has(m.pid)) return; const s = decode(u.subarray(1)), p = s && this.ear(m.pid); if (!s || !p) return; p.at = performance.now(); p.node.port.postMessage(s, [s.buffer]);
  }
  /** Player, filter, volume and left-right position for one voice. */
  private ear(pid: string): Ear | null { const old = this.ears.get(pid), c = G.snd.ctx; if (old) return old; if (!c || !G.snd.voiceOut) return null; const node = new AudioWorkletNode(c, 'near-ear', { numberOfInputs: 0, outputChannelCount: [1] }), low = c.createBiquadFilter(), gain = c.createGain(), pan = c.createStereoPanner(); low.frequency.value = 18000; gain.gain.value = 0; node.connect(low).connect(gain).connect(pan).connect(G.snd.voiceOut); const p = { node, low, gain, pan, at: 0, vol: 0 }; this.ears.set(pid, p); return p; }
  gone(pid: string) { const p = this.ears.get(pid); if (!p) return; p.node.port.postMessage(0); for (const n of [p.node, p.low, p.gain, p.pan]) n.disconnect(); this.ears.delete(pid); }
  update(_dt: number) {
    const t = this.stream?.getAudioTracks()[0], live = this.live; if (t && t.enabled !== live) t.enabled = live; if (!live && this.talking) this.cut();
    const c = G.snd.ctx; if (!c) return; const P = G.player.p, cy = G.player.cy, now = c.currentTime;
    for (const [pid, p] of this.ears) {
      if (performance.now() - p.at > 15000) { this.gone(pid); continue; } const o = G.others.map.get(pid); let v = 0, pan = 0;
      if (o?.s && !G.others.muted.has(pid)) { const dx = o.x - P.x, dz = o.z - P.z, l = Math.hypot(dx, dz, (o.y - P.y) * 1.5); v = loud(l) * (o.hid ? .5 : 1); pan = (dx * Math.cos(cy) - dz * Math.sin(cy)) / Math.max(l, 1) * .75 * Math.min(1, l / 2.5); }
      p.vol = v; p.gain.gain.setTargetAtTime(v * G.set.voice * 1.5, now, .07); p.pan.pan.setTargetAtTime(clamp(pan, -1, 1), now, .07); p.low.frequency.setTargetAtTime(o?.hid ? 1100 : 18000, now, .1);
    }
  }
}
