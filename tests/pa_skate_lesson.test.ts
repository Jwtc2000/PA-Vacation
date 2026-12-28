// The skating lesson (src/regions/pa/skate): every task can be done in the park itself on the real rider, waits until it is, and names the player's own controls.
import * as C from '../src/skate/contracts';
import { makeRider } from '../src/skate/core';
import { Builder, MeshSpace } from '../src/skate/space';
import { makeRules } from '../server/skate/score.js';
import { ERICKSON, SPOTS } from '../src/regions/pa/skate';
import { AT, DONE, OFF, lesson } from '../src/regions/pa/skate/lesson';
import { Coach, STEPS } from '../src/regions/pa/skate/steps';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const E = ERICKSON, here = new Builder('', E.x, E.y, E.z, E.yaw);
type Do = (t: number, s: C.SkaterState, b: C.Balance | null) => { x?: number; y?: number; down?: C.SkateButton[] };
/** Rides from a place in the park, facing yaw as the park sees it, until the step is done or time is up. Returns seconds, or null. */
function ride(id: string, at: [number, number, number], yaw: number, f: Do, sec = 12, access: Partial<C.AccessibilityConfig> = {}) {
  const b = SPOTS[0].make(), S = new MeshSpace(b.solids); S.put('park', b.set); const r = makeRider(S, makeRules(), { stats: C.newStats(), access: { ...C.newAccess(), ...access }, goofy: false }), c = new Coach(STEPS.findIndex(s => s.id === id)); ok(c.step, id);
  r.place(here.at(...at), yaw + E.yaw); let down = 0; const since: Partial<Record<C.SkateButton, number>> = {};
  for (let t = 0; t < sec * C.HZ; t++) {
    const q = f(t, r.state, r.balance), now = (q.down ?? []).reduce((a, k) => a | C.bit(k), 0), hit = now & ~down, up = down & ~now, held: Partial<Record<C.SkateButton, number>> = {}, taps: Partial<Record<C.SkateButton, 1>> = {}; down = now;
    for (const k of C.BUTTONS) { if (hit & C.bit(k)) { since[k] = t; taps[k] = 1; } if ((now | up) & C.bit(k)) held[k] = t - since[k]!; }
    const y = q.y ?? 0, x = q.x ?? 0; for (const e of r.step({ ...C.idle(t), x, y, way: y > .4 ? 'u' : y < -.4 ? 'd' : '', down: now, hit, up, held, taps })) c.hear(e, r.combo); c.see(r.state, r.combo, 1 / C.HZ); if (c.done) return { s: t / C.HZ, c, r };
  } return { s: null, c, r };
}
const between = (t: number, a: number, b: number) => t >= a && t < b, keep = (b: C.Balance | null) => b ? Math.max(-1, Math.min(1, -(b.at * 3 + b.drift))) : 0;
/** Down the middle, from the south end to the north. */
const SOUTH: [number, number, number] = [1, 0, 13], N = Math.PI;

