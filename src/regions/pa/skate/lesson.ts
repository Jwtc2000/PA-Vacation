/** The skating lesson at the skate park beside Erickson Playfield. It begins by itself the first time someone comes there, shows one task at a time and waits until it is done, then the next, and goes away after the
 *  last. One step or all of it can be skipped, and the board at the edge of the park starts it again. How far it has got is kept in the save's stats as 'skatelesson'. */
import * as THREE from 'three';
import { G } from '../../../core/ctx';
import type { Action } from '../../../core/input';
import type { Prompt } from '../../../game/game';
import { buttonName } from '../../../skate/input';
import { Builder } from '../../../skate/space';
import { h } from '../../../ui/dom';
import { races } from '../races';
import type { Mark, Thing } from '../town';
import { board, work } from '../work';
import { ERICKSON } from './index';
import { Coach, STEPS, type Names } from './steps';

/** Kept in the save: 0 never been, 1 and up the step, then these. */
export const DONE = 50, OFF = 51;
/** Metres from the middle of the park where it begins, and where it waits for the player to come back. */
const NEAR = 24, FAR = 48;
const here = new Builder('', ERICKSON.x, ERICKSON.y, ERICKSON.z, ERICKSON.yaw), put = (x: number, y: number, z: number) => new THREE.Vector3(...here.at(x, y, z));
/** Over the north ramp and the rail across the box, which has a clear run-up from both ends (index.ts), and where the board stands: on the floor's east edge, clear of the ramps. */
export const AT = { ramp: put(2, 2.6, -16.4), rail: put(7.2, 2.3, 0) }, SIGN = put(11.7, 0, 10.5);
const K = (a: Action) => G.input.label(a);
/** The controls as the player has set them, on the device in use. */
export function names(): Names {
  const m = G.input.mode, stick = m === 'pad' ? 'the left stick' : 'your left thumb'; return m === 'keys' ? { b: b => buttonName(b, G.input), on: K('ride'), fwd: K('fwd'), back: K('back'), steer: `${K('left')} and ${K('right')}`, tip: `${K('fwd')} and ${K('back')}` } : { b: b => buttonName(b, G.input), on: m === 'touch' ? 'Board' /* what the button says to someone on foot (src/controls/touch.ts) */ : K('ride'), fwd: `${stick} forward`, back: 'Pulling it back', steer: stick, tip: stick };
}

class Lesson implements Thing {
  readonly coach = new Coach(); private box?: HTMLElement; private bar?: HTMLElement; private seen = ''; private arrow?: THREE.Group; /** Seconds the tick stays before the next step. */ private wait = 0; private fell = 0; private shown = false; private asking = false; private sign?: THREE.Object3D;
  get at() { return G.s.stats.skatelesson ?? 0; }
  /** Whether it is under way. */
  get on() { return this.at > 0 && this.at < DONE; }
  private get nu() { return G.veh.nu; }
  private away() { const p = G.player.p; return Math.hypot(p.x - ERICKSON.x, p.z - ERICKSON.z); }
  init() {
    this.box = h('div', 'race sh'); this.box.style.cssText = 'display:none;padding:8px 14px;border-radius:10px;background:rgba(18,40,50,.55);width:270px;box-sizing:border-box'; document.getElementById('ui')!.append(this.box);
    const M = new THREE.MeshBasicMaterial({ color: '#ffd34d' }), a = this.arrow = new THREE.Group(), tip = new THREE.Mesh(new THREE.ConeGeometry(.3, .55, 4), M), stem = new THREE.Mesh(new THREE.BoxGeometry(.18, .5, .18), M); tip.rotation.x = Math.PI; tip.position.y = .28; stem.position.y = .75; a.add(tip, stem); a.scale.setScalar(1.8); a.visible = false; G.scene.add(a);
    const s = this.sign = board({ id: 'skatelesson', big: 'LEARN TO SKATE', place: 'Skate park', board: [SIGN.x, SIGN.z, ERICKSON.yaw - Math.PI / 2] }); s.position.y = SIGN.y; G.scene.add(s);
    this.nu.watch = (e, c) => { if (!this.shown) return; if (e.k === 'bail') this.fell = 6; this.coach.hear(e, c); }; if (this.on) this.coach.to(Math.min(this.at, STEPS.length) - 1);
  }
  /** Something else has the player busy, or they came by car. */
  private busy() { const c = G.veh.cur; return !!c && c.kind !== 'board' || !!races.run || !!work.run || !!G.trials.run || !!G.game.scene; }
  /** Went online or came back: on from where the other save is. */
  swapped() { this.hide(); this.wait = this.fell = 0; if (this.on) this.coach.to(Math.min(this.at, STEPS.length) - 1); }
  start() { this.go(0); }
  private go(i: number) { this.coach.to(i); this.wait = this.fell = 0; G.s.stats.skatelesson = i + 1; void G.game.save(); }
  /** Skipped: it only comes back when asked for at the board. */
  skip() { G.s.stats.skatelesson = OFF; this.hide(); void G.game.save(); G.ui.toast('The sign at the edge of the skate park starts the lesson again.', 'note', 'Lesson skipped'); }
  private next() {
    if (this.coach.i + 1 < STEPS.length) { this.go(this.coach.i + 1); return; } G.s.stats.skatelesson = DONE; this.hide(); void G.game.save(); const b = names().b;
    G.ui.banner('You can skate', 'Every curb, rail and wall in town works the same way.', true); G.ui.toast(`Hold ${b('grab')} in the air for a grab, and add a direction to any trick to change it.`, 'note', 'One more thing');
  }
  /** The emote key, which does nothing on a board, or the card's own button on a touch screen. True when the lesson took it. */
  ask(): boolean {
    if (!this.shown || this.asking) return this.shown; this.asking = true;
    void G.ui.choose('Skating lesson', ['Keep going', 'Skip this step', 'Skip the whole lesson']).then(n => { this.asking = false; if (!this.on) return; if (n === 1) this.next(); else if (n === 2) this.skip(); }); return true;
  }
  prompts(L: Prompt[]) { const p = G.player.p; if (!this.on && Math.hypot(p.x - SIGN.x, p.z - SIGN.z) < 3 && !this.busy()) L.push({ label: this.at === DONE ? 'Take the skating lesson again' : 'Take the skating lesson', go: () => this.start(), d: .4 }); }
  marks(): Mark[] { return this.at < DONE ? [{ x: SIGN.x, z: SIGN.z, n: 'Skating lesson' }] : []; }

