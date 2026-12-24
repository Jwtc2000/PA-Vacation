# Skateboarding: contracts and Phase 1 plan

Phase 0 settles who owns which files and what the parts of skating say to each other. The agreed types are in [`src/skate/contracts`](../../src/skate/contracts/index.ts). Nothing in the game imports them yet, so the game plays exactly as before.

**Status:** the owner approved this plan and the start of Phase 1 on 2026-12-24. The UW campus is leaving the game, so the new skateboard will be the only one.

## What is already there

| Part | Today | What skating does with it |
|---|---|---|
| Skateboard | `src/vehicles/skate.ts`: push, brake, tuck, ollie, four flip tricks, falls | The new rider replaces it everywhere. It stays the default only until the owner has tried the new feel; its pose helpers, which draw other players, are kept while something uses them |
| Walking | `src/player/player.ts`: a Rapier kinematic capsule with wall runs, crouching and flips | Not rewritten. The off-board work in Phase 2 builds on it |
| Input | `src/core/input.ts` and `src/controls/`: rebindable keys, controller, touch | Still the only code that listens to devices. Skating reads it once a frame |
| Shared rules | `server/*.js` with a `.d.ts` beside each, imported by both the browser and the server | Scoring follows the same pattern |
| Things to do | `THINGS` in `src/regions/pa/town.ts`, Port Angeles only. Edmonds has its own object in `src/regions/edmonds/crossing.ts` | One entry in each, in Phase 2 |
| Phone | Being reworked separately | Nothing. Skating is a way of getting about, like walking and driving, and has no app or page. Its score shows on screen, and its stats and settings are in the pause menu |
| Tests | `npm test` runs every `tests/*.test.ts`, then five server suites: 297 before this change | New tests are `tests/pa_skate_*.test.ts`, so `npm test pa_skate` runs only those |

## Always there

The board is out whenever the player wants it, everywhere, with every move from the first minute. There is no mode to enter: any curb scores. Two-Minute Runs and the other set pieces are things to do in town that use the same board.

An activity can hold the board back while it runs, such as a scene, a cutscene or a race for cars. `src/skate/play.ts` keeps the list of who is holding it and why, so the player is told the reason, and it comes back by itself when the activity ends. Getting in a car, sitting down or boarding the ferry puts the board away as it does now.

## Differences from the brief

Where the brief and the game disagree, the plan does this:

1. **Contracts live in `src/skate/contracts`,** not a `contracts/` folder at the root, to keep upstream merges clean.
2. **Scoring is JavaScript with types beside it,** not TypeScript. The server runs plain Node and its image does not contain `src/`, so it could not load a TypeScript module from there.
3. **Port Angeles and Edmonds are separate pages with separate saves.** Only name, look and online seat cross with the ferry. Skating progress gets a save of its own that both read.
4. **Falls are set animations.** The board uses the shared ragdoll today. The new rider does not, but being hit by a car, and everything else that uses the ragdoll, stays as it is.
5. **Slow motion and game speed work only alone.** Players online share a clock, and the server sends back any board faster than 24 m/s. Top speed is therefore 20 m/s at any stat.
6. **60 frames a second is a target to measure.** It has been measured on an M1 MacBook Air at medium quality. No phone has been measured, and high quality in a large window drops to 45 to 55. The game lowers its resolution by itself to hold the rate.
7. **GitHub does not enforce the tests.** The rule on `main` lists no required check, so whoever merges must look first.
8. **The movement packet has room for seven tricks.** It is 28 bytes with three bits for the trick. Two bytes that boards leave unused can carry a full trick number and the state. That change is part of the online work in Phase 2.
9. **The server can check a combo for sense, not prove it.** It can recompute the score from the events and check times, places and speeds. It does not know the rails unless they are given to it.
10. **There is no licensed music.** Every song is free to use with credit, so there is nothing for a streamer mode to swap. It becomes a switch that turns off songs a player wants off and a player's own files.
11. **Weather does not touch grip today,** and will not unless `realGrip` is on.
12. **"Offline" means without our game server.** The page still has to load from somewhere; there is no installed offline copy.

### Names

Rules 13 and 14 of [CONTRIBUTING-PA.md](../../CONTRIBUTING-PA.md) keep out other games' material and real people. Common trick words that skaters use (ollie, kickflip, smith, feeble, crooked, boardslide, lipslide, manual, revert, wallride) stay. These get names of our own. The owner asked for new names on 2026-12-24; these are ours, and each is one line of text to change:

| In the brief | Here |
|---|---|
| Natas Spin | Post Spin |
| Bert Slide | Palm Slide |
| Sticker Slap | Wall Slap |
| Freak-Out | Blow Off Steam |
| Caveman | Running Mount |
| Classic Mode | Two-Minute Runs |
| S-K-A-T-E letters | S-T-R-A-I-T letters |
| C-O-M-B-O letters | T-I-D-E in one line |
| Secret Tapes | Lost Reels |
| Graffiti | Paint the Town |
| Trick Attack | Points Rush |
| Combo Mambo | One Long Line |
| Firefight | Crab Toss |
| Horse | Copycat |

