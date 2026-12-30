// What the stories leave standing about, when the save under them becomes another one (going online and coming back) or was written halfway through a step.
import * as THREE from 'three';
import { G } from '../src/core/ctx';
import { races } from '../src/regions/pa/races';
import { caper, DRIVE } from '../src/regions/pa/caper';
import { light } from '../src/regions/pa/light/light';
import { HANDS } from '../src/regions/pa/light/plan';
import { past } from '../src/regions/pa/past';
import { strongbox } from '../src/regions/pa/tales/tales';
import { Router } from '../src/game/route';
import { roads } from './pa_ground';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
type Any = Record<string, any>; // eslint-disable-line

/** A town just real enough for the stories to put people and things in it. */
async function town(f: (s: { stats: Record<string, number>; waypoint: unknown }, at: Any, who: Map<string, Any>) => Promise<void> | void) {
  const g = G as unknown as Any, gd = globalThis as unknown as Any, doc = gd.document, pen = new Proxy({}, { get: () => () => ({ addColorStop() { } }), set: () => true }), el = (): object => ({ style: {}, classList: { add() { }, remove() { }, toggle() { } }, append() { }, replaceChildren() { }, getContext: () => pen }), who = new Map<string, Any>(), chain = new Proxy({}, { get: (_, k): unknown => k === 'then' ? undefined : () => chain });
  const s = { stats: {} as Record<string, number>, waypoint: null as unknown, trials: {} }, P: Any = { p: new THREE.Vector3(), mode: 'foot', yaw: 0, cy: 0, cp: 0, person: { play() { } }, teleport(x: number, y: number, z: number) { P.p.set(x, y, z); } };
  const mine: Any = { s, player: P, t: 0, set: {}, net: { on: false }, scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(), R: { ColliderDesc: chain }, phys: { createCollider() { } }, trials: { run: null }, veh: { cur: null, spare: () => ({ g: new THREE.Group(), free() { } }) }, econ: { reward: () => ({ xp: 0, money: 0 }), money() { } }, snd: { ui() { }, foot() { }, horn() { }, crash() { } },
    world: { T: { at: () => 2 }, meta: { lake: 1 }, sky: { night: 0, cur: {} } }, ui: { blocking: false, toast() { }, banner() { }, fade: async () => { }, dialogue: async () => 0 }, crowd: { get actors() { return [...who.values()]; }, setActor(a: Any) { who.set(a.id, a); }, removeActor(id: string) { who.delete(id); }, bark() { } },
    game: { scene: false, reroute() { }, mark() { }, weather() { }, save: async () => { }, gps: new Router(roads()) } }, was = Object.fromEntries(Object.keys(mine).map(k => [k, g[k]]));
  Object.assign(g, mine); gd.document = { createElement: el, createElementNS: el, getElementById: el }; try { await f(s, P, who); } finally { Object.assign(g, was); gd.document = doc; past.evening = past.view = null; }
}
/** A story that is over in the other save: Josie and her tug are there at once, and gone again with it. */
export const theLampFollowsTheSave = () => town(async (s, P, who) => {
  light.init(); light.update(.1); ok(!who.has('light-josie'), 'too early'); s.stats = { caper: 5, light: 9 }; light.swapped(); light.update(.1); ok(who.has('light-josie') && who.has('light-walt'), 'nobody there');
  s.stats = {}; light.swapped(); light.update(.1); ok(!who.has('light-josie') && !who.has('light-walt'), 'still there');
  // the save changes, or a taxi comes, while the lamp is being worked
  for (const how of ['swap', 'taxi']) {
    s.stats = { caper: 5, light: 7 }; light.swapped(); await (light as unknown as { light(): Promise<void> }).light(); ok(light.run && P.mode === 'busy' && past.view && past.evening, 'not lit'); light.update(.1); ok(light.run, 'let go by itself');
    if (how === 'swap') { s.stats = {}; light.swapped(); } else { P.teleport(HANDS.x + 900, 2, HANDS.z + 900); light.update(.1); } ok(!light.run && P.mode === 'foot' && !past.view && !past.evening, `${how}: the player is still held at the lamp`);
  }
});
/** The third find is dug up before Gus has been told of it. A save from that moment leads to him. */
export const theBoxIsNotLost = () => town((s, _P, who) => {
  s.stats = { 'tale:strongbox': 1, 'tale:strongbox:hunt': 0, 'tale:strongbox:dug': 3 }; strongbox.init(); ok(strongbox.at === 2 && !strongbox.goal && /steel box/.test(strongbox.next()!.t) && who.has('tale-strongbox'), `step ${strongbox.at}`);
  s.stats = { 'tale:strongbox': 1, 'tale:strongbox:dug': 2 }; strongbox.swapped(); ok(strongbox.at === 1 && strongbox.goal, 'the third is still to dig');
});
/** Following the pickup and racing set off from the same place, one at a time, and the pickup is there when the other save has got to it. */
export const thePickupAndTheRacesKeepApart = () => town((s, P, who) => {
  caper.init(); ok(caper.way, 'no road'); races.init(); s.stats = { caper: 2 }; caper.swapped(); const [x, z] = caper.way!.at(0), t = G as unknown as Any; P.teleport(x, 2, z); t.veh.cur = { kind: 'car', type: 'pickup', speed: 0, yaw: 0, pos: new THREE.Vector3() };
  caper.update(.1); ok(caper.run, 'the pickup never sets off'); const L: Any[] = []; for (const c of races.courses) { const [a, b] = c.w.at(0); P.teleport(a, 2, b); races.prompts(L as never); } ok(!L.length, `offered ${L[0]?.label}`);
  const own = t.trials.run = {}; (races as unknown as Any).run = {}; caper.update(.1); (races as unknown as Any).run = null; ok(!caper.run && t.trials.run === own, 'the race lost its road'); t.trials.run = null;
  P.teleport(x, 2, z + 90); caper.update(.1); P.teleport(x, 2, z); caper.update(.1); ok(caper.run && t.trials.run, 'not again'); s.stats = {}; caper.swapped(); ok(!caper.run && !t.trials.run && !who.has('walt'), 'still following in the other save'); ok(DRIVE.id === 'pa-caper', '');
});
