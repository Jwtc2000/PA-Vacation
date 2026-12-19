# Map regions

Each file here describes one place the map tools can build. `uw.json` is the campus and is the default, so running the tools as before builds exactly what it always did.

| Key | Meaning |
|---|---|
| `bbox` | West, south, east, north in degrees. Everything is downloaded for this box |
| `origin` | UTM zone 10N easting and northing (EPSG:32610) that becomes x 0, z 0 in the game |
| `outlines` | Extra building footprints besides OpenStreetMap: `seattle` for the city's 2023 outlines, or `null` |
| `lidar` | Where building heights come from: `ept` (a USGS Entwine set) or `copc` (tiles listed in an index, such as NOAA Digital Coast's copies) |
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
```

`fetch_gis.py` writes `extent.json`, which the others read, so run it first.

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

## Port Angeles buses

`fetch_transit.py` turns Clallam Transit's public GTFS feed (MobilityData's mirror, so it downloads from the cloud too) into `public/data-pa/transit.json`: every route that passes through downtown, its path, the stops on the map and the full timetable. Signs and the livery say Clam Transit, a parody name; routes, stops and times are the real ones.

```sh
REGION=pa python tools/fetch_transit.py            # or --zip feed.zip
```

Run it again when the agency changes its schedule (the feed says what dates it covers).
