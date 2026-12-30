/** The Homecoming Light, a longer story in six parts with people from the other missions. Nettie's radio picks up a voice; it comes from an old box out on Ediz Hook, and belongs to Walt's
 *  sister Josie, who left on her tug thirty years ago. Get the harbor's old lamp back together from the people who kept its pieces, and light her way in through the fog.
 *  It opens once the Golden Crab Pot is home (caper.ts). How far you got is kept in the save's stats ('light', and 'light:' + a detail). Local to each player.
 *  words.ts has what is said, plan.ts the places and the rules, model.ts what is built. When it is over, the lamp burns on the Hook every night. */
import * as THREE from 'three';
import { G, clamp } from '../../../core/ctx';
import { usd } from '../../../game/econ';
import type { Prompt } from '../../../game/game';
import type { Look } from '../../../npc/chars';
import { h, miles } from '../../../ui/dom';
import { nettie, NETTIE, caper, walt } from '../caper';
import { wear } from '../outfit';
import { past } from '../past';
import { races } from '../races';
import { GUS } from '../tales/strongbox';
import { elwha, hogback, strongbox } from '../tales/tales';
import type { Mark, Thing } from '../town';
import { work } from '../work';
import { beam, glow, halo, josephine, lamp, post, raft, UP, type Lit } from './model';
import { bearing, clampAngle, compass, DOT_HERE, EARS, ENOUGH, HANDS, HITS, JOSIE_HERE, KNOCKS, LAMP, MOOR, NEAR_ENOUGH, PACES, RAFTS, signal, SUDDEN, TRUE, Tug, WALT_HERE, WALT_THERE, type Spot } from './plan';
import { CHEERS, NAME, PARTS, SAY } from './words';

/** Where the story stands: not begun, listening, looking for the box, finding Walt, collecting brass, fetching the lens, carrying it, lighting the lamp, Josie ashore, over. */
export const enum At { New, Listen, Box, Walt, Brass, Lens, Carry, Lamp, Shore, Done }
const PAY = 500, COLOR = '#ffd98a', DEG = 180 / Math.PI, CRAB_HOME = 5;
/** The people with brass, by bit. */
const GUS_BIT = 1, OPAL_BIT = 2, DOT_BIT = 4, ALL = 7;
const EVENING = { hour: 20.4, fog: .0032 };
/** The view while the lamp is worked: metres up and back, how far down it looks (radians), and how wide. */
const GULL = { up: 58, back: 46, down: .2, fov: 38 };
const away = (q: Spot) => Math.hypot(q.x - G.player.p.x, q.z - G.player.p.z), ground = (q: Spot) => G.world.T.at(q.x, q.z);
const josie = (): Look => wear({ shape: 'f2', hair: -1, x: ['beanie', 'under'], hat: '#24406b', skin: 0, hairTint: '#a9a9ac', h: 1 }, 'Work Clothes'), dot = (): Look => wear({ shape: 'f2', hair: -1, x: ['cap', 'under', 'glasses'], hat: '#1f6f6a', skin: 3, hairTint: '#d3d1cc', h: .95 }, 'Rain Shell');

