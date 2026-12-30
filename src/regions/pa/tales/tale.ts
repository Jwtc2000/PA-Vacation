/** Stories from Port Angeles's own past. What each file here shares: how far a story has got (kept in the save's stats as 'tale:' + id, so it can be done over several visits),
 *  the person who tells it, what it pays, and its row in the Gigs app. The history is real, with sources in docs/pa-history.md; the people telling it are made up.
 *  Local to each player. */
import type { Prompt } from '../../../game/game';
import { G } from '../../../core/ctx';
import { usd } from '../../../game/econ';
import type { Look } from '../../../npc/chars';
import { h } from '../../../ui/dom';
import type { Mark } from '../town';

export interface Spot { x: number; z: number }
/** Where to go next, its name on the map, and what to do there. */
export interface Step extends Spot { n: string; t: string }
export interface Teller { id: string; n: string; look: () => Look }
/** The color of a story on the maps, and what each one pays. */
export const COLOR = '#ff8f6b', PAY = 220, ALL = 400;
export const away = (q: Spot) => Math.hypot(q.x - G.player.p.x, q.z - G.player.p.z);

/** One conversation or story scene at a time, over all the stories. */
let talking = false;
export abstract class Tale {
  abstract id: string; abstract n: string; abstract teller: Teller; /** The step number that means it is over. */ abstract done: number; /** What really happened, in a line or two. */ abstract fact: string;
  /** Whether a job or a race has the player busy. Set by tales.ts, since importing them here would go round in a circle. */ static elsewhere = () => false;
  private box?: HTMLElement; private seen = '';
  get at() { return G.s.stats['tale:' + this.id] ?? 0; }
  get over() { return this.at >= this.done; }
  protected stat(k: string) { return G.s.stats[`tale:${this.id}:${k}`] ?? 0; }
  protected keep(k: string, v: number) { G.s.stats[`tale:${this.id}:${k}`] = v; }
  /** Where the teller stands at this step. */ abstract where(): Spot & { yaw: number };
  abstract next(): Step | null;
  /** Prompts at this step; the teller's own words are asked for through talk(). */ abstract offers(L: Prompt[]): void;
  /** Puts things where this step has them. */ stage() { const w = this.where(); G.crowd.setActor({ id: 'tale-' + this.id, name: this.teller.n, look: this.teller.look(), x: w.x, z: w.z, yaw: w.yaw, anim: 'Idle_Loop' }); }
  init() { this.stage(); }
  /** Went online or came back: the other save has its own place in the story. */ swapped() { this.stage(); }
  update(_dt: number) { /* most steps wait for the player */ }
  marks(): Mark[] { const n = this.next(); return n ? [{ x: n.x, z: n.z, n: n.n, c: COLOR }] : []; }
  prompts(L: Prompt[]) {
    if (talking) return; if (this.over) { if (G.player.mode === 'foot' && away(this.where()) < 3) this.ask(L, () => this.say([`them|${this.fact}`])); return; } this.offers(L);
  }
  protected ask(L: Prompt[], f: () => Promise<unknown>) { L.push({ label: `Talk to ${this.teller.n.split(' ')[0]}`, go: () => void this.scene(f), d: -5 }); }
  protected async scene(f: () => Promise<unknown>) { if (talking) return; talking = true; try { await f(); } finally { talking = false; } }
  protected say(lines: string[], opts?: string[]) { return G.ui.dialogue(lines, this.teller.n, opts); }
  protected go(at: number) {
    G.s.stats['tale:' + this.id] = at; this.stage(); const n = this.next(); if (n) G.game.mark(n.x, n.z, n.n); else if (G.s.waypoint) { G.s.waypoint = null; G.game.reroute(); } void G.game.save();
  }
  /** Ends the story: pay, XP, and the true part of it. */
  protected finish(title: string) {
    this.go(this.done); const r = G.econ.reward('job', 'pa:tale:' + this.id); G.econ.money(PAY, this.n, 'tale:' + this.id); G.ui.banner(title, `${this.fact}\n+${r.xp} XP, +${usd(r.money + PAY)}`, true);
  }
  /** The small box at the top left, or nothing. */
  protected hud(head = '', big = '', sub = '') {
    const s = [head, big, sub].join('|'); if (s === this.seen) return; this.seen = s; if (!this.box) { this.box = h('div', 'race sh'); this.box.style.cssText = 'padding:8px 14px;border-radius:10px;background:rgba(18,40,50,.55)'; document.getElementById('ui')!.append(this.box); }
    this.box.style.display = head ? '' : 'none'; if (head) this.box.replaceChildren(h('small', '', head), h('b', '', big), h('small', '', sub));
  }
}
