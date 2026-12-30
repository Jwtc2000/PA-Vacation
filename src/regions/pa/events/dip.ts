/** The New Year's Day dip: on January 1 people run into the harbor at Hollywood Beach, up to three times, with fires and hot chocolate waiting on the sand, as they do every year in the real town
 *  (Peninsula Daily News and the Columbian, 2007 to 2022: 10 AM, about a hundred people, a certificate for one dip, three for the regulars). The cold is the game: it builds in the water and eases by the fire. */
import * as THREE from 'three';
import { G, angDiff, clamp } from '../../../core/ctx';
import type { Prompt } from '../../../game/game';
import { Dust } from '../../../mission/kit';
import { Person } from '../../../npc/chars';
import { Kit, KM } from '../../../world/kit';
import { daily, far, Folk, Hud, pay, put, someone, st } from './common';
import type { Part } from './index';

/** The fire on the sand, and the way to the water from it. */
export const FIRE: [number, number] = [151, -173], SEA: [number, number] = [1, 0];
/** Dips that make a full round; how deep counts, in metres; how near the fire warms. */
export const DIPS = 3, DEEP = .5, WARM = 4.2;
export interface Cold { /** 0 warm to 1 frozen. */ c: number; /** Too cold: nothing counts until this has eased. */ stiff: boolean; dips: number; /** Been back on the sand since the last one. */ dry: boolean }
/** One step of the cold. deep: metres of water someone stands in. Gives what happened. */
export function chill(q: Cold, dt: number, deep: number, fire: boolean): '' | 'dip' | 'stiff' | 'thawed' {
  q.c = clamp(q.c + dt * (deep > .15 ? .16 + .3 * Math.min(1, deep / DEEP) : fire ? -.24 : .06), 0, 1);
  if (deep < .05 && q.dips < DIPS) q.dry = true; if (!q.stiff && q.c >= 1) { q.stiff = true; return 'stiff'; } if (q.stiff && q.c < .45) { q.stiff = false; return 'thawed'; }
  if (deep >= DEEP && q.dry && !q.stiff) { q.dry = false; q.dips++; return 'dip'; } return '';
}
const depth = (x: number, z: number) => G.world.meta.lake - G.world.T.at(x, z);
interface Dipper { p: Person; x: number; z: number; hx: number; hz: number; v: number; st: 'stand' | 'in' | 'out'; wait: number; yaw: number }
interface Run { q: Cold; t: number; count: number; said: number }
class Dip implements Part {
  run: Run | null = null; private g?: THREE.Group; private glow?: THREE.PointLight; private hud = new Hud(); private dust?: Dust; private smoke?: Dust; private others: Dipper[] = []; private making = false; private spark = 0; private wave = 6;
  private folk = new Folk([{ id: 'dip-host', n: 'Walt', x: FIRE[0] - 3.4, z: FIRE[1] - 2.4, yaw: 1.2, anim: 'Idle_Talking_Loop' }, { id: 'dip-a', n: 'Gram', x: FIRE[0] - 2.2, z: FIRE[1] + 3.2, yaw: 2.2, anim: 'Idle_FoldArms_Loop' }, { id: 'dip-b', n: 'Dee', x: FIRE[0] + .6, z: FIRE[1] + 3.8, yaw: 2.6, anim: 'Idle_Loop' }, { id: 'dip-c', n: 'Theo', x: FIRE[0] + 5.6, z: FIRE[1] + 5.4, yaw: 2, anim: 'Idle_Loop' }]);
  prompts(L: Prompt[]) {
    if (G.veh.cur || G.player.mode !== 'foot' || far(...FIRE) > 5) return;
    if (this.run) L.push({ label: this.run.q.dips ? 'That is enough for this year' : 'Maybe next year', go: () => this.stop(), d: 2.5 }); else L.push({ label: `Join the New Year’s dip${st('dip') ? ` · best ${st('dip').toFixed(1)} s` : ''}`, go: () => this.start(), d: .4 });
  }
  start() { this.run = { q: { c: 0, stiff: false, dips: 0, dry: true }, t: -3, count: 4, said: 0 }; G.snd.ui('found'); G.ui.toast(`Run in up to your waist and back out, ${DIPS} times. The cold builds in the water, and the fire takes it off.`, 'note', 'New Year’s dip'); }
  /** Going home early: one dip is enough for the certificate. */
  private stop() { const r = this.run; if (!r) return; this.run = null; this.hud.hide(); if (r.q.dips) this.paper(r, false); }
  private paper(r: Run, all: boolean) {
    const t = Math.round(r.t * 10) / 10, best = st('dip'), rec = all && (!best || t < best), first = daily('dip'); if (rec) put('dip', t); if (all && !st('dips')) put('dips', 1); G.snd.ui('found'); G.player.person.once('Dance_Loop', 2.4);
    G.ui.banner(all ? 'Three times in' : 'You went in', `${all ? `${t.toFixed(1)} seconds. ` : ''}Here is your certificate, and a hot chocolate.${first ? pay('dip', all ? 40 : 20, all ? 50 : 25, 'New Year’s dip') : rec && best ? pay('dip', 20, 20, 'Best New Year’s dip') : ''}`, true);
  }
  update(dt: number, on: boolean) {
    const d = far(...FIRE), near = on && d < 260; if (near && !this.g && G.world.ready(...FIRE)) this.build(); if (this.g) this.g.visible = near; this.folk.set(near && !!this.g && d < 110); this.dust?.update(dt); this.smoke?.update(dt); if (near && this.g) this.burn(dt); this.crowd(dt, near && !!this.g && d < 110);
    const r = this.run, P = G.player; if (!r) return; if (!near || P.mode !== 'foot' || d > 90) { this.run = null; this.hud.hide(); if (near) G.ui.toast('You left the beach. The dip goes on without you.', 'warn', 'New Year’s dip'); return; }
    const was = r.t; r.t += dt; if (r.t < 0) { const n = Math.ceil(-r.t); if (n !== r.count) { r.count = n; G.snd.ui('click'); } this.hud.show('New Year’s dip', String(n), 'Wait for it'); return; } if (was < 0) { G.snd.ui('found'); G.ui.banner('Go!', 'Happy New Year!'); this.rush(); }
    const w = Math.max(0, Math.min(depth(P.p.x, P.p.z), G.world.meta.lake - P.p.y)), v = Math.hypot(P.v.x, P.v.z), e = chill(r.q, dt, w, d < WARM);
    if (w > .1 && v > .8 && (this.spark -= dt) < 0) { this.spark = .07; this.splash(P.p.x, P.p.z, 4, v); if (Math.random() < .2) G.snd.shore('splash', .25); }
    if (e === 'dip') { this.splash(P.p.x, P.p.z, 40, 6); G.snd.shore('splash', .8); G.snd.ui('hoop'); G.ui.toast([`One! ${G.s.name || 'You'} went in.`, 'Two! It does not get warmer.', 'Three! Now back to the fire.'][r.q.dips - 1], '', 'New Year’s dip'); if (r.q.dips < DIPS) this.rush(); }
    else if (e === 'stiff') { G.snd.ui('bad'); G.ui.toast('Too cold to go on. Get to the fire and warm up.', 'warn', 'New Year’s dip'); } else if (e === 'thawed') G.ui.toast('You can feel your toes again.', '', 'New Year’s dip');
    if (r.q.c > .75) P.shake = Math.max(P.shake, (r.q.c - .7) * .12); if (r.q.dips >= DIPS && d < WARM) { this.run = null; this.hud.hide(); this.paper(r, true); return; }
    const bar = Math.round(r.q.c * 10); this.hud.show('New Year’s dip', r.t.toFixed(1), `${r.q.dips} of ${DIPS} dips · cold ${'▮'.repeat(bar)}${'▯'.repeat(10 - bar)}${r.q.stiff ? ' · warm up at the fire' : r.q.dips >= DIPS ? ' · back to the fire' : ''}`);
  }
  private splash(x: number, z: number, n: number, v: number) { const y = G.world.meta.lake; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = .4 + Math.random() * .3 * v; this.dust!.add({ x: x + Math.sin(a) * .3, y: y + .05, z: z + Math.cos(a) * .3, vx: Math.sin(a) * s, vy: 1 + Math.random() * .5 * v, vz: Math.cos(a) * s, s: .035, e: .11, T: .55, c: [.8, .88, .93], a: .5, g: 7, drag: .6 }); } }
  private rush() { for (const o of this.others) if (o.st === 'stand') o.wait = Math.min(o.wait, Math.random() * 1.2); }
  /** The rest of them: they stand about by the fire, run in now and then, and run back out faster. */
  private crowd(dt: number, on: boolean) {
    if (!on) { for (const o of this.others) o.p.root.visible = false; return; } const T = G.world.T;
    if (!this.others.length && !this.making) { this.making = true; void Promise.all(Array.from({ length: 7 }, () => Person.make(someone()))).then(L => { this.others = L.map((p, i) => { const a = 1.9 + i * .52, r = 3 + (i % 3) * .7, hx = FIRE[0] + Math.sin(a) * r, hz = FIRE[1] + Math.cos(a) * r; G.scene.add(p.root); p.play('Idle_Loop', 0); p.update(i); return { p, x: hx, z: hz, hx, hz, v: 3.4 + (i * 7 % 5) * .35, st: 'stand' as const, wait: 4 + i * 2.5, yaw: a + Math.PI }; }); }).catch(() => { }); }
    for (const o of this.others) {
      const go = (x: number, z: number, v: number) => { const dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz); if (l < .15) return true; const s = Math.min(l, v * dt); o.x += dx / l * s; o.z += dz / l * s; o.yaw += angDiff(o.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8); return false; }, w = depth(o.x, o.z);
      if (o.st === 'stand') { o.p.play('Idle_Loop'); o.yaw += angDiff(o.yaw, Math.atan2(FIRE[0] - o.x, FIRE[1] - o.z)) * Math.min(1, dt * 3); if ((o.wait -= dt) < 0) o.st = 'in'; }
      else if (o.st === 'in') { o.p.play(w > .15 ? 'Jog_Fwd_Loop' : 'Sprint_Loop'); go(o.x + SEA[0] * 4, o.hz + (o.hz - FIRE[1]) * .4 + SEA[1] * 4, o.v * (w > .15 ? .5 : 1)); if (w > DEEP + .1 || o.x > FIRE[0] + 45) { o.st = 'out'; this.splash(o.x, o.z, 24, 5); if (far(o.x, o.z) < 30) G.snd.shore('splash', .5); } }
      else { o.p.play(w > .15 ? 'Jog_Fwd_Loop' : 'Sprint_Loop'); if (go(o.hx, o.hz, o.v * (w > .15 ? .6 : 1.15))) { o.st = 'stand'; o.wait = 9 + Math.random() * 16; } }
      if (w > .1 && o.st !== 'stand' && Math.random() < dt * 9) this.splash(o.x, o.z, 3, 3); const R = o.p.root; R.visible = true; R.position.set(o.x, Math.max(T.at(o.x, o.z), G.world.meta.lake - 1.1), o.z); R.rotation.y = o.yaw; o.p.setLod(far(o.x, o.z) < 26 ? 0 : 1); o.p.update(dt);
    }
  }
  private burn(dt: number) {
    const y = G.world.T.at(...FIRE); this.glow!.intensity = 16 + Math.sin(G.t * 11) * 2.5 + Math.sin(G.t * 23) * 1.5; if ((this.wave -= dt) > 0) return; this.wave = .05; const r = () => Math.random() - .5;
    this.dust!.add({ x: FIRE[0] + r() * .5, y: y + .3, z: FIRE[1] + r() * .5, vx: r() * .2, vy: 1.5 + Math.random() * 1.3, vz: r() * .2, s: .62, e: .1, T: .85, c: [1, .5 + Math.random() * .25, .16], a: .75, g: 0, drag: .4 }); if (Math.random() < .3) this.smoke!.add({ x: FIRE[0] + r() * .3, y: y + 1.2, z: FIRE[1] + r() * .3, vx: .3 + r() * .2, vy: 1, vz: r() * .2, s: .3, e: 1.6, T: 3.4, c: [.5, .5, .52], a: .16, g: 0, drag: .2 });
  }
  /** Logs on the fire and around it, a table of cups and certificates, towels, and a banner. */
  private build() {
    const g = this.g = new THREE.Group(), T = G.world.T, k = new Kit(), [x, z] = FIRE, y = T.at(x, z); this.dust = new Dust(500, false); this.smoke = new Dust(120, false);
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; k.sph(.2, { p: [x + Math.sin(a) * .85, y + .06, z + Math.cos(a) * .85], s: [1, .7, 1.1], c: i % 2 ? '#7d7a74' : '#66645f', g: .95 }, 8); } for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.cyl(.07, .08, 1.1, { p: [x + Math.sin(a) * .28, y + .32, z + Math.cos(a) * .28], r: [Math.cos(a) * -.75, 0, Math.sin(a) * .75], c: '#4a3525', g: .95 }, 8); }
    for (const [a, r, l] of [[3.7, 3.1, 2.4], [5.2, 3.2, 2.1]]) { const X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; k.cyl(.22, .25, l, { p: [X, T.at(X, Z) + .2, Z], r: [Math.PI / 2, a + Math.PI / 2, 0, ], c: '#9a8a74', g: .95 }, 10); }
    { const X = x - 5.4, Z = z - 1, Y = T.at(X, Z); k.box(.8, .05, 2.4, { p: [X, Y + .78, Z], c: '#c9a877', g: .85 }); for (const s of [-1.05, 1.05]) for (const o of [-.3, .3]) k.box(.05, .78, .05, { p: [X + o, Y + .39, Z + s], c: '#6b4a2b', g: .9 }); k.cyl(.17, .17, .42, { p: [X, Y + 1.02, Z - .8], c: '#b9bec2', g: .3, m: .8 }); for (let i = 0; i < 9; i++) k.cyl(.04, .032, .1, { p: [X + .18 - (i % 3) * .16, Y + .86, Z - .3 + Math.floor(i / 3) * .15], c: i % 2 ? '#c8402c' : '#f2efe6', g: .6 }, 8); k.box(.26, .05, .34, { p: [X, Y + .83, Z + .75], c: '#f6f2e4', g: .9 }); }
    for (let i = 0; i < 6; i++) { const X = x - 1.5 + (i % 3) * 1.3, Z = z + 5.6 + Math.floor(i / 3) * 1.1; k.box(.55, .14, .8, { p: [X, T.at(X, Z) + .07, Z], r: [0, i * .9, 0], c: ['#d8432f', '#2f6fb0', '#f0c14b', '#4b9a6a', '#e8e4da', '#8a5bb0'][i], g: .95 }); }
    const m = new THREE.Mesh(k.geo(), KM); m.castShadow = m.receiveShadow = true; g.add(m);
    { const X = x - 7, Z = z, W = 6.4, Y = T.at(X, Z), c = document.createElement('canvas'); c.width = 1024; c.height = 176; const q = c.getContext('2d')!; q.fillStyle = '#12466b'; q.fillRect(0, 0, 1024, 176); q.fillStyle = '#ffffff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '900 92px system-ui, sans-serif'; q.fillText('NEW YEAR’S DIP', 512, 94, 960); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const p = new Kit(); for (const s of [-W / 2, W / 2]) p.cyl(.05, .06, 3.6, { p: [X, T.at(X, Z + s) + 1.6, Z + s], c: '#d9d4c6', g: .8 }, 8); const e = new THREE.Mesh(p.geo(), KM); e.castShadow = true; g.add(e); for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.1), new THREE.MeshStandardMaterial({ map: t, roughness: .85 })); b.position.set(X + s * .01, Y + 2.7, Z); b.rotation.y = s * Math.PI / 2; g.add(b); } }
    this.glow = new THREE.PointLight('#ff9a4a', 16, 14, 1.8); this.glow.position.set(x, y + 1, z); g.add(this.glow); G.scene.add(g);
  }
}
export const dip = new Dip();
