/** What makes downtown Port Angeles look like itself up close, from Mapillary street photos (CC BY-SA 4.0): the Art Deco movie house on First Street with its
 *  marquee, cornices on brackets along the old shop blocks, and shop windows with things in them. Which shop shows what, and which has a cornice, is made up,
 *  and so are the theater's name and films. gen.worker.ts calls theater() and cornice(); materials.ts takes SHOP. */
import type { BData } from '../../world/types';
import type { Col, Geo, V3 } from '../../world/geo';
import { GLASS, PLAIN, SIGN, layer } from '../../world/spec';
import { REGION } from '../../core/region';
import { hash, pts } from '../../world/types';

const P = (l: Parameters<typeof layer>[0]) => PLAIN + layer(l);
/** The theater's building, and what its marquee says, in the last cells of the sign sheet. */
export const THEATER = 246, BOARD = ['TIDE FLATS AT DUSK', 'THE LAST FERRY HOME', 'FRI SAT SUN  7 PM'], BOARD_AT = 12 * 70 - BOARD.length;
/** The sheet's texts with the marquee's lines in its last cells. */
export const withBoard = <T extends { n: string; f: number }>(shops: T[]): (T | { n: string; f: number })[] => [...shops, ...Array.from({ length: Math.max(0, BOARD_AT - shops.length) }, () => ({ n: '', f: -1 })), ...BOARD.map(n => ({ n, f: 0 }))];
/** The blocks between the harbor and the bluff, Cherry to Lincoln Street. */
export const old = (x: number, z: number) => x > -560 && x < 160 && z > -340 && z < 130;

/** The street wall that a shop sign hangs on: its middle, its length, along it and out of it. */
export function frontOf(b: BData, s: { x: number; z: number; nx: number; nz: number }) {
  const q = pts(b.p); for (let i = 0; i < q.length; i++) { const [ax, az] = q[i], [bx, bz] = q[(i + 1) % q.length], L = Math.hypot(bx - ax, bz - az); if (L > 4 && Math.abs((bx - ax) * s.nx + (bz - az) * s.nz) < L * .1 && Math.abs((s.x - ax) * s.nx + (s.z - az) * s.nz) < 1) return { x: (ax + bx) / 2, z: (az + bz) / 2, L, ux: s.nz, uz: -s.nx, nx: s.nx, nz: s.nz }; } return null;
}

