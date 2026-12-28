/** The computer players of a paintball match. Each runs from bunker to bunker, hides, leans out to shoot at whoever it can see, and moves up when the round drags on.
 *  They play by the same rules as a person: their paintballs fly and drop the same way, and one hit puts them out. */
import { G, angDiff, clamp, damp } from '../../../core/ctx';
import { Person, randomLook } from '../../../npc/chars';
import { BUNKERS, COLORS, COVER, FIELD, RATE, SPEED, FALL, bench, inBunker, inField, sees, spawn, toField, toWorld, type Paint, type V3, type Where } from '../../../../server/paint.js';
import { Gear } from './gear';

export const BOT_NAMES = ['Marge', 'Tucker', 'Odette', 'Buzz', 'Lupe'];
type Mode = 'run' | 'hide' | 'peek' | 'out' | 'wait';
/** Half the width of a bunker as seen from the ends of the field. */
const half = (i: number) => { const b = BUNKERS[i]; return b.r ?? Math.abs(b.a! * b.sn) + Math.abs(b.b! * b.cs); };
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;

export class Bot {
  p?: Person; gear: Gear; u = 0; v = 0; y = 0; yaw = 0; pitch = 0; low = false; mode: Mode = 'wait'; private t = 0; private cover = -1; private side = 1; private peeks = 0; private tu = 0; private tv = 0; private seenFor = 0; private shotT = 0; private speed = 0; private up = 0; private pushed = 0;
  /** way: 1 for the team that starts at the low end of the field. skill: 0 a beginner, 1 sharp. */
  constructor(readonly id: string, readonly team: number, readonly slot: number, private skill: number, seed: number) {
    this.gear = new Gear(G.scene, COLORS[team]); void Person.make({ ...randomLook(seed), tint: COLORS[team] }).then(p => { if (this.gone) { p.dispose(); return; } this.p = p; G.scene.add(p.root); p.setLod(0); });
  }
  private gone = false; private get way() { return this.team ? -1 : 1; }
  where(): Where { const [x, z] = toWorld(this.u, this.v); return { x, y: this.y, z, low: this.low }; }
  /** To the start of a round. */
  place() { const [x, z, yaw] = spawn(this.team, this.slot); [this.u, this.v] = toField(x, z); this.yaw = yaw; this.mode = 'wait'; this.low = false; this.cover = -1; this.peeks = 0; this.pushed = 0; this.seenFor = 0; this.blind = 0; }
  sitOut() { const [x, z, yaw] = bench(this.team, this.slot); [this.u, this.v] = toField(x, z); this.yaw = yaw; this.mode = 'out'; this.low = false; }
  /** The next bunker to run to: further up the field than this one, not too far to the side, and not one a team mate has. */
  private pick(taken: Set<number>, bold: number) {
    const w = this.way, at = this.u * w; let best = -1, score = -1e9;
    COVER.forEach((c, i) => { const cu = c.u * w, gain = cu - at; if (taken.has(i) || i === this.cover || gain < (this.cover < 0 ? 1 : 2.5) || gain > 13 + bold * 6 || cu > 6 + bold * 12) return; const s = -Math.abs(gain - 7) - Math.abs(c.v - this.v) * .55 + Math.random() * 5 + (c.low ? -1 : 0); if (s > score) { score = s; best = i; } });
    return best;
  }
  /** Runs to bunker i and stands on the side of it away from `from` (along the field), or on its own team's side. */
  private go(i: number, from?: number) { const c = COVER[i]; this.cover = i; this.side0 = from === undefined ? this.way : from >= c.u ? 1 : -1; this.tu = c.u - this.side0 * c.back; this.tv = c.v; this.mode = 'run'; this.peeks = 0; }
  private side0 = 1; private blind = 0;
  /** Nobody in sight for a while: the bunker nearest the nearest of them that is still closer to this player than they are. */
  private hunt(foes: Where[], mates: Set<number>) {
    let near: [number, number] | null = null, nd = 1e9; for (const f of foes) { const [fu, fv] = toField(f.x, f.z), d = Math.hypot(fu - this.u, fv - this.v); if (d < nd) { nd = d; near = [fu, fv]; } } if (!near) return false;
    let best = -1, bd = 1e9; COVER.forEach((c, i) => { const d = Math.hypot(c.u - near![0], c.v - near![1]), mine = Math.hypot(c.u - this.u, c.v - this.v); if (i === this.cover || mates.has(i) || d < 5 || d > nd - 2 || mine > 16) return; if (d + mine * .4 < bd) { bd = d + mine * .4; best = i; } });
    if (best < 0) { if (this.blind < 13) return false; this.cover = -1; this.tu = near[0]; this.tv = near[1]; this.mode = 'run'; return true; } // no bunker left between them: straight at them
    this.go(best, near[0]); return true;
  }
  /** One frame. foes: where the other team's players still in are. mates: the bunkers team mates hold. age: seconds into the round. */
  step(dt: number, rules: Paint, now: number, foes: Where[], mates: Set<number>, age: number) {
    const [wx0, wz0] = toWorld(this.u, this.v); this.y = G.world.T.at(wx0, wz0); const was = this.mode; let moving = 0;
    if (this.mode !== 'out' && this.mode !== 'wait') {
      this.t -= dt; const bold = clamp((age - 25) / 60, 0, 1) + (foes.length <= 1 ? .4 : 0);
      if (this.cover < 0 && this.mode !== 'run' && this.blind < 9) { const i = this.pick(mates, bold); if (i >= 0) this.go(i); }
      // who it can see, and the nearest of them
      const eye: V3 = [wx0, this.y + (this.low ? 1 : 1.5), wz0]; let foe: Where | null = null, near = 1e9; for (const f of foes) { const d = Math.hypot(f.x - wx0, f.z - wz0); if (d < near && sees(eye, [f.x, f.y + (f.low ? .7 : 1.1), f.z], this.y)) { near = d; foe = f; } }
      this.seenFor = foe ? this.seenFor + dt : 0; this.blind = foe ? 0 : this.blind + dt; if (this.blind > 9 - bold * 4 && this.mode !== 'run' && foes.length && this.hunt(foes, mates)) this.blind = 3;
      if (this.mode === 'run') { const du = this.tu - this.u, dv = this.tv - this.v, d = Math.hypot(du, dv); if (d < .25 || this.cover < 0 && foe && near < 9) { this.mode = 'hide'; this.t = .5 + Math.random() * 1.3; } else moving = this.walk(du / d, dv / d, 4.6, dt); }
      else if (this.mode === 'hide') { if (this.t <= 0) { if (this.peeks >= 2 + Math.floor(Math.random() * 2) || this.pushed > 14 - bold * 8) { const i = this.pick(mates, bold); if (i >= 0) { this.pushed = 0; this.go(i); } else this.lean(); } else this.lean(); } }
      else if (this.mode === 'peek') { const c = COVER[this.cover], du = this.tu - this.u, dv = this.tv - this.v, d = Math.hypot(du, dv); if (d > .1) moving = this.walk(du / d, dv / d, 2.6, dt); if (this.t <= 0) { this.mode = 'run'; this.tu = c.u - this.side0 * c.back; this.tv = c.v; this.peeks++; } }
      this.pushed += dt; this.low = this.mode === 'hide' && this.cover >= 0 && COVER[this.cover].low || this.mode === 'peek' && this.cover >= 0 && COVER[this.cover].low && !foe;
      // aim and shoot
      if (foe) {
        const d = Math.hypot(foe.x - wx0, foe.z - wz0), t = d / SPEED, ty = foe.y + (foe.low ? .65 : 1.05) + FALL * t * t / 2; this.yaw += angDiff(this.yaw, Math.atan2(foe.x - wx0, foe.z - wz0)) * damp(9, dt); this.pitch = Math.atan2(ty - (this.y + 1.4), d);
        if (this.seenFor > .55 - this.skill * .25 && (this.shotT -= dt) <= 0 && rules.phase === 'run') { this.shotT = 1 / RATE / (.45 + this.skill * .35) * (.8 + Math.random() * .5); const o = this.gear.tip, miss = (.05 - this.skill * .028) * (moving ? 1.6 : 1), a = Math.atan2(foe.x - o.x, foe.z - o.z) + gauss() * miss, p = Math.atan2(ty - o.y, Math.hypot(foe.x - o.x, foe.z - o.z)) + gauss() * miss * .7;
          if (rules.shoot(this.id, [o.x, o.y, o.z], [Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)], now, this.where())) this.gear.kick = 1; }
      } else { this.pitch *= 1 - damp(6, dt); if (moving) this.yaw += angDiff(this.yaw, this.heading) * damp(10, dt); else this.yaw += angDiff(this.yaw, Math.atan2(Math.cos(FIELD.yaw) * this.way, Math.sin(FIELD.yaw) * this.way)) * damp(4, dt); }
    }
    this.speed += (moving - this.speed) * damp(10, dt); void was; this.draw(dt);
  }
  private heading = 0;
  /** Leans out of cover on the side that has more of the field. */
  private lean() { const c = COVER[this.cover]; if (!c) return; this.side = Math.random() < .5 + clamp(-c.v / 20, -.35, .35) ? 1 : -1; this.mode = 'peek'; this.t = 1.3 + Math.random() * 1.6; this.tu = c.u - this.side0 * c.back * .6; this.tv = c.v + this.side * (half(this.cover) + .7); if (!inField(this.tu, this.tv, -.6)) this.tv = c.v - this.side * (half(this.cover) + .7); }
  /** Walks along (a, b), going round bunkers. Returns the speed. */
  private walk(a: number, b: number, v: number, dt: number) {
    const a0 = a, b0 = b; for (const k of BUNKERS) { const du = this.u - k.u, dv = this.v - k.v, d = Math.hypot(du, dv), r = (k.r ?? k.a!) + .8; if (d < r && d > .01) { const tu = -dv / d, tv = du / d, side = a0 * tu + b0 * tv >= 0 ? 1 : -1, f = (r - d) / r * 1.8; a += du / d * f * .6 + tu * side * f; b += dv / d * f * .6 + tv * side * f; } }
    const l = Math.hypot(a, b) || 1; a /= l; b /= l; const nu = this.u + a * v * dt, nv = this.v + b * v * dt; if (!inBunker(nu, nv, .5, .3) && inField(nu, nv, -.4)) { this.u = nu; this.v = nv; } else if (!inBunker(nu, this.v, .5, .3)) this.u = nu; else if (!inBunker(this.u, nv, .5, .3)) this.v = nv; else { const k = this.slot % 2 ? 1 : -1, su = this.u - b * k * v * dt, sv = this.v + a * k * v * dt; if (!inBunker(su, sv, .5, .3) && inField(su, sv, -.4)) { this.u = su; this.v = sv; } } // boxed in: step sideways
    const [x0, z0] = toWorld(0, 0), [x1, z1] = toWorld(a, b); this.heading = Math.atan2(x1 - x0, z1 - z0); return v;
  }
  private draw(dt: number) {
    const p = this.p; if (!p) return; const [x, z] = toWorld(this.u, this.v), out = this.mode === 'out'; p.root.position.set(x, this.y, z); p.root.rotation.y = this.yaw;
    p.play(out ? 'Idle_FoldArms_Loop' : this.low ? this.speed > .4 ? 'Crouch_Walk_Loop' : 'Crouch_Idle_Loop' : this.speed > 3.4 ? 'Jog_Fwd_Loop' : this.speed > .4 ? 'Walk_Loop' : 'Idle_Loop', .18, this.speed > 3.4 ? this.speed / 4.2 : 1); p.update(dt); p.root.updateMatrixWorld(true);
    this.up += ((this.mode === 'peek' || this.seenFor > 0 ? 1 : .35) - this.up) * damp(8, dt); this.gear.show(true); this.gear.gun.visible = !out; this.gear.wear(p, this.yaw, this.pitch); if (!out) this.gear.hold(p, this.yaw, this.pitch, this.up, dt);
  }
  free() { this.gone = true; this.p?.dispose(); this.gear.free(); }
}
