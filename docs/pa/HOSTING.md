# Putting PA-Vacation online

One small Fly.io machine runs the game server and serves the game's files. Supabase holds player accounts. Both have a free allowance that a small game may fit inside. Prices were read from each company's own pages on 2026-12-24; check them again before signing up.

| Part | What it does | A month |
|---|---|---|
| Fly.io, shared-cpu-1x with 512 MB in San Jose | Game files, rooms, chat, the address `pa-vacation.fly.dev` and HTTPS | about $4.40, free while the whole bill is under $5 |
| Traffic, $0.02 a GB | About 22 MB an hour for each player online, plus the first download | $0 to $3 for a small game |
| Supabase Free | Sign-in, saved progress, friends, blocks, reports. 50,000 players a month, 500 MB | $0 |
| A name of its own (optional) | Instead of `fly.dev` | about $1 |

`MAX_PLAYERS = 60` in `fly.toml` holds the bill down: 60 players online every hour of a month would use about 960 GB, or $19. Fly has no spending limit and sends no alert, so look at its billing page now and then.

## Before anyone outside is invited

- [ ] **City of Port Angeles map data.** The city's map server states no license ([NOTICE.md](../../NOTICE.md)). Ask the city, or leave those shapes out of the public game.
- [ ] **The age check, report, block and chat filter** are merged and tried by two people.
- [ ] **[What we keep about you](../../public/privacy.html)** is true and has a contact you are happy with. Have someone who knows the law look at it and at the 18+ rule.
- [ ] **Credits** still open from the title screen and name OpenStreetMap, the original game and its author.
- [ ] **A backup.** Supabase Free makes none. Now and then: `supabase db dump --data-only -f accounts.sql`, kept somewhere private.

## 1. Supabase

1. Make a free account and a project at https://supabase.com, in a West US region.
2. **SQL Editor**: paste each file in `supabase/migrations`, oldest first, and run it.
3. **Authentication, URL Configuration**: Site URL `https://pa-vacation.fly.dev`, and add the redirect address `https://pa-vacation.fly.dev/**`. For testing at home also add `http://localhost:5199/**`.
4. **Authentication, Sign In / Providers**: turn on Google, Discord or both. Each page there shows the callback address to paste into Google's or Discord's developer site, which gives you an id and a secret to paste back. Turn **Email** off: the free mail sender only allows 2 messages an hour.
5. **Settings, JWT Keys**: the current key must be ECC (P-256) or RSA. The game does not accept the old shared secret.
6. **Settings, API Keys**: you need the project address, the publishable key (`sb_publishable_…`) and the secret key (`sb_secret_…`).

## 2. Fly.io

1. Make an account at https://fly.io and add a card. Install `flyctl`, then run `fly auth login` in the project's folder.
2. `fly apps create pa-vacation`. If the name is taken, pick another and change `app` in `fly.toml` and the addresses above.
3. Give the server its settings. Type the secret key yourself; never put it in a file, a chat or GitHub.

   ```sh
   fly secrets set SUPABASE_URL=https://YOURS.supabase.co SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOURS SUPABASE_SECRET_KEY=sb_secret_YOURS
   ```

4. **`fly deploy --ha=false`. This makes the game public.** `--ha=false` matters: rooms live in one machine's memory, and Fly would otherwise start two.
5. Open https://pa-vacation.fly.dev/health. It should say `"status":"ok"`. Then sign in and play in two browsers.

## 3. Deploying from GitHub

1. `fly tokens create deploy` prints a token that can only deploy this app. In the repository's **Settings, Environments**, make `production`, limit it to `main`, and add the token there as the secret `FLY_API_TOKEN`.
2. In **Settings, Secrets and variables, Actions, Variables**, add `DEPLOY`. `manual`: only when you press **Run workflow** under Actions, Deploy. `auto`: also after every merge to `main` that passes CI. Start with `manual`, since each deploy puts everyone out of their room for a moment.

Without `DEPLOY` the workflow does nothing.

## Looking after it

- **Close an account:** in Supabase's Table Editor add a row to `pa_closed` with key `u:` and the account's id, and the reason. The player is put out within five minutes. With the reason `underage`, run `select pa_close('u:ID', 'underage')` in the SQL Editor instead, which also deletes their progress and friends. Delete the row to let someone back in.
- **Reports** are in `pa_reports`.
- **Too slow or full:** `/health` shows players, people waiting and processor use. 23 players used 5% of one core and 85 MB in a test. Raise `MAX_PLAYERS` and `memory` in `fly.toml`.
- **Turn it off:** `fly scale count 0`.
- **A leaked secret key:** make a new one in Supabase, `fly secrets set` it, then delete the old one.

Without the Supabase settings the game still runs, with everyone a guest. In that case set `ACCOUNTS_REQUIRED` to `false`.
