/** Shingle along the sea in Port Angeles: the map knows only its named beaches, and everywhere else grass ran down into the waves. Low ground next to the sea and
 *  the steep banks above it lose their grass to gravel. Called by the ground worker (src/world/gen.worker.ts) for each square of ground. */
import { hash } from '../../../world/types';

const CH = 128, clamp = (v: number) => Math.max(0, Math.min(1, v)), step = (a: number, b: number, v: number) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
/** Smooth noise, 0 to 1, so that the grass does not end along a contour line. */
const noise = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), u = step(0, 1, x - i), v = step(0, 1, z - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
/** Share of shingle, 0 to 1, for ground `y` metres over the sea that climbs `grade` metres a metre. */
export const shingle = (y: number, grade: number, n = .5) => 1 - step(.55, 1.25, y - (n - .5) * .7 - step(.18, .4, grade) * 1.7);

/** t1 (r, g, b, a: asphalt, concrete, brick, soil; n a side) and t2 (r, g: turf, gravel; N a side) are the masks the ground is drawn from, each with a texel of margin. */
export function beach(t1: Uint8Array, t2: Uint8Array, n: number, N: number, cx: number, cz: number, T: { at(x: number, z: number): number }, lake: number) {
  let low = 1e9; for (let j = 0; j <= 16; j++) for (let i = 0; i <= 16; i++) low = Math.min(low, T.at((cx + i / 16) * CH, (cz + j / 16) * CH)); if (low > lake + .3) return; // no sea here
  const G = 65, h = new Float32Array(G * G), s = CH / (G - 1); for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) h[j * G + i] = T.at(cx * CH + i * s, cz * CH + j * s);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = clamp((i - .5) / (N - 2)) * (G - 1), v = clamp((j - .5) / (N - 2)) * (G - 1), a = Math.min(G - 2, u | 0), b = Math.min(G - 2, v | 0), p = u - a, q = v - b, o = b * G + a, x0 = h[o] * (1 - q) + h[o + G] * q, x1 = h[o + 1] * (1 - q) + h[o + G + 1] * q, y = x0 * (1 - p) + x1 * p - lake; if (y > 3.4) continue;
    const k = (j * N + i) * 4, m = (Math.min(n - 1, j * 2) * n + Math.min(n - 1, i * 2)) * 4, z0 = h[o] * (1 - p) + h[o + 1] * p, z1 = h[o + G] * (1 - p) + h[o + G + 1] * p, X = cx * CH + u * s, Z = cz * CH + v * s, w = shingle(y, Math.hypot(x1 - x0, z1 - z0) / s, noise(X / 3.1, Z / 3.1) * .65 + noise(X / .9, Z / .9) * .35);
    if (w > 0) { t2[k + 1] = Math.max(t2[k + 1], Math.min(w * 255, 255 - Math.min(255, t1[m] + t1[m + 1] + t1[m + 2] + t1[m + 3]))); t2[k] *= 1 - w; }
  }
}

/** For the ground's shader: the shore is dark and shiny where the sea reaches it, and each wave runs a little way up and leaves a line of foam. Without it the water stops at a hard straight edge.
 *  `hs` is height over the sheet of sea (LEVEL in src/regions/pa/sea.ts), `up` how high the wave is now. Streets and paving are left alone. */
export const WASH = `{float hs=vWP.y-.9,k=1.-clamp((a.r+a.g+a.b)/sum,0.,1.);if(hs<-.6)c*=1.-.48*k;else if(hs<1.&&k>.01){vec2 w=mod(vWP.xz,256.)/* small numbers, or the noise turns to blocks */;float px=length(vec4(gx.xy,gy.xy)),q=vn(w*.35)*.5+vn(w*1.9)*.3+vn(w*6.)*.2-.5,wet=1.-smoothstep(.25,.75,hs-q*.45);c*=1.-.48*wet*k;float dry=smoothstep(-.05,0.,hs)*k;/* no shine on the ground under the water */r=mix(r,.45,wet*dry);
float up=.06+.15*(.5+.5*sin(uTime*.5+vn(w*.07)*9.))+q*.2,film=1.-smoothstep(up-.02,up+.01,hs),lace=mix(smoothstep(.4,.62,vn(w*2.8+vec2(w.y,-w.x)*1.1+mod(uTime,900.)*.12)*.55+vn(w*7.+vec2(w.y,-w.x)*3.)*.45),.4,smoothstep(.05,.3,px)),f=film*smoothstep(up-.2,up-.03,hs)*lace;r=mix(r,.1,film*dry);c=mix(c,vec3(.72,.76,.77),f*.85*k);}}`;
