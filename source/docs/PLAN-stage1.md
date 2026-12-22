# Stage 1 plan: family and events

Goal: family, avatars, invites, places, events by hand with repeats, TBD and tournaments, leave-by, Today, This week, offline syncing.
Spec: `BUILD-BRIEF.md`. Built in this order, each step with its own tests.

## Decisions the code depends on
- **Records are saved field by field.** Table `fld(id, f, v, u, by, s)`. The newest `u` wins for each field alone, so a new time never touches a place, note or (stage 2) driver. `s` is the server's running number; phones ask for everything after the last one they saw.
- **Record kinds by id prefix:** `m_` person, `p_` place, `e_` event or series, `o_` change to one date, `n_` note, `s_` settings.
- **Event fields:** `who sp kd t p when{d,s,e,tbd,all,end} early rep{days{a:2},until,one} x root _del`.
- **Each date's key** is `root_<Monday of its week>_<letter>`. Letters belong to a weekday slot, so moving Tuesdays to Wednesdays keeps every key, and with it notes, drivers and packing. A one-off event's key is its root.
- **Phone copy** = the server's copy plus this phone's waiting edits on top.
- **Kids' phones** get a filtered full copy from the server each time something changed, and may not write.
- **Wall-clock time** in America/Winnipeg is stored; exact moments are worked out only for leave-by and countdowns.

## Files
`workers/loader.js` server, `workers/updater.js` installer, `js/util.js` words, `js/time.js` dates, `js/model.js` records and dates of repeats, `js/sync.js` phone to server, `js/avatar.js` people drawings, `js/people.js` family, places, phones, `js/events.js` add, edit, details, `js/days.js` Today and This week, `js/help.js`, `js/app.js` shell and Settings.

## Steps
1. Server: join, sync, kid filter, phones, install. Test: `tests/server.test.mjs`
2. Time, repeats, edits, offline copy. Test: `tests/model.test.mjs`
3. Screens. Tests: `tests/browser/{app,phones,buttons,sheet,tour,a11y,update}.test.mjs`
4. Test site, release, STATUS and README.

## Most likely to bite
- Two phones change the same event while one is offline. Both changes survive unless they are to the same field.
- A weekly 6:00 pm event stays 6:00 pm after the clock change.
- A removed phone behind the family Wi-Fi must not lock out the others.
- A kid's phone asking the server directly gets nobody else's events.
- An early drive that starts the night before shows the right day.
