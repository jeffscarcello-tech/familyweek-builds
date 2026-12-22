# Who's Got Who: build brief

Status: **approved December 22, 2026.** Stage 1 is on the test site. See `STATUS.md` for what is installed.

A private phone web app for one family of five with hockey, rowing and volleyball on the go. In five seconds it answers: who is where, when do we leave, and who is driving?

It has failed if a wrong leave-by time looks right, if a schedule update loses a driver, or if a stranger can see where the kids are.

This repo is public. No real names, teams, places, emails, keys or calendar links go in it. Those are typed into the app.

## Decided
| Topic | Decision |
|---|---|
| Name | Who's Got Who (short name in code: `whosgotwho`). The repo stays `familyweek-builds` |
| Leave-by | Drive minutes are typed once per place and remembered. No map service |
| Drivers | One driver covers both ways and stays. One tap for "Drop-off only" or "Someone else drives home" |
| Kids | See only their own week and who is driving them. Tick only their own packing |
| Early starts | If someone leaves before a parent's email time, that plan is sent at 8 pm the night before |
| Emails | First names, times, places and drivers |
| Phone alerts | None in stages 1 to 4. Changes show in the app and the emails |
| Builds | Finished test builds are pushed to `main`. Live needs a separate yes |
| Logo | B, the question mark made of road (`source/icon.svg`). The other ideas are in `source/docs/logo-options/` |

## What we reuse
| Part | From | Notes |
|---|---|---|
| Page structure, cards, tabs, pop-ups, toasts, themes, text size | CrankPulse `source/index.html`, `js/app.js` | New accent colour. Keep the full-height iPhone fix |
| Help page | CrankPulse `js/help.js` | New answers |
| Avatars | CrankPulse `js/avatar.js` | Drop the bikes. Add hockey, rowing and volleyball clothes |
| Tour, a11y, buttons and sheet tests, test server | CrankPulse `source/tests` | Swipe test only if a screen swipes |
| Build script, updater, loader, service worker, update check, Report a problem | CrankPulse | New names, storage keys and cache names |
| One-time invite codes, phone keys, lock-out after wrong tries, offline queue | Scarce | Syncing is changed, see below. Keys never go in web addresses |
| Two hockey schedule readers | Report Workers | Code only. Team names stay out of the repo |
| Email sending, send-once log, local send times | Report Workers and the scheduled-emails skill | |
| Events, repeats, places, drives, clashes, packing, calendar reading, change alerts, calendar feed | New | |

CrankPulse, Scarce and the report Workers are only read. Nothing of theirs changes.

## Three ways to keep phones in step
1. **Scarce as it is:** newest version of each whole item wins. Simple, but moving a game on one phone can erase a driver claimed on another. Rejected.
2. **Small separate records (chosen):** time and place, each drive, each packing tick, and notes are saved separately, so changes to different parts never meet.
3. **Live connection to every phone:** instant, but more parts to run and it doesn't solve offline. Not needed for five phones checking every 10 seconds.

## How it works

### Saved records
- **Person:** name, colour, look, sports, parent or kid, can drive. **Place:** name, address, drive minutes.
- **Event:** who it is for, sport, title, place, start, end, arrive-early minutes, TBD, all-day, cancelled, source.
- **Kept apart from the event:** drive there, drive home, each packing tick, notes, and each parent's "Seen it".
- Schedule updates write only to the event record. They cannot touch the others.
- If two people edit the same part, the newest edit wins. If two parents claim the same drive, both are told who has it.
- A phone with no signal keeps its edits, shows "1 change waiting", and sends them when it reconnects. Sending twice does no harm.

### Times
- Events store Winnipeg wall-clock time (`America/Winnipeg`), so a 6:00 pm repeat stays 6:00 pm.
- Manitoba stopped changing its clocks on November 1, 2026 and stays at UTC-5. The app keeps that rule itself (`source/js/time.js`), so a phone with old software still shows the right times and gets a warning. Sources: https://gov.mb.ca/timechange and https://www.iana.org/time-zones/releases/2026e
- Leave-by = start, minus arrive-early, minus drive minutes. With no drive minutes the card says "Add drive time" instead of guessing.
- Arrive-early starts at hockey 45, rowing 20 and volleyball 30 minutes. Parents can change it per sport or event.
- **TBD:** shown at the top of its day as "Time TBD". No leave-by and no clash until it has a time.
- **All-day tournament:** a banner across its days. Games can be added inside it.
- **Repeats:** weekly on chosen days until a date. Change this one, this and later, or all. Each date keeps its own driver and packing.

### Drivers and clashes
- Claim with one tap. An unclaimed drive says "Nobody is driving" with an icon as well as colour.
- "Getting a ride with..." counts as covered, and nobody in the family is busy for it.
- A driver is busy from leave-by until home again. With "Drop-off only" they are busy for the trip there and back.
- No end time: assume hockey 75, rowing 90 and volleyball 120 minutes, marked as a guess.
- Two events at the same place with the same driver are not a clash if one trip covers both.
- The app suggests a free driver first, then a swap, then a carpool. Nothing changes until someone taps it.
- It also warns when one person is in two places at once.

### Packing
- One list per sport, copied to each event, plus extras for that event. Changing the sport's list doesn't clear ticks.

