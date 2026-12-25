/** Odd things in places nobody would look (list.ts says what and where). None is on a map or in a list until the player has found it, and then only on the Odd page of the Today app, which
 *  first shows up with the first find. Each is local to the player: friends beside them can look for themselves. Kept in the save's stats: 'egg:' + id, and 'egg:at' for how far the gnome has got.
 *  A thing is only built while the player is near it. */
import * as THREE from 'three';
import { G, angDiff, damp } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { usd } from '../../../game/econ';
import type { Prompt } from '../../../game/game';
import { h } from '../../../ui/dom';
import { when } from '../events/calendar';
import { eventMs, trying } from '../events/common';
import { PAGES, nowMs, roll, today, type Page } from '../life/life';
import { HIKES, along } from '../nature/ground';
import { past } from '../past';
import { parts } from '../shore/things';
import type { Thing } from '../town';
import { drop } from '../trade/models';
import { ALL, CASH, CHAIR, COURT, EGGS, GNOME, GRATE, MAIL, PHONE, POOL, SNOWMAN, SQUEAKS, STROKE, TALL, TROLL, sees, serpentAt, serpentOut, type EggId } from './list';
import * as M from './models';

/** Found while trying out another day (`&when`), which is not saved. */
const pretend = new Set<EggId>();
export const has = (id: EggId) => !!G.s.stats['egg:' + id] || trying() && pretend.has(id);
export const count = () => EGGS.filter(e => has(e.id)).length;
export function found(id: EggId) {
  if (has(id)) return; const e = EGGS.find(q => q.id === id)!; G.snd.ui('found'); if (trying()) { pretend.add(id); G.ui.banner(e.n, `${e.t}\nNot kept while looking at another day`, true); return; }
  G.s.stats['egg:' + id] = 1; G.econ.money(CASH, e.n, 'egg:' + id); const n = count(), first = n === 1; page();
  G.ui.banner(e.n, `${e.t}\n${first ? 'An odd thing. There may be others' : `Odd things found: ${n}`} · +${usd(CASH)}`, true); if (n === EGGS.length) { G.econ.money(ALL, 'Every odd thing in Port Angeles', 'eggs'); G.ui.banner('Nothing gets past you', `You have found every odd thing in Port Angeles. +${usd(ALL)}`); } G.ui.redial('today'); void G.game.save();
}
/** The Odd page of the Today app: what has been found, and nothing about the rest. */
export const oddPage: Page = { id: 'odd', n: 'Odd', draw(t, b) { const L = EGGS.filter(e => has(e.id)); b.append(h('p', 'dt', L.length === EGGS.length ? 'Every odd thing there is.' : 'Things you came across that nobody mentioned. There are more.')); t.list(b, L.map(e => t.li(null, e.n, e.t))); } };
function page() { if (count() && !PAGES.includes(oddPage)) PAGES.push(oddPage); }

const away = (q: { x: number; z: number }) => Math.hypot(q.x - G.player.p.x, q.z - G.player.p.z), F = new THREE.Vector3();
const seen = (x: number, y: number, z: number, near: number, cos: number) => sees(G.cam.position, G.cam.getWorldDirection(F), { x, y, z }, near, cos);
const walking = () => G.player.mode === 'foot' && !G.veh.cur, still = () => walking() && G.player.ground && G.player.speed < .15;
/** How loud something is from there. */ const loud = (d: number, far: number) => Math.max(0, 1 - d / far) ** 1.5;
const later = (s: number, f: () => void) => setTimeout(() => { if (G.playing && !past.on) f(); }, s * 1000);
/** One conversation at a time. */ let busy = false;
async function talk(f: () => Promise<unknown>) { if (busy) return; busy = true; try { await f(); } finally { busy = false; } }

