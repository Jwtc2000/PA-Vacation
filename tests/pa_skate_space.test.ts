// The skate test park, and the two versions of SkateSpace that the rider feels it through (src/skate/space, src/skate/lab/park.ts).
import RAPIER from '@dimforge/rapier3d-compat';
import type { Hit, SkateSet, Vec3 } from '../src/skate/contracts';
import { HALF, park, START, WALL } from '../src/skate/lab/park';
import { type Built, MeshSpace, RapierSpace, SkateMap, Things, volume } from '../src/skate/space';
import { SPOTS as PA } from '../src/regions/pa/skate';
import { CG } from '../src/world/world';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const B = park(), all: [string, Built][] = [['park', B], ...PA.map((s): [string, Built] => [s.id, s.make()])], mesh = new MeshSpace(B.solids); mesh.put('lab', B.set);
const random = (s: number) => () => (s = s * 16807 % 2147483647) / 2147483647, f = (v: Vec3) => v.map(n => n.toFixed(3)).join(', ');
async function rapier() { await RAPIER.init(); const w = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), r = new RapierSpace(RAPIER, w); r.solids(B.solids); r.put('lab', B.set); w.step(); return { w, r }; }

/** Every solid is closed and faces out: each side of each triangle meets exactly one other, going the other way. */
export function everySolidIsWatertight() {
  let n = 0; for (const [name, b] of all) { ok(new Set(b.solids.map(s => s.name)).size === b.solids.length, `${name}: two parts share a name`); for (const s of b.solids) { ok(volume(s) > .01, `${name} ${s.name} is inside out`); const e = new Map<string, number>(); for (const { v } of s.faces) for (let i = 0; i < v.length; i += 9) { n++; const p = [0, 3, 6].map(k => v.slice(i + k, i + k + 3).map(q => q.toFixed(3)).join()); ok(new Set(p).size === 3, `${name} ${s.name} has a triangle with no area`); for (const [a, c] of [[0, 1], [1, 2], [2, 0]]) { const k = p[a] + '|' + p[c]; e.set(k, (e.get(k) ?? 0) + 1); } }
    for (const [k, c] of e) ok(c === 1 && e.get(k.split('|').reverse().join('|')) === 1, `${name} ${s.name} is open at ${k}`); } } return `${n} triangles`;
}
/** 10,000 rays and balls get the same answer from Rapier and from plain triangles. */
export async function bothSpacesAgree() {
  const { w, r } = await rapier(), q = random(5); let hits = 0, ramps = 0, ties = 0, worst = 0; const spots = B.set.ramps.flatMap(d => [d.lip.slice(0, 3), d.lip.slice(-3)]);
  for (let i = 0, n = 0; n < 10000; i++) {
    // half anywhere in the park, half close to a ramp, where it matters
    const c = spots[Math.floor(q() * spots.length)], from: Vec3 = i % 2 ? [(q() * 2 - 1) * (HALF.x - 1), .3 + q() * 4, (q() * 2 - 1) * (HALF.z - 1)] : [c[0] + q() * 8 - 4, c[1] + q() * 4 - 1.2, c[2] + q() * 8 - 4], a = q() * 6.2832, u = q() * 2 - 1, k = Math.sqrt(1 - u * u), dir: Vec3 = [Math.cos(a) * k, u, Math.sin(a) * k];
    const L = .2 + q() * 12, rad = .05 + q() * .5, ball = i % 4 > 1, touch = ball && !!mesh.ball(from, from, rad + .001); if (touch) continue; /* a ball that starts inside something has no one answer */ n++; const ask = (s: MeshSpace | RapierSpace) => ball ? s.ball(from, [from[0] + dir[0] * L, from[1] + dir[1] * L, from[2] + dir[2] * L], rad) : s.ray(from, dir, L), A = ask(mesh), Z = ask(r), what = `${ball ? 'ball ' + rad.toFixed(3) : 'ray'} from ${f(from)} along ${f(dir)} for ${L.toFixed(3)}`, say = (h: Hit | null) => h ? `${h.dist.toFixed(4)} ${h.ramp} ${h.what} ${f(h.normal)}` : 'nothing';
    if (!A !== !Z) { const h = (A ?? Z)!; ok(L - h.dist < .002, `${what}: ${say(A)} or ${say(Z)}`); continue; } if (!A || !Z) continue; hits++; const gap = Math.abs(A.dist - Z.dist) * (ball ? Math.abs(A.normal.reduce((o, n, j) => o + n * dir[j], 0)) : 1); worst = Math.max(worst, gap); /* measured off the surface, since a hair there is a long way along a glancing path */ ok(gap < .004, `${what}: ${say(A)} or ${say(Z)}`);
    if (A.ramp) ramps++; const same = Math.hypot(...A.normal.map((n, j) => n - Z.normal[j])) < .03 && A.ramp === Z.ramp && A.what === Z.what && Math.hypot(...A.point.map((n, j) => n - Z.point[j])) < .02; if (!same) ties++; // two surfaces met at once: either answer is right
  }
  w.free(); ok(hits > 3000 && ramps > 600, `only ${hits} hits, ${ramps} on ramps`); ok(ties < hits * .01, `${ties} of ${hits} hits name another surface`); return `${hits} hits, ${ramps} on ramps, ${ties} ties, ${(worst * 1000).toFixed(1)} mm apart at worst`;
}
/** Whether a point is inside something solid: a ray to the sky passes out of it once more than into it. */
function buried(p: Vec3) { let n = 0, at: Vec3 = p; for (let i = 0; i < 60; i++) { const h = mesh.ray(at, [.0123, 1, .0217], 50); if (!h) return n > 0; const t = mesh.side(h.point, [.0123, 1, .0217]); n += t; at = [h.point[0] + .0123e-4, h.point[1] + 1e-4, h.point[2] + .0217e-4]; } return n > 0; }
/** Things thrown at the park at up to 20 m/s bounce, roll and come to rest without ever getting through it. */
export function nothingGetsThrough() {
  const q = random(77), H = 1 / 120; let far = 0, deep = 0, over = 0; for (let i = 0; i < 400; i++) {
    const r = .06 + q() * .3; let p: Vec3 = [(q() * 2 - 1) * (HALF.x - 1), 3.8 + q() * 1.5, (q() * 2 - 1) * (HALF.z - 1)]; const a = q() * 6.2832, up = -q() * 1.2, s = 4 + q() * 16; let v: Vec3 = [Math.cos(a) * Math.cos(up) * s, Math.sin(up) * s, Math.sin(a) * Math.cos(up) * s]; if (buried(p)) continue;
    for (let t = 0; t < 360; t++) {
      v = [v[0], v[1] - 9.81 * H, v[2]]; let left = H; for (let k = 0; k < 6 && left > 1e-6; k++) { const d: Vec3 = [v[0] * left, v[1] * left, v[2] * left], l = Math.hypot(...d); if (l < 1e-7) break; const h = mesh.ball(p, [p[0] + d[0], p[1] + d[1], p[2] + d[2]], r), g = h ? Math.max(0, h.dist - 1e-4) : l; p = [p[0] + d[0] / l * g, p[1] + d[1] / l * g, p[2] + d[2] / l * g]; if (!h) break; left *= 1 - g / l; const n = h.normal, w = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], b = w < 0 ? w * 1.5 : 0; v = [v[0] - n[0] * b, v[1] - n[1] * b, v[2] - n[2] * b]; }
      const out = Math.abs(p[0]) > HALF.x || Math.abs(p[2]) > HALF.z; if (out && p[1] > WALL - .5) { over++; break; } ok(!out && p[1] > r * .9, `throw ${i} got out at ${f(p)}`); } far++; if (buried(p)) deep++;
  } ok(!deep, `${deep} ended inside something`); ok(far > 300 && over < far * .2, `${far} throws, ${over} over the wall`); return `${far} throws, ${over} went over the wall`;
}
/** Every ramp is felt as itself from its foot to its lip, in both spaces. */
export async function rampsKnowTheirNames() {
  const { w, r } = await rapier(); for (const d of B.set.ramps) { const n = d.lip.length / 3, a = d.lip.slice(0, 3), b = d.lip.slice(-3), m = n > 2 ? d.lip.slice((n >> 1) * 3, (n >> 1) * 3 + 3) : a.map((v, i) => (v + b[i]) / 2);
    for (const s of [mesh, r]) for (const down of [.05, .5, .95]) { const y = m[1] - d.height * down, h = s.ray([m[0] + d.out[0] * 3, y, m[2] + d.out[2] * 3], [-d.out[0], 0, -d.out[2]], 9); if (d.kind === 'roll-in' || d.kind === 'bank') { const g = s.ray([m[0] + d.out[0] * (.2 + down), m[1] + 1, m[2] + d.out[2] * (.2 + down)], [0, -1, 0], 6); ok(g?.ramp === d.id && g.what === 'ground', `${d.id} is ${g?.ramp}`); continue; } ok(h?.ramp === d.id && h.what === 'ground' && h.normal[0] * d.out[0] + h.normal[2] * d.out[2] > 0, `${d.id} at ${y.toFixed(2)} m is ${h?.ramp}`); } } w.free(); return `${B.set.ramps.length} ramps`;
}
/** Lips are level, run from left to right as seen from the bottom, and face the bottom. Transfers are listed on both ramps. */
export function rampsAreTold() {
  for (const [, b] of all) { const by = new Map(b.set.ramps.map(r => [r.id, r])); ok(by.size === b.set.ramps.length, 'two ramps share an id');
    for (const d of b.set.ramps) { const l = d.lip, n = l.length, dx = l[n - 3] - l[0], dz = l[n - 1] - l[2], w = Math.hypot(dx, dz); ok(l.every((y, i) => i % 3 !== 1 || Math.abs(y - l[1]) < 1e-3), `${d.id} is not level`); ok(Math.abs(Math.hypot(...d.out) - 1) < 1e-4 && d.out[1] === 0, `${d.id} out`); ok((dx * d.out[2] - dz * d.out[0]) / w > .99, `${d.id} runs the wrong way`); ok(d.kind === 'bank' || d.kind === 'roll-in' ? !d.radius : (d.radius ?? 0) > 0, `${d.id} radius`);
      for (const t of d.to ?? []) ok(!!by.get(t.ramp)?.to?.some(o => o.ramp === d.id && o.via === t.via), `${t.ramp} does not lead back to ${d.id}`); } }
  const via = B.set.ramps.flatMap(r => r.to?.map(t => t.via) ?? []); ok(via.filter(v => v === 'spine').length === 2 && via.filter(v => v === 'hip').length === 2, 'the spine and the hip');
}
/** The park has what the plan asks for, the start is clear, and every gap can be reached. */
export function theParkHasOneOfEverything() {
  for (const k of ['quarter', 'bank', 'bowl', 'roll-in']) ok(B.set.ramps.some(r => r.kind === k), `no ${k}`); for (const k of ['curb', 'ledge', 'rail', 'coping', 'bench', 'wire']) ok(B.set.rails.some(r => r.kind === k), `no ${k}`); ok(new Set(B.set.gaps.map(g => g.id)).size === B.set.gaps.length && B.set.gaps.length >= 6, 'gaps');
  const h = mesh.ball([START.pos[0], 1, START.pos[2]], [START.pos[0], 1, START.pos[2] + 60], .5); ok(!h, 'the speed lane is blocked'); for (const g of B.set.gaps) for (const b of [g.from, g.to]) { ok(b.slice(0, 3).every((v, i) => v < b[i + 3]), `${g.id} has an empty box`); const c: Vec3 = [(b[0] + b[3]) / 2, b[4] - .05, (b[2] + b[5]) / 2]; ok(!buried(c), `${g.id} is inside something`); ok(mesh.gaps(c).includes(g), `${g.id} is not found`); }
}
/** Rolling along the floor and leaving a wall are not hits; pushing into them is. */
export async function touchingIsNotHitting() {
  const { w, r } = await rapier(); for (const s of [mesh, r]) { const at: Vec3 = [27, .2, 0]; ok(!s.ball(at, [27, .2, 4], .2), 'the floor stops a rolling ball'); ok(!s.ball(at, [27, 2, 0], .2), 'the floor holds on'); const d = s.ball([27, 1, 0], [27, -1, 0], .2)!; ok(Math.abs(d.dist - .8) < 1e-3 && d.normal[1] > .999 && Math.abs(d.point[1]) < 1e-3 && d.what === 'ground', 'the floor'); const e = s.ray([27, 1, 0], [1, 0, 0], 20)!; ok(Math.abs(e.dist - 5) < 1e-3 && e.normal[0] < -.999 && e.what === 'wall', 'the wall'); ok(s.ball([27, .1, 0], [27, .1, 0], .2)?.dist === 0, 'a ball standing in the floor'); } w.free();
}
/** A ball lying on a ramp or on the floor, a hair too deep, rolls across the joins between triangles without a bump, in both spaces and also far from the middle of the map. */
export async function jointsDoNotCatch() {
  const { w, r } = await rapier(), q = random(31); let n = 0; for (let i = 0; i < 3000; i++) {
    const g = mesh.ray([(q() * 2 - 1) * 30, 4.4, (q() * 2 - 1) * 58], [0, -1, 0], 6); if (!g || g.what !== 'ground') continue; const R = .1 + q() * .2, sink = R - q() * 1e-3, m = g.normal, a = q() * 6.2832, t0: Vec3 = [Math.cos(a), 0, Math.sin(a)], k = t0[0] * m[0] + t0[2] * m[2], t = t0.map((v, j) => v - m[j] * k), c = g.point.map((v, j) => v + m[j] * sink) as unknown as Vec3; if (mesh.ball(c, c, R)!.ramp !== g.ramp || Math.hypot(...mesh.ball(c, c, R)!.normal.map((v, j) => v - m[j])) > 1e-3) continue; /* beside something else */
    n++; for (const s of [mesh, r]) { const h = s.ball(c, c.map((v, j) => v + t[j] * .15) as unknown as Vec3, R); ok(!h || Math.abs(h.normal.reduce((o, v, j) => o + v * m[j], 0)) < .9995, `caught at ${f(c)}, ${h?.dist}, ${h && f(h.normal)}`); } } w.free(); ok(n > 1500, `only ${n}`); return `${n} rolls`;
}
/** Cars and props are things, by the game's own collision groups, and the rider's body is never hit. */
export async function looseThingsAreTold() {
  await RAPIER.init(); const w = new RAPIER.World({ x: 0, y: 0, z: 0 }), put = (x: number, g: number) => w.createCollider(RAPIER.ColliderDesc.cuboid(.5, .5, .5).setTranslation(x, 0, 0).setCollisionGroups((g << 16 | 0xffff) >>> 0)), me = put(0, CG.CHAR); put(3, CG.CAR); put(6, CG.PROP); put(9, CG.BUILD); w.step(); const s = new RapierSpace(RAPIER, w, { skip: c => c.handle === me.handle });
  for (const [x, k] of [[0, 'thing'], [4, 'thing'], [7, 'wall']] as const) { const h = s.ray([x, 0, 0], [1, 0, 0], 5)!; ok(h.what === k && Math.abs(h.dist - (x ? 1.5 : 2.5)) < 1e-3, `from ${x}: ${h.what} at ${h.dist}`); } w.free();
}
/** Rails are found by their nearest point, are the same object every time, and go when their set goes. */
export function setsComeAndGo() {
  const t = new Things(), s: SkateSet = { v: 1, rails: [{ id: 'a', kind: 'curb', p: [0, 0, 0, 40, 0, 0] }], ramps: [], gaps: [] }; t.put('one', s); ok(t.rails([20, 1, 0], 1.01).length === 1 && !t.rails([20, 1, 0], .9).length && !t.rails([42, 0, 0], 1.5).length, 'reach'); ok(t.rails([1, 0, 0], 1)[0] === t.rails([39, 0, 0], 1)[0], 'a new object each time'); t.drop('one'); ok(!t.rails([20, 0, 0], 5).length, 'still there');
}
/** Files come in near the player and go behind, one that is lost is asked for again, and a town with none is no error. */
export async function theMapStreams() {
  const T = new Things(), asked: string[] = []; let fail = true; const files: Record<string, unknown> = { 'index.json': { v: 1, sets: { '0_0': [0, 0, 128, 128], '1_0': [128, 0, 256, 128], '5_0': [640, 0, 768, 128] } } }, one = (n: string): SkateSet => ({ v: 1, rails: [{ id: n, kind: 'curb', p: [0, 0, 0, 1, 0, 0] }], ramps: [], gaps: [] });
  const m = new SkateMap(T, '', async u => { asked.push(u); if (u === '1_0.json' && fail) { fail = false; throw new Error('lost'); } return files[u] ?? one(u); }); ok(await m.init(), 'index'); await m.update(100, 60); ok(T.names().join() === 'map/0_0', `${T.names()}`); await m.update(101, 60); ok(asked.length === 3, 'asked without moving'); await m.update(110, 60); ok(T.names().length === 2, 'the lost file did not come back'); await m.update(600, 60); ok(T.names().join() === 'map/5_0', `kept ${T.names()}`);
  ok(!await new SkateMap(T, '', async () => { throw new Error('404'); }).init(), 'no index');
}
/** Questions are cheap enough to ask many times in each of the 120 steps a second. */
export function askingIsCheap() { const q = random(9), t = performance.now(), n = 20000; for (let i = 0; i < n; i++) { const p: Vec3 = [(q() * 2 - 1) * 30, 1 + q() * 2, (q() * 2 - 1) * 58]; mesh.ray(p, [0, -1, 0], 4); if (i % 4 === 0) { mesh.ball(p, [p[0] + .15, p[1], p[2]], .3); mesh.rails(p, 1); } } const us = (performance.now() - t) / n * 1000; ok(us < 60, `${us.toFixed(1)} microseconds each`); return `${us.toFixed(1)} microseconds each`; }
