/** Fishing and crabbing. Six real spots along the harbor have a post with rods to borrow. Cast, wait for the bobber to go under, strike, then hold the use key to reel and let go before the line snaps.
 *  Crab pots go in at the same spots and fill while you do something else. Everything works with the one use key, so it plays the same on a keyboard, a controller and a touch screen. */
import * as THREE from 'three';
import { G, clamp } from '../../../core/ctx';
import { book } from '../../../net/book';
import { usd } from '../../../game/econ';
import type { Prompt } from '../../../game/game';
import { h } from '../../../ui/dom';
import { REGION } from '../../../core/region';
import type { Mark, Thing } from '../town';
import { did, nowMs, today } from '../life/life';
import { put, st, whole } from '../nature/log';
import { bobber, buoy, drop, fish, mesh, post, rod, ROD } from './models';
import { Kit } from '../../../world/kit';
import { T } from './save';
import { ALL, bite, haul, hooked, kind, lbs, POT, price, reel, SPOTS, weigh, type Fight, type Fish, type Spot, type When } from './sea';

/** Metres from a spot's post at which it can be used, and how far you may shuffle about while fishing. */
const NEAR = 5, STRAY = 2.6; /** Seconds to answer a bite. */ const STRIKE = 1.5;
const month = () => new Date((today() + 4) * 864e5).getUTCMonth() + 1;
export const when = (): When => ({ month: month(), night: G.world.sky.night > .45 });
/** Name of the use key, or the button a controller or touch screen has for it. */
const use = () => G.input.label('use');
interface Line { s: Spot; at: THREE.Vector3; st: 'fly' | 'wait' | 'bite' | 'reel' | 'show' | 'rest'; t: number; f?: Fish; lb: number; q?: Fight; from: THREE.Vector3; to: THREE.Vector3; tug: boolean; /** Online: the server has been asked what is biting. */ asked?: boolean }

