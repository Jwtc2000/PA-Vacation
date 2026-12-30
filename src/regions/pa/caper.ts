/** The Golden Crab Pot, the first mission in Port Angeles. The crab festival's trophy has gone missing from City Pier: ask its keeper, find three clues along the waterfront,
 *  follow a pickup out Ediz Hook without being noticed, and bring the trophy home. How far you got is kept in the save's stats, so it can be done over several visits.
 *  Local to each player. The places are real; the people and what happens are made up. */
import * as THREE from 'three';
import { G, clamp, damp, lerp } from '../../core/ctx';
import { usd } from '../../game/econ';
import type { Prompt } from '../../game/game';
import { h, miles } from '../../ui/dom';
import { dodge, pace, races, RACES, route, stand, type Driver, type Race, type Way } from './races';
import type { Mark, Thing } from './town';
import { wear } from './outfit';
import { work } from './work';

export const NAME = 'The Golden Crab Pot';
/** Nettie on City Pier, the stand the trophy belongs on, and Walt out at Sail and Paddle Park. */
export const NETTIE = { x: 165, z: -246, yaw: -.4 }, STAND = { x: 168.5, z: -247.5 }, WALT = { x: -1003.5, z: -2512.4 };
/** Where Walt stands beside the trophy, if Nettie hears it was him. */
const PROUD = { x: STAND.x + 1.6, z: STAND.z + .6 };
export interface Clue { x: number; z: number; n: string; t: string[] }
export const CLUES: Clue[] = [
  { x: 139, z: -166, n: 'Hollywood Beach', t: ['*|Gold flecks in the sand, still shiny. Boot prints next to them, heading west.', 'me|Somebody carried it this way. Somebody with big feet.'] },
  { x: -96, z: -238, n: 'Ferry Landing', t: ['*|More gold flecks, and a crumpled receipt: one tin of metal polish, two soft cloths, one maple bar.', 'me|What kind of thief buys polish?'] },
  { x: -340, z: -362, n: 'Pebble Beach Park', t: ['*|A smear of gold on the curb, tire marks, and a smell of crab bait. A jogger stops to stretch.', 'them|An old blue pickup? Sure. It’s parked down by the marina. He takes it out on the Spit every day.', 'me|Then I’d better have some wheels.'] },
];
/** The pickup's way: from the marina, past the mill and out the sand spit to Sail and Paddle Park. */
export const DRIVE: Race = { id: 'pa-caper', n: NAME, t: '', via: RACES[0].via, cut: [40, 1330], top: 17 };
/** Metres from the pickup: closer than NEAR it notices you, farther than FAR you lose it. Seconds of either before it is over. */
export const NEAR = 14, FAR = 150, NOTICED = 4, LOST = 9;
const PAY = 250, HUSH = 60, COLOR = '#c98bff';

/** How the follow goes: how noticed and how lost you are, each from 0 to 1. Both fade when you do better. */
export class Tail {
  hot = 0; cold = 0;
  /** 'seen' or 'lost' when it is over. */
  step(d: number, dt: number): '' | 'seen' | 'lost' {
    this.hot = clamp(this.hot + (d < NEAR ? dt / NOTICED : -dt / 6), 0, 1); this.cold = clamp(this.cold + (d > FAR ? dt / LOST : -dt / 3), 0, 1); return this.hot >= 1 ? 'seen' : this.cold >= 1 ? 'lost' : '';
  }
}

export const nettie = () => wear({ shape: 'f2', hair: -1, x: ['beanie', 'under'], hat: '#c8472f', skin: 1, hairTint: '#d3d1cc', h: .97 }, 'Cable Sweater'), walt = () => wear({ shape: 'm2', hair: -1, x: ['cap', 'under', 'beard'], hat: '#1f2c40', skin: 0, hairTint: '#a9a9ac', h: 1 }, 'Flannel Shirt');

