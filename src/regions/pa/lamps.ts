/** Lamp light on the ground is painted chunk by chunk, from the chunk's own lamps. This finds the lamps just outside a chunk too, so that a pool of light carries on over the edge and is not cut off in a straight line. */
import type { ChunkData } from '../../world/types';

type Prop = NonNullable<ChunkData['p']>[number];
/** Every kind of lamp: how far out along its arm the light hangs, and how wide the pool of light on the ground is (metres). */
export const POOL: Record<string, [number, number]> = { streetlamp: [2.2, 15], polelamp: [2.2, 15], lamp: [0, 10], avelamp: [0, 10], busstop: [0, 5], arclamp: [2.2, 15], arclamp2: [0, 17], lotlamp: [.6, 13], lotlamp2: [0, 16], lotdisc: [0, 14], traillamp: [.6, 10], hooklamp: [.6, 10], swanlamp: [.58, 10], belllamp: [.6, 10], disclamp: [0, 11], armlamp: [1.95, 15], mastlamp: [0, 17], rwylight: [0, 4], rwygreen: [0, 3], /* the campus's shop streets */ udpole: [2.2, 15], udshelter: [0, 5], uvlamp: [0, 10], uvlot: [0, 14] };
/** The farthest a lamp's light reaches from its post: 15 m around a head that hangs 2.2 m out (masks() in src/world/gen.worker.ts). */
export const FAR = 17.2;

/** has: the chunks there are data for. load: fetches one. Each chunk is only read once. */
export function lampsAround(has: ReadonlySet<string>, load: (cx: number, cz: number) => Promise<ChunkData>, size = 128) {
  const got = new Map<string, Promise<Prop[]>>();
  const of = (cx: number, cz: number) => { const k = cx + '_' + cz; let p = got.get(k); if (!p) { p = load(cx, cz).then(d => (d.p ?? []).filter(q => q[0] in POOL)).catch(() => { got.delete(k); return []; }); got.set(k, p); } return p; };
  return async (cx: number, cz: number): Promise<Prop[]> => {
    const l: Promise<Prop[]>[] = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if ((i || j) && has.has(cx + i + '_' + (cz + j))) l.push(of(cx + i, cz + j));
    return (await Promise.all(l)).flat().filter(q => q[1] > cx * size - FAR && q[1] < (cx + 1) * size + FAR && q[2] > cz * size - FAR && q[2] < (cz + 1) * size + FAR);
  };
}

/** Lights in the distance at night, for src/world/far.ts, which has the hash h(). The campus lights whole 34 m squares there, which only looks right in a city seen from kilometres away.
 *  Here each square has at most one lamp, a small round one: often where the photograph is grey (streets and roofs), seldom in fields, never in forest.
 *  p: place, ph: the photograph there, v: towards it from the camera, d: how far. */
export const FAR_LIGHTS = /* glsl */`
vec3 farLights(vec2 p,vec3 ph,vec3 v,float d){vec2 g=p/34.,i=floor(g),o=(fract(g)-.5)*34.-(vec2(h(i+7.1),h(i+3.7))-.5)*18.;float mx=max(ph.r,max(ph.g,ph.b)),grey=1.-smoothstep(.12,.4,(mx-min(ph.r,min(ph.g,ph.b)))/max(mx,.01)),open=smoothstep(.05,.12,dot(ph,vec3(.333)));
float on=step(1.-open*mix(.05,.45,grey),h(i));if(on<.5)return vec3(0.);float R=max(1.3,d*.0011),e=max(-v.y,R/8.);vec2 a=normalize(v.xz+1e-5);vec2 q=vec2(dot(o,vec2(-a.y,a.x)),dot(o,a)*e);
return mix(vec3(1.,.62,.3),vec3(1.,.86,.68),h(i+1.3))*exp(-dot(q,q)/(R*R))*mix(2.2,.7,smoothstep(800.,6000.,d));}`;
