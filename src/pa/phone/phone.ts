/** The phone everywhere but the campus: a first page with what matters now, search, four folders and a dock, in place of a wall of icons. Apps draw themselves as before (src/ui/phone.ts and the
 *  a_... pages that src/regions/pa adds); this only changes how to reach them. Where each app lives is in folders.ts. */
import './phone.css';
import { G } from '../../core/ctx';
import { box, towards } from '../../controls/pad';
import { TRACKS } from '../../audio/sound';
import { DAYS } from '../../game/data';
import { STOPS } from '../../game/game';
import { friends } from '../../social/friends';
import { btn, h, miles } from '../../ui/dom';
import { APPS, Phone } from '../../ui/phone';
import { face, invite } from '../../ui/social';
import type { UI } from '../../ui/ui';
import { ABOUT, DOCK, find, folders } from './folders';
import { notices, since, type Notice } from './notices';

/** Something for the first page: what to do next. part is how much of it is done, 0 to 1. */
export interface Glance { app: string; t: string; sub: string; part?: number }
/** Parts of the game that have something to say there (src/regions/pa/firstpage.ts), most important first. */
export const GLANCES: (() => Glance | null)[] = [];

const SKY: Record<string, string> = { clear: 'clear skies', partly: 'a few clouds', cloudy: 'cloudy', drizzle: 'drizzle', rain: 'rain', fog: 'fog', snow: 'snow' };
const line = (d: string) => `<svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const BACK = line('M15 5l-7 7 7 7'), BELL = line('M6 17V11a6 6 0 0 1 12 0v6l1.500 1.500h-15zM10 21h4'), LENS = line('M10.500 4a6.500 6.500 0 1 0 .1 0zM15.500 15.500 20 20'), PIN = line('M12 21c4-5 7-8 7-12a7 7 0 0 0-14 0c0 4 3 7 7 12zM12 6.500a2.500 2.500 0 1 0 .1 0z'), NOTE = line('M9 18V6l10-2v11M6.500 15.500a2.500 2.500 0 1 0 .1 0zM16.500 12.500a2.500 2.500 0 1 0 .1 0z');
interface Hit { n: string; also?: string; sub: () => string; icon: string; go: () => void; app?: string }

export class TownPhone extends Phone {
  /** Where an app was opened from, so Back returns there. */ private from = ''; private query = ''; private seenChat = 0; private drawn = ''; private down: { x: number; y: number; id: number } | null = null;
  constructor(private win: UI) {
    super(win); addEventListener('keydown', e => this.key(e), true); notices.changed = () => { const n = notices.fresh; if (n) win.root.dataset.news = String(n); else delete win.root.dataset.news; };
    setInterval(() => { if (this.el && (!this.app || this.app === '@news') && this.drawn !== this.sig()) this.refresh(); }, 1000);
  }
  open(app = '') {
    const was = this.el; super.open(app); const e = this.el; if (!e || e === was) return;
    // a finger flicks through pages, and flicks right to go back when there are none
    e.addEventListener('pointerdown', q => { this.down = q.pointerType === 'touch' ? { x: q.clientX, y: q.clientY, id: q.pointerId } : null; }); e.addEventListener('pointerup', q => { const d = this.down; this.down = null; if (d?.id === q.pointerId) this.flick(q.clientX - d.x, q.clientY - d.y); }); e.addEventListener('pointercancel', () => { this.down = null; });
    e.addEventListener('touchmove', q => q.preventDefault(), { passive: false }); // or the browser takes a flick for scrolling and swallows the next tap
  }
  go(app: string, quiet = false) {
    if (!quiet && app !== this.app) { if (app && !app.startsWith('@')) this.from = this.app.startsWith('@') ? this.app : ''; else if (!app) this.query = ''; } super.go(app, quiet); if (!this.el || this.app !== app) return;
    const scr = this.el.firstElementChild as HTMLElement, bar = scr.querySelector<HTMLButtonElement>('.hb button'), a = APPS[app];
    if (a) { const top = scr.querySelector<HTMLElement>('.ah')!, k = top.querySelector('button')!, i = h('span', 'ico'); k.innerHTML = BACK; k.ariaLabel = k.title = 'Back'; i.innerHTML = a.i; top.append(i); if (app === 'chat') this.seenChat = performance.now(); }
    else if (app && bar) bar.onclick = () => this.go('');
    // start on something to open, not on the way back; from the keyboard the first page starts at its top, so the phone key both opens and closes it
    if (!a && !quiet && app !== '@find' && (app || G.input.mode === 'pad')) scr.querySelector<HTMLElement>('.cards .go,button.go,.tile')?.focus({ preventScroll: true });
  }
  back() { if (!this.app) { super.back(); return; } G.snd.ui('click'); const was = this.app; this.go(was.startsWith('@') ? '' : this.from); this.el?.querySelector<HTMLElement>(`[data-app="${was}"]`)?.focus({ preventScroll: true }); /* back on what was opened */ }
  /** Redraws in place, and keeps the button the player is on. */
  refresh() { if (!this.el) return; const a = document.activeElement as HTMLElement | null, on = a && a.tagName === 'BUTTON' && this.el.contains(a) ? box(a) : null; super.refresh(); if (!on) return; const L = this.buttons(), d = (e: Element) => { const b = box(e); return Math.hypot(b.x - on.x, b.y - on.y); }; L.reduce<HTMLElement | null>((p, q) => !p || d(q) < d(p) ? q : p, null)?.focus({ preventScroll: true }); }

  // ---------------- pages
  protected home(b: HTMLElement) { b.parentElement!.classList.add(this.app ? 'sub' : 'first'); /* before anything measures what fits */ this.drawn = this.sig(); if (this.app === '@find') this.search(b); else if (this.app === '@news') this.news(b); else if (this.app) this.folder(b, this.app.slice(1)); else this.first(b); }
  /** What the first page shows that can change while it is open. */
  private sig() { const g = this.glances(); return JSON.stringify([notices.list[0]?.at, notices.fresh, this.unread(), friends.waiting, g, G.net.on && G.net.members.size]); }
  private glances() { const L = GLANCES.map(f => f()).filter((g): g is Glance => !!g), w = G.s.waypoint; if (w) L.push({ app: 'maps', t: w.n === 'your pin' ? 'Your pin' : w.n, sub: `${miles(Math.hypot(w.x - G.player.p.x, w.z - G.player.p.z))} away` }); return L; }
  /** Lines of chat from others since the player last looked at the chat or wrote in it. */
  private unread() { const L = this.win.soc.lines; let at = this.seenChat; for (const l of L) if (l.me) at = Math.max(at, l.at); return L.filter(l => l.who && !l.me && l.at > at).length; }
  private badge(k: string) { return k === 'chat' ? this.unread() : k === 'people' ? friends.waiting : 0; }
  private dot(e: HTMLElement, n: number) { if (n) { const d = h('i', 'bdg', n > 9 ? '9+' : String(n)); d.ariaLabel = `${n} new`; e.append(d); } return e; }
  private tap(cls: string, html: string, f: () => void) { const k = btn('', () => { G.snd.ui('click'); f(); }, cls); k.innerHTML = html; return k; }
  /** A whole line that can be pressed: a picture, a name and a few words. */
  private row(icon: string, t: string, sub: string, f: () => void, n = 0, cls = '') { const k = this.tap('go ' + cls, `<span class="ico">${icon}</span>`, f), d = h('span', 'lt'); d.append(h('b', '', t)); if (sub) d.append(h('small', '', sub)); k.append(d); return this.dot(k, n); }
  private head(b: HTMLElement, t: string, ...more: HTMLElement[]) { const d = h('div', 'ah'), k = this.tap('', BACK, () => this.go('')); k.ariaLabel = k.title = 'Back'; d.append(k, h('h2', '', t), ...more); b.append(d); }

  private first(b: HTMLElement) {
    const top = h('div', 'ptop'), when = h('div'), bell = this.dot(this.tap('bell', BELL, () => this.go('@news')), notices.fresh); bell.ariaLabel = `Notifications${notices.fresh ? `, ${notices.fresh} new` : ''}`; bell.title = 'Notifications';
    when.append(h('h2', 'now', this.win.clock()), h('p', '', `${DAYS[G.s.day % 7]}, ${SKY[G.s.weather] ?? ''}`)); top.append(when, bell);
    const cards = h('div', 'cards'), new1 = notices.list.find(n => !n.read); if (new1) cards.append(this.row(BELL, new1.head, new1.t, () => this.follow(new1), 0, 'new'));
    for (const g of this.glances()) { const r = this.row(APPS[g.app]?.i ?? PIN, g.t, g.sub, () => this.go(g.app)); if (g.part !== undefined) { const m = h('span', 'part'), i = h('i'); i.style.width = `${Math.round(Math.min(1, g.part) * 100)}%`; m.append(i); r.querySelector('.lt')!.append(m); } cards.append(r); }
    const n = G.net, L = [...n.members.values()].filter(m => m.on), who = h('div', 'who'), fc = h('div', 'fcs'); if (n.on) { L.slice(0, 4).forEach(m => fc.append(face(m.name))); who.append(fc, h('b', '', L.length > 1 ? `${L.length} here` : 'Just you here'), btn('Invite', () => void invite(), 'pb')); } else who.append(h('b', '', 'You are here alone'), btn('Find people', () => { this.win.close(); this.win.soc.campuses(); }, 'pb'));
    const q = this.tap('seek', `${LENS}<span>Search</span>`, () => this.go('@find')), tiles = h('div', 'tiles');
    for (const f of folders(APPS)) { const k = this.tap('tile', `<b>${f.n}</b><span>${f.apps.slice(0, 5).map(a => APPS[a].i).join('')}</span>`, () => this.go('@' + f.id)); k.dataset.app = '@' + f.id; tiles.append(this.dot(k, f.apps.reduce((s, a) => s + this.badge(a), 0))); }
    const dock = h('div', 'dock'); for (const a of DOCK) if (APPS[a]) { const k = this.tap('', APPS[a].i + `<span>${APPS[a].n}</span>`, () => this.go(a)); k.dataset.app = a; dock.append(this.dot(k, this.badge(a))); }
    const l = h('div', 'half'), r = h('div', 'half'); l.append(top, cards, who); r.append(q, tiles, dock); b.append(l, r);
    // a short screen shows fewer cards rather than squeezing the rest: the least important goes first
    const side = l.offsetTop === r.offsetTop; while (cards.lastChild && (l.scrollHeight > l.clientHeight + 1 || (!side && b.scrollHeight > b.clientHeight + 1))) cards.lastChild.remove(); if (!cards.childElementCount) cards.remove();
  }
  private app1(k: string) { const r = this.row(APPS[k].i, APPS[k].n, ABOUT[k]?.[0] ?? '', () => this.go(k), this.badge(k)); r.dataset.app = k; return r; }
  private folder(b: HTMLElement, id: string) { const f = folders(APPS).find(q => q.id === id); this.head(b, f?.n ?? 'Apps'); if (!f) return; this.list(b, f.apps.map(k => this.app1(k))); }
  private follow(n: Notice) { notices.read(n); if (n.app && APPS[n.app]) this.go(n.app); else this.go('@news'); }
  private news(b: HTMLElement) {
    const L = notices.list, was = L.map(n => n.read); this.head(b, 'Notifications', ...L.length ? [btn('Clear', () => { G.snd.ui('click'); notices.clear(); this.refresh(); }, 'pb l')] : []); if (!L.length) { this.p(b, 'Nothing new. Messages you miss while you are busy wait here.'); return; }
    this.list(b, L.map((n, i) => { const app = APPS[n.app], r = app ? this.row(app.i, n.head, n.t, () => this.go(n.app), 0, 'msg1') : h('div', 'go msg1'); if (!app) { const i = h('span', 'ico'), d = h('span', 'lt'); i.innerHTML = BELL; d.append(h('b', '', n.head), h('small', '', n.t)); r.append(i, d); } if (!was[i]) r.classList.add('new'); r.append(h('em', '', since(n.at))); return r; }));
    notices.read(); this.drawn = this.sig();
  }

  // ---------------- search
  private hits(): Hit[] {
    const P = G.player.p, seen = new Set<string>(), L: Hit[] = Object.keys(APPS).map(k => ({ n: APPS[k].n, also: ABOUT[k]?.[1], sub: () => ABOUT[k]?.[0] ?? '', icon: APPS[k].i, go: () => this.go(k), app: k }));
    const far = (p: { x: number; z: number }) => Math.hypot(p.x - P.x, p.z - P.z); for (const p of [...STOPS, ...G.world.meta.places as { n: string; x: number; z: number }[], ...G.world.pois].sort((a, c) => far(a) - far(c))) { if (!p.n || seen.has(p.n)) continue; seen.add(p.n); L.push({ n: p.n, sub: () => `${miles(far(p))} away. Marks it on the map`, icon: PIN, go: () => { G.game.mark(p.x, p.z, p.n); this.win.close(); this.win.toast(`Marked ${p.n}`, 'note'); } }); }
    TRACKS.forEach((t, i) => L.push({ n: t.n, also: t.a, sub: () => `Song by ${t.a}`, icon: NOTE, go: () => { G.snd.play(i); this.go('howl'); } })); return L;
  }
  /** Apps, places and songs. With nothing typed it is every app from A to Z, so it is of use without a keyboard. */
  private search(b: HTMLElement) {
    const f = h('form', 'ah find'), k = this.tap('', BACK, () => this.go('')), q = h('input', 'fld'), out = h('div', 'pbox'), all = this.hits(), every = all.filter(t => t.app).sort((a, c) => a.n.localeCompare(c.n)), rest = all.filter(t => !t.app); k.type = 'button'; k.ariaLabel = k.title = 'Back'; q.maxLength = 40; q.placeholder = 'Apps, places, songs'; q.ariaLabel = 'Search the phone'; q.autocomplete = 'off'; q.spellcheck = false; q.enterKeyHint = 'go'; q.value = this.query; f.append(k, q); b.append(f, out);
    let L: Hit[] = []; const show = () => { L = this.query.trim() ? [...find(this.query, every), ...find(this.query, rest)] : every; out.replaceChildren(); if (L.length) this.list(out, L.map(t => this.row(t.icon, t.n, t.sub(), t.go))); else this.p(out, `Nothing called “${this.query.trim()}”.`); };
    q.oninput = () => { this.query = q.value; this.pg[this.app] = 0; show(); }; f.onsubmit = e => { e.preventDefault(); if (this.query.trim() && L[0]) { G.snd.ui('click'); L[0].go(); } }; show(); if (G.input.mode === 'keys') queueMicrotask(() => { if (q.isConnected) q.focus({ preventScroll: true }); }); else queueMicrotask(() => out.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }));
  }

  // ---------------- getting around it
  private buttons() { return this.el ? [...this.el.querySelectorAll<HTMLElement>('button:not(:disabled),input')].filter(q => q.offsetParent) : []; }
  private turn(d: number) { const P = this.el?.querySelectorAll<HTMLButtonElement>('.pgr button'), k = P?.[d < 0 ? 0 : P.length - 1]; if (!k || k.disabled) return false; k.click(); return true; }
  private flick(dx: number, dy: number) { if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.6) return; if (!this.turn(-Math.sign(dx)) && dx > 0 && this.app && !this.el?.querySelector('.pgr')) this.back(); }
  /** Arrows go to the nearest button that way, letters start a search, and Backspace goes back. */
  private key(e: KeyboardEvent) {
    if (!this.el || this.win.top !== 'phone' || G.input.capture || e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target as HTMLElement, typing = t.tagName === 'INPUT', K = G.input.keys, took = () => { e.preventDefault(); e.stopImmediatePropagation(); }, D = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as Record<string, [number, number]>)[e.code];
    if (D) {
      const [dx, dy] = D; if (typing && dx) return; took(); const L = this.buttons(), a = L.includes(document.activeElement as HTMLElement) ? document.activeElement as HTMLElement : null; if (!a) { L[0]?.focus(); return; }
      const o = box(a), M = L.filter(q => { const b = box(q); return q !== a && (b.x + b.w / 2 - o.x - o.w / 2) * dx + (b.y + b.h / 2 - o.y - o.h / 2) * dy > 2; }), i = towards(o, M.map(box), dx, dy); if (i >= 0) M[i].focus({ preventScroll: true }); else if (dx) this.turn(dx); else if (dy < 0 && !this.app && !e.repeat && K.phone === 'ArrowUp') this.win.close(); return;
    }
    if (typing) return; if (e.code === 'PageDown' || e.code === 'PageUp') { took(); this.turn(e.code === 'PageDown' ? 1 : -1); } else if (e.code === 'Backspace') { took(); this.back(); }
    else if (e.code === K.phone && !e.repeat) { took(); this.win.close(); } else if ((!this.app || this.app.startsWith('@')) && e.key.length === 1 && /[\p{L}\p{N}]/u.test(e.key) && !(e.code === K.mic && G.net.on)) { took(); this.query = this.app === '@find' ? this.query + e.key : e.key; this.go('@find'); const q = this.el.querySelector('input'); q?.focus(); q?.setSelectionRange(99, 99); }
  }
}