/** One odd thing. The base keeps its model while the player is within `far` metres of it. */
abstract class Odd {
  g?: THREE.Object3D; protected abstract far: number;
  abstract at(): { x: number; z: number } | null; protected abstract make(): THREE.Object3D;
  /** Every frame that it stands there. d: metres to the player. */ near(_dt: number, _d: number) { /* nothing */ }
  offer(_L: Prompt[]) { /* nothing */ }
  gone() { drop(this.g); this.g = undefined; }
  update(dt: number) { const q = this.at(), d = q ? away(q) : 1e9; if (d > this.far) { if (this.g) this.gone(); return; } if (!this.g) { this.g = this.make(); G.scene.add(this.g); } this.near(dt, d); }
  /** Stands a model on the ground. */
  protected stand(g: THREE.Object3D, x: number, z: number, yaw = 0) { g.position.set(x, G.world.T.at(x, z), z); g.rotation.y = yaw; return g; }
}

/** A bath duck in the inn's pool. Each squeak it grows, and after the last it fills the pool for a while. */
class Duck extends Odd {
  protected far = 160; private n = 0; private size = 1; private t = 0; private hop = 0;
  at() { return POOL; } protected make() { this.n = 0; this.size = 1; return M.duck(); }
  near(dt: number) {
    const g = this.g!; if (this.t > 0 && (this.t -= dt) <= 0) { this.n = 0; G.snd.slip('down'); } const want = this.n >= SQUEAKS ? 17 : 1.4 + this.n * .35; this.size += (want - this.size) * damp(want > 9 ? 1.6 : 4, dt); this.hop = Math.max(0, this.hop - dt * 3);
    const s = this.size, b = Math.sin(G.t * 1.7); g.scale.set(s, s * (1 - Math.sin(this.hop * Math.PI) * .25), s); g.position.set(POOL.x, POOL.y - .03 * s + b * .015, POOL.z); g.rotation.set(b * .04, .5 + Math.sin(G.t * .23) * (s > 6 ? .1 : 1.2), Math.cos(G.t * 1.3) * .04);
  }
  offer(L: Prompt[]) { const d = away(POOL); if (this.n < SQUEAKS && d < 14 && Math.abs(G.player.p.y - POOL.y) < 3) L.push({ label: 'Squeak the duck', d: 3, go: () => { this.n++; this.hop = 1; G.snd.event('roy_honk', .7, 2.6 - this.n * .22); if (this.n < SQUEAKS) return; G.snd.slip('up'); this.t = 45; later(1.6, () => { G.snd.water('plunge'); found('duck'); }); } }); }
}