## How the pieces meet

```
Input ──► InputSource ──InputFrame──► Rider ──TrickEvent──► ScoreRules ──► ComboSnapshot ──► screen, server
                                        ▲
   Rapier, rails, ramps ──► SkateSpace ─┘
```

- **Fixed steps.** The rider moves 120 times a second whatever the frame rate, and drawing blends between steps. The same inputs give the same ride, which makes tests and replays possible.
- **Events, not scores.** The rider never adds points. It says what happened, and the rules work out the score from whole numbers, so every machine agrees.
- **Plain data.** States, events, inputs and settings can be written as JSON. Only a rail in use holds a Three.js curve (`GrindSpline`), built by `openRail` from the stored `RailData`.
- **Ramps are tagged.** The rider never guesses from the shape of the ground whether something is a quarter-pipe.
- **Repeats.** Each repeat of a trick loses 10% of its base value, counted apart for regular and switch, down to a floor of 10%.

Changing a contract is its own small pull request, told to every open thread before it merges.

## File ownership

One owner per file. A thread that needs something in another's file asks for it and does not edit it.

| Files | Owner | Phase |
|---|---|---|
| `src/skate/contracts/`, `tests/pa_skate_contracts.test.ts`, this file | Orchestrator | 0 |
| `src/skate/core/`, `tests/pa_skate_core.test.ts`, `tests/pa_skate_shapes.ts` | 1 Movement | 1 |
| `server/skate/score.js`, `score.d.ts`, `tricks.js`, `tricks.d.ts`, `tests/pa_skate_score.test.ts` | 2 Scoring | 1 |
| `src/skate/input/`, `tests/pa_skate_input.test.ts` | 3 Input | 1 |
| `src/skate/space/`, `src/skate/lab/`, `tools/skate/`, `public/data-pa/skate/`, `public/data-edmonds/skate/`, `src/regions/pa/skate/`, `src/regions/edmonds/skate/`, `tests/pa_skate_space.test.ts`, `tests/pa_skate_rails.test.ts` | 4 Test park and rails | 1 |
| `src/skate/play.ts` (joins the four), `look.ts` (poses and board), `hud.ts` (score on screen), `tests/pa_skate_play.test.ts`, and every shared file below | Orchestrator | 1 sync |
| `src/skate/foot/` | 5 Off the board | 2 |
| `src/skate/town/`, `src/skate/ui/`, `src/skate/save/progress.ts` | 6 Progress, goals and pause menu | 2 |
| `src/skate/save/ugc/`, `src/skate/music/`, `src/skate/replay/` | 7 Player-made content and music | 2 |
| `server/skate/modes.js` and the other new files in `server/skate/`, `src/skate/net/`, `tests/pa_skate_modes.test.ts` | 8 Online modes | 2 |

### Shared files

No worker edits these. The orchestrator adds each hook in the sync pull request, a line or two each:

| File | Hook | When |
|---|---|---|
| `src/vehicles/vehicles.ts` | `small()` hands a board to the new rider; `enter`, `leave` and `rideState` tell it | Phase 1 |
| `src/controls/touch.ts`, `controls.css` | The board's buttons come from `src/skate/input` | Phase 1 |
| `src/regions/pa/town.ts`, `src/regions/edmonds/crossing.ts`, `src/regions/campus.ts` | One entry each | Phase 2 |
| `src/net/proto.ts`, `src/net/others.ts` | Trick number and state in bytes 14 and 15 for boards | Phase 2 |
| `server/sockets.js`, `server/campus.js` | One rate-limited `skate` message handed to `server/skate/` | Phase 2 |

These stay as they are: `src/vehicles/skate.ts`, `src/player/player.ts`, `src/core/input.ts`, `src/main.ts`, `src/core/state.ts`, `server/move.js`, `tests/run.mjs`. The open pull requests for the economy, seasonal events, history missions, interiors, beach finds and anti-cheat touch several of the shared files, so they should merge before the Phase 2 hooks. The campus removal changes many shared files too, so the Phase 1 hooks go on top of it.

## Phase 1 threads

All four can start at the same moment. Each works from the contracts and a stand-in for the others, on its own branch from `main`, and opens one pull request. Branch names carry no brand names.

Every thread finishes with `npm run check` and the full `npm test` green, touches only its own files, and says plainly what was not tried in the game.

### Thread 1: Movement (`pa-skate-core`)

**Builds** a `MakeRider`: riding, air, vert, grinds, manuals, wallrides, lip tricks and falls. Ground finding and tilt to the surface, spine and hip transfers, drops into banks, rail capture with side and trick choice, speed from slope, linking moves, quick recovery and Blow Off Steam. Off-board states are Phase 2; until then a dismount hands back to the player code.

**Needs** `SkateSpace`, `ScoreRules` and `InputFrame`. Uses simple shapes in `tests/pa_skate_shapes.ts` and a stub scorer until the sync.

