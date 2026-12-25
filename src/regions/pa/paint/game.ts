/** Paintball at Splat Creek, on the gravel by Valley Creek. Walk up to the booth, pick a match, and play it with computer players on both teams: one hit and you are out,
 *  the first team to win three rounds wins. The rules, the field and the flight of a paintball are in server/paint.js; this file is what the player sees and does. */
import * as THREE from 'three';
import { G, clamp, damp, angDiff } from '../../../core/ctx';
import { usd } from '../../../game/econ';
import type { Prompt } from '../../../game/game';
import { h } from '../../../ui/dom';
import { lean } from '../../../npc/pose';
import type { Mark, Thing } from '../town';
import { COLORS, FALL, FIELD, HOPPER, NAME, Paint, RATE, SPEED, TEAMS, WINS, ballAt, bench, inBunker, inField, spawn, toField, type PaintEvent, type V3, type Where } from '../../../../server/paint.js';
import { BOOTH, build } from './field';
import { Bot, BOT_NAMES } from './bots';
import { Gear } from './gear';

const ME = 'me', NEAR = 7, WIN = { cash: 60, xp: 60 }, LOSS = { xp: 20 };
/** Splats that stay on the field, and paintballs in the air at once. */
const SPLATS = 360, BALLS = 96;
const fmt = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
interface Flying { id: number; team: number; o: V3; d: V3; t0: number }
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), N3 = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), C = new THREE.Color();

