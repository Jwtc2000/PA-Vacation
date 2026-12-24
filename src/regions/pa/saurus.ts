/** What guards the fuel station at Fifth and Lincoln in our town: a plum stegosaurus in a yellow rain hat. Our own animal and nobody's mascot. Metres, feet at y = 0, looking toward +z. */
import type { Kit } from '../../world/kit';

/** Tail to nose: how far along, how high, how thick. */
const SPINE = [[-1.5, .5, .04], [-1.15, .56, .1], [-.8, .7, .19], [-.4, .86, .32], [0, .88, .37], [.4, .72, .28], [.7, .56, .17], [.92, .5, .13], [1.1, .5, .15], [1.32, .45, .09]];
export function SAURUS(k: Kit) {
  const G = { c: '#74418c', g: .4 }, P = { c: '#ef8f3c', g: .45 }, H = { c: '#f0c22e', g: .3 };
  for (let i = 0; i + 1 < SPINE.length; i++) { const [a, y, r] = SPINE[i], [b, Y, R] = SPINE[i + 1], n = Math.max(2, Math.ceil(Math.hypot(b - a, Y - y) / Math.min(r, R) / .32)); for (let j = 0; j < n; j++) { const t = j / n; k.sph(r + (R - r) * t, { p: [0, y + (Y - y) * t, a + (b - a) * t], ...G }, 10); } }
  k.sph(.09, { p: [0, .45, 1.32], ...G }, 10);
  for (const [z, y, s] of [[-.95, .82, .17], [-.62, 1.06, .24], [-.26, 1.27, .31], [.12, 1.3, .32], [.45, 1.07, .24], [.7, .8, .16]]) k.box(.05, s, s, { p: [0, y, z], r: [Math.PI / 4, 0, 0], ...P }); // the plates
  for (const e of [-1, 1]) {
    for (const z of [-1.4, -1.22]) k.cyl(.005, .035, .3, { p: [e * .13, .62, z], r: [-.5, 0, e * -1.05], c: '#efe6cf', g: .4 }, 8);
    k.sph(.022, { p: [e * .128, .55, 1.18], c: '#f4f1e4', g: .3 }, 6); for (const [z, h] of [[-.34, .66], [.4, .5]]) { k.cyl(.14, .1, h, { p: [e * .22, h / 2, z], ...G }, 10); k.cyl(.11, .125, .08, { p: [e * .22, .04, z + .03], ...G }, 10); }
  }
  k.cyl(.23, .25, .025, { p: [0, .61, 1.06], r: [-.16, 0, 0], ...H }, 18); k.sph(.155, { p: [0, .62, 1.08], s: [1, .9, 1], ...H }, 12); // the rain hat
}
