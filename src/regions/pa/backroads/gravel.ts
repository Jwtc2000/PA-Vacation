/** Little River Road as a gravel road: how its surface looks, the brush along its edges, and which squares of land beside the roads round the back are wooded.
 *  Used by the ground worker (src/world/gen.worker.ts) and the ground's shader (src/world/materials.ts), so nothing here may need the game itself.
 *  The road's line and the ground round it come from tools/pa/back_roads.py. That it is gravel is the game's own choice: the real one is chip sealed today. */
import type { AData, RData } from '../../../world/types';

/** A place beside the road for target practice: the road's edge there, the way it faces, and its outline. */
export interface Pad { x: number; z: number; yaw: number; p: number[] }
/** `back` in roads_wide.json. n, e: its first node and road. gravel: which roads are. cut: the mountain road, the point of it where the gravel road comes in, and that junction's node. shut: where a road ends in a barricade. */
export interface BackInfo { n: number; e: number; gravel: number[]; cut: [number, number, number]; spots: Pad[]; shut: { x: number; z: number; yaw: number; w: number; n: string }[] }
/** Meters from the middle of the road at which the shader stops knowing how far that is. */
export const TRACK = 3;
const CH = 128, ROW = 16;

/** The pads as ground for the chunk worker. */
export const padsOf = (b?: BackInfo): AData[] => (b?.spots ?? []).map(s => ({ k: 'G', p: s.p }));
/** Whether the photographs show trees at x, z. `hex` is the chunk's entry in woods_back.json: one bit for each square of 8 m, row by row. */
export function wooded(hex: string, cx: number, cz: number, x: number, z: number): boolean {
  const i = Math.max(0, Math.min(ROW - 1, Math.floor((x - cx * CH) / 8))), j = Math.max(0, Math.min(ROW - 1, Math.floor((z - cz * CH) / 8))), k = j * ROW + i; return !!(parseInt(hex[k >> 2], 16) >> (3 - k % 4) & 1);
}
/** Trees past the view distance along the roads round the back, as x, z, height and kind for farwoods.ts: one for every four wooded squares, since the town's own list stops at the edge of the houses. */
export function backWoods(woods: Record<string, string>): number[] {
  const out: number[] = [], h = (a: number, b: number, c: number) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };
  for (const [key, hex] of Object.entries(woods)) { const [cx, cz] = key.split('_').map(Number); for (let j = 0; j < ROW; j += 2) for (let i = 0; i < ROW; i += 2) { const x = cx * CH + (i + 2 * h(cx * ROW + i, cz * ROW + j, 1)) * 8, z = cz * CH + (j + 2 * h(cx * ROW + i, cz * ROW + j, 2)) * 8; if (wooded(hex, cx, cz, x, z)) out.push(x, z, 15 + 15 * h(x, z, 3), h(x, z, 4) < .82 ? 0 : 1); } }
  return out;
}
/** Strips of forest floor on both sides of a gravel road, about 12 m long each, where there are trees: ferns and low brush grow in them right up to the road. */
export function verges(roads: RData[], cx: number, cz: number, hex: string): AData[] {
  const out: AData[] = []; for (const r of roads) { if (r.k !== 'G' || !r.mt) continue; let run = 0, from = 0; const p = r.p;
    for (let i = 2; i < p.length; i += 2) { run += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (run < 12 && i + 2 < p.length) continue; const [ax, az, bx, bz] = [p[from], p[from + 1], p[i], p[i + 1]], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l; from = i; run = 0;
      for (const s of [1, -1]) { const u = s * (r.w / 2 + .5), v = s * (r.w / 2 + 8), mx = (ax + bx) / 2 + nx * v, mz = (az + bz) / 2 + nz * v; if (mx < cx * CH || mx >= cx * CH + CH || mz < cz * CH || mz >= cz * CH + CH || !wooded(hex, cx, cz, mx, mz)) continue; out.push({ k: 'W', sp: 'fern', p: [ax + nx * u, az + nz * u, bx + nx * u, bz + nz * u, bx + nx * v, bz + nz * v, ax + nx * v, az + nz * v] }); } } }
  return out;
}

