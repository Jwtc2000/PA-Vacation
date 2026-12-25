/** Friends, blocking and reporting, as the player sees them. The server keeps the lists (server/social.js); this asks for them, shows them and answers requests. */
import { G } from '../core/ctx';
import { REGION } from '../core/region';
import type { Info } from '../net/net';
import { btn, h } from '../ui/dom';
import { face } from '../ui/social';
import { WORDS } from '../regions/words';
import { penalty, type Penalty } from './penalty';

export interface Friend { ref: string; name: string; on: boolean; /** Set when they are on this very server. */ pid?: string; /** Set when they can be joined. */ code?: string }
interface List { ok: boolean; friends: Friend[]; blocks: { ref: string; name: string }[]; /** Who here this player has blocked. */ hide?: string[] }
type Msg = { op: 'hide'; pid: string } | { op: 'show'; pid: string } | { op: 'ask'; pid: string; name: string } | { op: 'friends'; name?: string } | Penalty;
/** Reasons for a report, in the order they are offered. The ids are the server's (WHY in server/social.js). */
export const REASONS: [string, string][] = [['harassment', 'Harassment or bullying'], ['threats', 'Threats or danger to someone'], ['hate', 'Hate speech'], ['sexual', 'Sexual content'], ['private', 'Sharing someone’s private details'], ['voice', 'Abuse in voice chat'], ['underage', 'This player seems to be under 18'], ['cheating', 'Cheating'], ['other', 'Something else']];
const tone = REGION.id === 'pa' ? 'Meet at City Pier?' : 'Meet up?';
/** Lines to say with one press. */
export const QUICK = ['Hi!', 'Follow me', 'Want a ride?', tone, 'Race you!', 'Nice!', 'Thanks!', 'Be right back', 'Bye!'];