**Tests**
- Every change of state is in `NEXT`, over 10 minutes of random input from fixed seeds, with no NaN and no fall through the floor.
- The same inputs give the same states when frames are 1/144, 1/60 and 1/20 s long.
- A pop within the buffer before and after a rail's edge catches it. One outside the envelope does not.
- Front and back sides come out right from both sides of a rail, both ways along it, in both stances.
- A spine transfer lands on the far ramp at every speed that clears it, and a straight launch lands on its own ramp.
- Speed rises going down a rail and falls going up, and never passes `TOP_SPEED`.

**Accepted when** those pass and one step costs under 0.1 ms on average in Node with the simple shapes.

### Thread 2: Scoring (`pa-skate-score`)

**Builds** `ScoreRules` and the trick list: points, multiplier, repeats by stance, balance wear that lasts across ollies, penalties for riding the same rail twice running, for holding a special grind too long and for too many reverts, a bonus for quick changes between surfaces, the special meter and the slow-motion drain.

**Needs** nothing but the types. Plain JavaScript, no imports from `src/` except types in the `.d.ts`.

**Tests**
- Worked examples by hand for each rule, including the tenth and later repeats of one trick.
- Order matters and nothing else does: the same events always give the same snapshot, and arguments are never changed.
- Broken input (gaps in numbering, time going back, unknown tricks, huge numbers) changes nothing and never throws.
- Known exploits lose to honest play: hopping on one rail, endless reverts, tapping a manual, one flip over and over.
- Every total stays a whole number under 2^53 through a 60 minute combo.
- Node runs it with no build step.

**Accepted when** those pass and every trick id and family is unique and known.

### Thread 3: Input (`pa-skate-input`)

**Builds** an `InputSource` over the existing `Input`, plus the default layouts and the touch button set for the hook.

**Starting layout**

| Button | Keys | Controller | Touch |
|---|---|---|---|
| pop | jump (Space) | A | Ollie |
| flip | use (E) | X | Flip |
| grab | sab (Q) | B | Grab |
| grind | sense (R) | Y | Grind |
| spinL, spinR | walk (Alt), sprint (Shift) | LB, RB | swipe while in the air |
| low | crouch (C) | LT | Low |
| flat | flip (X) | RT | Flat |
| focus | horn (H) | press both sticks | Focus |
| dismount | ride (F) | LB and RB together | Exit |

Holding low while popping gives a nollie, since forward is already the push.

Keys go through the existing actions, so a player's own bindings carry over and no new default key is needed. `sense` was made for a campus game: if the campus removal takes that action out, the orchestrator adds a `grind` action on R in its place.

**Tests**
- A press shorter than a frame is seen once. One frame that makes 12 steps gives one hit. No steps in a frame loses nothing.
- Double and triple taps and long presses at the edges of their time windows.
- LB and RB together only dismount, and never also spin.
- No two buttons share a key, controller button or touch place, including after rebinding.
- Letting go, losing focus or opening a window leaves nothing held.
- A recorded ride plays back as the same frames.

**Accepted when** those pass and every button works on all three devices. A real controller and phone are for the owner to try.

### Thread 4: Test park and rails (`pa-skate-park`)

**Builds** three things:
1. `SkateSpace` twice over: on Rapier for the game, and the same questions on the park's shapes for tests.
2. A test park on a page of its own, `src/skate/lab/index.html`, open only in development. Quarter-pipes, a spine, a hip, a bowl, a speed lane, rails at several heights and slopes, walls to ride and named gaps. It runs without the city, so it starts in seconds.
3. `tools/skate/make_rails.py`, which reads the finished map squares in `public/data-pa/c` and `public/data-edmonds/c` and writes curbs, ledges, seawalls and railings as one `SkateSet` for each square. Hand-made spots go in the two `skate/` region folders. The map has few railings and ledges, so curbs come from the tool and the good spots are made by hand.

**First pass of the city:** downtown and the waterfront in Port Angeles, and the terminal in Edmonds. The rest follows once the size is known.

**Tests**
- Both versions of `SkateSpace` agree on 10,000 random questions in the park.
- Nothing dropped or thrown at the park at up to 20 m/s gets through it.
- Every stored rail opens, has a unique id, bends less than `MAX_BEND`, and lies within 15 cm of the ground or its wall.
- Running the tool twice gives the same bytes, and ids stay the same when an unrelated street changes.
- Transfers are listed on both ramps.

**Accepted when** those pass, the rails for both towns come to under 1 MB compressed with the size in the pull request, and the empty park holds 60 frames a second on the owner's Mac.

### Order and sync

Merge order is 2, 3, 4, 1: the rider comes last because it uses the other three. Each merges alone, with a merge commit, after its checks are green.

The orchestrator then writes `src/skate/play.ts` and the Phase 1 hooks in one more pull request. The new rider starts behind `?skate` in the address, so the current board stays the default until the owner has tried the feel.

**The gate before Phase 2**
- The full test suite is green on the joined code.
- A ten-minute playtest in a visible browser on the owner's Mac: push, ollie, grind, manual, spine transfer, wallride, fall and recover, with a recorded clip.
- 60 frames a second in the park and downtown at medium quality, with 95% of frames under 18.3 ms.
- With the owner's yes, the new rider becomes the default, `?skate` goes, and the old controls are no longer used.
- The owner says the feel is right.
