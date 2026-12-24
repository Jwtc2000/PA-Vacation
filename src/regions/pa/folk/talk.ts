/** Talking to one of the locals: they know whether you have met, when that was, what you answered to their question, and what you have been up to in town. */
import { G } from '../../../core/ctx';
import { usd } from '../../../game/econ';
import { byId, CAST, type Local, type Stop } from './cast';
import { placeName, plan, spotOf } from './day';
import { NEWS, add, answer, answered, hear, heard, last, level, met, recall, recalled, spoke, thank, thanked } from './know';
import { locals } from './locals';

const pick = <T,>(L: readonly T[]) => L[Math.floor(Math.random() * L.length)], fill = (t: string) => t.replaceAll('{me}', G.s.name), first = (p: Local) => p.n.split(' ')[0];
/** XP for the first talk of a day, and what a friend gives, once. */
export const XP = 10, GIFT = 60;
/** Called out in passing. */
export const greet = (p: Local) => pick([`Hey, ${G.s.name}!`, `${G.s.name}!`, level(p) > 2 ? `There’s my friend ${G.s.name}!` : `Hello again, ${G.s.name}.`]);
/** The hour as people say it. */
export const clock = (h: number) => { const m = Math.round((h % 24) * 60), H = Math.floor(m / 60) % 24; return `${H % 12 || 12}${m % 60 ? ':' + String(m % 60).padStart(2, '0') : ''} ${H < 12 ? 'AM' : 'PM'}`; };

/** Where somebody is now, in words, and the spot to mark on the map if they can be found there. */
export function whereabouts(p: Local): { t: string; at: { x: number; z: number } | null } {
  const st = locals.at(p), s = st.s, at = locals.where(p, st); if (!st.gone && st.way) return { t: s[1] === 'home' ? 'Walking home' : `On the way to ${placeName(p, s)}`, at: s[1] === 'home' ? at : { x: spotOf(p, s)[0], z: spotOf(p, s)[1] } };
  if (!st.gone) return { t: `At ${placeName(p, s)}, ${s[4]}`, at }; const n = next(p), back = n ? `. Out again at ${clock(n[0])}, at ${placeName(p, n)}` : ''; return { t: (s[1] === 'home' || s[1] === 'away' ? s[4][0].toUpperCase() + s[4].slice(1) : `Inside ${placeName(p, s)}, ${s[4]}`) + back, at: null };
}
/** The next time today or tomorrow that they are out where they can be met. */
function next(p: Local): Stop | undefined { const h = G.s.hour, out = (s: Stop) => s[3] !== 'in'; return plan(p, G.s.day).find(s => s[0] > h && out(s)) ?? plan(p, G.s.day + 1).find(out); }

/** The first words: what they remember of you comes before anything else. */
export function opening(p: Local, day: number): string[] {
  if (!met(p)) return [...p.hi.map(t => 'them|' + t), 'me|{me}. I’m new around here.', 'them|{me}. Right. I’ll remember that.'];
  const gone = day - last(p); if (gone <= 0) return ['them|' + pick(['Back already? Go on, then.', 'You again! I haven’t had time to do anything interesting.', 'Hello again. Still me.'])];
  const L = ['them|' + (gone > 9 ? `{me}! It’s been ${gone} days. I thought you’d taken the ferry.` : gone > 2 ? pick([`{me}! Haven’t seen you in ${gone} days. I counted.`, ...p.hey]) : pick(p.hey))];
  if (answer(p) && !recalled(p)) L.push('them|' + p.b[answer(p) - 1]); else { const i = NEWS.findIndex((n, k) => !heard(p, k) && n.is()); if (i >= 0) L.push('them|' + NEWS[i].t); } return L;
}
/** Files away what was just said. */
function remember(p: Local, day: number) {
  const fresh = last(p) !== day; if (met(p) && fresh) { if (answer(p) && !recalled(p)) recall(p); else { const i = NEWS.findIndex((n, k) => !heard(p, k) && n.is()); if (i >= 0) hear(p, i); } }
  if (fresh) { const was = level(p); add(p); spoke(p, day); G.econ.xp(XP, 'folk:' + p.id); told(p, was); }
}
function told(p: Local, was: number) { const l = level(p); if (l !== was && l === 1) { const n = CAST.filter(met).length; G.ui.toast(`${p.job}. ${n} of ${CAST.length} locals met.`, 'note', `You met ${p.n}`); } else if (l !== was) G.ui.toast(l > 2 ? `${first(p)} counts you as a friend now.` : `${first(p)} is getting used to you.`, 'note', p.n); }

function small(p: Local): string {
  const w = G.s.weather, wet = w === 'rain' || w === 'drizzle', h = G.s.hour; if (wet && Math.random() < .5) return p.rain; if (w === 'snow' && Math.random() < .5) return pick(['Snow! In town! Nobody here can drive in it, and I include the ducks.', 'If this sticks, the whole hill turns into a sled. Mind your ankles.']);
  if (h >= 22 && Math.random() < .3) return 'Late, isn’t it? The town’s nicer when it thinks nobody’s looking.'; return pick(p.day);
}
export async function talk(p: Local): Promise<void> {
  const D = (L: string[], o?: string[]) => G.ui.dialogue(L.map(fill), p.n, o, p.job), day = G.s.day, new1 = !met(p); let L = opening(p, day); remember(p, day);
  if (level(p) > 2 && !thanked(p)) { thank(p); L.push('them|' + p.gift); G.econ.money(GIFT, 'From ' + p.n, 'present:' + p.id); G.ui.toast(`+${usd(GIFT)}`, '', `A present from ${first(p)}`); }
  for (let said = ''; ;) {
    const ask = !answer(p) && !new1, w = await D(L, ['What are you up to?', 'How are things?', ask ? 'You look like you have a question' : '', 'Have you seen anyone around?', 'See you']);
    if (w === 0) L = ['them|' + doing(p)]; else if (w === 1) { let t = small(p); for (let i = 0; i < 6 && t === said; i++) t = small(p); said = t; L = ['them|' + t]; }
    else if (w === 2) { const a = await D(['them|' + p.q], p.a); if (a < 0) return; const was = level(p); answered(p, a); add(p); told(p, was); L = ['them|' + p.r[a]]; }
    else if (w === 3) { const q = byId(p.pal[0])!, v = whereabouts(q), known = met(q), line = `them|${p.pal[1]}`, tail = `them|${v.at ? `Try now. ${v.t}.` : `${v.t}.`}`; if (!v.at) { L = [line, tail]; continue; } if (await D([line, tail], ['Mark it on my map', 'Thanks']) === 0) { G.game.mark(v.at.x, v.at.z, known ? q.n : q.job); G.ui.toast(`Marked ${known ? q.n : `the ${q.job.toLowerCase()}`}`, 'note'); } L = ['them|Tell them I said hello.']; }
    else return;
  }
}
/** What they say they are doing, from their own day. */
function doing(p: Local) { const st = locals.at(p), n = next(p), s = st.s, t = st.way ? s[1] === 'home' ? 'Heading home. It’s been a day' : `On my way to ${placeName(p, s)}` : `Me? ${s[4][0].toUpperCase()}${s[4].slice(1)}`; return `${t}.${n && n !== s ? ` You’ll find me at ${placeName(p, n)} from ${clock(n[0])}${n[0] <= G.s.hour ? ' tomorrow' : ''}.` : ''}`; }
