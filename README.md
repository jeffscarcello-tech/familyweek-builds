# Who's Got Who

A private phone web app for one family's sports week: who is where, when to leave, and who is driving. The plan is in `BUILD-BRIEF.md`, what is installed is in `STATUS.md`.

This repo is public. No real names, teams, places, emails, keys or calendar links go in it.

## Folders
- `source/`: the app (`index.html`, `js/`, `sw.js`, `icon.svg`), the two Workers (`workers/`), the tests, and `docs/`.
- `test/`: the built app the test site installs (`app.json`, `build.txt`).

## How it works
- **Updates:** a build pushed to `test/` on `main` is installed by `whosgotwho-updater` into the test database. `whosgotwhotest` serves it from there. Phones show "Update now".
- **Joining:** the setup code connects the first parent phone, once. After that a parent makes a code per phone: works once, for 48 hours. Each phone has its own key. Ten wrong codes lock that network out for the hour.
- **Privacy:** no public pages; the only links that work without joining are a parent's private calendar link and "Turn these emails off". A kid's phone is only sent events that include them. The server decides this, not the phone.
- **Syncing:** every field of every record is saved on its own and the newest edit of that field wins (`js/model.js`, `js/sync.js`). Edits wait on the phone when there is no signal.
- **Times:** saved as Manitoba clock time. The clock rule is in `js/time.js`. If Manitoba changes its law, change `RULES` there.
- **Leave time:** start, less arrive-early, less drive minutes. If one is missing, no time is shown.
- **Drivers:** `js/duty.js` holds the rules, `js/drives.js` the screens. A driver belongs to a date, not a time, so a moved event keeps it. A parent who is going to an event is taken to be driving unless someone says otherwise.
- **Clashes:** a driver is busy from leaving home until back. With no end time, hockey counts as 75 min, rowing 90, volleyball 120, anything else 60. A suggestion is tried on a copy first and only offered if it fixes the clash and makes no new one.
- **Packing:** a list per sport, plus extras for one event. A tick is saved per person, thing and date. A kid's phone may write its own ticks and nothing else; the server checks.
- **Calendars:** the Worker reads each one every 30 minutes (at :15 and :45; the timer runs every minute, `* * * * *`), and `js/cal.js` shows them. Links are locked on the server and never sent back. An event follows its calendar until a parent changes that time or place by hand. A failed or empty reading changes nothing. Details: `source/docs/PLAN-stage3.md`.
- **Emails:** `js/mail.js` is the Settings page, `workers/write.js` writes them, `mailRun` in `workers/loader.js` sends them through Resend. One per parent per plan. An address must be confirmed with a code. `MAIL_ONLY_TO` says who may get email. Details: `source/docs/PLAN-stage4.md`.
- **Phone alerts:** `workers/alert.js` decides what is due from the same schedule code as the screens, `alertRun` in `workers/loader.js` sends it (web push, locked for that phone only). A quiet minute reads three small rows and stops. Table `push` has one row per phone, `alerted` one per alert so each goes out once. What moved is found by comparing the next two weeks with a copy kept in `appmeta` (`alerts`). News at night waits until 7:00 am unless the event is within 10 hours.
- **Pasted messages:** `js/paste.js` reads days, times, places and names with plain rules, on the phone. Add a line to `tests/paste.test.mjs` for any message it gets wrong. Never put a real one there.
- **Face ID (passkeys):** `js/face.js` and the "Face ID" part of `workers/loader.js` (tables `face`, `facephone`, `pkch`), copied from CrankPulse. A key belongs to a person and works on one web address only. Removing a phone also removes every key added on it or used from it.
- **Private calendar link:** `/cal/<secret>.ics`, one per parent, shown once, only its fingerprint is kept.
- **The Worker** is put together by `source/worker.mjs`: `loader.js` with the app's own schedule code inside. Never upload `loader.js` alone.
- **Lost every parent phone:** put a new `SETUP_CODE` on the Worker and join with the same first name. Or type the `OWNER_EMAIL` address on the first page, if that secret is set.
- **Getting in by email:** `mailIn` in `workers/loader.js`. Never tell the person whether an address is known: same answer, same limits, the email goes out after the answer.

