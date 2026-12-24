// Skateboard controls (src/skate/input), driven through the game's own Input with made-up keys, a made-up controller and made-up fingers.
import { ACTIONS, DEFAULT_KEYS, Input, PAD, type Action } from '../src/core/input';
import { BUFFERING, BUTTONS, bit, type InputFrame, type SkateButton } from '../src/skate/contracts';
import { LAYOUT, Playback, Recorder, SPOTS, SkateInput, buttonName, touchButtons, touchCss, wayOf } from '../src/skate/input';
import { TOGETHER } from '../src/skate/input/pair';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); }, same = (a: unknown, b: unknown, m: string) => { const x = JSON.stringify(a), y = JSON.stringify(b); ok(x === y, `${m}: ${x} is not ${y}`); };

type Fn = (e: unknown) => void;
/** The real Input over a pretend browser, which is put away again afterwards. */
function rig<T>(f: (r: Rig) => T): T {
  const g = globalThis as Record<string, unknown>, on: Record<string, Fn[]> = {}, listen = (t: string, h: Fn) => { (on[t] ??= []).push(h); }, pads: unknown[] = [], old = new Map<string, PropertyDescriptor | undefined>();
  const put = (k: string, v: unknown) => { old.set(k, Object.getOwnPropertyDescriptor(g, k)); Object.defineProperty(g, k, { value: v, configurable: true, writable: true }); };
  put('addEventListener', listen); put('dispatchEvent', () => true); put('document', { addEventListener: listen, pointerLockElement: null, exitPointerLock() { } }); put('navigator', { getGamepads: () => pads }); put('KeyboardEvent', class { });
  try { return f(new Rig(on, pads, new Input({ addEventListener: listen } as unknown as HTMLElement, {}))); } finally { for (const [k, d] of old) if (d) Object.defineProperty(g, k, d); else delete g[k]; }
}
class Rig {
  s: SkateInput; tick = 0; all: InputFrame[] = []; private b: { pressed: boolean; value: number }[] = []; axes = [0, 0, 0, 0];
  constructor(private on: Record<string, Fn[]>, private pads: unknown[], public I: Input) { this.s = new SkateInput(I); I.gate = () => false; }
  private fire(t: string, e: unknown) { for (const h of this.on[t] ?? []) h(e); }
  key(code: string, down: boolean) { this.fire(down ? 'keydown' : 'keyup', { code, isTrusted: true, repeat: false, target: { tagName: 'BODY' }, preventDefault() { } }); }
  blur() { this.fire('blur', {}); }
  plug() { this.b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); this.pads[0] = { connected: true, mapping: 'standard', buttons: this.b, axes: this.axes }; }
  pad(i: number, down: boolean) { if (!this.b.length) this.plug(); this.b[i] = Object.assign(this.b[i], { pressed: down, value: +down }); }
  /** One drawn frame with this many steps in it. */
  frame(steps = 2, mid?: () => void) { this.I.poll(steps / 120); this.s.frame(); mid?.(); const out: InputFrame[] = []; for (let i = 0; i < steps; i++) out.push(this.s.step(this.tick++)); this.I.end(); this.all.push(...out); return out; }
  /** Presses one skate button on a device. */
  press(b: SkateButton, how: 'keys' | 'pad' | 'touch', down: boolean) { const p = LAYOUT[b]; if (how === 'keys') this.key(this.I.keys[p.key], down); else if (how === 'pad') for (const i of [p.pad].flat()) this.pad(i, down); else { this.I.use('touch'); this.I.hold(p.key, down); } }
}
const count = (F: InputFrame[], b: SkateButton, k: 'hit' | 'up' | 'down') => F.filter(f => f[k] & bit(b)).length, any = (F: InputFrame[]) => F.reduce((a, f) => a | f.down | f.hit | f.up, 0);

