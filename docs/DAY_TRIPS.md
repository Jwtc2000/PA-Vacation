# Day trips

The notice board in the ferry's front lounge lists where you can go now and what is planned next. The list is `src/regions/trips.ts`. A planned trip is only a line on the board. Nothing below is built yet, and the sizes are proposals to settle before the map work starts.

## What every trip shares

- **People stay together.** Whoever calls the boat takes everyone aboard, and `landing()` in `server/ferry.js` sends them all to the same server at the other end. It always lands in Port Angeles today. A second destination means keeping a destination with each sailing and passing it on there.
- **The way over is part of the trip.** The lounge, the jigsaw and voice chat work on any boat drawn in its own frame (`src/net/frame.ts`). A bus trip needs the same thing for a bus.
- **A map is a region.** Steps are in `tools/regions/README.md`. The game loads one region at a time, so a new one costs the others nothing to load.
- **A way back.** Every trip needs a return, which the ferry from Edmonds does not have yet either.

## Victoria, B.C.

- **Way there:** the Port Angeles ferry, which already sails its timetable in the harbour (`src/regions/pa/fleet/`) but cannot be boarded yet. Boarding it is the first step, and useful by itself.
- **Map:** start small, with the Inner Harbour and the blocks behind it, about the size of the Edmonds map.
- **What to do:** walk the harbour, find the day's street performers, and catch the last boat home.
- **Data to check first:** elevation from the province's open lidar portal, [LidarBC](https://www2.gov.bc.ca/gov/content/data/geographic-data-services/topographic-data/lidarbc). Confirm that it covers the harbour and that its license allows this use. Streets and buildings come from OpenStreetMap and Overture, as for the other maps. The tools assume United States sources and UTM zone 10, so check each step.
- **Names:** real streets, invented businesses, no real crests, hotel names or ferry marks.

## Hoh Rain Forest

- **Way there:** a bus west from Gateway Transit Center.
- **Map:** the visitor center clearing and one loop trail. Few buildings, a great many trees.
- **What to do:** a quiet walk for a small group, with photo spots. It should share its wildlife and photo features with the nature work in Port Angeles.
- **Data to check first:** the [2012-2013 Hoh River lidar](https://www.fisheries.noaa.gov/inport/item/50166) and the [2017 Olympic Peninsula lidar](https://www.fisheries.noaa.gov/inport/item/59232). Confirm which of them covers the visitor center.
- **Biggest risk:** frame rate. Moss, ferns and large trees close to the camera are heavier than anything in the town, so build one test clearing and measure it before the map.

## Order

1. Board the Port Angeles ferry, with the same lounge.
2. A return sailing to Edmonds.
3. A test clearing for the Hoh, to measure frame rate.
4. The Victoria harbour map.
5. The Hoh map.
