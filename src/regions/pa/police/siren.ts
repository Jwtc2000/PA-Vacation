/** Lights and siren of a patrol car. The siren is made here, two falling and rising tones; the lights change twice a second, slow enough for people who can't have things flash. */
import * as THREE from 'three';
import { G, clamp } from '../../../core/ctx';

const BOX = new THREE.BoxGeometry(.52, .13, .26), BAR = new THREE.BoxGeometry(1.16, .05, .3), DARK = new THREE.MeshStandardMaterial({ color: '#15181d', roughness: .5 });
let halo: THREE.Texture | undefined;
const glow = () => { if (halo) return halo; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.25, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return halo = new THREE.CanvasTexture(c); };
export class Lights {
  g = new THREE.Group(); private m: { m: THREE.MeshBasicMaterial; s: THREE.Sprite; on: THREE.Color }[] = [];
  constructor(y: number) {
    this.g.position.set(0, y, -.1); this.g.add(new THREE.Mesh(BAR, DARK)); for (const [x, c] of [[-.3, '#ff2a2a'], [.3, '#2f62ff']] as const) { const m = new THREE.MeshBasicMaterial({ color: c }), b = new THREE.Mesh(BOX, m), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); b.position.set(x, .07, 0); s.position.set(x, .15, 0); s.scale.setScalar(2.2); this.g.add(b, s); this.m.push({ m, s, on: new THREE.Color(c) }); }
  }
  set(on: boolean) { const k = Math.floor(G.t * 2) % 2; this.m.forEach((q, i) => { const lit = on && k === i; q.s.visible = lit; q.m.color.copy(q.on).multiplyScalar(lit ? 1 : .18); }); }
  free() { this.g.removeFromParent(); for (const q of this.m) { q.m.dispose(); q.s.material.dispose(); } }
}

/** One siren for all of them: the nearest car's. */
class Siren {
  private on?: { o: OscillatorNode; l: OscillatorNode; g: GainNode; p: StereoPannerNode }; private rest = 0;
  /** Heard from x, z; without a place it dies down. Call every frame. */
  at(x?: number, z = 0) {
    const c = G.snd.ctx, out = G.snd.voiceOut; if (!c || !out) return; const t = c.currentTime; if (x === undefined) { if (!this.on) return; this.on.g.gain.setTargetAtTime(0, t, .25); if (!this.rest) this.rest = t + 2; else if (t > this.rest) { this.on.o.stop(); this.on.l.stop(); this.on.p.disconnect(); this.on = undefined; this.rest = 0; } return; }
    this.rest = 0; if (!this.on) { const o = c.createOscillator(), l = c.createOscillator(), d = c.createGain(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); o.type = 'triangle'; o.frequency.value = 880; l.type = 'sine'; l.frequency.value = .28; d.gain.value = 330; f.type = 'lowpass'; f.frequency.value = 1900; g.gain.value = 0; l.connect(d); d.connect(o.frequency); o.connect(f); f.connect(g); g.connect(p); p.connect(out); o.start(); l.start(); this.on = { o, l, g, p }; }
    const P = G.player.p, D = Math.hypot(x - P.x, z - P.z), e = G.cam.matrixWorld.elements, side = ((x - P.x) * e[0] + (z - P.z) * e[2]) / (D || 1); this.on.g.gain.setTargetAtTime(.075 * G.set.sfx ** 2 * clamp(1 - D / 240, 0, 1) ** 1.5 * (G.veh.cur?.kind === 'car' ? .7 : 1), t, .15); this.on.p.pan.setTargetAtTime(clamp(side, -1, 1) * .6, t, .1);
  }
}
export const siren = new Siren();