/** Knocking under the sidewalk. It answers. */
class Knock extends Odd {
  protected far = 40; private t = 0; private heard = 0; private wait = 0;
  at() { return GRATE; }
  protected make() { const g = new THREE.Group(), T = G.world.T, m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9).rotateX(-Math.PI / 2), lid()); m.receiveShadow = true; g.add(m); g.position.set(GRATE.x, T.at(GRATE.x, GRATE.z) + .2, GRATE.z); g.rotation.y = 1.02; g.userData.low = 1; return g; }
  private rap(times: number[], v: number, rate: number) { for (const t of times) G.snd.event('chess_knock', v, rate, t); }
  near(dt: number, d: number) {
    const g = this.g!; if (g.userData.low) { const y = floor(GRATE.x, GRATE.z); if (y !== null) { g.position.y = y + .012; g.userData.low = 0; } } // the sidewalk is a little higher than the ground, and comes in with its block
    this.wait = Math.max(0, this.wait - dt); this.heard = Math.max(0, this.heard - dt); if (d > 2.6 || !still() || G.ui.blocking) { this.t = 0; return; } if ((this.t += dt) > 1.6 && !this.wait && !this.heard) { this.rap([0, .32, .5, .68, 1], .7, .52); this.heard = 14; }
  }
  offer(L: Prompt[]) { if (this.heard && !this.wait && this.heard < 12.6 && walking() && away(GRATE) < 2.6) L.push({ label: 'Knock back, twice', d: .3, go: () => { this.wait = 9; this.heard = 0; this.rap([0, .3], .9, 1); later(1.5, () => { this.rap([0, .16, .32], .6, .5); G.ui.toast('Somebody below is laughing.'); found('knock'); }); } }); }
}
let lidTex: THREE.MeshStandardMaterial | undefined;
/** An iron plate with rows of round glass, as sidewalks over cellars have. */
function lid() {
  if (lidTex?.map) { const m = lidTex.clone(); m.map = lidTex.map.clone(); m.emissiveMap = m.map; return m; } const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#3d3a37'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#26231f'; x.lineWidth = 10; x.strokeRect(5, 5, 246, 246);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const u = 40 + i * 35, v = 40 + j * 35, g = x.createRadialGradient(u - 4, v - 4, 1, u, v, 13); g.addColorStop(0, '#d9cbe8'); g.addColorStop(1, '#7a6590'); x.fillStyle = g; x.beginPath(); x.arc(u, v, 12, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; lidTex = new THREE.MeshStandardMaterial({ map: t, emissive: '#8a6a3a', emissiveMap: t, emissiveIntensity: .12, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); return lid();
}
/** The height of what one would stand on there, once it has loaded. */
function floor(x: number, z: number) { const y = G.world.T.at(x, z), r = G.phys.castRay(new G.R.Ray({ x, y: y + 1.6, z }, { x: 0, y: -1, z: 0 }), 3, true, undefined, undefined, G.player.col); return r ? y + 1.6 - r.timeOfImpact : null; }

/** A toll box under the bridge. By day, a sign. After sunset, somebody to pay. */
class Troll extends Odd {
  protected far = 220; private who?: THREE.Group; private up = 0; private blink = 3;
  at() { return TROLL; } private get out() { return G.world.sky.night > .55; }
  protected make() { const g = new THREE.Group(), s = Math.sin(TROLL.yaw), c = Math.cos(TROLL.yaw); this.stand(g, TROLL.x, TROLL.z, TROLL.yaw); const box = M.tollBox(); g.add(box); const w = this.who = M.troll(); w.position.set(-1.1, G.world.T.at(TROLL.x - s * 4.2 - c * 1.1, TROLL.z - c * 4.2 + s * 1.1) - g.position.y, -4.2); this.up = 0; g.add(w); w.userData.y = w.position.y; return g; }
  near(dt: number) { const w = this.who!; this.up += ((this.out ? 1 : 0) - this.up) * damp(.8, dt); w.visible = this.up > .02; w.position.y = w.userData.y - (1 - this.up) * 3.2 + Math.sin(G.t * .9) * .04; const e = w.getObjectByName('eyes'); if (e) { this.blink -= dt; if (this.blink < 0) this.blink = 2 + Math.random() * 4; e.visible = this.blink > .13; } }
  offer(L: Prompt[]) {
    if (busy || !walking() || away(TROLL) > 3 || Math.abs(G.player.p.y - this.g!.position.y) > 2) return;
    L.push(this.out ? { label: 'Pay the toll', d: .3, go: () => void talk(async () => { const n = await G.ui.dialogue(['them|One dollar. Bridge upkeep.', 'them|You are standing under it, I know. That is the scenic route. Same price.'], 'The dark', ['Pay one dollar', 'Is it true about goats?']); G.snd.ui('spend'); await G.ui.dialogue([...n ? ['them|We settled that out of court.'] : [], '*|A hand the size of a car door takes your dollar, holds it up to its eye, and gives it back.', 'them|This one is from the wrong century. Keep it. You are the first to pay in ninety years.'], 'The dark'); found('troll'); }) }
      : { label: 'Read the sign', d: .3, go: () => void talk(() => G.ui.dialogue(['*|“Toll one dollar. Open sunset to sunrise. No goats.” The box smells of wet rock.'], '')) });
  }
}

