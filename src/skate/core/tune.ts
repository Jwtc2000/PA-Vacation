/** Every number that shapes the feel, in one place: metres, seconds, radians, and steps where it says so. Each at() takes a stat from 0 to 10. */
export const T = {
  gravity: (hang: number) => 13.5 * (1 - .03 * hang), cruise: (speed: number) => 9 + .55 * speed, push: 6, brake: 9, roll: .035, over: .5,
  /** Turning, rad/s: slow, and at top speed. */ turnSlow: 3.4, turnFast: 1.5,
  pop: (ollie: number) => 3.9 + .13 * ollie, load: 2, loadTime: .3, vert: (air: number) => 1 + .015 * air,
  spin: (spin: number) => 5.2 + .32 * spin, shoulder: 1.6, settle: 5, flip: (flip: number) => 1.12 - .04 * flip, turned: (sw: number) => .85 + .015 * sw,
  /** Falls down a crest faster than this leave the ground, m/s. */ crest: 2, snap: .2, stepUp: .4,
  /** Off straight by this much is a fall, or is clean. */ crooked: 1.2, clean: .14, /** How much of a flip is enough. */ done: .6, slam: 22,
  /** Straight into something faster than this is a fall, m/s: riding, on two wheels, in the air, and along a rail. Slower only stops the board. */ hitRide: 14, hitManual: 11, hitAir: 13, hitRail: 9,
  /** Steps. */ link: 36, late: 18, transfer: 18,
  /** Reach of a rail: to the side, above it, below it. */ railWide: .85, railOver: .95, railUnder: .4, railMin: 2.8, railDrag: .05, post: .5, railJoin: .35, joinBend: 35 * Math.PI / 180,
  wall: .85, wallMin: 2.5, wallGravity: .3, wallTime: 260, plant: 5,
  manualMin: .8, manualDrag: .06, lipReach: .7, lipFast: 4.8, lipMin: 24, dropIn: 3.4,
  /** Steps on the ground after a fall, the soonest anyone is up, and what each press saves. */ down: 150, soonest: 50, mash: 22, steam: 6,
  far: 9, dropFar: 7, dropDeep: 14,
};