interface Scene { tug: Tug; t: number; warned: number }
class Light implements Thing {
  /** The lamp is being worked. */ run: Scene | null = null; private ear = -1; private talking = false; private box?: HTMLElement; private seen = '';
  private lamp?: THREE.Group; private beam?: THREE.Mesh; private far?: THREE.Sprite; private boat: Lit | null = null; private rafts: Lit[] = []; private swing = bearing(LAMP, MOOR); private speed = 0; private party = false; private cheer = -1; private called = false; private beat = 0; private dotIn = false; private look = 0;
  get at(): At { return G.s.stats.light ?? At.New; }
  private stat(k: string) { return G.s.stats['light:' + k] ?? 0; }
  private keep(k: string, v: number) { G.s.stats['light:' + k] = v; }
  /** Nettie has it to give once her trophy is back. */
  get open() { return (G.s.stats.caper ?? 0) >= CRAB_HOME; }
  /** The listening spots that are still to do. */
  get left() { return EARS.filter((_, i) => !(this.stat('ears') >> i & 1)); }
  /** Dot is busy showing the player around town (the guide's steps 1 to 6). */
  private get touring() { const g = G.s.stats.guide ?? 0; return g >= 1 && g <= 6; }
  /** Dot, wherever she is in town, or at Gateway if nobody has put her anywhere. */
  dotAt(): Spot { const a = G.crowd?.actors.find(a => a.id !== 'light-dot' && a.id !== 'light-party-dot' && a.name.startsWith('Dot ')); return a ?? DOT_HERE; }
  init() {
    const y = ground(LAMP), p = post(); p.position.set(LAMP.x, y, LAMP.z); G.scene.add(p); G.phys.createCollider(G.R.ColliderDesc.cuboid(.2, 1.3, .2).setTranslation(LAMP.x, y + 1.3, LAMP.z));
    this.lamp = lamp(); this.lamp.position.set(LAMP.x, y + UP, LAMP.z); this.beam = beam(); this.beam.position.copy(this.lamp.position); this.far = halo('#ffdf9a', 9); this.far.position.copy(this.lamp.position); G.scene.add(this.lamp, this.beam, this.far); this.aim(this.swing);
    this.box = h('div', 'race sh'); this.box.style.cssText = 'display:none;padding:8px 14px;border-radius:10px;background:rgba(18,40,50,.55)'; document.getElementById('ui')!.append(this.box); this.stage();
  }
  private person(id: string, name: string, look: Look, q: Spot & { yaw?: number }) { G.crowd.setActor({ id: 'light-' + id, name, look, x: q.x, z: q.z, yaw: q.yaw ?? bearing(q, LAMP), anim: 'Idle_Loop' }); }
  /** Puts everyone and everything where the story has them. */
  private stage() {
    const at = this.at; for (const n of ['walt', 'josie', 'dot', ...CHEERS.map(c => 'party-' + c[0])]) G.crowd.removeActor('light-' + n); if (at >= At.Walt) caper.waltLeaves();
    if (at >= At.Walt && at < At.Carry) this.person('walt', 'Walt Pruitt', walt(), WALT_THERE); else if (at >= At.Carry) this.person('walt', 'Walt Pruitt', walt(), WALT_HERE);
    if (at >= At.Shore) this.person('josie', 'Josie Pruitt', josie(), JOSIE_HERE); this.dotIn = false; this.placeDot();
    if (this.party) { const L: Record<string, [string, Look]> = { nettie: ['Nettie Halvorsen', nettie()], gus: [strongbox.teller.n, strongbox.teller.look()], opal: [hogback.teller.n, hogback.teller.look()], june: [elwha.teller.n, elwha.teller.look()], dot: ['Dot Lindgren', dot()] }; CHEERS.forEach(([id], i) => this.person('party-' + id, ...L[id], ring(i))); }
    this.lamp!.visible = at >= At.Lamp; if (at >= At.Shore) { this.boat ??= this.launch(); this.dock(); } else if (!this.run) { this.boat?.free(); this.boat = null; }
  }
  private launch() { const b = josephine(); G.scene.add(b.g); return b; }
  private dock() { this.boat!.g.position.set(MOOR.x, G.world.meta.lake, MOOR.z); this.boat!.g.rotation.set(0, -1.75, 0); this.boat!.lit(0); }
  /** Somebody has to have the shutter: Dot stands at Gateway unless she is already in town. */
  private placeDot() { const need = this.at === At.Brass && this.dotAt() === DOT_HERE; if (need === this.dotIn) return; this.dotIn = need; if (need) this.person('dot', 'Dot Lindgren', dot(), DOT_HERE); else G.crowd.removeActor('light-dot'); }
  private go(at: At) {
    G.s.stats.light = at; this.stage(); this.lead(); void G.game.save();
  }
  private lead() { const n = this.next(); if (n && !this.pacing) G.game.mark(n.x, n.z, n.n); else if (G.s.waypoint) { G.s.waypoint = null; G.game.reroute(); } }
  /** Counting Gus's paces: the map is no help. */
  private get pacing() { return this.at === At.Brass && this.stat('told') === 1 && !(this.stat('brass') & GUS_BIT) && away(GUS) < 70; }
  /** Who still has brass. */
  private holders(): (Spot & { n: string })[] { const b = this.stat('brass'); return [...b & GUS_BIT ? [] : [{ x: GUS.x, z: GUS.z, n: 'Gus: the crank' }], ...b & OPAL_BIT ? [] : [{ x: hogback.where().x, z: hogback.where().z, n: 'Opal: the hood' }], ...b & DOT_BIT ? [] : [{ x: this.dotAt().x, z: this.dotAt().z, n: 'Dot: the shutter' }]]; }
  /** Where to go next, and what for. */
  next(): (Spot & { n: string; t: string }) | null {
    const near = <T extends Spot>(L: T[]) => [...L].sort((a, b) => away(a) - away(b))[0];
    switch (this.at) {
      case At.New: return this.open ? { ...NETTIE, n: 'Nettie, City Pier', t: 'Nettie’s old radio has started talking in the night.' } : { ...NETTIE, n: 'Nettie, City Pier', t: 'Opens when the Golden Crab Pot is home.' };
      case At.Listen: { const e = near(this.left); return e ? { x: e.x, z: e.z, n: `Listen: ${e.n}`, t: `Take the radio to three places on the water and find where the voice comes from. ${EARS.length - this.left.length} of ${EARS.length} done.` } : null; }
      case At.Box: return { ...LAMP, n: 'Where the lines cross', t: 'All three bearings cross out on the Spit, at Harborview Park. See what is there.' };
      case At.Walt: return { x: WALT_THERE.x, z: WALT_THERE.z, n: 'Walt, Sail and Paddle Park', t: 'Ask Walt about the voice and the empty post.' };
      case At.Brass: { const q = near(this.holders()); return q ? { ...q, t: `Collect the pieces of the lamp from Gus, Opal and Dot. ${3 - this.holders().length} of 3.` } : null; }
      case At.Lens: { const w = elwha.where(); return { x: w.x, z: w.z, n: 'June: the lens', t: 'Fetch the lens from June. You will want a car to carry it.' }; }
      case At.Carry: return { ...LAMP, n: 'Walt, at the lamp post', t: 'Drive the lens out to Walt at Harborview Park, gently.' };
      case At.Lamp: return { ...LAMP, n: 'The Homecoming Light', t: 'Light the lamp with Walt, and bring Josie in.' };
      case At.Shore: return { ...LAMP, n: 'Josie', t: 'Josie is ashore. Go and meet her.' };
      default: return null;
    }
  }
  prompts(L: Prompt[]) {
    if (this.talking) return; const at = this.at, add = (label: string, f: () => unknown, d = -7) => L.push({ label, go: () => void this.talk(async () => { await f(); }), d }), say = (who: string, l: string[]) => () => G.ui.dialogue(l, who);
    if (this.run) { add('Let go of the lamp', () => this.leave(''), -9); return; } if (G.player.mode !== 'foot' || work.run || races.run || hogback.run) return;
    if (this.ear >= 0) { add(this.level() < ENOUGH ? 'Put the radio away' : 'Mark this bearing', () => this.mark(), -9); return; }
    const w = away(WALT_HERE) < 3, b = this.stat('brass');
    if (at === At.New && this.open && away(NETTIE) < 3) add('Talk to Nettie', () => this.ask());
    if (at === At.Listen) EARS.forEach((e, i) => { if (!(this.stat('ears') >> i & 1) && away(e) < 5) add('Listen to the radio', () => { this.ear = i; G.ui.toast('Turn until the voice is loudest, then mark it.', 'note', NAME); }); });
    if (at === At.Box && away(LAMP) < 3) add('Open the old box', () => this.open_());
    if (at === At.Walt && away(WALT_THERE) < 3) add('Talk to Walt', () => this.walt()); if ((at === At.Brass || at === At.Lens) && away(WALT_THERE) < 3) add('Talk to Walt', say('Walt Pruitt', SAY.waltWaits));
    if (at === At.Brass) {
      if (!(b & GUS_BIT)) { if (away(GUS) < 3) add('Ask Gus about the lamp', () => this.gus()); else if (this.stat('told') && this.offX() ** 2 + this.offZ() ** 2 < NEAR_ENOUGH ** 2) add('Dig here', () => this.dig(), -8); }
      if (!(b & OPAL_BIT) && away(hogback.where()) < 3) add('Ask Opal about the lamp', () => this.opal()); if (!(b & DOT_BIT) && !this.touring && away(this.dotAt()) < 3) add('Ask Dot about the lamp', () => this.piece(DOT_BIT, 'Dot Lindgren', SAY.dot, 'the shutter'));
    }
    if (at === At.Lens && away(elwha.where()) < 3 && !elwha.count) add('Ask June about the lens', () => this.june());
    if (at === At.Carry && w) add('Give Walt the lens', () => this.give()); if (at === At.Lamp && w) add('Talk to Walt', () => this.ready());
    if (at === At.Shore && Math.min(away(JOSIE_HERE), away(WALT_HERE)) < 4) add('Welcome Josie home', () => this.shore());
    if (at === At.Done) { const j = away(JOSIE_HERE); if (Math.min(j, away(WALT_HERE)) < 2.6) add(j < away(WALT_HERE) ? 'Talk to Josie' : 'Talk to Walt', j < away(WALT_HERE) ? say('Josie Pruitt', SAY.josieHome) : say('Walt Pruitt', SAY.waltHome)); }
  }
  private async talk(f: () => Promise<void>) { if (this.talking) return; this.talking = true; try { await f(); } finally { this.talking = false; } }
  private part(i: number, sub: string) { G.ui.banner(PARTS[i], `${NAME}, part ${i + 1} of ${PARTS.length}. ${sub}`, true); }

