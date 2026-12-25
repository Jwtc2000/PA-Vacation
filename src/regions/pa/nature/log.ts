/** What the Field Guide remembers and what it pays. Everything is local to the player: plain numbers in the save's stats under 'ng:', so older saves need no change. */
import { G } from '../../../core/ctx';
import { usd } from '../../../game/econ';
import { did, today } from '../life/life';

export const st = (k: string) => G.s.stats['ng:' + k] ?? 0;
export const put = (k: string, v: number) => { G.s.stats['ng:' + k] = v; };
/** True once a day for each key. */
export const fresh = (k: string) => { const d = today(); if (st('d:' + k) === d) return false; put('d:' + k, d); return true; };
/** Something went into the guide: pays, counts for the Naturalist skill and the day's jobs, and says so. */
export function log(title: string, text: string, cash: number, xp: number, big: boolean, src = 'guide:' + title) {
  did('wild', 1); G.snd.ui('found'); if (cash) G.econ.money(cash, `Field Guide: ${title}`, src); G.econ.xp(xp, 'guide:' + title);
  if (big) G.ui.banner(title, `${text}${cash ? `\n+${usd(cash)}` : ''}`, true); else G.ui.toast(`${text}${cash ? ` +${usd(cash)}` : ''}`, 'note', title); G.ui.redial('guide'); void G.game.save();
}
/** Pays once for a finished part of the guide. */
export function whole(k: string, all: boolean, title: string, cash: number) { if (!all || st('all:' + k)) return; put('all:' + k, 1); G.econ.money(cash, title, 'whole:' + k); G.ui.banner(title, `That whole part of your Field Guide is full. +${usd(cash)}`); }
/** On their own two feet, with nothing helping: hikes count only then. */
export const walking = () => { const P = G.player; return P.mode === 'foot' && P.ground && !G.veh.cur && !P.noclip && !G.ss.flying && !G.game.scene; };
