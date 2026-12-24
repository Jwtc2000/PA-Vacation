/** The town's Christmas tree, all of December, on the grass at First and Laurel below the big stairs, by the Conrad Dyar Memorial Fountain. That is where the real one stands: a
 *  Douglas fir of 30 to 40 feet with thousands of lights and a topper, given by someone in town each year (Peninsula Daily News, 2016, 2019 and 2024). The colors of its lights and
 *  the star are our guess. It stands at every hour, lights up at dusk, and is only something to look at. */
import * as THREE from 'three';
import { G } from '../../core/ctx';
import { Kit, KM } from '../../world/kit';
import { U } from '../../world/materials';
import { hash } from '../../world/types';
import { CG, grp } from '../../world/world';
import { eventMs } from './events/common';
import type { Thing } from './town';
import { localClock } from './transit';

/** Where it stands, how tall it is and how far its lowest boughs reach, in metres. */
export const TREE = { x: -213.4, z: -65.2, h: 11.5, r: 2.8 };
/** The whole month, on the clock in Port Angeles. */
export const december = (ms: number) => localClock(ms, 'America/Los_Angeles').ymd.slice(4, 6) === '12';

const COLORS = ['#ffd9a0', '#ff3b2a', '#ffd9a0', '#2fd15a', '#ffd9a0', '#3f7dff', '#ffd9a0', '#ffb01f'], BALLS = ['#c3202c', '#d9a62e', '#c9d0d6', '#1f6b3f'], TOP = TREE.h * .985;
export interface Bulb { x: number; y: number; z: number; c: string }
/** How far out the boughs end at a height, as conifers.ts shapes a fir. */
export const reach = (y: number) => { const t = Math.min(1, Math.max(0, (y / TREE.h - .13) / .825)); return TREE.r * Math.pow(1 - t, .8) * (.82 + .16 * t) /* the low boughs hang, and end nearer */ + .05; };
/** Bulbs on one string wound around the tree from the lowest boughs to the top, a hand's width apart, hanging a little between boughs. From the foot of the trunk. */
export function string(): Bulb[] {
  const L: Bulb[] = [], y0 = TREE.h * .11, y1 = TREE.h * .95, turns = 19; let a = 0; for (let i = 0; a < turns * Math.PI * 2 && i < 3000; i++) { const y = y0 + (y1 - y0) * a / (turns * Math.PI * 2), r = reach(y) * (.86 + .2 * hash(i, 3)); L.push({ x: Math.sin(a) * r, y: y + Math.sin(a * 5.3) * .07 + (hash(i, 9) - .5) * .16, z: Math.cos(a) * r, c: COLORS[i % COLORS.length] }); a += .2 / Math.max(.25, reach(y)); } return L;
}