const spotOn = (q: { hike: string; s: number; off: number }) => { const p = along(HIKES.find(k => k.id === q.hike)!.p, q.s); return { x: p.x - p.uz * q.off, z: p.z + p.ux * q.off, yaw: Math.atan2(p.uz * Math.sign(q.off), -p.ux * Math.sign(q.off)) }; };
/** A pay phone in the forest. It rings when somebody is near enough to hear it. */
class PayPhone extends Odd {
  protected far = 130; private where = spotOn(PHONE); private t = 2; private off = 0;
  at() { return this.where; } protected make() { return this.stand(M.phone(), this.where.x, this.where.z, this.where.yaw); }
  near(dt: number, d: number) { this.off = Math.max(0, this.off - dt); if (this.off || busy || has('phone') && d < 6 || (this.t -= dt) > 0) return; this.t = 5; const v = loud(d, 95); if (v > .01) for (const a of [0, .09, .18, .27, .36, .45, .54, .63, .72, .81]) G.snd.event('bikebell', v * .8, 1.25, a); }
  offer(L: Prompt[]) {
    if (this.off || busy || !walking() || away(this.where) > 2.2) return; L.push({ label: 'Answer the phone', d: .3, go: () => void talk(async () => {
      const n = await G.ui.dialogue(['them|Finally! I have been calling since the ferry was coal. Is this the pie counter?'], 'A voice on the line', ['Yes. What would you like?', 'This is a forest.', 'Who is this?']);
      await G.ui.dialogue([n === 0 ? 'them|One blackberry, to go. I will be there in a jiffy. What year do you close?' : n === 1 ? 'them|It was all forest when I was a girl too. Is the pie any good?' : 'them|Dear, you called me.', '*|There is a click. You look for a hook to hang the phone on, and see that the cord ends in the air.'], 'A voice on the line'); this.off = 240; found('phone');
    }) });
  }
}

/** The garden gnome. He is somewhere else each time, and says where with a postcard. The one just met stays put until nobody is looking. */
class Gnome extends Odd {
  protected far = 120; private left = -1;
  private get step() { return Math.min(GNOME.length - 1, G.s.stats['egg:at'] ?? 0); }
  at() { return GNOME[this.left >= 0 ? this.left : this.step]; } protected make() { const q = this.at(); return this.stand(M.gnomeMesh(), q.x, q.z, q.x * 1.7); }
  gone() { super.gone(); this.left = -1; }
  near(_dt: number, d: number) { const p = this.g!.position; if (this.left >= 0 && (d > 60 || !seen(p.x, p.y, p.z, 200, .5))) this.gone(); }
  offer(L: Prompt[]) {
    if (busy || !this.g || this.left >= 0 || !walking() || away(this.at()) > 1.9 || Math.abs(G.player.p.y - this.g.position.y) > 2) return; const i = this.step, end = i === GNOME.length - 1;
    L.push({ label: 'Say hello to the gnome', d: .3, go: () => void talk(async () => { await G.ui.dialogue([i ? '*|It is him again. Same hat, more dust.' : '*|A garden gnome, and no garden. He says nothing.', `*|There is a postcard under his boot: ${GNOME[i].card}`], ''); if (end) { found('gnome'); return; } this.left = i; if (!trying()) { G.s.stats['egg:at'] = i + 1; void G.game.save(); } }) });
  }
}

