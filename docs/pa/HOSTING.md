# Putting PA-Vacation online

One small Linux server runs the game and hands out its files. Supabase holds player accounts. The files in `hosting/` work on any Ubuntu 24.04 server: the recommended one is Linode's 1 GB plan in Seattle, the closest city to Port Angeles that was compared. Prices were read on 2026-12-24; check them again before signing up.

| Part | What it does | A month |
|---|---|---|
| Linode (Akamai) Nanode 1 GB, Seattle | Game files, rooms, chat, HTTPS. 1 TB of traffic is included, then $0.005 a GB | $5 |
| Supabase Free | Sign-in, saved progress, friends, blocks, reports. 50,000 players a month, 500 MB | $0 |
| An address | A name of its own costs about $1 a month; a free one from duckdns.org also works | $0 to $1 |

`MAX_PLAYERS=60` holds the traffic down: 60 players online every hour of a month would use about 960 GB. Linode emails at 80%, 90% and 100% of the included traffic. One address can fetch 1,000 MB of the game's files an hour (`HTTP_MB`), about 20 first visits, so that nobody uses up the month from one computer.

Proximity voice is off (`VOICE_ENABLED=false`). Its sound goes through the server, so it adds traffic. `VOICE_MBPS=2` caps all voices together at about 650 GB a month if they never stopped, roughly 26 listeners at a time; past that, some sound is dropped. With 60 players online every hour as well, that is about 600 GB over the included traffic, or $3. Keep the setting when turning voice on: without it the game allows 20, about 6,500 GB a month, which is roughly $33 at Linode and more at hosts that charge more for traffic.

## Before anyone outside is invited