export const ALL_FISH = 600;
/** For the Journal: the day each kind was first landed, and the reward for one of everything. */
function caught(ids: string[]) { for (const id of ids) if (!st('on:f:' + id)) put('on:f:' + id, today()); whole('fish', ALL.every(f => T().best[f.id]), 'One of every catch', ALL_FISH); }
/** Crabs out of a pot, into the catch: also from a boat (boats/pots.ts). s: where the pot was. */
export function landed(L: ReturnType<typeof haul>, s: string) {
  const t = T(); for (const { f, lb } of L) { const o = t.fish[f.id] ??= { n: 0, lb: 0 }; o.n++; o.lb = Math.round((o.lb + lb) * 10) / 10; if (lb > (t.best[f.id] ?? 0)) t.best[f.id] = lb; } did('fish', L.length); G.econ.xp(4 * L.length, { t: 'haul', s }); caught(L.map(q => q.f.id)); G.snd.ui('good'); const n = (id: string) => L.filter(q => q.f.id === id).length, w = [[n('dungeness'), 'Dungeness'], [n('redrock'), 'red rock']].filter(q => q[0]).map(q => q.join(' ')).join(' and '), day = today();
    G.ui.banner(`${L.length} ${L.length > 1 ? 'crabs' : 'crab'}`, `${w}. Worth ${usd(Math.round(L.reduce((a, q) => a + q.lb * price(q.f.id, day), 0)))} at the pier today.`, true); G.ui.redial('trade'); void G.game.save();
}
class Fishing implements Thing {
  line: Line | null = null; private rod?: THREE.Mesh; private rodK = -1; private bob?: THREE.Mesh; private cord?: THREE.Line; private prize?: THREE.Mesh; private box?: HTMLElement; private bar?: HTMLElement; private way?: HTMLElement; private words?: HTMLElement; private head?: HTMLElement; private floats = new Map<string, THREE.Mesh>(); private look = 0; private said = false;
  init() {
    for (const s of SPOTS) { const m = post(), [x, z] = this.stake(s); m.position.set(x, G.world.T.at(x, z), z); m.rotation.y = s.yaw; m.name = 'fish:' + s.id; G.scene.add(m); }
    const B = this.box = h('div', 'race sh'); B.style.cssText = 'display:none;padding:10px 14px;border-radius:10px;background:rgba(18,40,50,.62);width:230px'; this.head = h('small'); this.words = h('b'); this.words.style.fontSize = '20px'; const track = (c: string) => { const o = h('div'), i = h('div'); o.style.cssText = 'height:9px;border-radius:5px;margin-top:7px;overflow:hidden;background:rgba(255,255,255,.2)'; i.style.cssText = `height:100%;border-radius:5px;background:${c}`; o.append(i); B.append(o); return i; };
    B.append(this.head, this.words); this.bar = track('#6fd08c'); this.way = track('#7fc4e8'); document.getElementById('ui')!.append(B);
  }
  /** The post stands beside the spot, clear of the cast. */
  private stake(s: Spot): [number, number] { const a = Math.sin(s.yaw), b = Math.cos(s.yaw); return [s.x + b * 1.05 - a * .7, s.z - a * 1.05 - b * .7]; }
  private spot() { const p = G.player.p; return SPOTS.find(s => Math.hypot(s.x - p.x, s.z - p.z) < NEAR); }
  private water() { return (REGION.realSea ? G.world.sky.sea : G.world.sky.water).position.y; }
  prompts(L: Prompt[]) {
    const q = this.line; if (q) {
      if (q.st === 'wait') L.push({ label: 'Reel in and stop', go: () => this.stop(), d: -2 }); else if (q.st === 'bite') L.push({ label: 'Strike!', go: () => this.strike(), d: -2 });
      else if (q.st === 'reel') L.push({ label: 'Hold to reel, let go to ease off', go: () => { /* held, not pressed */ }, d: -2 }); else if (q.st === 'rest') L.push({ label: 'Cast again', go: () => this.cast(q.s), d: -2 }); else L.push({ label: q.st === 'fly' ? 'Casting…' : 'Nice catch', go: () => { /* the fish has the floor */ }, d: -2 }); return;
    }
    const s = this.spot(); if (!s || G.player.mode !== 'foot' || G.veh.cur) return; L.push({ label: `${T().pots ? 'Fish or crab' : 'Fish'} at ${s.n}`, go: () => void this.ask(s), d: 1.2 });
  }
  /** With crab pots to think about there is a choice to make; without, the use key casts straight away. */
  private async ask(s: Spot) {
    const t = T(), out = t.out.filter(o => o.at === s.id), free = t.pots - t.out.length, now = nowMs(); if (!t.pots) { this.cast(s); return; }
    const O: [string, () => void][] = [['Cast a line', () => this.cast(s)]]; if (out.length) { const m = Math.floor((now - Math.min(...out.map(o => o.t))) / 6e4); O.push([m < POT.least ? `Crab pot: down ${m} min, too soon` : `Haul in ${out.length > 1 ? `${out.length} crab pots` : 'your crab pot'} (${m < 60 ? `${m} min` : `${Math.floor(m / 60)} h`})`, () => this.haul(s)]); }
    if (free > 0) O.push([`Drop a crab pot (${free} left, ${usd(POT.bait)} of bait)`, () => this.sink(s)]); const n = await G.ui.choose(s.n, [...O.map(o => o[0]), 'Never mind']); O[n]?.[1]();
  }
  cast(s: Spot) {
    const P = G.player; this.clear(); P.yaw = s.yaw; P.speed = 0; const far = 9 + Math.random() * 3, side = (Math.random() - .5) * 3, sx = Math.sin(s.yaw), sz = Math.cos(s.yaw); let d = far; while (d < 30 && G.world.T.at(P.p.x + sx * d, P.p.z + sz * d) > this.water() - .4) d += 2; // out past the shallows
    const to = new THREE.Vector3(P.p.x + sx * d + sz * side, this.water(), P.p.z + sz * d - sx * side); this.line = { s, at: P.p.clone(), st: 'fly', t: 0, lb: 0, from: P.p.clone().setY(P.p.y + 1.6), to, tug: false }; void book.act({ t: 'cast', s: s.id }); P.person.once('Interact', undefined, 1.8); G.snd.foot('jump', .8);
    if (this.rodK !== T().rod) { drop(this.rod); this.rod = rod(T().rod); this.rodK = T().rod; G.scene.add(this.rod); } this.bob ??= G.scene.add(bobber()).children.at(-1) as THREE.Mesh; if (!this.cord) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(39), 3)); this.cord = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#e9eef0', transparent: true, opacity: .75 })); this.cord.frustumCulled = false; G.scene.add(this.cord); }
    this.rod!.visible = this.bob.visible = this.cord.visible = true; this.box!.style.display = ''; if (!G.s.stats.fished && !this.said) { this.said = true; G.ui.toast(`Wait for the bobber to go under, then press ${use()}. Hold it to reel, and let go when the line turns red.`, 'note', 'Fishing'); }
  }
  /** Online the server says what is on the hook. */
  private async server(q: Line) { const r = await book.act({ t: 'bite', n: when().night }), f = r.r?.f && kind(r.r.f); if (this.line !== q || q.st !== 'wait') return; if (f) { q.f = f; q.lb = r.r!.lb!; } else this.lose('Nothing is biting. Cast again.'); }
  private strike() { const q = this.line; if (q?.st !== 'bite') return; q.st = 'reel'; q.t = 0; q.q = hooked(q.f!, q.lb, T().rod); q.tug = false; G.snd.ui('splash'); }
  /** Puts the rod away. */
  stop() { this.clear(); this.line = null; if (this.rod) this.rod.visible = false; if (this.bob) this.bob.visible = false; if (this.cord) this.cord.visible = false; if (this.box) this.box.style.display = 'none'; }
  private clear() { drop(this.prize); this.prize = undefined; }
  private lose(why: string) { const q = this.line!; q.st = 'rest'; q.t = 0; G.snd.ui('bad'); G.ui.toast(why, 'note'); }
  private land() {
    const q = this.line!, f = q.f!, t = T(), first = !t.best[f.id], big = q.lb > (t.best[f.id] ?? 0); q.st = 'show'; q.t = 0; G.s.stats.fished = (G.s.stats.fished ?? 0) + 1; G.snd.ui('good'); const k = new Kit(); fish(k, f.id, clamp(.24 + q.lb ** .45 * .15, .25, .95)); this.prize = mesh(k); G.scene.add(this.prize);
    if (big) t.best[f.id] = q.lb; if (f.usd) { const o = t.fish[f.id] ??= { n: 0, lb: 0 }; o.n++; o.lb = Math.round((o.lb + q.lb) * 10) / 10; } did('fish', 1); G.econ.xp(first ? 25 : 6, { t: 'land' }); caught([f.id]);
    G.ui.banner(f.n, `${lbs(q.lb)}. ${f.back ?? `Worth ${usd(Math.round(q.lb * price(f.id, today())))} at the pier today.`}${first ? ' Your first!' : big && !f.back ? ' Your biggest yet!' : ''}`, true); G.ui.redial('trade'); void G.game.save();
  }
  // ---------------- crab pots
  private sink(s: Spot) { const t = T(); if (t.out.length >= t.pots || !G.econ.spend(POT.bait, 'Crab bait', { t: 'sink', s: s.id })) return; t.out.push({ at: s.id, t: nowMs() }); G.snd.ui('splash'); G.player.person.once('Interact', undefined, 1.8); G.ui.toast(`Pot down at ${s.n}. Give it an hour or two; it fills even while you are away.`, 'note', 'Crabbing'); this.look = 0; void G.game.save(); }
  private haul(s: Spot) {
    const t = T(), now = nowMs(), mine = t.out.filter(o => o.at === s.id), up = mine.filter(o => now - o.t >= POT.least * 6e4); if (!up.length) { G.ui.toast('Too soon. The crabs have not even smelled it yet.', 'note'); return; } const L = up.flatMap(o => haul((now - o.t) / 6e4, Math.floor(o.t / 1000))); t.out = t.out.filter(o => !up.includes(o)); landed(L, s.id); this.look = 0;
  }
  /** Where a pot's buoy floats, on the water off its spot. */
  private float(s: Spot, i: number): [number, number] { let d = 7; while (d < 40 && G.world.T.at(s.x + Math.sin(s.yaw) * d, s.z + Math.cos(s.yaw) * d) > this.water() - .5) d += 2; const o = -3 - i * 1.6; return [s.x + Math.sin(s.yaw) * d + Math.cos(s.yaw) * o, s.z + Math.cos(s.yaw) * d - Math.sin(s.yaw) * o]; }
  private pots() {
    const t = T(), want = new Set<string>(), n: Record<string, number> = {}; for (const o of t.out) { const s = SPOTS.find(q => q.id === o.at); if (!s) continue; const i = n[o.at] = (n[o.at] ?? -1) + 1, k = o.at + i; want.add(k); if (!this.floats.has(k)) { const m = buoy(), [x, z] = this.float(s, i); m.position.set(x, 0, z); G.scene.add(m); this.floats.set(k, m); } }
    for (const [k, m] of this.floats) if (!want.has(k)) { drop(m); this.floats.delete(k); }
  }
  private tip = new THREE.Vector3(); private hand = new THREE.Vector3();
  update(dt: number) {
    if ((this.look -= dt) < 0) { this.look = 2; this.pots(); } const w = this.water(); for (const m of this.floats.values()) { m.position.y = w + Math.sin(G.t * 1.7 + m.position.x) * .05; m.rotation.set(Math.sin(G.t * 1.3 + m.position.z) * .16, 0, Math.cos(G.t * 1.1) * .13); }
    const q = this.line; if (!q) return; const P = G.player, p = P.p; if (G.veh.cur || P.mode !== 'foot' || P.rag || Math.hypot(p.x - q.at.x, p.z - q.at.z) > STRAY) { if (q.st === 'reel' || q.st === 'bite') G.ui.toast('You walked off and it got away.', 'note'); this.stop(); return; } if (G.game.scene) return; q.t += dt; if (P.speed < .3) P.yaw = q.s.yaw;
    const B = this.bob!, c = B.position; if (q.st === 'fly') { const k = Math.min(1, q.t / .9); c.lerpVectors(q.from, q.to, k); c.y += Math.sin(k * Math.PI) * 3; if (k === 1) { q.st = 'wait'; q.t = -(4 + Math.random() * 10); G.snd.ui('splash'); } }
    else if (q.st === 'wait') { c.copy(q.to); c.y = w + Math.sin(G.t * 2.2) * .025; if (q.t > -1.4 && q.t < -.2 && !q.tug) { q.tug = true; c.y -= .05; } if (q.t > -1.4) c.y -= Math.max(0, Math.sin(q.t * 14)) * .04; if (q.t > -1.4 && book.on && !q.asked) { q.asked = true; void this.server(q); } if (q.t >= 0 && (q.f || !book.on)) { if (!book.on) { q.f = bite(q.s.w, when(), T().rod); q.lb = weigh(q.f); } q.st = 'bite'; q.t = 0; G.snd.ui('splash'); } }
    else if (q.st === 'bite') { c.y = w - .22 + Math.sin(G.t * 30) * .05; if (q.t > STRIKE) this.lose('It took the bait and left. Strike as soon as the bobber goes under.'); }
    else if (q.st === 'reel') { const r = reel(q.q!, G.input.held('use'), dt), d = q.q!.d; c.lerpVectors(p, q.to, .12 + .88 * d); c.x += Math.sin(q.q!.time * 1.9) * q.q!.pull * 1.6 * d; c.y = w - .05 + Math.sin(G.t * 9) * .04; if (r === 'in') this.land(); else if (r === 'snap') this.lose(`Snap! That was ${q.lb > 8 ? 'a big one' : 'a feisty one'}. Let go when the line turns red.`); else if (r === 'off') this.lose('The line went slack and it shook the hook.'); }
    else if (q.st === 'show' && q.t > 3.4) { this.clear(); q.st = 'rest'; q.t = 0; } else if (q.st === 'rest' && q.t > 25) { this.stop(); return; }
    // the rod in the right hand, bent by the pull, and the line from its tip
    const R = this.rod!, bone = P.person.bones.hand_r; if (bone) bone.getWorldPosition(this.hand); else this.hand.copy(p).y += 1.05; const bent = q.st === 'reel' ? q.q!.t : q.st === 'bite' ? .35 : 0, lift = q.st === 'fly' ? .9 - q.t * .5 : q.st === 'show' ? 1.05 : .55 - bent * .3; R.position.copy(this.hand); R.rotation.set(-lift, q.s.yaw, 0, 'YXZ'); this.tip.set(0, 0, ROD).applyEuler(R.rotation).add(this.hand);
    if (q.st === 'show' && this.prize) { const z = this.prize; z.position.copy(this.tip); z.position.y -= .75; z.rotation.set(0, q.s.yaw + Math.PI + Math.sin(G.t * 3) * .5, Math.sin(G.t * 7) * .1 * Math.max(0, 1 - q.t / 3)); c.copy(z.position); } else if (q.st === 'rest') { c.copy(this.tip); c.y -= .55; }
    const a = (this.cord!.geometry.attributes.position as THREE.BufferAttribute), sag = q.st === 'wait' ? 1 : q.st === 'reel' ? .5 * (1 - bent) : .1; for (let i = 0; i < 13; i++) { const k = i / 12; a.setXYZ(i, this.tip.x + (c.x - this.tip.x) * k, this.tip.y + (c.y - this.tip.y) * k - Math.sin(k * Math.PI) * sag * .7, this.tip.z + (c.z - this.tip.z) * k); } a.needsUpdate = true; this.hud(q);
  }
  private hud(q: Line) {
    const f = q.q, t = f && q.st === 'reel' ? f.t : 0; this.head!.textContent = q.s.n; this.words!.textContent = q.st === 'fly' ? 'Casting…' : q.st === 'wait' ? 'Waiting…' : q.st === 'bite' ? 'Now!' : q.st === 'reel' ? t > .78 ? 'Ease off!' : t < .06 ? 'Too loose!' : 'Fish on!' : q.st === 'show' ? `${q.f!.n}, ${lbs(q.lb)}` : 'Cast again?';
    this.bar!.style.width = `${t * 100}%`; this.bar!.style.background = t > .78 ? '#ff5a4a' : t > .55 ? '#ffc14d' : '#6fd08c'; this.way!.style.width = f && q.st === 'reel' ? `${(1 - f.d) * 100}%` : '0'; for (const b of [this.bar!, this.way!]) b.parentElement!.style.display = q.st === 'reel' ? '' : 'none';
  }
  marks(): Mark[] { return SPOTS.map(s => ({ x: s.x, z: s.z, n: `Fishing: ${s.n}${T().out.some(o => o.at === s.id) ? ' (your crab pot)' : ''}`, c: '#58c4e8' })); }
}
export const fishing = new Fishing();
