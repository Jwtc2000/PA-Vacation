/** The first ten minutes in Port Angeles. Dot Lindgren, a retired bus driver (and the racer in races.ts), meets a new player at Gateway Transit Center, walks them to a first delivery, lends them a scooter and sees them
 *  to City Pier, where the first mission begins. Each control is told when it is first needed. It can be turned down at the start, and dropped later by talking to Dot or in the Gigs app;
 *  players who began before it existed can ask her for it. How far it has got is kept in the save's stats as 'guide'. Local to each player. The places are real, Dot is made up. */
import { G, angDiff, clamp, damp } from '../../core/ctx';
import type { Action } from '../../core/input';
import { shopName } from '../../pa/brands';
import { usd } from '../../game/econ';
import type { Prompt } from '../../game/game';
import { h } from '../../ui/dom';
import { caper, NAME as MISSION } from './caper';
import { wear } from './outfit';
import { races } from './races';
import type { Mark, Thing } from './town';
import { GIGS, work, type Gig, type Stop } from './work';

/** Where it stands: never begun, Dot is waiting, walking with her, at the pizza board, delivering, at the scooter, riding to the pier, done, turned down. */
export const enum At { New, Meet, Walk, Job, Deliver, Ride, Pier, Done, Off }
interface Place { x: number; z: number; yaw: number }
/** Dot at Gateway, at the delivery's door and on City Pier, and where the scooter stands. */
export const GATE: Place = { x: -60.2, z: -152.2, yaw: 2.3 }, DOOR: Place = { x: -169.5, z: -150.5, yaw: .5 }, PIER: Place = { x: 128, z: -240, yaw: -.25 }, SCOOTER: Place = { x: -171.8, z: -147.3, yaw: 2.5 };
/** Her way from Gateway to the pizza board on Front Street: along the bus lane, down the sidewalk and over the crossing, clear of the low walls and the street trees. */
export const WAY: [number, number][] = [[GATE.x, GATE.z], [-62.8, -149.2], [-66.1, -144], [-64.5, -137.8], [-57.7, -134.9], [-50.75, -130.2], [-44, -126.05], [-38.9, -122.9], [-34.1, -120], [-28.4, -116.45], [-23.75, -113.6], [-18.5, -110], [-18.5, -105.1], [-22.25, -96.9], [-23.1, -93.5], [-22, -88.5], [-26.7, -79.4], [-29, -77.4]];
/** The one stop of the first delivery, a few blocks along the flat. */
export const DROP: Stop = { x: -165, z: -152.4, n: 'the Sea Otter Hotel', who: [-167.2, -153.8] };
const PAY = 50, COLOR = '#7fe0c0', DOT = 'Dot Lindgren', STEPS = 5;

/** A line on the ground, measured in metres from its start. */
export class Line {
  private at: number[] = [0]; L: number;
  constructor(private p: [number, number][]) { for (let i = 1; i < p.length; i++) this.at.push(this.at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.L = this.at[p.length - 1]; }
  /** The point s metres along, and the way it runs there. */
  spot(s: number): Place { s = clamp(s, 0, this.L); let i = 1; while (i < this.p.length - 1 && this.at[i] < s) i++; const [a, b] = this.p[i - 1], [c, d] = this.p[i], k = (s - this.at[i - 1]) / (this.at[i] - this.at[i - 1]); return { x: a + (c - a) * k, z: b + (d - b) * k, yaw: Math.atan2(c - a, d - b) }; }
  /** How far along the nearest point to x, z is. */
  near(x: number, z: number) { let b = 1e9, at = 0; for (let s = 0; s <= this.L; s++) { const q = this.spot(s), d = Math.hypot(q.x - x, q.z - z); if (d < b) { b = d; at = s; } } return at; }
}
/** How fast Dot goes, in m/s. lead is how far ahead of the player she is along the way: she stays a few metres in front, hurries when passed and waits when left behind. */
export const stride = (lead: number, d: number) => d > 16 && lead > 0 ? 0 : lead > 9 ? 1.4 : lead > 4 ? 3 : lead > 0 ? 4 : 5.6;

const gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z), K = (a: Action) => G.input.label(a);
const dot = () => wear({ shape: 'f2', hair: -1, x: ['cap', 'under', 'glasses'], hat: '#1f6f6a', skin: 3, hairTint: '#d3d1cc', h: .95 }, 'Rain Shell');
/** The pizza job with a single stop close by. Made when needed: work.ts also asks this file for its row in the Gigs app. */
const first = (): Gig => ({ ...GIGS.find(g => g.id === 'pizza')!, id: 'first', n: 'First delivery', stops: () => [DROP] });

