/** Trees past the view distance: the woods and the tall single trees that stand on the skyline above the roofs of Port Angeles. Flat shapes that turn to the camera, cut out in the shader, one batch per
 *  district. tools/pa/far_woods.py says where they are. */
import * as THREE from 'three';
import { ARRIVE, GROWN } from './treeline';
import { season } from './seasons';
import { softEdge } from './treefade';

/** x and z in metres, height, kind: 0 fir, 1 broadleaf, 2 row of firs, 3 mixed row. */
export function readWoods(b: ArrayBuffer) { const v = new DataView(b), n = b.byteLength / 6, o = new Float32Array(n * 4); for (let i = 0; i < n; i++) o.set([v.getInt16(i * 6, true) / 4, v.getInt16(i * 6 + 2, true) / 4, v.getUint8(i * 6 + 4) / 3, v.getUint8(i * 6 + 5)], i * 4); return o; }
const LEAF = { winter: 'vec3(.105,.085,.072)', spring: 'vec3(.085,.12,.045)', summer: 'vec3(.040,.066,.022)', autumn: 'vec3(.15,.095,.03)' };
/** What multiplies those so that a broad-leaved tree matches its picture nearby. */
const NEAR = { winter: 'vec3(.58,.51,.45)', spring: 'vec3(1.5,1.4,1.)', summer: 'vec3(1.75,1.7,1.)', autumn: 'vec3(.85,1.15,.6)' };

/** Meshes for the far scene. haze and curve are far.ts's own GLSL; noise has n(vec2). */
export function farWoods(b: ArrayBuffer, at: (x: number, z: number) => number, uniforms: Record<string, THREE.IUniform>, glsl: { haze: string; noise: string; curve: string }, more: number[] = []) {
  const own = readWoods(b), T = new Float32Array(own.length + more.length), cells = new Map<string, number[]>(), when = season() ?? 'summer', bare = when === 'winter' ? '1.' : '0.'; T.set(own); T.set(more, own.length);
  for (let i = 0; i < T.length; i += 4) { const k = Math.floor(T[i] / 1100) + '_' + Math.floor(T[i + 1] / 1100); (cells.get(k) ?? cells.set(k, []).get(k)!).push(i); }
  const mat = new THREE.ShaderMaterial({ uniforms: Object.assign(uniforms, ARRIVE), vertexShader: `${GROWN}attribute vec4 iT;attribute float iK;varying vec3 w;varying vec2 q;varying vec3 s;varying float up;${glsl.curve}
void main(){float d=distance(iT.xz,cameraPosition.xz),row=step(1.5,iK),r=fract(iT.x*.371+iT.z*.193);vec2 a=normalize(cameraPosition.xz-iT.xz);up=grownFar(iT.xz,r)*smoothstep(110.,170.,d);if(row<.5&&r>.55)up*=1.-smoothstep(2300.,2900.,d-r*200.);float wd=row>.5?44.:iT.w*(iK>.5?.82:.40);wd*=up;
 q=vec2(position.x*(row>.5?5.:1.),position.y);s=vec3(iK,r,wd/max(up,.01)/(row>.5?5.:1.)/iT.w);w=iT.xyz+vec3(a.y*position.x*wd,position.y*iT.w*up-.8,-a.x*position.x*wd);
 if(up<.02)w=vec3(0.,-9000.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(crv(w),1.);}`, fragmentShader: `varying vec3 w;varying vec2 q;varying vec3 s;varying float up;${glsl.haze}${glsl.noise}
void main(){float i=floor(q.x+.5),r=fract(s.y*7.13+i*.417),k=s.x<.5?0.:s.x<1.5?1.:s.x<2.5?step(.92,r):step(.45,r),top=s.x<1.5?1.:.62+.38*fract(r*5.7),v=q.y/top,u=(q.x-i)*2.;if(v>1.)discard;float px=fwidth(q.x)*2.,py=fwidth(q.y)/top;
 float d=distance(w,cameraPosition),nr=1.-smoothstep(700.,2600.,d),fine=1.-smoothstep(1200.,3000.,d),e;if(s.x>1.5){u*=k>.5?.95:1.05;}
 if(k<.5)e=pow(1.-v,.82)*(.92+.30*fine*(fract(v*9.+r)-.5))*step(.05,v)+.08*step(v,.05);else{float m=(v-.58)/.44;e=v<.2?.07:sqrt(max(0.,1.-m*m))*(.86+.3*(n(vec2(v*9.,r*40.+sign(u)*3.))-.5));}
 float a=clamp((e-abs(u))/(px+py*(k>.5?.6:1.2)+.0001)+.5,0.,1.)*clamp((1.-v)/py+.3,0.,1.);if(a<.05)discard;vec2 c2=vec2(u*3.+r*50.,v*9.);float t=n(c2*1.7);if(k>.5&&${bare}>.5&&v>.2&&t<(.30+.35*abs(u)*fine)*(1.-.8*nr))discard;
 vec3 c=k>.5?${LEAF[when]}:vec3(.045,.068,.040);c*=(.6+.8*t)*(.55+.6*v)*(.8+.4*r);vec2 f=normalize(cameraPosition.xz-w.xz);vec3 N=normalize(vec3(f.x,.45,f.y)+vec3(f.y,0.,-f.x)*u*.9);
 c=c*(sunC*max(dot(N,sun),0.)*.32+ambC*.85);c=mix(c,vec3(.74,.79,.87)*(sunC*max(sun.y,0.)*.2+ambC*.6),uSnow*.45*smoothstep(.35,.7,t));c*=mix(vec3(1.),k>.5?${NEAR[when]}:vec3(.55,.52,.45),nr);c=mix(hazed(c,d,w.y),haze*.62,min(.16,1.-exp(-d*d*2.1e-7))); /* where they change over to the pictures nearby, the trees have those pictures' colors and stand in the streets' haze (fog); the farther off, the more they turn to the tone of the hills */gl_FragColor=vec4(c,a);}` }); softEdge(mat);
  const plane = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), out: THREE.Mesh[] = [];
  for (const L of cells.values()) {
    const g = new THREE.InstancedBufferGeometry(), A = new Float32Array(L.length * 4), K = new Float32Array(L.length), box = new THREE.Box3(), v = new THREE.Vector3(); L.forEach((i, j) => { const y = at(T[i], T[i + 1]); A.set([T[i], y, T[i + 1], T[i + 2]], j * 4); K[j] = T[i + 3]; box.expandByPoint(v.set(T[i], y, T[i + 1])); box.expandByPoint(v.set(T[i], y + T[i + 2], T[i + 1])); });
    g.index = plane.index; g.setAttribute('position', plane.attributes.position); g.setAttribute('iT', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iK', new THREE.InstancedBufferAttribute(K, 1)); g.instanceCount = L.length; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 40; out.push(new THREE.Mesh(g, mat));
  }
  return out;
}
