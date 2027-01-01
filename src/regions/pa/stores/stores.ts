/** The stores you can walk into, while the game runs: their rooms are built as you come near and taken down as you leave, their doors slide open, their people stand inside, and their tills sell things.
 *  Barber's place in the game loop is free outside the campus (src/regions/campus.ts), so the set-up, prompts, map marks and each frame's work are called from there. */
import type RAPIER from '@dimforge/rapier3d-compat';
import { G } from '../../../core/ctx';
import { CAST } from '../../../game/data';
import { SHOP } from '../../../game/econ.data';
import { usd } from '../../../game/econ';
import type { Prompt } from '../../../game/game';
import { manifest } from '../../../npc/chars';
import { fullName } from '../../../npc/crowd';
import { CG, grp } from '../../../world/world';
import { paLooks } from '../people';
import { jail } from '../police/jail';
import { alive, type Alive } from './alive';
import { build, GAP, type Built } from './build';
import { SHOPPERS, STAFF, VISITORS, WARES } from './goods';
import type { Layout, Spot } from './layout';
import { Tipsy } from './drinks';
import { COUNTERS, STORE_NAMES } from './names';
import { strips, toLocal, toWorld, within, yawOf, type Frame } from './plans';
import { OPEN } from './ready';

/** Metres from a store at which it is built, and at which it is taken down again. */
const NEAR = 130, FAR = 165;
interface Store { L: Layout; f: Frame; y: number; ceil: number; made?: Built; alive?: Alive; walls: RAPIER.Collider[]; open: number; staffed: boolean; been?: boolean }
/** Filled when the map is read (ready.ts), before the game starts. */
const list = (): Store[] => OPEN as Store[]; let here: Store | undefined;
/** Where the player stood before sitting down, to stand there again: seats have tables and other seats right in front of them. */
let stood: { x: number; y: number; z: number; sx: number; sz: number } | undefined;

const tipsy = new Tipsy();
const was = { x: 0, z: 0, t: 0 };

/** Every store's door on the map. */
export const storeMarks = (): [number, number, string][] => list().map(s => [s.f.x, s.f.z, s.L.name]);
/** The store the player stands in. */
export const inStore = () => here?.L;

const room = (s: Store, x: number, z: number) => { const [u, v] = toLocal(s.f, x, z); return within(s.L.plan, u, v); };
function make(s: Store) {
  const b = s.made = build(s.L, s.ceil, list().indexOf(s) + 1), yaw = Math.atan2(-s.f.uz, s.f.ux), q = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
  b.group.position.set(s.f.x, s.y + .02, s.f.z); /* the ground just under the floor must not show through it */ s.alive = alive(s.L); if (s.alive) b.group.add(s.alive.group); G.scene.add(b.group);
  // people walk on the levelled ground itself. This lies a finger under it, for the edges, where the ground outside may pull it down; in small squares, since a runner's feet keep catching on one big box
  for (const e of strips(s.L.plan)) { const [u0, u1, v0, v1] = [e.a - .2, e.b + .2, e.v0 ? e.v0 - .2 : -.5, e.v1 + .2], nu = Math.ceil((u1 - u0) / 2), nv = Math.ceil((v1 - v0) / 2), V: number[] = [], I: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, z] = toWorld(s.f, u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv); V.push(x, s.y - .01, z); if (i < nu && j < nv) { const k = j * (nu + 1) + i; I.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); } } s.walls.push(G.phys.createCollider(G.R.ColliderDesc.trimesh(new Float32Array(V), new Uint32Array(I)).setCollisionGroups(grp(CG.BUILD, 0xffff)).setFriction(.9))); }
  for (const c of b.boxes) { const [x, z] = toWorld(s.f, c.u, c.v); s.walls.push(G.phys.createCollider(G.R.ColliderDesc.cuboid(c.hu, c.hy, c.hv).setTranslation(x, s.y + c.y, z).setRotation(q).setCollisionGroups(grp(CG.BUILD, 0xffff)).setFriction(.9))); }
}
function unmake(s: Store) { if (s.made) { G.scene.remove(s.made.group); s.made.dispose(); s.alive?.dispose(); s.made = s.alive = undefined; } for (const c of s.walls) G.phys.removeCollider(c, false); s.walls = []; }
/** Puts the store's people in place, or sends them home. */
function staff(s: Store, on: boolean) {
  s.staffed = on; const looks = on ? paLooks(16, manifest) : [], k = list().indexOf(s);
  s.L.people.forEach((q, i) => {
    const id = `${s.L.plan.id}-${q.id}`; if (!on) { G.crowd.removeActor(id); return; }
    const w = STAFF[id], look = { ...looks[(k * 5 + i * 3) % looks.length] }, [x, z] = toWorld(s.f, q.u, q.v), n = k * 40 + i + 7; if (w) { look.tint = s.L.trim; look.wear = undefined; }
    const V = VISITORS[s.L.plan.id]; CAST[id] ??= w ? { ...w, look, at: '' } : { n: fullName(n), role: V?.role ?? 'Shopping', look, at: '', chat: (V?.chat ?? SHOPPERS).filter((_, j) => (j + i + k) % 2 === 0) };
    const d = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const)[q.r]; G.crowd.setActor({ id, name: CAST[id].n, look, x, z, y: s.y, yaw: yawOf(s.f, d[0], d[1]), anim: q.anim });
  });
}
/** Shoppers with somewhere to go walk up and down their aisle once the crowd has given them a body. */
function pace(s: Store) { for (const q of s.L.people) if (q.to) { const a = G.crowd.actors.find(e => e.id === `${s.L.plan.id}-${q.id}`); if (a?.n && !a.n.spot) { a.n.spot = { x: a.x, y: s.y, z: a.z, yaw: a.yaw, kind: 'walk', path: [toWorld(s.f, q.to[0], q.to[1]), toWorld(s.f, q.u, q.v)] }; a.n.pi = 0; } } }

