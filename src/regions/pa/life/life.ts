/** What there is to come back to in Port Angeles: skills learned by doing (skills.ts) and three small things a day (today.ts). Later parts plug in the same way: a skill in
 *  SKILLS, a job for the day in JOBS, and a Part and a Page handed to setup(). This file watches what the player does and tells them. Everything is local to the player and kept in the save's stats
 *  (plain numbers), so older saves need no change. src/regions/campus.ts calls setup() and src/main.ts calls update(). */
import { G, on } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import { book } from '../../../net/book';
import { APPS, Phone } from '../../../ui/phone';
import { btn, h } from '../../../ui/dom';
import { realClock } from '../../live';

/** What can be done, and what one unit of it is: metres on foot, on small wheels (board, scooter, bike) and in a car; photographs; seconds spent beside another player or at a get-together; things logged in the Field Guide; fish and crabs caught; things picked up on a beach. */
export type Deed = 'foot' | 'ride' | 'drive' | 'photo' | 'pals' | 'wild' | 'fish' | 'find';
export interface Part { /** Something was done. n is in the deed's own unit. */ did?(k: Deed, n: number): void; update?(dt: number): void }
export const PARTS: Part[] = [];
/** Online the server counts and pays: this shows it at once (src/net/book.ts). */
export function did(k: Deed, n: number) { book.quietly(() => { for (const p of PARTS) p.did?.(k, n); }); book.did(k, n); }

/** The time everybody shares: the server's while online, this computer's alone. */
export const nowMs = () => G.net.on ? G.net.now() : Date.now();
/** Today in Port Angeles, as a day number. A new day starts at midnight there, wherever the player is. */
export const today = (ms = nowMs()) => realClock(ms, REGION.live?.tz ?? 'America/Los_Angeles').day;
/** A number from 0 up to 1 that is the same for everyone for the same a and b. */
export function roll(a: number, b: number) { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; }

/** How the player is getting about, and the most metres a second that can be: anything faster was a teleport or a fall. */
const TOP = { foot: 14, ride: 40, drive: 75 };
/** Photographs count when they are taken this many metres apart. */ export const APART = 40;
/** Another player this near is company. */ export const NEAR = 25;

/** Watches the player. */
class Meter {
  private x = 0; private z = 0; private how = ''; private pals = 0; private shot: [number, number] | null = null;
  private way(): 'foot' | 'ride' | 'drive' | '' {
    const P = G.player, v = G.veh.cur; if (G.game.scene || P.noclip || G.ss.flying) return '';
    if (v) return v.kind === 'car' ? 'drive' : v.kind === 'boat' || v.kind === 'plane' ? '' : 'ride'; return P.mode === 'foot' && P.ground && !P.crouch.on ? 'foot' : '';
  }
  update(dt: number) {
    const p = G.player.p, how = this.way(), d = Math.hypot(p.x - this.x, p.z - this.z); this.x = p.x; this.z = p.z;
    if (how && how === this.how && d > 0 && d < TOP[how] * Math.max(dt, 1 / 60) * 1.5) did(how, d); this.how = how;
    if ((this.pals += dt) >= 1) { const n = this.pals; this.pals = 0; if (G.net.on && G.others.list().some(o => o.dist < NEAR && !o.s?.away)) did('pals', n); }
  }
  photo() { const p = G.player.p; if (this.shot && Math.hypot(p.x - this.shot[0], p.z - this.shot[1]) < APART) return; this.shot = [p.x, p.z]; did('photo', 1); }
}
const meter = new Meter();

/** The parts of the phone that a page draws with. */
export interface Tools { ui: { close(): void }; refresh(): void; list(b: HTMLElement, rows: HTMLElement[]): void; li(icon: null, t: string, sub: string, act?: [string, () => void, boolean?]): HTMLElement }
/** One page of the Today app, with a button along its top. */
export interface Page { id: string; n: string; draw(t: Tools, b: HTMLElement): void }
export const PAGES: Page[] = [];
let open = '';
/** Has the Today app open on one of its pages. */
export const openAt = (id: string) => { open = id; };
/** The Today app: first on the phone, one page for each part of the town's life. */
function todayApp() {
  const rest = { ...APPS }; for (const k in APPS) delete APPS[k];
  APPS.today = { n: 'Today', bg: '#fdf7ee', fg: '#2b1c0e', ac: '#a5521f', i: '<svg viewBox="0 0 58 58" aria-hidden="true"><rect width="58" height="58" fill="#a5521f"/><rect x="13" y="12" width="32" height="35" rx="4" fill="#fff"/><path d="M19 22l3 3 5-6M19 33l3 3 5-6M31 23h9M31 34h9" fill="none" stroke="#a5521f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' };
  Object.assign(APPS, rest);
  (Phone.prototype as unknown as Record<string, (this: Tools, b: HTMLElement) => void>).a_today = function (b) {
    const at = PAGES.find(p => p.id === open) ?? PAGES[0], bar = h('div', 'two'); for (const p of PAGES) { const k = btn(p.n, () => { G.snd.ui('click'); open = p.id; this.refresh(); }, 'pb' + (p === at ? '' : ' l')); k.setAttribute('aria-pressed', String(p === at)); bar.append(k); } b.append(bar); at.draw(this, b);
  };
}

let ready = false;
/** Once, before the game is set up. */
export function setup(parts: Part[], pages: Page[]) { if (ready) return; ready = true; PARTS.push(...parts); PAGES.push(...pages); todayApp(); on('photo', () => meter.photo()); }
export function update(dt: number) { if (!ready || !G.playing) return; meter.update(dt); for (const p of PARTS) p.update?.(dt); }