class Guide implements Thing {
  private way = new Line(WAY); private s = 0; private here: Place = GATE; private box?: HTMLElement; private seen = ''; private talking = false; private t = 0; private greeted = false; private called = 0; /** Deliveries done before this one. */ private had = -1;
  get at(): At { return G.s.stats.guide ?? At.New; }
  /** Whether it is under way. */
  get on() { return this.at > At.New && this.at < At.Done; }
  init() {
    if (!G.s.onboard && this.at === At.New) G.s.stats.guide = At.Meet; // only a new save has not been through main.ts's first start
    if (this.at === At.Deliver) G.s.stats.guide = At.Job; // a delivery doesn't outlast a visit
    this.box = h('div', 'race sh'); this.box.style.cssText = 'display:none;padding:8px 14px;border-radius:10px;background:rgba(18,40,50,.55);max-width:250px'; document.getElementById('ui')!.append(this.box);
    if (this.at === At.Walk) this.s = this.way.near(G.s.x, G.s.z); this.put(this.want());
  }
  /** Where Dot belongs at this step. */
  private want(): Place { switch (this.at) { case At.Walk: return this.way.spot(this.s); case At.Job: return this.way.spot(this.way.L); case At.Deliver: case At.Ride: return DOOR; case At.Pier: return PIER; default: return GATE; } }
  private put(q: Place) { this.here = { ...q }; G.crowd.setActor({ id: 'dot', name: DOT, look: dot(), ...q, anim: 'Idle_Loop' }); }
  private get actor() { return G.crowd.actors.find(a => a.id === 'dot'); }
  private bark(t: string) { const n = this.actor?.n; if (n) G.crowd.bark(n, t); }
  /** Where to go next, its name on the map, and what to do there. */
  next(): { x: number; z: number; n: string; t: string; i: number } | null {
    const end = this.way.spot(this.way.L);
    switch (this.at) {
      case At.Meet: return { ...GATE, n: 'Dot, Gateway Transit Center', t: 'Say hello to Dot', i: 1 };
      case At.Walk: return { ...end, n: shopName('Geoduck Pizza'), t: 'Walk with Dot', i: 2 };
      case At.Job: return { ...end, n: shopName('Geoduck Pizza'), t: `Press ${K('use')} at the board to start`, i: 3 };
      case At.Deliver: return { ...DROP, t: `Take the pizza to ${DROP.n}`, i: 3 };
      case At.Ride: return { ...SCOOTER, n: 'The yellow scooter', t: `Get on the scooter with ${K('ride')}`, i: 4 };
      case At.Pier: return { ...PIER, n: 'Dot, City Pier', t: 'Ride to City Pier and find Dot', i: 5 };
      default: return null;
    }
  }
  private unmark() { const w = G.s.waypoint, n = this.next(); if (w && n && gap(w, n) < 1) { G.s.waypoint = null; G.game.reroute(); } }
  private go(at: At) {
    this.unmark(); G.s.stats.guide = at; this.t = this.called = 0; const n = this.next(); if (n && at !== At.Meet && at !== At.Deliver /* the job leads the way itself */) G.game.mark(n.x, n.z, n.n); void G.game.save();
  }
  private tip(t: string) { G.ui.toast(t, 'note', 'How to'); }
  /** Another job, race or chase has the player busy, so this waits. */
  private busy() { return !!G.mog?.on || !!G.chess?.on || !!races.run || !!G.trials.run || !!work.run && work.run.g.id !== 'first'; }

