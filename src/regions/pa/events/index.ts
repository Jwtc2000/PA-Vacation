/** Seasons and local events in Port Angeles: the Crab Festival, fireworks on the Fourth of July, the salmon runs, snow days with sledding at Hurricane Ridge, the ice rink on Front Street, the New Year's Day dip, and the county fair.
 *  When each is on is worked out in calendar.ts from the real date, alike for everyone. On any other day
 *  the Events page of the Today app starts it for whoever asks (visit.ts), alone or online. town.ts plugs this in. */
import { G } from '../../../core/ctx';
import { h } from '../../../ui/dom';
import type { Prompt } from '../../../game/game';
import type { Page } from '../life/life';
import type { Mark, Thing } from '../town';
import { EVENTS, when, type EventId, type TownEvent, type When } from './calendar';
import { BONUS, eventMs, far, put, st } from './common';
import { festival } from './festival';
import { BARGE, fireworks } from './fireworks';
import { dip, FIRE } from './dip';
import { END, spot } from './hill';
import { iceRink } from './ice';
import { vanBash } from '../bash/game';
import { DESK, MID, spotAt } from './rink';
import { fair } from '../fair/fair';
import { salmon } from './salmon';
import { sled } from './sled';
import { active, bestHour, visit, visiting, type Treat } from './visit';
import { REGION } from '../../../core/region';
import { livePlace } from '../../live';
import { idle, take } from '../../teleport';
import { MOUNDS } from '../nature/critters';

/** One event's part of the world. on: whether its days have come, or the player asked for it. */
export interface Part { update(dt: number, on: boolean): void; prompts?(L: Prompt[]): void }
const PARTS: Record<EventId, Part> = { crab: festival, fourth: fireworks, salmon, snow: sled, ice: iceRink, dip, fair };
const COLOR = '#ff6b4a';
const place = (e: TownEvent) => e.id === 'salmon' ? salmon.nearest() : e.at;

/** Where marmots are: a few steps from the mounds nearest the parking lots, so they are up when you arrive. */
const MARMOTS = { x: MOUNDS[0][0] - 9, z: MOUNDS[0][1] + 13, n: 'Marmot meadow, Hurricane Ridge' };
/** Close enough for a treat to bring its own hour of the day. */
const there = (t: Treat) => t === 'fourth' ? fireworks.showing : t === 'marmot' ? MOUNDS.some(([x, z]) => far(x, z) < 500) : t === 'snow' ? far(EVENTS[3].at.x, EVENTS[3].at.z) < 700 : t === 'salmon' ? (p => far(p.x, p.z) < 120)(salmon.nearest()) : t === 'dip' ? far(...FIRE) < 120 : false;
/** The hour someone sees while they play what they asked for: night for fireworks, daylight for the rest. It turns over a few seconds and turns back afterwards. */
class Light {
  private add = 0; private k = 0; private to: number | null = null; /** What the hour was turned for. */ private of: Treat | null = null;
  update(dt: number) {
    // a live clock is read anew every frame; the made-up one keeps what was added to it
    const s = G.s, live = G.net.on || !!livePlace(REGION, G.set.live), real = live ? s.hour : (s.hour - this.add + 24) % 24, t = visiting(), here = !!t && there(t); if (this.k === 0) { this.of = t; this.to = here ? bestHour(t, G.world.sky.night > .5) : null; }
    // going from one treat to another, the real hour comes back first
    this.k = this.to === null ? 0 : Math.max(0, Math.min(1, this.k + (here && t === this.of ? dt : -dt) / 4)); if (this.to === null) { this.add = 0; if (!live) s.hour = real; return; }
    const e = this.k * this.k * (3 - 2 * this.k); this.add = (this.to - real) * e; s.hour = (real + this.add + 24) % 24;
  }
}
class Events implements Thing {
  private L: { e: TownEvent; w: When }[] = []; private t = 0; private tell = 14; private light = new Light();
  update(dt: number) {
    if ((this.t -= dt) < 0) { this.t = 1; const ms = eventMs(); this.L = EVENTS.map(e => ({ e, w: when(e.id, ms) })); }
    for (const { e } of this.L) PARTS[e.id].update(dt, active(e.id, eventMs()));
    this.light.update(dt);
    // each is announced once a year, a little while after the game starts and not two at a time
    if (!G.game.scene && (this.tell -= dt) < 0) { const q = this.L.find(({ e, w }) => w.on && st('told:' + e.id) !== w.y); this.tell = q ? 25 : 60; if (q) { put('told:' + q.e.id, q.w.y); G.ui.toast(`${q.e.t} See Events in the Today app.`, 'note', q.e.n); G.ui.redial('today'); } }
  }
  prompts(L: Prompt[]) { for (const { e } of this.L) if (active(e.id, eventMs())) PARTS[e.id].prompts?.(L); }
  marks(): Mark[] { return [...this.L.filter(q => active(q.e.id, eventMs())).flatMap(({ e }) => e.id === 'salmon' ? salmon.marks() : [{ ...e.at, n: e.n }]), ...visiting() === 'marmot' ? MOUNDS.map(([x, z]) => ({ x, z, n: 'Marmot mound' })) : []].map(m => ({ ...m, c: COLOR })); }
}
export const events = new Events();

