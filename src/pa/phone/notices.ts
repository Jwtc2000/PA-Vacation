/** What the phone remembers of the messages that slide past at the edge of the screen, so one missed while driving can still be read. src/ui/ui.ts passes them on. Kept for this visit only. */
export interface Notice { head: string; t: string; at: number; /** The app it belongs to, or ''. */ app: string; read: boolean }
export const MOST = 40;
/** Headings of messages that only matter while you do what they are about: controls, races, a bus's next stop, a passenger's complaints, police stars. */
const PASSING = /^(race|how to|creative|flying|controller connected|on the roof|clam transit|your passenger|in the chair|★.*)$/i, FUSS = /^(too far away|this photo point|you left|you walked away)/i;
/** Which app has more, by heading. */
const ABOUT: [RegExp, string][] = [[/today|welcome back|^done$|all done|festival|firework|salmon|sledding/i, 'today'], [/^level \d/i, 'wallet'], [/^found$/i, 'maps'], [/friend/i, 'people'], [/orca|pool|hike|trail|field guide/i, 'guide']];

class Notices {
  list: Notice[] = []; /** Called when something came in or was read. */ changed?: () => void;
  get fresh() { return this.list.filter(n => !n.read).length; }
  hear(t: string, head = '', kind = '', now = Date.now()) {
    if (!head || kind === 'warn' || PASSING.test(head) || FUSS.test(t)) return; const last = this.list[0]; if (last?.head === head && last.t === t) { last.at = now; return; }
    this.list.unshift({ head, t, at: now, app: ABOUT.find(([r]) => r.test(head))?.[1] ?? '', read: false }); this.list.length = Math.min(MOST, this.list.length); this.changed?.();
  }
  /** Of the big words across the middle, only a new level and a finished day are worth keeping. */
  banner(t: string, s: string) { if (/^Level \d|^All done for today/.test(t)) this.hear(s, t); }
  read(n?: Notice) { for (const q of n ? [n] : this.list) q.read = true; this.changed?.(); }
  clear() { this.list.length = 0; this.changed?.(); }
}
export const notices = new Notices();
export const since = (at: number, now = Date.now()) => { const m = Math.floor((now - at) / 60000); return m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ago`; };
