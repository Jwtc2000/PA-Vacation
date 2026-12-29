/** The van bash, in the lot across Lincoln Street from the Masonic Temple: a crowd with bats round a van in the other team's colors, for bikes that children win by reading. Buy a few
 *  hits, bid for a window, or start the round in which everybody swings at once. The rules and the van's shape are in server/bash.js, which the server runs for a town of players;
 *  this file is what the player sees and does. */
import * as THREE from 'three';
import { G, angDiff, clamp, damp } from '../../../core/ctx';
import { usd } from '../../../game/econ';
import type { Prompt } from '../../../game/game';
import { h } from '../../../ui/dom';
import type { Person } from '../../../npc/chars';
import { Bash, CROWD, ENTRY, GOAL, LOT, NAME, PRICE, SLOTS, WINDOWS, inReach, skin, toMap, toVan, type BashEvent, type BashState } from '../../../../server/bash.js';
import { idle, take } from '../../teleport';
import type { Mark, Thing } from '../town';
import { Hud } from '../events/common';
import { armed } from './armed';
import { Batter, PONY, Swing, fan } from './batters';
import { LIME, NAVY, STEEL } from './colors';
import { Lot, MENU, TABLE } from './lot';
import { Van, outward } from './van';

const ME = 'me', DOG = 4, /** Seconds to draw the bat all the way back. */ WIND = .62, SEE = 260, BITS = 260;
/** Who runs it, and who watches: place in the van's frame, the way they look (from facing the van), what they do. */
const PEOPLE: { id: string; n: string; x: number; z: number; look: number; anim: string }[] = [
  { id: 'host', n: 'Verl Bjornstad', x: .1, z: 8.85, look: 10, anim: 'Idle_Talking_Loop' }, { id: 'cook', n: 'Dolly Ransom', x: 1, z: 8.9, look: 11, anim: 'Idle_Loop' }, { id: 'f1', n: 'Gil', x: 3.5, z: 4.6, look: 12, anim: 'Emote_Hype' }, { id: 'f2', n: 'Roxanne', x: 3.4, z: -4.6, look: 13, anim: 'Idle_FoldArms_Loop' },
  { id: 'f3', n: 'Cliff', x: -3.5, z: 4.5, look: 14, anim: 'Dance_Sway' }, { id: 'f4', n: 'Wanda', x: -3.4, z: -4.7, look: 15, anim: 'Idle_TalkingPhone_Loop' }, { id: 'pony', n: 'Brent, a Ponies fan', x: 1.7, z: -7, look: PONY, anim: 'Idle_No_Loop' },
];
const SHOUTS = ['SQUAWK!', 'That one’s for the bikes!', 'Get the mirror!', 'Again! Again!', 'My uncle had this van!', 'Swing from the hips!', 'Louder!', 'Oh, that’s going to need a rental.'], SAD = ['She only had one owner.', 'We’ll be fine. We’ll be fine.', 'I can’t look.', 'That was the good door.'];
const RIVALS = ['Gil', 'Roxanne', 'Wanda', 'Cliff'];
const V = new THREE.Vector3(), D = new THREE.Vector3(), O = new THREE.Vector3();
interface Spot { a: number; t: number; p: THREE.Vector3; n: THREE.Vector3 }