- [ ] **City of Port Angeles map data.** The city's map server states no license ([NOTICE.md](../../NOTICE.md)). Ask the city, or leave those shapes out of the public game.
- [ ] **The age check, report, block and chat filter** are merged and tried by two people.
- [ ] **The [privacy notice](../../public/privacy.html)** is still a draft. It was checked line by line against the code and against the law on 2026-12-25, but not by a lawyer; one hour of a lawyer's time on it and on the 18+ rule is still worth having. Before opening: fill in the name of the hosting company, check that it still says where the game is offered, and put the opening date in place of the draft box. `tests/pa_privacy.test.ts` checks its numbers and promises against the code; change the notice whenever the game starts keeping something new. [Privacy requests and promises](#privacy-requests-and-promises) lists what it commits you to.
- [ ] **The [player rules and terms](../../public/terms.html)** are a draft too, and no lawyer has read them. They say nothing about which state's law applies or how a dispute is settled; those two are what to ask a lawyer first. Put the opening date in place of the draft box. When they change in a way that matters, change `RULES` in `server/rules.js` with the version on the page: every player is then asked to agree again.
- [ ] **New York and Louisiana** stay on solo play, and so does everywhere outside the United States: the game asks for the player's state (`NOT_HERE` in `src/social/me.ts`). People can answer untruthfully, so some risk stays. New York's General Business Law article 45-B (from January 1, 2027) does not accept somebody's own word for their age, and Louisiana's R.S. 9:2717.4 covers online games with chat. Look every few months whether another state has a law like these, and add it to that list and to both pages.
- [ ] **Names and pictures.** After your own first sign-in, look at **Authentication, Users** in Supabase: your entry must show an email address and no name or picture (`pa_plain` in the migrations removes them). This has only been tried on a stand-in database. If they are still there, the database log says why, and the privacy notice is not true yet.
- [ ] **Credits** still open from the title screen and name OpenStreetMap, the original game and its author.
- [ ] **A backup.** Supabase Free makes none. Turn on ours ([Backups](#backups)), copy one to your computer, and put it back once into a spare project to see that it works.

## 1. Supabase

1. Make a free account and a project at https://supabase.com, in a West US region. The privacy notice says the accounts are kept in the United States, so do not pick a region elsewhere.
2. **SQL Editor**: paste each file in `supabase/migrations`, oldest first, and run it.
3. **Authentication, URL Configuration**: Site URL `https://YOUR-ADDRESS`, and add the redirect address `https://YOUR-ADDRESS/**`. For testing at home also add `http://localhost:5199/**`.
4. **Authentication, Sign In / Providers**: turn **Email** off first. A new project has it on, and it would let anybody make accounts by the hundred (the game's server refuses those too). Leave **Allow users without an email** off for every company below: with the email address Supabase sees that two sign-ins are the same person, so somebody closed under Google cannot come back through Discord with the same address. Then turn on the companies you want ([the table](#who-can-sign-players-in)) and name the same ones in `ACCOUNT_PROVIDERS`.
5. **Settings, JWT Keys**: the current key must be ECC (P-256) or RSA. The game does not accept the old shared secret.
6. **Settings, API Keys**: you need the project address, the publishable key (`sb_publishable_…`) and the secret key (`sb_secret_…`).

### Who can sign players in

The game has buttons for these seven. Start with a few and add others later. For each one you register the game on the company's own site, give it the callback address that Supabase shows (`https://PROJECT.supabase.co/auth/v1/callback`) and, where it asks, the link to the notice (`https://YOUR-ADDRESS/privacy.html`). It gives you an id and a secret to paste into Supabase. Never put the secret in a chat or on GitHub.

| `ACCOUNT_PROVIDERS` | Where you register | What to know |
| --- | --- | --- |
| `google` | https://console.cloud.google.com | Publish the app, or only testers you name can sign in. Before it shows the game's name and logo, Google checks that you own the address, so a free duckdns.org one may not pass; a name of your own does |
| `discord` | https://discord.com/developers/applications | |
| `azure` (Microsoft) | https://entra.microsoft.com, App registrations | Wants an Azure account. Pick **Personal accounts only**, and in Supabase set the Azure Tenant URL to `https://login.microsoftonline.com/consumers`: a company's own Microsoft system can hand out email addresses nobody has checked. The secret runs out on a date you pick, so put it in your calendar |
| `apple` | https://developer.apple.com | Needs a paid Apple developer membership, and a new secret every 6 months, or Apple sign-in stops |
| `facebook` | https://developers.facebook.com | Asks for a privacy link and an icon. Until you switch the app from Development to Live only you can sign in, and the `email` permission may need a review |
| `twitch` | https://dev.twitch.tv/console | Your own Twitch account needs two-factor sign-in first |
| `github` | https://github.com/settings/developers | An OAuth app, not a GitHub app |

Steam is not there because Supabase cannot use its kind of sign-in. X and Spotify are left out for now.

After switching one on, sign in with it once yourself and look at the entry under **Authentication, Users**: it must show an email address and no name, picture or anything else about you. The privacy notice names all seven; take out what you will never offer, together with its line in `SIGN_IN` (`server/rules.js`).

## 2. The server

1. At the host, make an Ubuntu 24.04 server with an SSH key, not a password. Point the game's address at the server's IP with an A record only. Leave out an AAAA (IPv6) record: Docker would show the game one and the same address for everybody on IPv6, so the limits for each address, and shutting somebody out, would hit them all together.
2. Copy the `hosting` folder to it and run the setup. It installs Docker, a firewall and automatic security updates, turns off signing in to the server with a password when it finds your SSH key, and starts nothing.

   ```sh
   scp -r hosting root@SERVER_IP:
   ssh root@SERVER_IP sh hosting/setup.sh
   ```

3. On the server, fill in `/opt/pa-vacation/.env`. Type the secret key there yourself; never put it in a chat or on GitHub.

## 3. Building and starting the game

1. In the repository's **Settings, Secrets and variables, Actions, Variables**, add `PUBLISH`. `manual`: only when you press **Run workflow** under Actions, Publish. `auto`: also after every merge to `main` that passes CI. Without it the workflow does nothing.
2. Press **Run workflow**. It builds the game, checks that it starts, and stores it in the repository's packages.
3. The package starts out private. On its page, under **Package settings**, make it public so the server can fetch it. It holds only what this public repository already has.
4. **This makes the game public.** On the server:

   ```sh
   cd /opt/pa-vacation && docker compose up -d
   ```

5. Open https://YOUR-ADDRESS/health. It should say `"status":"ok"`. Then sign in and play in two browsers.
6. To fetch new versions by itself, of the game and of Caddy: `systemctl enable --now pa-update.timer`. Whatever is published then runs on your server within ten minutes, so keep two-factor sign-in on for GitHub, and on Supabase and the host too. Each new version puts everyone out of their room for a moment.

## Backups

Supabase Free makes no backups and Pro, which does, costs $25 a month. Instead the server copies the players' data out of Supabase every night and keeps 30 days of it. It costs nothing. Each copy is locked with a key that only your computer has, so somebody who gets into the server cannot read them.

1. **Make the key, on your own computer.** On a Mac: `brew install age libpq`, then `age-keygen -o pa-backup-key.txt`. Keep that file in your password manager as well: without it no backup can be opened. It also prints a public key that starts with `age1`.
2. **On the server**, fill in `/opt/pa-vacation/backup.env`: the host and user from Supabase's **Connect, Session pooler**, the database password, and the public key as `BACKUP_KEY`. (The direct connection does not work from most servers: on Free it is IPv6 only.)
3. Try it, then turn it on:

   ```sh
   /opt/pa-vacation/backup.sh
   systemctl enable --now pa-backup.timer pa-backup-check.timer
   ```

4. **Copy them to your computer** now and then, so that losing the server does not lose them too:

   ```sh
   rsync -a root@SERVER_IP:/opt/pa-vacation/backups/ ~/pa-backups/
   ls ~/pa-backups | tail -2                       # is last night there?
   find ~/pa-backups -name '*.age' -mtime +30 -delete   # then forget the old ones
   ```

   The [privacy notice](../../public/privacy.html) promises that nothing older than 30 days is kept, so do the last line on your computer too, but only when newer ones have arrived.
5. **Is it still working?** `systemctl status pa-backup` shows the last night. With `ALERT_WEBHOOK` set in `.env`, you get a message there on any day when no new backup came, whatever the reason. Try it once: `/opt/pa-vacation/backup-check.sh --test`. If the whole server is gone it cannot warn you either, but then the game is gone too.

**Putting one back**, from your computer. This replaces what is there now, so make a fresh backup first, and stop the game (`docker compose stop game`) until it is done.

```sh
export PATH="$(brew --prefix libpq)/bin:$PATH"
export PGHOST=... PGUSER=postgres.YOUR-PROJECT PGPASSWORD='...'
bash hosting/restore.sh pa-backup-key.txt ~/pa-backups/DATE-game.sql.gz.age
```

`game` holds progress, friends, blocks, reports and closed accounts. Everything since that night is lost, and people who deleted their account stay deleted. If the whole Supabase project is gone, make a new one, run the migrations, put back `signin` first and then `game`, and set up the sign-in companies again with the same ids and secrets.

## Looking after it

- **Close an account:** in Supabase's Table Editor add a row to `pa_closed` with key `u:` and the account's id, and the reason. The player is put out within five minutes. With the reason `underage`, run `select pa_close('u:ID', 'underage')` in the SQL Editor instead, which also deletes their progress and friends. Delete the row to let someone back in.
- **Reports**, with or without accounts, from the server itself. They are deleted after 90 days unless they are on hold. Set `ALERT_WEBHOOK` in `.env` to hear of new ones.

  ```sh
  cd /opt/pa-vacation
  docker compose exec game node server/moderate.js                       # open reports
  docker compose exec game node server/moderate.js warn ID               # a warning they have to read
  docker compose exec game node server/moderate.js mute ID 24            # no chat and no voice for 24 hours
  docker compose exec game node server/moderate.js ban ID 7              # closes the account for 7 days
  docker compose exec game node server/moderate.js close ID harassment   # closes it for good and puts them out at once
  docker compose exec game node server/moderate.js shut ID 30            # after ban or close: no new accounts from that player's address for 30 days
  docker compose exec game node server/moderate.js open 1a2b3c4d         # opens an address again, by the number a player was shown
  docker compose exec game node server/moderate.js dismiss ID            # nothing wrong
  docker compose exec game node server/moderate.js hold ID 365           # keeps a report past its 90 days; release ID ends that
  docker compose exec game node server/moderate.js counts                # how many new players got how far
  docker compose exec game node server/moderate.js log                   # what you decided, and the keys to undo it with reopen
  ```

  Each report lists what was decided about that player before. The [player rules](../../public/terms.html) promise steps: a warning, a mute, a closure for a while, a closure for good. Threats, hate, sexual harassment and cheating can go straight to the last. Someone who writes that they are under 18 is paused by the game: `close ID underage` if it looks true, `dismiss ID` if it was a joke or a mistake. Look at those first, because the player is out until you do.
  Keep `shut` for the worst cases. An address can belong to a whole school, a home or thousands of phones on one mobile network, and it moves on to other people. That is why it ends by itself (90 days at most), only stops accounts made after the ban, and tells whoever is stopped where to write; answer those quickly with `open`. It takes the address the player was put out from in the last hour, and those they try to come back from. It does not stop someone who uses a VPN or their phone's network.
  It works because `OWNER_TOKEN` is in `.env`, where `setup.sh` put a random one. The same tools do not answer from the internet.
- **A leaked owner token:** put a new one in `.env` (`openssl rand -hex 24`) and run `docker compose up -d`.
- **Too slow or full:** `/health` shows players, people waiting and processor use. In a test with players who never stood still, the server and Caddy each on one core of a cloud machine: 100 players took 3% of a core and 200 MB together, 1,000 took 35% and 350 MB, 2,000 took 74% and 790 MB. At 3,000 the game's core was at 91% and began to stutter. Traffic runs out long before that: about 32 MB an hour for each player. Raise `MAX_PLAYERS` and `MAX_SERVERS` (one for every 20 players) in `.env`, and `mem_limit` in `compose.yaml` above 1,000 players.
- **Turn it off:** `docker compose down`. **Go back a version:** put the older commit's id in place of `live` in `compose.yaml`.
- **A leaked secret key:** make a new one in Supabase, put it in `.env`, run `docker compose up -d`, then delete the old one.

Without the Supabase settings the game still runs, with everyone a guest. In that case set `ACCOUNTS_REQUIRED` to `false`. Money and progress from playing online are then small files in `/opt/pa-vacation/data/players` (`BOOK_DIR`), one for each browser. With accounts they are in the `pa_books` table. The privacy notice only describes play with accounts. Guests have no way to see or delete what is kept about them, so do not open the game to the public this way without adding that to the notice first.

## Privacy requests and promises

The [privacy notice](../../public/privacy.html) makes promises that no code keeps for you. This is the list.

- **Answer within 30 days** when someone writes to the notice's address to see, correct or delete what is kept about them. Act only on mail from the address of the account itself: find it under **Authentication, Users** in Supabase, which also shows the account's id.
- **A copy of what is kept.** In the SQL Editor, with the id in place of `ID`:

  ```sql
  select * from pa_accounts where id = 'ID';
  select at, op, why, till from pa_log where key = 'u:ID';
  select why, at, till, shut from pa_closed where key = 'u:ID';
  select region, at, data from pa_saves where id = 'ID';
  select data from pa_books where key = 'u:ID';
  select other, name, at from pa_friends where key = 'u:ID';
  select other, name, at from pa_blocks where key = 'u:ID';
  select at, body - 'by' as report, outcome, codes from pa_reports where who_key = 'u:ID';   -- never who reported them
  select at, body, outcome from pa_reports where by_key = 'u:ID';
  ```

  Send it with the email address that **Authentication, Users** shows for them.
- **Unused accounts** are deleted by the server after 24 months, and a closed account's progress after 12. Nothing to do.
- **Deleting for someone who cannot do it in the game**, such as the owner of a closed account or a parent writing for a child: run `select pa_forget('ID')`, then `update pa_closed set shut = null where key = 'u:ID'`, then delete the user under **Authentication, Users**. The row in `pa_closed` stays. Nothing remembers the account they signed in with, so that person can sign in again as somebody new.
- **Somebody reported who deletes their own account** before you have decided leaves a code with the report, so that signing in again does not get them out of it. Decide as you always do: a ban waits for them. The code goes when you dismiss the report, or 90 days after it was made. It needs `ADDRESS_KEY`: with a new key, or none, codes made before no longer match.
- **Someone under 18.** Close the account with the report tool, or with `select pa_close('u:ID', 'underage')`. The server then deletes their sign-in as well, within five minutes. Check under **Authentication, Users** that it is gone.
- **Something that looks like the sexual exploitation of a child.** Do not copy or forward it. Run `hold ID 365`, close the account, and report it at https://report.cybertip.org as soon as you can. Federal law (18 U.S.C. 2258A) requires the report and requires keeping what was reported for one year. Threats to someone's life go to the police: 911, or https://tips.fbi.gov.
- **The police, a court or a lawyer asks for something.** Run `hold` on the reports concerned first. Ask for the request in writing, and do not hand anything out by phone or chat. Who somebody is needs a subpoena; what they wrote needs a warrant (18 U.S.C. 2703). Private people, parents and other players never get somebody's chat without that person's consent or a court's order (18 U.S.C. 2702). When a life is in danger you may give the police what they need at once. Write down who asked, when, and what you gave. For anything beyond that, ask a lawyer before answering.
- **Closing the game for good.** Post it on the title screen at least 14 days ahead. Then turn the game off, delete the Supabase project, the server and every backup, here and on your computer, except what is on hold, and delete the sign-in apps you made at Google and the others. Whoever takes over the accounts may only have those whose owners agree.
- **Backups** hold deleted accounts for up to 30 days, here and on your computer. After putting a backup back, delete again whoever was deleted since that night, and close again whoever was closed.
- **If accounts or reports are exposed:** write to the signed-in players by email and put a line on the title screen, without delay. Washington's law on this is RCW 19.255.010, and Discord asks to be told too.
- **Before the notice changes in a way that matters:** post the new one with its date, and put a line on the title screen at least 14 days ahead. If it changes what happens with what the sign-in companies tell the game, signed-in players must be asked to agree first, which needs a small addition to the game.
- **Email addresses are for answering people and for security warnings only.** Never send news or invitations to them.
- **Supabase's own records.** Under **Authentication, Audit Logs**, turn off **Write audit logs to the database**. The game does not use them, and Supabase does not say whether they go when an account is deleted.
- **The hosting company and Supabase work for you.** Supabase's data processing addendum is part of its terms of service. Check that the hosting company has one too, and name the company in the notice.