/** What Nettie says between the parts of the story that need her. */
export const nettieSays = (at: At, end = 0) => at === At.Clues ? 'them|Anything yet? Try the beach, the ferry landing and Pebble Beach Park. Look down. The gilding flakes.' : at === At.Follow || at === At.Walt ? 'them|A blue pickup by the marina, you say? Then what are you doing on my pier? Go!' : end === 1 ? 'them|Look at him, grinning like a seal. Come back for the festival. First crab’s on us.' : 'them|Shiniest it has ever been. Funny, that. Come back for the festival. First crab’s on us.';
/** Where the story stands: not begun, looking for clues, following the pickup, talking to Walt, bringing it home, done. */
export const enum At { New, Clues, Follow, Walt, Home, Done }
class Caper implements Thing {
  way: Way | null = null; run: { b: Driver; tail: Tail; t: number; warned: string } | null = null;
  private v: number[] = []; private truck: { g: THREE.Group; free: () => void } | null = null; private spots: THREE.Group[] = []; private pot?: THREE.Group; private box?: HTMLElement; private seen = ''; private called = false; private talking = false; /** What this put in G.trials.run, so that a race's own is left alone. */ private road: typeof G.trials.run | null = null; /** Just noticed or lost: it sets off again only once you have been away from it. */ private shy = false;
  get at(): At { return G.s.stats.caper ?? At.New; }
  private get found() { return G.s.stats.caperSeen ?? 0; }
  /** The clues still out there. */
  get left() { return CLUES.filter((_, i) => !(this.found >> i & 1)); }
  init() {
    this.way = route(DRIVE, (a, b, c, d, o) => G.game.gps.find(a, b, c, d, o)); if (!this.way) return; this.v = pace(this.way, DRIVE.top).v;
    for (const c of CLUES) { const g = flecks(); g.position.set(c.x, G.world.T.at(c.x, c.z), c.z); G.scene.add(g); this.spots.push(g); }
    this.pot = trophy(); this.pot.position.set(STAND.x, G.world.T.at(STAND.x, STAND.z), STAND.z); G.scene.add(this.pot);
    this.box = h('div', 'race sh'); this.box.style.cssText = 'display:none;padding:8px 14px;border-radius:10px;background:rgba(18,40,50,.55)'; document.getElementById('ui')!.append(this.box); this.stage();
  }
  /** Puts everything where the story has it. */
  private stage() {
    const at = this.at, w = this.way!; this.spots.forEach((g, i) => { g.visible = at === At.Clues && !(this.found >> i & 1); }); this.pot!.children[1].visible = at === At.Done;
    G.crowd.setActor({ id: 'nettie', name: 'Nettie Halvorsen', look: nettie(), x: NETTIE.x, z: NETTIE.z, yaw: NETTIE.yaw, anim: 'Idle_Loop' });
    const told = this.proud; if (at === At.Walt || at === At.Home || told) G.crowd.setActor({ id: 'walt', name: 'Walt Pruitt', look: walt(), x: told ? PROUD.x : WALT.x, z: told ? PROUD.z : WALT.z, yaw: told ? -.4 : 3, anim: 'Idle_Loop' }); else G.crowd.removeActor('walt');
    this.truck?.free(); this.truck = null; if (at === At.Follow || at === At.Walt || at === At.Home) { this.truck = G.veh.spare('pickup', '#2f5fa8'); G.scene.add(this.truck.g); stand(w, { g: this.truck.g, s: at === At.Follow ? 0 : w.L, v: 0, side: 3.4, roll: 0 }, 0); }
  }
  /** Walt is beside the trophy, unless The Homecoming Light (light/light.ts) has him out on the Hook. */
  private get proud() { return this.at === At.Done && G.s.stats.caperEnd === 1 && (G.s.stats.light ?? 0) < 3; }
  /** Walt has somewhere else to be. */
  waltLeaves() { G.crowd.removeActor('walt'); }
  private go(at: At) { G.s.stats.caper = at; this.stage(); const n = this.next(); if (n && at !== At.Done) G.game.mark(n.x, n.z, n.n); else if (G.s.waypoint) { G.s.waypoint = null; G.game.reroute(); } void G.game.save(); }
  /** Where to go next, and what for. */
  next(): { x: number; z: number; n: string; t: string } | null {
    const p = G.player.p, by = (q: { x: number; z: number }) => Math.hypot(q.x - p.x, q.z - p.z);
    switch (this.at) {
      case At.New: return { ...NETTIE, n: 'Nettie, City Pier', t: 'Someone on City Pier could use a hand.' };
      case At.Clues: { const c = [...this.left].sort((a, b) => by(a) - by(b))[0]; return c ? { x: c.x, z: c.z, n: `Clue: ${c.n}`, t: `Look for clues along the waterfront. ${CLUES.length - this.left.length} of ${CLUES.length} found.` } : null; }
      case At.Follow: { const [x, z] = this.way!.at(0); return { x, z, n: 'The blue pickup', t: 'Follow the blue pickup from the marina. Bring wheels, and don’t get too close.' }; }
      case At.Walt: return { ...WALT, n: 'The pickup’s driver', t: 'Talk to the driver at Sail and Paddle Park.' };
      case At.Home: return { ...NETTIE, n: 'Nettie, City Pier', t: 'Take the trophy back to Nettie on City Pier.' };
      default: return null;
    }
  }
  prompts(L: Prompt[]) {
    if (!this.way || this.talking || G.player.mode !== 'foot') return; const p = G.player.p, at = this.at, near = (q: { x: number; z: number }, r: number) => Math.hypot(q.x - p.x, q.z - p.z) < r;
    if (near(NETTIE, 3)) L.push({ label: 'Talk to Nettie', go: () => void this.talk(at === At.New ? () => this.ask() : at === At.Home ? () => this.home() : () => this.chat('Nettie Halvorsen', nettieSays(at, G.s.stats.caperEnd))), d: -5 });
    if (at === At.Walt && near(WALT, 3)) L.push({ label: 'Talk to the driver', go: () => void this.talk(() => this.walt()), d: -5 }); else if ((at === At.Home && near(WALT, 3)) || (this.proud && near(PROUD, 2.5))) L.push({ label: 'Talk to Walt', go: () => void this.talk(() => this.chat('Walt Pruitt', at === At.Home ? 'them|Go on, she’ll be pacing the pier by now. And mind the gilding.' : 'them|Forty years I kept that quiet. Feels good to stand next to it, I’ll admit.')), d: -5 });
    if (at === At.Clues) CLUES.forEach((c, i) => { if (!(this.found >> i & 1) && near(c, 2.6)) L.push({ label: 'Look closer', go: () => void this.talk(() => this.look(i)), d: -5 }); });
  }
  private async talk(f: () => Promise<void>) { if (this.talking) return; this.talking = true; try { await f(); } finally { this.talking = false; } }
  private async chat(who: string, line: string) { await G.ui.dialogue([line], who); }
  private async ask() {
    const n = await G.ui.dialogue(['them|You look like you have two good legs and nothing to do.', 'them|See that empty stand? That’s where the Golden Crab Pot lives. Forty years of crab festivals, and this morning it’s gone.', 'them|It was here at dawn. Whoever has it went along the waterfront, and the gilding comes off if you look at it wrong. There’ll be flecks.'], 'Nettie Halvorsen', ['I’ll find it', 'Not right now']);
    if (n !== 0) return; G.s.stats.caperSeen = 0; this.go(At.Clues); G.ui.banner(NAME, 'Find three clues along the waterfront.', true);
  }
  private async look(i: number) {
    await G.ui.dialogue(CLUES[i].t, 'Jogger'); G.s.stats.caperSeen = this.found | 1 << i; G.snd.ui('found'); const n = this.left.length;
    if (n) { this.go(At.Clues); G.ui.toast(`${CLUES.length - n} of ${CLUES.length} clues.`, 'note', NAME); } else { this.go(At.Follow); G.ui.banner('A blue pickup', 'It’s parked by the marina. Get some wheels and follow it. Not too close.', true); }
  }
  private async walt() {
    await G.ui.dialogue(['them|Easy, easy! I saw you back there by the mill. You drive like my sister.', 'me|You took the Golden Crab Pot.', 'them|Borrowed. I made that thing in 1986 out of a real pot and a can of gold paint. Look at the state of it! It’s flaking all over town.', 'them|I come out here every morning to polish it where nobody will ask. Wanted it to shine for the fortieth festival. It was meant to be a surprise for Nettie.', '*|He hands it over. It is heavier than it looks, and it does shine.', 'them|There. She’s done anyway. Take it back for me, would you?'], 'Walt Pruitt');
    this.go(At.Home); G.ui.banner('You have the Golden Crab Pot', 'Take it back to Nettie on City Pier.', true);
  }
  private async home() {
    const n = await G.ui.dialogue(['them|You found it! And it’s... clean? It hasn’t looked like that since it was new.', 'them|So who had it?'], 'Nettie Halvorsen', ['Walt did. He wanted to surprise you.', 'I found it by the road.']); if (n < 0) return;
    await G.ui.dialogue(n === 0 ? ['them|Walt! That old softie. Forty years, and he never said it was him who made it.', 'them|I’m calling him down here. He can stand next to it like he deserves.'] : ['them|By the road. Polished.', 'them|Well. Somebody in this town has a good heart, and somebody else can keep a secret.'], 'Nettie Halvorsen');
    G.s.stats.caperEnd = n === 0 ? 1 : 2; this.go(At.Done); const r = G.econ.reward('job', 'pa:caper'), pay = PAY + (n === 0 ? 0 : HUSH); G.econ.money(PAY, 'Reward from the crab festival', 'caper'); if (n) { G.econ.money(HUSH, 'From Walt', 'hush'); G.ui.toast('Heard you kept it quiet. Buy yourself some maple bars.', 'note', 'Walt Pruitt'); }
    G.ui.banner('The Golden Crab Pot is home', `${n === 0 ? 'Walt is on the pier, and very proud.' : 'Your secret is safe with Walt.'}\n+${r.xp} XP, +${usd(r.money + pay)}`, true);
  }
  update(dt: number) {
    if (!this.way || G.game.scene) return; const p = G.player.p, at = this.at;
    if (at === At.New) { if (!this.called && Math.hypot(p.x - NETTIE.x, p.z - NETTIE.z) < 13) { this.called = true; const n = G.crowd.actors.find(a => a.id === 'nettie')?.n; if (n) G.crowd.bark(n, 'You there! Got a minute?'); } return; }
    if (at === At.Clues) { for (const g of this.spots) if (g.visible) g.children[0].scale.setScalar(1 + Math.sin(G.t * 3) * .12); return; }
    if (at !== At.Follow || !this.truck) return;
    if (!this.run) { const [x, z] = this.way.at(0), d = Math.hypot(p.x - x, p.z - z); if (d > 70) this.shy = false; if (G.veh.cur && !this.shy && !work.run && !races.run && !G.trials.run && d < 45) this.start(); return; }
    if (races.run) { this.shy = true; this.end(); this.stage(); return; } // a race with others began
    this.follow(this.run, dt);
  }
  private start() {
    this.run = { b: { g: this.truck!.g, s: 0, v: 0, side: 3.4, roll: 0 }, tail: new Tail(), t: 0, warned: '' }; this.seen = ''; this.box!.style.display = ''; if (G.s.waypoint) { G.s.waypoint = null; G.game.reroute(); }
    const w = this.way!; this.road = G.trials.run = { c: { c: { pts: [], near: (x: number, z: number) => w.near(x, z) } }, bots: [] } as never; // keeps traffic off its road, as in a race, without drawing where it is going
    G.ui.toast('There it goes. Stay behind it, but not too close.', 'note', NAME); G.snd.ui('found');
  }
  private follow(R: NonNullable<Caper['run']>, dt: number) {
    const w = this.way!, b = R.b, p = G.player.p; R.t += dt; b.v = lerp(b.v, R.t < 3 ? 0 : b.s > w.L - 1 ? 0 : Math.min(this.v[clamp(Math.floor(b.s / 5), 0, this.v.length - 1)], 3 + (w.L - b.s) * .5), damp(1.2, dt)); b.s = Math.min(w.L, b.s + b.v * dt); dodge(w, b, dt); b.side = clamp(lerp(b.side, 2, damp(.4, dt)), -4, 4); stand(w, b, dt);
    if (b.s > w.L - 2) { this.end(); this.go(At.Walt); G.ui.toast('The pickup pulled over at Sail and Paddle Park. Go and talk to the driver.', 'note', NAME); return; }
    const d = Math.hypot(p.x - b.g.position.x, p.z - b.g.position.z), out = R.t < 6 ? '' : R.tail.step(d, dt); // a few seconds to let it pull away
    if (out) { this.shy = true; this.end(); this.stage(); const n = this.next()!; G.game.mark(n.x, n.z, n.n); G.ui.banner(out === 'seen' ? 'The driver noticed you' : 'You lost the pickup', 'It will be back by the marina. Give it some room, then come back and try again.', true); return; }
    const k = R.t < 6 ? '' : d < NEAR ? 'hot' : d > FAR ? 'cold' : ''; if (k && k !== R.warned) G.ui.toast(k === 'hot' ? 'Too close. Drop back.' : 'You’re losing it. Speed up.', 'warn'); R.warned = k;
    const say = `${miles(d)}|${k === 'hot' ? 'Too close' : k === 'cold' ? 'Too far' : 'Not noticed'}`; if (say !== this.seen) { this.seen = say; const [a, c] = say.split('|'); this.box!.replaceChildren(h('small', '', 'Follow the pickup'), h('b', '', a), h('small', '', c)); }
  }
  private end() { this.run = null; if (G.trials.run === this.road) G.trials.run = null; this.road = null; this.box!.style.display = 'none'; }
  /** Went online or came back: the other save has its own place in the story. */
  swapped() { if (!this.way) return; if (this.run) this.end(); this.shy = this.called = false; this.stage(); }
  marks(): Mark[] {
    if (!this.way || this.at === At.Done) return []; if (this.at === At.Clues) return this.left.map(c => ({ x: c.x, z: c.z, n: `Clue: ${c.n}`, c: COLOR }));
    if (this.run) { const q = this.run.b.g.position; return [{ x: q.x, z: q.z, n: 'The blue pickup', c: COLOR }]; } const n = this.next()!; return [{ x: n.x, z: n.z, n: this.at === At.New ? NAME : n.n, c: COLOR }];
  }
}
export const caper = new Caper();
/** The mission's row for the Gigs app (work.ts). */
export const caperRow = () => { const n = caper.way && caper.next(); return { n: NAME, t: n ? n.t : 'Done. The trophy is back on City Pier.', to: n ? { x: n.x, z: n.z, n: n.n } : null }; };

