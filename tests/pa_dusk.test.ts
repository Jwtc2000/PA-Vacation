import { evening } from '../src/regions/pa/dusk';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

/** The extra light on the distant land is gone by day, strongest at dusk and never jumps. */
export function eveningLightComesAndGoes() {
  const at = (up: number) => { const c = evening(up); return c.r + c.g + c.b; }; let was = at(-1);
  ok(at(.35) === 0 && at(1) === 0, 'light by day'); ok(at(-1) > .3, 'dark at night'); ok(at(0) > at(-1), 'no dusk');
  for (let u = -1; u <= 1; u += .005) { const v = at(u); ok(Math.abs(v - was) < .06, `jumps at ${u}`); was = v; }
}
