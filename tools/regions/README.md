# Map regions

Each file here describes one place the map tools can build. `uw.json` is the campus and is the default, so running the tools as before builds exactly what it always did.

| Key | Meaning |
|---|---|
| `bbox` | West, south, east, north in degrees. Everything is downloaded for this box |
| `origin` | UTM zone 10N easting and northing (EPSG:32610) that becomes x 0, z 0 in the game |
| `outlines` | Extra building footprints besides OpenStreetMap: `seattle` for the city's 2023 outlines, or `null` |
| `lidar` | Where building heights come from: `ept` (a USGS Entwine set) or `copc` (tiles listed in an index, such as NOAA Digital Coast's copies) |
| `dem` | Ground elevation. Left out, `fetch_gis.py` asks the USGS elevation service. `usgs1m` reads the USGS 1 m tiles from a named lidar project instead, which is sharper and matches that project's lidar. `also` lists more surveys that fill its gaps |
| `joins` | Optional: the region this one is a district of, for `pa/join_districts.py` |
| `play` | The playable boundary: `lonlat` points, or `raster` points in 2 m pixels of the downloaded box |
| `campus` | OpenStreetMap relation and way ids of a campus outline, or `null`. Buildings inside get campus styles and a registry entry |
| `place_tags` | Optional. Tags whose named areas become place names in the game (the area shown on screen, the GPS and the helper's places), such as `{"amenity": ["school", "college"]}` for school and college grounds |
| `water_below` | Ground lower than this many metres is looked at for the water level (lake or sea) |
| `out` | Folder `process.py` writes the game data to. It is emptied first |
| `creeks` | Optional, for `fetch_creeks.py`: the National Hydrography Dataset subbasin (`huc8`) and the creeks to take from it, each with a rough width in metres |
| `surround` | Optional, for `make_surround.py`: the mountain the relief is sharpest over (`peak`), the box of 8 m coarse ground in game metres (`box`) and its height step (`hs`, default .02, which tops out at 1,305 m) |
| `ridge` | Optional, for `make_ridge.py`: a road out of the map to drive (`roads`, a name pattern), its width, the 1 m lidar DEM tile under its lower part (`lidar`) and the USGS 1/3 arc-second tiles for the rest (`dem13`) |
| `signals` | Optional, for `apply_signals.py`: the junctions with traffic lights, as longitude and latitude, taken from OpenStreetMap (`highway=traffic_signals`). Left out, the tool reads them from `data/raw/osm_nodes.json` |
| `transit` | Optional. The bus agency's GTFS feed (`gtfs`), the parody name the game shows (`name`) and the real agency (`real`), for `fetch_transit.py` |

## Downloading a region

Choose it with `REGION` and keep its raw files in their own folder:

```sh
mkdir -p data/raw-pa && cd data/raw-pa
export REGION=pa
python ../../tools/fetch_gis.py
python ../../tools/fetch_osm.py
python ../../tools/fetch_lidar.py
python ../../tools/fetch_imagery.py
python ../../tools/process.py
```

`fetch_gis.py` writes `extent.json`, which the others read, so run it first. The tools stop with an error when the folder you run them from is not the region's raw folder (`data/raw` for `uw`, `data/raw-<name>` otherwise), so a `REGION` left set in the shell cannot mix two regions; `make_surround.py` and `fetch_transit.py` run from the project folder instead. `REGION_ANY_DIR=1` turns the check off. `fetch_gis.py` also stops if the folder's `extent.json` was made for another box.

Tiles that still fail after a few tries stop the tool with a list of them instead of becoming holes, sea or black: run it again to retry (cached tiles are kept). An Overpass answer with a `remark` (a query that timed out or ran out of memory) counts as a failure and is not saved. `ALLOW_HOLES=1` builds anyway, leaving the failed tiles as holes, as the tools used to. Elevation tiles the USGS does not publish at all (a 404, out at sea) are expected and filled with the lowest ground, as before. `process.py` writes the region's `out` folder, `public/data-pa` for Port Angeles. The game does not load that folder yet, and the later steps (`apply_looks.py` and the rest) still work on `public/data` only.

Large downloads that several regions could share, such as elevation tiles, are kept in `data/cache`.

## Port Angeles lidar

`pa.json` uses the 2017 USGS Olympic Peninsula lidar (area C3), read from NOAA's public copy (dataset 9072). Other sets were checked on 2026-12-19 and lose:

| Set | Downtown Port Angeles |
|---|---|
| 2017 USGS Olympic Peninsula, area C3 (NOAA 9072) | Covers all of downtown, about 10 points per square metre |
| 2012 PSLC Jefferson and Clallam (NOAA 2506) | Only a strip along the shore, about 7 points per square metre |
| 2013 USGS Olympic Peninsula (NOAA 5008) | Does not reach Port Angeles |
| 2012 and 2015 Elwha River (USGS) | The river valley only |
| 2016 Western Washington QL1 (USGS) | Stops east of the Olympic Peninsula |

Lidar from 2017 does not show buildings finished since then. Those fall back to OpenStreetMap floor counts, as campus buildings newer than 2021 do.

`road_as` renames road classes before the build reads them, for classes the UW area never had: US 101 through Port Angeles is a
`trunk` road, which is built as a `primary` one.

`bridge_pin_within` (metres) keeps a bridge's end at the height the lidar saw when the ground model is cut away beneath it by more
than this, so the deck does not dip into the gap. Without it every bridge end is pinned to the ground, as the UW build does.

After `process.py`, `REGION=pa python tools/clear_streets.py` (from the repository root) moves trees and street furniture off the
roads and out of junctions.

Then `REGION=pa python tools/clear_paths.py` (same place) keeps walkers out of buildings: footpaths that OpenStreetMap draws
through a building leave the walking graph, and paths along a wall are narrowed in it. Both steps are safe to repeat.

`REGION=pa python tools/apply_signals.py` puts a working traffic light on every approach of the junctions listed under `signals`, and writes
their cycle to `nav.json` (`sig`). Run it after `clear_streets.py`, since that step changes neither the junctions nor their order; running
`process.py` again wipes the lights, so repeat it then.

## Second pass over the buildings

```sh
cd data/raw-pa
REGION=pa python ../../tools/fetch_overture.py      # needs pyarrow
REGION=pa python ../../tools/refine_buildings.py    # --measure only prints how well the roofs fit
```

`fetch_overture.py` downloads public [Overture Maps](https://overturemaps.org/) data for the box: businesses, address points and buildings.
`refine_buildings.py` runs after `process.py` and is safe to repeat. It fits each roof to the lidar as flat, stepped, gabled or hipped and keeps
the closest, tells shops, homes, sheds, schools, churches and workshops apart by what stands in them, and adds outlines the map lacked. Then run `clear_paths.py` and `make_far_buildings.py` again.

## The city's own maps

```sh
REGION=pa python ../../tools/fetch_city.py         # from the raw folder: city.json
REGION=pa python ../../tools/place_city.py         # after process.py and before refine_buildings.py
```

`fetch_city.py` reads the layers named in the region's `city` entry from the City of Port Angeles map server: shapes and type fields only, never
names, addresses or customer records. `place_city.py` gives each street its width between the kerbs (with parking lanes on wide main streets),
paves the real sidewalks, marks gravel streets, puts street lights and utility poles where they stand instead of a guessed lamp every 34 m, takes
out demolished buildings, adds missing ones the lidar also shows, and redraws an outline where the city's fits the lidar clearly better.
`place_business.py` then makes businesses look like what they are, and hangs all the shop signs.
Hydrants and fences are not placed: the city's server lists them without their shapes. Then run `refine_buildings.py`, `place_business.py` and, from the
repository root, `clear_streets.py`, `clear_stops.py`, `clear_paths.py` and `make_far_buildings.py`. It can be run again.

`python ../../tools/pa/fetch_parcels.py` (from the raw folder, `REGION=pa`) downloads what the county assessor says each piece of land is used for: outlines and use codes only. Then `python tools/pa/land_use.py` from the repository root puts that together with the city's building types and the Overture businesses, gives every building one type or more (`uses.json`), changes the looks that do not fit, and hangs signs for listed businesses that had none. Run it after `place_business.py` and before the scripts below; it can be run again.

`python tools/pa/wall_colors.py` (from the root, after land_use.py) paints buildings in the wall colours kept in `tools/regions/pa-walls.json`. `python tools/pa/read_walls.py` makes that file: it finds the street photos on Mapillary that show each building, reads the colour of the wall and throws the photo away. It needs a free Mapillary client token in the `MAPILLARY_TOKEN` variable and takes about half an hour. Run it again only for newer photos.

`python tools/pa/read_signs.py` makes `tools/regions/pa-signs.json` the same way: where the photos show traffic signs, hydrants and benches, and where they show that a corner has no stop sign. `tools/pa/make_signs.py` stands them.

`python tools/pa/back_walls.py` (from the root, after land_use.py) marks the walls of shops that are not a front (`bk` on buildings), so that alleys get plain walls and not display windows. Two short lists in it hold walls that street photos showed otherwise.

`python tools/pa/make_drives.py` from the repository root lays the driveways (areas with `dw` in the chunks) from the edges in `city.json`, moves trees out of them, and parks a car in about a third (`v` with 2 as its fourth number). Run it again after anything that moves buildings, streets or trees, and before the wires.

`python tools/pa/make_signs.py` then puts a street-name sign on the corners and stop signs on the smaller streets (`nameplate` and `stop` props, and `names.json` with the lettering). It fetches the city's count of sign posts at each corner the first time.

`python tools/pa/read_brush.py` finds the undergrowth on bluffs, in ravines and along the woods: squares where the 2017 lidar was stopped between knee and twice head height and the ground is green from the air. It leaves the beaches in `pa-shore-bare.json` clear, where the lidar took piles and boats for brush. Run `clear_bridges.py` after it. It writes `brush.bin`, which `src/regions/pa/thicket.ts` plants. Run it after anything that moves streets, driveways, signs or buildings, or brush will grow in them. The first run reads the lidar again (about 2 minutes, needs `laspy[lazrs]`) and keeps a summary in `data/cache`.

`python tools/pa/paint_lanes.py` paints the main streets: bike lanes, centre turn lanes, edge lines, turn arrows, stop lines and the crosswalks the map lacks (`lm` on roads, `mk` in chunks, `ln` in `nav.json` for where cars keep). What goes where is in `tools/regions/pa-lanes.json`, from OpenStreetMap's lane tags and Mapillary's street photos. It also fills about 60% of the parking spaces along downtown's streets (which ones is made up) and takes away parked cars that stood in a painted lane. Run it after `place_city.py` or anything else that changes a street's line or width, and after `make_signs.py`, which places the hydrants.

`python tools/pa/make_covers.py` lists the storm manholes and drains that lie on tarmac in `covers.json`.

`python tools/pa/make_boxes.py` then stands the green transformer boxes (`padbox`, `padbox3` props) where the city's transformers are not on a pole.

`python tools/pa/make_fences.py` puts up the yard fences. Along streets and alleys they stand where `tools/regions/pa-fences.json` says: `tools/pa/read_fences.py` measured about 18 km of them in street photos (place, height, kind and colour; it needs `MAPILLARY_TOKEN` and about 15 minutes) and noted 19,000 places on lot lines that are open. Elsewhere in the back yards, where no photo looks, they run on the lot lines in `parcels.json`; a yard with a measured fence goes on in the same kind, and which other yards have one is made up. Then run `make_trailers.py`, `make_carts.py`, `make_shopsigns.py`, `make_flags.py`, `make_wires.py`, `make_gardens.py` and `tools/skate/make_rails.py pa` again.

`python tools/pa/make_trailers.py` stands about 200 camping trailers, motorhomes, boats on trailers and other trailers in yards and along curbs, where street photos show them (`tools/regions/pa-trailers.json`). `tools/pa/read_trailers.py` lists the candidates; which of them are real, and of which kind, was sorted by eye. The models are in `src/regions/pa/trailers.ts`.

`python tools/pa/make_carts.py` stands the trash carts, alley tubs, dumpsters and utility cabinets listed in `tools/regions/pa-carts.json`, and hangs power boxes on poles. `python tools/pa/read_carts.py` makes that list from street photos, as `read_signs.py` does (about 20 minutes).

`python tools/pa/make_ramps.py` (after paint_lanes.py) puts curb ramps where the city's sidewalk lines meet the kerb, and the raised islands on Lauridsen Boulevard (`cr` and `ti` in the chunks). Which ramps have a yellow pad is a guess: those near a main street.

`python tools/pa/make_kerbs.py` (after paint_lanes.py) puts the red and yellow curbs of `tools/regions/pa-kerbs.json` and Lincoln Street's raised middle curb in the chunks (`kp`), and takes away cars parked along a red curb. `python tools/pa/read_kerbs.py found.json` looks for painted curbs in street photos (about 5 minutes); its finds were sorted by eye.

`python tools/pa/make_shopsigns.py` (after make_carts.py, before make_wires.py) stands the shop signs on poles listed in `tools/regions/pa-shopsigns.json`, gives each the made-up name of the shop beside it, and writes `shopsigns.json`. `python tools/pa/read_shopsigns.py found.json` measures the signs that street photos show (about 5 minutes); the list was then sorted by eye.

`python tools/pa/make_yard.py` (after make_carts.py, make_trailers.py and make_fences.py) stands what people keep in yards, on porches and beside shops: toys, garden furniture, pots, grills, flags, guard posts. Each part of town has its own list, `tools/regions/pa-yard-*.json`, read by eye from street photos; the script's head says what a line holds and `src/regions/pa/yard.ts` has the models.

`python tools/pa/garden_walls.py` (after make_retaining.py, make_fences.py and make_garden_steps.py, before make_yard.py) stands the low walls of stone, concrete, blocks, brick or timbers that hold up a front lawn beside the sidewalk, from `tools/regions/pa-garden-walls-*.json`: each was seen in a street photo, and the 2017 lidar points gave its line, foot and top. They share `rw` in `world.json` with the high retaining walls, so make_retaining.py takes them away and this has to run again after it.

`python tools/pa/photo_bushes.py` (after make_gardens.py and make_garden_steps.py; run it again after either) plants the bushes and clipped hedges of front yards (`bu`) from `tools/regions/pa-bushes-*.json`: place, size, shape and leaf colour of each, looked at one by one in street photos. The shrubs measured from the air (`garden.bin`) and small map trees that are the same plants are taken away. `src/regions/pa/plants/shrubs.ts` draws them.

`python tools/pa/make_garden_steps.py` (after make_gardens.py and make_fences.py, before make_yard.py) puts the steps between a sidewalk and a front yard on the map (`gs`), from `tools/regions/pa-garden-steps.json`, read by eye from street photos. The ground says how long and how high each flight is; the front path then leads to its top.

`python tools/pa/make_flags.py` (after make_shopsigns.py) hangs the lamp post banners and stands the feather flags listed in `tools/regions/pa-flags.json`, and writes `flags.json`. Run it again when lamp posts move.

`python tools/pa/make_campaign.py` stands the parody campaign signs (yards, busy corners, main roads) and writes `campaign.json`. Where they stand is made up; the names are jokes and live in `src/regions/pa/campaign.ts`. Run it again when streets, buildings or trees move.

Last, `python tools/pa/make_wires.py` from the repository root strings the overhead wires between the poles (`wires.json`). Run it again whenever
the poles move; `tests/pa_wires.test.ts` fails if that was forgotten.

`lidar_shift` in `pa.json` is how far east and south (metres) the lidar lies from OpenStreetMap: they use different datums, about 1 m apart here.

## Businesses

`place_business.py` (from the raw folder, after `refine_buildings.py`; safe to repeat) turns fuel stations into a canopy with pumps, a price
sign and one shop with one name, gives repair shops and fire stations roll-up doors, lays the parking lots the city has drawn, and paints
stalls in every lot with the parked cars standing in them; a car dealer's lot is full. Signs name the right trade: `trades.py` reads it from
the kind and the words of the real name, and makes up a name that says the same (something Pizza, something Tires). Real names never reach
the game. The sign sheet holds 840 names; offices give way to shops when it is full.

Port Angeles keeps `pois.json`, `uses.json` and `wires.json` with one entry on each line (one sign, one building number under its type,
one pole or wire), so that two changes to different entries merge by themselves. A tool that writes one of them calls `save(path, data)`
from `tools/pa/shared_lists.py`; `python3 tools/pa/shared_lists.py` puts all three back in that form, and `tests/pa_lists` checks it.

## Sea and creeks

`REGION=pa python ../../tools/fetch_creeks.py` (from the raw folder) writes `tools/regions/pa-creeks.json`, which is kept in the
repository, so it only needs running again to change the creeks.

`REGION_ANY_DIR=1 REGION=pa python tools/carve_water.py` (from the repository root) runs after `make_surround.py`,
`make_far_buildings.py` and `make_ridge.py`. Lidar flown at another tide leaves flat shelves just above the water level that the game
would show as dry land, such as the shore east of Ennis Creek; it turns them into sea bed, in `terrain.bin`, `outer.bin` and `far.bin`.
It also cuts creek beds and writes `streams.json`, which `src/world/streams.ts` draws. Creeks go through a pipe under roads, buildings
and embankments. It is safe to repeat. Run it
before `grade_roads.py` below; on ground that is already graded it can be run again, and leaves road surfaces alone.

`python tools/pa/shore_floor.py data/cache` (from the root, after `grade_roads.py`) lays in the real beaches and sea bed from the USGS CoNED
survey (1 m, Strait of Juan de Fuca, public domain, read straight from NOAA's copy; needs `rasterio`): the marina's west breakwater, the old
mill's spit, the wide low-tide beaches and how gently the bed shelves. It carries creeks over the new beach, moves the coast on `map.jpg`, and
takes off trees that the lidar saw in masts and piles. It marks `world.json` with `shore` and will not run twice on the same map. Then run
`tools/pa/place_shore.py`, `tools/pa/far_woods.py` and `tools/skate/make_rails.py pa`.

## Roads

`REGION=pa REGION_ANY_DIR=1 python tools/grade_roads.py` then grades every road and car park into the ground (`terrain.bin`): smooth
along its length, level across, with banks cut or filled beside it and the land next to a street a kerb's height above it. It also sets
the ends of road bridges to the height of the road that meets them. Run it once for each `process.py`, after any other tool that changes
the ground: it marks `world.json` as `graded` and stops when run again.

After `fetch_transit.py`, `REGION=pa REGION_ANY_DIR=1 python tools/clear_stops.py` moves bus stop signs that stand on the tarmac to the
kerb. Safe to repeat.

## Surroundings and the running game

`REGION=pa python tools/make_surround.py data/cache/tiles` (from the repository root, after `process.py`) writes what the game needs
beyond the chunks: the relief out to the horizon (`far.bin`, `far.json`), the ground around the map (`outer.bin`), the aerial sheets
(`photo_*.jpg`) and empty road and bus files for the land past the map. Then `REGION=pa python tools/make_far_buildings.py` fills `farb.bin` with
every building of the map as a plain box, which the far view draws past the view distance. It reads the region's `surround` entry: `peak` is the mountain
that gets a finer square of relief, `box` the outer ground in local metres.

USGS photographs stop at the border, so `REGION=pa REGION_ANY_DIR=1 python tools/fill_canada.py data/cache/s2` then fills the blank parts of
`photo_c.jpg` and `photo_d.jpg` with Copernicus Sentinel-2 pictures (needs `rasterio`). Safe to repeat.

The game plays one region per page: `?region=pa` in the address picks it, and its row in `src/core/region.ts` gives the data folder,
where a visitor starts, the title view, the playable outline and its bus line (`transit`, none by default). Campus-only building
looks, landmarks and the campus bus loop are off in other regions. The campus itself is not in the game: `uw` in an address opens Edmonds, the build
leaves `public/data` out, and upstream's tests are all that still read it.

## Port Angeles buses

`fetch_transit.py` turns Clallam Transit's public GTFS feed (MobilityData's mirror, so it downloads from the cloud too) into `public/data-pa/transit.json`: every route that passes through downtown, its path, the stops on the map and the full timetable. Signs and the livery say Clam Transit, a parody name; routes, stops and times are the real ones.

```sh
REGION=pa python tools/fetch_transit.py            # or --zip feed.zip
```

`process.py` empties the region's `out` folder, so run this after it. Run it again when the agency changes its schedule (the feed says what dates it covers).

## The road to Hurricane Ridge

Port Angeles has a drive out of the map: Hurricane Ridge Road, from the south end of Race Street up to the visitor centre lot at about 1,600 m. Past the town there is no map data, so the game makes open country itself (roads from `roads_wide.json` on aerial photographs, trees where the photographs show forest). `make_ridge.py` adds a band of 2 m ground along the road with the road graded into the hillside (`ridge.bin`), the road and its parking lots, and the area players may go (`src/regions/pa/reach.ts`). Run it after `make_surround.py`, from the project folder:

```sh
REGION=pa python tools/make_surround.py data/cache outer   # only when the surround box changes
REGION=pa python tools/make_ridge.py data/cache
```

The 2017 lidar stops near Heart O' the Hills, so the upper road stands on the USGS 1/3 arc-second DEM (about 10 m), smoothed to a steady grade of at most 9%. The three short tunnels near the top are open cuts in the ground, and `src/regions/pa/ridgeroad.ts` closes the hill over them. `make_ridge.py` rounds the road's bends (`round_bends.py`) and levels the ground beside its parking lots (`level_lots.py`).

Little River Road and the roads that lead to it (US 101 west of town, the start of Highway 112, Olympic Hot Springs Road and Black Diamond Road) are added after that, with the names, widths and places in `pa-back-roads.json`:

```
python tools/pa/back_roads.py data/cache
```

It fits each road to the bed that the 1 m lidar shows, levels the road, keeps the banks and drops beside it as surveyed, finds level pull-offs with a hillside behind them, marks where the aerial photographs show trees (`woods_back.json`) and widens `reach.ts`. At the end it prints how far the ground is off the survey. Run it on the files as they stand in the last commit (`git checkout public/data-pa src/regions/pa/reach.ts` when it has already run), and run it again after `make_ridge.py`, which writes `ridge.bin` and `roads_wide.json` anew without these roads. `make_gravel_sounds.py` makes the sounds.

## Airports and the districts round them

`pa-west.json` (the streets round Fairchild airport) and `pa-south.json` (Monroe Road and Lawson Airpark) are districts: built like a region of their own, in the frame of the region that `joins`
names, and then added to its map. From `data/raw-pa-west`, with `REGION=pa-west`, run `fetch_gis.py`, `fetch_imagery.py`, `osm_from_overture.py` (or `fetch_osm.py`), `fetch_lidar.py`, `process.py`,
`fetch_overture.py`, `fetch_city.py`, `place_city.py` and `refine_buildings.py`, then from the root, with `REGION_ANY_DIR=1` too, `clear_streets.py`, `clear_paths.py` and `grade_roads.py`. The same for
`pa-south`, which lies outside the city and has no `city` layers. `pa-east.json` (US 101 and the shops east of town, up to the second grocery store and past it) was
made the same way, and then `place_business.py` was run in `data/raw-pa-east` with `REGION=pa-east`, for its gas stations, parking lots and shop signs. The result is kept in `data/cache`. Then, from the root and after the town's own tools:

```sh
python tools/pa/join_districts.py    # chunks, ground (ridge.bin), streets (nav.json), shop signs, building types and where players may go (reach.ts)
                                     # with `pa-east` behind it, only that district is joined again and the others stay as they are; make_airports.py is not needed then
python tools/pa/make_airports.py     # runways, taxiways, paint, lights, hangars, planes and the hospital's helipad
python tools/pa/taper_roads.py       # streets draw in where the district's are narrower
python tools/pa/make_wires.py
python tools/pa/road_rules.py
REGION=pa REGION_ANY_DIR=1 python tools/make_far_buildings.py
python tools/skate/make_rails.py pa
python tools/pa/far_woods.py
```

All are safe to repeat. Run them again after taking another copy of `public/data-pa`, after setting `src/regions/pa/reach.ts` back too. `tools/pa/read_airports.py` makes `tools/regions/pa-airports.json`:
the pavement, read from the echo strength of the 2017 lidar, the taxiways and hangars of OpenStreetMap, and a list of every airfield in the county by the FAA's airport records, with a 1 for those on the
game's land. The others (Sequim Valley, Diamond Point, Forks, Quillayute, Sekiu and the private strips near them) need districts of their own. Building ids of a district start at 5,000,000, 6,000,000 and 9,000,000.

## Edmonds

`edmonds.json` is the small start map around the Edmonds ferry terminal. It uses the 2016 USGS Western Washington lidar (NOAA dataset 6331) and the 1 m DEM
from the same flight. `sea_level` sets the water height outright (metres, NAVD88) in place of the one `process.py` looks for. Where the Overpass servers cannot be
reached, `tools/osm_from_overture.py` makes the same OpenStreetMap files from the Overture Maps release. After the downloads, in this order:

```sh
cd data/raw-edmonds && export REGION=edmonds REGION_ANY_DIR=1
python ../../tools/process.py
python ../../tools/refine_buildings.py
python ../../tools/place_business.py
cd ../..
python tools/clear_streets.py
python tools/clear_paths.py
python tools/make_surround.py data/cache/tiles
python tools/make_far_buildings.py
python tools/carve_water.py
python tools/edmonds/clear_terminal.py
python tools/grade_roads.py
python tools/pa/shore_floor.py data/cache
python tools/pa/place_shore.py data/raw-pa
```

`clear_terminal.py` takes the dock, its buildings and the names of real businesses out of the map, because the game models the terminal itself
(`src/regions/edmonds`), and writes `rails.json` for the railway and its level crossings. It is safe to repeat.

`python tools/pa/split_courthouse.py` (after land_use.py) takes the 1914 courthouse off the plain building the map has there; `src/regions/pa/courthouse.ts` draws it.
The 1921 Masonic Temple is building 1275 of the map. It stays in the chunks, so that every tool keeps clear of it, but `src/world/world.ts` leaves it out and `src/regions/pa/temple.ts` draws it. If a rebuild numbers the buildings anew, change the id in `src/regions/pa/temple_lot.ts`; tests/pa_temple.test.ts fails until you do.
The landmarks of `src/regions/pa/landmarks` work the same way: `lots.ts` there lists the building each one stands in for, and `tests/pa_landmarks.test.ts` fails if the numbers no longer fit.

`python tools/pa/make_outlines.py` slides buildings onto the spots where the 2017 lidar shows their roofs (`tools/regions/pa-outlines.json`). OpenStreetMap's outlines were traced from aerial photos that lie up to a metre and a half to one side, strip by strip. Run it after `place_business.py`, or on finished chunks, where a building that has moved already stays put; then `make_wires.py`, `make_gardens.py`, `tools/skate/make_rails.py pa` and `tools/make_far_buildings.py`. `lidar_grid.py` and `read_outlines.py` measured the list. A building that code draws or furnishes at fixed coordinates does not move: list it in `STAY` of `read_outlines.py`.

`python tools/pa/make_buildings.py` comes right after it: it adds the buildings the map lacked, takes away the ones that do not stand, and gives wrongly shaped ones a better outline (`new`, `gone` and `shape` in the same file). `read_buildings.py` made those lists from the city's building survey, which is newer than any open aerial photo or lidar, checked against the 2017 lidar; it measures the roofs too (`pa-roofs.json`). Then run `small_roofs.py`, `make_roofs.py`, `make_dormers.py`, `make_porches.py`, `wall_colors.py`, `make_walls.py`, `back_walls.py` and the four scripts above. `read_heights.py` finds buildings drawn too high or too low and writes better roofs for them into `pa-roofs.json`; run `make_roofs.py` again after it.

`python tools/pa/make_greenhouses.py` runs after `make_walls.py`: the buildings in `tools/regions/pa-greenhouses.json` get a pitched roof and `gh`, and `src/regions/pa/greenhouse.ts` draws them as cloudy plastic on a white frame. The list comes from the city's building survey; photos show only 11516.

`python tools/pa/park_cars.py` parks cars along the quiet streets: where winter street photos show one (`tools/regions/pa-curb-cars.json`, read by `tools/pa/read_curbcars.py`), and on streets without photos about as many for each house. It writes `public/data-pa/curb-cars.json` and no chunk. Run it again after anything that moves streets, posts, trees or driveways; `tests/pa_curbcars.test.ts` fails when it is due.

`python tools/pa/fill_woods.py` thickens the woods near streets, paths and houses: where the 2017 lidar shows leaves over 4.5 m but the map has no trunk near, it adds a thinner tree as high as the canopy there. Run it after `make_drives.py`, `make_signs.py` and `make_boxes.py`; it needs `data/cache/pa-brush.npz` from `read_brush.py`. It takes its own trees out first, which it knows by a crown radius that ends in a 1.

`python tools/pa/tree_kinds.py` (after fill_woods.py) makes each tree an evergreen or a tree that is bare in winter: about 1,850 as winter street photos show them (`tools/regions/pa-trees.json`, read by `tools/pa/read_trees.py`), the rest by how they look to the 2017 lidar. It needs `pip install scikit-learn` and data/cache/pa-brush.npz from read_brush.py.

`python tools/pa/make_gardens.py` finds the shrubs and hedges round homes in 1 m squares and writes `garden.bin`, which `src/regions/pa/thicket.ts` plants. The 2017 lidar shows where something low stands; `tools/regions/pa-yards.json` (read by `tools/pa/read_yards.py` from the outlines in street photos) says what it is beside the streets, and a small model learned from those decides for the back yards. Run it after anything that moves streets, driveways, fences or buildings. `--test` checks the model on blocks it has not seen.

`python tools/pa/small_roofs.py` (any time after land_use.py) gives garages, sheds and small houses the low pitched roofs that street photos show, and a way in on the wall nearest a driveway or street, where porch.ts hangs a door. Run make_wires.py after it.