const GOLD = () => new THREE.MeshStandardMaterial({ color: '#e8b52c', metalness: .85, roughness: .28, emissive: '#6b4a00', emissiveIntensity: .35 });
/** Flecks of gold on the ground, under a faint light that shows from across the street. */
function flecks() {
  const g = new THREE.Group(), M = GOLD(), s = new THREE.Group(), beam = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 26, 10, 1, true), new THREE.MeshBasicMaterial({ color: COLOR, transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide })); g.add(s, beam); beam.position.y = 13;
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = .12 + .07 * i, m = new THREE.Mesh(new THREE.IcosahedronGeometry(.035 + (i % 3) * .02, 0), M); m.position.set(Math.cos(a) * r, .05, Math.sin(a) * r); m.scale.y = .4; s.add(m); } g.name = 'caper:clue'; return g;
}
/** The stand on the pier, and the trophy: a round crab pot of hoops and bars on its side, gilded, with a float. */
function trophy() {
  const g = new THREE.Group(), base = new THREE.Group(), pot = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#5a3d26', roughness: .85 }), M = GOLD(), add = (o: THREE.Object3D, q: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const e = new THREE.Mesh(q, m); e.position.set(x, y, z); e.castShadow = true; o.add(e); return e; };
  add(base, new THREE.BoxGeometry(.8, .95, .8), wood, 0, .475, 0); add(base, new THREE.BoxGeometry(.95, .07, .95), wood, 0, .985, 0);
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d')!; x.fillStyle = '#c9a24a'; x.fillRect(0, 0, 512, 160); x.fillStyle = '#33240a'; x.textAlign = 'center'; x.font = '800 46px system-ui'; x.fillText('GOLDEN CRAB POT', 256, 70, 480); x.font = '30px system-ui'; x.fillText('Forty years of crab', 256, 120, 480); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  for (const s of [1, -1]) { const e = add(base, new THREE.PlaneGeometry(.66, .21), new THREE.MeshStandardMaterial({ map: t, roughness: .5, metalness: .3 }), 0, .68, s * .403); if (s < 0) e.rotation.y = Math.PI; }
  for (const y of [0, .17, .34]) add(pot, new THREE.TorusGeometry(.4, .022, 8, 32), M, 0, y, 0).rotation.x = Math.PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(pot, new THREE.CylinderGeometry(.012, .012, .34, 6), M, Math.cos(a) * .4, .17, Math.sin(a) * .4); }
  for (const y of [0, .34]) for (let i = 0; i < 6; i++) { const e = add(pot, new THREE.CylinderGeometry(.01, .01, .8, 6), M, 0, y, 0); e.rotation.set(Math.PI / 2, 0, i / 6 * Math.PI); } add(pot, new THREE.SphereGeometry(.13, 18, 12), M, 0, .5, 0); add(pot, new THREE.CylinderGeometry(.03, .03, .1, 8), M, 0, .38, 0); pot.position.y = 1.05; g.add(base, pot); g.name = 'caper:stand'; return g;
}