  // ---------------- one: the radio
  private async ask() { if (await G.ui.dialogue(SAY.ask, 'Nettie Halvorsen', ['Give me the radio', 'Not tonight']) !== 0) return; this.keep('ears', 0); this.go(At.Listen); this.part(0, 'Listen from three places along the water.'); }
  /** Which way the player is looking, and how many degrees that is off the box. */
  private facing() { const d = G.cam.getWorldDirection(D); return Math.atan2(d.x, d.z); }
  private off() { return clampAngle(this.facing() - bearing(EARS[this.ear], LAMP)) * DEG; }
  private level() { return signal(this.off(), EARS[this.ear].echo); }
  private mark() {
    const i = this.ear, e = EARS[i], lv = this.level(); if (lv < ENOUGH) { this.hush(); return; } if (Math.abs(this.off()) > TRUE) { G.ui.toast(Math.abs(this.off()) > 45 ? 'That is an echo off the hills. The real one is louder.' : 'Close. Turn a little until it is as loud as it gets.', 'note', NAME); return; }
    this.keep('ears', this.stat('ears') | 1 << i); this.hush(); G.snd.ui('found'); const n = this.left.length, deg = compass(bearing(e, LAMP)); this.go(n ? At.Listen : At.Box);
    if (n) G.ui.toast(`${e.heard} Bearing ${deg}°, drawn on your map. ${EARS.length - n} of ${EARS.length}.`, 'note', 'The voice'); else this.part(1, `${e.heard} The three lines cross out on the Spit.`);
  }
  private hush() { this.ear = -1; this.hud(); }
  private listen(dt: number) {
    const e = EARS[this.ear]; if (away(e) > 9 || G.player.mode !== 'foot') { this.hush(); G.ui.toast('You moved off. Go back to listen again.', 'note', NAME); return; }
    const k = this.level(), n = Math.round(k * 8); if ((this.beat -= dt * (.6 + 6 * k)) < 0) { this.beat = 1; G.snd.ui('click'); } this.hud('Radio', '▮'.repeat(n) + '▯'.repeat(8 - n), `${compass(this.facing())}° · ${k > .93 ? 'A voice, clear as day' : k > ENOUGH ? 'Somebody is talking' : k > .2 ? 'Something, under the static' : 'Static'}`);
  }