/** Trees in rows behind both edges of a gravel road, jittered so that no row shows: x, z and a number from 0 to 1 for the height. The forest stands close here, and what is further back is thinned by the chunk worker. */
export function edgeTrees(roads: RData[], cx: number, cz: number, hex: string): [number, number, number][] {
  const out: [number, number, number][] = [], h = (a: number, b: number) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (const r of roads) { if (r.k !== 'G' || !r.mt) continue; const p = r.p; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz) || 1, a = p[i] * .7 + p[i + 1], n = l / 5.2 + h(a, 1) | 0;
    for (let k = 0; k < n; k++) for (const s of [1, -1]) for (let row = 0; row < 5; row++) { const q = a + k * 7 + row * 131 + s * 17; if (h(q, 2) > .84) continue; const t = (k + h(q, 3)) / n, o = s * (r.w / 2 + 2.2 + row * 5 + h(q, 4) * 4.4), x = p[i] + dx * t - dz / l * o, z = p[i + 1] + dz * t + dx / l * o; if (x < cx * CH || x >= cx * CH + CH || z < cz * CH || z >= cz * CH + CH || !wooded(hex, cx, cz, x, z)) continue; out.push([x, z, h(q, 5)]); } } }
  return out;
}

/** GLSL functions: the nearest stone to a point, in cells of 1: its distance, a number of its own, and the way to its middle. */
export const STONES = 'vec4 stone(vec2 u){vec2 i=floor(u),f=fract(u);vec4 b=vec4(9.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),o=g+vec2(h21(i+g),h21(i+g+37.))*.8+.1-f;float d=dot(o,o);if(d<b.x)b=vec4(d,h21(i+g+71.),o);}b.x=sqrt(b.x);return b;}';
/** GLSL for the ground of open country, after its layers are mixed: `c` is the color, `n` the bump, `r` the roughness, `b.g` the share of gravel and `p.g` how near the middle of the road.
 *  Cars keep to two lines each way and share the inner pair, so those are packed smooth and pale; loose stone lies between them and at the edges, and rain stands in the holes. */
export const surface = (near: boolean) => `float gv=smoothstep(.12,.55,b.g/sum);if(gv>.004){vec2 gq=vWP.xz;float gd=(1.-p.g)*${TRACK.toFixed(1)}+(vn(gq*.09)-.5)*.5,gm=vn(gq*.31),gk=clamp(smoothstep(.5,.16,abs(gd-.85))+smoothstep(.42,.12,abs(gd-2.05))*.55,0.,1.)*(.7+.3*gm),gw=max(length(gx.xy),length(gy.xy)),hole=smoothstep(.77,.9,vn(gq*.55+11.)*.8+vn(gq*1.7)*.25)*smoothstep(2.4,1.7,gd);
 vec3 fine=mix(vec3(.165,.146,.121),vec3(.215,.196,.168),gm)*(.86+.28*vn(gq*5.)),loose=vec3(.132,.12,.105)*(.8+.4*vn(gq*11.));loose=mix(loose,vec3(.074,.062,.042),smoothstep(2.35,2.8,gd+(vn(gq*1.3)-.5)*.7)*.6);vec3 gc=mix(loose,fine,gk);gc=mix(gc,fine*.62,hole);
 ${near ? `for(int k=0;k<2;k++){float gs=k==0?.115:.045,gf=1.-smoothstep(gs*.3,gs*.9,gw);if(gf<.01)continue;vec4 s=stone(gq/gs);float has=step(k==0?mix(.38,.9,gk):mix(.1,.45,gk),s.y),rim=smoothstep(.46,.3,s.x+s.y*.08)*has*gf;vec3 sc=mix(vec3(.112,.105,.097),vec3(.295,.272,.238),fract(s.y*17.3))*mix(.72,1.12,smoothstep(.45,.0,s.x));gc=mix(gc*(1.-.3*has*gf*smoothstep(.3,.5,s.x)*(1.-rim)),sc,rim*.9);n.xy+=s.zw*rim*(k==0?1.5:.8)*gv;}` : ''}
 gc*=1.-.38*uWet;c=mix(c,gc,gv);r=mix(r,mix(.97,.08,hole*uWet),gv);n.xy*=1.-gv*hole*uWet;}`;
