/** Homes to rent above the shops downtown. Go in at the street door, put furniture where you like, and sit on it. While online, an open home can be visited by the others there. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G, angDiff } from '../../../core/ctx';
import { saving, type SaveState } from '../../../core/state';
import { book } from '../../../net/book';
import { CG, grp } from '../../../world/world';
import { usd } from '../../../game/econ';
import type { Prompt } from '../../../game/game';
import { THINGS as FULL, type HomeView, type Placed } from '../../../../server/market.js';
import type { Mark, Thing } from '../town';
import { nowMs } from '../life/life';
import { drop, furniture, room, sign } from './models';
import { online } from './online';
import { page } from './pier';
import { BACK, doorX, earned, fits, foot, FOREVER, frame, HOMES, into, kitchen, out, owns, PIECES, settle, TURN, under, type Frame, type Unit } from './rooms';
import { give, T } from './save';

export const WEEK = 7 * 864e5; const AHEAD = 4 * WEEK;
export const paid = () => { const h = T().home; return !!h && h.until > nowMs(); };
interface Stay { i: number; u: Unit; f: Frame; /** Whose: '' for the player's own or an empty one being looked at. */ of: string; own: boolean; v: HomeView; g: THREE.Group; items: THREE.Object3D[]; walls: RAPIER.Collider[]; cols: RAPIER.Collider[] }
/** The save as it is written while furniture is being carried: what is in hand counts as in storage, so closing the page with a sofa in your arms does not lose the sofa. */
export function stowed(s: SaveState, hold: { k: string; on: { k: string }[] } | null): SaveState { if (!hold || s !== G.s /* online: the save on this computer has other things in it */ || !s.trade) return s; const have = { ...s.trade.have }; for (const q of [hold, ...hold.on]) give(have, q.k, 1); return { ...s, trade: { ...s.trade, have } }; }
class Homes implements Thing {
  in: Stay | null = null; /** Being carried: what, how far it is turned, and where it would stand. */ hold: { k: string; r: number; c: number; at: Placed; ok: boolean; g: THREE.Object3D; /** What stands on it, as far as it is from its middle when it is not turned. */ on: Placed[] } | null = null; private pad?: THREE.Mesh; private busy = false; private hid = new Set<string>(); private sat = -1;
  init() {
    HOMES.forEach((u, i) => { const [x, z, yaw] = u.door, s = sign([['FOR RENT', '#ffd95e'], [u.n.toUpperCase(), '#ffffff'], [`${usd(u.rent)} a week, or ${usd(u.usd)}`, '#ffffff']], .9, .62, '#2f4a3a', 384), g = new THREE.Group(), p = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.5, .06), new THREE.MeshStandardMaterial({ color: '#f3efe6' })); p.position.set(0, .75, -.04); s.position.set(0, 1.2, 0); p.castShadow = true; const b = s.clone(); b.rotation.y = Math.PI; b.position.z = -.08; g.add(p, s, b); const sx = x + Math.cos(yaw) * 1.5, sz = z - Math.sin(yaw) * 1.5; g.position.set(sx, G.world.T.at(sx, sz), sz); g.rotation.y = yaw + Math.PI; g.name = 'home:' + i; G.scene.add(g); });
    this.pad = new THREE.Mesh(new THREE.BoxGeometry(1, .015, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: .45, depthWrite: false })); this.pad.visible = false; G.scene.add(this.pad); online.onState = () => void this.heard(); book.busy.push(() => !!this.hold); const view = saving.view; saving.view = s => stowed(view(s), this.hold); book.swapped.push(() => { if (this.hold) { drop(this.hold.g); this.hold = null; this.pad!.visible = false; } if (this.in?.own) void this.leave(); });
    // indoors the ride key moves furniture, and nobody gets a skateboard out
    const V = G.veh, near = V.nearest.bind(V), ride = V.enter.bind(V); V.nearest = () => this.in ? this.second() : near(); V.enter = (...a) => { if (!this.in) ride(...a); };
    // indoors: no rain or snow past the camera, and lamplight after dark
    const sky = G.world.sky, was = sky.update.bind(sky); sky.update = (...a) => { was(...a); if (!this.in) return; const q = sky as unknown as { rain: THREE.Object3D; flakes: { mesh?: THREE.Object3D } }; q.rain.visible = false; if (q.flakes.mesh) q.flakes.mesh.visible = false; const n = sky.night; sky.hemi.intensity = Math.max(sky.hemi.intensity, .55 + n * .55); if (n > .3) sky.hemi.color.lerp(LAMP, n * .7); };
  }
  // ---------------- in and out
  prompts(L: Prompt[]) {
    const P = G.player, p = P.p, s = this.in; if (!s) { if (P.mode !== 'foot') return; const i = HOMES.findIndex(u => Math.hypot(u.door[0] - p.x, u.door[1] - p.z) < 2.6); if (i >= 0) L.push({ label: T().home?.unit === i && paid() ? `Go home · ${HOMES[i].n}` : HOMES[i].n, go: () => void this.door(i), d: .4 }); return; }
    if (P.mode === 'sit') return; const [x, z] = into(s.f, p.x, p.z), h = this.hold; if (h) { L.push({ label: h.ok ? `Put down the ${PIECES[h.k].n.toLowerCase()}` : 'No room for it here', go: () => this.put(), d: -3 }); return; }
    if (Math.hypot(x - doorX(s.u), z + s.u.d / 2 - .4) < 1.3) L.push({ label: 'Leave', go: () => void this.leave(), d: -1 });
    const n = this.near(), q = s.v.items[n]; if (q && PIECES[q.k].sit) L.push({ label: q.k === 'bed' ? 'Sit on the bed' : 'Sit down', go: () => this.sit(n), d: .3 });
  }
  /** The piece of furniture the player is at and facing, or -1. */
  private near() {
    const s = this.in!, P = G.player, [x, z] = into(s.f, P.p.x, P.p.z); let best = -1, bd = 9;
    s.v.items.forEach((q, i) => { const e = PIECES[q.k]; if (!e) return; const dx = q.x - x, dz = q.z - z, off = Math.abs(angDiff(P.yaw - s.f.yaw, Math.atan2(dx, dz))), d = e.small ? Math.hypot(dx, dz) - .7 + off * .9 /* looked straight at, before what it stands on */ : Math.hypot(dx, dz) - Math.max(e.w, e.d) / 2 + off * .3 + (e.flat ? .8 : 0); if (d < 1.25 && d < bd) { bd = d; best = i; } }); return best;
  }
  /** What the ride key does at home: turns what is in hand, or picks up what the player is at. */
  private second() { const s = this.in!, h = this.hold; if (h) return PIECES[h.k].wall ? null : { label: 'Turn it', go: () => { h.r += TURN; } }; const n = s.own && G.player.mode === 'foot' ? this.near() : -1; return n < 0 ? null : { label: `Move the ${PIECES[s.v.items[n].k].n.toLowerCase()}`, go: () => this.lift(n) }; }
  private async door(i: number) {
    if (this.busy) return; const u = HOMES[i], h = T().home, mine = h?.unit === i, O: [string, () => void][] = []; if (mine && paid()) O.push(['Go in', () => void this.enter(i, '')]); else if (mine) O.push([`Pay a week, ${usd(u.rent)}, and go in`, () => { if (this.pay()) void this.enter(i, ''); }]); else O.push([`Rent it, ${usd(u.rent)} a week`, () => void this.rent(i)], [`Buy it, ${usd(u.usd)}`, () => void this.rent(i, true)], ['Look around first', () => void this.enter(i, 'tour')]);
    if (online.on) for (const q of online.st.homes) if (q.unit === i && q.pid !== G.net.pid && !G.others.blocked.has(q.pid)) O.push([`Visit ${G.net.members.get(q.pid)?.name ?? 'a neighbor'}`, () => void this.enter(i, q.pid)]);
    if (O.length === 1 && mine && paid()) { O[0][1](); return; } const n = await G.ui.choose(u.n, [...O.slice(0, 7).map(o => o[0]), 'Not now']); O[n]?.[1]();
  }
  /** Signs for a home. Anything from the old one is packed up and comes along. */
  private async rent(i: number, buy = false) {
    const t = T(), u = HOMES[i], old = t.home; if (old) { const back = owns(old) ? Math.round(HOMES[old.unit].usd * BACK) : 0, n = await G.ui.choose(back ? `Sell ${HOMES[old.unit].n} for ${usd(back)} and move?` : `Move out of ${HOMES[old.unit].n}?`, [back ? 'Sell and move' : 'Move', 'Stay there']); if (n) return; } if (!G.econ.spend(buy ? u.usd : u.rent, buy ? `Bought ${u.n}` : `A week at ${u.n}`, { t: buy ? 'own' : 'rent', i })) return; if (old && owns(old)) G.econ.money(Math.round(HOMES[old.unit].usd * BACK), `Sold ${HOMES[old.unit].n}`, false); if (old) for (const q of old.items) give(t.have, q.k, 1);
    t.home = { unit: i, until: buy ? FOREVER : nowMs() + WEEK, wall: 0, floor: 0, open: false, items: [] }; if (!G.s.stats.homes) { G.econ.xp(80, false); give(t.have, 'bed', 1); give(t.have, 'chair', 1); } G.s.stats.homes = (G.s.stats.homes ?? 0) + 1; void G.game.save(); await this.enter(i, ''); page.at = 'home'; G.ui.banner('Home', `${u.n} is yours${buy ? ' for good' : ' for a week'}.${G.s.stats.homes === 1 ? ' The last tenant left a bed and a chair.' : ''} Furnish it from the Harbor app on your phone.`, true);
  }
  /** Pays for another week, up to four ahead. */
  pay() { const h = T().home; if (!h || owns(h)) return false; const u = HOMES[h.unit], now = nowMs(), from = Math.max(now, h.until); if (from + WEEK > now + AHEAD + 6e4) { G.ui.toast('You are paid up a month ahead already.', 'note'); return false; } if (!G.econ.spend(u.rent, `Rent, ${u.n}`, { t: 'week' })) return false; h.until = from + WEEK; void G.game.save(); G.ui.redial('trade'); return true; }
  /** Buys the home the player rents already. */
  own() { const h = T().home; if (!h || owns(h)) return; const u = HOMES[h.unit]; if (!G.econ.spend(u.usd, `Bought ${u.n}`, { t: 'own', i: h.unit })) return; h.until = FOREVER; void G.game.save(); G.ui.redial('trade'); G.ui.banner('Yours for good', `${u.n} is yours. No more rent.`, true); }
  async enter(i: number, of: string) {
    if (this.busy || this.in) return; this.busy = true; try {
      const u = HOMES[i], me = T().home; let v: HomeView = { unit: i, wall: 0, floor: 0, open: false, items: [] }; if (!of && me) v = me; if (of && of !== 'tour') { const r = await online.enter(of); if (!r.ok || !r.home) { G.ui.toast('Nobody is answering.', 'note'); return; } v = r.home; } else if (!of) void online.enter(G.net.pid);
      G.player.speed = 0; G.game.scene = true; G.snd.ui('open'); await G.ui.fade(true); const f = frame(u), s: Stay = this.in = { i, u, f, of: of === 'tour' ? '' : of, own: !of, v, g: room(u, v), items: [], walls: [], cols: [] }; G.scene.add(s.g); this.shell(s); this.furnish(); const [x, z] = out(f, doorX(u) - .3, -u.d / 2 + 2.5); G.player.teleport(x, f.y + .02, z, f.yaw); G.player.cy = f.yaw + Math.PI; G.player.cp = .22; G.player.want = 2.4;
    } finally { G.game.scene = false; this.busy = false; void G.ui.fade(false); }
  }
  async leave() { const s = this.in; if (!s || this.busy) return; this.busy = true; G.game.scene = true; G.snd.ui('close'); await G.ui.fade(true); try { const [x, z, yaw] = s.u.door; this.clear(); G.player.teleport(x, G.world.T.at(x, z) + .1, z, yaw + Math.PI); G.player.cy = yaw; G.player.want = 4.2; } finally { G.game.scene = false; this.busy = false; void G.ui.fade(false); } }
  /** Takes the room away. Whatever was being carried goes into storage. */
  private clear() { const s = this.in; if (!s) return; this.store(); this.in = null; this.sat = -1; for (const c of [...s.walls, ...s.cols]) G.phys.removeCollider(c, false); drop(s.g); if (G.net.on) void online.enter(null); void G.game.save(); }
  /** Floor, walls and ceiling to bump into. The windows are solid. */
  private shell(s: Stay) { const { w, d, h } = s.u, t = .5, [kl, kd] = kitchen(s.u); for (const [x, y, z, a, b, c] of [[0, -t / 2, 0, w + 1, t, d + 1], [0, h + t / 2, 0, w + 1, t, d + 1], [-w / 2 - t / 2, h / 2, 0, t, h, d + 1], [w / 2 + t / 2, h / 2, 0, t, h, d + 1], [0, h / 2, -d / 2 - t / 2, w + 1, h, t], [0, h / 2, d / 2 + t / 2, w + 1, h, t], [-w / 2 + kl / 2, h / 2, -d / 2 + kd / 2, kl, h, kd] /* to the ceiling, so the camera stays out of the fridge and the cupboards */]) s.walls.push(this.solid(s.f, x, y, z, a, b, c, 0, CG.BUILD)); }
  private solid(f: Frame, x: number, y: number, z: number, w: number, hh: number, d: number, r: number, g: number) { const [X, Z] = out(f, x, z), a = (f.yaw + r) / 2; return G.phys.createCollider(G.R.ColliderDesc.cuboid(w / 2, hh / 2, d / 2).setTranslation(X, f.y + y, Z).setRotation({ x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }).setCollisionGroups(grp(g, 0xffff))); }
  /** Stands the furniture where it goes. */
  private furnish() { const s = this.in!; for (const m of s.items) drop(m); for (const c of s.cols) G.phys.removeCollider(c, false); s.items = []; s.cols = []; for (const q of s.v.items) { const e = PIECES[q.k]; const m = e ? furniture(q.k, q.c) : new THREE.Object3D(); m.position.set(q.x, foot(q, s.v.items), q.z); m.rotation.y = q.r; s.g.add(m); s.items.push(m); if (e && !e.flat && !e.wall && !e.small) s.cols.push(this.solid(s.f, q.x, e.h / 2, q.z, Math.max(.1, e.w - .08), e.h, Math.max(.1, e.d - .08), q.r, CG.PROP)); } }
  /** New walls or floor: the room is built again around the player. */
  repaint() { const s = this.in; if (!s) return; const g = s.g; s.items = []; for (const c of s.cols) G.phys.removeCollider(c, false); s.cols = []; s.g = room(s.u, s.v); G.scene.add(s.g); drop(g); this.furnish(); const h = this.hold; if (h) s.g.add(h.g = this.model(h.k, h.c, h.on)); }
  /** A thing with what stands on it. */
  private model(k: string, c: number, on: Placed[]) { const g = new THREE.Group(); g.add(furniture(k, c)); for (const q of on) { const m = furniture(q.k, q.c); m.position.set(q.x, PIECES[k].top ?? 0, q.z); m.rotation.y = q.r; g.add(m); } return g; }
  /** The shared state changed: put out of a home that closed, or shown its new furniture. */
  private async heard() { const s = this.in; if (!s?.of) return; if (online.room(G.net.pid) !== s.of) { if (!this.busy) { G.ui.toast('The door has closed behind you. Thanks for coming.', 'note'); await this.leave(); } return; } const r = await online.enter(s.of); if (r.ok && r.home && this.in === s && JSON.stringify(r.home) !== JSON.stringify(s.v)) { s.v = r.home; this.repaint(); } }
  // ---------------- furniture
  private changed() { online.home(); G.ui.redial('trade'); void G.game.save(); }
  /** Takes a thing out of storage and into the player's hands. */
  carry(k: string) { const s = this.in, t = T(); if (!s?.own || this.hold) return; const from = t.have[k] ? t.have : (t.store as Record<string, number>)[k] ? t.store as Record<string, number> : null; if (!from) return; if (s.v.items.length >= FULL) { G.ui.toast('It is full. Put something away first.', 'note'); return; } give(from, k, -1); this.take(k, Math.round(((G.player.yaw - s.f.yaw) + Math.PI) / TURN) * TURN); }
  private lift(i: number) { const s = this.in!, q = s.v.items[i]; if (!q || this.hold) return; const c = Math.cos(q.r), k = Math.sin(q.r), on = s.v.items.filter(o => under(o, s.v.items) === q); s.v.items = s.v.items.filter(o => o !== q && !on.includes(o)); this.mine(); this.furnish(); this.take(q.k, q.r, q.c, on.map(o => { const x = o.x - q.x, z = o.z - q.z; return { ...o, x: x * c - z * k, z: x * k + z * c, r: o.r - q.r }; })); }
  /** The room and the save hold one list. */
  private mine() { const h = T().home; if (h && this.in?.own) h.items = this.in.v.items; }
  private take(k: string, r: number, c = 0, on: Placed[] = []) { const s = this.in!, g = this.model(k, c, on); s.g.add(g); this.hold = { k, r, c, on, at: { k, x: 0, z: 0, r }, ok: false, g }; if (!G.s.stats.moved) { G.s.stats.moved = 1; G.ui.toast(`Walk it to where you want it. ${G.input.label('use')} puts it down, ${G.input.label('ride')} turns it.`, 'note', PIECES[k].n); } }
  private put() { const s = this.in, h = this.hold; if (!s || !h) return; if (!h.ok) { G.snd.ui('bad'); return; } s.v.items.push(...this.all()); drop(h.g); this.hold = null; this.pad!.visible = false; G.snd.ui('good'); this.furnish(); this.changed(); }
  /** What is in hand and what stands on it, where they would go. */
  private all(): Placed[] { const h = this.hold!, a = h.at, c = Math.cos(a.r), k = Math.sin(a.r); return [{ ...a }, ...h.on.map(o => ({ ...o, x: a.x + o.x * c + o.z * k, z: a.z - o.x * k + o.z * c, r: angDiff(0, o.r + a.r) }))]; }
  /** Dyes what is in hand. */
  dye(c: number) { const h = this.hold, s = this.in; if (!h || !s || !PIECES[h.k].dye) return; h.c = c; drop(h.g); s.g.add(h.g = this.model(h.k, c, h.on)); }
  /** Puts what is in hand into storage. */
  store() { const h = this.hold; if (!h) return; drop(h.g); this.hold = null; this.pad!.visible = false; give(T().have, h.k, 1); for (const o of h.on) give(T().have, o.k, 1); this.changed(); }
  buy(k: string) { const p = PIECES[k]; if (!p || p.shop || p.earn || !G.econ.spend(p.usd, p.n, { t: 'piece', k })) return; give(T().have, k, 1); G.ui.redial('trade'); void G.game.save(); }
  /** Takes a keepsake home, once. */
  claim(k: string) { if (!earned(G.s.stats, k) || this.has(k)) return; void book.act({ t: 'keep', k }); give(T().have, k, 1); G.snd.ui('good'); G.ui.redial('trade'); void G.game.save(); }
  has(k: string) { const t = T(); return !!t.have[k] || !!t.home?.items.some(q => q.k === k) || this.hold?.k === k || !!this.hold?.on.some(q => q.k === k); }
  style(o: Partial<Pick<HomeView, 'wall' | 'floor' | 'open'>>) { const h = T().home; if (!h) return; Object.assign(h, o); if (this.in?.own) { this.in.v = h; if (o.open === undefined) this.repaint(); } this.changed(); }
  private sit(i: number) { const s = this.in!, q = s.v.items[i], e = PIECES[q.k], [hh, fwd] = e.sit!, [X, Z] = q.k === 'bed' ? out(s.f, q.x + Math.cos(q.r) * fwd * .9, q.z - Math.sin(q.r) * fwd * .9) : out(s.f, q.x + Math.sin(q.r) * fwd, q.z + Math.cos(q.r) * fwd); this.sat = i; G.player.sit(X, s.f.y + hh - .46, Z, s.f.yaw + q.r + (q.k === 'bed' ? Math.PI / 2 : 0)); }
  update() {
    this.sight(); const s = this.in, P = G.player; if (!s) return; const [x, z] = into(s.f, P.p.x, P.p.z);
    if (this.sat >= 0 && P.mode === 'foot') { const q = s.v.items[this.sat]; this.sat = -1; if (q) { const e = PIECES[q.k], a = q.r + (q.k === 'bed' ? Math.PI / 2 : 0), k = (q.k === 'bed' ? e.w : e.d) / 2 + .42, W = s.u.w / 2 - .35, D = s.u.d / 2 - .35, [X, Z] = out(s.f, Math.max(-W, Math.min(W, q.x + Math.sin(a) * k)), Math.max(-D, Math.min(D, q.z + Math.cos(a) * k))); P.teleport(X, s.f.y + .02, Z); } }
    if (!this.busy && (Math.abs(x) > s.u.w / 2 + 1 || Math.abs(z) > s.u.d / 2 + 1 || P.p.y < s.f.y - 1.5 || P.p.y > s.f.y + s.u.h)) { this.clear(); return; } // carried off by a teleport or a car service
    const d = s.u.door; G.s.x = d[0]; G.s.z = d[1]; G.s.y = G.world.T.at(d[0], d[1]); // the save wakes up on the sidewalk, never inside a wall
    const h = this.hold; if (h) { const a = P.yaw - s.f.yaw, e = PIECES[h.k], k = .75 + Math.min(e.w, e.d) / 2, high = PIECES[h.k].small; h.at = settle(s.u, h.k, x + Math.sin(a) * (e.wall ? 1.6 : k), z + Math.cos(a) * (e.wall ? 1.6 : k), h.r, h.c); const up = high ? foot(h.at, s.v.items) : 0, L = this.all(); h.ok = L.every((q, i) => fits(s.u, q, [...s.v.items, ...L.filter((_, j) => j !== i)])); h.g.position.set(h.at.x, up + (up ? .02 : .06), h.at.z); h.g.rotation.y = h.at.r; const p = this.pad!, [X, Z] = out(s.f, h.at.x, h.at.z); p.visible = true; p.position.set(X, s.f.y + up + .03, Z); p.rotation.y = s.f.yaw + h.at.r; p.scale.set(e.w, 1, Math.max(.1, e.d)); (p.material as THREE.MeshBasicMaterial).color.set(h.ok ? '#6fd08c' : '#ff5a4a'); }
  }
  /** Two players can be in the same room on the map and in different homes. Only those in the same one see each other. */
  private sight() { const me = this.in && !this.in.of && !this.in.own ? '-' : online.on ? online.room(G.net.pid) : ''; for (const o of G.others.map.values()) { const r = online.on ? online.room(o.info.pid) : '', no = r !== me && !!(r || me && o.dist < 30), was = this.hid.has(o.info.pid); if (no) { this.hid.add(o.info.pid); o.taken = true; o.seen = false; if (o.person) o.person.root.visible = false; } else if (was) { this.hid.delete(o.info.pid); o.taken = false; } } }
  marks(): Mark[] { const h = T().home; return HOMES.map((u, i) => ({ x: u.door[0], z: u.door[1], n: h?.unit === i ? `Home · ${u.n}` : `For rent · ${u.n}`, c: h?.unit === i ? '#7fe0a0' : '#b8a4e8', done: !!h && h.unit !== i })); }
}
const LAMP = new THREE.Color('#ffdcae');
export const homes = new Homes();
