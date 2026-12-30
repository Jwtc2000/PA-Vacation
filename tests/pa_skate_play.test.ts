// Skating joined to the game (src/skate/play.ts, look.ts, hud.ts): the parts that need no browser.
import * as THREE from 'three';
import * as C from '../src/skate/contracts';
import { TRICK_IDS, makeRider } from '../src/skate/core';
import { fallen, placeBoard, tipOf, turnsOf, wireTrick } from '../src/skate/look';
import { comboText } from '../src/skate/hud';
import { noBoard } from '../src/skate/play';
import { buttons } from '../src/controls/touch';
import { touchButtons } from '../src/skate/input';
import { park, START } from '../src/skate/lab/park';
import { MeshSpace } from '../src/skate/space';
import { makeRules } from '../server/skate/score.js';
import { trick } from '../server/skate/tricks.js';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };

export function every_flip_can_be_drawn_and_sent() {
  for (const id of TRICK_IDS) { const t = turnsOf(id), flip = trick(id)?.family === 'flip'; ok(!!t === flip, `${id}: ${JSON.stringify(t)}`); if (t) ok(t.roll || t.flat || t.over, `${id} does not turn`); const w = wireTrick(id); ok(flip ? w >= 1 && w <= 4 : w === 0, `${id} is sent as ${w}`); }
  ok(turnsOf('kickflip')!.roll === 1 && turnsOf('triple-heelflip')!.roll === -3 && turnsOf('540-shuvit')!.flat === 1.5 && turnsOf('double-impossible')!.over === 2, 'turns');
}
const body = { pos: [0, 0, 0], vel: [0, 0, 5], rot: [0, 0, 0, 1], up: [0, 1, 0], stance: 'regular', since: 0, tick: 10 } as const;
export function a_tipped_board_keeps_its_wheels_down() {
  const g = new THREE.Group(), low = (s: C.SkaterState) => { placeBoard(g, new THREE.Vector3(), new THREE.Quaternion(), s, 0, 0); g.updateMatrixWorld(); return [-.2, .2].map(z => g.localToWorld(new THREE.Vector3(0, 0, z)).y); };
  const [back, front] = low({ ...body, k: 'Manualing', trick: 'manual', end: 'tail' }); ok(Math.abs(back) < 1e-6 && front > .08, `manual: ${back}, ${front}`);
  const n = low({ ...body, k: 'Manualing', trick: 'nose-manual', end: 'nose' }); ok(Math.abs(n[1]) < 1e-6 && n[0] > .08, `nose manual: ${n}`);
  for (const id of TRICK_IDS) ok(Number.isFinite(tipOf(id)[0]), id);
}
export function a_fall_lies_down_and_gets_up() {
  const at = (tick: number) => fallen({ ...body, k: 'Bailed', why: 'hit', since: 0, tick, upAt: 220 }); ok(at(0) === 0 && at(60) === 1 && at(219) < .05 && fallen({ ...body, k: 'GroundedRiding', crouch: 0, ramp: null, linkUntil: 0 }) === 0, 'fall');
}
export function the_combo_reads_as_words() {
  const r = makeRules(); let c = r.fresh(); const ev = [{ k: 'trick', trick: 'kickflip', stance: 'switch' }, { k: 'spin', quarters: -4 }, { k: 'hold', trick: 'fifty', stance: 'regular', on: 'r1' }] as C.NewEvent[];
  ev.forEach((e, i) => { c = r.add(c, { ...e, seq: c.next, tick: i * 10 } as C.TrickEvent); }); const t = comboText(c, r); ok(t === 'Switch 360 Kickflip + 50-50', t); ok(comboText(c, r, 1) === '… 50-50', comboText(c, r, 1));
}
export function the_board_is_kept_away_only_with_a_reason() {
  const none = { carrying: false, aboard: false, royale: false, creative: false, past: false }; ok(noBoard(none) === null, 'free'); for (const k of Object.keys(none)) ok((noBoard({ ...none, [k]: true }) ?? '').length > 10, k);
}
export function touch_shows_the_new_buttons_only_with_the_new_board() {
  ok(JSON.stringify(buttons({ mode: 'vehicle', kind: 'board', skate: true })) === JSON.stringify(touchButtons()), 'new'); ok(buttons({ mode: 'vehicle', kind: 'board' }).use === 'Trick', 'old'); ok(!('sense' in buttons({ mode: 'vehicle', kind: 'bike', skate: true })), 'bike');
}
/** Presses by step, as an InputFrame each. */
function ride(o: { to?: number; press?: Record<number, C.SkateButton>; free?: Record<number, C.SkateButton>; lose?: number; y?: number }) {
  const b = park(), S = new MeshSpace(b.solids); S.put('lab', b.set); const r = makeRider(S, makeRules(), { stats: C.newStats(), access: C.newAccess(), goofy: false }), ev: C.TrickEvent[] = []; r.place(START.pos, 0); let down = 0;
  for (let t = 0; t < (o.to ?? 200); t++) { let hit = 0, up = 0; const p = o.press?.[t], f = o.free?.[t]; if (p) { hit = C.bit(p); down |= hit; } if (f) { up = C.bit(f); down &= ~up; } if (t === o.lose) down = 0; ev.push(...r.step({ ...C.idle(t), y: o.y ?? 0, way: o.y ? 'u' : '', down, hit, up })); } return ev.flatMap(e => 'trick' in e ? [e.trick] : []);
}
export function opening_a_window_does_not_pop_the_board() {
  ok(ride({ press: { 10: 'pop' }, free: { 60: 'pop' } }).includes('ollie'), 'an ollie works'); const t = ride({ press: { 10: 'pop' }, lose: 60 }); ok(!t.length, `popped: ${t}`);
}
export function pushing_forward_still_gives_an_ollie() {
  const t = ride({ y: 1, press: { 60: 'pop' }, free: { 90: 'pop' } }); ok(t[0] === 'ollie', `${t}`); const n = ride({ press: { 5: 'low', 60: 'pop' }, free: { 90: 'pop' } }); ok(n[0] === 'nollie', `${n}`);
}