class Paintball implements Thing {
  rules = new Paint((x, z) => G.world.T.at(x, z)); /** In a match, from joining to the result. */ on = false; bots: Bot[] = []; private gear?: Gear; private box?: HTMLElement; private big?: HTMLElement; private aim?: HTMLElement; private seen = ''; private count = -1;
  private flying: Flying[] = []; private balls?: THREE.InstancedMesh; private splats?: THREE.InstancedMesh; private nSplat = 0; private shotT = 0; private up = 0; private team = 0; private kept = new Map<THREE.Object3D, [THREE.Quaternion, THREE.Quaternion]>(); private roundT = 0; private endT = 0; private own?: [string | undefined, string | undefined]; private outAt = 0;
  private get now() { return G.t * 1000; }
  init() {
    build(); if (new URLSearchParams(location.search).has('debug')) (window as unknown as { paintball: Paintball }).paintball = this; // for tests that play it
    this.balls = new THREE.InstancedMesh(new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshStandardMaterial({ roughness: .3 }), BALLS); this.splats = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 9), new THREE.MeshStandardMaterial({ roughness: .35, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), SPLATS);
    for (const m of [this.balls, this.splats]) { m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, C.set('#fff')); G.scene.add(m); }
    const B = this.box = h('div', 'race sh'); B.style.display = 'none'; this.big = h('div', 'count'); this.big.style.display = 'none'; const a = this.aim = h('div'); a.style.cssText = 'display:none;position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border:2px solid rgba(238,243,239,.85);border-radius:50%;box-shadow:0 0 0 1px rgba(11,37,48,.5);pointer-events:none'; const dot = h('div'); dot.style.cssText = 'position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:#ff8a66'; a.append(dot); document.getElementById('ui')!.append(B, this.big, a);
  }
  private get near() { const p = G.player.p; return Math.hypot(p.x - BOOTH[0], p.z - BOOTH[1]) < NEAR; }
  prompts(L: Prompt[]) {
    const R = this.rules; if (this.on) { if (R.phase !== 'run' || R.who.get(ME)?.out) L.push({ label: 'Leave the paintball match', go: () => this.stop('You left the match.'), d: 3 }); return; }
    if (this.near && G.player.mode === 'foot' && !G.veh.cur) L.push({ label: `Play paintball at ${NAME.replace(' Paintball', '')}`, go: () => void this.ask(), d: 1 });
  }
  private async ask() {
    const n = await G.ui.choose(NAME, ['Three on three', 'Two on two', 'One on one', 'Never mind']); if (n < 0 || n > 2 || this.on) return; this.start(3 - n);
  }
  /** A match with n on each team: the player, and computer players for the rest. */
  start(n: number) {
    const R = this.rules, now = this.now; R.reset(); this.clear(); this.endT = 0; this.team = Math.random() < .5 ? 0 : 1; R.join(ME, now, G.s.name || 'You', this.team); const names = [...BOT_NAMES].sort(() => Math.random() - .5);
    for (let t = 0; t < 2; t++) for (let i = t === this.team ? 1 : 0; i < n; i++) { const id = 'bot' + this.bots.length, name = names[this.bots.length % names.length]; R.join(id, now, name, t); const w = R.who.get(id)!; this.bots.push(new Bot(id, t, w.slot, t === this.team ? .45 + Math.random() * .2 : .25 + Math.random() * .45, 300 + Math.floor(Math.random() * 9000))); this.bots.at(-1)!.place(); }
    this.gear = new Gear(G.scene, COLORS[this.team]); this.on = true; this.own = [G.player.person.look.tint, G.player.person.look.pant]; G.player.person.tint(COLORS[this.team]); /* a jersey in the team's colour, for as long as the match lasts */ R.go(ME, now); this.box!.style.display = this.big!.style.display = ''; this.seen = ''; G.snd.ui('good');
    G.ui.toast(`You play for ${TEAMS[this.team]}. One hit and you are out. First team to win ${WINS} rounds takes the match.`, 'note', NAME);
    if (!G.s.stats.paint) G.ui.toast(G.input.mode === 'touch' ? `Look to aim. Hold ${G.input.label('use')} to shoot. Crouch behind the bunkers.` : G.input.mode === 'pad' ? 'Aim with the right stick, shoot with the right trigger. Crouch behind the bunkers.' : `Aim with the mouse and hold its left button to shoot. ${G.input.label('crouch')} crouches behind the bunkers.`, 'note', 'How to play');
  }
  private clear() { for (const b of this.bots) b.free(); this.bots = []; this.gear?.free(); this.gear = undefined; this.flying = []; if (this.balls) this.balls.count = 0; this.kept.clear(); }
  /** Ends the match and puts the player back by the booth. */
  stop(why = '') {
    if (!this.on) return; this.on = false; if (this.own) G.player.person.tint(this.own[0] ?? '#ffffff', this.own[1]); this.own = undefined; this.rules.reset(); this.clear(); for (const e of [this.box!, this.big!, this.aim!]) e.style.display = 'none'; if (why) G.ui.toast(why, 'note');
    const p = G.player.p, [u, v] = toField(p.x, p.z); if (inField(u, v, 1)) { const [x, z] = [BOOTH[0] + Math.sin(-FIELD.yaw) * 4, BOOTH[1] + Math.cos(-FIELD.yaw) * 4]; G.player.teleport(x, G.world.T.at(x, z) + .1, z); }
  }
  private me(): Where { const P = G.player; return { x: P.p.x, y: P.p.y, z: P.p.z, low: P.crouch.on }; }
  private where(id: string): Where | null { return id === ME ? this.me() : this.bots.find(b => b.id === id)?.where() ?? null; }
  private place(id: string, at: [number, number, number]) { if (id !== ME) return; const [x, z, yaw] = at, P = G.player; P.teleport(x, G.world.T.at(x, z) + .1, z, yaw); P.cy = yaw + Math.PI; P.cp = .12; }
  private pop(t: string) { const e = this.big!; e.textContent = t; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
  private sound(n: string, at: { x: number; z: number } | V3, v = 1) { const p = G.player.p, d = Array.isArray(at) ? Math.hypot(at[0] - p.x, at[2] - p.z) : Math.hypot(at.x - p.x, at.z - p.z); G.snd.event('paint_' + n, v / (1 + d * .07), .94 + Math.random() * .12); }
  private splat(e: Extract<PaintEvent, { k: 'splat' }>) {
    this.flying = this.flying.filter(b => b.id !== e.id); if (e.on === 'gone') return; this.sound(e.on === 'net' ? 'net' : 'splat', e.p, e.on === 'player' ? 1 : .7); if (e.on === 'net') return;
    const S = this.splats!, i = this.nSplat++ % SPLATS, n = e.on === 'ground' ? N3.set(0, 1, 0) : N3.set(-e.d[0], -e.d[1] * .3, -e.d[2]).normalize(), r = e.on === 'player' ? .11 : .09 + Math.random() * .1; Q.setFromUnitVectors(Z, n); P3.set(...e.p).addScaledVector(n, e.on === 'ground' ? .03 : .06); if (e.on === 'ground') P3.y = G.world.T.at(P3.x, P3.z) + .03;
    S.setMatrixAt(i, M4.compose(P3, Q, S3.set(r * (1 + Math.random() * .5), r, r))); S.setColorAt(i, C.set(COLORS[e.team])); S.count = Math.min(SPLATS, this.nSplat); S.instanceMatrix.needsUpdate = true; S.instanceColor!.needsUpdate = true;
  }
  /** What the rules say happened, shown and heard. */
  private hear(e: PaintEvent) {
    const R = this.rules;
    if (e.k === 'shot') { this.flying.push(e); this.sound('shot', e.o, e.by === ME ? .8 : 1); }
    else if (e.k === 'splat') this.splat(e);
    else if (e.k === 'out') { const w = R.who.get(e.id), by = R.who.get(e.by); if (e.id === ME) { this.outAt = G.t; G.player.shake = .5; G.snd.ui('bad'); G.ui.toast(by ? `${by.name} got you. You are out until the next round.` : 'You stepped off the field. You are out until the next round.', 'warn'); } else { if (e.by === ME) { G.snd.ui('found'); G.ui.toast(`You got ${w?.name}!`, 'note'); } this.bots.find(b => b.id === e.id)?.sitOut(); } }
    else if (e.k === 'count') { this.count = 9; for (const w of R.who.values()) { if (w.id === ME) this.place(ME, spawn(w.team, w.slot)); } for (const b of this.bots) b.place(); }
    else if (e.k === 'go') { this.roundT = G.t; this.pop('GO!'); this.count = 0; this.sound('horn', G.player.p); setTimeout(() => { if (this.count === 0) this.big!.textContent = ''; }, 800); for (const b of this.bots) b.mode = 'hide'; }
    else if (e.k === 'round') { const mine = e.win === this.team; this.pop(e.win < 0 ? 'Draw' : `${TEAMS[e.win]} take it`); this.sound('horn', G.player.p, .8); G.snd.ui(mine ? 'good' : e.win < 0 ? 'click' : 'fail'); setTimeout(() => { if (this.rules.phase !== 'run') this.big!.textContent = ''; }, 2200); }
    else if (e.k === 'end') this.result(e.win);
  }
  private result(win: number) {
    const R = this.rules, mine = win === this.team, hits = R.who.get(ME)?.hits ?? 0, s = G.s.stats; s.paint = (s.paint ?? 0) + 1; if (mine) s.paintWon = (s.paintWon ?? 0) + 1; s.paintHits = (s.paintHits ?? 0) + hits;
    if (mine) G.econ.money(WIN.cash, 'Won at paintball', 'paint'); G.econ.xp(mine ? WIN.xp : LOSS.xp, 'paint');
    G.ui.banner(mine ? 'Your team wins!' : `${TEAMS[win] ?? 'Nobody'} win`, `${TEAMS[0]} ${R.score[0]} : ${R.score[1]} ${TEAMS[1]} · you put ${hits} out\n+${mine ? WIN.xp : LOSS.xp} XP${mine ? `, +${usd(WIN.cash)}` : ''}`, true); void G.game.save(); this.endT = G.t + 3.5;
  }
  /** Where the middle of the screen points: the first thing along the camera's line, or a point far off. */
  private target(): THREE.Vector3 {
    const c = G.cam, d = c.getWorldDirection(N3), o = c.position, foes = this.bots.filter(b => b.team !== this.team && b.mode !== 'out').map(b => b.where()), from = Math.max(0, P3.copy(G.player.p).sub(o).dot(d)); // nothing between the camera and the player counts
    for (let t = from + .6; t < 90; t += .25) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, g = G.world.T.at(x, z), [u, v] = toField(x, z); if (y <= g || inBunker(u, v, y - g) || foes.some(f => Math.hypot(f.x - x, f.z - z) < .4 && y > f.y && y < f.y + 1.8)) return new THREE.Vector3(x, y, z); }
    return new THREE.Vector3(o.x + d.x * 90, o.y + d.y * 90, o.z + d.z * 90);
  }
  private shoot() {
    const g = this.gear!, T = this.target(), o = g.tip, dist = o.distanceTo(T), t = dist / SPEED; T.y += FALL * t * t / 2; const d = T.sub(o).normalize(); d.x += (Math.random() - .5) * .012; d.y += (Math.random() - .5) * .012; d.z += (Math.random() - .5) * .012; d.normalize();
    if (this.rules.shoot(ME, [o.x, o.y, o.z], [d.x, d.y, d.z], this.now, this.me())) { g.kick = 1; this.shotT = 1 / RATE; }
  }
  /** The player's own body: turned to where they aim when standing, twisted at the waist when running another way, with the marker at the shoulder. */
  private pose(dt: number, live: boolean) {
    const P = G.player, pr = P.person, g = this.gear!; if (P.mode !== 'foot' || P.rag) { g.show(false); return; } const aimYaw = P.cy + Math.PI, pitch = -P.cp;
    if (live && P.speed < .6 && P.ground) { P.yaw += angDiff(P.yaw, aimYaw) * damp(14, dt); pr.root.rotation.y = P.yaw; }
    const twist = live ? clamp(angDiff(P.yaw, aimYaw), -2, 2) : 0, B = ['spine_01', 'spine_03'].map(n => pr.bones[n]).filter(Boolean); for (const b of B) { const m = this.kept.get(b); if (m && b.quaternion.equals(m[1])) b.quaternion.copy(m[0]); }
    pr.root.updateMatrixWorld(true); const was = B.map(b => b.quaternion.clone()); if (Math.abs(twist) > .01) { lean(pr, 'spine_01', 0, twist * .45); lean(pr, 'spine_03', 0, twist * .45); } B.forEach((b, i) => this.kept.set(b, [was[i], b.quaternion.clone()]));
    this.up += ((live ? 1 : .2) - this.up) * damp(9, dt); g.show(!P.first); g.face.visible = !P.first; g.wear(pr, P.yaw + twist * .9, pitch); g.hold(pr, live ? P.yaw + twist : P.yaw, pitch, this.up, dt);
    if (P.first) { const c = G.cam; g.tip.copy(c.position).addScaledVector(c.getWorldDirection(N3), .5); g.tip.y -= .12; }
  }
  update(dt: number) {
    if (!this.on) return; const R = this.rules, P = G.player, now = this.now, me = R.who.get(ME); if (!me) { this.stop(); return; }
    if (P.mode !== 'foot' || G.veh.cur) { this.stop('You left the match.'); return; } const [u, v] = toField(P.p.x, P.p.z); if (!inField(u, v, 60)) { this.stop('You left the match.'); return; }
    // computer players first, so the rules see where they are now
    const age = G.t - this.roundT, held = new Map<number, Set<number>>(); for (const t of [0, 1]) held.set(t, new Set(this.bots.filter(b => b.team === t && b.mode !== 'out').map(b => (b as unknown as { cover: number }).cover)));
    for (const b of this.bots) { const foes = [...R.who.values()].filter(w => w.team !== b.team && !w.out).map(w => this.where(w.id)!).filter(Boolean), mates = new Set(held.get(b.team)); mates.delete((b as unknown as { cover: number }).cover); b.step(dt, R, now, R.phase === 'run' ? foes : [], mates, age); }
    R.tick(now, id => this.where(id)); for (const e of R.take()) { this.hear(e); if (!this.on) return; } if (this.endT && G.t > this.endT || !R.who.has(ME)) { this.stop(); return; }
    const live = R.phase === 'run' && !me.out, left = (R.startAt - now) / 1000;
    if (R.phase === 'count') { const [x, z] = spawn(me.team, me.slot); if (Math.hypot(P.p.x - x, P.p.z - z) > 1.2) this.place(ME, spawn(me.team, me.slot)); const n = Math.ceil(left); if (n !== this.count && n > 0) { this.count = n; this.pop(String(n)); G.snd.ui('click'); } }
    if (me.out && this.outAt && G.t - this.outAt > 1.1 && R.phase === 'run') { this.outAt = 0; this.place(ME, bench(me.team, me.slot)); }
    this.pose(dt, live || R.phase === 'count'); this.aim!.style.display = live && !G.ui.blocking ? '' : 'none';
    const I = G.input; this.shotT -= dt; if (live && !G.ui.blocking && !P.frozen && this.shotT <= 0 && (I.lmb || I.pad.rt > .4 || I.mode === 'touch' && I.held('use'))) this.shoot();
    // paintballs in the air
    const Bm = this.balls!; let n = 0; for (const b of this.flying) { if (n >= BALLS) break; const [x, y, z] = ballAt(b, (now - b.t0) / 1000); Bm.setMatrixAt(n, M4.makeTranslation(x, y, z)); Bm.setColorAt(n, C.set(COLORS[b.team])); n++; } Bm.count = n; Bm.instanceMatrix.needsUpdate = true; if (Bm.instanceColor) Bm.instanceColor.needsUpdate = true;
    this.hud(now);
  }
  private hud(now: number) {
    const R = this.rules, me = R.who.get(ME)!, pips = (t: number) => [...R.who.values()].filter(w => w.team === t).map(w => w.out ? '○' : '●').join(''), head = R.phase === 'run' ? `Round ${R.round} · ${fmt(R.endAt - now)}` : R.phase === 'open' ? 'Getting ready' : R.phase === 'over' ? 'Final score' : `Round ${R.round + 1} next`;
    const sub = `${TEAMS[this.team]} ${pips(this.team)}  ${pips(1 - this.team)} ${TEAMS[1 - this.team]} · ${me.out ? 'you are out' : `${me.balls} of ${HOPPER} balls`}`, mid = `${R.score[this.team]} : ${R.score[1 - this.team]}`, k = head + mid + sub; if (k === this.seen) return; this.seen = k; this.box!.replaceChildren(h('small', '', head), h('b', '', mid), h('small', '', sub));
  }
  marks(): Mark[] { return [{ x: BOOTH[0], z: BOOTH[1], n: NAME, c: '#ff8a66' }]; }
}
export const paintball = new Paintball();
