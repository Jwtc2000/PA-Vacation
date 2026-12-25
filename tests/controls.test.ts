// The controller's way around windows and the touch stick (src/controls/).
import { towards, type Box } from '../src/controls/pad';
import { buttons, tilt } from '../src/controls/touch';
import { moreList } from '../src/controls/more';
import { wheelFor } from '../src/controls/pinch';
import { echo, saysXbox, xboxSettings } from '../src/controls/console';
import { keyRows, typed } from '../src/controls/typing';
import { ACTIONS, PAD, type Action } from '../src/core/input';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, b = (x: number, y: number, w = 100, h = 30): Box => ({ x, y, w, h });

/** In a list the D-pad goes to the next line, and from the last line round to the first. */
export function listMovesAndWraps() { const L = [b(0, 0), b(0, 40), b(0, 80)]; ok(towards(L[0], L, 0, 1) === 1, 'down'); ok(towards(L[2], L, 0, -1) === 1, 'up'); ok(towards(L[2], L, 0, 1) === 0, 'did not come round'); ok(towards(L[1], L, 1, 0) === -1, 'moved sideways in a column'); }
/** In two columns, down stays in the column even when the other one has something nearer. */
export function columnsStayInLine() { const L = [b(0, 0), b(200, 0), b(200, 35), b(0, 90)]; ok(towards(L[0], L, 0, 1) === 3, 'left its column'); ok(towards(L[0], L, 1, 0) === 1, 'did not go across'); }
/** Sideways goes to the next box on the same line, not to a wide one just above that is nearer. */
export function sidewaysStaysOnItsLine() { const L = [b(0, 0, 310, 44), b(0, 56, 150, 80), b(160, 56, 150, 80)]; ok(towards(L[1], L, 1, 0) === 2, 'left its line'); ok(towards(L[1], L, 0, -1) === 0, 'up'); }
/** The stick rests in the middle, is full at its edge, and runs well past it. */
export function stickTilts() { ok(tilt(3, 0).x === 0, 'no dead spot'); const f = tilt(0, -52); ok(Math.abs(f.y + 1) < 1e-9 && !f.run, 'edge is not full tilt'); const r = tilt(0, -200); ok(Math.abs(r.y + 1) < 1e-9 && r.run, 'no run'); ok(tilt(0, 0).x === 0, 'NaN at rest'); }
/** A car always has both pedals and a way out; on foot, grabbing is only offered when there is something to grab. */
export function buttonsFollowThePlayer() { const c = buttons({ mode: 'vehicle', kind: 'car' }); ok(!!c.gas && !!c.brake && !!c.ride, 'car'); ok(!buttons({ mode: 'foot' }).sab && !!buttons({ mode: 'foot', sab: 'Pick up a cone' }).sab, 'grab'); ok(buttons({ mode: 'foot', held: true }).sab === 'Throw', 'throw'); const f = buttons({ mode: 'foot', fly: true }); ok(!!f.jump && !!f.walk && !!f.fly, 'flying needs up, down and a way to stop'); }
/** No two actions share a controller button, and what has none is in More actions. */
export function everythingCanBeReached() {
  const used = Object.values(PAD); ok(new Set(used).size === used.length, 'two actions on one button'); ok(PAD.crouch === 1, 'B is for crouching, and going back in menus');
  const more = new Set<string>([...moreList(true, true), ...moreList(false, true)]), stick = ['fwd', 'back', 'left', 'right']; for (const a of Object.keys(ACTIONS) as Action[]) ok(PAD[a] !== undefined || more.has(a) || stick.includes(a), `${a} cannot be reached`);
}
/** Spreading two fingers to twice as far apart doubles the map's zoom. */
export function pinchDoubles() { ok(Math.abs(Math.exp(-wheelFor(2) * .0013) - 2) < 1e-9, 'not twice'); }
/** Edge on an Xbox is told from Edge on a computer, and only the console starts on low graphics. */
export function knowsAnXbox() {
  const pc = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0', x = pc.replace('x64)', 'x64; Xbox; Xbox One)');
  ok(saysXbox(x, false) && !saysXbox(pc, false), 'user agent'); ok(saysXbox(pc, true) && saysXbox(pc, false, '?xbox'), 'property or address'); ok(xboxSettings(true).quality === 'low' && !('quality' in xboxSettings(false)), 'graphics');
}
/** A key that comes with a controller button is that button again. Letters, and keys pressed on their own, are a keyboard. */
export function padKeysCountOnce() { const k = (code: string) => ({ code, key: code }); ok(echo(k('ArrowUp'), true) && echo(k('Enter'), true) && echo(k('Escape'), true), 'counted twice'); ok(!echo(k('ArrowUp'), false) && !echo(k('KeyW'), true), 'a real key was dropped'); ok(echo({ code: '', key: 'GamepadA' }, false), 'gamepad key'); }
/** Writing with a controller: no longer than the box allows, and only digits where digits are asked for. */
export function typesWithAController() { ok(typed('ab', 'c', 3) === 'abc' && typed('abc', 'd', 3) === 'abc' && typed('abc', 'd', -1) === 'abcd', 'length'); ok(typed('abc', '⌫', 3) === 'ab' && typed('', '⌫', 3) === '', 'delete'); ok(/^\d+$/.test(keyRows(true).join('')) && new Set(keyRows(false).join('')).size === 50, 'keys'); }