class Yule implements Thing {
  private g?: THREE.Group; private u = { night: U.uNight, t: U.uTime, px: { value: 500 }, fog: { value: 0 } }; private body?: ReturnType<typeof G.phys.createCollider>; private t = 0; private on = false;
  update(dt: number) {
    if ((this.t -= dt) < 0) { this.t = .5; const p = G.player.p; this.on = december(eventMs()) && Math.hypot(p.x - TREE.x, p.z - TREE.z) < 1500; if (this.on && !this.g) this.build(); if (this.g) this.g.visible = this.on; this.solid(this.on); }
    if (this.on) { this.u.px.value = G.r.domElement.height / (2 * Math.tan(G.cam.fov * Math.PI / 360)); this.u.fog.value = (G.scene.fog as THREE.FogExp2 | null)?.density ?? 0; }
  }
  private solid(on: boolean) { if (on === !!this.body) return; if (!on) { G.phys.removeCollider(this.body!, false); this.body = undefined; return; } this.body = G.phys.createCollider(G.R.ColliderDesc.cylinder(TREE.h / 2, .5).setTranslation(TREE.x, G.world.T.at(TREE.x, TREE.z) + TREE.h / 2, TREE.z).setCollisionGroups(grp(CG.PROP, 0xffff))); }
  private build() {
    const T = G.world.T, y = T.at(TREE.x, TREE.z), g = this.g = new THREE.Group(), S = string(), k = new Kit(); g.position.set(TREE.x, y - .05, TREE.z);
    // woods open up between the camera and the player (conifers.ts), which here would leave the lights hanging in the air: only boughs right in front of the camera go
    const fir = G.world.trees.copy({ it: new Float32Array([0, 0, 0, TREE.h, 1, TREE.r, 0]), i: 0, h: TREE.h }).o; for (const q of fir.children as THREE.Mesh[]) { const was = q.material as THREE.Material, own = was.clone(); own.onBeforeCompile = (s, r) => { was.onBeforeCompile(s, r); s.uniforms.uClear = { value: 1 }; }; own.customProgramCacheKey = () => was.customProgramCacheKey(); q.material = own; } g.add(fir);
    for (const b of S) k.add(new THREE.OctahedronGeometry(.032), { p: [b.x, b.y, b.z], c: b.c, g: .3, e: 3 });
    for (let i = 0; i < 84; i++) { const u = (i + .5) / 84, h = TREE.h * (.13 + .74 * (1 - Math.sqrt(1 - u))), a = i * 2.39996, r = reach(h) * .98; k.sph(.11 - .04 * u, { p: [Math.sin(a) * r, h - .1, Math.cos(a) * r], c: BALLS[i % 4], g: .22, m: i % 4 === 3 ? .1 : .6 }, 10); }
    const star: [number, number][] = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .2 : .5; star.push([Math.sin(a) * r, Math.cos(a) * r]); } for (const r of [0, Math.PI / 2]) k.ext(star, .08, { p: r ? [-.04, TOP + .35, 0] : [0, TOP + .35, -.04], r: [0, r, 0], c: '#ffd45e', g: .3, m: .4, e: 2.2 });
    const m = new THREE.Mesh(k.geo(), KM); m.castShadow = true; g.add(m); this.glow(g, S); this.pool(g, y); G.scene.add(g);
  }
  /** Soft light around every bulb and the star, drawn as points. */
  private glow(g: THREE.Group, S: Bulb[]) {
    const n = S.length + 1, p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n * 2), C = new THREE.Color(); [...S, { x: 0, y: TOP + .35, z: 0, c: '#ffd98a' }].forEach((b, i) => { const out = i < S.length ? 1.04 : 1; p.set([b.x * out, b.y, b.z * out], i * 3); C.set(b.c); c.set([C.r, C.g, C.b], i * 3); s.set([i < S.length ? .42 : 3.4, hash(i, 5)], i * 2); });
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('c', new THREE.BufferAttribute(c, 3)); o.setAttribute('s', new THREE.BufferAttribute(s, 2));
    const m = new THREE.Points(o, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec3 c;attribute vec2 s;uniform float night,t,px,fog;varying vec4 v;void main(){vec4 e=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*e;float w=s.x*px/max(.1,-e.z),d=length(e.xyz)*fog;gl_PointSize=clamp(w,2.,220.);v=vec4(c,(.12+.88*night)*min(1.,w*w/4.)*(.82+.18*sin(t*(1.+s.y*2.)+s.y*40.))*exp(-d*d));}',
      fragmentShader: 'varying vec4 v;void main(){float r=min(1.,length(gl_PointCoord-.5)*2.),a=pow(1.-r,2.6)*.55+smoothstep(.2,.05,r)*.9;gl_FragColor=vec4(v.rgb,a*v.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    })); m.frustumCulled = false; m.renderOrder = 11; g.add(m);
  }
  /** Its light on the grass around it, lying on the ground. */
  private pool(g: THREE.Group, y0: number) {
    const N = 20, M = 48, R = 9, p: number[] = [], a: number[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const r = R * i / N, q = j / M * Math.PI * 2, x = Math.sin(q) * r, z = Math.cos(q) * r; p.push(x, G.world.T.at(TREE.x + x, TREE.z + z) - y0 + .22, z); a.push((1 - i / N) ** 1.6); if (i < N && j < M) { const o = i * (M + 1) + j; ix.push(o, o + M + 1, o + 1, o + 1, o + M + 1, o + M + 2); } }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('a', new THREE.Float32BufferAttribute(a, 1)); o.setIndex(ix);
    const m = new THREE.Mesh(o, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: 'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float night;varying float v;void main(){gl_FragColor=vec4(vec3(1.,.66,.34),v*night*.16);\n#include <colorspace_fragment>\n}' })); m.renderOrder = 2; g.add(m);
  }
}
export const yule = new Yule();