  prompts(L: Prompt[]) {
    if (this.talking) return; const p = G.player.p, at = this.at; if (at === At.Job && !work.run && gap(p, this.way.spot(this.way.L)) < 5) { L.push({ label: `Start your first delivery · ${shopName('Geoduck Pizza')}`, go: () => void this.talk(() => this.job()), d: -6 }); return; }
    if (G.player.mode === 'foot' && gap(p, this.here) < 2.8) L.push({ label: 'Talk to Dot', go: () => void this.talk(() => at === At.Meet ? this.hello() : at === At.Pier ? this.end() : this.on ? this.chat() : this.again()), d: -5 });
  }
  private async talk(f: () => Promise<void>) { if (this.talking) return; this.talking = true; try { await f(); } finally { this.talking = false; } }
  private say(lines: string[], opts?: string[]) { return G.ui.dialogue(lines.map(l => 'them|' + l), DOT, opts, 'Drove the bus for 31 years'); }
  private async hello() {
    this.greeted = true; const n = await this.say(['First time in Port Angeles? You have the look. Everyone gets off that bus and turns around twice.', 'I’m Dot. I drove for Clam Transit for thirty-one years. Now I race on weekends and meet the bus for fun.', 'Let me show you around. Ten minutes, and you’ll have earned a little money and seen the water.'], ['Show me around', 'I’ll find my own way']);
    if (n === 0) this.begin(); else this.skip();
  }
  private begin() {
    this.s = this.way.near(this.here.x, this.here.z); this.go(At.Walk); G.ui.banner('Walk with Dot', 'She’ll wait if you stop to look around.', true);
    this.tip(G.input.mode === 'touch' ? 'Left thumb walks, right thumb looks around.' : G.input.mode === 'pad' ? `Left stick walks, right stick looks. Hold ${K('sprint')} to run.` : `${K('fwd')} ${K('left')} ${K('back')} ${K('right')} to walk, mouse to look. Hold ${K('sprint')} to run.`);
  }
  /** Drops it. Dot stays at Gateway and will still do it if asked. */
  skip() {
    if (!this.on) return; if (work.run?.g.id === 'first') work.stop(); this.unmark(); this.go(At.Off); this.hud(); G.ui.toast(`Have a look around, then. ${K('map')} opens the map, ${K('phone')} opens your phone: jobs are in the Gigs app. I’m at Gateway if you change your mind.`, 'note', 'Dot');
  }
  private async chat() {
    const at = this.at, n = await this.say([at === At.Walk ? 'Lovely, isn’t it? Water that way, mountains the other way. You can’t get very lost.' : at === At.Ride ? 'The yellow scooter, right behind me. It’s on my card, so be nice to it.' : 'Pizza first. It doesn’t get better cold.'], ['Keep going', 'Skip the rest']); if (n === 1) this.skip();
  }
  private async again() {
    const n = await this.say([this.at === At.Done ? 'Look at you, a regular local already. Want to go around again?' : 'Changed your mind? I can still show you around.'], ['Show me around', 'Not today']); if (n !== 0) return;
    if (gap(this.here, GATE) > 20) { this.greeted = false; this.go(At.Meet); G.game.mark(GATE.x, GATE.z, 'Dot, Gateway Transit Center'); await this.say(['Meet me back at Gateway, then. That’s where every good tour starts.']); return; } this.begin();
  }
  private async job() {
    if (this.at !== At.Job) return; await this.say([`This is ${shopName('Geoduck Pizza')}, and they always need a runner. Boards like this one are odd jobs.`, `One hot pizza, a few blocks to ${DROP.n}. Follow the line and stop in the yellow ring. I’ll meet you there.`]); if (this.at !== At.Job || work.run) return;
    this.had = G.s.stats['gig:first'] ?? 0; this.go(At.Deliver); work.start(first()); this.tip(`The line on the ground leads there. ${K('map')} opens the whole map.`);
  }
  private async end() {
    await this.say(['There you are! Best view in town, and I’ve seen it from every bus stop.', `That’s a tour. The rest is yours: ${K('map')} for the map, ${K('phone')} for your phone. Jobs are in Gigs, and Today has three small things to do each day.`, ...caper.at === 0 ? ['One more thing. That’s Nettie at the end there, looking at an empty stand. Something has gone missing. She could use good legs.'] : [], 'Here, for the maple bars. Everybody needs a maple bar.']); if (this.at !== At.Pier) return;
    const paid = G.s.firsts.includes('job:pa:guide'); this.go(At.Done); this.hud(); let got = 'You know your way around now.'; if (!paid) { const r = G.econ.reward('job', 'pa:guide'); G.econ.money(PAY, 'From Dot', 'dot'); got = `+${r.xp} XP, +${usd(r.money + PAY)}`; } G.ui.banner('Welcome to Port Angeles', got, true);
    const n = caper.at === 0 && caper.way && caper.next(); if (n) { G.game.mark(n.x, n.z, n.n); G.ui.toast('Talk to Nettie on the pier when you’re ready.', 'note', MISSION); }
  }