/** White stucco with a tower fin over the doors, a wedge of a marquee with a letter board on either side, and film posters on dark tile. */
export function theater(b: BData, s: { x: number; z: number; nx: number; nz: number; i: number }, g: Geo, col: Col | null, ground: (x: number, z: number) => number, /** Half the width and the height of the way in (stores/plans.ts), with nothing drawn across it. */ open?: { half: number; top: number }) {
  const f = frontOf(b, s); if (!f) return; const { ux, uz, nx, nz, L } = f, H = L / 2, top = b.g + b.e + .8, y = ground(f.x + nx, f.z + nz) + .05;
  const at = (a: number, o: number, h: number): V3 => [f.x + ux * a + nx * o, y + h, f.z + uz * a + nz * o], box = (a: number, o: number, h: number, w: number, t: number, d: number) => { const p = at(a, o, h); g.box(p[0], p[1], p[2], w, t, d, ux, uz, true); };
  /** A lit surface: an empty cell of the sign sheet, which glows at night as signs do. */ const lit = (c: V3) => g.set(SIGN, c, 20, 20, BOARD_AT - 1, 0);
  const up = top - y, LOW = 3.3, white: V3 = [226, 223, 214], pink: V3 = [206, 150, 158], blue: V3 = [46, 72, 122];
  g.set(P('plaster'), white); box(0, .16, LOW, L, up - LOW, .32); g.set(P('plaster'), [212, 209, 200]); box(0, .4, LOW, 2.5, up - LOW + 1.9, .8); box(0, .62, up + 1.5, 3.1, .5, 1.25); g.set(P('plaster'), [38, 38, 40]); for (const a of [-.8, 0, .8]) box(a, 1.255, up + 1.62, .5, .26, .03);
  g.set(P('plaster'), pink); for (const e of [-1, 1]) { box(e * (H - 1.55), .335, up - .75, 2.4, .1, .03); box(e * (H - 2.75), .335, up - 1.75, .1, 1.1, .03); box(e * 2.75, .335, up - 1.75, 2.6, .1, .03); }
  // a dark entry with four pairs of glass doors; the two in the middle are real ones, hung by stores/build.ts
  g.set(P('panel'), [44, 20, 24]); if (open) { const w = L / 2 - 3.1 - open.half; for (const e of [-1, 1]) box(e * (open.half + w / 2), .06, -.3, w, LOW + .3, .12); box(0, .06, open.top, open.half * 2, LOW - open.top, .12); } else box(0, .06, -.3, L - 6.2, LOW + .3, .12);
  for (const k of [-1.5, -.5, .5, 1.5]) { if (open && Math.abs(k) < 1) continue; const w = Math.min(1.75, (L - 6.6) / 4 - .1), p = at(k * (w + .12) - w / 2, .125, 0), q = at(k * (w + .12) + w / 2, .125, 0); g.set(GLASS, [150, 122, 70], w, 2.35, 1); g.wall(p[0], p[2], q[0], q[2], y, y + 2.35, nx, nz, y); }
  // dark tile either side of the doors, with two posters in a lit case on each
  for (const e of [-1, 1]) { const a = e * (H - 1.65); g.set(P('panel'), [70, 22, 26]); box(a, .12, -.3, 3.1, LOW + .3, .24); g.set(P('metal'), blue); box(a, .27, .95, 2.35, 1.75, .06); [0, 1].forEach(k => { const c: V3 = ([[196, 92, 40], [44, 104, 122], [168, 40, 48], [210, 176, 92]] as V3[])[k + (e > 0 ? 2 : 0)]; lit(c); box(a + (k - .5) * 1.12, .31, 1.05, .98, 1.55, .03); g.set(P('plaster'), [24, 24, 30]); box(a + (k - .5) * 1.12, .33, 1.2, .62, .55, .02); box(a + (k - .5) * 1.12, .33, 2.28, .8, .1, .02); }); }
  // the marquee, narrow at the ends and deepest over the doors
  const W = H - .7, D0 = .9, D1 = 2.7, B0 = LOW + .15, B1 = B0 + 1.75, plan: [number, number][] = [[-W, .3], [-W, D0], [-.65, D1], [.65, D1], [W, D0], [W, .3]], ceil = (h: number, n: number, c: V3, on = false) => { if (on) lit(c); else g.set(P('plaster'), c); for (let i = 1; i < 4; i++) g.quad(at(plan[i][0], .3, h), at(plan[i + 1][0], .3, h), at(plan[i + 1][0], plan[i + 1][1], h), at(plan[i][0], plan[i][1], h), [0, n, 0], [0, 0, 3, 0, 3, 2, 0, 2]); };
  ceil(B0, -1, [150, 132, 96], true); ceil(B1, 1, [70, 72, 76]);
  for (let i = 0; i < 5; i++) {
    const [a0, o0] = plan[i], [a1, o1] = plan[i + 1], w = Math.hypot(a1 - a0, o1 - o0), p = at(a0, o0, 0), q = at(a1, o1, 0), vx = (q[0] - p[0]) / w, vz = (q[2] - p[2]) / w; let ox = -vz, oz = vx; if (ox * nx + oz * nz < -.01 || Math.abs(ox * nx + oz * nz) < .01 && (ox * ux + oz * uz) * a0 < 0) { ox = -ox; oz = -oz; }
    const face = (d: number, e: number, h0: number, h1: number) => g.wall(p[0] + vx * e + ox * d, p[2] + vz * e + oz * d, q[0] - vx * e + ox * d, q[2] - vz * e + oz * d, y + h0, y + h1, ox, oz, y + h0);
    g.set(P('metal'), blue); face(0, 0, B0, B1); if (w < 1) continue; const board = w > 2; lit(board ? [238, 236, 226] : [150, 74, 40]); face(.02, .14, B0 + .16, B1 - .16);
    if (!board) continue; for (let k = 1; k < 4; k++) { g.set(P('metal'), [92, 96, 104]); const h = B0 + .16 + (B1 - B0 - .32) * k / 4; face(.03, .14, h - .012, h + .012); }
    // two film titles on one side, the days on the other; letters run left to right as you face the board
    const right = (vx * oz - vz * ox) > 0 ? 1 : -1, mx = (p[0] + q[0]) / 2, mz = (p[2] + q[2]) / 2; for (const [k, row] of i === 1 ? [[0, 2.05], [1, .15]] : [[2, 1.1]]) { const m = 1.95, z = B0 + .16 + (B1 - B0 - .32) * row / 4; g.set(SIGN, [238, 236, 226], m * 2, .65, BOARD_AT + k, 2); g.wall(mx - vx * right * m + ox * .035, mz - vz * right * m + oz * .035, mx + vx * right * m + ox * .035, mz + vz * right * m + oz * .035, y + z + .02, y + z + .67, ox, oz, y + z + .02); }
  }
  // the name on top, and rows of bulbs underneath
  g.set(P('metal'), blue); box(0, D1 - .35, B1, 4.3, .8, .2); g.set(SIGN, blue, 4.1, .68, s.i, 0); for (const e of [1, -1]) { const p = at(-2.05 * e, D1 - .35 + .11 * e, 0), q = at(2.05 * e, D1 - .35 + .11 * e, 0); g.wall(p[0], p[2], q[0], q[2], y + B1 + .06, y + B1 + .74, nx * e, nz * e, y + B1 + .06); }
  lit([255, 240, 200]); for (let r = 0; r < 3; r++) for (let k = -6; k <= 6; k++) { const a = k * .8, o = .7 + r * .62, edge = D1 + (D0 - D1) * Math.max(0, (Math.abs(a) - .65) / (W - .65)); if (o < edge - .15 && Math.abs(a) < W - .2) box(a, o, B0 - .05, .09, .05, .09); }
  if (col) for (let i = 1; i < 4; i++) { const [a0, o0] = plan[i], [a1, o1] = plan[i + 1]; col.quad(at(a0, .3, B1), at(a1, .3, B1), at(a1, o1, B1), at(a0, o0, B1)); const p = at(a0, o0, 0), q = at(a1, o1, 0); col.wall(p[0], p[2], q[0], q[2], y + B0, y + B1); }
}