/** Humps on the open side of the Hook, at dusk, at night and in fog. It goes under when a boat comes close. */
class Serpent extends Odd {
  protected far = 760; private up = 0; private look = 0; private shy = 0;
  at() { return this.up > .01 || serpentOut(G.world.sky.night, G.world.sky.weather === 'fog') ? serpentAt(nowMs() / 1000) : null; } protected make() { this.up = 0; return M.serpent(); }
  near(dt: number, d: number) {
    const g = this.g!, q = serpentAt(nowMs() / 1000), y = G.world.meta.lake; this.shy = d < 95 ? 40 : Math.max(0, this.shy - dt); const out = !this.shy && serpentOut(G.world.sky.night, G.world.sky.weather === 'fog'); this.up += ((out ? 1 : 0) - this.up) * damp(.5, dt);
    g.position.set(q.x, y, q.z); g.rotation.y = q.yaw; g.children.forEach((c, i) => { c.position.y = (this.up - 1) * 6 + Math.sin(G.t * .8 - i * .9) * (i ? .55 : .25); });
    this.look = this.up > .8 && seen(q.x, y + 2, q.z, 480, .97) ? this.look + dt : 0; if (this.look > 2.5) found('serpent');
  }
}

/** Somebody at the edge of the trees on the road up to the ridge. He walks off when he is looked at for long, or come up to. */
class Tall extends Odd {
  protected far = 190; private go = 0; private look = 0; private rest = 0; private x = 0; private z = 0;
  at() { return this.rest > 0 ? null : TALL[Math.floor(roll(today(), 911) * TALL.length)]; }
  protected make() { const q = this.at()!; this.go = this.look = 0; this.x = q.x; this.z = q.z; return this.stand(M.tall(), q.x, q.z, Math.atan2(G.player.p.x - q.x, G.player.p.z - q.z)); }
  update(dt: number) { this.rest = Math.max(0, this.rest - dt); super.update(dt); }
  near(dt: number) {
    const g = this.g!, p = G.player.p, d = Math.hypot(p.x - this.x, p.z - this.z), to = Math.atan2(p.x - this.x, p.z - this.z), T = G.world.T, c = G.cam.position; let clear = true; for (let i = 1; i < 6; i++) if (T.at(c.x + (this.x - c.x) * i / 6, c.z + (this.z - c.z) * i / 6) > c.y + (g.position.y + 1.8 - c.y) * i / 6) clear = false; // no hill in the way
    if (clear && seen(this.x, g.position.y + 1.6, this.z, 75, .8)) this.look += dt; if (this.look > .35 && this.go > 1.6) found('tall'); if (!this.go && (d < 14 || this.look > 2.4)) { this.go = .01; G.snd.event('crow', .5, .7); }
    if (!this.go) { g.rotation.y += angDiff(g.rotation.y, to) * damp(2, dt); return; } this.go += dt; const yaw = to + Math.PI + .35, w = 1.5 * dt; g.rotation.y += angDiff(g.rotation.y, yaw) * damp(3, dt); if (this.go > .7) { this.x += Math.sin(g.rotation.y) * w; this.z += Math.cos(g.rotation.y) * w; } g.position.set(this.x, T.at(this.x, this.z), this.z);
    const a = this.go > .7 ? Math.sin(this.go * 4) * .6 : 0; for (const [n, k] of [['armL', -1], ['armR', 1], ['legL', 1], ['legR', -1]] as const) { const o = g.getObjectByName(n); if (o) o.rotation.x = a * k; } if (this.go > 22) { this.gone(); this.rest = 420; }
  }
}

/** A mailbox on a buoy where the map ends. A boat alongside gets the letter. */
class Mail extends Odd {
  protected far = 420; private read = false;
  at() { return MAIL; } protected make() { const g = M.mailbox(); g.position.set(MAIL.x, G.world.meta.lake, MAIL.z); this.read = false; return g; }
  near(_dt: number, d: number) {
    const g = this.g!; g.position.y = G.world.meta.lake + Math.sin(G.t * 1.1) * .12; g.rotation.set(Math.sin(G.t * .9) * .07, .4, Math.cos(G.t * .7) * .07); if (d > 30) this.read = false; if (this.read || busy || G.ui.blocking || d > 7.5 || G.veh.cur?.kind !== 'boat' || Math.abs(G.veh.cur.speed) > 4.5) return; this.read = true;
    void talk(async () => { G.snd.ui('open'); await G.ui.dialogue(['*|There is one letter in the box, quite dry. It is addressed to “Whoever rows this far”.', '*|“Next pickup: February 30. If you are reading this in a boat, mind the tide. If you are reading this without a boat, please write and tell me how.”'], ''); found('mail'); });
  }
}