## Build and test
- **What's new** (Dec 31 2026): every new version needs an entry at the top of `source/news.json`: none to three short, plain lines on what users can now do or what is fixed. Behind-the-scenes changes: leave the list empty (`"t": []`). The build stops when the entry is missing. The lines show above Update now, and once after updating (`source/whatsnew.js`); new people see nothing. No server part: the build adds the lines to the end of `sw.js`, and an older page reads them there. Test: `node source/tests/browser/whatsnew.test.mjs`; the other tests switch the list off. Nobody reads a list twice (Dec 31, Jeff's report): what was shown above Update now does not come again after the update (`<key>_told`), and an older build named by a server copy that lags is not offered as new (`WhatsNew.now`).
`source/run-tests.sh` builds and runs everything, about four minutes. See `source/tests/README.md`. Every release needs a new build name in `source/version.json`, with no apostrophes. Worker changes go through the Cloudflare connector, not GitHub.

## Recent changes
- Dec 31 2026, `dec31-t26` (3.1): **what's new**. Up to three plain lines above Update now, and once after updating.
- December 30, 2026: Worker l13, on test and live, app not changed. Calendar links copied without `https://` are accepted.
- December 28, 2026: `dec28-t25` (3.0) and Worker l12, on test and live. Phone alerts, paste a coach's message, on my way and got them, team jobs.
- December 25, 2026: `dec24-t24` (2.5), on test and live, Worker not changed. Layout check: fixed title bar on pop-ups, the update banner no longer covers buttons, small-phone and Largest text fixes, new layout tests.
- December 25, 2026: `dec24-t23` (2.4) and Worker l11, on test and live. Take someone along: another kid in the car, with the extra minutes.
- December 25, 2026: `dec24-t22` (2.3), app only, on test and live. Print this week, with a small PDF writer (`js/fridge.js`).
- December 24, 2026: `dec24-t21` (2.2) and Worker l10, on test and live. Slow roads (`js/roads.js`, `js/model.js`, `workers/write.js`).
- December 24, 2026: `dec24-t20` (2.1), app only, on test and live. Who does the driving (`js/tally.js`).
- December 24, 2026: `dec24-t19` (2.0), app only, on test and live. Find (`js/find.js`).
- December 24, 2026: `dec24-t18` (1.9), app only, on test and live. Add another, and a tournament's games (`js/events.js`).
- December 24, 2026: `dec24-t17` (1.8) and Worker l9, on test and live. Time away (kind `away`: `js/model.js`, `js/duty.js`, `js/events.js`, `workers/write.js`).
- December 24, 2026: `dec24-t16` (1.7), app only, on test and live. Recently deleted (`js/bin.js`, `deleted()` in `js/model.js`).
- December 24, 2026: `dec24-t15` (1.6), app only, on test and live. One person and Coming up on This week (`js/days.js`).
- December 24, 2026: `dec24-t14` (1.5), app only, on test and live. Send a whole day (`js/send.js`, `dayText`).
- December 24, 2026: `dec24-t13` (1.4), app only, on test and live. Says when a plan you sent has changed (`js/send.js`; raise `V` there if the message wording changes).
- December 24, 2026: `dec24-t12` (1.3), app only, on test and live. Send details (`js/send.js`).
- December 24, 2026: `dec24-t11` (1.2) and Worker `l8`, on test and live. Safer removal of a lost phone; damaged records cannot stop the app.
- December 24, 2026: `dec24-t10` (1.1), app only, on test and live. "Finish setting up" on Today (`js/start.js`).
- December 24, 2026: `dec24-t9` (1.0), app only, on test and live. The test site says so.
- December 24, 2026: live site https://whosgotwho.shotpulse.app made (`live/`), updater `u2` installed.
- December 24, 2026: `dec24-t8`, app only. Restore on a new site joins you to yourself.
- December 24, 2026: `dec24-t7`, Worker `l7`. Connect again with Face ID, Touch ID, a fingerprint or Windows Hello. Updater `u2` (knows a live site) is written and tested, not installed yet.
- December 24, 2026: `dec24-t6`, Worker `l6`. The daily email can come the evening before (5:00 to 10:00 pm) or that morning. The join page says "computer" on a computer and where the code comes from.
- December 23, 2026: `dec23-t5`, Worker `l5`. Stage 4: emails and private calendar links.
- December 23, 2026: `dec23-t4`, Worker `l4`. Stage 3: calendar links, league schedules, change alerts.
- December 22, 2026: `dec22-t3`. Bottom of the Home Screen app fixed, cycling, workout, driver in the Add form and on Today.
- December 22, 2026: `dec22-t2`, Worker `l3`. Stage 2: drivers, clashes, packing.
- December 22, 2026: `dec22-t1`, Workers `l2` and `u1`. Stage 1, first test build.
