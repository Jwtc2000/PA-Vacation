// The rules of skating: points, multiplier, balance and the special meter. Used by the browser and the server, so it keeps nothing, changes none of
// its arguments, and asks for no clock and no chance. Points are whole numbers worked out in whole numbers; shares are thousandths; times are steps, 120 a second.
// Only add, take away, multiply and divide are used for balance too, because other functions may round differently from one machine to another.
import { trick } from './tricks.js';
/** Raise it with any change here or in tricks.js that could give the same events another score. */
export const VERSION = 1;
const HZ = 120, FULL = 1000, LINKS = 32, METERS = ['grind', 'manual', 'lip'], AIR = ['flip', 'grab', 'roll'], SURFACE = ['grind', 'manual', 'lip', 'wall'], KEEP = ['link', 'foot'];
/** Everything there is to tune. */
export const TUNE = Object.freeze({
  /** Each repeat of a trick in one run loses this share, down to the floor. */ repeat: 100, floor: 100,
  /** Share left for riding the last rail again, which also costs a multiplier, or a flip each time round would still raise it. */ sameRail: 250,
  /** A trick must differ from this many before it to raise the multiplier. */ window: 2,
  /** From one surface to another with only flips between. */ flow: 200,
  /** Held tricks pay in full this long, then a quarter, then nothing more. */ holdFull: 10 * HZ, holdEnd: 60 * HZ,
  /** Special ones pay up to here, then lose it again as fast. */ specialHold: 3 * HZ,
  /** Reverts and palm slides in a combo before they pay nothing and cost a multiplier. */ reverts: 3,
  /** Per quarter turn, of the trick it was done in. */ quarter: 125, quarters: 40,
  /** A gap whose points are not known. */ gap: 250,
  /** Share kept when landing crooked. */ sloppy: 900,
  /** Balance worn away: for starting, for the same rail again, and a full meter in this many steps. */ wearStart: 30, wearSame: 100, wearFull: 20 * HZ,
  /** Special meter: points for one unit, the cost of a special move, the most a clean landing gives, each blow of steam and how far steam can fill it. */ fill: 5, cost: 500, clean: 50, steam: 100, steamTop: 600,
  /** Far beyond any real combo, and base x mult still fits a whole number. */ baseTop: 1e11, multTop: 9999,
});
const whole = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi, clamp = (n, lo, hi) => n > lo ? n < hi ? n : hi : lo, num = n => Number.isFinite(n) ? n : 0;
const name = s => typeof s === 'string' && s.length > 0 && s.length <= 120, share = n => Math.max(TUNE.floor, FULL - TUNE.repeat * n);
const total = (base, mult) => base * Math.max(1, mult), key = (stance, id) => `${stance}:${id}`;

/** Steps that pay, out of those held. */
function paid(d, special) {
  if (special) return d <= TUNE.specialHold ? d : Math.max(0, 2 * TUNE.specialHold - d);
  return Math.min(d, TUNE.holdFull) + Math.floor(clamp(d - TUNE.holdFull, 0, TUNE.holdEnd - TUNE.holdFull) / 4);
}
/** Where the held trick is in links. It is never dropped while held. */
const heldAt = c => c.links.findLastIndex(l => l.trick === c.holding.trick && l.on === c.holding.on);
/** Points the held trick has made by a step, besides those for starting it. */
function heldPoints(c, tick) {
  const h = c.holding, t = h && trick(h.trick); if (!t?.hold) return 0; const l = c.links[heldAt(c)], same = t.family === 'grind' && h.on === c.lastOn ? TUNE.sameRail : FULL;
  return Math.floor(t.hold * paid(Math.max(0, tick - h.since), t.special) * share(c.done[key(l.stance, l.trick)] - 1) * same / (HZ * FULL * FULL));
}
const worn = (w, meter, n) => ({ ...w, [meter]: Math.min(FULL, w[meter] + n) });