export function every_task_can_be_done_in_the_park() {
  const did: string[] = [], good = (id: string, q: { s: number | null }) => { ok(q.s !== null, `${id} was never done`); did.push(`${id} ${q.s!.toFixed(1)} s`); };
  good('board', ride('board', SOUTH, N, () => ({}))); good('push', ride('push', SOUTH, N, () => ({ y: 1 })));
  good('turn', ride('turn', SOUTH, N, t => ({ y: t < 100 ? 1 : 0, x: t < 90 ? 0 : t < 170 ? -1 : 1 })));
  good('ollie', ride('ollie', SOUTH, N, t => ({ y: 1, down: between(t, 60, 80) ? ['pop'] : [] })));
  good('ramp', ride('ramp', SOUTH, N, () => ({ y: 1 })));
  good('flip', ride('flip', SOUTH, N, t => ({ y: t < 60 ? 1 : 0, down: [...between(t, 60, 95) ? ['pop' as const] : [], ...between(t, 101, 107) ? ['flip' as const] : []] })));
  good('manual', ride('manual', SOUTH, N, (t, _s, b) => ({ y: b ? keep(b) : t < 100 ? 1 : 0, down: between(t, 104, 110) ? ['flat'] : [] })));
  // straight at the rail, from a little to either side: up just before it, and hold the button
  for (const x of [-.4, 0, .4]) { let pop = 0; good('grind', ride('grind', [7.2 + x, 0, 14], N, (t, s, b) => { const [ex, , ez] = here.at(7.2, 0, 5.4); if (!pop && Math.hypot(s.pos[0] - ex, s.pos[2] - ez) < 3.2) pop = t; return { y: b ? 0 : 1, x: keep(b), down: [...pop && t < pop + 25 ? ['pop' as const] : [], ...pop && t > pop + 27 ? ['grind' as const] : []] }; })); }
  let up = 0; good('line', ride('line', SOUTH, N, (t, s, b) => { if (s.k === 'Airborne') up ||= t; return { y: b ? keep(b) : t < 60 ? 1 : 0, down: [...between(t, 64, 70) ? ['flat' as const] : [], ...between(t, 90, 125) ? ['pop' as const] : [], ...up && between(t, up + 5, up + 11) ? ['flip' as const] : []] }; }));
  ok(new Set(did.map(d => d.split(' ')[0])).size === STEPS.length, `only ${did}`); return did.join(', ');
}
/** Doing nothing, or the wrong thing, or falling, leaves the task on the screen. */
export function it_waits_until_the_task_is_done() {
  for (const s of STEPS.slice(1)) ok(ride(s.id, SOUTH, N, () => ({}), 3).s === null, `${s.id} was given away`);
  for (const id of ['flip', 'grind', 'manual', 'line', 'ramp']) ok(ride(id, SOUTH, N, t => ({ y: t < 40 ? 1 : 0, down: between(t, 60, 80) ? ['pop'] : [] }), 2.5).s === null, `an ollie passed for ${id}`);
  ok(ride('turn', SOUTH, N, t => ({ y: t < 100 ? 1 : 0, x: t < 90 ? 0 : -1 }), 3).s === null, 'one way passed for both');
  const w = ride('manual', SOUTH, N, t => ({ y: 1, down: between(t, 104, 110) ? ['flat'] : [] }), 4); ok(w.s === null && w.c.falls > 0, `tipping over passed (${w.s}, ${w.c.falls} falls)`)
}
export function the_arrows_point_at_the_ramp_and_the_rail() {
  const b = SPOTS[0].make(), S = new MeshSpace(b.solids); S.put('park', b.set); const R = AT.rail, near = S.rails([R.x, R.y - 1.05, R.z], .3); ok(near.length === 1, 'no rail under the arrow');
  const h = S.ray([AT.ramp.x, AT.ramp.y, AT.ramp.z], [0, -1, 0], 4); ok(h && h.ramp?.includes('north'), `under the arrow: ${h?.ramp ?? h?.what}`);
}
/** With a made-up game around it: starts on coming near, can be skipped by step or whole, stays away when finished, and says what the player's own keys are. */
export async function it_starts_waits_and_can_be_skipped() {
  const { G } = await import('../src/core/ctx'), g = G as unknown as Record<string, unknown>, keys = ['s', 'player', 'ui', 'game', 'input', 'veh', 'world', 'trials', 'snd', 'scene', 't'], was = keys.map(k => g[k]), gd = globalThis as unknown as { document: unknown }, doc = gd.document;
  const text: string[] = [], el = (): unknown => { const e = { style: {}, className: '', textContent: '', kids: [] as { textContent: string }[], firstChild: { style: {} }, append() { }, addEventListener() { }, replaceChildren(...k: { textContent: string }[]) { text.splice(0, 99, ...k.map(q => q.textContent)); }, getContext: () => new Proxy({}, { get: () => () => { }, set: () => true }) }; return e; };
  gd.document = { createElement: el, getElementById: el }; const s = { stats: {} as Record<string, number> }, me = { p: { x: 0, y: 0, z: 0 }, mode: 'foot' }, L: { label: string; go: () => void }[] = []; let pick = 0; const nu = { now: null as unknown, rider: undefined, quiet: false, watch: undefined };
  Object.assign(g, { t: 0, s, player: me, scene: { add() { } }, trials: {}, world: { T: { at: () => 34 } }, snd: { ui() { } }, input: { mode: 'keys', label: (a: string) => `[${a}]` }, veh: { nu, cur: null }, game: { scene: false, save: async () => undefined }, ui: { toast() { }, banner() { }, choose: async () => pick } });
  const wait = () => new Promise(q => setTimeout(q, 2)), shown = () => text.join(' ');
  try {
    lesson.init(); lesson.update(.1); ok(!lesson.on && !nu.quiet && !lesson.ask(), 'it began far away'); me.p.x = E.x; me.p.z = E.z; lesson.update(.1); ok(lesson.at === 1 && nu.quiet && shown().includes('[ride]'), `first: ${shown()}`);
    nu.now = { k: 'GroundedRiding', vel: [0, 0, 0], tick: 0 }; lesson.update(.1); ok(shown().includes('✓'), 'no tick'); lesson.update(1); ok(lesson.at === 1, 'the tick was not left to be read'); lesson.update(1); lesson.update(.1); ok(lesson.at === 2 && shown().includes('[fwd]'), `second: ${shown()}`);
    for (let i = 0; i < 50; i++) lesson.update(.5); ok(lesson.at === 2, 'it did not wait'); me.p.x += 200; lesson.update(.1); ok(!nu.quiet && !lesson.ask(), 'still there after leaving'); me.p.x -= 200; lesson.update(.1); ok(lesson.at === 2 && nu.quiet, 'gone after coming back');
    pick = 0; ok(lesson.ask(), 'no answer'); await wait(); ok(lesson.at === 2, 'kept going?'); pick = 1; lesson.ask(); await wait(); ok(lesson.at === 3, 'one step was not skipped'); pick = 2; lesson.ask(); await wait(); ok(lesson.at === OFF, 'not skipped'); lesson.update(.1); ok(!lesson.on && !nu.quiet && !lesson.marks().length, 'back after being skipped');
    const [x, , z] = here.at(11.7, 0, 10.5); me.p.x = x; me.p.z = z; lesson.prompts(L as never); ok(L.length === 1, 'no way to take it again'); L[0].go(); ok(lesson.at === 1, 'did not start again'); lesson.update(.1); pick = 1; for (let i = 0; i < STEPS.length; i++) { lesson.ask(); await wait(); lesson.update(.1); } ok(s.stats.skatelesson === DONE, `the end: ${s.stats.skatelesson}`);
  } finally { keys.forEach((k, i) => { g[k] = was[i]; }); gd.document = doc; }
}
export function every_line_names_the_controls() {
  const n = { b: (b: string) => `<${b}>`, on: '<f>', fwd: '<w>', back: '<s>', steer: '<a> and <d>', tip: '<w> and <s>' }; for (const s of STEPS) { const t = s.how(n) + (s.more?.(n) ?? ''); ok(s.id === 'ramp' || /<\w+>/.test(s.how(n)), `${s.id}: ${s.how(n)}`); ok(s.how(n).length < 150 && !/undefined/.test(t), `${s.id} is long or broken: ${t}`); }
}
