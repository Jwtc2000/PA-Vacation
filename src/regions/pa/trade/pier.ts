/** The market on City Pier: the pier's own supply stand, a buyer for fish and crab, and six tables that players run. A table keeps selling to the town while its owner is off doing something else,
 *  and other players who are there can buy from it too. */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import { book } from '../../../net/book';
import { CG, grp } from '../../../world/world';
import { usd } from '../../../game/econ';
import type { Prompt } from '../../../game/game';
import { manifest } from '../../../npc/chars';
import type RAPIER from '@dimforge/rapier3d-compat';
import { ALWAYS, EACH, FACE, facing, FIRST, GOODS, LAST, STANDS, TABLES, type GoodId, type Table } from '../../../../server/market.js';
import { paLooks } from '../people';
import type { Mark, Thing } from '../town';
import { nowMs, today } from '../life/life';
import { SIZE, stand } from './cart';
import { drop, sign, table } from './models';
import { online } from './online';
import { give, T } from './save';
import { FEE, IDS, over, sell, stars, TEND } from './shop';
import { fulfil, grow, refill, refund, shrink } from './stand';
import { goodName, kind, lbs, makes, POT, price, RODS, wanted } from './sea';

/** Which page of the Harbor app is open. */
export const page = { at: 'catch', /** What the Home tab shows: the home, or a sort of furniture. */ sort: 0 };
export const BUYER: [number, number] = [181, -257]; const [SX, SZ] = TABLES[0], fx = Math.sin(FACE), fz = Math.cos(FACE);
/** Pieces in a crate from the supply stand: things for the home come in smaller ones. */
export const crate = (k: GoodId) => GOODS[k].home ? 3 : 10;
export const nameOf = (n: [number, number]) => `The ${FIRST[n[0]]} ${LAST[n[1]]}`;
/** Close enough to the tables to stock one. */
export const atPier = () => Math.hypot(G.player.p.x - TABLES[3][0], G.player.p.z - TABLES[3][1]) < 32;
/** One of the town's own people (people.ts). */
const who = (i: number) => paLooks(16, manifest)[i];
const pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const THANKS = ['Ooh, one of these, please.', 'My sister will love this.', 'Keep the change. Actually, no, sorry.', 'Smells like the coast in here.', 'You made this? Really?', 'I came for the ferry and stayed for this.'];

/** What the catch is worth at the pier today. */
export const worth = () => { const d = today(); return Object.entries(T().fish).reduce((a, [id, q]) => a + q.lb * price(id, d), 0); };
/** What the smokehouse could make of the catch, and what the fish for it would fetch raw. */
export function smoke() { const d = today(), o: Partial<Record<GoodId, { n: number; raw: number; ids: string[] }>> = {}, lb: Partial<Record<GoodId, number>> = {}; for (const [id, q] of Object.entries(T().fish)) { const g = kind(id)?.make; if (!g) continue; lb[g] = (lb[g] ?? 0) + q.lb; const e = o[g] ??= { n: 0, raw: 0, ids: [] }; e.raw += q.lb * price(id, d); e.ids.push(id); } for (const g of Object.keys(o) as GoodId[]) { o[g]!.n = makes(o[g]!.ids[0], lb[g]!)![1]; if (!o[g]!.n) delete o[g]; } return o; }