  update(dt: number) {
    const N = this.nu; if (!this.box) return; const d = this.away(); this.sign!.visible = d < 200; if (!this.at && d < NEAR && !this.busy()) this.start();
    const show = this.on && d < (this.shown ? FAR : NEAR + 8) && !this.busy(); N.quiet = show; if (!show) { this.hide(); return; } this.shown = true;
    const C = this.coach; if (!this.asking) { if (this.wait) { this.wait -= dt; if (this.wait <= 0) { this.next(); if (!this.on) return; } } else { C.see(N.now, N.rider?.combo ?? null, dt); if (C.done) { this.wait = 1.6; G.snd.ui('found'); } } }
    this.fell = Math.max(0, this.fell - dt); this.draw(); this.box.style.visibility = G.ui.blocking ? 'hidden' : ''; const at = !C.done && C.step.at, a = this.arrow!; a.visible = !!at; if (at) { a.position.copy(AT[at]); a.position.y += .15 * Math.sin(G.t * 4); a.rotation.y = G.t * 1.5; }
  }
  private hide() { if (!this.shown) return; this.shown = false; this.seen = ''; this.box!.style.display = 'none'; this.arrow!.visible = false; }
  private draw() {
    const C = this.coach, S = C.step, n = names(), off = C.i > 0 && !this.nu.now, touch = G.input.mode === 'touch'; // got off the board halfway
    const how = C.done ? '' : off ? `Get back on your board with ${n.on}.` : this.fell && this.nu.now?.k === 'Bailed' ? `Everybody falls. Tap ${n.b('pop')} to get up faster.` : C.stuck && S.more ? S.more(n) : S.how(n), skip = touch ? 'Skip' : `${K('emote')} to skip`, k = [C.i, C.done, how, C.note, skip].join('|');
    if (k !== this.seen) {
      this.seen = k; const B = this.box!, t = h('b', '', C.done ? `✓ ${S.t}` : S.t), p = h('div', '', C.note || how), s = h(touch ? 'button' : 'small', '', skip), bar = this.bar = h('div'); B.style.display = ''; /* on a touch screen it stands beside the minimap, clear of the thumb that steers */ B.style.left = touch ? '148px' : ''; B.style.top = touch ? '52px' : ''; B.style.width = touch ? '250px' : '270px'; if (touch) s.onclick = () => void this.ask(); t.style.cssText = `font-size:20px;line-height:1.2;${C.done ? 'color:#8fe3a8' : ''}`; p.style.cssText = 'margin:5px 0 7px;font-size:15px;line-height:1.35;font-weight:600'; s.style.cssText = touch ? 'pointer-events:auto;text-align:center;min-width:88px;min-height:40px;border:1px solid #fff8;border-radius:20px;background:#0006;color:#fff;font-weight:700;font-size:14px' : 'font-size:12px;opacity:.85';
      bar.style.cssText = 'height:6px;margin:0 0 7px;border-radius:3px;background:#0008;overflow:hidden'; const f = h('div'); f.style.cssText = 'height:100%;background:#ffd34d;transform-origin:left'; bar.append(f); B.replaceChildren(h('small', '', `Skating lesson · ${C.i + 1} of ${STEPS.length}`), t, ...how ? [p] : [], bar, ...C.done ? [] : [s]);
    }
    const bar = this.bar!, on = !C.done && ['push', 'turn', 'manual'].includes(S.id); bar.hidden = !on; bar.style.display = on ? '' : 'none'; (bar.firstChild as HTMLElement).style.transform = `scaleX(${C.part.toFixed(2)})`;
  }
}
export const lesson = new Lesson();
