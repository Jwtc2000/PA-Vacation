/** Creeks: a ribbon of running water along each open stretch in the region's streams.json (made by tools/carve_water.py, which also cuts their beds). */
import * as THREE from 'three';
import { U } from './materials';

/** One stretch: name, rough width in metres, and x, water height, z along the middle, going downstream. */
export interface Stream { n: string; w: number; p: number[] }

/** The ribbon of one stretch: positions, and (metres downstream, -1 to 1 across, fall in metres per metre) for the shader. */
export function ribbon(s: Stream) {
  const n = s.p.length / 3, pos = new Float32Array(n * 6), q = new Float32Array(n * 6), ix: number[] = [], h = s.w / 2 + .7; let run = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, k = i * 3, dx = s.p[b] - s.p[a], dz = s.p[b + 2] - s.p[a + 2], l = Math.hypot(dx, dz) || 1, fall = Math.max(0, s.p[a + 1] - s.p[b + 1]) / l;
    if (i) run += Math.hypot(s.p[k] - s.p[k - 3], s.p[k + 2] - s.p[k - 1]);
    pos.set([s.p[k] + dz / l * h, s.p[k + 1], s.p[k + 2] - dx / l * h, s.p[k] - dz / l * h, s.p[k + 1], s.p[k + 2] + dx / l * h], i * 6); q.set([run, -1, fall, run, 1, fall], i * 6);
    if (i) { const o = i * 2; ix.push(o - 2, o - 1, o, o - 1, o + 1, o); }
  }
  return { pos, q, ix };
}

/** Meshes for all of them, lit by the same sun, sky and night as the sea (`sea` is its material). */
export function streams(list: Stream[], sea: THREE.ShaderMaterial): THREE.Group {
  const u = sea.uniforms, g = new THREE.Group(), m = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: U.uTime, night: U.uNight, sun: u.sun, sk: u.sk, view: u.view },
    // Ground past the nearest chunks is drawn from points 8 m apart, which miss the bed, so the water is lifted a little there.
    vertexShader: 'attribute vec3 q;varying vec3 w,f;\n#include <fog_pars_vertex>\nvoid main(){vec4 p=modelMatrix*vec4(position,1.);p.y+=smoothstep(90.,260.,distance(p.xz,cameraPosition.xz))*.6;w=p.xyz;f=q;vec4 mvPosition=viewMatrix*p;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `varying vec3 w,f;uniform float t,night,view;uniform vec3 sun,sk;\n#include <fog_pars_fragment>\nfloat h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float H(vec2 p){return n(p*vec2(.9,2.2))*.6+n(p*vec2(2.3,4.1)+7.)*.3;}
void main(){float d=distance(w,cameraPosition);if(d>view)discard;float quick=smoothstep(.01,.09,f.z);vec2 p=vec2(f.x-t*(.9+quick*1.1),f.y*2.4),e=vec2(.12,0.);float a=H(p),k=(.25+.35*quick)/(1.+d*.03);vec3 N=normalize(vec3((a-H(p+e))*k/e.x,1.,(a-H(p+e.yx))*k/e.x)),V=normalize(cameraPosition-w);float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N);
vec3 c=mix(vec3(.016,.036,.03)*(1.-night*.85),sk*vec3(.88,1.,1.1)*(.72+.45*max(R.y,0.)),F);c+=vec3(1.,.85,.6)*pow(max(dot(R,sun),0.),260.)*1.6*(1.-night);
float foam=smoothstep(.7-.1*quick,.92,n(p*vec2(1.3,2.6)+3.)*.7+n(p*vec2(5.,7.))*.35)*quick;c=mix(c,sk*1.1+.04*(1.-night),foam*.5);gl_FragColor=vec4(c,mix(.66,.92,max(F,foam)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}`
  });
  for (const s of list) {
    const { pos, q, ix } = ribbon(s), b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(pos, 3)); b.setAttribute('q', new THREE.BufferAttribute(q, 3)); b.setIndex(ix); b.computeBoundingSphere();
    const o = new THREE.Mesh(b, m); o.matrixAutoUpdate = false; g.add(o);
  }
  return g;
}
