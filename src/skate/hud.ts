/** What a skater sees of the score: the combo, the special and slow-motion meters, and the balance needle. */
import type { AccessibilityConfig, Balance, ComboSnapshot, Meter, ScoreRules } from './contracts';

/** The last few tricks of a combo as text, newest last. */
export function comboText(c: ComboSnapshot, rules: Pick<ScoreRules, 'trick'>, keep = 6) {
  const L = c.links.slice(-keep).map(l => { const turn = Math.abs(l.spin) * 90; return `${l.stance === 'switch' ? 'Switch ' : ''}${turn >= 180 ? turn + ' ' : ''}${rules.trick(l.trick)?.n ?? l.trick}`; });
  return (c.count > keep ? '… ' : '') + L.join(' + ');
}
const CSS = `#ui .skh{position:absolute;left:50%;top:calc(58px + env(safe-area-inset-top));transform:translateX(-50%);width:min(620px,calc(100vw - 32px));text-align:center;color:#fff;font-family:var(--disp,sans-serif);text-shadow:0 1px 3px #0b2530,0 0 12px #0b2530aa;pointer-events:none}
#ui .skh b{display:block;font-size:30px;line-height:1.1;font-weight:800;font-variant-numeric:tabular-nums}#ui .skh p{margin:2px 0 6px;font-size:15px;line-height:1.35;font-weight:600;text-wrap:balance}
#ui .skh.won b{color:var(--gold,#ff8a66)}#ui .skh.lost b,#ui .skh.lost p{opacity:.65;text-decoration:line-through}
#ui .skm{height:7px;width:190px;margin:5px auto 0;border-radius:4px;background:#0b2530b8;overflow:hidden}#ui .skm i{display:block;height:100%;width:100%;transform-origin:left;background:#a9d3d6}#ui .skm.full i{background:var(--gold,#ff8a66)}#ui .skm.slow{height:4px}#ui .skm.slow i{background:#fff}
#ui .skb{position:absolute;left:50%;top:58%;width:170px;height:12px;margin:-6px 0 0 -85px;border-radius:7px;background:linear-gradient(90deg,#a63a22,#0b2530c0 30%,#0b2530c0 70%,#a63a22);border:2px solid #fff;pointer-events:none}#ui .skb i{position:absolute;left:50%;top:-6px;width:4px;height:20px;margin-left:-2px;border-radius:2px;background:#fff;box-shadow:0 0 0 1px #0b2530}#ui .skb.v{transform:rotate(-90deg);left:calc(50% + 110px)}
@media (max-height:520px){#ui .skh{top:8px;width:min(320px,40vw)}#ui .skh b{font-size:22px}#ui .skh p{font-size:12px}}`;
const el = (c: string, up: HTMLElement, tag = 'div') => { const e = document.createElement(tag); e.className = c; up.append(e); return e; };
export class SkateHud {
  private box: HTMLElement; private score: HTMLElement; private names: HTMLElement; private special: HTMLElement; private slow: HTMLElement; private bal: HTMLElement; private css: HTMLStyleElement; private stay = 0; private was = '';
  constructor(ui: HTMLElement) {
    this.css = document.createElement('style'); this.css.textContent = CSS; document.head.append(this.css); this.box = el('skh', ui); this.score = el('', this.box, 'b'); this.names = el('', this.box, 'p'); this.box.hidden = true; const meter = (c: string) => { const m = el('skm ' + c, this.box); el('', m, 'i'); return m; }; this.special = meter(''); this.slow = meter('slow'); this.bal = el('skb', ui); el('', this.bal, 'i'); this.bal.hidden = true;
  }
  private text(e: HTMLElement, t: string) { if (e.textContent !== t) e.textContent = t; }
  private fill(m: HTMLElement, k: number) { (m.firstElementChild as HTMLElement).style.transform = `scaleX(${k.toFixed(3)})`; }
  update(dt: number, c: ComboSnapshot, worth: number, rules: ScoreRules, balance: Balance | null, meter: Meter | null, slow: { left: number; on: boolean }, show: AccessibilityConfig['hud'], hidden: boolean) {
    this.box.hidden = hidden; this.bal.hidden = hidden || !show.balance || !balance; if (hidden) return;
    const now = c.status + c.from; if (now !== this.was) { this.was = now; this.stay = 2.4; } else if (c.status !== 'open') this.stay -= dt; const live = c.count > 0 && c.status !== 'none' && (c.status === 'open' || this.stay > 0);
    this.score.hidden = !show.score || !live; this.names.hidden = !show.trickNames || !live; this.box.classList.toggle('won', c.status === 'banked'); this.box.classList.toggle('lost', c.status === 'lost');
    if (live) { const n = (v: number) => v.toLocaleString('en-US'); this.text(this.score, c.status === 'open' ? `${n(Math.round(worth / Math.max(1, c.mult)))} × ${Math.max(1, c.mult)}` : c.status === 'banked' ? n(c.total) : 'Lost it'); this.text(this.names, comboText(c, rules)); }
    this.special.hidden = !show.special; this.special.classList.toggle('full', c.special >= 1000); this.fill(this.special, c.special / 1000); this.slow.hidden = !slow.on; this.fill(this.slow, slow.left / 1000);
    if (balance && show.balance) { this.bal.classList.toggle('v', meter === 'manual'); (this.bal.firstElementChild as HTMLElement).style.transform = `translateX(${(Math.max(-1, Math.min(1, balance.at)) * 82).toFixed(1)}px)`; }
  }
  remove() { this.box.remove(); this.bal.remove(); this.css.remove(); }
}
