/** What a scooter leaves behind here: spray off the back wheel, and a curtain of northern lights. In place of the original's sparks and rainbow (src/vehicles/trail.ts), and called the same way. */
import * as THREE from 'three';
import { G } from '../core/ctx';
import { U } from '../world/materials';

const DROPS = 1800, SEG = 40, LIFE = 1.7, TALL = 1.05;
interface Curtain { mesh: THREE.Mesh; pts: { x: number; y: number; z: number; t: number }[]; live: boolean; run: number }
class Wake {
  private g = new THREE.BufferGeometry(); private p = new Float32Array(DROPS * 3); private v = new Float32Array(DROPS * 4); private b = new Float32Array(DROPS).fill(-99); private next = 0; private dirty = false; private u = { uT: { value: 0 }, uNight: U.uNight }; private all = new Map<string, Curtain>(); private m!: THREE.ShaderMaterial;
  init() {
    const A = (n: string, a: Float32Array, s: number) => this.g.setAttribute(n, new THREE.BufferAttribute(a, s).setUsage(THREE.DynamicDrawUsage)); A('position', this.p, 3); A('vel', this.v, 4); A('born', this.b, 1);
    // drops fly up and back, fall, and flatten into a small ring where they land. One in four is mist: large, faint and slow
    const drops = new THREE.Points(this.g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 vel;attribute float born;uniform float uT;varying float k,land,mist;void main(){float a=uT-born;mist=step(.75,vel.w);float l=mix(.75,1.1,mist);k=a<0.||a>l?0.:1.-a/l;vec3 p=position+vel.xyz*mix(a,(1.-exp(-a*2.2))/2.2,mist);p.y-=mix(4.9,.5,mist)*a*a;land=mist<.5&&p.y<position.y-.03?1.:0.;p.y=max(p.y,position.y-.03);vec4 v=modelViewMatrix*vec4(p,1.);float s=mix(mix(26.,46.,land),150.+260.*a,mist)*(.7+vel.w*.5);gl_PointSize=clamp(s/max(.1,-v.z),1.5,90.);gl_Position=k>0.?projectionMatrix*v:vec4(2.,2.,2.,1.);}',
      fragmentShader: 'uniform float uNight;varying float k,land,mist;void main(){vec2 q=(gl_PointCoord-.5)*2.;if(land>.5)q.y*=2.4;float r=length(q);if(r>1.)discard;float a=mist>.5?pow(1.-r,1.6)*.16*k:land>.5?smoothstep(.45,.75,r)*(1.-smoothstep(.8,1.,r))*k*.8:(.55+.45*smoothstep(.2,.9,r))*min(1.,k*2.5);vec3 c=mix(vec3(.72,.86,.92),vec3(1.),smoothstep(.5,0.,length(q-vec2(-.3,-.35))));gl_FragColor=vec4(c*mix(1.,.32,uNight),a);}' }));
    drops.frustumCulled = false; drops.renderOrder = 3; G.scene.add(drops);
    this.m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute vec3 at;varying vec3 q;void main(){q=at;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float uT,uNight;varying vec3 q;float h(float n){return fract(sin(n*127.1)*43758.5);}float ns(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}void main(){float y=q.y,ray=.35+.65*ns(q.x*5.+uT*.7)*ns(q.x*13.-uT*1.3)+.25*ns(q.x*1.7+uT*.4),top=.45+.55*ns(q.x*2.3-uT*.5);float a=smoothstep(0.,.07,y)*(1.-smoothstep(top*.35,top,y))*ray*q.z;vec3 c=mix(vec3(.12,.95,.55),vec3(.1,.75,.85),smoothstep(.15,.4,y));c=mix(c,vec3(.62,.28,.95),smoothstep(.35,.8,y));gl_FragColor=vec4(c*mix(1.25,1.7,uNight),min(1.,a*mix(1.25,.95,uNight)));}' });
  }
  /** n drops from x, y, z, thrown back along yaw. */
  sparks(x: number, y: number, z: number, yaw: number, n: number, v = 3) {
    for (let i = 0; i < n * 4; i++) { const k = this.next, w = Math.random(), slow = w > .75 ? .45 : 1; this.next = (k + 1) % DROPS; const s = (Math.random() - .5) * v * .9 * slow, b = -v * (.35 + Math.random() * .75) * slow, up = (1.1 + Math.random() * v * .95) * slow; this.p.set([x, y, z], k * 3); this.v.set([Math.sin(yaw) * b + Math.cos(yaw) * s, up, Math.cos(yaw) * b - Math.sin(yaw) * s, w], k * 4); this.b[k] = G.t; } this.dirty = true;
  }
  /** Adds to a rider's curtain. Call every frame while it should grow. */
  ribbon(who: string, x: number, y: number, z: number, _yaw: number) {
    let r = this.all.get(who); if (!r) {
      const g = new THREE.BufferGeometry(), ix: number[] = []; for (let i = 0; i < SEG - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); for (const n of ['position', 'at']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(SEG * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix);
      r = { mesh: new THREE.Mesh(g, this.m), pts: [], live: true, run: 0 }; r.mesh.frustumCulled = false; r.mesh.renderOrder = 3; G.scene.add(r.mesh); this.all.set(who, r);
    }
    r.live = true; const l = r.pts[0], d = l ? Math.hypot(x - l.x, y - l.y, z - l.z) : 9; if (l && d > 6) r.pts.length = 0; if (!l || d > .3) { r.pts.unshift({ x, y, z, t: G.t }); r.run++; if (r.pts.length > SEG) r.pts.pop(); }
  }
  stop(who: string) { const r = this.all.get(who); if (r) r.live = false; }
  update() {
    this.u.uT.value = G.t; if (this.dirty) { this.dirty = false; for (const n of ['position', 'vel', 'born']) (this.g.attributes[n] as THREE.BufferAttribute).needsUpdate = true; }
    for (const [k, r] of this.all) {
      while (r.pts.length && G.t - r.pts.at(-1)!.t > LIFE) r.pts.pop(); if (r.pts.length < 2) { r.mesh.visible = false; if (!r.live) { r.mesh.removeFromParent(); r.mesh.geometry.dispose(); this.all.delete(k); } continue; } r.mesh.visible = true;
      const a = r.mesh.geometry.attributes.position as THREE.BufferAttribute, b = r.mesh.geometry.attributes.at as THREE.BufferAttribute, n = r.pts.length;
      for (let i = 0; i < SEG; i++) { // it leans and folds more the older it gets, and rises as it fades
        const q = r.pts[Math.min(i, n - 1)], f = r.pts[Math.max(0, Math.min(i, n - 1) - 1)], e = r.pts[Math.min(i + 1, n - 1)], dx = f.x - e.x, dz = f.z - e.z, L = Math.hypot(dx, dz) || 1, age = Math.min(1, (G.t - q.t) / LIFE), id = (r.run - i) * .3, w = Math.sin(id * 1.9 + G.t * 1.6) * .24 * age, lean = w + Math.sin(id * 1.1 - G.t * 1.1) * .3 * age, h = TALL * (.45 + .55 * Math.min(1, i / 5)) * (1 + age * .35), sx = dz / L, sz = -dx / L, on = (1 - age) * Math.min(1, i / 2) * (1 - Math.max(0, i - n + 4) / 4);
        a.setXYZ(i * 2, q.x + sx * w, q.y + .03 + age * .12, q.z + sz * w); a.setXYZ(i * 2 + 1, q.x + sx * lean, q.y + h, q.z + sz * lean); b.setXYZ(i * 2, id, 0, Math.max(0, on)); b.setXYZ(i * 2 + 1, id, 1, Math.max(0, on));
      } a.needsUpdate = b.needsUpdate = true;
    }
  }
}
export const wake = new Wake();
