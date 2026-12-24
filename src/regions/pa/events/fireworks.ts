/** The Fourth of July over the harbor: a barge off City Pier and a sixteen minute show at 10 PM. On any other day the last four minutes play for whoever asks, once they are at the pier. The show is a list worked out from the year, and every shell is drawn from the time alone,
 *  so all players see the same one, whenever they arrive. Stars and their reflections are points moved by the graphics card. Sound arrives late, at the speed of sound. */
import * as THREE from 'three';
import { G, clamp } from '../../../core/ctx';
import { Kit, KM } from '../../../world/kit';
import { Rng } from '../../../world/types';
import { SHOW, when } from './calendar';
import { daily, eventMs, far, Folk, pay } from './common';
import type { Part } from './index';
import { showFor, visit, visiting } from './visit';

/** Where the barge lies: open water, clear of the ferry's way in and out. */
export const BARGE = { x: 420, z: -560 };
/** Where people gather to watch: the east edge of the pier plaza, with nothing in front of them. */
const PLAZA = { x: 181, z: -261 };
export const WATCH = [[177.5, -265.5], [179.3, -263.4], [181, -261.8], [182.9, -260.4], [184.1, -258.2], [184.9, -255.8]];
type Kind = 'peony' | 'mum' | 'willow' | 'ring' | 'crackle' | 'palm';
export interface Shell { /** Seconds into the show when it leaves the barge, and how long it climbs. */ t: number; up: number; k: Kind; x: number; y: number; z: number; r: number; life: number; a: string; b: string; seed: number }
const COLORS = ['#ff4133', '#fff4dc', '#4a78ff', '#ffc24a', '#57e08a', '#c26bff', '#ff8a3c', '#5fd8ff'], GOLD = '#ffb45a';
/** The shells of a year's show, in order. It builds, rests, and ends in a finale of a minute and a quarter. */
export function program(year: number): Shell[] {
  const R = new Rng(year * 31 + 7), L: Shell[] = []; let t = 2;
  while (t < SHOW) {
    const fin = t > SHOW - 75, k = R.pick(fin ? ['peony', 'mum', 'crackle', 'willow', 'peony'] : ['peony', 'peony', 'mum', 'willow', 'ring', 'crackle', 'palm']) as Kind, big = R.r(0, 1) ** 2, gold = k === 'willow' || k === 'palm', n = !fin && R.r(0, 1) < .16 ? 3 : 1, a = gold ? GOLD : R.pick(fin && R.r(0, 1) < .7 ? COLORS.slice(0, 3) : COLORS), b = gold ? '#ffe2a8' : R.r(0, 1) < .5 ? a : R.pick(COLORS), y = R.r(115, 175) + big * 60;
    for (let i = 0; i < n; i++) L.push({ t: t + i * .12, up: 1.7 + y / 180, k, x: BARGE.x + (n > 1 ? (i - 1) * 62 : R.r(-75, 75)), y: y + R.r(-6, 6), z: BARGE.z + R.r(-25, 25), r: (44 + big * 50) * (k === 'willow' ? 1.05 : 1), life: k === 'willow' ? 5.2 : k === 'palm' ? 3.8 : R.r(2.4, 3.2), a, b, seed: R.i(1e6) });
    t += fin ? R.r(.22, .55) : R.r(1.1, 2.6) + (Math.sin(t / 37) > .75 ? 1.5 : 0);
  }
  return L;
}
const STARS = 150, TAIL = 6, POOL = 30, WATER = .96;
/** One firework: every star has TAIL points along the way it came. mirror: the same, laid on the water where its reflection would be. */
function material(mirror: boolean, u: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: u,
    vertexShader: `attribute vec4 q;uniform vec3 o,L,a,b;uniform float T,up,R,life,drag,fall,tail,tw,flat_,few,px;varying vec4 c;
void main(){float lag=q.w,sd=q.z,ph=q.x,far_=0.,y=q.y*(1.-.97*flat_);vec3 d=vec3(cos(ph)*sqrt(1.-y*y),y,sin(ph)*sqrt(1.-y*y)),p;if(flat_>.5)d.yz=mat2(.62,.78,-.78,.62)*d.yz;float al,sz;
 if(T<0.){float k=clamp(1.+T/up-lag*.1-sd*.05,0.,1.);k=1.-(1.-k)*(1.-k);p=mix(L,o,k)+d*(.4+lag*1.6)*sd;al=step(sd,.12)*(1.-lag)*.5;sz=.8;c=vec4(1.,.72,.4,1.);}
 else{float t=max(0.,T-lag*tail),e=1.-exp(-drag*t);p=o+d*R*(.86+.14*sd)*e;p.y-=fall*(t-e/drag);float u=T/(life*(.75+.25*sd));al=(1.-lag)*(1.-smoothstep(.45,1.,u))*step(sd,few);al*=mix(1.,step(.45,fract(sin(floor(T*14.)+sd*91.)*43758.5)),tw*smoothstep(.3,.5,u));sz=mix(3.4,1.5,lag)*(1.+R*.006);vec3 h=mix(vec3(1.),mix(a,b,smoothstep(.25,.6,u)),min(1.,smoothstep(0.,.07,u)+.35*lag));c=vec4(h*(1.+2.5*exp(-T*7.)),1.);}
 ${mirror ? `p.y=2.*${WATER}-p.y;far_=distance(cameraPosition,p);float s=(cameraPosition.y-${WATER})/max(.01,cameraPosition.y-p.y);float j=fract(sin(sd*77.+lag*13.+floor(T*9.)*.37)*4375.5)-.5;s*=1.+j*.7;p=cameraPosition+(p-cameraPosition)*s;p.y=${WATER}+.12;p.x+=j*.6;al*=.2*step(0.,s)*step(${WATER},cameraPosition.y);` : ''}
 c.a=al;vec4 e4=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position=al<.004?vec4(2.,2.,2.,1.):e4;float w=sz*px/max(1.,${mirror ? 'far_*.62' : 'e4.w'});gl_PointSize=clamp(w,1.6,26.);c.a*=min(1.,w/1.2);}`,
    fragmentShader: 'varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-r),1.5);gl_FragColor=vec4(c.rgb*(1.+1.4*smoothstep(.5,0.,r)),a*c.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
  });
}
interface Slot { m: THREE.Points; r: THREE.Points; u: Record<string, THREE.IUniform>; s: Shell | null; popped: boolean }
class Fireworks implements Part {
  private L: Shell[] = []; private year = 0; private slots: Slot[] = []; private g?: THREE.Group; private i = 0; private last = -1; private flash = 0; private tint = new THREE.Color(); private hemi = new THREE.Color(); private pend = false; private seen = 0; private near = false;
  /** Seconds since the show someone asked for began; null before. */ private ran: number | null = null;
  /** A show is in the sky over the player. */ get showing() { return this.last >= 0 && this.near && far(BARGE.x, BARGE.z) < 1500; }
  private folk = new Folk(WATCH.map(([x, z], i) => ({ id: 'sky' + i, n: ['Marlys', 'Walt', 'Junie', 'Osmo', 'Petra', 'Dale'][i], x, z, yaw: Math.atan2(BARGE.x - x, BARGE.z - z) + (i % 3 - 1) * .1, anim: i % 3 ? 'Idle_Loop' : 'Idle_FoldArms_Loop' })));
  private build() {
    const n = STARS * TAIL, q = new Float32Array(n * 4), R = new Rng(5), geo = new THREE.BufferGeometry(); for (let i = 0; i < STARS; i++) { const y = 1 - 2 * (i + .5) / STARS, ph = i * 2.39996, s = R.r(0, 1); for (let k = 0; k < TAIL; k++) q.set([ph + s * .2, y, s, k / TAIL], (i * TAIL + k) * 4); }
    geo.setAttribute('q', new THREE.BufferAttribute(q, 4)); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const g = this.g = new THREE.Group();
    for (let i = 0; i < POOL; i++) { const u: Slot['u'] = { o: { value: new THREE.Vector3() }, L: { value: new THREE.Vector3() }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }; for (const k of ['T', 'up', 'R', 'life', 'drag', 'fall', 'tail', 'tw', 'flat_', 'few', 'px']) u[k] = { value: 0 }; const m = new THREE.Points(geo, material(false, u)), r = new THREE.Points(geo, material(true, u)); for (const p of [m, r]) { p.frustumCulled = false; p.visible = false; p.renderOrder = 12; g.add(p); } this.slots.push({ m, r, u, s: null, popped: false }); }
    const k = new Kit(); k.box(26, 1.7, 10, { p: [0, .3, 0], c: '#3f4a50', g: .9 }); k.box(26.4, .25, 10.4, { p: [0, 1.2, 0], c: '#8a8f8c', g: .9 }); for (let x = -10; x <= 6; x += 2) for (let z = -3; z <= 3; z += 1.5) k.cyl(.22, .22, 1.3, { p: [x, 1.9, z], c: '#d8d2c2', g: .8 }, 8); k.box(3.2, 2.4, 3, { p: [10.4, 2.5, 0], c: '#e6e3d8' }); k.box(3.24, .7, 2.2, { p: [10.4, 2.9, 0], c: '#ffd9a0', e: 2 }); for (const x of [-12.6, 12.6]) for (const z of [-4.8, 4.8]) k.sph(.16, { p: [x, 2.2, z], c: x < 0 ? '#ff4030' : '#ffe6b0', e: 5 }, 8);
    const b = new THREE.Mesh(k.geo(), KM); b.position.set(BARGE.x, G.world.meta.lake, BARGE.z); b.rotation.y = .5; g.add(b); G.scene.add(g);
    // the sky sets the light on the ground every frame, after this has run; a burst is added on top just before the picture is drawn
    const was = G.scene.onBeforeRender; G.scene.onBeforeRender = (...x) => { was.apply(G.scene, x); if (!this.pend) return; this.pend = false; const s = G.world.sky.hemi; this.hemi.copy(s.color); s.color.lerp(this.tint, Math.min(.85, this.flash)); s.intensity += this.flash * 1.5; };
  }
  update(dt: number, on: boolean) {
    if (this.hemi.r) { G.world.sky.hemi.color.copy(this.hemi); this.hemi.r = 0; }
    if (visiting() !== 'fourth') this.ran = null; const d = far(BARGE.x, BARGE.z), near = on && d < 3300; this.folk.set(on && far(PLAZA.x, PLAZA.z) < 120); if (near !== this.near) { this.near = near; if (near && !this.g) this.build(); if (this.g) this.g.visible = near; } if (!near) return;
    const ms = eventMs(); if (this.ran !== null) this.ran += dt; else if (visiting() === 'fourth' && far(PLAZA.x, PLAZA.z) < 260 && !G.game.scene) this.ran = 0;
    const T = showFor(ms, this.ran); if (T < 0 && this.ran) { this.ran = null; visit(null); G.ui.toast('That was the finale. Start it again any time from Events in the Today app.', 'note', 'Fireworks over the harbor'); G.ui.redial('today'); }
    if (T < 0) { if (this.last >= 0) { for (const s of this.slots) this.free(s); this.last = -1; } return; }
    const y = when('fourth', ms).y; if (y !== this.year) { this.year = y; this.L = program(y); }
    // arriving in the middle: skip what is over
    if (this.last < 0 || T < this.last || T - this.last > 5) { for (const s of this.slots) this.free(s); this.i = 0; while (this.i < this.L.length && this.L[this.i].t + this.L[this.i].up < T) this.i++; } this.last = T;
    while (this.i < this.L.length && this.L[this.i].t <= T) { const s = this.slots.find(q => !q.s); if (!s) break; this.fire(s, this.L[this.i++]); }
    this.flash *= Math.exp(-dt * 3.2); const px = G.r.domElement.height / (2 * Math.tan(G.cam.fov * Math.PI / 360));
    for (const q of this.slots) { const s = q.s; if (!s) continue; const t = T - s.t - s.up; q.u.T.value = t; q.u.px.value = px; if (t > s.life) { this.free(q); continue; } if (t >= 0 && !q.popped) { q.popped = true; this.flash = Math.min(.8, this.flash + clamp(s.r / 88, .3, .9) * clamp(900 / (300 + d), 0, 1)); this.tint.set(s.a); if (t < .5) this.boom(s); } }
    this.pend = this.flash > .01;
    // it pays to stay and watch
    if (d < 1300 && !G.game.scene && (this.seen += dt) > 120 && this.seen < 1e6) { this.seen = 1e6; if (daily('fourth')) G.ui.toast(`${when('fourth', ms).on ? 'Happy Fourth of July!' : 'The whole harbor lit up.'}${pay('fourth', 100, 60, 'Fourth of July')}`, '', 'Fireworks over the harbor'); }
  }
  private free(q: Slot) { q.s = null; q.m.visible = q.r.visible = false; }
  private fire(q: Slot, s: Shell) {
    const u = q.u; q.s = s; q.popped = false; q.m.visible = q.r.visible = true; (u.o.value as THREE.Vector3).set(s.x, s.y, s.z); (u.L.value as THREE.Vector3).set(BARGE.x + (s.x - BARGE.x) * .1, 3, BARGE.z); (u.a.value as THREE.Color).set(s.a); (u.b.value as THREE.Color).set(s.b);
    u.up.value = s.up; u.life.value = s.life; u.R.value = s.r; u.drag.value = s.k === 'willow' ? 1.5 : s.k === 'palm' ? 1.9 : 2.6; u.fall.value = s.k === 'willow' ? 9 : s.k === 'palm' ? 8 : 4; u.tail.value = s.k === 'willow' ? .9 : s.k === 'mum' || s.k === 'palm' ? .55 : .16; u.tw.value = s.k === 'crackle' ? 1 : 0; u.flat_.value = s.k === 'ring' ? 1 : 0; u.few.value = s.k === 'palm' ? .22 : 1;
  }
  private boom(s: Shell) { const c = G.cam.position, d = Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z), v = 2.2 / (1 + d / 260); G.snd.event('roy_firework', v, s.r > 74 ? .72 : .95, d / 343); if (s.r > 66) G.snd.event('rage_boom', v * .35, 1.2, d / 343); }
}
export const fireworks = new Fireworks();