  // ---------------- two and three: the box, and Walt
  private async open_() { G.snd.kitchen('chop'); await G.ui.dialogue(SAY.box, 'Radio'); this.go(At.Walt); this.part(2, 'Find Walt at Sail and Paddle Park, back along the Spit.'); }
  private async walt() {
    const L = [...SAY.walt]; L[1] = G.s.stats.caperEnd === 1 ? SAY.waltTold : SAY.waltKept; if (await G.ui.dialogue(L, 'Walt Pruitt', ['I’ll get them', 'Give me a minute']) !== 0) return; this.keep('brass', 0); this.keep('told', 0); this.go(At.Brass); this.part(3, 'Gus, Opal and Dot each kept a piece.');
  }

  // ---------------- four: the brass
  /** How far the player is from where Gus buried it, in paces. */
  private offX() { return GUS.x - PACES.west - G.player.p.x; } private offZ() { return GUS.z - PACES.north - G.player.p.z; }
  private async piece(bit: number, who: string, lines: string[], what: string) {
    if (lines.length) await G.ui.dialogue(lines, who); const b = this.stat('brass') | bit; this.keep('brass', b); this.hud(); G.snd.ui('found'); if (b !== ALL) { this.go(At.Brass); G.ui.toast(`You have ${what}. ${3 - this.holders().length} of 3.`, 'note', NAME); } else { this.go(At.Lens); this.part(4, 'That is all the brass. June has the lens.'); }
  }
  private async gus() { const again = this.stat('told') === 1; await G.ui.dialogue(again ? SAY.gusAgain : SAY.gus, strongbox.teller.n); this.keep('told', 1); this.lead(); }
  private async dig() { G.snd.kitchen('chop'); await this.piece(GUS_BIT, 'Gus', SAY.dig, 'the crank'); }
  private async opal() { const n = await G.ui.dialogue(SAY.opal, hogback.teller.n, SAY.opalAsks); if (n < 0) return; await this.piece(OPAL_BIT, hogback.teller.n, n === 0 ? SAY.opalYes : SAY.opalNo, 'the hood'); }

