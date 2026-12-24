# Who's Got Who: status

Last updated December 24, 2026.

## Installed now
| What | Where | Version | Check |
|---|---|---|---|
| Test site | https://whosgotwhotest.shotpulse.app | app `dec24-t6` (0.5 test), Worker `l6` | `/api/health` |
| Updater | https://whosgotwho-updater.shotpulse.app | `u1` | open the address |
| Live site | none yet | | needs Jeff's yes |

Cloudflare, all made for this app: Workers `whosgotwhotest` and `whosgotwho-updater` (every 5 minutes; the site Worker every 15 minutes: calendars at :15 and :45, emails every time), database `whosgotwhotest` (`c3fe148b-9614-4246-8b00-1e1f5fc63b45`), and the two addresses above.
Secrets, stored only in Cloudflare: `SETUP_CODE`, `ADMIN_PASSWORD`, `LINK_KEY` (locks the calendar links; changing it means adding every calendar again), `SUPPORT_EMAIL`, `HOOK_SECRET`, `RESEND_API_KEY` (Resend key "whosgotwho test (send only)", for shotpulse.app only), `MAIL_ONLY_TO` (the one address the test site may email; for live, the word `anyone`).
Email sender: `whosgotwho@shotpulse.app`.

## Next versions
App `dec..-t7` or later, Worker `l7`, updater `u2`.

## Done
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
- After a few days of use: say yes to a live site.
- Optional: the GitHub webhook. Without it, updates install within 5 minutes.

## To ask for later
- Anything live: Worker and database `whosgotwho`, address `whosgotwho.shotpulse.app`, its own email key, and moving the family's data over. Until then the second parent cannot get emails.

## Know this
- Manitoba no longer changes its clocks (since November 1, 2026, UTC-5 all year).
- shotpulse.app adds a Cloudflare visitor-counting script to pages. This app's Worker tells Cloudflare not to.
- Hockey Winnipeg puts January onward on its own "2nd half" pages. If a page moves or changes its design, parents see "Not updated since" and nothing is lost, but the reader needs a fix.
- The app file also carries the Worker's code (`worker` in `app.json`). To update the Worker: wait until the new build is installed, take the code from the database, check its hash, upload it.
- Jeff's real family data is in the test database. Never read it out, copy it or test in it.
- The Canadian trademark register was not searched for the name.
- CrankPulse, Scarce and the report Workers were only read. Nothing of theirs changed.
