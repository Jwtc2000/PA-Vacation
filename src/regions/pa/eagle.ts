/** A bald eagle that soars over wherever the player is in Port Angeles: wide circles on still wings, a few slow beats now and then, by day and out of
 * heavy rain. Scenery only: it is local to each screen and nothing can touch it. The model is made by tools/pa/make_wildlife.mjs. */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { REGION } from '../../core/region';
import { gltf } from '../../core/assets';

/** How far from the player the circle's middle is put, and how far away it may get before the eagle finds a new one. */
const NEAR = 45, FAR = 110, LOST = 260;
class Eagle {
  private root?: THREE.Group; private asked = false; private flap = { value: 0 }; private c = new THREE.Vector3(); private a = 0; private r = 40; private t = 0; private beat = 6; private y = 0; private dir = 1;
  private async load() {
    const m = (await gltf.loadAsync('assets/models/pa/eagle.glb')).scene, g = new THREE.Group(); g.rotation.order = 'YXZ'; g.visible = false;
    m.traverse(o => { const q = o as THREE.Mesh; if (!q.isMesh) return; q.frustumCulled = false; // the wings bend upwards from the shoulder, more towards the tips; x is the way along the wing in the model's own units
      const mat = q.material as THREE.MeshStandardMaterial, half = q.geometry.boundingBox ?? (q.geometry.computeBoundingBox(), q.geometry.boundingBox!), w = half.max.x; mat.onBeforeCompile = s => { s.uniforms.uFlap = this.flap; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uFlap;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{float k=max(0.,abs(transformed.x)/${w.toFixed(4)}-.12);transformed.y+=uFlap*k*k*${w.toFixed(4)};transformed.x*=1.-abs(uFlap)*k*.18;}`); }; });
    g.add(m); G.scene.add(g); this.root = g;
  }
  /** Where it is, for the Field Guide's camera. */
  here() { const o = this.root; return o?.visible ? [{ x: o.position.x, y: o.position.y, z: o.position.z }] : []; }
  /** Where it is, while it is out. */ get at() { return this.root?.visible ? this.root.position : null; }
  /** A new circle near a point. */
  private roost(x: number, z: number) { const a = Math.random() * 6.283, d = NEAR + Math.random() * (FAR - NEAR); this.r = 28 + Math.random() * 26; this.dir = Math.random() < .5 ? 1 : -1; this.c.set(x + Math.sin(a) * d, 0, z + Math.cos(a) * d); this.y = G.world.T.at(this.c.x, this.c.z) + 45; }
  update(dt: number) {
    if (REGION.id !== 'pa' || !G.playing) return; if (!this.asked) { this.asked = true; void this.load().catch(e => console.warn('eagle', e)); } const o = this.root; if (!o) return;
    const h = G.s.hour, P = G.player.p, out = h > 6.5 && h < 19.5 && G.world.sky.cur.rain < .6; if (!out) { o.visible = false; return; }
    if (!o.visible || Math.hypot(this.c.x - P.x, this.c.z - P.z) > LOST) { this.roost(P.x, P.z); o.visible = true; }
    this.t += dt; const v = 11, w = v / this.r * this.dir; this.a += w * dt; const x = this.c.x + Math.sin(this.a) * this.r, z = this.c.z + Math.cos(this.a) * this.r, want = Math.max(0, G.world.T.at(x, z)) + 30 + Math.sin(this.t * .11) * 8; this.y += (want - this.y) * (1 - Math.exp(-.5 * dt));
    this.beat -= dt; if (this.beat < -2.4) this.beat = 5 + Math.random() * 9; const on = this.beat < 0 ? Math.sin(Math.min(1, -this.beat / 2.4) * Math.PI) : 0; this.flap.value = .1 + Math.sin(this.beat * 9) * .42 * on;
    o.position.set(x, this.y + Math.sin(this.beat * 9 + 1.6) * -.08 * on, z); o.rotation.set(Math.sin(this.t * .5) * .03, this.a + Math.PI / 2 * this.dir, -.42 * this.dir + Math.sin(this.t * .7) * .06);
  }
}
export const eagle = new Eagle();