/** Every frame, after the sky has set the light. */
export function updateStores() {
  jail.light();
  // a few drinks make the view lean, unless moving pictures are turned down in the settings
  if ((G.player.mode === 'foot' || G.player.mode === 'sit') && G.set.shake && !G.set.calm) { const [a, b] = tipsy.lean(G.t); if (a || b) { G.cam.rotateZ(a); G.cam.rotateX(b); } }
  const P = G.player.p; here = undefined; if (stood && G.player.mode !== 'sit') { if (G.player.mode === 'foot' && Math.hypot(P.x - stood.sx, P.z - stood.sz) < 1.5) G.player.teleport(stood.x, stood.y, stood.z); stood = undefined; }
  // furnishing a store takes a tenth of a second: one a frame at most, and none in passing at speed, where nobody sees through the windows anyway
  const dt = G.t - was.t, rush = dt > 0 && Math.hypot(P.x - was.x, P.z - was.z) > 14 * dt; was.x = P.x; was.z = P.z; was.t = G.t; let busy = false;
  for (const s of list()) {
    const d = Math.max(0, -room(s, P.x, P.z)); if (d > FAR) { if (s.made) unmake(s); if (s.staffed) staff(s, false); continue; }
    if (!s.made) { if (d < (rush ? 25 : NEAR) && !busy) { make(s); busy = true; } else continue; } const b = s.made!, near = d < 45; if (near !== s.staffed && (near || d > 60)) staff(s, near); if (near) pace(s);
    // the doors slide behind the glass beside them for anyone within a few steps
    const at = (x: number, y: number, z: number) => { const [u, v] = toLocal(s.f, x, z); return Math.hypot(u * .8, v) < 3.4 && Math.abs(y - s.y) < 2.5; }, want = at(P.x, P.y, P.z) || [...G.others.map.values()].some(o => o.s && at(o.x, s.y, o.z)) ? 1 : 0; if (want && s.open < .02 && d < 4 && !s.L.plan.arch) G.snd.ui('open');
    s.open += (want - s.open) * .12; if (Math.abs(want - s.open) < .004) s.open = want; b.doors.forEach((o, i) => { const u = (i ? 1 : -1) * (GAP / 4 + s.open * (GAP / 2 - .06)); o.position.x = s.f.ux * u + s.f.vx * .1; o.position.z = s.f.uz * u + s.f.vz * .1; o.visible = true; });
    if (s.alive && d < 25) s.alive.update(Date.now() / 1000 % 86400);
    if (d === 0 && P.y > s.y - 1 && P.y < s.y + s.ceil) { here = s; if (!s.been) { s.been = true; G.ui.banner(s.L.name, STORE_NAMES[s.L.plan.id].line); G.econ.reward('place', 'store-' + s.L.plan.id); } }
  }
  // the camera can trail a step outside behind someone who has just walked in: it then looks past the closed doors, not through them
  if (here?.made) { const [, v] = toLocal(here.f, G.cam.position.x, G.cam.position.z); for (const o of here.made.doors) o.visible = v > .3; }
  const C = G.cam.position, dry = list().some(s => s.made && C.y < s.y + s.ceil + .3 && C.y > s.y - 1 && room(s, C.x, C.z) > -.1); if (dry) { const dark = here?.L.dark !== undefined && toLocal(here.f, P.x, P.z)[1] > here.L.dark; G.world.sky.shelter(); if (dark) { G.scene.environmentIntensity = .45; return; } if (here?.L.mood) { G.scene.environmentIntensity = here.L.mood.env * (1 + G.world.sky.night); return; } G.scene.environmentIntensity = Math.max(1.6, G.scene.environmentIntensity) + G.world.sky.night * 1.6; }
}
/** At a till, a counter, a seat, or something worth a look. */
export function storePrompts(L: Prompt[]) {
  const s = here; if (!s || G.player.mode !== 'foot') return; const P = G.player.p, [u, v] = toLocal(s.f, P.x, P.z);
  for (const q of s.L.spots) { const d = Math.hypot(q.u - u, q.v - v); if (d < (q.does === 'sit' ? 1.15 : 1.5)) L.push({ label: q.price ? `${q.label} (${usd(q.price)})` : q.label, d: d + (q.does === 'sit' ? .4 : 0), go: () => use(s, q) }); }
}
function use(s: Store, q: Spot) {
  if (q.does === 'look') { if (q.price && !G.econ.spend(q.price, `${s.L.name}: ${q.label.toLowerCase()}`)) return; const t = q.say![(Math.random() * q.say!.length) | 0]; G.ui.toast(t, 'note'); return; }
  if (q.does === 'sit') { const d = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const)[q.r ?? 0], [x, z] = toWorld(s.f, q.u, q.v); if ([...G.others.map.values()].some(o => o.s && Math.hypot(o.x - x, o.z - z) < .5)) { G.ui.toast('Somebody is sitting there.', 'warn'); return; } stood = { x: G.player.p.x, y: s.y + .05, z: G.player.p.z, sx: x, sz: z }; const yaw = yawOf(s.f, d[0], d[1]); G.player.sit(x, s.y, z, yaw); G.player.cy = yaw + Math.PI; return; }
  void buy(q.menu ?? s.L.plan.id, q.menu ? COUNTERS[q.menu] : s.L.name);
}
/** The till: pick something, pay, and hear about it. */
async function buy(k: keyof typeof WARES, name: string) {
  const M = G.s, L = WARES[k].map(w => { const i = w.id ? SHOP.find(e => e.id === w.id) : undefined; return { w, i, n: i?.n ?? w.n, price: i?.price ?? w.price ?? 0 }; }).filter(e => !e.w.id || e.i);
  const c = L[await G.ui.choose(k === 'library' ? 'Borrow a book. Bring it back someday.' : `${name} · you have ${usd(M.money)}`, [...L.map(({ i, w, n, price }) => `${n}${w.how === 'read' ? '' : ` · ${usd(price)}`}${i && M.owned.includes(i.id) ? ' · yours' : i && G.econ.level < i.lvl ? ` · level ${i.lvl}` : ''}`), 'Just looking'])]; if (!c) return;
  if (c.i && M.owned.includes(c.i.id)) { G.ui.toast('You already have that one.', 'note'); return; } if (c.i && G.econ.level < c.i.lvl) { G.ui.toast(`That one needs level ${c.i.lvl}.`, 'warn'); return; }
  if (c.w.how === 'read') { G.ui.toast(c.w.say!, 'note', c.n); return; }
  if (c.w.proof && !tipsy.served(G.t)) { tipsy.help(G.t); G.snd.water('gulp'); G.ui.toast('That is plenty for now. Here is a big glass of water, on the house. The bus stops nearby.', 'note', name); return; }
  if (!G.econ.spend(c.price, `${name}: ${c.n}`, c.i && { t: 'buy', id: c.i.id, w: `${name}: ${c.n}` })) return; if (c.i) { M.owned.push(c.i.id); G.gear.bought(c.i.id); G.ui.toast(`Bought: ${c.n}. ${c.i.note ?? ''}`); } else { G.ui.toast(c.w.say ?? 'Thank you, come again.', 'note', c.n); if (c.w.proof) tipsy.drink(G.t, c.w.proof); else if (c.w.how) tipsy.help(G.t); if (c.w.how === 'eat') setTimeout(() => G.snd.ui('eat'), 350); else if (c.w.how === 'drink') setTimeout(() => G.snd.water('gulp'), 350); } void G.game.save();
}
