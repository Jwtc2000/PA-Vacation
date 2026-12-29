/** Walks the real player through the real town in node, against the ground, walls and steps the game makes. It stands in for the browser, so it needs a process of its own:
 *  tests/pa_walk.mjs runs one of `walks`, and tests/pa_feet.test.ts checks them. */
import fs from 'fs'; import RAPIER from '@dimforge/rapier3d-compat'; import * as THREE from 'three';
const g = globalThis as any; const D = 'public/data-pa/';
const ctx = (n: number): any => new Proxy({}, { get: (_t, k) => k === 'getImageData' ? (_a: number, _b: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 10 }) : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() { } }) : () => { }, set: () => true });
g.OffscreenCanvas = class { width: number; height: number; constructor(w: number, h: number) { this.width = w; this.height = h; } getContext() { return ctx(this.width); } };
g.document ??= { createElement: () => ({ getContext: () => ctx(1), width: 1, height: 1, style: {}, append() { }, addEventListener() { } }), createElementNS: () => ({ addEventListener() { }, style: {} }), addEventListener() { }, querySelector: () => null, body: { append() { } } };
g.window ??= g; g.self ??= g; g.location ??= new URL('http://x/?region=pa'); g.localStorage ??= { getItem: () => null, setItem() { }, removeItem() { } }; g.addEventListener ??= () => { }; g.matchMedia ??= () => ({ matches: false, addEventListener() { } });
g.onmessage = null; let sent: any; g.postMessage = (m: any) => { sent = m; };
g.fetch = async (u: any) => { const f = String(u).replace(/^.*data-pa\//, D); const b = fs.readFileSync(f); return { ok: true, json: async () => JSON.parse(b.toString('utf8')), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
export async function setup(terrain?: string) {
  const { G } = await import('/src/core/ctx.ts'), { Terrain, Relief } = await import('/src/world/types.ts'), { readGrid } = await import('/server/grid.js'), { Patch } = await import('/src/regions/pa/ridge.ts');
  const J = (f: string) => JSON.parse(fs.readFileSync(D + f, 'utf8')), B = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
  const meta = J('world.json'), h = readGrid(B(terrain ?? D + 'terrain.bin')), o = readGrid(B(D + 'outer.bin')), info = J('far.json'), rd = Int32Array.from(new Int16Array(B(D + 'far.bin')), v => v < -1000 ? v + 65536 : v), pd = readGrid(B(D + 'ridge.bin'));
  const T = new Terrain(meta, h, o, new Relief(info, rd, meta.outer), new Patch(meta.ridge, pd)); await RAPIER.init(); const phys = new RAPIER.World({ x: 0, y: -9.8, z: 0 });
  await import('/src/world/gen.worker.ts'); await g.onmessage({ data: { init: true, meta, h, o, p: pd, ri: info, rd, aveSign: 0, region: 'pa', has: meta.chunks.map((c: number[]) => c.join('_')), base: 'http://x/' } });
  const W = await import('/src/world/world.ts'), { TEMPLE } = await import('/src/regions/pa/temple_lot.ts'), lots = await import('/src/regions/pa/landmarks/lots.ts'); const skip = [TEMPLE.id, ...((lots as any).REPLACED ?? [])];
  const world: any = Object.create(W.World.prototype); Object.assign(world, { T, meta, phys, R: RAPIER, lifted: new Set(), chunks: new Map(), exists: new Set(meta.chunks.map((c: number[]) => c.join(','))) }); world.ready = () => true;
  Object.assign(G, { phys, R: RAPIER, world, scene: { add() { }, remove() { } }, cam: new THREE.PerspectiveCamera(), snd: new Proxy({}, { get: () => () => { } }), s: { look: {}, stats: {} }, set: {}, ss: {}, ui: { toast() { } }, game: { flip() { } }, t: 0 });
  const K = { fwd: 0, run: false, slow: false }; (G as any).input = { axis: () => ({ x: 0, y: K.fwd }), held: (k: string) => k === 'sprint' && K.run || k === 'walk' && K.slow, pressed: () => false, consume: () => false, look: () => ({ x: 0, y: 0 }) };
  const { Player } = await import('/src/player/player.ts'), { Person } = await import('/src/npc/chars.ts'); (Person as any).make = async () => ({ root: new THREE.Group(), play() { }, once() { }, update() { }, bones: {} }); const P: any = new Player(); (G as any).player = P; await P.init();
  const loaded = new Map<string, any>();
  const load = async (cx: number, cz: number) => { const k = cx + '_' + cz; if (loaded.has(k)) return loaded.get(k); if (loaded.size > 30) { const [ok, old] = loaded.entries().next().value!; for (const b of old?.bodies ?? []) phys.removeCollider(b, false); loaded.delete(ok); } if (!fs.existsSync(D + 'c/' + k + '.json')) { loaded.set(k, null); return null; }
    sent = 0; await g.onmessage({ data: { id: 1, cx, cz, near: true, skip, signs: [] } }); if (sent.error) throw new Error(sent.error); const c: any = { key: k, cx, cz, bodies: [], data: sent.data, res: sent, arch: { geometry: {} } }; const f = sent.fences; if (f) { delete sent.fences; } world.collide(c); if (f) { const { PANEL } = await import('/src/regions/pa/fences.ts'); for (let i = 0; i < f.length; i += PANEL) { const a = Math.atan2(-f[i + 4], f[i + 3]), hh = f[i + 6] + .5; c.bodies.push(phys.createCollider(RAPIER.ColliderDesc.cuboid(f[i + 5] / 2, hh / 2, .04).setTranslation(f[i], f[i + 1] + hh / 2 - .5, f[i + 2]).setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }).setCollisionGroups((W as any).grp((W as any).CG.BUILD, 0xffff)))); } } loaded.set(k, c); return c; };
  const around = async (x: number, z: number, r = 25) => { const s = new Set<string>(); for (const a of [-r, r]) for (const b of [-r, r]) s.add(Math.floor((x + a) / 128) + '_' + Math.floor((z + b) / 128)); let n = false; for (const k of s) if (!loaded.has(k)) { await load(...k.split('_').map(Number) as [number, number]); n = true; } if (n) { phys.step(); } };
  /** Walk to a point; returns what happened. */
  const walk = (tx: number, tz: number, o: { max?: number; stop?: number; run?: boolean; slow?: boolean; dt?: number } = {}) => { let slow = 0, worst = 0, hop = 0, t = 0, at: number[] | null = null; const dt = o.dt ?? 1 / 60, sp = o.run ? 6.6 : o.slow ? 1.5 : 3.5; K.run = !!o.run; K.slow = !!o.slow; K.fwd = 1; let dist = 1e9;
    for (; t < (o.max ?? 20); t += dt) { const dx = tx - P.p.x, dz = tz - P.p.z; dist = Math.hypot(dx, dz); if (dist < (o.stop ?? .35)) break; P.cy = Math.atan2(dx, dz) + Math.PI; const x = P.p.x, z = P.p.z, y = P.p.y; P.update(dt); phys.step(); G.t += dt; const went = Math.hypot(P.p.x - x, P.p.z - z) / dt; if (t > .4) { if (went < sp * .5) { slow += dt; if (slow > worst) { worst = slow; at = [P.p.x, P.p.y, P.p.z]; } } else slow = 0; if (P.p.y - y > .12) hop++; if (!P.ground) hop += .1; } }
    K.fwd = 0; P.v.set(0, 0, 0); return { ok: dist < (o.stop ?? .35), dist, worst, at, hop, t }; };
  const hits = () => { const r: string[] = [], cc = P.cc; for (let i = 0; i < cc.numComputedCollisions(); i++) { const c = cc.computedCollision(i); const col = c?.collider; if (!col) continue; const gr = col.collisionGroups() >>> 16; r.push(`${Object.entries((W as any).CG).find(e => e[1] === gr)?.[0]}/${col.shape.type}/n${c.normal1.y.toFixed(1)}`); } return r.join(' '); };
  return { G, T, P, K, phys, load, around, walk, hits, meta, J, loaded, world, W, RAPIER };
}
type P2 = [number, number];
/** Climbs a flight both ways and gives the slowest quarter second or more and the highest lift in one frame. */
async function flight(E: Awaited<ReturnType<typeof setup>>, name: string, a: P2, b: P2) {
  const { P } = E, bad: string[] = []; await E.around(...a); await E.around(...b);
  for (const o of [{ slow: true }, {}, { run: true }]) for (const [f, t] of [[a, b], [b, a]]) { P.teleport(f[0], P.floor(f[0], E.T.at(...f) + 4, f[1], 8) + .05, f[1]); let lift = 0; const up = P.update; P.update = function (dt: number) { const y = P.p.y; up.call(this, dt); lift = Math.max(lift, Math.abs(P.p.y - y)); }; const r = E.walk(...t, { ...o, max: 22 }); delete P.update; if (!r.ok || r.worst > .25 || lift > .4) bad.push(`${name} ${JSON.stringify(o)} from ${f.map(v => v.toFixed(1))}: ${r.ok ? '' : 'stuck, '}slow for ${r.worst.toFixed(2)} s, lifted ${lift.toFixed(2)} m`); }
  return bad;
}
export const walks: Record<string, () => Promise<string>> = {
  /** Up the front steps of a sample of doors at a stroll, the pace that used to get stuck. */
  async doors() {
    const E = await setup(), { doorOf } = await import('/src/regions/pa/porch.ts'); let n = 0; const bad: string[] = [];
    for (const f of fs.readdirSync(D + 'c').sort().filter((_, i) => i % 40 === 7)) { const [cx, cz] = f.replace('.json', '').split('_').map(Number); for (const b of E.J('c/' + f).b ?? []) {
      const o = doorOf(b); if (!o || Math.floor(o.x / 128) !== cx || Math.floor(o.z / 128) !== cz) continue; const at = (q: number): P2 => [o.x + o.nx * q, o.z + o.nz * q], s = at(5); if (E.T.at(...s) < 1 || E.T.at(o.x, o.z) < 1) continue; /* boathouses */
      await E.around(o.x, o.z, 8); E.P.teleport(s[0], E.T.at(...s) + .05, s[1]); n++; const r = E.walk(...at(.4), { max: 8, stop: .3, slow: true }); if (!r.ok || r.worst > .25) bad.push(b.i + ' at ' + s.map(v => v.toFixed(0))); } }
    if (bad.length > n * .1) throw new Error(`${bad.length} of ${n} front doors cannot be walked up to: ${bad.join('; ')}`); return `${n} doors, ${bad.length} hard to reach`;
  },
  /** The public stairs, at a stroll, a walk and a run. */
  async stairs() {
    const E = await setup(), bad: string[] = []; let n = 0; for (const f of fs.readdirSync(D + 'c')) for (const s of E.J('c/' + f).s ?? []) for (let i = 0; i + 3 < s.p.length; i += 2) { const a: P2 = [s.p[i], s.p[i + 1]], b: P2 = [s.p[i + 2], s.p[i + 3]]; n++; bad.push(...await flight(E, f, a, b)); }
    if (bad.length) throw new Error(bad.join('; ')); return `${n} flights`;
  },
  /** One in five of the garden steps between a sidewalk and a front yard. */
  async garden() {
    const E = await setup(), bad: string[] = []; let n = 0, k = 0; for (const f of fs.readdirSync(D + 'c').sort()) for (const [x, z, ux, uz, L] of E.J('c/' + f).gs ?? []) if (k++ % 5 === 2) { n++; bad.push(...await flight(E, `garden steps at ${x}, ${z}`, [x - ux * .8, z - uz * .8], [x + ux * (L + .6), z + uz * (L + .6)])); }
    if (n < 15 || bad.length) throw new Error(`${n} garden steps: ` + bad.join('; ')); return `${n} garden steps`;
  },
};
