/** What the events share: the time, what is kept in the save, paying, people and sound. */
import { G } from '../../../core/ctx';
import type { Look } from '../../../npc/chars';
import { usd } from '../../../game/econ';
import { realClock } from '../../live';
import { PREVIEW, soloMs, when, type EventId } from './calendar';

/** The events' clock: the server's while online, this computer's alone (or the moment asked for with `&when`). */
export const eventMs = () => G.net.on ? G.net.now() : soloMs();
export const dayNow = () => realClock(eventMs(), 'America/Los_Angeles').day;
/** Trying out another day, which only works alone. */
export const trying = () => PREVIEW && !G.net.on;

// numbers kept in the save's stats as 'ev:' + name; while trying out another day they are only remembered until the page closes
const pretend = new Map<string, number>();
export const st = (k: string) => (trying() ? pretend.get(k) : G.s.stats['ev:' + k]) ?? 0;
export function put(k: string, v: number) { if (trying()) pretend.set(k, v); else G.s.stats['ev:' + k] = v; }
/** True the first `n` times a day it is asked for k. */
export function daily(k: string, n = 1) { const d = dayNow(); if (st(k + ':day') !== d) { put(k + ':day', d); put(k + ':n', 0); } if (st(k + ':n') >= n) return false; put(k + ':n', st(k + ':n') + 1); return true; }
/** Everything pays on any day, and this much more while its real days last. */
export const BONUS = 1.5;
/** What a reward comes to, in its season or out of it. */
export const worthNow = (id: EventId, ms: number, cash: number, xp: number) => { const on = when(id, ms).on, k = on ? BONUS : 1; return { on, cash: Math.round(cash * k), xp: Math.round(xp * k) }; };
/** Pays, and says what was paid ('' for nothing). */
export function pay(id: EventId, cash0: number, xp0: number, why: string) {
  const { on, cash, xp } = worthNow(id, eventMs(), cash0, xp0);
  const src = id === 'ice' || id === 'dip' ? 'cold:' : 'ev:'; // the server pays the cold ones only on the spot
  if (trying()) return cash ? ' · No pay while looking at another day' : ''; if (cash) G.econ.money(cash, why, src + id); if (xp) G.econ.xp(xp, src + id); void G.game.save(); return cash ? ` · +${usd(cash)}${on ? ' in season' : ''}` : '';
}

const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export const someone = (): Look => { const f = Math.random() < .5; return { shape: (f ? 'f' : 'm') + Math.floor(Math.random() * 2), outfit: Math.floor(Math.random() * 4), hair: Math.floor(Math.random() * 4), skin: Math.floor(Math.random() * 5), tint: pick(['#7a5b3a', '#35506b', '#8a3b3b', '#3f6b4a', '#c2571f']), pant: pick(['#2f3a4a', '#4a4436']) }; };
export interface Guest { id: string; n: string; x: number; z: number; yaw: number; anim: string; /** Height above the ground, on a stage. */ up?: number }
/** People who stand somewhere while an event is on, there only while the player is near enough to see them. */
export class Folk {
  private on = false; constructor(private L: Guest[]) {}
  set(on: boolean) { if (on === this.on) return; this.on = on; for (const g of this.L) if (on) G.crowd.setActor({ id: 'ev-' + g.id, name: g.n, look: someone(), x: g.x, y: g.up ? G.world.T.at(g.x, g.z) + g.up : undefined, z: g.z, yaw: g.yaw, anim: g.anim }); else G.crowd.removeActor('ev-' + g.id); }
  npc(id: string) { return G.crowd.actors.find(a => a.id === 'ev-' + id)?.n; }
}
export const far = (x: number, z: number) => Math.hypot(x - G.player.p.x, z - G.player.p.z);

/** A small box at the top of the screen, like the one races use. */
export class Hud {
  private el?: HTMLElement; private seen = '';
  show(a: string, b: string, c: string) { const k = a + b + c; if (k === this.seen) return; this.seen = k; if (!this.el) { this.el = document.createElement('div'); this.el.className = 'race sh'; this.el.style.cssText = 'padding:8px 14px;border-radius:10px;background:rgba(18,40,50,.55)'; document.getElementById('ui')!.append(this.el); } this.el.style.display = ''; const t = (n: string, s: string) => { const e = document.createElement(n); e.textContent = s; return e; }; this.el.replaceChildren(t('small', a), t('b', b), t('small', c)); }
  hide() { if (this.el) this.el.style.display = 'none'; this.seen = ''; }
}