/** A lawn chair under balloons, high over the harbor, for pilots. */
class Chair extends Odd {
  protected far = 1500; at() { return CHAIR; } protected make() { const g = M.chair(); g.position.set(CHAIR.x, CHAIR.y, CHAIR.z); return g; }
  near() { const g = this.g!, p = G.player.p; g.position.y = CHAIR.y + Math.sin(G.t * .3) * 3; g.rotation.y = G.t * .06; g.rotation.z = Math.sin(G.t * .5) * .05; if (Math.hypot(p.x - CHAIR.x, p.y - g.position.y, p.z - CHAIR.z) < 130 && seen(CHAIR.x, g.position.y + 2, CHAIR.z, 140, .55)) found('chair'); }
}

/** The courthouse clock at midnight. Nothing to see. */
class Bell {
  private was = -1; private left = 0; private t = 0;
  update(dt: number) {
    const hr = G.s.hour, d = away(COURT); if (this.was > 23.9 && hr < .1 && d < COURT.r) { this.left = 13; this.t = 0; } this.was = hr; if (!this.left || (this.t -= dt) > 0) return;
    if (d > COURT.r * 1.4) { this.left = 0; return; } this.t = STROKE; G.snd.event('buoy', .35 + loud(d, COURT.r * 1.4) * .6, .62); if (!--this.left) later(2, () => found('bell'));
  }
}

/** Stand still long enough beside the water by day, and a gull takes a seat on your head. */
class Perch {
  private t = 0; private g?: THREE.Group; private fly?: THREE.Mesh; private sit?: THREE.Mesh; private asked = false; private st: 'none' | 'in' | 'on' | 'off' = 'none'; private k = 0; private from = new THREE.Vector3(); private to = new THREE.Vector3(); private ok = false;
  private async load() { const L = await parts('gull'), a = L.get('fly')!, b = L.get('stand')!, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }); this.fly = new THREE.Mesh(a.g, m); this.sit = new THREE.Mesh(b.g, m); this.g = new THREE.Group(); this.g.add(this.fly, this.sit); this.g.visible = false; G.scene.add(this.g); }
  /** The open sky overhead, daylight, no rain to speak of, and water within a few steps. */
  private place() { const p = G.player.p, T = G.world.T, y = G.world.meta.lake, S = G.world.sky; if (S.night > .5 || S.cur.rain > .5) return false; let wet = false; for (let i = 0; i < 12 && !wet; i++) wet = [12, 28, 45].some(r => T.at(p.x + Math.sin(i * .5236) * r, p.z + Math.cos(i * .5236) * r) < y - .1); return wet && !G.phys.castRay(new G.R.Ray({ x: p.x, y: p.y + 2.2, z: p.z }, { x: 0, y: 1, z: 0 }), 25, true, undefined, undefined, G.player.col); }
  private head(o: THREE.Vector3) { const b = G.player.person?.bones.Head; if (b) { b.getWorldPosition(o); o.y += .2; } else o.copy(G.player.p).setY(G.player.p.y + 1.8); return o; }
  update(dt: number) {
    const quiet = still() && !G.player.crouch.on && !G.game.scene; this.t = quiet ? this.t + dt : 0; if (this.st === 'none') { if (this.t < 40) { this.ok = false; return; } if (!this.ok) { this.ok = true; if (!this.place()) { this.t = 20; this.ok = false; return; } if (!this.asked) { this.asked = true; void this.load().catch(e => console.warn('gull', e)); } } if (!this.g) return; const a = Math.random() * 6.283; this.from.copy(G.player.p).add(this.to.set(Math.sin(a) * 34, 13, Math.cos(a) * 34)); this.st = 'in'; this.k = 0; this.g.visible = true; }
    const g = this.g!, h0 = this.head(this.to); this.k += dt; this.fly!.visible = this.st !== 'on'; this.sit!.visible = this.st === 'on'; if (this.st !== 'off' && !quiet) { this.from.copy(g.position); this.st = 'off'; this.k = 0; G.snd.shore('gull', .8); }
    if (this.st === 'in') { const u = Math.min(1, this.k / 4.5), e = 1 - (1 - u) ** 2; g.position.lerpVectors(this.from, h0, e); g.position.y += Math.sin(u * Math.PI) * 1.2; g.rotation.set(0, Math.atan2(h0.x - this.from.x, h0.z - this.from.z), Math.sin(this.k * 15) * .12); if (u === 1) { this.st = 'on'; this.k = 0; G.snd.shore('gull', .7); later(1.2, () => { if (this.st === 'on') found('gull'); }); } }
    else if (this.st === 'on') { g.position.copy(h0); g.rotation.set(0, G.player.yaw + Math.sin(Math.floor(this.k / 2.3) * 2.1) * .8, 0); }
    else { const a = G.player.yaw + 2.2; g.position.set(this.from.x + Math.sin(a) * this.k * 7, this.from.y + this.k * 2.6, this.from.z + Math.cos(a) * this.k * 7); g.rotation.set(-.3, a, Math.sin(this.k * 17) * .18); if (this.k > 7) { g.visible = false; this.st = 'none'; this.t = 0; } }
  }
}

