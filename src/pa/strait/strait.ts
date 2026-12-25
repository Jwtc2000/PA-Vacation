/** Strait Face: two players look each other in the eye, and the first to laugh loses. The rounds, their controls, the scores and the messages between the two games are the original's face battle (src/mog/mog.ts); the staging is ours: the place, the light, the way in, the reveal and both endings.
 *  Its words are in src/pa/reword.ts, what is drawn over the picture in stage.ts, the ring in ring.ts. */
import * as THREE from 'three';
import { G, lerp } from '../../core/ctx';
import { ring as ringAt } from '../../regions/games';
import { Mog } from '../../mog/mog';
import { ROUNDS, rankOf, type Rival } from '../../mog/cast';
import { THEM, YOU } from '../../mog/stage';
import type { Face, Shape } from '../../mog/face';
import type { Person } from '../../npc/chars';
import { ChartStage } from './stage';
import { dropRing, makeRing } from './ring';

interface Side { p: Person; f: Face; s: 1 | -1; gap: number; turn: THREE.Vector3; w: number; c: THREE.Vector3 }
interface Cam { p: THREE.Vector3; l: THREE.Vector3; fov: number; roll: number; dof: number; focus: number }
interface Close { d?: number; to?: number; sec?: number; fov?: number; y?: number; off?: number; up?: number; roll?: number }
/** The parts of the original's battle that this uses. They are private there, so this is how TypeScript hears of them; the build fails in tests/pa_strait.test.ts if one goes away. */
export interface Parts {
  on: boolean; hour: number; fx: { dof: number; focus: number; mono: number; punch: number }; mt?: object; r: Rival; me: Side; it: Side; bar: number; slow: number; st?: ChartStage; boom?: { puff(x: number, y: number, z: number, n: number, sp: number, size?: number, up?: number, T?: number, ring?: number): void }; gone: boolean; fast: boolean; skippable: boolean; want: { mono: number; punch: number }; key: THREE.Vector3; keyTo: THREE.Vector3; draw: () => void; shake: number; readonly first: string; readonly short: string;
  run(sec: number, f?: (k: number, dt: number, t: number) => void): Promise<void>; shot(f: (t: number, c: Cam) => void): void; close(s: Side, az: number, o?: Close): void; cut(v?: number): void; update(dt: number): void; battle(r: Rival, n: object): Promise<boolean>; light(): void;
}
export const USES = ['run', 'shot', 'close', 'cut', 'update', 'battle', 'light', 'intro', 'reveal', 'finish', 'fall'] as const;
const Base = Mog as unknown as new () => Parts, C = ringAt({ x: -287, z: 238 }), ease = (k: number) => k * k * (3 - 2 * k), pick = <T,>(l: readonly T[]) => l[(Math.random() * l.length) | 0], face = (o: Partial<Record<Shape, number>>): Record<Shape, number> => ({ chad: 0, hunt: 0, npc: 0, smirk: 0, blink: 0, ...o });

class StraitFace extends Base {
  override hour = 20.35; private stand?: THREE.Group;
  override async battle(r: Rival, n: object) {
    this.hour = dusk(G.world.sky.sol); this.st ??= new ChartStage(); try { return await super.battle(r, n); } finally { if (this.stand) { dropRing(this.stand); this.stand = undefined; } }
  }
  /** No black and white here, and less tunnel at the edges. */
  override update(dt: number) { this.want.mono = 0; this.want.punch = Math.min(this.want.punch, .22); super.update(dt); }
  /** The last light over the water and the lanterns, not the original's low gold sun. */
  override light() { if (!this.on) return; const s = G.world.sky.sun; s.visible = true; s.color.setRGB(1, .87, .74); s.intensity = 3.9; s.position.copy(s.target.position).addScaledVector(this.key.clone().normalize(), 200); G.scene.environmentIntensity = 1.15; }
  /** From the side, both people in the picture. s: which side of the ring; sway: how fast the camera drifts. */
  private pair(d: number, side: 1 | -1, y = 1.45, fov = 34, sway = .06) { const gy = G.world.T.at(C.x, C.z); this.shot((t, c) => { const a = side * Math.PI / 2 + (t - 1) * sway; c.p.set(C.x + Math.sin(a) * d, gy + y, C.z + Math.cos(a) * d); c.l.set(C.x, gy + 1.42, C.z); c.fov = fov; c.dof = .8; c.focus = d; }); }

