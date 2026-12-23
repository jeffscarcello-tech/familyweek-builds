# Who's Got Who

A private phone web app for one family's sports week: who is where, when to leave, and who is driving. The plan is in `BUILD-BRIEF.md`, what is installed is in `STATUS.md`.

This repo is public. No real names, teams, places, emails, keys or calendar links go in it.

## Folders
- `source/`: the app (`index.html`, `js/`, `sw.js`, `icon.svg`), the two Workers (`workers/`), the tests, and `docs/`.
- `test/`: the built app the test site installs (`app.json`, `build.txt`).

## How it works
- **Updates:** a build pushed to `test/` on `main` is installed by `whosgotwho-updater` into the test database. `whosgotwhotest` serves it from there. Phones show "Update now".
- **Joining:** the setup code connects the first parent phone, once. After that a parent makes a code per phone: works once, for 48 hours. Each phone has its own key. Ten wrong codes lock that network out for the hour.
- **Privacy:** no public pages. A kid's phone is only sent events that include them. The server decides this, not the phone.
- **Syncing:** every field of every record is saved on its own and the newest edit of that field wins (`js/model.js`, `js/sync.js`). Edits wait on the phone when there is no signal.
- **Times:** saved as Manitoba clock time. The clock rule is in `js/time.js`. If Manitoba changes its law, change `RULES` there.
- **Leave time:** start, less arrive-early, less drive minutes. If one is missing, no time is shown.
- **Drivers:** `js/duty.js` holds the rules, `js/drives.js` the screens. A driver belongs to a date, not a time, so a moved event keeps it. A parent who is going to an event is taken to be driving unless someone says otherwise.
- **Clashes:** a driver is busy from leaving home until back. With no end time, hockey counts as 75 min, rowing 90, volleyball 120, anything else 60. A suggestion is tried on a copy first and only offered if it fixes the clash and makes no new one.
- **Packing:** a list per sport, plus extras for one event. A tick is saved per person, thing and date. A kid's phone may write its own ticks and nothing else; the server checks.
- **Calendars:** the Worker reads each one every 30 minutes (timer `7,37 * * * *`), and `js/cal.js` shows them. Links are locked on the server and never sent back. An event follows its calendar until a parent changes that time or place by hand. A failed or empty reading changes nothing. Details: `source/docs/PLAN-stage3.md`.
- **Lost every parent phone:** put a new `SETUP_CODE` on the Worker and join with the same first name.

## Build and test
`source/run-tests.sh` builds and runs everything, about a minute. See `source/tests/README.md`. Every release needs a new build name in `source/version.json`, with no apostrophes. Worker changes go through the Cloudflare connector, not GitHub.

## Recent changes
- December 23, 2026: `dec23-t4`, Worker `l4`. Stage 3: calendar links, league schedules, change alerts.
- December 22, 2026: `dec22-t3`. Bottom of the Home Screen app fixed, cycling, workout, driver in the Add form and on Today.
- December 22, 2026: `dec22-t2`, Worker `l3`. Stage 2: drivers, clashes, packing.
- December 22, 2026: `dec22-t1`, Workers `l2` and `u1`. Stage 1, first test build.