/** A snowman beside the High Ridge Trail in snow season. He turns, and comes a step nearer, only while he is out of the picture. In summer there is a puddle, and his hat. */
class Snowman extends Odd {
  protected far = 90; private where = spotOn(SNOWMAN); private cold = true; private was = false; private turns = 0; private x = 0; private z = 0;
  at() { return this.where; }
  protected make() { this.cold = when('snow', eventMs()).on; this.turns = 0; this.was = false; this.x = this.where.x; this.z = this.where.z; return this.stand(this.cold ? M.snowman() : M.puddle(), this.x, this.z, this.where.yaw + Math.PI); }
  near(_dt: number) {
    if (!this.cold) return; const g = this.g!, p = G.player.p, dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz), see = seen(this.x, g.position.y + 1.2, this.z, 90, .45); if (see === this.was) return; this.was = see; if (see) { if (this.turns > 1 && d < 25) found('snowman'); return; }
    if (d > 25 || !walking()) return; const to = Math.atan2(dx, dz); if (Math.abs(angDiff(g.rotation.y, to)) > .5 || this.turns) this.turns++; if (d > 3.4 && this.turns > 1) { this.x += dx / d * 1.1; this.z += dz / d * 1.1; } this.stand(g, this.x, this.z, to);
  }
  offer(L: Prompt[]) { if (this.cold || busy || !walking() || away(this.where) > 2) return; L.push({ label: 'Look at the puddle', d: .3, go: () => void talk(async () => { await G.ui.dialogue(['*|A hat, a carrot and two sticks, in a puddle. Written in the dirt beside it: “Back in November. Do not touch the hat.”'], ''); found('snowman'); }) }); }
}

const ODD: Odd[] = [new Duck(), new Knock(), new Troll(), new PayPhone(), new Gnome(), new Serpent(), new Tall(), new Mail(), new Chair(), new Snowman()], bell = new Bell(), perch = new Perch();
export const eggs: Thing = {
  init() { if (REGION.id === 'pa') page(); },
  prompts(L) { if (REGION.id === 'pa' && !past.on) for (const o of ODD) if (o.g) o.offer(L); },
  update(dt) { if (REGION.id !== 'pa' || !G.playing || past.on) return; page(); for (const o of ODD) o.update(dt); bell.update(dt); perch.update(dt); },
};
