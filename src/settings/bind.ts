/** Giving an action another key or controller button. Whatever had it takes the old one in exchange, so no two actions ever share. */
import type { Action } from '../core/input';

/** now: every action's button. own: the player's changes, which are saved. */
export function bind<V extends string | number>(now: Partial<Record<Action, V>>, own: Partial<Record<Action, V>>, a: Action, to: V, none?: V) {
  const old = now[a], other = (Object.keys(now) as Action[]).find(q => q !== a && now[q] === to);
  if (other) { const give = old ?? none; if (give !== undefined) now[other] = own[other] = give; } now[a] = own[a] = to; return other;
}
/** The controller's Menu button always opens the menu, so there is always a way back to the settings. */
export const FIXED = 9;
