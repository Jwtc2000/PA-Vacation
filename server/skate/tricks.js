// The trick list, shared by the browser and the server. Plain data: how a trick looks and which buttons give it belong to the rider.
// A trick with `hold` is held (hold and release events). One without is over at once (a trick event).
const T = (family, rows) => rows.map(([id, n, base, more]) => Object.freeze({ id, n, family, base, ...more })), S = { special: true };
/** id, name, points once, then: hold = points a second, steps = 120ths of a second a flip needs before it can be landed. */
export const TRICKS = Object.freeze([
  ...T('flip', [
    ['kickflip', 'Kickflip', 100, { steps: 42 }], ['heelflip', 'Heelflip', 100, { steps: 42 }], ['shuvit', 'Shove-It', 100, { steps: 36 }], ['impossible', 'Impossible', 200, { steps: 48 }],
    ['varial-kickflip', 'Varial Kickflip', 200, { steps: 48 }], ['varial-heelflip', 'Varial Heelflip', 200, { steps: 48 }], ['hardflip', 'Hardflip', 250, { steps: 52 }], ['inward-heelflip', 'Inward Heelflip', 250, { steps: 52 }],
    ['double-kickflip', 'Double Kickflip', 300, { steps: 60 }], ['double-heelflip', 'Double Heelflip', 300, { steps: 60 }], ['360-shuvit', '360 Shove-It', 250, { steps: 52 }], ['double-impossible', 'Double Impossible', 400, { steps: 66 }],
    ['360-flip', '360 Flip', 350, { steps: 60 }], ['laser-flip', 'Laser Flip', 400, { steps: 62 }], ['360-hardflip', '360 Hardflip', 450, { steps: 66 }], ['360-inward-heelflip', '360 Inward Heelflip', 450, { steps: 66 }],
    ['triple-kickflip', 'Triple Kickflip', 550, { steps: 80 }], ['triple-heelflip', 'Triple Heelflip', 550, { steps: 80 }], ['540-shuvit', '540 Shove-It', 450, { steps: 70 }], ['triple-impossible', 'Triple Impossible', 650, { steps: 84 }],
    ['pressure-flip', 'Pressure Flip', 200, { steps: 44 }], ['pressure-heelflip', 'Pressure Heelflip', 200, { steps: 44 }],
    ['riptide-flip', 'Riptide Flip', 1500, { steps: 96, ...S }], ['storm-front', 'Storm Front', 1800, { steps: 108, ...S }],
  ]),
  ...T('grab', [
    ['indy', 'Indy', 100, { hold: 200 }], ['melon', 'Melon', 100, { hold: 200 }], ['mute', 'Mute', 100, { hold: 200 }], ['nosegrab', 'Nose Grab', 100, { hold: 200 }], ['tailgrab', 'Tail Grab', 100, { hold: 200 }],
    ['crail', 'Crail', 125, { hold: 225 }], ['method', 'Method', 125, { hold: 225 }], ['stalefish', 'Stalefish', 125, { hold: 225 }], ['rocket', 'Rocket Air', 150, { hold: 250 }], ['japan', 'Japan Air', 150, { hold: 250 }],
    ['crossbone', 'Crossbone', 150, { hold: 250 }], ['airwalk', 'Airwalk', 200, { hold: 275 }], ['crab-grab', 'Crab Grab', 1200, { hold: 600, ...S }],
  ]),
  // Every grind needs `on`, the rail's id.
  ...T('grind', [
    ['fifty', '50-50', 100, { hold: 100 }], ['five-o', '5-0', 125, { hold: 125 }], ['nosegrind', 'Nosegrind', 125, { hold: 125 }], ['smith', 'Smith', 175, { hold: 150 }], ['feeble', 'Feeble', 175, { hold: 150 }],
    ['crooked', 'Crooked', 175, { hold: 150 }], ['overcrook', 'Overcrook', 200, { hold: 160 }], ['boardslide', 'Boardslide', 150, { hold: 125 }], ['lipslide', 'Lipslide', 175, { hold: 125 }],
    ['noseslide', 'Noseslide', 150, { hold: 125 }], ['tailslide', 'Tailslide', 175, { hold: 140 }], ['bluntslide', 'Bluntslide', 250, { hold: 175 }], ['nosebluntslide', 'Nosebluntslide', 250, { hold: 175 }], ['darkslide', 'Darkslide', 350, { hold: 200 }],
    ['post-spin', 'Post Spin', 200, { hold: 200 }], ['log-roll', 'Log Roll', 1200, { hold: 500, ...S }], ['king-tide', 'King Tide', 1400, { hold: 550, ...S }],
  ]),
  ...T('manual', [
    ['manual', 'Manual', 100, { hold: 80 }], ['nose-manual', 'Nose Manual', 100, { hold: 80 }], ['one-foot', 'One-Foot Manual', 200, { hold: 140 }], ['spacewalk', 'Spacewalk', 150, { hold: 120 }], ['pogo', 'Pogo', 150, { hold: 120 }],
    ['truckstand', 'Truckstand', 150, { hold: 120 }], ['casper', 'Casper', 200, { hold: 130 }], ['anti-casper', 'Anti-Casper', 200, { hold: 130 }], ['crab-walk', 'Crab Walk', 1000, { hold: 400, ...S }],
    // Done at once, in the middle of a held one.
    ['pivot', 'Pivot', 75], ['body-varial', 'Body Varial', 125],
  ]),
  ...T('lip', [
    ['axle-stall', 'Axle Stall', 100, { hold: 150 }], ['nose-stall', 'Nose Stall', 125, { hold: 160 }], ['tail-stall', 'Tail Stall', 125, { hold: 160 }], ['board-stall', 'Board Stall', 125, { hold: 160 }],
    ['disaster', 'Disaster', 175, { hold: 175 }], ['blunt-stall', 'Blunt Stall', 200, { hold: 200 }], ['nose-blunt-stall', 'Nose Blunt Stall', 225, { hold: 200 }], ['handplant', 'Handplant', 250, { hold: 225 }],
    ['lighthouse', 'Lighthouse', 1200, { hold: 500, ...S }],
  ]),
  ...T('wall', [['wallride', 'Wallride', 200], ['wallplant', 'Wallplant', 200], ['wall-push', 'Wall Push', 50], ['wall-slap', 'Wall Slap', 200]]),
  // These keep a combo going and do not raise the multiplier.
  ...T('link', [['ollie', 'Ollie', 25], ['nollie', 'Nollie', 25], ['revert', 'Revert', 50], ['palm-slide', 'Palm Slide', 75], ['spine-transfer', 'Spine Transfer', 250], ['hip-transfer', 'Hip Transfer', 200], ['bank-drop', 'Bank Drop', 250]]),
  // `spin` is a turn with no other trick in it. The rules add it themselves from a spin event.
  ...T('roll', [['spin', 'Spin', 50], ['front-roll', 'Front Flip', 500], ['back-roll', 'Backflip', 500], ['ridge-runner', 'Ridge Runner', 2000, S]]),
  // `run-out` is what the snapshot holds between off and on. Steam is blown off after a fall, for the special meter and no points.
  ...T('foot', [['run-out', 'Run-Out', 0], ['run-mount', 'Running Mount', 100], ['steam', 'Blow Off Steam', 0]]),
]);
const BY = new Map(TRICKS.map(t => [t.id, t]));
/** Undefined for anything not on the list. */
export const trick = id => BY.get(id);
/** Which balance a trick takes, or null. */
export const meterOf = id => { const t = BY.get(id); return t && t.hold !== undefined && (t.family === 'grind' || t.family === 'manual' || t.family === 'lip') ? t.family : null; };