class Pier implements Thing {
  private meshes = new Map<number, { k: string; g: THREE.Group; c?: RAPIER.Collider; /** The size of what stands there. */ lvl: number }>(); private t = 0; private shoppers = new Set<number>(); private busy = false;
  init() {
    for (let i = 0; i <= ALWAYS; i++) this.solid(i, 2.2, .85, .8);
    G.crowd.setActor({ id: 'mkt-supply', name: 'Gus', look: who(0), x: SX - fx * .95, z: SZ - fz * .95, yaw: FACE, anim: 'Idle_Loop' });
    G.crowd.setActor({ id: 'mkt-buyer', name: 'Oona', look: who(3), x: BUYER[0], z: BUYER[1], yaw: Math.atan2(TABLES[4][0] - BUYER[0], TABLES[4][1] - BUYER[1]), anim: 'Idle_Loop' }); this.scale();
    online.onSold = s => { G.snd.ui('cash'); G.ui.cashPop(s.p); G.ui.toast(`${s.by} bought ${GOODS[s.k].n.toLowerCase()} from your table. +${usd(s.p)}`); G.ui.redial('trade'); };
    if (T().shop.open) this.settle(true);
  }
  /** Something to bump into at place i. */
  private solid(i: number, w: number, hh: number, d: number) { const [x, z] = TABLES[i], a = facing(i) / 2; return G.phys.createCollider(G.R.ColliderDesc.cuboid(w / 2, hh / 2, d / 2).setTranslation(x, G.world.T.at(x, z) + hh / 2, z).setRotation({ x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }).setCollisionGroups(grp(CG.PROP, 0xffff))); }
  /** A stand was put up where the player is: they are helped out to the front of it, never shut inside. */
  private aside(i: number, w: number, d: number) { const P = G.player; if (!P || P.mode !== 'foot') return; const [x, z] = TABLES[i], a = facing(i), dx = P.p.x - x, dz = P.p.z - z, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a); if (Math.abs(u) > w / 2 + .4 || Math.abs(v) > d / 2 + .4 || Math.abs(P.p.y - G.world.T.at(x, z)) > 2.5) return; const X = x + Math.sin(a) * (d / 2 + 1), Z = z + Math.cos(a) * (d / 2 + 1); P.teleport(X, G.world.T.at(X, Z) + .05, Z); }
  /** The buyer's scale and boxes of ice. */
  private scale() { const y = G.world.T.at(...BUYER), g = new THREE.Group(), t = sign([['FRESH CATCH', '#ffd95e'], ['Bought here, daily price', '#ffffff']], 1.5, .55, '#7a2f22'), yaw = Math.atan2(TABLES[4][0] - BUYER[0], TABLES[4][1] - BUYER[1]), m = table(1, null); t.position.set(0, .56, .42); g.add(m, t); for (const [i, c] of ['#dfeaf0', '#dfeaf0', '#cfd6d8'].entries()) { const b = new THREE.Mesh(new THREE.BoxGeometry(.55, .22, .5), new THREE.MeshStandardMaterial({ color: ['#2f6f8a', '#2f6f8a', '#a9b0b2'][i], roughness: .6 })), e = new THREE.Mesh(new THREE.BoxGeometry(.48, .04, .43), new THREE.MeshStandardMaterial({ color: c, roughness: .25 })); b.position.set(-.7 + i * .7, .94, 0); e.position.set(-.7 + i * .7, 1.05, 0); b.castShadow = true; g.add(b, e); } g.position.set(BUYER[0] + Math.sin(yaw) * .95, y, BUYER[1] + Math.cos(yaw) * .95); g.rotation.y = yaw; g.name = 'market:buyer'; G.scene.add(g); G.phys.createCollider(G.R.ColliderDesc.cuboid(1.1, .5, .4).setTranslation(g.position.x, y + .5, g.position.z).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }).setCollisionGroups(grp(CG.PROP, 0xffff))); }
  /** The tables in use: everyone's while online, the player's own alone. The player's own always shows what their save says. */
  tables(): Table[] { const S = T().shop, me: Table[] = S.open ? [{ pid: G.net.pid, slot: online.on ? online.slot : 1, name: S.name, items: S.items, lvl: S.lvl, look: S.look, stars: stars(S) }] : []; return [...me.filter(t => t.slot), ...online.on ? online.st.tables.filter(t => t.pid !== G.net.pid && !G.others.blocked.has(t.pid)) : []]; }
  /** Places taken by someone the player is apart from: nothing to see there, and nothing free either. */
  private held() { return new Set(online.on ? [...online.st.taken, ...online.st.tables.filter(t => G.others.blocked.has(t.pid)).map(t => t.slot)] : []); }
  private draw() {
    const L = this.tables(), held = this.held(), far = Math.hypot(G.player.p.x - SX, G.player.p.z - SZ) > 170; for (let i = 0; i < TABLES.length; i++) {
      const t = L.find(q => q.slot === i), k = i ? t ? JSON.stringify([t.name, t.lvl, t.look, t.stars, t.items.map(q => [q.k, q.n, q.p])]) : held.has(i) ? 'held' : '' : 'own'; let e = this.meshes.get(i); const was = e?.lvl, lvl = t && SIZE[t.lvl] ? t.lvl : 0; if (e && e.k === k) { e.g.visible = !far; continue; } if (e) { drop(e.g); if (e.c) G.phys.removeCollider(e.c, true); this.meshes.delete(i); } if (i > ALWAYS && !t) continue; /* the places further off are bare until somebody has one */  const g = new THREE.Group(), [x, z] = TABLES[i]; if (lvl) g.add(stand(lvl, t!.look, t!.items, nameOf(t!.name), t!.stars)); else { g.add(table(i, i ? t ? t.items : null : [], !i));
      const s = !i ? sign([['PIER SUPPLY', '#ffd95e'], ['Rods, pots and crates', '#ffffff']], 1.7, .42) : t ? sign([[nameOf(t.name).toUpperCase(), '#ffd95e'], [t.items.filter(q => q.n).map(q => `${GOODS[q.k].n} ${usd(q.p)}`).join(' · ') || 'Sold out', '#ffffff']], 2, .42) : sign(held.has(i) ? [['TAKEN', '#2b1c0e'], ['Back soon', '#5a4230']] : [['TABLE FREE', '#2b1c0e'], ['Open your own shop', '#5a4230']], .8, .3, '#e8d9b8', 256); s.position.set(0, t || !i ? .6 : .98, t || !i ? .45 : .2); if (i && !t) s.rotation.x = -.25; g.add(s); } g.position.set(x, G.world.T.at(x, z), z); g.rotation.y = facing(i); g.name = 'market:' + i; g.visible = !far; G.scene.add(g); e = { k, g, lvl }; if (i > ALWAYS || lvl) { const q = SIZE[lvl] ?? { w: 2.2, h: .85, d: .8 }; e.c = this.solid(i, q.w, q.h, q.d); if (was !== lvl) this.aside(i, q.w, q.d); } this.meshes.set(i, e); this.helper(i, lvl);
    }
    // someone is always looking over a table that has something on it
    for (let i = 1; i < TABLES.length; i++) { const on = L.some(q => q.slot === i && q.items.some(e => e.n)); if (on === this.shoppers.has(i)) continue; const id = 'mkt-shop' + i; if (on) { this.shoppers.add(i); const [x, z] = TABLES[i], a = facing(i), fx = Math.sin(a), fz = Math.cos(a), o = i % 2 ? .6 : -.6; G.crowd.setActor({ id, name: pick(['Lorna', 'Bert', 'Wini', 'Clyde', 'Tess', 'Ivar']), look: who(4 + i * 2 % 11), x: x + fx * 1.15 + fz * o, z: z + fz * 1.15 - fx * o, yaw: a + Math.PI, anim: 'Idle_Loop' }); } else { this.shoppers.delete(i); G.crowd.removeActor(id); } }
  }
  /** A food cart and a pier stand have somebody who serves while the owner is off elsewhere. */
  private helper(i: number, lvl: number) { const id = 'mkt-help' + i; if (lvl < 2) { G.crowd.removeActor(id); return; } const [x, z] = TABLES[i], a = facing(i), b = SIZE[lvl].back; G.crowd.setActor({ id, name: ['Juno', 'Abe', 'Marit', 'Sol', 'Nell', 'Ozzie', 'Fern'][i % 7], look: who(5 + i * 3 % 10), x: x + Math.sin(a) * b, z: z + Math.cos(a) * b, yaw: a, anim: 'Idle_Loop' }); }
  /** Works out what the town has bought. away: since the game was last open. */
  private settle(away = false) {
    if (book.on) { if (!away) void this.tick(); return; } // the server works it out
    const S = T().shop, now = nowMs(), mine = this.tables().find(t => t.pid === G.net.pid), p = G.player?.p, near = !!p && !!mine && Math.hypot(p.x - TABLES[mine.slot][0], p.z - TABLES[mine.slot][1]) < 5, L = sell(S, now, today(), near && !away ? TEND : 1), n = L.reduce((a, q) => a + q.n, 0), usdSum = L.reduce((a, q) => a + q.n * q.p, 0);
    if (n) { G.econ.money(usdSum, `${nameOf(S.name)}, ${n} sold`); online.touch(); G.ui.redial('trade'); const c = mine && G.crowd.actors.find(a => a.id === 'mkt-shop' + mine.slot)?.n; if (away && n > 1) G.ui.toast(`Your table sold ${n} things. +${usd(usdSum)}`, 'note', 'While you were away'); else if (near && c) G.crowd.bark(c, pick(THANKS)); }
    if (over(S, now)) { this.close(`The market packed up for the day. ${nameOf(S.name)} sold ${S.sold} things for ${usd(S.took)}.`); return; } if (n && !S.items.some(q => q.n)) G.ui.toast('Your table has sold out. Bring more to the pier.', 'note', nameOf(S.name));
  }
  /** Online: has the server work out what sold, every few seconds, and says so. */
  private async tick() {
    if (G.t < this.next) return; this.next = G.t + 8; const S = T().shop, name = nameOf(S.name), r = (await book.act({ t: 'tick' })).r; if (!r) return; const slot = online.slot;
    if (r.n) { G.snd.ui('cash'); G.ui.cashPop(r.usd ?? 0); G.ui.redial('trade'); const p = G.player.p, c = slot && Math.hypot(p.x - TABLES[slot][0], p.z - TABLES[slot][1]) < 5 && G.crowd.actors.find(a => a.id === 'mkt-shop' + slot)?.n; if (c) G.crowd.bark(c, pick(THANKS)); if (!r.over && !T().shop.items.some(q => q.n)) G.ui.toast('Your table has sold out. Bring more to the pier.', 'note', name); }
    if (r.over) { G.ui.toast(`The market packed up for the day. ${name} is closed.`, 'note'); G.ui.redial('trade'); }
  }
  private next = 0;
  update(dt: number) { online.update(dt); if ((this.t -= dt) > 0) return; this.t = 1; if (T().shop.open) this.settle(); this.draw(); }
  /** Opens the player's shop. Says why not, or ''. */
  open(): string {
    const S = T().shop; if (S.open) return ''; if (!atPier()) return 'Come to the tables on City Pier to set up.'; if (!S.items.some(q => q.n)) return 'Put something on your table first.'; if (!S.lvl && !G.econ.spend(FEE, 'A table at the pier market', { t: 'open', ...online.table() })) return 'You need the table fee.'; if (S.lvl) void book.act({ t: 'open', ...online.table() });
    S.open = S.seen = nowMs(); S.sold = S.took = 0; for (const q of S.items) q.c = 0; this.t = 0; G.snd.ui('found'); G.ui.banner(nameOf(S.name), S.lvl ? 'Open for business. It stays open, also while you are not playing, until you close it. Stand beside it to sell twice as fast.' : 'Open for business. It keeps selling for eight hours, even while you are away. Stand at your table to sell twice as fast.', true); if (!G.s.stats.shop) G.econ.xp(50, false); G.s.stats.shop = (G.s.stats.shop ?? 0) + 1; void G.game.save(); return '';
  }
  /** Packs up. What is left stays on the shelf for next time. */
  close(why = '') { const S = T().shop; if (!S.open) return; S.open = 0; void book.act({ t: 'close' }); this.t = 0; if (why) G.ui.toast(why, 'note'); G.ui.redial('trade'); void G.game.save(); }

  // ---------------- a stand of the player's own (stand.ts)
  /** Buys the next size, after saying plainly what that means. */
  async grow() {
    const S = T().shop, n = STANDS[S.lvl + 1]; if (!n) return; if (!atPier()) { G.ui.toast('Come to the market on City Pier for that.', 'note'); return; } if (G.s.money < n.usd) { G.ui.toast(`You need ${usd(n.usd)}. You have ${usd(G.s.money)}.`, 'warn'); return; }
    if (await G.ui.choose(`${n.n}, ${usd(n.usd)}. Yours for good, no rent.`, [`Buy it. All of the price back within an hour, three quarters later`, 'Not now'])) return; if (T().shop !== S || STANDS[S.lvl + 1] !== n) return;
    if (!G.econ.spend(n.usd, `${n.n}, yours for good`, { t: 'up', to: S.lvl + 1 })) return; grow(S, nowMs()); this.t = 0; G.snd.ui('found'); G.ui.banner(n.n, `Yours for good. It holds ${n.kinds} kinds and ${n.most} of each. Pick its colors in the Harbor app.`, true); G.ui.redial('trade'); void G.game.save();
  }
  async giveBack() {
    const S = T().shop, n = STANDS[S.lvl], v = refund(S, nowMs()); if (!S.lvl) return; if (await G.ui.choose(`Give back the ${n.n.toLowerCase()} for ${usd(v)}?`, ['Keep it', `Give it back and keep ${S.lvl > 1 ? 'the ' + STANDS[S.lvl - 1].n.toLowerCase() : 'goods and regulars'}`]) !== 1) return;
    if (T().shop !== S || STANDS[S.lvl] !== n) return; G.econ.money(v, `${n.n}, given back`, { t: 'down', from: S.lvl }); shrink(S, T().store); this.t = 0; G.ui.redial('trade'); void G.game.save();
  }
  /** Colors and roof figure. */
  style(i: number, v: number) { const S = T().shop; S.look[i] = v; void book.act({ t: 'look', look: [...S.look] }); this.t = 0; void G.game.save(); }
  /** Hands over the day's big order. */
  deliver() { const t = T(); if (!atPier()) { G.ui.toast('Bring it to the market on City Pier.', 'note'); return; } const o = fulfil(t.shop, t.store, today()); if (!o) return; G.econ.money(o.usd, `Order of ${o.n} × ${GOODS[o.k].n.toLowerCase()}`, { t: 'order' }); G.ui.toast(`${o.n} × ${GOODS[o.k].n.toLowerCase()} delivered. There is another order tomorrow.`, 'note', 'Big order'); G.ui.redial('trade'); void G.game.save(); }
  fill() { const t = T(), n = refill(t.shop, t.store); if (n) online.touch(); }

  prompts(L: Prompt[]) {
    const P = G.player, p = P.p; if (P.mode !== 'foot' || Math.hypot(p.x - TABLES[3][0], p.z - TABLES[3][1]) > 34) return; const at = (x: number, z: number) => Math.hypot(p.x - x, p.z - z);
    if (at(...BUYER) < 3) L.push({ label: `Sell your catch${worth() >= 1 ? ` · ${usd(Math.round(worth()))}` : ''}`, go: () => void this.buyer(), d: -1.5 }); if (at(SX, SZ) < 2.5) { L.push({ label: 'Look over the supplies', go: () => void this.supply(), d: -1.5 }); return; }
    const all = this.tables(); let best = -1, bd = 2.3; TABLES.forEach(([x, z], i) => { if (i && at(x, z) < bd) { bd = at(x, z); best = i; } }); if (best < 1) return; const t = all.find(q => q.slot === best);
    if (!t) { if (!T().shop.open && best <= ALWAYS && !this.held().has(best)) L.push({ label: 'Set up your shop here', go: () => { page.at = 'shop'; G.ui.phone('trade'); }, d: .5 }); } else if (t.pid === G.net.pid) L.push({ label: 'Mind your shop', go: () => { page.at = 'shop'; G.ui.phone('trade'); }, d: -1.5 }); else L.push({ label: `Buy from ${nameOf(t.name)}`, go: () => void this.shop(t.pid), d: -1.5 });
  }
  private async buyer() {
    const t = T(), n = Object.values(t.fish).reduce((a, q) => a + q.n, 0), d = today(), w = kind(wanted(d))!; if (!n) { G.ui.toast(`Nothing to sell yet. ${w.n} is what everyone wants today: ${usd(price(w.id, d))} a pound.`, 'note', 'Oona'); return; }
    const S = smoke(), O: [string, () => void][] = [[`Sell it all: ${n} for ${usd(Math.round(worth()))}`, () => this.sellAll()]]; for (const [g, q] of Object.entries(S) as [GoodId, { n: number; raw: number; ids: string[] }][]) O.push([`${g === 'smoked' ? 'Smoke the salmon' : g === 'cakes' ? 'Make crab cakes' : 'Cook chowder'} for your shop: ${q.n} (raw, ${usd(Math.round(q.raw))})`, () => this.cook(g)]);
    const i = await G.ui.choose(`Oona wants ${w.n.toLowerCase()} today`, [...O.map(o => o[0]), 'Keep it for now']); O[i]?.[1]();
  }
  sellAll() { const t = T(), v = Math.round(worth()), n = Object.values(t.fish).reduce((a, q) => a + q.n, 0), lb = Object.values(t.fish).reduce((a, q) => a + q.lb, 0); if (!n) return; t.fish = {}; G.econ.money(Math.max(1, v), `Sold ${lbs(lb)} of catch at City Pier`, { t: 'sell' }); G.s.stats.catch$ = (G.s.stats.catch$ ?? 0) + v; G.ui.toast(`${n} sold, ${lbs(lb)} in all. +${usd(v)}`, '', 'Oona'); G.ui.redial('trade'); void G.game.save(); }
  cook(g: GoodId) { const t = T(), q = smoke()[g]; if (!q) return; for (const id of q.ids) delete t.fish[id]; give(t.store, g, q.n); void book.act({ t: 'cook', g }); G.snd.ui('good'); G.ui.toast(`${q.n} × ${goodName(g).toLowerCase()} in your back room. Sell them from a table here.`, 'note', 'The smokehouse'); G.ui.redial('trade'); void G.game.save(); }
  private async supply() {
    const t = T(), O: [string, () => void][] = [], r = RODS[t.rod + 1]; if (r) O.push([`${r.n}, ${usd(r.usd)}`, () => { if (G.econ.spend(r.usd, r.n, { t: 'rod' })) { t.rod++; G.ui.toast('Bigger fish, calmer line. It is yours now at every spot.', 'note', r.n); } }]);
    if (t.pots < POT.own) O.push([`Crab pot, ${usd(POT.usd)} (you have ${t.pots} of ${POT.own})`, () => { if (G.econ.spend(POT.usd, 'Crab pot', { t: 'pot' })) { t.pots++; G.ui.toast('Drop it at any fishing spot. It fills while you do something else.', 'note', 'Crab pot'); } }]); O.push(['Crates of goods for a shop…', () => void this.crates()]); if (this.spare().length) O.push(['Hand goods back, for what they cost…', () => void this.handBack()]);
    const i = await G.ui.choose('Pier Supply', [...O.map(o => o[0]), 'Just looking']); O[i]?.[1](); if (i >= 0 && i < O.length) void G.game.save();
  }
  private async crates() { const L = IDS.filter(k => GOODS[k].w && (GOODS[k].lvl ?? 0) <= T().shop.lvl), c = (k: GoodId) => GOODS[k].w * crate(k); for (; ;) { const i = await G.ui.choose(`Crates for your shop. You have ${usd(G.s.money)}`, [...L.map(k => `${GOODS[k].n} × ${crate(k)}, ${usd(c(k))} (sells near ${usd(GOODS[k].f)} each)`), 'Done']), k = L[i]; if (!k) return; if (!G.econ.spend(c(k), `Crate of ${GOODS[k].n.toLowerCase()}`, { t: 'crate', k })) return; give(T().store, k, crate(k)); void G.game.save(); } }
  /** Goods in the back room that the supply stand takes back. What was made from the player's own catch it does not. */
  private spare() { return IDS.filter(k => GOODS[k].w && T().store[k]); }
  private async handBack() { for (; ;) { const S = T().store, L = this.spare(); if (!L.length) return; const i = await G.ui.choose('What goes back? You get its full price', [...L.slice(0, 7).map(k => `${GOODS[k].n} × ${S[k]}, ${usd(GOODS[k].w * S[k]!)}`), 'Done']), k = i < Math.min(7, L.length) ? L[i] : undefined; if (!k) return; const n = S[k] ?? 0; if (!n) continue; give(S, k, -n); G.econ.money(GOODS[k].w * n, `${n} × ${GOODS[k].n.toLowerCase()}, handed back`, { t: 'back', k, n }); void G.game.save(); } }
  /** Buying from another player. The server moves the money and the thing, or neither. */
  private async shop(pid: string) {
    if (this.busy) return; for (; ;) {
      const t = this.tables().find(q => q.pid === pid); if (!t) { G.ui.toast('They have packed up.', 'note'); return; } const L = t.items.filter(q => q.n); if (!L.length) { G.ui.toast('Sold out.', 'note', nameOf(t.name)); return; } const i = await G.ui.choose(nameOf(t.name), [...L.map(q => `${GOODS[q.k].n}, ${usd(q.p)} (${q.n} left)`), 'Just looking']), q = L[i]; if (!q) return; if (G.s.money < q.p) { G.ui.toast(`You need ${usd(q.p)}. You have ${usd(G.s.money)}.`, 'warn'); return; }
      this.busy = true; const r = await online.ask({ op: 'buy', of: pid, k: q.k, p: q.p }); this.busy = false; if (!r.ok) { G.ui.toast(r.err === 'out' ? 'Someone was quicker.' : r.err === 'price' ? 'The price just changed.' : r.err === 'far' ? 'Step closer to the table.' : r.err === 'many' ? `${EACH} of a kind a day from one shop is the limit, so there is some left for others.` : r.err === 'off' ? 'No answer from the server. Your wallet shows whether it went through.' : 'That did not go through. You kept your money.', 'note'); if (r.err !== 'price' && r.err !== 'out') return; continue; }
      G.snd.ui('spend'); G.ui.cashPop(-q.p); G.ui.toast(GOODS[q.k].home ? `${GOODS[q.k].n} for your home.` : `${GOODS[q.k].n} in your back room.`, 'note');
    }
  }
  marks(): Mark[] { const S = T().shop; return [{ x: BUYER[0], z: BUYER[1], n: 'Fish buyer, City Pier', c: '#58c4e8' }, { x: SX, z: SZ, n: S.open ? `Pier market · ${nameOf(S.name)}` : 'Pier market', c: '#58c4e8' }]; }
}
export const pier = new Pier();