/** How a shop block ends at the top: null for the plain ones. */
export const crowned = (b: BData, x: number, z: number) => b.i !== THEATER && old(x, z) && (b.s === 'brick' || b.s === 'brickmod' || b.s === 'store') && hash(b.i, 31) < (b.f > 1 ? .8 : .45) ? { arched: hash(b.i, 32) > .5, stepped: hash(b.i, 33) > .45 } : null;
const CROWN: V3[] = [[122, 158, 182], [226, 218, 198], [96, 110, 92], [176, 150, 112], [126, 60, 48], [70, 76, 84]];
/** A cornice on brackets along the top of a street wall, with a raised middle on some. hi is the top of the wall. */
export function cornice(b: BData, g: Geo, ax: number, az: number, ux: number, uz: number, nx: number, nz: number, L: number, hi: number) {
  const k = crowned(b, ax, az); if (!k || L < 5) return; const c = CROWN[hash(b.i, 34) * CROWN.length | 0], dark: V3 = [c[0] * .72, c[1] * .72, c[2] * .72], mx = ax + ux * L / 2, mz = az + uz * L / 2, line = (y: number, h: number, o: number, w = L) => g.box(mx + nx * o / 2, y, mz + nz * o / 2, w, h, o, ux, uz, true);
  g.set(P('concrete'), c); line(hi - .95, .75, .17); line(hi - 1.02, .1, .26); line(hi - .2, .13, .5); line(hi - .07, .12, .6);
  const n = Math.max(3, Math.round(L / (k.arched ? 1.1 : .75))); for (let i = 0; i <= n; i++) { const t = .12 + (L - .24) * i / n, x = ax + ux * t, z = az + uz * t; g.set(P('concrete'), c); g.box(x + nx * .27, hi - .52, z + nz * .27, .15, .32, .36, ux, uz, true); if (k.arched && i < n) { g.set(P('concrete'), dark); const u = t + (L - .24) / n / 2, w = (L - .24) / n; g.box(ax + ux * u + nx * .175, hi - .86, az + uz * u + nz * .175, w * .62, .3, .02, ux, uz); g.box(ax + ux * u + nx * .175, hi - .57, az + uz * u + nz * .175, w * .4, .1, .02, ux, uz); } }
  if (k.stepped) { g.set(P('concrete'), dark); for (const [w, h] of [[.46, .3], [.28, .55]]) g.box(mx - nx * .02, hi, mz - nz * .02, L * w, h, .3, ux, uz); g.set(P('concrete'), c); g.box(mx + nx * .04, hi + .53, mz + nz * .04, L * .28 + .12, .1, .45, ux, uz, true); }
}

/** Shop windows, as GLSL for the building shader: goods on stands behind the glass, shelves at the back, lamps, now and then a poster on the pane or a neon sign.
 *  p: the place on the glass in metres, from the middle of the window and the floor. d: the way you look, into the room. id: a number for this window. */
