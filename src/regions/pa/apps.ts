/** Port Angeles's own phone apps. src/regions/campus.ts adds them once, when it takes the campus ones off. */
import { APPS, Phone } from '../../ui/phone';
import { cardsApp } from './places';

/** The parts of the phone an app draws with. */
interface Tools { ui: { close(): void }; list(b: HTMLElement, rows: HTMLElement[]): void; li(icon: null, t: string, sub: string, act?: [string, () => void]): HTMLElement }
type Page = (this: Tools, b: HTMLElement) => void;

export function townApps() {
  const P = Phone.prototype as unknown as Record<string, Page>;
  APPS.cards = { n: 'Postcards', bg: '#f1f8fb', fg: '#0f2a35', ac: '#0f3b4c', i: '<svg viewBox="0 0 58 58" aria-hidden="true"><rect width="58" height="58" fill="#0f3b4c"/><rect x="9" y="16" width="40" height="27" rx="2" fill="#fbf7ec"/><path d="M12 36l9-11 6 6 7-9 12 14v4H12z" fill="#2f7a99"/><circle cx="18" cy="22" r="3" fill="#e8c547"/></svg>' };
  P.a_cards = function (b) { cardsApp(b, rows => this.list(b, rows), (...a) => this.li(...a), () => this.ui.close()); };
}