  update(dt: number) {
    if (!this.box) return; const p = G.player.p, at = this.at; this.t += dt; if (at !== At.Walk && at !== At.Meet) { const w = this.want(); if (gap(w, this.here) > 1 && gap(p, this.here) > 45) this.put(w); } // she goes ahead once out of sight
    if (!this.on || this.busy()) { this.hud(); return; } this.hud(this.next()!); if (G.game.scene || this.talking) return;
    if (at === At.Meet) this.meet(dt); else if (at === At.Walk) this.lead(dt);
    else if (at === At.Deliver && !work.run) { if ((G.s.stats['gig:first'] ?? 0) > this.had) { this.go(At.Ride); this.bark('Nicely done! Now take my scooter.'); this.tip(`${K('ride')} gets on and off anything with wheels.`); } else this.go(At.Job); /* dropped in the Gigs app */ }
    else if (at === At.Ride) {
      if (gap(p, SCOOTER) < 80) this.park(); if (G.veh.cur) { this.go(At.Pier); this.tip(G.input.mode === 'touch' ? 'Same thumb to steer. Dot is on City Pier, past the beach.' : `${K('fwd')} goes, ${K('back')} brakes. Hold ${K('sprint')} and steer to drift. Dot is on City Pier, past the beach.`); }
    } else if (at === At.Pier && gap(p, PIER) < 14 && this.t - this.called > 12) { this.called = this.t; this.bark('Over here!'); }
  }
  /** Walks up to someone who has just got off the bus, or calls to someone farther off, and says hello once. */
  private meet(dt: number) {
    const P = G.player, d = gap(P.p, this.here); if (P.mode !== 'foot' || this.greeted || this.t < 2.5 || !this.actor?.n) return;
    if (d > 8) { if (d < 40 && this.t - this.called > 14) { this.called = this.t; this.bark('Over here! Fresh off the bus?'); if (!G.s.waypoint) G.game.mark(GATE.x, GATE.z, 'Dot, Gateway Transit Center'); } return; }
    if (d > 2.3) { const yaw = Math.atan2(P.p.x - this.here.x, P.p.z - this.here.z), v = Math.min(1.6 * dt, d - 2.2); this.step(this.here.x + Math.sin(yaw) * v, this.here.z + Math.cos(yaw) * v, yaw, 1.6, dt); }
    if (d < 2.5 && !G.ui.blocking) { this.stop(); void this.talk(() => this.hello()); }
  }
  /** A few metres in front of the player, all the way to the board. */
  private lead(dt: number) {
    const p = G.player.p, me = this.way.near(p.x, p.z), d = gap(p, this.here), L = this.way.L; if (me > L - 6 && this.s < L - 15) this.s = L - 10; // a runner got there first
    if (!this.actor?.n) { if (gap(p, this.here) > 90) { this.s = me; this.put(this.way.spot(me)); } return; }
    const v = this.s >= L ? 0 : stride(this.s - me, d); if (v) { this.s = Math.min(L, this.s + v * dt); const q = this.way.spot(this.s), x = q.x - this.here.x, z = q.z - this.here.z, off = Math.hypot(x, z), k = Math.min(1, (v + 1.5) * dt / (off || 1)); /* back onto the way if she had left it */ this.step(this.here.x + x * k, this.here.z + z * k, off > .3 ? Math.atan2(x, z) : q.yaw, v, dt); } else { this.stop(); if (this.s < L && this.t - this.called > 9) { this.called = this.t; this.bark('This way! No hurry.'); } }
    if (this.s >= L && d < 8) { this.stop(); this.go(At.Job); this.bark('Here’s your first job.'); }
  }
  /** Moves Dot, on screen and for the crowd's own books. */
  private step(x: number, z: number, yaw: number, v: number, dt: number) {
    const a = this.actor!, n = a.n!; this.here.x = a.x = n.x = x; this.here.z = a.z = n.z = z; n.y += (G.world.T.at(x, z) - n.y) * damp(14, dt); n.yaw += angDiff(n.yaw, yaw) * damp(10, dt); a.yaw = n.yaw; if (v > 2.4) n.p.play('Jog_Fwd_Loop', .25, v / 3.3); else n.p.play('Walk_Loop', .25, v / 1.35);
  }
  private stop() { this.actor?.n?.p.play('Idle_Loop', .25); }
  /** Has the scooter stand by the door until it is taken. */
  private park() { const { x, z, yaw } = SCOOTER, y = G.world.T.at(x, z); if (!G.veh.cur && !G.veh.pickable(x, y, z, 6, 'scooter')) G.veh.putSmall('scooter', '#f2d31b')(x, y, z, yaw); }
  private hud(n?: { t: string; i: number }) {
    const s = !n || work.run ? '' : `Your first day · ${n.i} of ${STEPS}|${n.t}`; if (s === this.seen) return; this.seen = s; this.box!.style.display = s ? '' : 'none'; if (!s) return; const [a, b] = s.split('|'), e = h('b', '', b); e.style.cssText = 'font-size:19px;line-height:1.25'; this.box!.replaceChildren(h('small', '', a), e);
  }
  marks(): Mark[] { const n = this.next(); return n && this.at !== At.Deliver ? [{ x: n.x, z: n.z, n: n.n, c: COLOR }] : []; }
}
export const guide = new Guide();