  // ---------------- five: the lens
  private async june() { await G.ui.dialogue(this.stat('loose') ? SAY.juneAgain : SAY.june, elwha.teller.n); this.keep('knocks', 0); this.go(At.Carry); G.ui.banner('The lens', 'Take it out to Walt at Harborview Park. Drive gently.', true); }
  private carry() {
    const v = G.veh.cur ? Math.abs(G.veh.cur.speed) : 0, was = this.speed; this.speed = v; let k = this.stat('knocks'); if (G.veh.cur && was - v > SUDDEN) {
      this.keep('knocks', ++k); G.snd.ui('fail'); if (k >= KNOCKS) { this.keep('loose', 1); this.go(At.Lens); this.hud(); G.ui.banner('The lens shook loose', 'It isn’t broken. Take it back to June and she’ll pack it again.', true); return; } G.ui.toast(['The moss took that one.', 'Glass against brass. Easy.', 'One more like that and it’s loose.'][k - 1], 'warn', 'The lens');
    }
    this.hud('The lens', ['Snug', 'Shifting', 'Rattling', 'Nearly loose'][k], `${miles(away(LAMP))} to the lamp post`);
  }
  private async give() { await G.ui.dialogue(SAY.give, 'Walt Pruitt'); this.hud(); G.snd.ui('good'); this.go(At.Lamp); this.part(5, 'Talk to Walt when you are ready to light it.'); }

