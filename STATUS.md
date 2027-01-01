# Who's Got Who: status

Last updated January 1, 2027.

## Installed now
| What | Where | Version | Check |
|---|---|---|---|
| Test site | https://whosgotwhotest.shotpulse.app | app `jan01-t28` (3.2, get in by email), Worker `l14` | `/api/health` |
| Updater | https://whosgotwho-updater.shotpulse.app | `u2` | open the address |
| Live site | https://whosgotwho.shotpulse.app | app `dec31-t27` (3.1.1, since December 31, 2026 with Jeff's yes), Worker `l13` | `/api/health` |

Cloudflare, all made for this app: Workers `whosgotwhotest` and `whosgotwho-updater` (every 5 minutes; both site Workers every minute since l12: phone alerts every minute, calendars at :15 and :45, emails at :00, :15, :30 and :45), database `whosgotwhotest` (`c3fe148b-9614-4246-8b00-1e1f5fc63b45`), and the two addresses above.
Secrets, stored only in Cloudflare: `SETUP_CODE`, `ADMIN_PASSWORD`, `LINK_KEY` (locks the calendar links and the key phone alerts are signed with; changing it means adding every calendar again), `SUPPORT_EMAIL`, `HOOK_SECRET`, `RESEND_API_KEY` (Resend key "whosgotwho test (send only)", for shotpulse.app only), `MAIL_ONLY_TO` (the one address the test site may email; for live, the word `anyone`), and from l14, on the live site only and not made yet, `OWNER_EMAIL` (the one address that can start the empty family by email).
Email sender: `whosgotwho@shotpulse.app`.

## Next versions
App `t29`, Worker `l15`, updater `u3`.

## Waiting on Jeff
- A try of Phone alerts on a real iPhone. It is the one part no test here can reach.
- A yes for 3.2 on the live site, with the address to put in `OWNER_EMAIL`. Without that secret nobody can start the empty live site by email. Order: secret, Worker, then `test/` to `live/`.

## Done
**`jan01-t28`, version 3.2, Worker `l14`, on the test site only:** get in with an email address. Jeff could not get in because the first page only took a code. Now: type an address, get a 6-digit code, in (`mailed`, `bindMailIn` in `js/app.js`; `mailIn`, `whoseAddr` in `workers/loader.js`). Only addresses the family knows get an email: one confirmed for daily emails, one a parent typed in Settings, Phones, Get in by email (new table `way`), or `OWNER_EMAIL`. Any other address gets the same answer. Codes: 15 minutes, 5 tries, once, kept hashed (new table `mailin`). Removing a phone can turn its person's email way off. Codes from a parent and Face ID work as before. Not tested: a real email from this page, a real iPhone.

