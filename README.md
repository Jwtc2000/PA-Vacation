<div align="center">

# PA-Vacation

**A spin-off of [UW Simulator](https://github.com/TheAgencyMGE/uw-simulator) that takes the game to Port Angeles, Washington.**

[![License: MIT](https://img.shields.io/badge/code-MIT-4b2e83)](LICENSE)
[![Node 22.9+](https://img.shields.io/badge/node-22.9%2B-4b2e83)](package.json)
[![Based on UW Simulator](https://img.shields.io/badge/based%20on-UW%20Simulator-e8c547)](https://github.com/TheAgencyMGE/uw-simulator)

[**Quick start**](#quick-start) · [**Original project**](https://github.com/TheAgencyMGE/uw-simulator) · [**Credits**](#credits) · [**License**](#license)

</div>

> **This is not UW Simulator.** PA-Vacation is an unofficial, fan-made spin-off built on top of [UW Simulator](https://github.com/TheAgencyMGE/uw-simulator) by [Ryan Panda](https://github.com/TheAgencyMGE) and its contributors. It is not made, endorsed or supported by them. Please don't send PA-Vacation bugs or questions to the original project.
>
> Like the original, it is a parody and is not affiliated with, endorsed by or sponsored by the University of Washington, the City of Port Angeles or Clallam County.

## What is this?

UW Simulator is a walkable, multiplayer version of the University of Washington campus, built from open map data and lidar. PA-Vacation keeps that game as its backbone and adds a new place to visit: **Port Angeles and Clallam County**, starting with downtown Port Angeles, recreated as close to real life and real scale as the open data allows.

The long-term idea is a "vacation": you start on campus in Seattle and travel in game out to the Olympic Peninsula.

## Status

Early days. Right now the game in this repository plays the same as UW Simulator. Port Angeles work is in progress:

- [ ] Downtown Port Angeles map (terrain, streets, buildings from open data)
- [ ] Downtown landmarks
- [ ] Travel from UW to Port Angeles
- [ ] Wider Clallam County

## Quick start

You need [Node.js](https://nodejs.org) 22.9 or newer and a browser with WebGL 2.

```sh
git clone https://github.com/Jwtc2000/PA-Vacation.git
cd PA-Vacation
npm install
npm run build
npm start
```

Open http://localhost:3000. Open it in a second tab to see two players.

**First minute:** `WASD` walks, the mouse looks, `E` interacts, `F` gets you a skateboard, `↑` opens your phone, `N` opens the map.

### Working on the code

Run these in two terminals, then open http://localhost:5199. Changes to the game reload by themselves.

```sh
npm run server
```

```sh
npm run dev
```

| Command | What it does |
|---|---|
| `npm start` | Runs the built game and multiplayer on port 3000 |
| `npm run dev` | Dev server for the game on port 5199 |
| `npm run server` | Multiplayer server that restarts when its code changes |
| `npm run build` | Type check and build into `dist` |
| `npm run check` | Type check only |
| `npm test` | All tests, multiplayer server included |

How the game works, how the map is built and what everything in it does is documented by the original project and still applies here: [Guidebook](docs/GUIDEBOOK.md), [Architecture](docs/ARCHITECTURE.md), [Hosting](SETUP.md).

## Staying in sync with UW Simulator

PA-Vacation is a fork, not a rewrite. It regularly pulls in updates from [TheAgencyMGE/uw-simulator](https://github.com/TheAgencyMGE/uw-simulator) so that it gets the original game's new features and fixes. Port Angeles content is kept separate from the original game's files where possible, so those updates merge cleanly.

If something PA-Vacation adds turns out to be useful to the original game, it may be offered back to UW Simulator through that project's own [contributing process](CONTRIBUTING.md). Nothing is sent there before then: see [CONTRIBUTING-PA.md](CONTRIBUTING-PA.md) for the rules this project works by.

## Credits

**PA-Vacation would not exist without [UW Simulator](https://github.com/TheAgencyMGE/uw-simulator).** The game engine, multiplayer server, campus, characters, jobs, missions and map pipeline all come from that project.

- UW Simulator was made by [Ryan Panda](https://github.com/TheAgencyMGE) with help from [Arya Gummadi](https://github.com/bulkypanda), [m00grin](https://github.com/m00grin) and [other contributors](https://github.com/TheAgencyMGE/uw-simulator/graphs/contributors).
- PA-Vacation is maintained by [Jwtc2000](https://github.com/Jwtc2000).
- Models, sounds, textures and map data belong to their authors and keep their own licenses. They are listed in [NOTICE.md](NOTICE.md) and on the Credits page in the game.
- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL. Seattle buildings and terrain come from City of Seattle open data and USGS lidar. Port Angeles data sources will be credited here and in [NOTICE.md](NOTICE.md) as they are added.

## License

The code is [MIT](LICENSE), the same as UW Simulator, and keeps the original copyright notice. Third-party material keeps its own license, as listed in [NOTICE.md](NOTICE.md).

The UW Simulator name and logo belong to the original project, which asks changed versions to use a name of their own; that's why this one is called PA-Vacation. The secret car model (`public/assets/models/x/uwfm.glb`) is all rights reserved by the original author and is not covered by the MIT License.
