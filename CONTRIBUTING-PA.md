# PA-Vacation rules

These rules are for work on PA-Vacation, the Port Angeles spin-off of [UW Simulator](https://github.com/TheAgencyMGE/uw-simulator). They sit on top of [CONTRIBUTING.md](CONTRIBUTING.md), which comes from the original project and still applies here: set up, code rules, content rules and asset rules are all there. That file is left as upstream wrote it so that updates merge cleanly. Where the two differ, this file wins for PA-Vacation.

## The original project

1. **Nothing is pushed or contributed to the original project until it is authorized through its contributing process.** No pull requests, issues, comments, reviews or pushes to `TheAgencyMGE/uw-simulator`. A contribution needs both of these first: the PA-Vacation owner asks for that specific contribution, and upstream's CONTRIBUTING.md has been followed, which for anything beyond a small fix means a feature request is opened there and the maintainer has welcomed it. Until then the work stays here. Reading upstream and merging its changes into this repository is always fine.
2. **Keep upstream's license and credits.** The MIT license text, the copyright line and the existing credits stay. This is a condition of the license.
3. **Use our own name, not theirs.** Before any public release the in-game title and logo must stop using the UW Simulator name and logo, as upstream's [NOTICE.md](NOTICE.md) asked.
4. **Upstream's reserved files do not ship.** The original secret car model is never restored; `tools/make_secret_car.mjs` builds ours. If upstream adds another all-rights-reserved file, the sync pull request that brings it in also replaces it.

## Where Port Angeles work goes

5. **Port Angeles gets its own files and folders.** Region settings go in `tools/regions/`, and Port Angeles code, map data and models go in folders named for it, never mixed into the UW ones.
6. **Thin hooks into shared code.** When a shared file must change, the change is a line or two that calls into a Port Angeles file. UW logic is not rewritten in place. Each pull request lists the shared files it touched.
7. **Do not reformat, rename, move or regenerate upstream's files.** Generators such as `tools/build_credits.py` rewrite whole files; add records by hand unless the change truly needs a rebuild.

## How changes land

8. **`main` only changes through a pull request**, one change each, with the template filled in. A ruleset enforces the pull request and the `test` check.
9. **Merge one pull request at a time with a merge commit**, after `test` is green. No squash, no rebase, no force pushes.
10. **Sync upstream weekly** through a "Sync upstream" pull request that merges upstream's `main`. Nothing merges without the owner's say-so.
11. **In a sync conflict, this repository's version wins only for** `README.md`, `NOTICE.md`, the secret car's entry in `docs/assets.json`, and `public/assets/models/x/uwfm.glb`. Everywhere else upstream's version wins and the small Port Angeles hook is re-applied on top.
12. **Track work as issues here**, labelled `pa-only` or `upstream-candidate`, with exact steps for bugs. `upstream-candidate` only marks work as suitable; rule 1 still decides whether it is ever offered.

## Content and quality

13. **Record every source in the pull request that adds it:** OpenStreetMap (ODbL credit), county or state GIS, lidar, imagery, models and sounds, each with author and license. Nothing non-commercial, no-derivatives or taken from another game.
14. **Real places, parody names.** Streets, terrain and building shapes are true to life. Businesses get invented names and no real logos, no real people appear, and city, county, tribal and school marks are left out.
15. **Each landmark follows the recipe of upstream's Sigma Alpha Epsilon house:** its own file in `src/world/`, a registry entry, surface masks, a test and screenshots.
16. **Report the download cost.** Each pull request that adds map data or models states the size added. The UW map must not load slower because Port Angeles exists.
17. **Test in the game, not only in tests.** Play each change, in two tabs when other players can see it, and retest events, vehicles and reconnecting after map changes. A pull request says plainly what was not tested.
18. **No secrets or personal details in the repository.** Commits use a GitHub no-reply email address.

## Money and progress online

The game server decides what players who are online own (`server/book.js`); playing alone stays in the browser.

- **Paying a player:** name what for: `G.econ.money(20, 'Clam contest', 'clams')` and `G.econ.xp(10, 'clams')`, with a line for `clams` in `EARN` in `server/book.js` saying the most it may pay and how often. Without a name the server allows only a little.
- **Prices, homes, fish, furniture, spots:** after changing one, run `npm run rules`, which gives the server the same numbers. A test fails when that was forgotten.
- **Never trust the browser** with a total. New things to own need a request of their own in `server/book.js`.

## Syncing with upstream

```sh
git remote add upstream https://github.com/TheAgencyMGE/uw-simulator.git
git fetch upstream
git switch -c sync-upstream-YYYY-MM-DD origin/main
git merge upstream/main
```

Settle conflicts by rule 11, read upstream's NOTICE.md for newly reserved files (rule 4), run `npm run check` and `npm test`, then push and open the pull request. Never rebase `main` onto upstream.