class Friends {
  list: List = { ok: false, friends: [], blocks: [] }; private asked = new Set<string>(); private wants = new Map<string, string>(); /** How many people here have asked and wait for an answer. */ get waiting() { return [...this.wants.keys()].filter(p => G.net.members.has(p)).length; }
  /** Fetches the lists again and redraws whatever shows them. */
  async load() { const r = await G.net.social({ op: 'list', region: REGION.id }) as unknown as List; if (r.ok) { this.list = r; for (const p of r.hide ?? []) G.others?.hide(p, true); G.ui?.soc.again(); } return this.list; }
  /** The lists before a seat is taken, for the server list. */
  async hello() { const r = await G.net.hello() as unknown as List; if (r.ok) this.list = r; return this.list; }
  recv(d: Msg) {
    if (d.op === 'warn' || d.op === 'mute' || d.op === 'unmute') penalty(d); else if (d.op === 'hide') G.others?.hide(d.pid, true); else if (d.op === 'show') G.others?.hide(d.pid, false);
    else if (d.op === 'ask') { this.wants.set(d.pid, d.name); G.snd.ui('found'); G.ui.soc.say(null, `${d.name} wants to be friends.`, { t: 'Accept', go: () => void this.add({ pid: d.pid, name: d.name }), on: () => this.wants.has(d.pid) && G.net.members.has(d.pid) }); G.ui.soc.again(); }
    else { if (d.name) { G.snd.ui('found'); G.ui.toast(`You and ${d.name} are now friends`); } void this.load(); }
  }
  /** A new seat: nobody has asked anybody yet. */
  seated() { this.asked.clear(); this.wants.clear(); void this.load(); }
  of(pid: string) { return this.list.friends.find(f => f.pid === pid); }
  async add(m: { pid: string; name: string }) {
    const r = await G.net.social({ op: 'friend', pid: m.pid }); if (!r.ok) { G.ui.toast(r.err === 'who' ? `${m.name} cannot add friends on this device` : r.err === 'full' ? 'One of you has no room for more friends' : 'That did not work. Try again.', 'warn'); return; }
    this.wants.delete(m.pid); if (r.friends) { G.ui.toast(`You and ${m.name} are now friends`); await this.load(); } else { this.asked.add(m.pid); G.ui.toast(`Asked ${m.name}`, 'note'); G.ui.soc.again(); }
  }
  async remove(f: Friend) { if (await G.ui.choose(`Remove ${f.name} from your friends?`, ['Remove', 'Keep']) !== 0) return; await G.net.social({ op: 'unfriend', ref: f.ref }); await this.load(); }
  async block(m: Info, on: boolean) { const r = await G.net.social({ op: on ? 'block' : 'unblock', pid: m.pid }); /* without a key on either side it still works for this visit */ G.others.hide(m.pid, on); if (!r.ok && on) G.ui.toast(`${m.name} is blocked until you leave`, 'note'); else G.ui.toast(on ? `${m.name} is blocked. You will not see them, and neither of you gets the other’s chat or voice.` : `${m.name} is no longer blocked`, 'note'); await this.load(); G.ui.soc.again(); }
  async unblock(b: { ref: string; name: string }) { await G.net.social({ op: 'unblock', ref: b.ref }); await this.load(); }
  /** The buttons for one person on this server. */
  buttons(m: Info): HTMLElement[] {
    const L: HTMLElement[] = []; if (!this.of(m.pid) && !G.others.blocked.has(m.pid)) { const b = btn(this.wants.has(m.pid) ? 'Accept' : this.asked.has(m.pid) ? 'Asked' : 'Add', () => void this.add(m), 'mini2'); b.title = this.wants.has(m.pid) ? 'Become friends' : 'Ask to be friends'; b.disabled = this.asked.has(m.pid) && !this.wants.has(m.pid); L.push(b); }
    const r = btn('Report', () => this.report(m), 'mini2'); r.title = 'Tells whoever runs this server'; L.push(r); return L;
  }
  report(m: Info) {
    const { b } = G.ui.paper('report', `Report ${m.name}`, true), g = h('div', 'pm'), note = h('input', 'fld'); note.maxLength = 300; note.placeholder = 'Anything to add? (optional)'; note.ariaLabel = 'Anything to add'; note.autocomplete = 'off';
    const send = async (why: string) => { const r = await G.net.social({ op: 'report', pid: m.pid, why, note: note.value }); G.ui.dropTop(); if (!r.ok) { G.ui.toast(r.err === 'slow' ? 'You have sent a lot of reports. Try again later.' : 'Could not send the report. They may have left.', 'warn'); return; } if (!G.others.blocked.has(m.pid) && await G.ui.choose('Thank you. The report was sent.', [`Block ${m.name} too`, 'Close']) === 0) await this.block(m, true); };
    b.append(h('p', 'sub', 'Their last lines of chat go with it. They are not told who reported them. If someone is in danger, call 911 first.'), note, g); for (const [k, t] of REASONS) g.append(btn(t, () => void send(k), 'btn alt'));
  }
  /** The Friends page of the People app. li is the phone's own row. */
  page(li: (icon: HTMLElement | null, t: string, sub: string, act?: [string, () => void]) => HTMLElement): HTMLElement[] {
    const { friends, blocks } = this.list, more = (r: HTMLElement, t: string, f: () => void) => { r.append(btn(t, f, 'pb l')); return r; };
    const F = friends.map(f => more(li(face(f.name), f.name, f.pid && G.net.members.has(f.pid) ? 'Here with you' : f.code ? `On ${WORDS.one} ${f.code}` : f.on ? 'Online' : 'Offline', f.pid && G.net.members.has(f.pid) ? ['Find', () => { const o = G.others.map.get(f.pid!); if (o) { G.game.mark(o.x, o.z, f.name); G.ui.close(); } }] : f.code ? ['Join', () => void this.join(f)] : undefined), 'Remove', () => void this.remove(f)));
    return [...F, ...blocks.map(b => li(face(b.name), b.name, 'Blocked', ['Unblock', () => void this.unblock(b)]))];
  }
  private async join(f: Friend) { G.ui.closeAll(); const e = await G.ui.soc.join({ code: f.code }); if (e && e !== 'left') G.ui.toast(`Could not join ${f.name}`, 'warn'); else G.ui.show(true); }
}
export const friends = new Friends();
