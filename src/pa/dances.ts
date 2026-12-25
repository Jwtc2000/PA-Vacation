/** The gestures and dances of our own, in place of the original's (src/npc/emotes.ts, src/undead/dances.ts, which only the campus builds). Each is a pose over time, baked into a clip once.
 *  The clips keep the original's names, because they are what players' games send each other (src/net/proto.ts); what the menu calls them is in MOVES. */
import * as THREE from 'three';
import { addClip, clip } from '../npc/chars';
import { solve, type Bones, type Spec, type V3 } from '../hero/poses';

const { sin, cos, PI, abs, max, min, floor } = Math, TAU = PI * 2;
type Hand = Spec['lh']; type Foot = Spec['lf'];
const ease = (x: number) => { const t = min(1, max(0, x)); return t * t * (3 - 2 * t); }, flip = (h: Hand): Hand => { const m = (v: V3): V3 => [-v[0], v[1], v[2]]; return { p: m(h.p), e: m(h.e), d: m(h.d), n: m(h.n), c: h.c }; };
const mix = <T>(a: T, b: T, k: number): T => { if (typeof a === 'number') return (a + ((b as number) - a) * k) as T; if (Array.isArray(a)) return a.map((e, i) => mix(e, (b as unknown[])[i], k)) as T; const o: Record<string, unknown> = {}; for (const n in a) o[n] = mix(a[n], b[n], k); return o as T; };
/** An ankle: how far to the side, ahead and off the floor. turn points the toes outward. A lifted foot hangs from the heel. */
const foot = (s: 1 | -1, x: number, z: number, up = 0, turn = .25): Foot => { const t = min(1, up * 4) * .7; return { p: [x, .075 + up, z], k: [s * (turn + .05), 0, 1], f: [s * turn, -sin(t), cos(t)], u: [0, cos(t), sin(t)] }; };
const zero: V3 = [0, 0, 0], body = (o: Partial<Spec> & Pick<Spec, 'pel' | 'lf' | 'rf' | 'lh' | 'rh'>): Spec => ({ pr: zero, s1: [.02, 0, 0], s2: [.02, 0, 0], s3: zero, nk: zero, hd: zero, cl: 0, cr: 0, ...o });
const HIP: Hand = { p: [.245, 1.0, .035], e: [1, .05, -.45], d: [-.75, -.35, .45], n: [-.3, -.45, -.8], c: .8 };