**Worker `l13`, on test and live (Jeff's yes, December 30, 2026):** a calendar link copied without its beginning (`//www…`, `www…`) or in quotes is accepted (`cleanLink` in `workers/loader.js`). Worker only, so no new app build: the copy inside `app.json` is still l12, and the next build brings l13 along. Uploaded as exact replacements on the running l12; SHA-256 without the final line break `24122aec9701…`. All suites pass. Not tested: a real calendar link.

**`dec31-t26`, version 3.1, Worker `l13` (not changed), on test and live (Jeff's yes, December 31, 2026):** up to three plain lines on what is new above Update now, and once after updating.

**`dec28-t25`, version 3.0, Worker `l12`, on test and live (Jeff's yes, December 28, 2026):** four things Jeff picked on December 28, 2026.
- **Phone alerts** (`js/alerts.js`, `workers/alert.js`, "phone alerts" in `workers/loader.js`, `sw.js`): time to leave, moved or called off, nobody driving, on my way and got them. Per phone, kids too. No new Cloudflare resource or secret: the signing key makes itself and is kept in `appmeta`, locked with `LINK_KEY`. New tables `push` and `alerted`. The timer is now every minute.
- **Paste a coach's message** (`js/paste.js`): plain rules on the phone, not AI, nothing sent. Always checked by a parent before saving.
- **Got them** (`js/run.js`, `D.run`, `D.legNow` in `js/duty.js`): `d_<date>.go`.
- **Team jobs** (`js/jobs.js`, `D.jobs`): new records `j_<id>`, on one date. In emails and the fridge print, not in sent messages.
Not tested: alerts on a real iPhone or Android phone; coaches' real messages.

**`dec24-t24`, version 2.5, Worker `l11` (not changed):** Layout check of every screen and pop-up (`tests/browser/screens.test.mjs`, `layout-check.mjs`). Pop-ups have their own title bar (`#shHd`, `#shT`), so nothing scrolls under the X. The new-version banner pushes the top bar down (`--bh`) instead of covering it. Bigger hour buttons and no cut-off words on 320 px phones, long names break at the hyphen, a gap above Take someone along. Chromium only: not looked at on a real iPhone. A one-line box still scrolls sideways when what is typed is longer than it (allowed in the check).

**`dec24-t23`, version 2.4, Worker `l11`:** Take someone along (`js/along.js`, `M.along`, `D.kin`, `D.take`): another kid in our car, with minutes more each way, for one date (`d_<date>.with`) or every week (`d_<event>.withs`). In leave times, clashes, emails and the calendar link. The Worker now accepts those two fields. 5,219 local checks.

**`dec24-t22`, version 2.3:** Print this week (bottom of This week, `js/fridge.js`): one Letter page as a PDF, made on the phone, through the share menu. Parents only. App only. 5,132 local checks.

**`dec24-t21`, version 2.2:** Slow roads (`js/roads.js`, `M.slow` in `js/model.js`): minutes added to every drive, each way, on one day. Kept as `s_slowYYYYMMDD` `{ early: { slow } }`, which older phones and servers accept and ignore. Needs Worker l10 (`1df0b354af56...`) so emails and the calendar link use it. 5,095 local checks.

**`dec24-t20`, version 2.1:** Who does the driving (bottom of Drives, `js/tally.js`): drives and road time per person, and rides from others, last 4 weeks or next 2. App only, worked out on the phone. 5,047 local checks.

**`dec24-t19`, version 2.0:** Find (magnifying glass on This week, `js/find.js`): events a year back and a year ahead by team, place, person, month or note. Works on the phone's own copy, so nothing typed is sent. App only. 5,013 local checks.

**`dec24-t18`, version 1.9:** Add another on an event (same weekday, a week on; driver, packing and note are not copied) and Add a game on a tournament, which now lists its games. App only. 4,942 local checks.

**`dec24-t17`, version 1.8:** Time away (at work, out of town): an event of the kind `away`, added with Add, Time away. It clashes with drives and events of the same person, is left out of sent messages, and kids are only sent their own. Needs Worker l9 (`5e4e862fb943...`) for the emails, the calendar link and so a calendar never mistakes it for a game. 4,897 local checks.

**`dec24-t16`, version 1.7:** Settings, Recently deleted: events, single dates and later dates of a repeat can be put back for 30 days. Not listed: what a calendar took away, single dates or later dates deleted before 1.7, and repeats edited since the cut. 4,808 local checks. The Worker code inside `app.json` (`f1e0f1156...`) differs from the installed l8 (`a332eea6...`) only because `js/model.js` is shared; the server does not use the new part. All suites also pass on the installed l8, so nothing was uploaded. The next Worker release (l9) will include it.

**`dec24-t15`, version 1.6:** This week can show one person (faces at the top, parents only) and has Coming up: the next six months, without practices unless asked. Warnings always count everybody. App only. 4,768 local checks.

**`dec24-t14`, version 1.5:** Send beside each day (Today, This week): the whole day in one message, for the people picked. Changes to a sent day show on Today too. Parents only, no notes. App only. 4,729 local checks.

**`dec24-t13`, version 1.4:** a plan sent with Send details that changes afterwards shows on Today (moved, called off, deleted), with what is different and Send again. Kept only on the phone that sent it (`st.sent`). App only. 4,709 local checks.

**`dec24-t12`, version 1.3:** Send details on an event: a ready-written message (who, when, where, ride, map) to text or copy. Parents only. Never the leave time or family drivers; the note only when chosen. App only. 4,687 local checks.

**`dec24-t11`, version 1.2, needs Worker `l8`:** privacy check. Removing a lost phone also stops unused join codes and can cancel that person's calendar link. One damaged value in a record no longer stops the app from opening (every field is checked in `js/model.js`, `FIT`). Hostile text tested on every screen, in emails and calendars. 4,660 local checks.

**`dec24-t10`, version 1.1:** the first steps no longer vanish with the first event. "Finish setting up" stays on Today (calendars, phones, daily email) until done or hidden, ticks itself off, and can be brought back in Help. Newly joined parents only. Help on moving a backup. The Add to Home Screen steps mention the ••• button. 4,627 local checks.

**`dec24-t9`, version 1.0:** the test site says it is the test site (first page, Today, This week, Drives, version line, problem reports). The live site never does. Same file for both; the address decides.

**Live site made December 24, 2026** after Jeff's yes (Jeff checked that the names were free). Database `whosgotwho` (`acf61d4d-1853-4472-989f-961e65e98379`, empty), Worker `whosgotwho` byte-identical to the test one, address `whosgotwho.shotpulse.app`, workers.dev off, timer `*/15 * * * *`, secrets `SETUP_CODE`, `LINK_KEY`, `RESEND_API_KEY` ("whosgotwho live (send only)"), `SUPPORT_EMAIL`, `MAIL_ONLY_TO` = `anyone`; no `ADMIN_PASSWORD`. Updater `u2` with `TEST_DB` and `LIVE_DB`. Checked: health, first page at 390 and 1280, strangers and wrong codes refused, the test site still fine. Not checked: joining, email and Face ID on the live site; a before and after list of the other apps' addresses.
**Live releases:** push the tested files to `live/` only after Jeff's yes in the chat.

**`dec24-t8`, moving to a new site:** Restore now joins you to yourself. On a new site the person who joined first has a new id; a backup from the old site used to add them a second time and leave their drives behind. 4,432 local checks.

**`dec24-t7`, Face ID:** connect again without a code (Face ID, Touch ID, fingerprint, Windows Hello). Offered once after joining, and in Settings. Removing a phone turns off every key added on it or used from it. 4,414 local checks and 6 for updater `u2`, with a virtual Face ID; the real site refuses made-up answers.
Not tested: a real face or finger, Windows Hello on a real computer, keys of the RS256 kind (some Windows computers).

**`dec24-t6`, from Jeff's first use:** the daily email can come the evening before (5:00 to 10:00 pm, starts at 9:00 pm) or that morning; the join page speaks of a computer on a computer and says where the code comes from. Jeff's own confirmation and test emails arrived. 4,297 local checks, including updating from the real `dec23-t5`.
Not tested: a real 9:00 pm email, a real iPhone.

**Stage 4, `dec23-t5`:** morning plan at each parent's time, the night before when someone leaves early, Sunday week ahead, and a private calendar link per parent. Addresses are confirmed with a code. Plan and decisions: `source/docs/PLAN-stage4.md`.
Tested: 4,172 local checks with a made-up mail service, including updating from the real `dec23-t4`. On the real site: versions, the join screen, and that strangers and made-up links are refused.
Not tested: a real email arriving (inbox or spam), the iPhone's Subscribe screen, Google Calendar, a real iPhone.

**Stage 3, `dec23-t4`:** calendar links, Hockey Winnipeg A (male and female, both halves of the season) and Winnipeg AA, checked every 30 minutes; changes crossed out until Seen it; "Is this the same game?"; "No longer on the calendar"; "Not updated since"; "Same place as" for rinks. Plan and decisions: `source/docs/PLAN-stage3.md`.
Tested: 3,539 local checks, including updating from the real `dec22-t3`, and the league reader against the real public pages from the build machine. On the real site only: versions, the join screen, and that strangers are refused.
Jeff then added a league team and a team app link on the real site: both read without errors, and again by the timer.

**`dec22-t3`, from Jeff's first try:** the Home Screen app was stretched past the bottom of the screen (fixed), Cycling and Workout added, who is driving can be picked while adding an event and claimed on Today. 2,724 local checks. Not rerun on the real site with made-up phones, because a real phone has joined.
**Stage 2:** Drives tab, one-tap claiming, one-way drives, rides with other families, the same driver every week, clashes with suggestions that are checked before they are offered, "someone took your drive" on Today, packing lists per sport, ticks and extras per event, kids ticking their own packing. Plan and decisions: `source/docs/PLAN-stage2.md`.
**Stage 1:** family, avatars, invites, places, events by hand with repeats, TBD and tournaments, leave-by, Today, This week, offline use, updates, backup, report button, help.

Tested: 2,712 local checks, including updating from the real stage 1 build, then 21 on the real test site with two parent phones and a kid phone. The made-up records were cleared afterwards.
Not tested: a real iPhone or Safari, the Home Screen app, a real rink signal, VoiceOver itself, the email opened by Report a problem.

## Waiting on Jeff
- Pick Evening before in Settings, Emails and my calendar, and check that the 9:00 pm email comes. Try the calendar link.
- Try Face ID on the iPhone.
- Move to the live site: Backup on test, join live with the setup code and the same first name, Restore, add both calendars again, connect the other phones, set up emails there and turn them off on the test site.
- Optional: the GitHub webhook. Without it, updates install within 5 minutes.

## To ask for later
- Nothing.

## Know this
- The "Weekly app health check" (Mondays 6:36 am) covers the live site, the test site and the updater since December 24, 2026.
- Manitoba no longer changes its clocks (since November 1, 2026, UTC-5 all year).
- shotpulse.app adds a Cloudflare visitor-counting script to pages. This app's Worker tells Cloudflare not to.
- Hockey Winnipeg puts January onward on its own "2nd half" pages. If a page moves or changes its design, parents see "Not updated since" and nothing is lost, but the reader needs a fix.
- The app file also carries the Worker's code (`worker` in `app.json`). To update the Worker: wait until the new build is installed, take the code from the database, check its hash, upload it.
- Jeff's real family data is in the test database. Never read it out, copy it or test in it.
- The Canadian trademark register was not searched for the name.
- CrankPulse, Scarce and the report Workers were only read. Nothing of theirs changed.
