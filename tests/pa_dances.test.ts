// The moves of our own: every button of the wheel has one, they loop without a jump, and the feet stay on the ground.
import { EMOTES } from '../src/npc/emotes';
import { CLIPS } from '../src/net/proto';
import { MOVES, STEPS, ownMoves } from '../src/pa/dances';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
export function everyButtonHasAMove() {
  const names = new Set<string>(); for (const e of ownMoves(EMOTES)) { ok(!!MOVES[e.clip], `${e.n} still has the original's name`); ok(CLIPS.includes(e.clip), `${e.clip} would not be seen by other players`); ok(!names.has(e.n), `two buttons say ${e.n}`); names.add(e.n); if (/^(Dance_[^L]|Dance_Lasso|Emote_)/.test(e.clip)) ok(STEPS.some(s => s[0] === e.clip), `nothing is drawn for ${e.clip}`); } return [...names].join(', ');
}
export function movesLoopOnTheGround() {
  for (const [name, , f] of STEPS) {
    const flat = (o: unknown): number[] => typeof o === 'number' ? [o] : Object.values(o as object).flatMap(flat), a = flat(f(0)), b = flat(f(.99999)); a.forEach((v, i) => ok(Math.abs(v - b[i]) < .02, `${name} jumps where it starts again: ${v} and ${b[i]}`));
    let high = 0; for (let i = 0; i < 200; i++) { const s = f(i / 200), low = Math.min(s.lf.p[1], s.rf.p[1]); ok(flat(s).every(Number.isFinite), `${name} is broken at ${i / 200}`); ok(low >= .07, `${name}: a foot under the ground`); high = Math.max(high, low); if (name !== 'Crack_Up') for (const h of [s.lh, s.rh]) ok(Math.hypot(h.p[0] - s.pel[0], h.p[1] - 1.38, h.p[2]) < .75, `${name}: an arm cannot reach that far`); } ok(high < .14, `${name}: both feet ${high} m off the ground`);
  }
}
