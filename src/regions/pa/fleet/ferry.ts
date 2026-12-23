/** The ferry to Victoria: a parody of the 1959 car ferry that really sails from Port Angeles. Shape, colours and proportions follow freely licensed
 *  photographs of it on Wikimedia Commons (104 m long, 22 m wide); the name is made up and there is no company mark. */
import * as THREE from 'three';
import { Kit, KM } from '../../../world/kit';
import { deckAt, GLASS, half, house, hull, pole, quad, rails, windows, type Hull } from './hull';

export const FERRY = { name: 'Sockeye', port: 'Port Angeles', L: 104, B: 22 } as const;
const W = '#f1f2ee', GREY = '#aab1aa', RED = '#6e2622', BLACK = '#17181a', DECK = '#6f7674';
const H: Hull = { L: 104, B: 22, draft: 3.8, bands: [[2.4, BLACK], [4.1, RED], [9.4, GREY], [10.6, W]], bow: 3.2, taper: .36, aft: .12, tran: .86, rake: 9, deck: DECK, rail: 1.1, g: .42 };
/** The promenade deck, amidships. */
export const PROM = 9.5;
export function ferryGeo() {
  const k = new Kit(), w = (i: number) => (z: number) => half(H, z / 104 + .5, 1) - i; hull(k, H, 30);
  // car doors: the stern door the cars drive in by, and the side door near the bow
  k.box(11, 5, .12, { p: [0, 6.2, -52.02], c: '#8f9690' }); for (let i = 0; i < 5; i++) k.box(11, .1, .16, { p: [0, 4.2 + i, -52.04], c: '#7a817c' });
  for (const s of [1, -1]) { for (let i = 0; i < 3; i++) k.box(.16, 1.1, 2, { p: [s * w(-.02)(-45 + i * 3.1), 5.4, -45 + i * 3.1], ...GLASS }); for (let i = 0; i < 9; i++) k.cyl(.3, .3, .3, { p: [s * (w(.02)(-34 + i * 6.4)), 7.2, -34 + i * 6.4], r: [0, 0, Math.PI / 2], ...GLASS }, 10); for (let i = 0; i < 16; i++) k.box(.26, 1.5, .3, { p: [s * w(.02)(-40 + i * 4.2), 3.3, -40 + i * 4.2], c: '#5c1f1c' }); }
  // promenade cabin with its long window strip, the aft lounge and the open sun deck behind it
  const a = house(k, H, -31, 18, 2.3, PROM, 12.9, { c: W }); windows(k, a, -30, 17, 10.9, 12.1, 2.1, .35); house(k, H, -33, 21, .7, 12.9, 13.15, { c: '#dcdfda' }); for (let i = 0; i < 17; i++) for (const s of [1, -1]) pole(k, [s * w(.9)(-30 + i * 3), PROM, -30 + i * 3], [s * w(.9)(-30 + i * 3), 12.9, -30 + i * 3], .06, { c: W }, 5);
  const l = house(k, H, -24, -8, 2.6, 13.15, 16.1, { c: W }, [2, 0]); windows(k, l, -20.5, -9, 14.4, 15.5, 1.5, .3); house(k, H, -23, -7, 1.9, 16.1, 16.35, { c: '#dcdfda' }); k.box(12, .25, 9, { p: [0, 16.4, -30], c: '#262a2c' }); for (const x of [-5.6, 5.6]) for (const z of [-34, -26]) pole(k, [x, 13.1, z], [x, 16.4, z], .08, { c: W });
  rails(k, w(.9), -32, 14, () => 13.15, 1.1, W, 3); rails(k, w(.35), -51, -32, z => deckAt(H, z) - .2, 1, W, 2.4); rails(k, w(4), -20, -9, () => 16.35, .9, W, 3);
  // the forward house: saloon windows, officers' deck and the bridge with its wings
  const f = house(k, H, 14, 29.5, 1.2, PROM, 13.8, { c: W }, [0, -.8]); windows(k, f, 20.5, 28.4, 11.2, 12.9, 1.8, .25); { const x = f(29.5) - .3; for (let i = 0; i < 6; i++) k.box(x / 3 - .3, 1.6, .1, { p: [-x + x / 6 + i * x / 3, 12.1, 29.18], r: [-.18, 0, 0], ...GLASS }); }
  house(k, H, 8, 28.6, .9, 13.8, 14, { c: '#dcdfda' }); const b = house(k, H, 9, 27, 2.6, 14, 17, { c: W }, [0, -.5]); windows(k, b, 11, 20, 15.1, 16, .8, 1.5);
  { const x = 8.6; k.box(x * 2, 2.6, 4.6, { p: [0, 15.4, 25.6], c: W }); k.box(x * 2 - .2, 1.15, .12, { p: [0, 15.95, 27.93], ...GLASS }); for (let i = 0; i < 9; i++) k.box(.14, 1.2, .16, { p: [-x + .2 + i * (x * 2 - .4) / 8, 15.95, 27.95], c: W }); for (const s of [1, -1]) k.box(.12, 1.1, 3.6, { p: [s * x, 15.95, 25.7], ...GLASS }); k.box(x * 2 + .6, .22, 5.4, { p: [0, 16.8, 25.6], c: '#dcdfda' }); }
  rails(k, w(2.8), 9, 26, () => 17, 1, W, 2.4); rails(k, w(1.1), -6, 9, () => 13.15, 1.1, W, 3);
  // the funnel: white, red band, black slanting cap
  { const P = (y: number): [number, number][] => { const u = (y - 13) / 10.5; return [[-9.5 + u * 1.2, 3.1 - u * .6], [2.5 - u * 2.6, 2.6 - u * .6]]; }, seg = (y0: number, y1: number, d0: number, d1: number, c: string) => { const [[a0, wa0], [b0, wb0]] = P(y0), [[a1, wa1], [b1, wb1]] = P(y1); const v = { p0: [wa0, y0 - d0, a0], p1: [wb0, y0, b0], p2: [wb1, y1, b1], p3: [wa1, y1 - d1, a1] } as Record<string, [number, number, number]>, m = (q: [number, number, number]): [number, number, number] => [-q[0], q[1], q[2]]; quad(k, v.p0, v.p3, v.p2, v.p1, { c, g: .5 }); quad(k, m(v.p0), m(v.p1), m(v.p2), m(v.p3), { c, g: .5 }); quad(k, v.p1, v.p2, m(v.p2), m(v.p1), { c, g: .5 }); quad(k, m(v.p0), m(v.p3), v.p3, v.p0, { c, g: .5 }); if (y1 > 23) quad(k, v.p3, m(v.p3), m(v.p2), v.p2, { c }); };
    seg(13, 19.8, 0, 1.3, W); seg(19.8, 22.3, 1.3, 1.9, RED); seg(22.3, 23.6, 1.9, 2.1, BLACK); for (const x of [-.9, .9]) k.cyl(.35, .35, 1.8, { p: [x, 22.4, -6.4], c: '#8a7443', m: .6, g: .5 }, 10); }
  // lifeboats in their davits, rafts, masts and radars
  for (const s of [1, -1]) { const x = s * 8.6; k.sph(1, { p: [x, 15.3, 3], s: [1.15, .95, 3.4], c: '#c4481f' }, 12); k.sph(1, { p: [x, 15.7, 3], s: [1.1, .9, 3.2], c: '#3c4347' }, 12); for (const z of [-.2, 6.2]) { pole(k, [x - s * 1.6, 13.1, z], [x - s * 1.4, 17, z], .13, { c: W }); pole(k, [x - s * 1.4, 17, z], [x + s * .3, 17.3, z], .11, { c: W }); } for (let i = 0; i < 4; i++) k.cyl(.45, .45, 1.4, { p: [s * 8.2, 13.9, -6.6 + i * 1.6], r: [Math.PI / 2, 0, 0], c: W }, 10); }
  { const m = (z: number, y0: number, y1: number, lean: number) => { const t: [number, number, number] = [0, y1, z + lean]; pole(k, [-1.3, y0, z - 1.2], t, .13, { c: W }); pole(k, [1.3, y0, z - 1.2], t, .13, { c: W }); pole(k, [0, y0, z + 1.4], t, .16, { c: W }); for (let i = 1; i < 5; i++) { const u = i / 5, e = 1.3 * (1 - u); k.box(e * 2, .08, .08, { p: [0, y0 + (y1 - y0) * u, z - 1.2 + (1.2 + lean) * u], c: W }); } }; m(10.5, 17, 28.5, -1.6); m(21.5, 17, 25.6, 1); pole(k, [0, 24, 5], [0, 32, 3.2], .12, { c: W }); pole(k, [0, 17, 7.5], [0, 24, 5], .16, { c: W }); }
  for (const [y, z, l] of [[26.3, 10.6, 4.6], [22.8, 11.6, 3], [24.8, 22.4, 2.4]]) { k.box(l, .22, .3, { p: [0, y, z], r: [0, .5, 0], c: W }); k.cyl(.25, .3, .5, { p: [0, y - .35, z], c: W }); } k.sph(.75, { p: [2.4, 18, 14], c: W }, 10); k.sph(.6, { p: [-3, 17.9, 18], c: W }, 10); k.sph(.6, { p: [3.4, 17, -14], c: W }, 10);
  // foredeck: windlasses, bollards, the jackstaff; aft: benches and the ensign staff
  for (const s of [1, -1]) { k.cyl(.5, .5, 1.6, { p: [s * 1.6, deckAt(H, 40) - .4, 40], r: [0, 0, Math.PI / 2], c: '#5b6264' }, 10); for (const z of [33, 37, 44]) k.cyl(.22, .26, .7, { p: [s * (w(1.3)(z)), deckAt(H, z) - .8, z], c: BLACK }, 8); for (let i = 0; i < 5; i++) k.box(1.6, .45, .5, { p: [s * 3, 9.85, -48 + i * 2.8], c: '#8b5a37' }); } pole(k, [0, deckAt(H, 50) - 1, 50], [0, deckAt(H, 50) + 3.4, 50.4], .05, { c: W }); pole(k, [0, 9.6, -51.3], [0, 14.6, -52.8], .06, { c: W });
  for (const [x, y, z] of [[7, 12.7, -28], [-7, 12.7, -28], [7, 12.7, 0], [-7, 12.7, 0], [0, 13, -33.2], [0, 26.9, 9]]) k.sph(.16, { p: [x, y, z], c: '#ffe3b0', e: 9 }, 6); return k.geo();
}
/** Painted lettering for the bow and the stern. */
function letters(t: string, w: number, h: number, color: string, sub?: string) { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d')!; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${c.height * (sub ? .5 : .8)}px 'Figtree Variable',system-ui,sans-serif`; g.fillText(t.toUpperCase(), 256, c.height * (sub ? .3 : .53), 500); if (sub) { g.font = `700 ${c.height * .3}px 'Figtree Variable',system-ui,sans-serif`; g.fillText(sub.toUpperCase(), 256, c.height * .78, 500); } const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: x, transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 })); }
export function ferry() {
  const g = new THREE.Group(), m = new THREE.Mesh(ferryGeo(), KM); m.castShadow = m.receiveShadow = true; g.add(m);
  for (const s of [1, -1]) { // on the bow, and the board under the bridge wing
    const z0 = 40, z1 = 44, y = deckAt(H, 42) - 2.2, xa = half(H, z0 / 104 + .5, .9), xb = half(H, z1 / 104 + .5, .9), n = letters(FERRY.name, 4.2, .9, '#22262a'); n.position.set(s * ((xa + xb) / 2 + .12), y, 42); n.rotation.y = s > 0 ? Math.PI / 2 - Math.atan2(xa - xb, z1 - z0) : -Math.PI / 2 + Math.atan2(xa - xb, z1 - z0); g.add(n);
    const q = letters(FERRY.name, 3, .7, '#8a5a1e'); q.position.set(s * (half(H, 22 / 104 + .5, 1) - 2.5), 14.55, 22); q.rotation.y = s * Math.PI / 2; g.add(q);
  } const st = letters(FERRY.name, 6, 1.5, '#f1f2ee', FERRY.port); st.position.set(0, 3.2, -52.06); st.rotation.y = Math.PI; g.add(st); return g;
}
