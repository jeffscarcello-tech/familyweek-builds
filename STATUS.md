# Who's Got Who: status

Last updated December 22, 2026.

## Installed now
| What | Where | Version | Check |
|---|---|---|---|
| Test site | https://whosgotwhotest.shotpulse.app | app `dec22-t3` (0.2.1 test), Worker `l3` | `/api/health` |
| Updater | https://whosgotwho-updater.shotpulse.app | `u1` | open the address |
| Live site | none yet | | needs Jeff's yes |

Cloudflare, all made for this app: Workers `whosgotwhotest` and `whosgotwho-updater` (every 5 minutes), database `whosgotwhotest` (`c3fe148b-9614-4246-8b00-1e1f5fc63b45`), and the two addresses above.
Secrets, stored only in Cloudflare: `SETUP_CODE`, `ADMIN_PASSWORD`, `LINK_KEY` (for stage 3), `SUPPORT_EMAIL`, `HOOK_SECRET`.

## Next versions
App `dec..-t4` or later, Worker `l4`, updater `u2`.

## Done
**`dec22-t3`, from Jeff's first try:** the Home Screen app was stretched past the bottom of the screen (fixed), Cycling and Workout added, who is driving can be picked while adding an event and claimed on Today. 2,724 local checks. Not rerun on the real site with made-up phones, because a real phone has joined.
**Stage 2:** Drives tab, one-tap claiming, one-way drives, rides with other families, the same driver every week, clashes with suggestions that are checked before they are offered, "someone took your drive" on Today, packing lists per sport, ticks and extras per event, kids ticking their own packing. Plan and decisions: `source/docs/PLAN-stage2.md`.
**Stage 1:** family, avatars, invites, places, events by hand with repeats, TBD and tournaments, leave-by, Today, This week, offline use, updates, backup, report button, help.

Tested: 2,712 local checks, including updating from the real stage 1 build, then 21 on the real test site with two parent phones and a kid phone. The made-up records were cleared afterwards.
Not tested: a real iPhone or Safari, the Home Screen app, a real rink signal, VoiceOver itself, the email opened by Report a problem.

## Waiting on Jeff
- Check on the iPhone that the bottom buttons now sit right.
- Add the GitHub webhook. Without it, updates still install within 5 minutes.
- Try stages 1 and 2 on an iPhone, then say yes to stage 3 (calendar links, league schedules, change alerts).

## To ask for later
- Stage 4: an email key and the sender `whosgotwho@shotpulse.app`.
- Anything live.

## Know this
- Manitoba no longer changes its clocks (since November 1, 2026, UTC-5 all year). Stage 4 emails need one schedule per send time, not two.
- shotpulse.app adds a Cloudflare visitor-counting script to pages. This app's Worker tells Cloudflare not to.
- Hockey Winnipeg's schedule page has not been confirmed readable. Test it first in stage 3.
- The Canadian trademark register was not searched for the name.
- CrankPulse, Scarce and the report Workers were only read. Nothing of theirs changed.