/** Hornpipe: arms folded high, a hop on every beat, one heel out in front and then the other. */
const hornpipe = (t: number): Spec => {
  const b = t * 8, n = floor(b), q = b - n, s = n % 2 ? -1 : 1, hop = sin(q * PI), out = (h: 1 | -1): Foot => { const by = foot(h, h * .09, -.03, h === s ? 0 : .05 * hop); return h === s ? mix(by, { p: [h * .14, .15, .36], k: [h * .35, 0, 1], f: [h * .2, .6, 1], u: [0, 1, -.6] }, hop) : by; };
  const arm: Hand = { p: [-.08, 1.24, .29], e: [1, .1, .15], d: [-1, .02, -.1], n: [0, -1, 0], c: .1 };
  return body({ pel: [-s * .03 * hop, .885 + .05 * hop, -.02], pr: [-.03, s * .12 * hop, 0], s3: [-.05, -s * .08 * hop, 0], hd: [.03 - .06 * hop, s * .14 * hop, s * .05 * hop], lf: out(1), rf: out(-1), lh: arm, rh: { ...flip(arm), p: [.08, 1.295, .3] } });
};
/** Kelp: feet planted, both arms up, and a slow current that bends the body from the hips to the fingertips. */
const kelp = (t: number): Spec => {
  const w = (lag: number) => sin(t * TAU - lag), a = w(.3), b = w(1), c = w(1.8), arm = (s: 1 | -1, h: number): Hand => ({ p: [s * .17 + c * .3, 1.86 - abs(c) * .09 + s * c * .05, .1 + cos(t * TAU + s) * .06], e: [s, .1, -.35], d: [w(2.6) * .9, .9, .15 * h], n: [-w(2) * .4, .1, 1], c: .05 });
  return body({ pel: [a * .07, .89, -.01], pr: [0, a * .08, -a * .05], s1: [0, 0, -a * .08], s2: [-.02, b * .1, -b * .13], s3: [-.05, b * .12, -c * .12], nk: [-.08, 0, -c * .08], hd: [-.06, b * .15, -c * .1], cl: .35, cr: .35, lf: foot(1, .17, .02, 0, .35), rf: foot(-1, -.17, .02, 0, .35), lh: arm(1, 1), rh: arm(-1, -1) });
};
/** Crab: low, elbows out, claws up and snapping, four quick steps to one side and four back. */
const crab = (t: number): Spec => {
  const b = t * 8, d = b < 4 ? 1 : -1, lean = min(1, max(-1, sin(b * PI / 4) * 3)), q = b % 4, travel = (d > 0 ? -.3 + .6 * (q / 4) : .3 - .6 * (q / 4)), st = (o: number) => { const k = (q * 1 + o) % 1; return max(0, sin(k * TAU)) * .07; }, reach = (o: number) => .06 * sin((q + o) * TAU), snap = .5 + .5 * cos(b * TAU);
  const claw = (s: 1 | -1): Hand => ({ p: [travel + s * .47, 1.33 + .05 * sin(b * PI + s), .2], e: [s, -.75, -.1], d: [-s * .25, 1, .15], n: [-s, 0, .35], c: .08 + .75 * snap });
  return body({ pel: [travel, .66 + .025 * cos(b * TAU), -.1], pr: [.22, 0, lean * -.05], s1: [.08, 0, 0], s2: [0, 0, lean * .06], s3: [-.12, lean * .1, 0], nk: [-.12, lean * .2, 0], hd: [-.08, lean * .25, 0], cl: .15, cr: .15, lf: foot(1, travel + .34 + reach(0) * d, .02, st(0), .8), rf: foot(-1, travel - .34 + reach(.5) * d, .02, st(.5), .8), lh: claw(1), rh: claw(-1) });
};
/** Gull: bent forward, wings beating, the head pecking on the beat, and a long glide to finish. */
const gull = (t: number): Spec => {
  const b = t * 8, glide = ease((b - 5) / .6) * (1 - ease((b - 7.3) / .7)), f = sin(b * TAU) * (1 - glide), tip = sin((b - .18) * TAU) * (1 - glide), bank = sin((b - 5) * PI / 1.5) * glide * .22, peck = max(0, sin(b * TAU + .6)) * (1 - glide), y = .84 + f * -.03;
  const wing = (s: 1 | -1): Hand => ({ p: [s * (.6 - abs(f) * .06), 1.3 + f * .22 + glide * .06 + s * bank, .02 + glide * -.04], e: [s * .15, .35, -1], d: [s, tip * .8 - .1 + s * bank, -.35], n: [0, -1, -.1], c: 0 });
  return body({ pel: [bank * .15, y, -.09], pr: [.3, 0, bank * .4], s1: [.1, 0, 0], s2: [.05, 0, bank * .3], s3: [-.04, 0, 0], nk: [-.25 + peck * .22, 0, 0], hd: [-.2 + peck * .3, sin(b * PI / 2) * .3 * (1 - glide), 0], cl: f * .12, cr: f * .12, lf: foot(1, .1, .03, max(0, sin(b * PI)) * .1 * (1 - glide), .3), rf: foot(-1, -.1, .03, max(0, -sin(b * PI)) * .1 * (1 - glide) + glide * .22, .3), lh: wing(1), rh: wing(-1) });
};
/** Log rolling: quick feet on a log that will not hold still, arms out, one big wobble and a save. */
const logroll = (t: number): Spec => {
  const b = t * 8, wob = ease((b - 4.6) / .5) * (1 - ease((b - 7) / .9)), a = b * TAU, tilt = sin((b - 4.6) * PI * 1.25) * wob, run = 1 - wob * .5, leg = (s: 1 | -1): Foot => { const p = a + (s > 0 ? 0 : PI); return foot(s, s * .1, cos(p) * .1 * run, max(0, sin(p)) * .15 * run, .3); };
  const arm = (s: 1 | -1): Hand => ({ p: [s * .56 + tilt * .08, 1.26 + s * tilt * .32 + sin(a / 2 + s) * .05, .1 - wob * .1 * s], e: [s * .1, -.5, -.9], d: [s, .15 + s * tilt * .8, .15], n: [0, -1, .1], c: .1 });
  return body({ pel: [tilt * .06, .86 + .02 * cos(a * 2), -.04 + wob * .03], pr: [.08, 0, -tilt * .14], s1: [.06, 0, tilt * .1], s2: [.05, 0, tilt * .16], s3: [.02 - wob * .2, tilt * .1, tilt * .1], nk: [.12, 0, 0], hd: [.18 - wob * .25, 0, -tilt * .22], lf: leg(1), rf: leg(-1), lh: arm(1), rh: arm(-1) });
};
/** Haul the line: hand over hand on a rope, leaning back into each pull. */
const haul = (t: number): Spec => {
  const b = t * 4, n = floor(b), q = b - n, s = n % 2 ? -1 : 1, k = ease(q / .75), pull = sin(min(1, q / .8) * PI), at = (z: number, up: number, h: 1 | -1): Hand => ({ p: [h * .05, 1.02 + up, z], e: [h * .75, -.45, -.8], d: [-h * .45, .1, .9], n: [-h * .85, -.35, .2], c: 1 }), near = .13, far = .5;
  const hand = (h: 1 | -1) => h === s ? at(far + (near - far) * k, .06 - .1 * k, h) : at(near + (far - near) * k, -.04 + .1 * k + pull * .09, h), twist = (k * 2 - 1) * s * .22;
  return body({ pel: [0, .83 - pull * .03, -.1 - pull * .05], pr: [-.06 - pull * .06, twist * .4, 0], s1: [-.03 - pull * .05, twist * .3, 0], s2: [.04, twist * .5, 0], s3: [.1 - pull * .1, twist * .7, 0], nk: [.04, -twist * .7, 0], hd: [.04 + pull * .08, -twist * .6, 0], lf: foot(1, .17, .26, 0, .15), rf: foot(-1, -.17, -.24, 0, .7), lh: hand(1), rh: hand(-1) });
};
/** Slow boat: an easy rock from foot to foot, with a click of the fingers at each side. */
const slowBoat = (t: number): Spec => {
  const w = sin(t * TAU * 2), v = sin(t * TAU * 2 - .5), up = abs(w), arm = (s: 1 | -1): Hand => { const on = max(0, s * v); return { p: [s * .3 + v * .06, 1.02 + on * .2, .2 + on * .08], e: [s * .7, -.6, -.7], d: [s * .1, .3 + on * .6, .8], n: [-s, .1, .2], c: .45 + .4 * on }; };
  return body({ pel: [w * .1, .885 - up * .012, -.01], pr: [0, w * .1, w * .05], s1: [.01, 0, -w * .05], s2: [.01, w * -.06, -v * .05], s3: [-.03, w * -.08, -v * .04], nk: [.02, 0, v * .06], hd: [.03 + up * .05, w * .12, v * .08], cl: max(0, v) * .1, cr: max(0, -v) * .1, lf: foot(1, .19, .03, max(0, -w - .35) * .06, .35), rf: foot(-1, -.19, .03, max(0, w - .35) * .06, .35), lh: arm(1), rh: arm(-1) });
};
/** Someone in the band with a guitar that is not there to see. */
const strum = (t: number): Spec => {
  const b = t * 8, w = sin(b * PI / 2), s = sin(b * TAU);
  return body({ pel: [w * .03, .89 - .012 * cos(b * TAU), -.01], pr: [.02, -.12, w * .02], s2: [.04, -.05, 0], s3: [.04, 0, 0], nk: [.1, .15, 0], hd: [.1 + .07 * cos(b * TAU), .2, w * .05], lf: foot(1, .2, .1, 0, .3), rf: foot(-1, -.15, -.04, max(0, cos(b * PI)) * .03, .5), lh: { p: [.43, 1.2 + w * .02, .28], e: [.5, -1, -.2], d: [-.4, .8, .4], n: [-.5, .2, -.8], c: .65 }, rh: { p: [-.1, 1.02 + s * .06, .23], e: [-1, -.2, -.3], d: [.85, -.45, .1], n: [-.1, .1, -1], c: .5 } });
};

