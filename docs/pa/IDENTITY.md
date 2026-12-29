# The look, sound and voice of Strait Up: Port Angeles

The name says where the game goes: from the Strait, straight up to Hurricane Ridge. Everything here follows from that line.

## Name

- **Strait Up: Port Angeles** in full the first time, **Strait Up** after that. Never "UW Simulator", and never its logo ([rule 3](../../CONTRIBUTING-PA.md)).
- The repository is still `PA-Vacation`.
- Wherever the game is introduced, say that it is a spin-off of UW Simulator by Ryan Panda.

To change the name: `src/pa/brand.ts`, the title in `index.html`, `public/assets/pa/site.webmanifest`, and the words in `tools/pa/make_wordmark.py`.

## Logo

Five lines. The lowest is the water, each one above it rises a little more, and the top one is a peak in snow. The sun is the only warm thing in it.

| Use | File |
|---|---|
| Name and mark, dark or light page | `brand/logo-on-dark.svg`, `brand/logo-on-light.svg` |
| Mark alone, 48 px and up | `brand/mark.svg`, `brand/mark-1024.png` |
| Mark alone, smaller | `brand/mark-small.svg` (three thicker lines) |
| One colour: stamps, stickers | `brand/mark-one-colour.svg` |
| Link previews, 1280 by 640 | `brand/social.png` |

"Up" always sits higher than "Strait" and is always the warm colour. Don't put the mark on a busy photo without its dark tile. It is drawn once, in `src/pa/logo.ts`; `node tools/pa/make_brand.mjs` makes every file from it.

## Title screen

