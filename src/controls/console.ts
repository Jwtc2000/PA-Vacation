/** Whether the game runs in Edge on an Xbox, and what it does differently there (xbox.ts). No imports, so core/input.ts and the tests can use it. */
/** Told by the browser's name, or by a property only that browser is known for. ?xbox pretends, to try this on a computer. */
export const saysXbox = (ua: string, prop: boolean, query = '') => prop || /\bxbox\b/i.test(ua) || new URLSearchParams(query).has('xbox');
export const isXbox = (() => { try { return saysXbox(navigator.userAgent, 'gamepadInputEmulation' in navigator, location.search); } catch { return false; /* no browser: tests */ } })();
/** What an Xbox starts with, until its player saves settings of their own. The browser gets a small share of the console, and players of other games report crashes at high detail. */
export const xboxSettings = (on = isXbox) => on ? { quality: 'low' as const, view: 560, fpsCap: 60 } : {};
/** Edge may send the D-pad, A, B and Menu as keys as well. With the button itself down, the key is the same press a second time. */
export const echo = (e: { code: string; key: string }, padDown: boolean) => /^Gamepad/.test(e.code || e.key) || (padDown && /^(Arrow|Enter|NumpadEnter|Space|Escape|Tab|Page|GoBack|BrowserBack| $)/.test(e.code || e.key));