/** Ahoy: one arm straight up, sweeping wide, weight on the other foot. */
const ahoy = (t: number): Spec => { const a = sin(t * TAU); return body({ pel: [.035, .9, 0], pr: [0, 0, .04], s2: [0, 0, .03 + a * .02], s3: [-.05, -.06, .03], nk: [-.04, 0, 0], hd: [-.05, .05, -.06 + a * .04], cr: .4, lf: foot(1, .13, 0), rf: foot(-1, -.13, .05), lh: HIP, rh: { p: [-.3 + a * .2, 1.83 - abs(a) * .04, .08], e: [-1, -.1, -.2], d: [a * .55, 1, .05], n: [0, 0, 1], c: 0 } }); };
/** The one that got away: both hands show how big it was, and it grows every time. */
const thisBig = (t: number): Spec => { const n = floor(t * 3), q = t * 3 - n, w = [.13, .3, .56][min(2, n)], was = n ? [.13, .3, .56][n - 1] : .1, end = ease((t - .93) / .07), x = mix(mix(was, w, ease(q / .35)), .1, end) + .01 * sin(q * TAU * 3) * (1 - q), h: Hand = { p: [x, 1.2, .36 - x * .25], e: [.8, -.7, -.3], d: [.05, .25, 1], n: [-1, 0, 0], c: .02 }; const k = ease(q / .35) * (1 - end); return body({ pel: [0, .895 - .015 * k, -.01], s2: [.02, 0, 0], s3: [-.05 * k * w * 3, 0, 0], nk: [.03, 0, 0], hd: [.05 - .1 * k, sin(t * TAU) * .12, .05 * sin(t * PI * 3)], lf: foot(1, .15, .02), rf: foot(-1, -.15, .02), lh: h, rh: flip(h) }); };
/** Lookout: a hand over the eyes, reading the horizon from one side to the other. */
const lookout = (t: number): Spec => { const a = sin(t * TAU), y = a * .38; return body({ pel: [-.02, .9, .01], pr: [0, y * .2, 0], s1: [.02, y * .15, 0], s2: [.02, y * .2, 0], s3: [.03, y * .25, 0], nk: [.05, y * .35, 0], hd: [.02, y * .4, 0], lf: { ...foot(1, .16, .12), k: [.2, 0, 1] }, rf: foot(-1, -.12, -.06, 0, .5), lh: HIP, rh: { p: [-.17 + y * .15, 1.66, .17 - abs(y) * .03], e: [-1, -.25, .15], d: [.95, .12, .1], n: [.05, -.9, -.45], c: .02 } }); };
/** Heron: still on one leg, elbows tucked like folded wings, and now and then a small shift. */
const heron = (t: number): Spec => { const a = sin(t * TAU), wing: Hand = { p: [.2, 1.17, .05], e: [.9, -.2, -.8], d: [-.45, -.75, .3], n: [-.4, -.3, -.8], c: .1 }; return body({ pel: [-.075, .905, 0], pr: [0, 0, -.03 + a * .01], s1: [0, 0, .03], s2: [-.03, 0, .01], s3: [-.05, 0, -a * .015], nk: [-.05, a * .1, 0], hd: [.02, a * .3, 0], cl: .1, cr: .1, lf: { p: [.0, .46, .1], k: [.75, 0, .8], f: [-.45, -.75, .3], u: [.3, .3, .9] }, rf: foot(-1, -.085, .01, 0, .1), lh: wing, rh: flip(wing) }); };