  // ---------------- six: bringing her in
  private async ready() { if (await G.ui.dialogue(SAY.ready, 'Walt Pruitt', ['Light it', 'Give me a minute']) === 0) await this.light(); }
  private async light() {
    await G.ui.fade(true); const P = G.player, tug = new Tug(); past.evening = EVENING; past.view = () => this.gull(); this.above(true); this.boat ??= this.launch(); this.rafts = RAFTS.map((q, i) => { const r = raft(i); r.g.position.set(q.x, G.world.meta.lake, q.z); G.scene.add(r.g); return r; });
    const yaw = bearing(LAMP, tug); P.teleport(HANDS.x, ground(HANDS) + .05, HANDS.z, yaw); P.cy = yaw + Math.PI; P.cp = 0; P.mode = 'busy'; P.person.play('Idle_Loop', .1); this.swing = yaw; this.run = { tug, t: 0, warned: 0 }; this.sail(tug); await G.ui.fade(false); G.snd.ui('good'); G.ui.banner('The Homecoming Light', 'Look where you want the light to go. Josie steers for it. Keep her off the log rafts.', true);
  }
  private aim(yaw: number) { this.swing = yaw; this.lamp!.rotation.y = this.beam!.rotation.y = yaw; this.beam!.rotation.x = 0; }
  private sail(t: Tug) { const g = this.boat!.g; g.position.set(t.x, G.world.meta.lake + Math.sin(G.t * .9) * .12, t.z); g.rotation.set(Math.sin(G.t * .8) * .015, t.yaw, Math.sin(G.t * 1.1) * .03); }
  /** From high behind the lamp, so the rafts and the way between them can be seen. The mouse still turns it. */
  private gull() {
    const P = G.player, c = G.cam, dx = -Math.sin(P.cy), dz = -Math.cos(P.cy), x = LAMP.x - dx * GULL.back, z = LAMP.z - dz * GULL.back, down = GULL.down + clamp(P.cp, -.12, .25); P.cp = clamp(P.cp, -.12, .25);
    c.position.set(x, G.world.meta.lake + GULL.up, z); c.lookAt(x + dx, c.position.y - Math.tan(down), z + dz); if (Math.abs(c.fov - GULL.fov) > .05) { c.fov = GULL.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  private above(on: boolean) { const m = this.beam?.material as THREE.ShaderMaterial | undefined; if (m) { m.uniforms.high.value = on ? 1 : 0; m.side = on ? THREE.FrontSide : THREE.DoubleSide; m.needsUpdate = true; } }
  private steer(R: Scene, dt: number) {
    if (G.player.mode !== 'busy' || away(HANDS) > 30 /* a taxi from the phone */) { this.clear(); return; } R.t += dt; const want = this.facing(), d = clampAngle(want - this.swing); this.aim(this.swing + clamp(d, -1.6 * dt, 1.6 * dt)); /* it is a heavy old thing */ G.player.yaw = this.swing;
    const T = R.tug, e = T.step(this.swing, dt), lit = (q: Spot) => clamp(1.25 - Math.abs(clampAngle(this.swing - bearing(LAMP, q))) * DEG / 6, 0, 1); this.sail(T); this.boat!.lit(lit(T) * .5); RAFTS.forEach((q, i) => { const r = this.rafts[i]; r.lit(lit(q) * .7); r.g.position.y = G.world.meta.lake + Math.sin(G.t * .7 + i) * .08; r.g.children[1].visible = (G.t * .8 + i * .37) % 1 < .55; });
    this.hud('Bring Josie in', miles(Math.hypot(T.x - MOOR.x, T.z - MOOR.z)), `${T.sees ? 'She sees the light' : 'She can’t see the light'}${T.hits ? ` · ${T.hits} of ${HITS} knocks` : ''}`); if (!T.sees && R.t > 4 && G.t - R.warned > 9) { R.warned = G.t; G.ui.toast('Put the light back on her.', 'warn', 'Walt Pruitt'); }
    if (e === 'hit' || e === 'lost') { G.snd.crash(.5); if (e === 'hit') G.ui.toast(T.hits === 1 ? 'Logs! Lead her around them.' : 'She can’t take another like that!', 'warn', 'Walt Pruitt'); } if (e === 'lost') void this.talk(() => this.leave('lost')); else if (e === 'home') void this.talk(() => this.home());
  }
  /** Takes the scene down. The fog stays while keep is set. */
  private clear(keep = false) { this.run = null; past.view = null; this.above(false); this.hud(); for (const r of this.rafts) r.free(); this.rafts = []; if (!keep) past.evening = null; if (G.player.mode === 'busy') G.player.mode = 'foot'; this.stage(); }
  /** Went online or came back: the other save has its own place in the story. */
  swapped() { if (!this.lamp) return; this.ear = this.cheer = -1; this.party = this.called = false; if (this.run) this.clear(); past.evening = null; this.hud(); this.stage(); }
  private async leave(why: '' | 'lost') { if (!this.run) return; await G.ui.fade(true); this.clear(); await G.ui.fade(false); if (why) await G.ui.dialogue(SAY.lost, 'Walt Pruitt'); else G.ui.toast('Talk to Walt to light it again.', 'note', NAME); }
  private async home() {
    if (!this.run) return; G.snd.horn(); await G.ui.fade(true); if (!this.run) { await G.ui.fade(false); return; } this.party = true; this.clear(true); this.go(At.Shore); const P = G.player, q = { x: 177.6, z: -2576.4 }; P.teleport(q.x, ground(q) + .05, q.z, bearing(q, JOSIE_HERE)); P.cy = bearing(q, MOOR) + Math.PI; this.aim(bearing(LAMP, MOOR)); await G.ui.fade(false); this.cheer = 0; this.beat = 1.5; G.ui.banner('She’s home', 'Go and meet Josie.', true);
  }
  private async shore() {
    const n = await G.ui.dialogue(SAY.shore, 'Josie Pruitt', SAY.shoreAsks); if (n < 0) return; await G.ui.dialogue([...n === 0 ? SAY.nudge : SAY.minute, ...SAY.after], 'Josie Pruitt'); this.keep('end', n + 1); this.go(At.Done);
    const r = G.econ.reward('job', 'pa:light'); G.econ.money(PAY, 'From everyone in the harbor', 'light'); G.ui.banner('The light is on', `It burns on the Spit every night now. Look for it from downtown.\n+${r.xp} XP, +${usd(r.money + PAY)}`, true); void G.game.save();
  }

  update(dt: number) {
    if (!this.lamp) return; const at = this.at, night = G.world.sky.night, on = this.run || (at >= At.Shore && (past.evening || night > .35)) ? 1 : 0; this.look += (on - this.look) * Math.min(1, dt * 1.5); const near = away(LAMP); glow(this.lamp, this.look); this.beam!.visible = this.look > .03 && at >= At.Lamp && near < 1600; this.far!.visible = this.look > .03 && at >= At.Lamp; ((this.beam as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.k.value = this.look * (this.run ? 1 : .6); this.far!.scale.setScalar(clamp(near * .03, 3, 34));
    if (this.run) { if (!G.game.scene && !this.talking && !G.ui.blocking) this.steer(this.run, dt); return; } if (G.game.scene) return;
    if (at === At.New) { if (this.open && !this.called && away(NETTIE) < 13) { this.called = true; const n = G.crowd.actors.find(a => a.id === 'nettie')?.n; if (n) G.crowd.bark(n, 'Psst. Do you believe in ghosts?'); } return; }
    if (at === At.Listen && this.ear >= 0 && !G.ui.blocking) this.listen(dt);
    if (at === At.Brass) { this.placeDot(); if (this.pacing && G.player.mode === 'foot') { const w = Math.round(GUS.x - G.player.p.x), n = Math.round(GUS.z - G.player.p.z); this.hud('Paces from Gus', `${Math.abs(w)} ${w >= 0 ? 'west' : 'east'}, ${Math.abs(n)} ${n >= 0 ? 'toward the harbor' : 'away from it'}`, `Gus said ${PACES.west} west, ${PACES.north} toward the harbor`); } else this.hud(); }
    if (at === At.Carry) this.carry(); if (at >= At.Shore) { this.boat!.g.position.y = G.world.meta.lake + Math.sin(G.t * .8) * .08; if (at === At.Done || !past.evening) this.aim(this.swing + dt * .12); }
    if (this.cheer >= 0 && this.party && (this.beat -= dt) < 0 && !G.ui.blocking) { const [id, t] = CHEERS[this.cheer] ?? []; this.beat = 2.6; this.cheer = id ? this.cheer + 1 : -1; const n = G.crowd.actors.find(a => a.id === 'light-party-' + id)?.n; if (n && t) G.crowd.bark(n, t); }
    if (this.party && near > 170) { this.party = false; past.evening = null; this.stage(); }
  }
  private hud(head = '', big = '', sub = '') { const s = [head, big, sub].join('|'); if (s === this.seen) return; this.seen = s; this.box!.style.display = head ? '' : 'none'; if (head) this.box!.replaceChildren(h('small', '', head), h('b', '', big), h('small', '', sub)); }
  marks(): Mark[] {
    const at = this.at, m = (q: Spot, n: string): Mark => ({ x: q.x, z: q.z, n, c: COLOR }); if (this.run || at === At.Done || (at === At.New && !this.open)) return [];
    if (at === At.Listen || at === At.Box) { // the bearings taken so far, as dotted lines
      const L = EARS.flatMap((e, i) => { if (!(this.stat('ears') >> i & 1)) return []; const d = Math.hypot(e.x - LAMP.x, e.z - LAMP.z), n = Math.floor(d / 130); return Array.from({ length: n }, (_, k) => m({ x: e.x + (LAMP.x - e.x) * (k + 1) * 130 / d, z: e.z + (LAMP.z - e.z) * (k + 1) * 130 / d }, '')); }); return [...L, ...at === At.Box ? [m(LAMP, 'Where the lines cross')] : this.left.map(e => m(e, `Listen: ${e.n}`))];
    }
    if (at === At.Brass) return this.holders().map(q => m(q, q.n)); const n = this.next(); return n ? [m(n, at === At.New ? NAME : n.n)] : [];
  }
}
/** Where the others stand when she comes in: a loose half ring behind the lamp. */
export const ring = (i: number): Spot => ({ x: LAMP.x + [-5.2, -2.4, 1.6, 3.8, 5.6][i], z: LAMP.z - [3.4, 5.4, 6, 4.4, 2.2][i] });
const D = new THREE.Vector3();
export const light = new Light();
/** The story's row for the Gigs app (work.ts). */
export const lightRow = () => { const n = light.next(); return { n: NAME, t: n ? n.t : 'Done. The lamp burns on the Spit every night.', to: n ? { x: n.x, z: n.z, n: n.n } : null }; };
