/** Port Angeles's own phone apps. src/regions/campus.ts adds them once, when it takes the campus ones off. */
import { APPS, Phone } from '../../ui/phone';
import { glances } from './firstpage';
import { folkApp } from './folk/app';
import { guideApp } from './nature/guide';
import { journalApp } from './journal';
import { cardsApp } from './places';
import { gigsApp } from './work';
import { cab } from './duty';
import { harborApp } from './trade/app';

/** The parts of the phone an app draws with. */
interface Tools { ui: { close(): void }; list(b: HTMLElement, rows: HTMLElement[]): void; li(icon: null, t: string, sub: string, act?: [string, () => void]): HTMLElement }
type Page = (this: Tools, b: HTMLElement) => void;

export function townApps() {
  const P = Phone.prototype as unknown as Record<string, Page>; glances();
  APPS.cards = { n: 'Postcards', bg: '#f1f8fb', fg: '#0f2a35', ac: '#0f3b4c', i: '<svg viewBox="0 0 58 58" aria-hidden="true"><rect width="58" height="58" fill="#0f3b4c"/><rect x="9" y="16" width="40" height="27" rx="2" fill="#fbf7ec"/><path d="M12 36l9-11 6 6 7-9 12 14v4H12z" fill="#2f7a99"/><circle cx="18" cy="22" r="3" fill="#ff8a66"/></svg>' };
  APPS.gigs = { n: 'Gigs', bg: '#fdf6e8', fg: '#33240a', ac: '#8a5a12', i: '<svg viewBox="0 0 58 58" aria-hidden="true"><rect width="58" height="58" fill="#ffb020"/><path d="M22 20v-4a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4" fill="none" stroke="#33240a" stroke-width="3"/><rect x="10" y="20" width="38" height="25" rx="4" fill="#33240a"/><path d="M10 31h38" stroke="#ffb020" stroke-width="2.5"/><rect x="26" y="28" width="6" height="6" rx="1" fill="#ffb020"/></svg>' };
  APPS.trade = { n: 'Harbor', bg: '#eef6f4', fg: '#12302f', ac: '#1f6f6a', i: '<svg viewBox="0 0 58 58" aria-hidden="true"><rect width="58" height="58" fill="#1f6f6a"/><path d="M10 27c6-9 18-11 27-2l10-8v20l-10-8c-9 9-21 7-27-2z" fill="#eef6f4"/><circle cx="19" cy="25" r="2" fill="#1f6f6a"/><path d="M8 46c4-3 7-3 11 0s7 3 11 0 7-3 11 0 6 2 9 0" fill="none" stroke="#ffd95e" stroke-width="3" stroke-linecap="round"/></svg>' };
  P.a_trade = function (b) { harborApp(this as unknown as Parameters<typeof harborApp>[0], b); };
  guideApp(); journalApp(); folkApp();
  P.a_gigs = function (b) { gigsApp(b, rows => this.list(b, rows), (...a) => this.li(...a), () => this.ui.close()); };
  const uber = P.a_uber; P.a_uber = function (b) { if (!cab.app(b, rows => this.list(b, rows), (...a) => this.li(...a), () => this.ui.close())) uber.call(this, b); };
  P.a_cards = function (b) { cardsApp(b, rows => this.list(b, rows), (...a) => this.li(...a), () => this.ui.close()); };
}