/** Laughing too hard to stand: folded over with a hand on a knee, then up for air, then down again. For the end of Strait Face (strait/strait.ts). */
const crackUp = (t: number): Spec => {
  const d = .62 + .38 * cos(t * TAU), h = sin(t * TAU * 9) * (.5 + .5 * d), slap = max(0, sin(t * TAU * 3)) * d; const knee = (s: 1 | -1, up: number): Hand => ({ p: [s * .17, .62 + (1 - d) * .4 + up * .16, .27 + up * .05], e: [s, .2, -.4], d: [-s * .2, -.5, .8], n: [0, -1, -.4], c: .15 });
  return body({ pel: [0, .83 + (1 - d) * .05, -.13 * d - .02], pr: [.42 * d, 0, 0], s1: [.24 * d + h * .012, 0, 0], s2: [.22 * d - .06 * (1 - d) + h * .02, .03 * h, 0], s3: [.16 * d - .16 * (1 - d) + h * .02, 0, .02 * h], nk: [-.14 * d - .2 * (1 - d), 0, 0], hd: [-.1 * d - .3 * (1 - d) + h * .03, .12 * sin(t * TAU), .05 * h], cl: .05 * h, cr: .05 * h, lf: foot(1, .17, .06, 0, .35), rf: foot(-1, -.17, -.02, 0, .35), lh: { ...knee(1, 0) }, rh: mix(knee(-1, slap), { p: [-.07, 1.12, .2], e: [-1, -.3, .1], d: [.9, .1, .1], n: [0, 0, -1], c: .2 }, 1 - ease(d * 1.6 - .3)) });
};
/** Clip, seconds, pose at 0 to 1 of the way through. The end meets the start. */
export const STEPS: [string, number, (t: number) => Spec][] = [['Dance_Roll', 4, hornpipe], ['Dance_Wave', 5, kelp], ['Dance_Shuffle', 4, crab], ['Dance_Robot', 5, gull], ['Dance_Kick', 4, logroll], ['Dance_Lasso', 4, haul], ['Dance_Sway', 4.8, slowBoat], ['Dance_DJ', 4, strum], ['Crack_Up', 3.2, crackUp],
  ['Emote_Wave', 1.1, ahoy], ['Emote_Hype', 3.2, thisBig], ['Emote_Arms', 7, lookout], ['Emote_T', 6, heron]];
