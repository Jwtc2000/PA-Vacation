# Third-party material and trademarks

The [MIT License](LICENSE) covers the code of UW Simulator. It does not cover the material below, which belongs to its authors and keeps its own license. If you share the game or a changed version, keep these credits.

| Material | Licenses | Full list |
|---|---|---|
| Textures | CC0, mostly from Poly Haven | [docs/assets.json](docs/assets.json) |
| 3D models | CC BY 4.0, CC BY 3.0, CC0 | [tools/models.json](tools/models.json) |
| Sounds | CC0, CC BY 4.0, CC BY-SA 3.0 and 4.0, public domain | [docs/sounds.json](docs/sounds.json) |
| Paintings and pictures | Public domain | [docs/art.json](docs/art.json) |
| Everything on the Credits page in the game | As listed for each item | [public/assets/credits.json](public/assets/credits.json) |
| Map data | © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright) | [docs/assets.json](docs/assets.json) |
| Buildings and terrain | City of Seattle open data, USGS lidar and imagery | [docs/assets.json](docs/assets.json) |
| Port Angeles terrain, roofs, trees and undergrowth | USGS 3DEP: "2017 USGS Lidar: Olympic Peninsula, WA" (area C3, through NOAA Digital Coast) and the USGS 1 m DEM from the same flight, with USGS National Map imagery for roof and ground colours, all public domain | [docs/assets.json](docs/assets.json) |
| Vancouver Island and other far land seen from Port Angeles | Contains modified Copernicus Sentinel data 2024 and 2025, free under the [Copernicus Sentinel data legal notice](https://sentinel.esa.int/documents/247904/690755/Sentinel_Data_Legal_Notice) | [docs/assets.json](docs/assets.json) |
| Port Angeles building types, newer outlines and shop locations | [Overture Maps Foundation](https://overturemaps.org/), release 2026-12-16.0: buildings (© OpenStreetMap contributors and Microsoft, ODbL), places (CDLA-Permissive-2.0; only the kind and spot of a business is used, its name is replaced), addresses (US National Address Database, public domain) | [tools/fetch_overture.py](tools/fetch_overture.py) |
| What each Port Angeles building is (home, apartments, shop, workshop and so on), and the lot lines that back-yard fences stand on | Land-use codes and parcel outlines from the [Washington State Parcels Project](https://geo.wa.gov/), Washington Technology Solutions (WaTech) and Washington State counties, April 2026. Open data, free for any use; no owners, addresses, parcel numbers or values are fetched. Combined with the Overture and city records in this table | [tools/pa/fetch_parcels.py](tools/pa/fetch_parcels.py), [tools/pa/land_use.py](tools/pa/land_use.py), [tools/pa/make_fences.py](tools/pa/make_fences.py) |
| Port Angeles wall colours | Read from street photos by [Mapillary](https://www.mapillary.com/) contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Only one colour for each building is kept; no photo is in the game or the repository. Homes that no photo shows get a colour from a home nearby | [tools/pa/read_walls.py](tools/pa/read_walls.py), [tools/pa/wall_colors.py](tools/pa/wall_colors.py), [docs/assets.json](docs/assets.json) |
| Port Angeles traffic signs, hydrants and benches | Where they stand comes from what [Mapillary](https://www.mapillary.com/) found in its contributors' street photos, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The sign faces are drawn by our own code after the designs of the federal sign manual (MUTCD), which are in the public domain | [tools/pa/read_signs.py](tools/pa/read_signs.py), [src/regions/pa/roadsigns.ts](src/regions/pa/roadsigns.ts) |
| Port Angeles trash carts, dumpsters and utility boxes | Where they stand and which kind each is comes from what [Mapillary](https://www.mapillary.com/) found in its contributors' street photos, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The models are our own. |
| Port Angeles shop signs on poles | Where they stand, their sizes, heights and ground colours were measured in street photos by [Mapillary](https://www.mapillary.com/) contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Names, pictures and words on them are made up and drawn by our own code | [tools/regions/pa-shopsigns.json](tools/regions/pa-shopsigns.json), [src/regions/pa/polesigns.ts](src/regions/pa/polesigns.ts) |
| Port Angeles lane markings | Lanes, bike lanes and turn lanes © OpenStreetMap contributors, ODbL. Arrows, stop lines and some crosswalks stand where [Mapillary](https://www.mapillary.com/) found them in its contributors' street photos, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [tools/regions/pa-lanes.json](tools/regions/pa-lanes.json) |
| Clallam County Courthouse | Our own model. Sizes from the [National Register form](https://npgallery.nps.gov/NRHP/GetAsset/NRHP/87001459_text) and the 2017 lidar, details looked up in street photos by [Mapillary](https://www.mapillary.com/) contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [src/regions/pa/courthouse.ts](src/regions/pa/courthouse.ts) |
| Downtown theater, shop fronts, back walls and murals | Our own models and pictures, made after what street photos by [Mapillary](https://www.mapillary.com/) contributors show, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). No photo is in the game. The theater's name and films are made up. |
| Port Angeles street widths, sidewalks, driveways, street lights, utility poles, transformers, overhead wires, building outlines, storm manholes and drains, and the number of sign posts at each corner | City of Port Angeles, [public map server](https://gis.cityofpa.us/legacy/rest/services), fetched 2026-12-23. The server states no license; shapes and type fields only, no names, addresses or customer records | `tools/fetch_city.py` |
| Edmonds terrain, roofs and trees | USGS 3DEP: "2016 USGS Lidar: Western Washington (QL1)" (through NOAA Digital Coast) and the USGS 1 m DEM from the same flight, with USGS National Map imagery for roof and ground colours, all public domain | [docs/assets.json](docs/assets.json) |
| Edmonds streets, buildings and shop locations | © OpenStreetMap contributors, ODbL, and [Overture Maps Foundation](https://overturemaps.org/), release 2026-12-16.0: buildings (© OpenStreetMap contributors and Microsoft, ODbL), places (CDLA-Permissive-2.0; only the kind and spot of a business is used, its name is replaced), addresses (US National Address Database, public domain) | [tools/osm_from_overture.py](tools/osm_from_overture.py) |
| Edmonds ferry, dock, walkway and railway | Modelled in code for this game under made-up names; no outside models or textures. Sizes come from the 2016 USGS lidar, USGS National Map imagery (public domain), the published length and width of the real vessel class, and photos on Wikimedia Commons looked at for shape; no photo is included. Sailing times from the published autumn 2026 timetable | [src/regions/edmonds](src/regions/edmonds) |
| Port Angeles creeks | USGS National Hydrography Dataset, subbasin 17110020 (public domain); piped stretches © OpenStreetMap contributors, ODbL | [tools/regions/pa-creeks.json](tools/regions/pa-creeks.json) |
| Port Angeles bus routes and timetables | Public GTFS feed published by Clallam Transit System; the buses in the game carry a parody name | [docs/assets.json](docs/assets.json) |
| Hurricane Ridge road tunnels, rails and signs | Ends of the three tunnels © OpenStreetMap contributors, ODbL, read from the [Overture Maps](https://overturemaps.org/) transportation release 2026-12-16.0. Walls, rails and signs are modelled in code for this game; the rails and signs are placed by rule from the shape of the road, not surveyed | [src/regions/pa/ridgeroad.ts](src/regions/pa/ridgeroad.ts) |
| Port Angeles hiking trails | Routes © OpenStreetMap contributors, ODbL, read from the [Overture Maps](https://overturemaps.org/) transportation release 2026-12-16.0. Signs, tide pools, pool creatures, the heron and the marmots are modelled in code for this game; pools and photo points are placed by rule, not surveyed | [tools/pa/make_trails.py](tools/pa/make_trails.py) |
| Port Angeles people and animals | Deer "Little Buck 2.0" by TheCaitasaurus, "American Bald Eagle" by OscarWW, clothes, shoes, hair and beards by Elvaerwyn, Mindfront and punkduck (MakeHuman community): CC BY 4.0, two of the shoes CC BY 3.0. Bodies, skins, glasses, t-shirts and two hair styles from MakeHuman and its community: CC0 | [docs/assets.json](docs/assets.json) |
| Port Angeles shore, orcas, gulls and seals | Driftwood and rocks from Poly Haven, CC0. "Killer Whale" by Trouvaille, "Low-Poly Seagull Animated" by Jamie McFarlane and "Seal/Baikal/Непра" by fedalina, all CC BY 4.0. Beaches, groynes and rock banks © OpenStreetMap contributors, ODbL | [docs/assets.json](docs/assets.json) |
| Port Angeles ferry, boats, docks and log trucks | Modelled in code for this game under made-up names; no outside models or textures. Docks and the ferry's route © OpenStreetMap contributors, ODbL, with the rest traced from USGS National Map imagery (public domain). Sailing times from the ferry line's published schedule. Shapes were drawn after photos on Wikimedia Commons by Gordon Leggett and Chris Light (CC BY-SA 4.0, CC BY 4.0); no photo is included | [src/regions/pa/fleet](src/regions/pa/fleet) |
| Live weather in Port Angeles | National Weather Service observations (public domain); fallback [Weather data by Open-Meteo.com](https://open-meteo.com/), CC BY 4.0 | [src/regions/live.ts](src/regions/live.ts) |
| Fonts | National Park, Bricolage Grotesque and Figtree, SIL Open Font License | npm packages `@fontsource-variable/*` |
| Libraries | Their own licenses | [package.json](package.json) |

**The secret car in this fork:** upstream's secret car model is all rights reserved and is not included here. `public/assets/models/x/uwfm.glb` is a repainted copy of a coupe from the "Generic passenger car pack" by Comrade1280 (CC BY 4.0), made by `tools/make_secret_car.mjs`. After merging from upstream, run that script again if the file changed.

Three licenses ask something of you:

- **CC BY** needs credit to the author.
- **CC BY-SA** needs credit, and changed versions of that file must use the same license.
- **ODbL** needs credit to OpenStreetMap, and a changed map database that you share must use the same license.

## Trademarks

UW Simulator is an unofficial, student-made parody. It is not affiliated with, endorsed by or sponsored by the University of Washington. University names and marks belong to the university, and the MIT License gives no rights to them. The same is true of the UW Simulator name and logo: if you run a changed version, please give it a name of its own.

This changed version is called Strait Up: Port Angeles. Its name, its logo (`src/pa/logo.ts`, `brand/`) and its made-up shops are its own; `brand/uw-sim-pfp.png` is the original project's and is not used here. The words of the logo are set in National Park (SIL Open Font License).

Businesses, products, teams and people in the game are invented or parodies.

## Something here is yours?

If your work is used without the right credit or permission, [open an issue](https://github.com/Jwtc2000/PA-Vacation/issues/new) and it will be fixed or removed.
