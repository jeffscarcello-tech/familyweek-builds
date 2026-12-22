# Who's Got Who: status

Last updated December 22, 2026.

## Installed now
| What | Where | Version | Check |
|---|---|---|---|
| Test site | https://whosgotwhotest.shotpulse.app | app `dec22-t1` (0.1.0 test), Worker `l2` | `/api/health` |
| Updater | https://whosgotwho-updater.shotpulse.app | `u1` | open the address |
| Live site | none yet | | needs Jeff's yes |

Cloudflare, all made for this app: Workers `whosgotwhotest` and `whosgotwho-updater` (every 5 minutes), database `whosgotwhotest` (`c3fe148b-9614-4246-8b00-1e1f5fc63b45`), and the two addresses above.
Secrets, stored only in Cloudflare: `SETUP_CODE`, `ADMIN_PASSWORD`, `LINK_KEY` (for stage 3), `SUPPORT_EMAIL`, `HOOK_SECRET`.

## Next versions
App `dec..-t2` or later, Worker `l3`, updater `u2`.

## Done: stage 1
Family, avatars, one-time invites, places, events by hand with repeats, TBD and tournaments, leave-by, Today, This week, offline use, updates, backup, report button, help.

Tested: 1,989 local checks, then 15 on the real test site with two parent phones and a kid phone (one went offline). The made-up records were cleared afterwards.
Not tested: a real iPhone or Safari, the Home Screen app, a real rink signal, the email opened by Report a problem.

## Waiting on Jeff
- Connect the first phone with the setup code (given in the chat, works once).
- Add the GitHub webhook. Without it, updates still install within 5 minutes.
- Try stage 1 on an iPhone, then say yes to stage 2 (drivers, clashes, packing lists).

## To ask for later
- Stage 4: an email key and the sender `whosgotwho@shotpulse.app`.
- Anything live.

## Know this
- Manitoba no longer changes its clocks (since November 1, 2026, UTC-5 all year). Stage 4 emails need one schedule per send time, not two.
- shotpulse.app adds a Cloudflare visitor-counting script to pages. This app's Worker tells Cloudflare not to.
- Hockey Winnipeg's schedule page has not been confirmed readable. Test it first in stage 3.
- The Canadian trademark register was not searched for the name.
- CrankPulse, Scarce and the report Workers were only read. Nothing of theirs changed.