/** Every button works from the keyboard and the controller, and all but the spins from the screen, each on its own. */
export function everyButtonOnEveryDevice() {
  for (const how of ['keys', 'pad', 'touch'] as const) for (const b of BUTTONS) { if (how === 'touch' && !LAYOUT[b].touch) continue; rig(r => { if (how === 'pad') r.plug(); r.frame(); r.press(b, how, true); for (let i = 0; i < 8; i++) r.frame(); r.press(b, how, false); r.frame(); r.frame(); ok(count(r.all, b, 'hit') === 1 && count(r.all, b, 'up') === 1, `${b} on ${how}: ${count(r.all, b, 'hit')} hits, ${count(r.all, b, 'up')} ups`); same(any(r.all), bit(b), `${b} on ${how} pressed something else`); ok(r.all.at(-1)!.device === how, `${b}: device`); }); }
}
/** A press shorter than a frame gives one hit and then one up, also when the frame makes 12 steps. */
export function quickPressIsSeenOnce() {
  for (const n of [1, 2, 12]) rig(r => { r.key('Space', true); r.key('Space', false); r.frame(n); r.frame(n); r.frame(n); same([count(r.all, 'pop', 'hit'), count(r.all, 'pop', 'up'), count(r.all, 'pop', 'down')], [1, 1, 1], `${n} steps`); const u = r.all.find(f => f.up)!; ok(u.held.pop === 1, 'length'); });
  rig(r => { r.plug(); r.pad(0, true); r.frame(12); same(count(r.all, 'pop', 'hit'), 1, 'a long frame repeats the hit'); ok(r.all[11].held.pop === 11, 'held'); });
}
/** Frames too short for a step lose nothing, and neither does letting go and pressing again between two frames. */
export function nothingIsLostBetweenSteps() {
  rig(r => { r.key('Space', true); r.frame(0); r.key('Space', false); r.frame(0); r.frame(0); same(r.frame(3).map(f => [f.down, f.hit, f.up]), [[1, 1, 0], [0, 0, 1], [0, 0, 0]], 'press over empty frames'); });
  rig(r => { r.key('Space', true); r.frame(2); r.key('Space', false); r.key('Space', true); r.frame(3); same([count(r.all, 'pop', 'hit'), count(r.all, 'pop', 'up')], [2, 1], 'pressed again'); ok(r.all.at(-1)!.down === 1, 'not down'); });
}
/** Presses count as double and triple up to the edge of the window and not past it; the fourth starts again. */
export function doubleAndTripleTaps() {
  const taps = (gap: number, n: number) => rig(r => { for (let i = 0; i < n; i++) { r.key('KeyE', true); r.frame(1); r.key('KeyE', false); for (let k = 1; k < gap; k++) r.frame(1); } return r.all.filter(f => f.hit).map(f => f.taps.flip); });
  same(taps(BUFFERING.tap, 4), [1, 2, 3, 1], 'at the edge'); same(taps(BUFFERING.tap + 1, 3), [1, 1, 1], 'past the edge'); same(taps(2, 3), [1, 2, 3], 'fast');
  rig(r => { for (const k of ['KeyE', 'KeyR']) { r.key(k, true); r.frame(1); r.key(k, false); r.frame(1); } same(r.all.filter(f => f.hit).map(f => Object.values(f.taps)), [[1], [1]], 'two different buttons'); });
}
/** How long a press lasted is known on the step it ends, to the step. */
export function longPressesAreMeasured() { for (const n of [BUFFERING.press2 - 1, BUFFERING.press2, BUFFERING.press2 + 1]) rig(r => { r.key('KeyE', true); for (let i = 0; i < n; i++) r.frame(1); r.key('KeyE', false); r.frame(1); ok(r.all.at(-1)!.up === bit('flip') && r.all.at(-1)!.held.flip === n, `${n}: ${r.all.at(-1)!.held.flip}`); }); }
/** Both bumpers get off the board and never spin, in either order; further apart they are two spins and never a way off. */
export function bumpersTogetherOnlyDismount() {
  const spins = bit('spinL') | bit('spinR');
  for (const [a, b] of [[4, 5], [5, 4]]) for (let gap = 0; gap <= TOGETHER + 6; gap++) rig(r => {
    r.plug(); r.pad(a, true); for (let i = 0; i < gap; i++) r.frame(1); r.pad(b, true); for (let i = 0; i < 20; i++) r.frame(1); r.pad(b, false); for (let i = 0; i < 20; i++) r.frame(1); r.pad(a, false); r.frame(1); r.frame(1); const got = any(r.all);
    if (gap < TOGETHER) { same(got, bit('dismount'), `${gap} steps apart`); ok(count(r.all, 'dismount', 'hit') === 1, 'more than once'); } else if (gap > TOGETHER) same(got, spins, `${gap} steps apart`); else ok(got === spins || got === bit('dismount'), 'both at the edge');
  });
  rig(r => { r.plug(); r.pad(4, true); r.frame(1); r.pad(4, false); r.frame(1); r.frame(1); same([any(r.all), count(r.all, 'spinL', 'hit')], [bit('spinL'), 1], 'a tap of one is lost'); });
}
/** Both sticks pressed slow time and do not change the camera; the right one alone still does. */
export function sticksTogetherFocus() {
  const cam = (both: boolean) => rig(r => { let n = 0; r.plug(); r.pad(11, true); r.frame(2, () => { n += +r.I.consume('cam'); }); if (both) r.pad(10, true); for (let i = 0; i < 8; i++) r.frame(2, () => { n += +r.I.consume('cam'); }); return [n, any(r.all)]; });
  same(cam(true), [0, bit('focus')], 'both'); same(cam(false), [1, 0], 'one');
}
/** The controller's Y grinds. It is the game's button for getting off, so the press must not reach the game; E and Q the same. */
export function pressesAreTaken() {
  rig(r => { r.plug(); r.pad(3, true); let got = true; r.frame(2, () => { got = r.I.pressed('ride'); }); ok(!got, 'Y also gets off'); same(any(r.all), bit('grind'), 'Y'); });
  rig(r => { r.key('KeyE', true); let got = true; r.frame(2, () => { got = r.I.pressed('use'); }); ok(!got && any(r.all) === bit('flip'), 'E'); });
  rig(r => { r.s.theirs = a => a === 'use'; r.key('KeyE', true); let got = false; r.frame(2, () => { got = r.I.pressed('use'); }); r.s.theirs = () => false; r.frame(); ok(got && !any(r.all), 'E beside someone to talk to'); });
  rig(r => { r.plug(); r.pad(14, true); let got = false; r.frame(2, () => { got = r.I.pressed('horn'); }); ok(got && !any(r.all), 'the bell on the D-pad is not focus'); });
  rig(r => { r.plug(); r.key('KeyF', true); r.pad(3, true); r.frame(); same(any(r.all), bit('dismount') | bit('grind'), 'F and Y at once'); });
}
/** No two buttons share a key, a controller button or a place on the screen, by default and however the keys are bound: the settings swap a key that is already in use. */
export function nothingIsShared() {
  const acts = BUTTONS.map(b => LAYOUT[b].key), move = ['fwd', 'back', 'left', 'right', 'phone', 'map', 'cancel', 'cam'] as Action[]; ok(new Set(acts).size === acts.length && !acts.some(a => move.includes(a)), 'two buttons on one action');
  const keys = { ...DEFAULT_KEYS }, free = () => new Set(acts.map(a => keys[a])).size === acts.length; ok(free(), 'two on one key');
  let n = 7; const names = Object.keys(ACTIONS) as Action[], codes = [...Object.values(DEFAULT_KEYS), 'KeyI', 'Digit1', 'Digit2'], pick = <T>(L: T[]) => L[(n = n * 48271 % 2147483647) % L.length];
  for (let i = 0; i < 2000; i++) { const k = pick(names), c = pick(codes), o = names.find(q => q !== k && keys[q] === c); if (o) keys[o] = keys[k]; keys[k] = c; ok(free(), `two on one key after ${i} changes`); }
  const pads = BUTTONS.map(b => JSON.stringify(LAYOUT[b].pad)), menu = [PAD.cancel, PAD.map, PAD.phone]; ok(new Set(pads).size === pads.length, 'two on one controller button'); ok(!BUTTONS.some(b => [LAYOUT[b].pad].flat().some(i => menu.includes(i))), 'took a menu button');
  const S = Object.values(SPOTS).map(s => ({ x: s.r + s.size / 2, y: s.b + s.size / 2, r: s.size / 2 })); for (const a of S) for (const b of S) ok(a === b || Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r + 3, 'touch buttons overlap');
}
/** The buttons fit the right side of the smallest phone, big enough for a thumb, clear of the half where the stick is. */
export function touchFitsASmallPhone() {
  const W = 568, H = 320, edge = 18; for (const [b, s] of Object.entries(SPOTS)) { ok(s.size >= 48, `${b} is small`); ok(W - edge - s.r - s.size > W * .42, `${b} is under the stick`); ok(H - edge - s.b - s.size > 60, `${b} is under the top row`); }
  const T = touchButtons(); same(Object.keys(T).length, 8, 'eight buttons'); ok(T.jump === 'Ollie' && T.ride === 'Exit', 'names'); same(touchCss().match(/\{right:/g)!.length, 8, 'eight places');
}
/** Swiping spins only in the air, turns round with the finger, stops by itself and on landing, and holds the camera still. */
export function swipesSpin() {
  rig(r => {
    r.I.use('touch'); r.I.mx = 200; r.frame(); ok(!any(r.all) && r.I.mx === 200, 'spun on the ground'); r.I.mx = 0; r.s.air = true; r.I.mx = -80; same(r.frame()[0].hit, bit('spinL'), 'left'); ok(r.I.mx === 0, 'the camera turned as well');
    r.I.mx = 80; const f = r.frame(); ok(f[0].up === bit('spinL') && f[0].hit === bit('spinR'), 'did not turn round'); for (let i = 0; i < 25; i++) r.frame(); ok(!r.all.at(-1)!.down, 'never stopped'); r.I.mx = 80; r.frame(); r.s.air = false; r.frame(); ok(!r.all.at(-1)!.down, 'still spinning after landing');
  });
  rig(r => { r.s.air = true; r.I.mx = 500; r.frame(); ok(!any(r.all) && r.I.mx === 500, 'a mouse is not a finger'); });
}
/** A window, lost focus or getting on the board leaves nothing held. A window does not count as letting go, and a button still down means nothing until it is pressed again. */
export function nothingStaysHeld() {
  rig(r => {
    r.plug(); r.key('Space', true); r.key('KeyW', true); r.pad(5, true); r.pad(6, true); for (let i = 0; i < 8; i++) r.frame(); ok(r.all.at(-1)!.down === (bit('pop') | bit('spinR') | bit('low')), 'not held to begin with');
    r.I.enabled = false; const f = r.frame(); ok(f.every(q => !q.down && !q.hit && !q.up && !q.x && !q.y && !q.way && !Object.keys(q.held).length), 'something pressed under a window'); r.I.enabled = true; const n = r.all.length; for (let i = 0; i < 9; i++) r.frame(); ok(!any(r.all.slice(n)), 'came back by itself');
    r.pad(6, false); r.frame(); r.pad(6, true); r.frame(); ok(r.all.at(-1)!.down === bit('low'), 'cannot be pressed again');
  });
  rig(r => { r.key('Space', true); r.frame(); r.blur(); r.frame(); ok(r.all.at(-1)!.down === 0, 'held after losing focus'); });
  rig(r => { r.key('KeyF', true); r.I.poll(); r.I.end(); r.s.reset(); r.frame(); r.key('KeyF', false); r.frame(); ok(!any(r.all), 'the press that got on also gets off'); r.key('KeyF', true); r.frame(); ok(any(r.all) === bit('dismount'), 'cannot get off'); });
  rig(r => { r.plug(); r.pad(0, true); r.I.poll(); r.I.end(); r.s.frame(); r.I.end(); ok(!r.s.step(0).hit, 'a press a menu used pops the board'); });
}
/** Up is forward, and there are eight ways and none. */
export function waysFollowTheStick() { same([wayOf(0, 1), wayOf(1, 1), wayOf(1, 0), wayOf(1, -1), wayOf(0, -1), wayOf(-1, -1), wayOf(-1, 0), wayOf(-1, 1), wayOf(.2, .2)], ['u', 'ur', 'r', 'dr', 'd', 'dl', 'l', 'ul', ''], 'ways'); rig(r => { r.plug(); r.axes[1] = -1; const f = r.frame()[0]; ok(f.y === 1 && f.way === 'u', 'stick up is not forward'); }); rig(r => { r.key('KeyW', true); r.key('KeyD', true); ok(r.frame()[0].way === 'ur', 'keys'); }); }
/** A minute and more of random playing on all devices, written down and read back as text, gives the same frames, and is small. */
export function recordedRidePlaysBack() {
  return rig(r => {
    r.plug(); let n = 11; const rnd = () => (n = n * 48271 % 2147483647) / 2147483647, keys = BUTTONS.map(b => DEFAULT_KEYS[LAYOUT[b].key]).concat('KeyW', 'KeyA', 'KeyD'); for (let i = 0; i < 40; i++) r.frame(); r.key('Space', true); r.frame(5); r.all.length = 0; const from = r.tick;
    for (let i = 0; i < 4000; i++) { if (rnd() < .2) r.key(keys[Math.floor(rnd() * keys.length)], rnd() < .5); if (rnd() < .2) r.pad(Math.floor(rnd() * 12), rnd() < .5); if (rnd() < .05) { r.axes[0] = rnd() * 2 - 1; r.axes[1] = rnd() * 2 - 1; } r.I.enabled = rnd() > .02; r.I.wheel = 0; r.frame(Math.floor(rnd() * 5)); }
    const rec = new Recorder(); r.all.forEach(f => rec.add(f)); const text = JSON.stringify(rec.out), p = new Playback(JSON.parse(text)); r.all.forEach((f, i) => same(p.step(from + i), { ...f, device: 'replay' }, `step ${i}`)); ok(p.done && !p.step(0).down && p.step(0).device === 'replay', 'goes on after the end'); ok(r.all.length > 7000, 'too short'); return `${r.all.length} steps, ${(text.length / 1024).toFixed(0)} kB`;
  });
}
/** Hints name the right button for the device in use. */
export function hintsNameTheButton() { rig(r => { const n = (b: SkateButton, m: 'keys' | 'pad' | 'touch') => buttonName(b, r.I, m); same([n('pop', 'keys'), n('grind', 'keys'), n('grind', 'pad'), n('dismount', 'pad'), n('pop', 'touch'), n('spinL', 'touch')], ['Space', 'R', 'Y', 'LB + RB', 'Ollie', 'Swipe left'], 'names'); }); }
export function remappedControllerButtonsStillSkate() {
  // jump moved to X and use to A: the board keeps its own layout, and neither press reaches the game
  rig(r => { r.plug(); r.I.pads = { ...PAD, jump: 2, use: 0, ride: 1 }; const left: string[] = []; for (const [i, b] of [[0, 'pop'], [2, 'flip'], [1, 'grab']] as const) { r.pad(i, true); r.frame(2, () => { for (const a of ['jump', 'use', 'ride'] as const) if (r.I.pressed(a)) left.push(a); }); r.pad(i, false); r.frame(); r.frame(); same(count(r.all, b, 'hit'), 1, b); } same(left, [], 'reached the game'); });
}