/** How the menu shows them: the name, how long it lasts (0 until the player moves), and an icon drawn on a 24 by 24 grid. */
export const MOVES: Record<string, { n: string; t: number; i: string }> = {
  Emote_Wave: { n: 'Ahoy', t: 2.4, i: 'M11 9a2 2 0 1 0 0-.1M11 12v5l-2 5M11 17l2.500 5M11 13 16 9l1-6M11 13 7.500 15l1.500 2.500M20 4.500q1 2 0 4' },
  Dance_Loop: { n: 'Groove', t: 0, i: 'M9 18a2.500 2 0 1 1-2.500-2 2.500 2 0 0 1 2.500 2V5l10-2v12.500M19 15.500a2.500 2 0 1 1-2.500-2 2.500 2 0 0 1 2.500 2' },
  Emote_Hype: { n: 'This big', t: 3.2, i: 'M3 5v14M21 5v14M6.500 12c3-4 7-4 9.500 0-2.500 4-6.500 4-9.500 0M16 12l2.500-2.500v5zM9 11.500h.1' },
  Yes: { n: 'Aye', t: 2.4, i: 'M4 13l5 5L20 6' }, Idle_No_Loop: { n: 'Nope', t: 2.4, i: 'M12 3a9 9 0 1 0 .1 0M6 6l12 12' },
  Emote_Arms: { n: 'Lookout', t: 0, i: 'M2.500 13q9.500-9 19 0-9.500 9-19 0M12 10.500a2.500 2.500 0 1 0 .1 0M5 5h14' },
  Emote_T: { n: 'Heron', t: 0, i: 'M4 6l5-1.500a2 2 0 0 1 3 2c0 3-3 4-1 6 3 2 7 0 10 2-3 3-8 4-11 1M13 17v5M13 22h3' },
  Dance_Roll: { n: 'Hornpipe', t: 0, i: 'M12 7a2 2 0 1 0 .1 0M12 10v2M12 14v8M6 13h12M12 5V3M7 18q5 5 10 0M7 18l-1 2M17 18l1 2' },
  Dance_Wave: { n: 'Kelp', t: 0, i: 'M8 22c-4-5 4-7 0-12-2-3 0-5 1-7M15 22c4-5-4-7 0-12 2-3 0-5-1-7M8 14 4 12M9 8l3-1M16 14l4-2' },
  Dance_Shuffle: { n: 'Crab', t: 0, i: 'M6 15a6 4 0 0 1 12 0 6 4 0 0 1-12 0M7 12 4 9V5l2.500 2L8 4.500M17 12l3-3V5l-2.500 2L16 4.500M6.500 17 3 19M17.500 17l3.500 2M9 18.500 7 21.500M15 18.500l2 3' },
  Dance_Robot: { n: 'Gull', t: 0, i: 'M2 9c4-4 8-3 10 3 2-6 6-7 10-3M12 12v3M9 19l3-4 3 4' },
  Dance_Kick: { n: 'Log roll', t: 0, i: 'M12 4.500a1.800 1.800 0 1 0 0-.1M12 7v5l-2.500 3.500M12 12l2.500 3.500M6 8l6 1 6-2M4 17.500h16a2 2 0 0 1 0 4H4a2 2 0 0 1 0-4M4 19.500h2' },
  Dance_Lasso: { n: 'Haul the line', t: 0, i: 'M7 5.500a1.800 1.800 0 1 0 0-.1M7 9l-1.500 6L9 17v5M5.500 15 3 21M7 10l5 2 4-1M12 12l9-3M13.500 14q1 4 5 4t3-3' },
  Dance_Sway: { n: 'Slow boat', t: 0, i: 'M3 14h18l-3 5H6zM12 14V3l6 8h-6M2 22q2.500-2 5 0t5 0 5 0 5 0' },
};
/** The menu's list with our names and icons in it. */
export const ownMoves = <T extends { n: string; clip: string; t: number; i: string }>(L: T[]): T[] => L.map(e => ({ ...e, ...MOVES[e.clip] }));
/** Bakes the clips once, for every character in the game. */
export function makeOwnMoves(bones: Bones) {
  if (clip('Dance_Roll')) return;
  for (const [name, D, f] of STEPS) {
    const N = Math.round(D * 16), t = Array.from({ length: N + 1 }, (_, i) => i / N * D), S = t.map((_, i) => solve(bones, f(i % N / N)));
    const tr: THREE.KeyframeTrack[] = Object.keys(S[0].q).map(n => { const o: number[] = []; let p: THREE.Quaternion | null = null; for (const s of S) { const q = s.q[n].clone(); if (p && p.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); p = q; o.push(q.x, q.y, q.z, q.w); } return new THREE.QuaternionKeyframeTrack(n + '.quaternion', t, o); });
    addClip(new THREE.AnimationClip(name, D, [...tr, new THREE.VectorKeyframeTrack('pelvis.position', t, S.flatMap(s => s.pel.toArray()))]));
  }
}
