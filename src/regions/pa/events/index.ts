/** Seasons and local events in Port Angeles: the Crab Festival, fireworks on the Fourth of July, the salmon runs, and snow days with sledding at Hurricane Ridge.
 *  When each is on is worked out in calendar.ts from the real date, alike for everyone. town.ts plugs this in; the Today app has a page for it. */
import { G } from '../../../core/ctx';
import { miles } from '../../../ui/dom';
import { h } from '../../../ui/dom';
import type { Prompt } from '../../../game/game';
import type { Page } from '../life/life';
import type { Mark, Thing } from '../town';
import { EVENTS, when, type EventId, type TownEvent, type When } from './calendar';
import { eventMs, far, put, st } from './common';
import { festival } from './festival';
import { fireworks } from './fireworks';
import { salmon } from './salmon';
import { sled } from './sled';

/** One event's part of the world. on: whether its days have come. */
export interface Part { update(dt: number, on: boolean): void; prompts?(L: Prompt[]): void }
const PARTS: Record<EventId, Part> = { crab: festival, fourth: fireworks, salmon, snow: sled };
const COLOR = '#ff6b4a';
const place = (e: TownEvent) => e.id === 'salmon' ? salmon.nearest() : e.at;

class Events implements Thing {
  private L: { e: TownEvent; w: When }[] = []; private t = 0; private tell = 14;
  update(dt: number) {
    if ((this.t -= dt) < 0) { this.t = 1; const ms = eventMs(); this.L = EVENTS.map(e => ({ e, w: when(e.id, ms) })); }
    for (const { e, w } of this.L) PARTS[e.id].update(dt, w.on);
    // each is announced once a year, a little while after the game starts and not two at a time
    if (!G.game.scene && (this.tell -= dt) < 0) { const q = this.L.find(({ e, w }) => w.on && st('told:' + e.id) !== w.y); this.tell = q ? 25 : 60; if (q) { put('told:' + q.e.id, q.w.y); G.ui.toast(`${q.e.t} See Events in the Today app.`, 'note', q.e.n); G.ui.redial('today'); } }
  }
  prompts(L: Prompt[]) { for (const { e, w } of this.L) if (w.on) PARTS[e.id].prompts?.(L); }
  marks(): Mark[] { return this.L.filter(q => q.w.on).flatMap(({ e }) => e.id === 'salmon' ? salmon.marks() : [{ ...e.at, n: e.n }]).map(m => ({ ...m, c: COLOR })); }
}
export const events = new Events();

const date = (ms: number, y = false) => new Date(ms).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric', ...y ? { year: 'numeric' } : {} });
/** 'Oct 8 to Oct 10, 2027', the last day included. */
export const days = (w: Pick<When, 'from' | 'to'>) => w.to - w.from < 90000000 ? date(w.from, true) : `${date(w.from)} to ${date(w.to - 1, true)}`;
export const eventsPage: Page = {
  id: 'events', n: 'Events', draw(t, b) {
    const ms = eventMs(), L = EVENTS.map(e => ({ e, w: when(e.id, ms) })).sort((a, c) => +c.w.on - +a.w.on || a.w.from - c.w.from); b.append(h('p', 'dt', 'What the year brings to Port Angeles'));
    t.list(b, L.map(({ e, w }) => {
      const p = place(e), r = t.li(null, e.n, `${w.on ? w.to - w.from < 90000000 ? 'Today' : `On now until ${date(w.to - 1)}` : days(w)} · ${e.t}${w.on ? ` ${miles(far(p.x, p.z))} away.` : ''}`, w.on ? ['Map', () => { G.game.mark(p.x, p.z, p.n); t.ui.close(); G.ui.toast(`Marked ${p.n}`, 'note'); }] : undefined);
      (r.querySelector('b') as HTMLElement).style.whiteSpace = 'normal'; return r;
    }));
  },
};