class VanBash implements Thing {
  rules = new Bash(); /** What the server last said, while online. */ private remote: BashState | null = null; van?: Van; private lot?: Lot; crowd: Batter[] = []; private hud = new Hud(); private grid: Spot[] = []; private near = false; private in = false; private walls = false; private sock?: unknown; private asked = false;
  private swing?: Swing; private others = new Map<string, Swing>(); private held = false; private wind = 0; private cool = 0; private meter?: HTMLElement; private big?: HTMLElement; private count = -1; private bits?: THREE.InstancedMesh; private B: { p: THREE.Vector3; v: THREE.Vector3; r: number }[] = []; private bitT = 0; private helped = false; private shout = 6; private late = 0; private busy = false; private o = new THREE.Object3D();
  private get live() { return !!G.net?.on; } private get id() { return this.live ? G.net.pid : ME; } private get now() { return this.live ? G.net.now() : G.t * 1000; }
  get state(): BashState { return this.live && this.remote ? this.remote : this.rules.state(); }
  private get mine() { return this.state.who.find(w => w.id === this.id); }
  init() {
    if (new URLSearchParams(location.search).has('debug')) (window as unknown as { vanbash: VanBash }).vanbash = this; // for tests that play it
    const a = this.meter = h('div'); a.style.cssText = 'display:none;position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;pointer-events:none;-webkit-mask:radial-gradient(circle,transparent 16px,#000 17px);mask:radial-gradient(circle,transparent 16px,#000 17px)'; this.big = h('div', 'count'); this.big.style.display = 'none'; document.getElementById('ui')!.append(a, this.big);
  }
  private build() {
    this.van = new Van(G.scene); this.van.place(); this.lot = new Lot(G.scene); const m = this.van.root; m.updateMatrixWorld(true); for (let i = 1; i < 60; i++) for (let j = 0; j <= 40; j++) { const a = i / 60, t = j / 20 - 1, p = skin(a, t); this.grid.push({ a, t, p: new THREE.Vector3(...p).applyMatrix4(m.matrixWorld), n: outward(a, t).transformDirection(m.matrixWorld) }); }
    this.bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(.07, .1), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .7 }), BITS); this.bits.frustumCulled = false; this.bits.visible = false; const c = new THREE.Color(); for (let i = 0; i < BITS; i++) { this.B.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: Math.random() * 6 }); this.bits.setColorAt(i, c.set([NAVY, LIME, STEEL, '#ffffff'][i % 4])); } G.scene.add(this.bits); this.redo(this.rules.state(true));
  }
  /** The van as those hits left it. */
  private redo(s: BashState) { if (!this.van) return; this.van.reset(); for (const [a, t, p] of s.hits ?? []) this.van.hit(a, t, p, true); s.panes?.forEach((v, i) => v && this.van!.pane(i, v, true)); s.parts?.forEach((v, i) => v && this.van!.off(i, true)); this.van.flush(); this.lot?.money(s.raised); }

  // ---- buying
  /** Asks the rules, wherever they run. */
  private async ask(d: Record<string, unknown>): Promise<boolean> {
    if (this.live) return new Promise(ok => { const s = G.net.sock; if (!s) return ok(false); s.timeout(4000).emit('bash', d, (e: unknown, r?: { ok?: boolean }) => ok(!e && !!r?.ok)); });
    const R = this.rules, n = G.s.name || 'You'; return d.op === 'buy' ? R.buy(ME, d.n as number, n) : d.op === 'claim' ? R.claim(ME, d.i as number, d.d as number, n) : d.op === 'go' && R.go(ME, this.now, n);
  }
  private async pay(cost: number, why: string, d: Record<string, unknown>) { if (G.s.money < cost) { G.econ.spend(cost, why); return false; } if (!await this.ask(d)) { G.ui.toast('Too late, somebody else got there first.', 'note', NAME); return false; } G.econ.spend(cost, why); this.helped = true; return true; }
  prompts(L: Prompt[]) {
    if (!this.in || this.busy || G.player.mode !== 'foot' || G.veh.cur) return; const s = this.state, p = G.player.p, [x, z] = toVan(p.x, p.z), desk = Math.hypot(x - TABLE.x, z - TABLE.z + .7) < 2.3, by = Math.hypot(x, z) < 5.2, me = this.mine; if (!desk && !by) return;
    if (s.phase === 'count' || s.phase === 'run') { if (!me?.in) L.push({ label: `Grab a bat and join in · ${usd(ENTRY)}`, go: () => void this.join(), d: .2 }); return; }
    if (s.phase !== 'open' || !desk && me && (me.credit || me.claim >= 0)) return; L.push({ label: 'Bash the van, for the bikes', go: () => void this.menu(), d: .3 });
  }
  private how() { return G.input.mode === 'touch' ? `Hold ${G.input.label('use')} to draw the bat back, let go to swing.` : G.input.mode === 'pad' ? 'Hold the right trigger to draw the bat back, let go to swing.' : 'Look at the van, hold the left mouse button to draw the bat back, let go to swing.'; }
  private async join() { if (this.busy) return; this.busy = true; if (await this.pay(ENTRY, NAME, { op: 'go' })) G.ui.toast(`${this.how()} Fresh spots and full swings bring in the most.`, 'note', 'Everybody swings'); this.busy = false; }
  private async menu() {
    if (this.busy) return; this.busy = true; try {
      const n = await G.ui.choose('Every hit buys a bike', [`Everybody swings, one minute · ${usd(ENTRY)}`, `Two hits · ${usd(PRICE[2])}`, `Three hits · ${usd(PRICE[3])}`, 'Bid for a window', `Squawk dog · ${usd(DOG)}`, 'What is this?']);
      if (n === 0) { this.busy = false; await this.join(); } else if (n === 1 || n === 2) { if (await this.pay(PRICE[n + 1], NAME, { op: 'buy', n: n + 1 })) G.ui.toast(this.how(), 'note', `${n + 1} hits`); } else if (n === 3) await this.auction();
      else if (n === 4) { if (G.econ.spend(DOG, 'Squawk dog')) { G.snd.ui('eat'); G.ui.toast('It comes in blue and green. The bun, not the dog. Mostly.', '', 'Squawk dog'); } }
      else if (n === 5) G.ui.toast(`The Junior Lanterns give bikes to children who read. The van belonged to a Ponies fan. ${usd(GOAL)} and it is done for. A group in town really did this in this lot in 2014, the day before the big game.`, 'note', 'Pages for Pedals');
    } finally { this.busy = false; }
  }
  /** One window at a time, against somebody in the crowd who gives up at some price. */
  private async auction() {
    const s = this.state, gone = this.panes, L = WINDOWS.map((w, i) => ({ i, n: w.n })).filter(w => gone[w.i] < 2 && !s.who.some(o => o.claim === w.i)); if (!L.length) { G.ui.toast('Every window is sold.', 'note', NAME); return; } if ((this.mine?.claim ?? -1) >= 0) { G.ui.toast('Break the one you have first.', 'note', NAME); return; }
    const k = await G.ui.choose('Which one?', L.map(w => w.n[0].toUpperCase() + w.n.slice(1))); if (k < 0) return; const w = L[k], who = RIVALS[Math.random() * RIVALS.length | 0], most = (w.i ? 7 : 14) + Math.random() * 18 | 0; let price = w.i ? 5 : 10;
    for (; ;) { const n = await G.ui.choose(`${w.n[0].toUpperCase() + w.n.slice(1)}: ${who} bids ${usd(price)}`, [`Bid ${usd(price + 2)}`, `Bid ${usd(price + 6)}`, `Let ${who} have it`]); if (n !== 0 && n !== 1) { G.ui.toast(`${who} looks far too happy.`, 'note', NAME); return; } const bid = price + (n ? 6 : 2); if (bid >= most || bid > 50) { if (await this.pay(bid, `Won ${w.n}`, { op: 'claim', i: w.i, d: bid })) { G.snd.ui('found'); G.ui.toast(`Sold! It is yours. Go and break ${w.n}.`, '', 'The auction'); } return; } price = bid + 1 + (Math.random() * 3 | 0); G.snd.ui('click'); }
  }
  /** What became of each pane: kept here from what is heard. */ private panes = WINDOWS.map(() => 0);

  // ---- swinging
  /** The part of the van the player looks at that a bat can reach. */
  private aim(): Spot | null {
    const P = G.player.p, c = G.cam, d = c.getWorldDirection(D); O.set(P.x, P.y + 1.25, P.z); let best: Spot | null = null, low = 1e9; for (const s of this.grid) { const r = Math.hypot(s.p.x - O.x, s.p.z - O.z); if (r > 1.75) continue; V.copy(O).sub(s.p); if (V.dot(s.n) <= .02) continue; const far = V.length(); V.copy(s.p).sub(c.position); const k = V.dot(d); V.addScaledVector(d, -k); const q = V.length() + far * .4; if (q < low) { low = q; best = s; } } return best;
  }
  private act(dt: number) {
    const P = G.player, s = this.state, me = this.mine, can = !!me && P.mode === 'foot' && !P.rag && !G.veh.cur && (s.phase === 'run' ? me.in : s.phase === 'open' && (me.credit > 0 || me.claim >= 0)), [x, z] = toVan(P.p.x, P.p.z), by = Math.abs(x) < 3.4 && Math.abs(z) < 4.7, ready = by && !!me && P.mode === 'foot' && !P.rag && (can || s.phase === 'count' && me.in || this.late > 0); this.late -= dt; this.cool -= dt;
    armed.on = ready && can && !this.busy; if (!ready) { if (this.swing) { this.swing.free(); this.swing = undefined; } this.held = false; this.wind = 0; this.meter!.style.display = 'none'; return; }
    const w = this.swing ??= new Swing(G.scene, 2), I = G.input, down = can && !this.busy && !G.ui.blocking && !P.frozen && (I.lmb || I.pad.rt > .4 || I.mode === 'touch' && I.held('use')); if (down && this.cool <= 0) { this.held = true; this.wind = Math.min(1, this.wind + dt / WIND); } else if (this.held && !down) { this.held = false; if (can) this.strike(this.wind); this.wind = 0; }
    w.wind += ((this.held ? this.wind : 0) - w.wind) * damp(this.held ? 24 : 6, dt); const face = P.cy + Math.PI; if (P.speed < .6 && P.ground) { P.yaw += angDiff(P.yaw, face) * damp(14, dt); P.person.root.rotation.y = P.yaw; } w.pose(P.person, P.yaw, dt); if (P.first) w.first(G.cam);
    const m = this.meter!; m.style.display = can && !G.ui.blocking ? '' : 'none'; const k = this.wind; m.style.background = `conic-gradient(${k > .97 ? '#ffffff' : k > .5 ? '#6fd13a' : '#f2b51d'} ${k * 360}deg, rgba(238,243,239,.28) 0)`;
  }
  private strike(k: number) {
    const at = this.aim(), p = .12 + .88 * k; this.cool = .32; this.late = 1.2; G.snd.event('bash_swish', .5 + p * .4, 1.15 - p * .25); if (!at) { this.swing!.go(V.copy(G.player.p).addScaledVector(D.set(Math.sin(G.player.yaw), 0, Math.cos(G.player.yaw)), 1.4).setY(G.player.p.y + .9)); return; }
    this.swing!.go(at.p, () => { G.player.shake = Math.max(G.player.shake, .1 + p * .22); if (this.live) G.net.sock?.emit('bash', { op: 'hit', a: at.a, t: at.t, p }); else this.rules.hit(ME, at.a, at.t, p, this.now); });
  }

  // ---- what happens
  private sound(n: string, v: number, rate = 1) { const p = G.player.p, d = Math.max(0, Math.hypot(p.x - LOT.x, p.z - LOT.z) - 3); if (d < 90) G.snd.event(n, v / (1 + d * .09), rate); }
  private bam(e: Extract<BashEvent, { k: 'hit' }>) {
    const v = this.van!, mine = e.by === this.id, s = mine ? 1 : .5; v.hit(e.a, e.t, e.p); if (e.w !== undefined) { const had = this.panes[e.w]; this.panes[e.w] = e.s ?? 1; if (e.s === 2) { v.pane(e.w, 2); this.sound('bash_glass', .95 * (mine ? 1 : .7), .92 + Math.random() * .16); this.cheer(.6); } else { if (!had) v.pane(e.w, 1); this.sound('bash_crack', .7 * s, .95 + Math.random() * .1); } } else this.sound('bash_metal', (.35 + e.p * .65) * s, 1.18 - e.p * .3 + Math.random() * .12);
    for (const i of e.q ?? []) { v.off(i); this.sound('bash_clank', .8 * (mine ? 1 : .6), .9 + Math.random() * .25); if (mine) this.cheer(.4); }
    if (mine && this.state.phase === 'run') this.pop(`+${usd(e.d)}`, e.d >= 9); else if (mine && e.s === 2) this.pop('SMASH!', true);
  }
  private pops: { e: HTMLElement; t: number }[] = [];
  private pop(t: string, big = false) { const e = h('div', '', t); e.style.cssText = `position:absolute;left:${50 + (Math.random() - .5) * 9}%;top:42%;transform:translate(-50%,0);font-weight:900;font-size:${big ? 34 : 22}px;color:${big ? LIME : '#f3f6f4'};text-shadow:0 2px 6px rgba(8,20,30,.7);pointer-events:none`; document.getElementById('ui')!.append(e); this.pops.push({ e, t: 0 }); }
  private cheer(share: number, long = 1.7) { for (const q of PEOPLE) { if (q.id === 'pony' || Math.random() > share) continue; const n = G.crowd.actors.find(a => a.id === 'bash-' + q.id)?.n; n?.p.once('Emote_Hype', long, 1); } if (share > .5) this.sound('crowd_cheer', .5 + share * .3); }
  private hear(e: BashEvent) {
    const s = this.state;
    if (e.k === 'hit') { if (e.n !== undefined && this.near && this.crowd[e.n]) this.crowd[e.n].hit(e.a, e.t, () => this.bam(e)); else if (e.by && e.by !== this.id) { const o = this.others.get(e.by); if (o) { const p = skin(e.a, e.t); o.go(V.set(...p).applyMatrix4(this.van!.root.matrixWorld), () => this.bam(e)); } else this.bam(e); } else this.bam(e); }
    else if (e.k === 'cash') { if (e.d >= 5 && this.in && s.phase === 'open' && e.by !== this.id) G.snd.event('ui_cash', .15); }
    else if (e.k === 'count') { this.count = 9; if (this.in) this.bark('host', 'Bats up, everybody! Goggles down!'); }
    else if (e.k === 'go') { this.count = 0; this.sound('paint_horn', 1); this.cheer(1); if (this.in) { this.shows('BASH!'); setTimeout(() => { if (this.big!.textContent === 'BASH!') this.shows(''); }, 900); } }
    else if (e.k === 'end') { this.sound('paint_horn', 1, .92); this.cheer(1, 3); const me = e.top.find(q => q[0] === this.id) ?? (this.mine?.hits ? [this.id, '', this.mine.cash, this.mine.hits] as const : undefined); if (me) this.result(me[2], me[3], e.top); }
    else if (e.k === 'done') { this.bitT = 11; this.cheer(1, 6); this.sound('paint_horn', .9, 1.1); if (this.in) { const st = G.s.stats; if (this.helped) { st.bashVans = (st.bashVans ?? 0) + 1; G.econ.xp(40, 'bash'); } G.ui.banner('The bikes are paid for!', `${usd(e.d)} for Pages for Pedals${this.helped ? '\n+40 XP' : ''}`, true); this.bark('host', 'Somebody find us another van!'); } this.helped = false; }
    else if (e.k === 'van') { this.panes = WINDOWS.map(() => 0); this.van?.reset(); }
  }
  private result(cash: number, hits: number, top: [string, string, number, number][]) {
    const st = G.s.stats, best = cash > (st.bashBest ?? 0), xp = clamp(Math.round(10 + cash / 4), 10, 60); st.bashRaised = (st.bashRaised ?? 0) + cash; if (best) st.bashBest = cash; G.econ.xp(xp, 'bash'); const list = top.length > 1 ? '\n' + top.slice(0, 3).map((q, i) => `${i + 1}. ${q[1]} ${usd(q[2])}`).join(' · ') : ''; G.ui.banner(`You raised ${usd(cash)}`, `${hits} hit${hits === 1 ? '' : 's'}${best ? ', your best round' : ''} · +${xp} XP${list}`, true); void G.game.save();
  }
  private bark(id: string, t: string) { const n = G.crowd.actors.find(a => a.id === 'bash-' + id)?.n; if (n) G.crowd.bark(n, t); }
  private shows(t: string) { const e = this.big!; e.style.display = t ? '' : 'none'; if (e.textContent === t) return; e.textContent = t; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }

  /** The server's word: how things stand, and what just happened. */
  private heard(v: { s: BashState; ev: BashEvent[] }) { if (!this.live) return; const full = !!v.s.hits; if (this.remote && this.remote.van !== v.s.van && !v.ev.some(e => e.k === 'van') && !full) { this.asked = false; } this.remote = v.s; if (full) { this.panes = [...v.s.panes!]; this.redo(v.s); return; } if (this.van) for (const e of v.ev) this.hear(e); }
  private link(d: number) {
    const s = G.net?.sock; if (s && s !== this.sock) { this.sock = s; this.asked = false; s.on('bash', (v: { s: BashState; ev: BashEvent[] }) => this.heard(v)); }
    if (this.live) { if (d > 110) this.asked = false; else if (!this.asked && this.van && d < 90) { this.asked = true; s!.emit('bash', { op: 'state' }); } } else if (this.remote) { this.remote = null; this.asked = false; const q = this.rules.state(true); this.panes = [...q.panes!]; this.redo(q); }
  }
  private people(on: boolean) { for (const q of PEOPLE) if (on) { const [x, z] = toMap(q.x, q.z), to = q.id === 'cook' || q.id === 'host' ? LOT.yaw + Math.PI : Math.atan2(LOT.x - x, LOT.z - z); G.crowd.setActor({ id: 'bash-' + q.id, name: q.n, look: fan(q.look), x, z, yaw: to, anim: q.anim }); } else G.crowd.removeActor('bash-' + q.id); }
  update(dt: number) {
    const P = G.player.p, d = Math.hypot(P.x - LOT.x, P.z - LOT.z); this.link(d); if (!this.van) { if (d < SEE && G.world.ready(LOT.x, LOT.z)) this.build(); return; } const see = d < SEE * 1.3; this.lot!.g.visible = see; this.van.show(see); this.in = d < 22; for (const q of this.pops) { q.t += dt; q.e.style.top = `${42 - q.t * 14}%`; q.e.style.opacity = String(1 - Math.max(0, q.t - .5) * 2); if (q.t > 1) q.e.remove(); } this.pops = this.pops.filter(q => q.t <= 1);
    if (d < 60 !== this.walls && (d < 55 || d > 64)) this.lot!.solid(this.walls = d < 60); const near = d < (this.near ? 78 : 66) && G.set.crowd > 0; if (near !== this.near) { this.near = near; this.people(near); if (near) this.crowd = SLOTS.slice(0, CROWD).map((_, i) => new Batter(i)); else { for (const b of this.crowd) b.free(); this.crowd = []; } }
    if (!this.live && d < 90) { this.rules.tick(this.now); } if (!this.live) for (const e of this.rules.take()) this.hear(e); if (!near) { armed.on = false; this.hud.hide(); this.meter!.style.display = 'none'; if (this.big!.textContent) this.shows(''); if (this.swing) { this.swing.free(); this.swing = undefined; } }
    const s = this.state; this.lot!.money(s.raised); this.van.update(dt); this.confetti(dt); if (!near) return; const close = s.phase === 'count' || s.phase === 'run', over = s.phase === 'end' && s.at - this.now > 5200 || s.phase === 'done'; for (const b of this.crowd) b.update(dt, close, over && b.i % 3 !== 2); this.act(dt); this.rest(dt);
    if (this.in && (this.shout -= dt) < 0) { this.shout = (close ? 3 : 7) + Math.random() * 6; const q = PEOPLE[2 + (Math.random() * 5 | 0)]; this.bark(q.id, q.id === 'pony' ? SAD[Math.random() * SAD.length | 0] : SHOUTS[Math.random() * SHOUTS.length | 0]); }
    // the box at the top, and the count
    const me = this.mine, left = Math.max(0, Math.ceil((s.at - this.now) / 1000)); if (!this.in) this.hud.hide(); else if (close && me?.in) this.hud.show(s.phase === 'run' ? `${left} seconds left` : 'Get to the van', usd(me.cash), `${me.hits} hit${me.hits === 1 ? '' : 's'} · ${usd(s.raised)} of ${usd(GOAL)}`); else if (s.phase === 'open' && me && (me.credit || me.claim >= 0)) this.hud.show(me.claim >= 0 ? `Break ${WINDOWS[me.claim].n}` : NAME, me.credit ? `${me.credit} hit${me.credit > 1 ? 's' : ''}` : 'Yours', `${usd(s.raised)} of ${usd(GOAL)}`); else this.hud.show(s.phase === 'run' ? `Everybody swings · ${left}` : NAME, usd(s.raised), `of ${usd(GOAL)} for bikes`);
    if (s.phase === 'count' && this.in && me?.in) { if (left !== this.count && left > 0 && left < 4) { this.count = left; this.shows(String(left)); G.snd.ui('click'); } }
  }
  /** Bats in the hands of the other players who are in on it. */
  private rest(dt: number) {
    const s = this.state, on = new Set<string>(); if (this.live) for (const w of s.who) { if (w.id === this.id) continue; const o = G.others.map.get(w.id), p = o?.s?.mode === 'foot' ? o.person as Person | undefined : undefined; if (!o || !p || o.dist > 60 || !inReach(o.x, o.z, .5, toVan(o.x, o.z)[0] > 0 ? 1 : -1) && Math.hypot(...toVan(o.x, o.z)) > 5) continue; if (s.phase === 'open' ? !w.credit && w.claim < 0 : !w.in) { if (!this.others.get(w.id)?.busy) continue; } on.add(w.id); let b = this.others.get(w.id); if (!b) this.others.set(w.id, b = new Swing(G.scene, 1)); b.pose(p, o.yaw, dt); }
    for (const [k, b] of this.others) if (!on.has(k)) { b.free(); this.others.delete(k); }
  }
  private confetti(dt: number) {
    const m = this.bits!; if (this.bitT <= 0) { m.visible = false; return; } const first = !m.visible; m.visible = true; this.bitT -= dt; const y0 = G.world.T.at(LOT.x, LOT.z); this.B.forEach((b, i) => { if (first || b.p.y < y0 - .5 && this.bitT > 5) { b.p.set(LOT.x + (Math.random() - .5) * 13, y0 + 5 + Math.random() * (first ? 6 : 2.5), LOT.z + (Math.random() - .5) * 13); b.v.set((Math.random() - .3) * .8, -1 - Math.random() * .9, (Math.random() - .3) * .6); } b.p.x += (b.v.x + Math.sin(G.t * 3 + i) * .5) * dt; b.p.z += b.v.z * dt; b.p.y += b.v.y * dt; b.r += dt * (3 + i % 5); this.o.position.copy(b.p); this.o.rotation.set(b.r, b.r * .7, i); this.o.updateMatrix(); m.setMatrixAt(i, this.o.matrix); }); m.instanceMatrix.needsUpdate = true;
  }
  /** Takes the player there, from the Events page. */
  async visit() { const [x, z] = toMap(MENU.x - .6, MENU.z - 2.4); if (Math.hypot(G.player.p.x - LOT.x, G.player.p.z - LOT.z) > 40) { if (!idle()) { G.game.mark(LOT.x, LOT.z, NAME); G.ui.toast('Finish what you are doing, then head for the lot. It is marked on your map.', 'note', NAME); return; } await take(x, z); const [a, b] = toMap(0, 8); G.player.yaw = Math.atan2(a - x, b - z); G.player.cy = G.player.yaw + Math.PI; } G.ui.toast('Pay at the table, grab a bat, and mind the glass.', 'note', NAME); }
  marks(): Mark[] { return [{ x: LOT.x, z: LOT.z, n: NAME, c: LIME }]; }
}
export const vanBash = new VanBash();
