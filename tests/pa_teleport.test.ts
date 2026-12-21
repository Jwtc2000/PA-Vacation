// Teleporting from the map (src/regions/teleport.ts): where it lands and when it is offered.
import { G } from '../src/core/ctx';
import { canTeleport, nearest } from '../src/regions/teleport';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

/** A pin with room to stand is where you land; one inside a building puts you just outside its nearest wall. */
export function landsOnThePinOrJustOutside() {
  const at = nearest(10, 20, () => true)!; ok(at[0] === 10 && at[1] === 20, `moved a clear pin to ${at}`);
  const block = (x: number, z: number) => Math.abs(x) > 30 || Math.abs(z) > 10, p = nearest(0, 4, block)!; ok(block(p[0], p[1]) && Math.hypot(p[0], p[1] - 4) < 8, `landed at ${p}`);
}
/** With nowhere to stand in reach it says so instead of picking a bad spot. */
export function givesUpWhenNothingIsClear() { ok(nearest(0, 0, () => false, 12) === null, 'found a spot where there is none'); }
/** Only alone, and only when nothing else is moving the player. */
export function onlyAloneAndNotBusy() {
  const was = { ...G }, set = (o: object) => Object.assign(G, { net: { on: false }, game: { scene: false }, player: { mode: 'foot' }, race: { s: { phase: 'idle' } }, trials: {}, foot: undefined, titan: undefined, royale: undefined, mission: undefined }, o);
  try {
    set({}); ok(canTeleport(), 'not offered alone'); set({ player: { mode: 'vehicle' } }); ok(canTeleport(), 'not offered on wheels');
    for (const [n, o] of Object.entries({ online: { net: { on: true } }, 'in a scene': { game: { scene: true } }, 'on a bus': { player: { mode: 'busy' } }, 'in a race': { race: { s: { phase: 'run' } } }, 'in a time trial': { trials: { run: {} } }, 'in a mission': { mission: { mine: {} } } })) { set(o); ok(!canTeleport(), `offered ${n}`); }
  } finally { for (const k of Object.keys(G)) delete (G as unknown as Record<string, unknown>)[k]; Object.assign(G, was); }
}