/** The rules, with the helping settings that change them. gaps gives the points of each named gap, and then any other gap is refused; the browser and the server must be given the same ones. */
export function makeRules({ alwaysSpecial = false, perfectBalance = false, gaps } = {}) {
  const meter = n => alwaysSpecial ? FULL : clamp(n, 0, FULL);
  /** Points onto the pile, and the special meter with them. */
  const pay = (c, points, fills = true) => { const base = Math.min(TUNE.baseTop, c.base + points); return { ...c, base, total: total(base, c.mult), special: fills ? meter(c.special + Math.floor(points / TUNE.fill)) : c.special }; };
  /** Ends the held trick. */
  const settle = (c, tick) => {
    const h = c.holding; if (!h) return c; const t = trick(h.trick); if (h.trick === 'run-out') return { ...c, holding: null };
    const points = heldPoints(c, tick), at = heldAt(c), o = pay(c, points, !t.special), d = Math.min(tick - h.since, TUNE.wearFull);
    o.links = c.links.map((l, i) => i === at ? { ...l, points: l.points + points } : l); o.holding = null;
    if (METERS.includes(t.family)) o.wear = worn(c.wear, t.family, Math.floor(d * FULL / TUNE.wearFull)); if (t.family === 'grind') o.lastOn = h.on;
    return o;
  };
  /** Adds one trick to the combo. */
  const link = (c, t, stance, on, spin = 0) => {
    const k = key(stance, t.id), n = Object.hasOwn(c.done, k) ? c.done[k] : 0, same = t.family === 'grind' && on === c.lastOn, spends = t.id === 'revert' || t.id === 'palm-slide', over = spends && c.reverts >= TUNE.reverts;
    let points = over ? 0 : Math.floor(t.base * (spin ? Math.floor(Math.abs(spin) / 2) : 1) * share(n) * (same ? TUNE.sameRail : FULL) / (FULL * FULL));
    // Flips carry a rider from one surface to the next. That can only happen in one time in the air, so it is quick by itself.
    if (SURFACE.includes(t.family) && !same) {
      let i = c.links.length - 1, flip = null; const hop = l => l.trick === 'ollie' || l.trick === 'nollie';
      for (; i >= 0 && (hop(c.links[i]) || trick(c.links[i].trick).family === 'flip'); i--) if (!flip && !hop(c.links[i])) flip = c.links[i];
      const l = c.links[i], f = l && trick(l.trick).family; if (flip && l && SURFACE.includes(f) && (l.on ?? f) !== (on ?? t.family)) points += Math.floor(TUNE.flow * share(c.done[key(flip.stance, flip.trick)] - 1) / FULL);
    }
    const counts = l => !KEEP.includes(trick(l.trick).family), raises = !KEEP.includes(t.family) && !same && !c.links.filter(counts).slice(-TUNE.window).some(l => l.trick === t.id && l.stance === stance);
    const mult = clamp(c.mult + (raises ? 1 : over || same ? -1 : 0), Math.min(c.mult, 1), TUNE.multTop), o = pay({ ...c, mult }, points, !t.special), l = { trick: t.id, stance, points, spin }; if (on !== undefined) l.on = on;
    o.links = [...c.links, l]; if (o.links.length > LINKS) o.links.splice(c.holding && heldAt(c) === 0 ? 1 : 0, 1);
    o.count = c.count + 1; o.done = { ...c.done, [k]: n + 1 }; if (spends) o.reverts = c.reverts + 1; if (t.special) o.special = meter(c.special - TUNE.cost);
    if (METERS.includes(t.family)) o.wear = worn(c.wear, t.family, TUNE.wearStart + (same ? TUNE.wearSame : 0));
    return o;
  };
  /** The combo after an event, or null when it cannot follow. */
  const next = (c, e) => {
    const h = c.holding, off = h?.trick === 'run-out';
    switch (e.k) {
      case 'trick': case 'hold': {
        const t = trick(e.trick), held = e.k === 'hold'; if (!t || held !== (t.hold !== undefined) || t.id === 'spin' || t.id === 'run-out' || (e.stance !== 'regular' && e.stance !== 'switch') || (e.on !== undefined && !name(e.on))) return null;
        // While something is held, only flatland tricks in a manual and foot tricks off the board can be done.
        if (h && (held || !(off ? t.family === 'foot' : t.family === 'manual' && trick(h.trick).family === 'manual'))) return null;
        if (t.special && c.special < FULL) return null; if (t.family === 'grind' && e.on === undefined) return null;
        if (t.id === 'steam') { if (c.base || c.mult || h) return null; const o = link(c, t, e.stance); o.special = meter(Math.max(c.special, Math.min(TUNE.steamTop, c.special + TUNE.steam))); return o; }
        const o = link(c, t, e.stance, e.on); if (held) { o.holding = { trick: t.id, since: e.tick }; if (e.on !== undefined) o.holding.on = e.on; } return o;
      }
      case 'spin': {
        if (!whole(e.quarters, -TUNE.quarters, TUNE.quarters) || h) return null; const l = c.links.at(-1), q = Math.abs(e.quarters);
        if (l && l.spin === 0 && AIR.includes(trick(l.trick).family)) { const more = Math.floor(l.points * q * TUNE.quarter / FULL), o = pay(c, more, !trick(l.trick).special); o.links = [...c.links.slice(0, -1), { ...l, points: l.points + more, spin: e.quarters || 0 }]; return o; }
        return q > 1 ? link(c, trick('spin'), l?.stance ?? 'regular', undefined, e.quarters) : c.status === 'open' ? { ...c } : null;
      }
      case 'release': return h && !off && h.trick === e.trick ? settle(c, e.tick) : null;
      case 'gap': {
        if (!name(e.gap)) return null; const worth = gaps ? Object.hasOwn(gaps, e.gap) ? gaps[e.gap] : null : TUNE.gap; if (!whole(worth, 0, 1e6)) return null;
        const k = key('gap', e.gap), n = Object.hasOwn(c.done, k) ? c.done[k] : 0, o = pay(c, Math.floor(worth * share(n) / FULL)); o.done = { ...c.done, [k]: n + 1 }; return o;
      }
      case 'off': return c.status === 'open' && !off ? { ...settle(c, e.tick), holding: { trick: 'run-out', since: e.tick } } : null;
      case 'on': return off ? settle(c, e.tick) : null;
      case 'land': {
        if (c.status !== 'open' || off || typeof e.clean !== 'boolean') return null; const o = settle(c, e.tick);
        return { ...o, status: 'banked', total: e.clean ? o.total : Math.floor(o.total / FULL) * TUNE.sloppy + Math.floor(o.total % FULL * TUNE.sloppy / FULL), special: e.clean ? meter(o.special + Math.min(TUNE.clean, Math.floor(o.base / 10))) : o.special };
      }
      // A fall with no combo still empties the special meter.
      case 'bail': return { ...c, status: 'lost', total: 0, holding: null, special: meter(0) };
      default: return null;
    }
  };
  return Object.freeze({
    version: VERSION, trick,
    fresh: before => ({ v: 1, status: 'none', from: before?.tick ?? 0, tick: before?.tick ?? 0, next: 0, base: 0, mult: 0, total: 0, links: [], count: 0, done: before ? { ...before.done } : {}, wear: { grind: 0, manual: 0, lip: 0 }, holding: null, lastOn: null, reverts: 0, special: meter(before?.special ?? 0) }),
    add(c, e) {
      if (!e || typeof e !== 'object' || (c.status !== 'none' && c.status !== 'open') || e.seq !== c.next || !whole(e.tick, c.tick, Number.MAX_SAFE_INTEGER)) return c;
      const o = next(c, e); if (!o) return c; if (o.status === 'none') o.status = 'open'; if (c.next === 0) o.from = e.tick; o.tick = e.tick; o.next = c.next + 1; return o;
    },
    worth: (c, tick) => c.status === 'open' && whole(tick, c.tick, Number.MAX_SAFE_INTEGER) ? total(Math.min(TUNE.baseTop, c.base + heldPoints(c, tick)), c.mult) : c.total,
    balance: (b, m, lean, wear, stat, held) => perfectBalance ? { at: 0, drift: 0 } : tip(b, m, lean, wear, stat, held),
  });
}

