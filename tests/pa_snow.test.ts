// Snow in Port Angeles: when it must fall, how it settles, and which reports mean snow.
import { fromNws, fromWmo } from '../src/regions/live';
import { MELT, mustSnow, SETTLE, settle, settled } from '../src/regions/pa/snow';
import { regionOf } from '../src/core/region';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const PA = regionOf('pa'), UW = regionOf('uw'), H = 3600000, MIDNIGHT = Date.UTC(2026, 11, 25, 8); // Christmas begins in Port Angeles

/** All of December 25 by the clock in Port Angeles, alone or online, every year; not a second either side; never on the campus. */
export function itSnowsAllChristmasDay() {
  for (const online of [false, true]) {
    for (let h = 0; h < 24; h += .5) ok(mustSnow(PA, online, MIDNIGHT + h * H), `online ${online}, ${h} h into Christmas`);
    ok(mustSnow(PA, online, MIDNIGHT + 24 * H - 1000) && !mustSnow(PA, online, MIDNIGHT - 1000) && !mustSnow(PA, online, MIDNIGHT + 24 * H), 'the edges of the day'); ok(mustSnow(PA, online, Date.UTC(2031, 11, 25, 20)), 'another year');
    ok(!mustSnow(UW, online, MIDNIGHT + 12 * H), 'the campus'); ok(!mustSnow(PA, online, Date.UTC(2026, 11, 25, 7)), 'Christmas in Greenwich, still the 24th here');
  }
}
export function christmasArrivalsFindSnowOnTheGround() { ok(settled(PA, true, MIDNIGHT) === 0 && settled(PA, true, MIDNIGHT + H) === 1 && settled(PA, false, MIDNIGHT + 20 * H) === 1 && settled(PA, true, MIDNIGHT - H) === 0, 'settled'); }
export function snowSettlesAndMelts() {
  let c = 0; for (let t = 0; t < SETTLE / 2; t++) c = settle(c, 1, 0, 0, 1); ok(Math.abs(c - .5) < .01, `half way: ${c}`); for (let t = 0; t < SETTLE; t++) c = settle(c, 1, 0, 0, 1); ok(c === 1, `covered: ${c}`);
  for (let t = 0; t < MELT / 2; t++) c = settle(c, 0, 0, 0, 1); ok(Math.abs(c - .5) < .01, `half melted: ${c}`); ok(settle(.5, 0, 1, 0, 10) < settle(.5, 0, 0, 0, 10), 'rain melts it sooner'); for (let t = 0; t < MELT; t++) c = settle(c, 0, 0, 0, 1); ok(c === 0, `bare: ${c}`);
  ok(settle(0, 0, 0, 1, .02) === 1, 'what had already settled');
}
export function snowReportsMeanSnow() {
  for (const w of ['snow', 'snow_showers', 'snow_grains', 'snow_pellets', 'ice_pellets']) ok(fromNws({ presentWeather: [{ intensity: 'light', weather: w }], textDescription: '' }) === 'snow', w);
  for (const t of ['Light Snow', 'Heavy Snow', 'Light Rain and Snow', 'Snow and Fog/Mist', 'Wintry Mix']) ok(fromNws({ textDescription: t }) === 'snow', t);
  for (const c of [71, 73, 75, 77, 85, 86]) ok(fromWmo(c) === 'snow', `code ${c}`); for (const c of [63, 65, 66, 67, 81, 82, 95, 96, 99]) ok(fromWmo(c) === 'rain', `code ${c}`); ok(fromNws({ textDescription: 'Heavy Rain' }) === 'rain' && fromNws({ textDescription: 'Freezing Rain' }) === 'rain', 'rain is still rain');
}