### Bringing events in (stage 3)
- Paste a calendar link, choose who and which sport. It shows what it found before anything is saved.
- Links are encrypted on the server. After saving, the app shows only the nickname and site name. Replace or delete, never view.
- Only public https addresses are read, with size and time limits.
- Events match on the calendar's own ID, so a moved game stays the same event.
- If an ID changes but the game looks the same, the app asks "Is this the same game?".
- A link that fails or comes back empty changes nothing. Parents see "Not updated since..." on it.
- A game missing from two good readings in a row shows "No longer on the calendar". It is never silently deleted.
- If a parent changed an imported time by hand, theirs stays and the difference is shown.
- The same game from two sources is offered as one.
- Checked every 30 minutes. Google and team apps can be hours late themselves, and the app says so.
- League pages: the two hockey sites the reports already read. **The Hockey Winnipeg table could not be confirmed during planning, so it is tested first in stage 3.**

### Changes
- A new time, place or cancellation is highlighted with the old value crossed out, until that parent taps Seen it.

### Emails and calendar link (stage 4)
- Each parent types an address, a morning time in 15-minute steps, and on or off. Sunday's week-ahead email starts at 7 pm.
- One email per parent per plan, even if the timer runs twice. No email on a day with no events.
- The test site refuses to send to any address except Jeff's.
- Each parent can make one private calendar link. It is shown once with: "Anyone with this link can see where the kids will be. Don't share it."
- Cancel or replace stops the old link at once, but calendars that already copied events may keep them for a while.

### Privacy
- The only things visible without joining are the join screen, a version check, the app's icons and its empty shell. None contain family details.
- The first phone joins with a one-time setup code. After that, parents make one-time codes that last 48 hours.
- Codes are typed inside the Home Screen app, because iPhone keeps its storage apart from Safari.
- The server decides what each phone may see. A kid's phone is never sent anyone else's events.
- Parents can remove a phone. It loses access at once and clears its copy the next time it connects.
- If every parent phone is lost, Jeff asks for a new setup code. The data is safe on the server.
- Backup is for parents only. The file holds the family's schedule but no calendar links or keys, and says so.
- Search engines are told to stay out. Problem reports send counts and version only.

## Screens
Tabs: **Today, This week, + Add, Drives, Settings.** Drives arrives in stage 2.
- **Today:** the next departure in big numbers, then each event with avatar, colour, place, arrive-by, leave-by and driver.
- **This week:** day by day, with clashes and unclaimed drives counted at the top.
- **Add:** who, what, when, where on one pop-up, with remembered places as buttons. Target: 8 taps or fewer and no typing for a known place.
- **Settings:** Family, Places, Packing lists, Calendars, Emails, Phones, Look and text size, Backup, Help, About.

Look: CrankPulse's layout in warm cream, burnt orange and marigold, light and dark. Each person's colour always comes with their avatar or name, so colour is never the only clue.

## Stages
Each one is tested, put on the test site and written up before the next starts.
1. **Family and events:** family, avatars, invites, places, events by hand with repeats, TBD and tournaments, leave-by times, Today, This week, offline syncing, and all the house-style basics.
2. **Drives:** claiming, carpools, clashes and swaps, packing lists and extras.
3. **Schedules:** calendar links, league pages, change alerts, broken-link warnings.
4. **Emails and calendar link:** morning, night-before and Sunday emails, private calendar links.

Live comes only after Jeff's yes in the chat.

## Tests
- Made-up family with a packed Saturday of 8 events.
- Two phones editing the same event, one offline: time against driver, driver against driver, and packing against cancel.
- Moved game, cancelled game, broken link, empty calendar, changed IDs, and a weekly repeat across both clock changes (tested with a pretend rule, since Manitoba no longer changes).
- A kid's phone asking the server directly for someone else's event, a used invite code, a removed phone and a cancelled calendar link.
- Every screen and pop-up at 375, 393 and 430 px both ways and at 1280 px, in light and dark, with a fake notch and home bar. Repeated with long names, no items, many items and Largest text.
- Every button tapped, any page or console error fails, updating from an older build, tap size, contrast and VoiceOver names.
- Adding a known-place event: taps counted and timed.
- Can't be tested here: a real iPhone, real inboxes, and how fast other calendar apps refresh.

## Resources to create (only after a yes)
Checked Dec 22 2026: none of these names is in use on the Cloudflare account.

**Now, for the test site**
| What | Name |
|---|---|
| Site Worker | `whosgotwhotest` |
| Database (D1) | `whosgotwhotest` |
| Updater Worker, checks every 5 minutes | `whosgotwho-updater` |
| Test address | `whosgotwhotest.shotpulse.app` |
| Updater address | `whosgotwho-updater.shotpulse.app` |
| Secrets in Cloudflare | GitHub hook, calendar-link encryption, first setup code, backup install password, Jeff's test and support address |

**Stage 3:** a 30-minute timer on the site Worker.
**Stage 4:** the timer changes to every 15 minutes; one Resend send-only key for `shotpulse.app`; sender `whosgotwho@shotpulse.app`.
**Later, separate yes:** Worker and database `whosgotwho`, address `whosgotwho.shotpulse.app`.

No new subscription or purchase is planned. The workspace also needs permission to open the two test addresses, which Jeff approves when asked.

## Not planned
Phone alerts, traffic times, photos, chat, other families, app stores.

## Names considered
Closest neighbours to Who's Got Who: "Who Has The Kids?" (family calendar) and "Who's Driving" (carpools). The .com and .app addresses are taken, .ca was free. The Canadian trademark register was not searched. This matters only if the app is ever offered to other people.
Runners-up: Full Driveway, Home by Supper, Plug In the Van, Boots by the Door, DrivewayPulse.