The menu is the logo at full size. Its line is the real climb by road from City Pier to Hurricane Ridge (`src/pa/climb.ts`, measured from the game's ground by `node tools/pa/make_climb.mjs`), and the choices are stops along it, with Play at sea level.

- The sun, the one sockeye thing on the screen, rides to the choice. The camera behind climbs with it, and never stops floating.
- Edmonds looks past the ferry to the Olympics, where the boat is going. Port Angeles looks over the harbour to town and the mountains.
- Each stop up the line sounds one note higher, in the key of the title music. A ship's horn opens the screen and sees you off.
- On a phone held upright the climb stands up, with Play by the thumb.
- It opens with the name and "Click to start" ("Tap" on a touch screen, "Press A" with a controller). Browsers keep a page silent until the player presses something, so that press is what starts the music.
- To add a choice, add one `bt(...)` line in `src/pa/title.ts`; the stops space themselves. `src/pa/titleCam.ts` has the views.

## Screens in play

`src/pa/screens.css` restyles the windows, the on-screen display and dialogue; the markup stays the original's. `src/pa/chart.ts` draws the maps' pins, compass and scale.

- Things that report (clock, money, prompts, the current task) are dark glass. The line in the corner card is the climb, filled as far as the player is to the next level.
- Place names and announcements are painted wooden signs, like a trailhead's. Messages are slips of paper.
- Windows open with an evening sky over the ridge. The pause menu is the climb again, stood up at the side with the town in view.
- The maps are sailing charts: buff land, pale sea, a compass for the small map's rim. `src/pa/chartpic.ts` recolors the map pictures in the build and the dev server. The pictures in `public/` keep the original's colors, which several map tools look for.
- A new kind of place gets its pin in `BY` in `chart.ts`.

## Colours

In `src/pa/palette.ts`, and as variables in `src/pa/theme.css`.

| Name | Colour | For |
|---|---|---|
| Ink | `#0b2530` | Text, dark panels, the loading screen |
| Sea | `#11596b` | Buttons, links, sliders |
| Tide | `#2f8f97` | Second water colour, in pictures |
| Fog | `#a9d3d6` | Quiet text on dark |
| Snow | `#eef3ef` | Pages |
| Fir | `#6fae8d`, `#2c6a4c` on light | Things that are fine |
| Sockeye | `#ff8a66` | The one loud colour: what matters now. One thing per screen |
| Beacon | `#a63a22` | Stop, delete, and "Up" on a light page |

Sockeye is for dark backgrounds and for fills with ink on top. It is too pale for text on snow; use Beacon.

## The phone

The first page shows one card in Sockeye, the newest message you have not read, and nothing else in that colour but the small counts. Under it: what to do next, who is here, search, four folders and a dock. No page scrolls.

![The phone: first page, a folder, search, notifications, and held sideways](../images/pa/phone.webp)

- **Every app is two taps away.** Put a new app in a folder and give it one line of words in `src/pa/phone/folders.ts`. Until then it lands in "Things to do" by itself.
- **To say something on the first page**, add to `GLANCES` (`src/regions/pa/firstpage.ts`). Toasts with a heading are kept under Notifications (`src/pa/phone/notices.ts`).
- **Only things you look up or choose from are apps.** What you do with your body, like walking or getting on a board, is always there and never on the phone.
- Tabs in an app: a `.two` row of buttons with `aria-pressed`, so LB and RB turn them.

## Lettering

- **National Park** for names and headings. It is drawn after the routed wooden signs at park entrances, which is the kind of sign this town has at the end of the road.
- **Figtree** for everything you read or press.
- **Bricolage Grotesque**, the original game's heading face, stays on a few shop signs.

The original's campus is not in this game. `src/pa/recolor.ts` turns the colours in upstream's stylesheets into variables at build time, so its files are not edited and updates still merge. `src/pa/reword.ts` does the same for lines of upstream's text that only make sense on its campus.

## Pictures and 3D

- **True shape, soft light, few props.** Streets, hills and building shapes are measured, so nothing is squashed or exaggerated to look cute. The jokes are in the words, not in the shapes.
- **Colour comes from weather.** Wet greens, slate blues, grey light, and then a short warm evening. If a scene has no warm spot, add a lit window, a buoy or a sign, not a filter.
- **Lines rise.** Ridge lines and water lines are the only ornament. They are under the name of every page and on the phone's first page. No badges, seals, anchors in circles or city, park, tribal or school marks. Coast Salish designs belong to the people who make them, so they are never imitated.
- **Signs are flat:** one colour, one small white picture, one line of lettering.

## Vehicles

The cars, pickups, vans, trucks and buses on the streets are our own (`src/pa/models.ts` lists them). They are drawn in code, so there is nothing to download and nobody else's design or badge on them.

- `tools/pa/cars/kit.py` is the drawing kit. A car is two rounded shells, and glass, lamps, door gaps and lettering are drawn on a side, front, rear or top view and cut out of the shells' skin.
- `tools/pa/cars/fleet.py` has one short function for each vehicle. `modern(...)` makes most cars from measurements.
- To draw or change one: `pip install bpy pillow fonttools brotli`, `python tools/pa/cars/fleet.py <cache> pickup`, then `BAKE=tools/pa/cars/bake.json node tools/bake_models.mjs <cache> public/assets/models/x/ours pickup`.
- A new one goes into `bake.json` and the list in `src/pa/models.ts`. Keep the ids: online play counts on them.
- Do not copy a real make's face. A round-eyed off-roader with an upright slotted grille, for one, belongs to somebody.

The bicycle, the skateboard and the kick scooter come from `tools/pa/cars/rides.py`, the same way. A rider's hands and feet find the bars, pedals and deck by the shape, so try a changed one with somebody on it.

Clam Transit's bus (`src/regions/pa/fleet/clambus.ts`) is white over navy, and the light blue line along its side is the climb from City Pier to Hurricane Ridge, front bumper to back. The Olympics are on its tail, scallop shells on its seats.

## Street furniture

Lamps, benches, shelters, bins, signals and the rest are in `src/pa/props.ts`: cedar, black iron, galvanised steel and the sea green, as on the waterfront. Other code lights the lamps and sits people down on the benches, so keep the measures named at the top of that file.

Trees, hedges and garden shrubs are what grows here: bigleaf maple, red alder, cherry, Douglas fir, western red cedar, salal, Oregon grape, snowberry, red-flowering currant and sword fern. They are painted and built when the game starts (`src/regions/pa/plants/`), and show flowers and berries in their months. In the chess set (`src/pa/chessmen.ts`) the rooks are lighthouses, the knights orcas, and the king wears a mariner's star. The game to challenge people at is paintball at Splat Creek (`src/regions/pa/paint/`), Sockeye against Tide, on a gravel field of crab pots, logs and net floats. Chess is played at stone tables with cedar stools in five city parks and at Peninsula College (`src/regions/pa/chess/tables.ts`), with six made-up locals.

## Sound

- **Title:** a ship's horn, then Chill Wave, wide and unhurried, to go with the slow glide over the water.
- **Menus, phone and rewards:** things you could pick up on the beach. A tap on driftwood for a click, cedar bars for good news, a drop of water for something found, a brass buoy bell for a message. All in the title music's scale; forward rises, back falls, and "no" is a knock without a note. A finished mission climbs five notes, one for each line of the logo. `tools/pa/make_ui_sounds.py` makes them.
- **The world:** real things, recorded, and nothing cartoonish. Rain that fell in Seattle's Discovery Park, an American crow, a real dog. What only moves air or knocks wood (wind, booms, chess pieces, wheels) is modelled. `tools/pa/make_world_sounds.py` makes what `make_sounds.py` does not cover. The original's recordings stay in the source and out of the build, but for a morning's birds and two drum loops; a new sound has to go in one of our lists.
- **In town:** porch and pier music. Acoustic guitar, banjo, accordion, upright bass, brushed drums; reverb guitar for driving. 70 to 110 beats a minute, or up to 170 for surf.
- **On the phone:** the rest of what people here play. Classic punk and hardcore next to 2000s pop-punk, post-hardcore and emo, then smaller sections of rock and hip-hop. Each kind has its own button. Garage recordings and small bands fit better than polished ones. No slurs.
- **Up the ridge:** less and less. Single guitar or piano notes, then wind.
- **At sea:** a low foghorn and a bell buoy before any melody.
- **Not in the town itself:** trailer drums, loud synths, sea shanties played straight, or flute-and-drum "nature" music that borrows from Native music.
- Songs are listed in `src/pa/music.ts`. Only CC0 or CC BY, with the author in the credits. `tools/pa/make_music.py` and `tools/pa/make_band_music.py` make the files.

## Voice

Dry, kind and short, like a neighbour who has seen this weather before. The town is never the butt of the joke; the rain, the gulls and the player are. Buttons say what they do and are never funny.

## Made-up names

Names have to stay invented ([rule 14](../../CONTRIBUTING-PA.md)). Check a new one against real businesses in Clallam County first.

| What | Change it in |
|---|---|
| Buses, car lot, phone shop, ride app, photo app and music app | `OURS` in `src/pa/brands.ts` |
| Shop signs: name, colour, lettering, picture | `SHOPS` in `src/pa/brands.ts` |
| Posts on the photo app | `FEED_PA` in `src/pa/brands.ts` |
| Police | `src/regions/police.ts` |

Every other shop sign keeps the plain name the map tools gave it (`public/data-pa/pois.json`). To brand one, add a line to `SHOPS` with that name on the left.
