// Port Angeles's places to visit (src/regions/pa/places.ts): where the postcards float, and collecting them.
import { SIGHTS, REACH, BONUS, places, nearest } from '../src/regions/pa/places';
import { REACH as PLAY } from '../src/regions/pa/reach';
import { ground, LAKE, mapped, street, wall, within } from './pa_ground';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

/** Every card is on dry, open ground inside the playable area, and no two are close enough to collect at once. */
export function everyPostcardCanBeReached() {
  ok(new Set(SIGHTS.map(s => s.id)).size === SIGHTS.length, 'two places share an id');
  for (const s of SIGHTS) {
    ok(within(s.x, s.z, PLAY.pa.flat()), `${s.n} is outside the map`);
    if (mapped(s.x, s.z)) { ok(ground(s.x, s.z) > LAKE + .3, `${s.n} is in the water`); ok(wall(s.x, s.z) > 1.5, `${s.n} is ${wall(s.x, s.z).toFixed(1)} m from a wall`); ok(street(s.x, s.z) > -.5, `${s.n} floats in the street`); }
    for (const q of SIGHTS) ok(q === s || Math.hypot(q.x - s.x, q.z - s.z) > REACH * 4, `${s.n} is right beside ${q.n}`);
  }
}
/** Walking into a card collects it once, pays once and is saved; the last one pays the bonus; the map shows what is done. */
export async function collectingPostcards() {
  const [{ G }, THREE] = await Promise.all([import('../src/core/ctx'), import('three')]), g = G as unknown as Record<string, unknown>, keys = ['player', 's', 'econ', 'ui', 'world', 'game', 'scene', 'snd', 't'], was = keys.map(k => g[k]), gd = globalThis as unknown as { document?: unknown }, doc = gd.document;
  const s = { found: [] as string[], waypoint: null as null | { x: number; z: number; n: string } }, me = { p: new THREE.Vector3() }, said: string[] = []; let xp = 0, money = 0, saved = 0;
  const pen = new Proxy({}, { get: () => () => undefined, set: () => true }); gd.document = { createElement: () => ({ getContext: () => pen }) };
  Object.assign(g, {
    player: me, s, t: 0, scene: new THREE.Scene(), snd: { ui() {} }, world: { T: { at: () => 0 }, meta: { places: [{ n: 'Hollywood Beach', x: 134, z: -158 }] } }, ui: { banner: (t: string) => said.push(t) },
    game: { scene: false, reroute() {}, save: async () => { saved++; } }, econ: { reward: () => { xp += 25; return { xp: 25 }; }, money: (n: number) => { money += n; } },
  });
  try {
    const go = (x: number, z: number) => { me.p.set(x, 0, z); for (let i = 0; i < 8; i++) places.update(.1); };
    go(134, -130); ok(!s.found.length && nearest()[0].id === 'beach', `found from 28 m: ${s.found}`);
    s.waypoint = { x: 134, z: -158, n: 'Hollywood Beach' }; go(136, -158); ok(s.found.includes('s:beach') && s.found.includes('p:Hollywood Beach') && !s.waypoint && xp === 25 && saved === 1, `beach: ${s.found}, ${xp} XP`);
    go(134, -158); ok(xp === 25 && places.marks().filter(m => m.done).length === 1, 'paid twice for one card');
    for (const q of SIGHTS) go(q.x, q.z);
    ok(s.found.filter(f => f.startsWith('s:')).length === SIGHTS.length && money === BONUS && said.at(-1) === 'Every postcard', `${s.found.length} found, $${money}`);
  } finally { keys.forEach((k, i) => { g[k] = was[i]; }); gd.document = doc; }
}
