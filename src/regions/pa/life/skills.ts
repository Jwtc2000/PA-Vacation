/** Skills in Port Angeles: each grows by doing the thing itself, from level 1 to 50, and never goes down. A level pays a little money and XP; the ranks are for showing off.
 *  Points are kept in the save's stats as 'sk:' + id. */
import { G } from '../../../core/ctx';
import { usd } from '../../../game/econ';
import { h } from '../../../ui/dom';
import type { Deed, Page, Part } from './life';

export interface Skill { id: string; n: string; /** How it grows, for the app. */ how: string; /** Points for one unit of each deed that teaches it. */ by: Partial<Record<Deed, number>> }
/** A minute of walking, riding or driving at an ordinary pace teaches about the same. */
export const SKILLS: Skill[] = [
  { id: 'foot', n: 'Walking', how: 'Walk and run around town', by: { foot: 1 / 10 } },
  { id: 'ride', n: 'Small wheels', how: 'Ride boards, scooters and bikes', by: { ride: 1 / 16 } },
  { id: 'drive', n: 'Driving', how: 'Drive anything with an engine', by: { drive: 1 / 32 } },
  { id: 'photo', n: 'Photography', how: 'Take photos in different spots', by: { photo: 25 } },
  { id: 'wild', n: 'Naturalist', how: 'Fill the Field Guide', by: { wild: 25 } },
  { id: 'pals', n: 'Good company', how: 'Spend time near other players or at get-togethers', by: { pals: 1 / 2 } },
  { id: 'fish', n: 'Fishing', how: 'Catch fish and crab', by: { fish: 12 } },
  { id: 'beach', n: 'Beachcombing', how: 'Pick things up on the beaches. Better finds as you learn', by: { find: 30 } },
];
export const TOP = 50;
/** Points needed to reach each level: STEPS[0] is level 1. Early levels take minutes, the last ones weeks. */
export const STEPS = Array.from({ length: TOP }, (_, i) => Math.round(40 * i ** 2.1));
export const levelAt = (pts: number) => { let l = 1; while (l < TOP && pts >= STEPS[l]) l++; return l; };
const RANKS: [number, string][] = [[50, 'Legend of the Peninsula'], [35, 'Town fixture'], [20, 'Old hand'], [10, 'Local'], [5, 'Regular'], [1, 'Visitor']];
export const rank = (l: number) => RANKS.find(r => l >= r[0])![1];
/** Dollars and XP for reaching a level. */
export const pay = (l: number) => ({ cash: 10 * l, xp: 8 + 2 * l });

export const points = (id: string) => G.s.stats['sk:' + id] ?? 0;
export const level = (id: string) => levelAt(points(id));
export const total = () => SKILLS.reduce((a, s) => a + level(s.id), 0);

/** Adds points to a skill and announces a new level. */
export function learn(s: Skill, n: number) {
  if (!(n > 0)) return; const was = level(s.id), k = 'sk:' + s.id; G.s.stats[k] = points(s.id) + n; const now = level(s.id); if (now === was) return;
  let cash = 0, xp = 0; for (let l = was + 1; l <= now; l++) { const p = pay(l); cash += p.cash; xp += p.xp; }
  G.snd.ui('found'); G.econ.money(cash, `${s.n} level ${now}`, false); G.econ.xp(xp, false); const r = rank(now), up = r !== rank(was);
  if (up) G.ui.banner(`${s.n}: ${r}`, `Level ${now} · +${usd(cash)}`, true); else G.ui.toast(`${s.n} level ${now} · +${usd(cash)}`); G.ui.redial('today');
}

export const skills: Part = { did(k, n) { for (const s of SKILLS) if (s.by[k]) learn(s, n * s.by[k]!); } };

/** A thin bar under a row, 0 to 1. */
export function bar(row: HTMLElement, k: number) { const o = h('div'), i = h('div'); o.style.cssText = 'height:6px;border-radius:3px;margin-top:6px;overflow:hidden;background:color-mix(in srgb,var(--fg) 16%,transparent)'; i.style.cssText = `height:100%;border-radius:3px;background:var(--ac);width:${(Math.max(0, Math.min(1, k)) * 100).toFixed(1)}%`; o.append(i); row.querySelector('.lt')!.append(o); return row; }

export const skillsPage: Page = {
  id: 'skills', n: 'Skills', draw(t, b) {
    b.append(h('h2', 'bal', String(total())), h('p', 'dt', 'Total level'));
    t.list(b, SKILLS.map(s => { const p = points(s.id), l = levelAt(p), a = STEPS[l - 1], z = STEPS[l]; return bar(t.li(null, `${s.n} · ${l}`, `${rank(l)}. ${s.how}`), z === undefined ? 1 : (p - a) / (z - a)); }));
  },
};