const date = (ms: number, y = false) => new Date(ms).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric', ...y ? { year: 'numeric' } : {} });
/** 'Oct 8 to Oct 10, 2027', the last day included. */
export const days = (w: Pick<When, 'from' | 'to'>) => w.to - w.from < 90000000 ? date(w.from, true) : `${date(w.from)} to ${date(w.to - 1, true)}`;
/** A few steps behind the people watching the fireworks. */
const BEHIND = [178.9, -259.2];
/** Starts an event for this player and brings them to it, unless they are there. */
export async function play(t: Treat) {
  if (t === 'salmon') await salmon.ready();
  const p = t === 'marmot' ? MARMOTS : place(EVENTS.find(e => e.id === t)!); visit(t);
  const [x, z] = t === 'snow' ? spot(-5, 1.5) : t === 'fourth' ? BEHIND : t === 'ice' ? spotAt(DESK[0], DESK[1] - 3) : t === 'dip' ? [FIRE[0] - 3, FIRE[1] + .5] : [p.x, p.z], to = t === 'fourth' ? BARGE : t === 'snow' ? { x: END[0], z: END[1] } : t === 'marmot' ? { x: MOUNDS[0][0], z: MOUNDS[0][1] } : t === 'salmon' ? salmon.nearest().to : t === 'ice' ? { x: MID[0], z: MID[1] } : t === 'dip' ? { x: FIRE[0] + 30, z: FIRE[1] } : t === 'fair' ? { x: p.x - 60, z: p.z } : null;
  if (far(x, z) > 60) { if (idle()) { await take(x, z); if (to) { const P = G.player; P.yaw = Math.atan2(to.x - P.p.x, to.z - P.p.z); P.cy = P.yaw + Math.PI; if (t === 'fourth') P.cp = -.12; /* up at the sky */ } } else { G.game.mark(p.x, p.z, p.n); G.ui.toast(`Finish what you are doing, then head for ${p.n}. It is marked on your map.`, 'note'); return; } }
  G.ui.toast(HOW[t], 'note', t === 'marmot' ? 'Marmots' : EVENTS.find(e => e.id === t)!.n);
}
const HOW: Record<Treat, string> = { crab: 'The festival is open for you. Try the grab-a-crab tank.', fourth: 'The show is starting. Look out over the harbor.', salmon: 'Stand by the board at the creek to start a count.', snow: 'The ridge is white for you. Take a sled from the rack.', ice: 'The rink is open for you. Borrow skates at the gate.', dip: 'They are waiting for you by the fire.', fair: 'The fair is open for you. Rides are straight ahead, food is behind you.', marmot: 'They are out on their mounds. Take a photo for the Field Guide.' };
const WHAT: Record<Treat, string> = { crab: 'Crab tank, food and a band.', fourth: 'Fireworks over the harbor.', salmon: 'Count coho in the creeks.', snow: 'Sledding on Hurricane Ridge.', ice: 'Skating on West Front Street.', dip: 'Three cold runs into the harbor.', fair: 'Rides, animals and a demolition derby.', marmot: 'Out on Hurricane Ridge.' };
export const eventsPage: Page = {
  id: 'events', n: 'Events', draw(t, b) {
    const ms = eventMs(), now = visiting(), L = EVENTS.map(e => ({ e, w: when(e.id, ms) })).sort((a, c) => +c.w.on - +a.w.on || a.w.from - c.w.from), up = Math.round((BONUS - 1) * 100);
    b.append(h('p', 'dt', `Play any time. In season pays ${up}% more.`));
    const row = (id: Treat, n: string, season: string) => { const r = t.li(null, n, `${WHAT[id]} ${season}`, now === id ? ['Stop', () => { visit(null); t.refresh(); }] : ['Play', () => { t.ui.close(); void play(id); }]); (r.querySelector('b') as HTMLElement).style.whiteSpace = 'normal'; return r; };
    t.list(b, [...L.map(({ e, w }) => row(e.id, e.n, w.on ? w.to - w.from < 90000000 ? `In season today, 10 ${e.id === 'dip' ? 'AM' : 'PM'}.` : `In season to ${date(w.to - 1)}.` : `Season: ${days(w)}.`)), row('marmot', 'Marmots', 'Season: May to early October.'), t.li(null, 'Van bash', 'Bats, a van and a good cause, on Lincoln Street. Always on.', ['Play', () => { t.ui.close(); void vanBash.visit(); }])]);
  },
};