  protected async intro() {
    const S = this.st!, { me, it, r } = this, gy = G.world.T.at(C.x, C.z); this.stand ??= makeRing(C.x, C.z); G.scene.add(this.stand); this.skippable = true; S.skippable(true); for (const s of [me, it]) { s.p.play('Idle_Loop', 0); s.gap = 4.3; s.f.want = face({ hunt: .2 }); }
    // along the ground from outside, past a lantern, to the painted compass
    this.shot((t, c) => { const k = ease(Math.min(1, t / 4.4)), a = 2.05 - k * .5, d = lerp(5.1, 3.7, k); c.p.set(C.x + Math.sin(a) * d, gy + lerp(.5, 1.75, k), C.z + Math.cos(a) * d); c.l.set(C.x, gy + lerp(1.0, .9, k), C.z); c.fov = 46; c.dof = .5; c.focus = d; });
    void G.ui.fade(false); await this.run(.9); S.title('Strait Face', 'Two people. Three rounds. Whoever laughs first loses.'); G.snd.mogFx('slam'); await this.run(3.1); S.title('');
    // straight down on the compass while they walk in, one from each end
    for (const s of [me, it]) s.p.play('Walk_Formal_Loop', 0, 1.05); this.cut(.05); this.shot((t, c) => { const a = .5 + t * .16; c.p.set(C.x + Math.sin(a) * .5, gy + 8.2 - t * .35, C.z + Math.cos(a) * .5); c.l.set(C.x, gy, C.z); c.fov = 52; c.dof = 0; }); await this.run(2.6, k => { me.gap = it.gap = lerp(4.2, .95, k); }); for (const s of [me, it]) s.p.play('Idle_Loop', .3); G.crowd.cheer(.35); await this.run(.35);
    // each of them in turn, the camera swinging around the face
    for (const s of [it, me]) {
      const own = s === me, a0 = s.s > 0 ? Math.PI : 0; this.cut(.08); this.keyTo.set(own ? -.8 : .8, .8, -s.s); s.f.want = face({ hunt: .45 }); this.shot((t, c) => { const a = a0 + (own ? 1 : -1) * (.95 - .6 * (1 - Math.exp(-t * 1.3))), d = 1.75, off = own ? .34 : -.34; c.l.set(s.c.x - Math.cos(a) * off, s.c.y - .1, s.c.z + Math.sin(a) * off); c.p.set(c.l.x + Math.sin(a) * d, s.c.y - .04, c.l.z + Math.cos(a) * d); c.fov = 30; c.dof = 1; c.focus = d; });
      const p = G.s.stats.aura ?? 0; S.plate(own ? G.s.name : this.short, own ? `${rankOf(p)}. ${p} poise` : r.tag, own ? 'l' : 'r'); if (!own) { S.caption(r.talk, this.first); G.snd.voice(r.look.shape[0] === 'f' ? 1.3 : .75, r.talk.length); } else S.caption(''); await this.run(2.4);
    }
    S.plate(''); this.cut(.05); this.keyTo.set(-1, .8, .1); me.gap = it.gap = .7; for (const s of [me, it]) s.f.want = face({ hunt: .8 }); this.pair(2.5, -1, 1.5, 30, .1); G.snd.mogFx('heart'); await this.run(.8); G.snd.mogFx('heart'); await this.run(.8); me.gap = it.gap = .95; this.skippable = this.fast = false; S.skippable(false); S.aura(.5, G.s.name, this.short);
  }
  /** Both of them side by side with a level on each face, the numbers counting up, and the boat drifting. */
  protected async reveal(i: number, s: { n: string; y: number; t: number }) {
    const S = this.st!, { me, it } = this, won = s.y >= s.t, o = { n: s.n, y: s.y, t: s.t, a: G.s.name, b: this.first, say: pick(won ? ROUNDS[i].good : ROUNDS[i].bad), k: 0 }; let q = 0; this.skippable = true; S.skippable(true); G.snd.mog(0);
    for (const [a, v] of [[me, s.y], [it, s.t]] as const) { a.gap = .62; a.turn.set(0, 0, 0); a.f.want = face({ hunt: .5, npc: v < 40 ? .5 : 0, smirk: v < 60 ? 1 : 0 }); } this.cut(.1); this.keyTo.set(1, .8, .15); this.pair(1.9, 1, 1.56, 32, .05); this.draw = () => { S.scan(me.f, i, q * 1.5, YOU, s.y * q); S.scan(it.f, i, q * 1.5, THEM, s.t * q); }; await this.run(2.3, k => { q = ease(Math.min(1, k * 1.25)); });
    this.draw = () => { }; for (const a of [me, it]) a.gap = .95; this.cut(.1); this.pair(3.1, 1, 1.75, 36, -.08); await this.run(.8, k => { o.k = k >= 1 ? 1 : ease(k); S.card(o); }); G.snd.mogFx(won ? 'hit' : 'miss'); this.bar = Math.min(1, Math.max(0, this.bar + (s.y - s.t) / 100 * .6)); S.aura(this.bar);
    const L = won ? it : me, W = won ? me : it; L.p.once('Idle_No_Loop', undefined, 1.1); L.f.want = face({ npc: .5, smirk: 1 }); W.f.want = face({ hunt: .8 }); G.crowd.cheer(won ? .6 : .3); await this.run(2); S.card(null); this.skippable = this.fast = false; S.skippable(false);
  }
  /** One of them holds out as long as they can, and then does not. */
  private async crack(L: Side, W: Side, title: string, sub: string, cls: string) {
    const S = this.st!, gy = G.world.T.at(C.x, C.z), z = C.z + L.s * .95; G.snd.mog(0); this.cut(.05); this.keyTo.set(-.8, .8, -L.s); W.f.want = face({ hunt: 1 }); this.close(L, .22, { d: 1.45, to: .95, sec: 2.4, y: -.03 });
    // the corner of the mouth goes, comes back, and goes again
    for (let i = 0; i < 3; i++) G.snd.mogFx('heart', i * .62); await this.run(2, (_k, _dt, t) => { const tw = Math.max(0, Math.sin(t * 5.2)) * t / 2; L.f.want = face({ hunt: .7 - tw * .6, smirk: tw * 1.3, npc: tw * .45, blink: t > 1.75 ? .8 : 0 }); L.turn.set(tw * .06, 0, Math.sin(t * 31) * .012 * t); });
    G.snd.mog(2); G.snd.mogFx('drop'); G.crowd.cheer(1); L.turn.set(0, 0, 0); L.w = 0; L.f.want = face({ npc: .7, smirk: 1.3, blink: .75 }); L.p.play('Crack_Up', .18); this.shake = .35; this.shot((t, c) => { const a = -Math.PI / 2 - L.s * .55 + t * .07 * L.s; c.p.set(C.x + Math.sin(a) * 3.3, gy + .75, C.z + Math.cos(a) * 3.3); c.l.set(C.x, gy + 1.05, C.z + L.s * .3); c.fov = 42; c.dof = .5; c.focus = 3.2; }); await this.run(.45); S.title(title, sub, cls); G.snd.mogFx('slam'); this.boom!.puff(C.x, gy + .1, z, 6, 1.4, .6, 1, 1.2, .5); await this.run(2.5); S.title('');
  }
  protected async finish(_prompt: boolean) {
    const S = this.st!, { me, it, r } = this, gy = G.world.T.at(C.x, C.z); me.gap = it.gap = .95; await this.crack(it, me, `${this.first} cracked`, 'You did not', 'win'); S.caption(r.lose, this.first); G.snd.voice(r.look.shape[0] === 'f' ? 1.25 : .7, r.lose.length);
    // the winner has still not moved. The other one is laughing behind them
    S.aura(1); this.cut(.05); me.f.want = face({ hunt: .6 }); this.keyTo.set(-.7, .8, -1); this.shot((t, c) => { const a = Math.PI - .42 + t * .05, d = 1.7 - t * .06; c.p.set(C.x + Math.sin(a) * d, gy + 1.62, C.z + .95 + Math.cos(a) * d); c.l.set(C.x - .12, gy + 1.52, C.z + .95); c.fov = 38; c.dof = .7; c.focus = d; }); await this.run(2.4); me.f.want = face({ hunt: .5, smirk: .9 }); await this.run(1); S.caption(''); return true;
  }
  protected async fall(quit: boolean) {
    const S = this.st!, { me, it, r } = this, gy = G.world.T.at(C.x, C.z); this.gone = this.skippable = this.fast = false; this.slow = 1; this.draw = () => { }; S.title(''); S.hint(''); S.card(null); S.plate(''); S.eyes(null); S.skippable(false); me.gap = it.gap = .95; me.turn.set(0, 0, 0);
    if (quit) { this.cut(.05); this.keyTo.set(-.8, .8, 1); it.f.want = face({ hunt: .7 }); me.f.want = face({ npc: .5 }); this.close(it, -.3, { d: 1.7, to: 1.3, sec: 3, y: -.05 }); S.caption('Leaving? You were nearly smiling.', this.first); await this.run(2.4); S.caption(''); S.aura(0); return; }
    await this.crack(me, it, 'You cracked', `${r.n} did not`, 'lose'); S.aura(0); S.caption(r.win, this.first); this.cut(.05); this.shot((t, c) => { const a = -.55 + t * .05; c.p.set(C.x + Math.sin(a) * 3.4, gy + 2.1 + t * .12, C.z + Math.cos(a) * 3.4); c.l.set(C.x, gy + 1.15, C.z); c.fov = 40; c.dof = .3; c.focus = 3; }); await this.run(2.6); S.caption('');
  }
}
/** Fifty minutes before today's sunset, whatever the time of year. s: the sun's sums for today (World.sky.sol). */
export const dusk = (s: { lat: number; decl: number; noon: number }) => s.noon + Math.acos(Math.max(-1, Math.min(1, -Math.tan(s.lat) * Math.tan(s.decl)))) * 12 / Math.PI - .84;
/** Ours, as the rest of the game knows it. */
export const strait = () => new StraitFace() as unknown as Mog;
