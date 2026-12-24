// Port Angeles's traffic lights: tools/apply_signals.py writes the light cycle to nav.json (sig) and a post for every approach to the map chunks.
import fs from 'fs';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, J = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
type Edge = { a: number; b: number; p: number[]; l: number; w: number; n?: string; o?: number };
const NAV = J('public/data-pa/nav.json') as { car: { n: number[]; e: Edge[] }; sig: [number, 1 | -1, 0 | 1, number, number][] }, POSTS: [string, number, number, number, number][] = [], WALLS: number[][] = [];
for (const f of fs.readdirSync('public/data-pa/c')) { const d = J('public/data-pa/c/' + f) as { p?: typeof POSTS; b?: { p: number[] }[] }; for (const p of d.p ?? []) if (p[0] === 'signal') POSTS.push(p); for (const b of d.b ?? []) WALLS.push(b.p); }
const seg = (x: number, z: number, p: number[], i: number, j: number) => { const dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - p[i] - t * dx, z - p[i + 1] - t * dz); };

/** Every signalled junction in pa.json has lights, and every approach has exactly one post, off the road and clear of the walls. */
export function everyApproachHasItsPost() {
  const want = J('tools/regions/pa.json').signals.length; ok(new Set(NAV.sig.map(s => s[3])).size === want, `${new Set(NAV.sig.map(s => s[3])).size} junctions with lights, ${want} listed`);
  const at = new Map(POSTS.map(p => [p[4], p])); ok(POSTS.length === NAV.sig.length && at.size === NAV.sig.length, `${POSTS.length} posts for ${NAV.sig.length} approaches`);
  NAV.sig.forEach(([e, into], k) => {
    const E = NAV.car.e[e], n = into > 0 ? E.b : E.a, p = at.get(k)!, d = Math.hypot(p[1] - NAV.car.n[n * 2], p[2] - NAV.car.n[n * 2 + 1]); ok(!!p && d < 30, `the post of ${E.n} is ${d?.toFixed(0)} m from its junction`); ok(!(E.o && into < 0), `${E.n} is one way, and has a light for the other way`);
    for (const r of NAV.car.e) for (let i = 0; i + 3 < r.p.length; i += 2) ok(seg(p[1], p[2], r.p, i, i + 2) > r.w / 2, `the post of ${E.n} stands on ${r.n ?? 'a road'}`);
    for (const w of WALLS) for (let i = 0; i < w.length; i += 2) ok(seg(p[1], p[2], w, i, (i + 2) % w.length) > .4, `the post of ${E.n} at ${p[1]}, ${p[2]} touches a building`);
  });
}
/** Streets that cross never have a green light together, and every approach gets one each cycle. */
export async function crossingStreetsTakeTurns() {
  const { Signals } = await import('../src/world/signals'), { G } = await import('../src/core/ctx'), g = G as unknown as { t: number; scene: unknown }, was = [g.t, g.scene]; g.scene = { add() {} };
  try {
    const S = new Signals(NAV.sig as never), green = new Set<number>(); for (g.t = 0; g.t < 56; g.t += .5) for (const [k, a] of NAV.sig.entries()) { if (S.state(k) !== 2) continue; green.add(k); for (const [j, b] of NAV.sig.entries()) ok(a[3] !== b[3] || a[2] === b[2] || S.state(j) === 0, `both ways green at junction ${a[3]}`); }
    ok(green.size === NAV.sig.length, `${NAV.sig.length - green.size} approaches never get a green light`);
  } finally { [g.t, g.scene] = was as [number, unknown]; }
}