export const SHOP = REGION.uw ? '' : /* glsl */`
vec3 wares(float h){return h<.2?vec3(.62,.16,.10):h<.4?vec3(.10,.30,.42):h<.55?vec3(.75,.58,.22):h<.7?vec3(.18,.36,.20):h<.85?vec3(.72,.68,.60):vec3(.40,.20,.42);}
vec3 shopWindow(vec2 p,vec3 d,float bw,float fh,float id,float far){
 vec3 r=room(p,d,bw,fh,id)*vec3(1.,.93,.82);float z=max(d.z,.12),kind=h21(vec2(id,21.)),on=1.-far;
 vec2 b=p+d.xy*(2.3/z);if(abs(b.x)<bw*.5&&b.y>.25&&b.y<2.1&&kind<.75){float row=floor(b.y/.42),c=floor(b.x/.23);float hh=h21(vec2(c+id*31.,row));float s=step(fract(b.y/.42),.32+.5*hh)*step(.08,fract(b.x/.23));r=mix(r,wares(hh)*.8,on*s);r=mix(r,vec3(.25,.19,.13),on*step(.9,fract(b.y/.42)));}
 vec2 a=p+d.xy*(.6/z);float w=kind<.5?.46:.74,c=floor(a.x/w),h=h21(vec2(c*7.+id*53.,3.)),x=abs(fract(a.x/w)-.5)*w,stand=.72+.3*h21(vec2(c,id*17.));
 if(abs(a.x)<bw*.5){r=mix(r,vec3(.60,.55,.47)*(.8+.2*step(.02,abs(a.y-stand))),on*step(x,w*.33)*step(a.y,stand));
  if(h>.22){float t=stand+.2+.65*fract(h*9.),y=(a.y-stand)/(t-stand);float wd=w*(kind<.5?.30*(1.-.45*y*y):.27+.1*sin(y*5.+h*20.));r=mix(r,wares(fract(h*5.))*(.75+.5*y),on*step(x,wd)*step(stand,a.y)*step(a.y,t));}}
 r+=vec3(1.,.8,.5)*.8*on*(1.-smoothstep(.0,.06,length(vec2(abs(fract(a.x/.9)-.5)*.9,a.y-(fh-1.15)))));return r;}
/** What is on the pane itself: rgb, and how much of the glass it covers. */
vec4 onGlass(vec2 p,float w,float sill,float top,float id,out float glow){
 glow=0.;float k=h21(vec2(id,41.));vec2 q=vec2(p.x-(k-.5)*w*.55,p.y-sill);
 if(k<.34){float m=step(abs(q.x),.24)*step(abs(q.y-.62),.33);vec3 c=mix(wares(fract(k*37.)),vec3(.86,.84,.78),step(abs(q.x),.19)*step(abs(q.y-.62),.28)*step(.5,fract(q.y*7.+.2)));return vec4(c,m);}
 if(k>.72){vec2 e=abs(vec2(p.x+w*.22,p.y-top+.42))-vec2(.26,.13);float o=max(e.x,e.y),ring=1.-smoothstep(.0,.03,abs(o)),txt=step(o,-.045)*step(.45,fract(p.x*13.))*step(abs(p.y-top+.42),.055);glow=ring+txt;return vec4(mix(vec3(.12,.35,1.),vec3(1.,.10,.07),txt),min(ring+txt,1.));}
 return vec4(0.);}
`;
/** In place of the plain room behind a shop's glass: r the room, vt the look, q the place on the glass, w and h the window. */
export const SHOP_ROOM = REGION.uw ? '' : `float pane=0.,neon=0.;vec3 stuck=vec3(0.);if(st>.5&&st<1.5&&fi<.5&&fm<.5){r=vA.w>1.?tradeRoom(int(vA.w),q,vt,floor(id*97.),max(px,farK*.08)):shopWindow(q,vt,bw,fh,id*97.,farK);blind=0.;vec4 o=onGlass(p,w,sill,sill+h,id*97.,neon);pane=o.a*(1.-farK);stuck=o.rgb;lit=max(lit,step(h21(vec2(id,77.)),mix(.75,.6,uNight)));tone=mix(tone,vec3(1.,.86,.66),.7);}`;
/** After the window's colour is known. */
export const SHOP_PANE = REGION.uw ? '' : `if(pane>0.){wc=mix(wc,neon>0.?stuck*.2:stuck*.75,pane);we=mix(we,neon>0.?stuck*(1.1+uNight*1.6):stuck*.02,pane);glass=glass&&pane<.5;wr=mix(wr,.4,pane);}`;
/** The same behind the doors and panes of a named shop. */
export const SHOP_DOOR = REGION.uw ? 'vec3 r=room(vec2(x-w*.5,y),vt,max(w,3.2),3.2,vA.x*7.+floor(vWP.x));' : 'vec3 r=vA.w>1.9?shopWindow(vec2(x-w*.5,y),vt,3.4,3.4,floor(vWP.x*.5)*3.+floor(vWP.z*.5),0.)*1.5:room(vec2(x-w*.5,y),vt,max(w,3.2),3.2,vA.x*7.+floor(vWP.x));';