/** How hard each meter pulls, per second squared. */
const PULL = { grind: 5, manual: 4.5, lip: 5.5 }, LEAN = 9, WOBBLE = 1.1, SWAY = 200, DRAG = .8;
/** A pole balanced on end: the further over, the harder it pulls. Wear makes it pull harder, the balance stat softer, and a slow sway means nobody can stand still for ever. */
function tip(b, m, lean, wear, stat, held) {
  const h = clamp(num(held), 0, 1e9), w = clamp(num(wear), 0, FULL), tired = Math.min(1, w / FULL + h / TUNE.wearFull), pull = (PULL[m] ?? PULL.grind) * (1 + 3 * tired) * (1 - .04 * clamp(num(stat), 0, 10));
  // The sway starts to one side or the other by how worn the meter is, so it differs from trick to trick and is the same in a replay.
  const p = h % SWAY / SWAY, sway = (p < .25 ? 4 * p : p < .75 ? 2 - 4 * p : 4 * p - 4) * (Math.floor(w) % 2 ? -1 : 1), at = clamp(num(b.at), -1, 1), was = clamp(num(b.drift), -20, 20);
  const drift = was + (pull * at + LEAN * clamp(num(lean), -1, 1) + WOBBLE * (1 + tired) * sway - DRAG * was) / HZ; return { at: clamp(at + drift / HZ, -1, 1), drift };
}
/** The plain rules, as ranked runs are scored. */
export const rules = makeRules();

/** A whole run of events, scored combo by combo. Null if any event was refused, so a made-up list cannot pass for a run. */
export function tally(events, r = rules) {
  if (!Array.isArray(events)) return null; let c = r.fresh(), sum = 0, best = 0, combos = 0;
  for (const e of events) { if (c.status === 'banked' || c.status === 'lost') c = r.fresh(c); const n = r.add(c, e); if (n === c) return null; c = n; if (c.status === 'banked') { sum = Math.min(Number.MAX_SAFE_INTEGER, sum + c.total); best = Math.max(best, c.total); combos++; } }
  return { score: sum, best, combos, last: c };
}

/** Slow motion. It has a meter of its own, because spending the special meter on it would change scores by something the events do not say. */
export const FOCUS = Object.freeze({ /** How slow it gets, and the change allowed in a step. */ slow: .4, ease: .02, /** Steps from full to empty, and from empty to full. */ lasts: 3 * HZ, fills: 12 * HZ, /** Least needed to start. */ start: 250 });
export const newFocus = () => ({ left: FULL, on: false, scale: 1 });
/** One step. It starts only with a full special meter, and lasts until let go or empty. scale is what to multiply time by; use it only alone, since players online share a clock. */
export function focus(f, want, special) {
  const on = !!want && f.left > 0 && (f.on || (f.left >= FOCUS.start && special >= FULL)), left = clamp(f.left + (on ? -FULL / FOCUS.lasts : FULL / FOCUS.fills), 0, FULL);
  return { left, on: on && left > 0, scale: clamp(f.scale + (on ? -FOCUS.ease : FOCUS.ease), FOCUS.slow, 1) };
}
