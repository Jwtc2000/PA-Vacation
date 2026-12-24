/** What each local remembers about the player, kept as plain numbers in the save's stats ('folk:' + id ...), so it comes along with the rest of the save and older saves need no change. */
import { G } from '../../../core/ctx';
import type { Local } from './cast';

const get = (p: Local, k = '') => G.s.stats[`folk:${p.id}${k}`] ?? 0, put = (p: Local, k: string, v: number) => { G.s.stats[`folk:${p.id}${k}`] = v; };
/** Points: one for the first talk of a day, one for answering their question. */ export const points = (p: Local) => get(p);
export const add = (p: Local, n = 1) => put(p, '', get(p) + n);
export const met = (p: Local) => get(p) > 0;
/** Points it takes to be a familiar face, and a friend. */ export const FAMILIAR = 3, FRIEND = 6;
export const level = (p: Local) => { const n = get(p); return n >= FRIEND ? 3 : n >= FAMILIAR ? 2 : n ? 1 : 0; };
export const LEVELS = ['Not met yet', 'Knows your name', 'Familiar face', 'Friend'];
/** The day of the last talk (stored one up, so that 0 means never). */
export const last = (p: Local) => get(p, ':day') - 1; export const spoke = (p: Local, day: number) => put(p, ':day', day + 1);
/** Their question: 0 not answered, else 1 or 2. And the day it was answered on, and whether they have come back to it. */
export const answer = (p: Local) => get(p, ':a'); export const answered = (p: Local, i: number) => put(p, ':a', i + 1);
export const recalled = (p: Local) => get(p, ':b') > 0; export const recall = (p: Local) => put(p, ':b', 1);
export const thanked = (p: Local) => get(p, ':gift') > 0; export const thank = (p: Local) => put(p, ':gift', 1);
/** Which pieces of the player's news they have already brought up. */
export const heard = (p: Local, bit: number) => !!(get(p, ':news') >> bit & 1); export const hear = (p: Local, bit: number) => put(p, ':news', get(p, ':news') | 1 << bit);
/** Every number at once, for the tests. */ export const KEYS = ['', ':day', ':a', ':b', ':gift', ':news'];

/** Things the player has done that the town talks about. Only add to the end: the place in this list is what is remembered. */
export const NEWS: { is: () => boolean; t: string }[] = [
  { is: () => (G.s.stats.caper ?? 0) >= 5, t: 'You’re the one who brought the Golden Crab Pot home! Nettie hasn’t stopped smiling. It’s unsettling.' },
  { is: () => !!G.s.stats['tale:all'], t: 'I hear you know all the old stories now. That makes two of you, and the other one’s a statue.' },
  { is: () => G.s.found.filter(f => f.startsWith('s:')).length >= 20, t: 'Every postcard in town? All twenty? I haven’t been to half those places, and I live here.' },
  { is: () => G.s.found.includes('s:ridge'), t: 'Somebody said you went all the way up to Hurricane Ridge. Was it there? Some days it isn’t.' },
  { is: () => !!G.s.pet, t: 'And you’ve got a pet! Everyone’s talking about it. More than about you, to be honest.' },
  { is: () => !!G.s.trade?.home, t: 'I heard you’ve taken a place here. Good. You’re allowed to complain about visitors now.' },
];
