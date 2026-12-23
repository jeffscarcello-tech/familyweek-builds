# Who's Got Who: status

Last updated December 23, 2026.

## Installed now
| What | Where | Version | Check |
|---|---|---|---|
| Test site | https://whosgotwhotest.shotpulse.app | app `dec23-t4` (0.3 test), Worker `l4` | `/api/health` |
| Updater | https://whosgotwho-updater.shotpulse.app | `u1` | open the address |
| Live site | none yet | | needs Jeff's yes |

Cloudflare, all made for this app: Workers `whosgotwhotest` and `whosgotwho-updater` (every 5 minutes; the site Worker checks calendars at :07 and :37), database `whosgotwhotest` (`c3fe148b-9614-4246-8b00-1e1f5fc63b45`), and the two addresses above.
Secrets, stored only in Cloudflare: `SETUP_CODE`, `ADMIN_PASSWORD`, `LINK_KEY` (locks the calendar links; changing it means adding every calendar again), `SUPPORT_EMAIL`, `HOOK_SECRET`.

## Next versions
App `dec..-t5` or later, Worker `l5`, updater `u2`.

## Done
**Stage 3, `dec23-t4`:** calendar links, Hockey Winnipeg A (male and female, both halves of the season) and Winnipeg AA, checked every 30 minutes; changes crossed out until Seen it; "Is this the same game?"; "No longer on the calendar"; "Not updated since"; "Same place as" for rinks. Plan and decisions: `source/docs/PLAN-stage3.md`.
Tested: 3,539 local checks, including updating from the real `dec22-t3`, and the league reader against the real public pages from the build machine. On the real site only: versions, the join screen, and that strangers are refused.
Not tested: reading the league sites from the real Cloudflare Worker (it needs a parent's phone), a real team app link, a real iPhone.

**`dec22-t3`, from Jeff's first try:** the Home Screen app was stretched past the bottom of the screen (fixed), Cycling and Workout added, who is driving can be picked while adding an event and claimed on Today. 2,724 local checks. Not rerun on the real site with made-up phones, because a real phone has joined.
**Stage 2:** Drives tab, one-tap claiming, one-way drives, rides with other families, the same driver every week, clashes with suggestions that are checked before they are offered, "someone took your drive" on Today, packing lists per sport, ticks and extras per event, kids ticking their own packing. Plan and decisions: `source/docs/PLAN-stage2.md`.
**Stage 1:** family, avatars, invites, places, events by hand with repeats, TBD and tournaments, leave-by, Today, This week, offline use, updates, backup, report button, help.

Tested: 2,712 local checks, including updating from the real stage 1 build, then 21 on the real test site with two parent phones and a kid phone. The made-up records were cleared afterwards.
Not tested: a real iPhone or Safari, the Home Screen app, a real rink signal, VoiceOver itself, the email opened by Report a problem.

## Waiting on Jeff
- Try stage 3 on the iPhone: Settings, Calendars. A league team first (it shows the games before saving), then a team app link. Links go in the app, never in chat.
- Say yes to stage 4.
- Optional: the GitHub webhook. Without it, updates install within 5 minutes.

## To ask for later
- Stage 4: an email key and the sender `whosgotwho@shotpulse.app`.
- Anything live.

## Know this
- Manitoba no longer changes its clocks (since November 1, 2026, UTC-5 all year). Stage 4 emails need one schedule per send time, not two.
- shotpulse.app adds a Cloudflare visitor-counting script to pages. This app's Worker tells Cloudflare not to.
- Hockey Winnipeg puts January onward on its own "2nd half" pages. If a page moves or changes its design, parents see "Not updated since" and nothing is lost, but the reader needs a fix.
- The app file also carries the Worker's code (`worker` in `app.json`). To update the Worker: wait until the new build is installed, take the code from the database, check its hash, upload it.
- Jeff's real family data is in the test database. Never read it out, copy it or test in it.
- The Canadian trademark register was not searched for the name.
- CrankPulse, Scarce and the report Workers were only read. Nothing of theirs changed.
