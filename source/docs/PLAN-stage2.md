# Stage 2 plan: drivers, clashes, packing

Spec: `BUILD-BRIEF.md`, "Drivers and clashes" and "Packing".

## Records (each field saved on its own, as in stage 1)
- `d_<date key>`: `a` who drives there, `b` who drives home. Values: `{m: person}`, `{r: "a name"}` (getting a ride), `{n: 1}` (no drive needed), `{}` (nobody), and for `b` also `{same: 1}`. `w` in a value is who set it. `d_<root>.all` is the standing plan of a repeat: a list of `[from date, letter, a, b]`.
- `i_<id>`: something to pack. `sp` = on a sport's list, or `k` = an extra for one date. Built-in lists have fixed ids and can be renamed or removed.
- `k_<date key>`: ticks, one field per person and thing: `m_x.i_y`.
Keys belong to the date, not the time, so moving or editing an event never touches these.

## Decisions
- No choice made yet, and someone going can drive: they are taken to be driving. Shown as "going anyway".
- A drive home by someone else, or by nobody yet, means the first driver drops off and does not stay.
- Busy times: staying = leave until home. Dropping off = there and back. Picking up = out and back. A ride with someone keeps nobody busy.
- No end time: hockey 75, rowing 90, volleyball 120, anything else 60 minutes, shown with "about".
- Same place: not a clash for a driver. Two things at once for one person going is.
- A suggestion is tried on a copy of the plan first. It is offered only if it removes the clash and makes no new one.
- An all-day tournament asks for a driver only while no timed event for the same people is on those days.
- Packing is for the people going who play that sport, or everyone going if none of them does.
- A kid's phone may write only its own ticks, on its own events. The server checks. It is not sent a sibling's ticks.
- If someone else takes or gives you a drive, your phone says so until you tap OK.

## Files
`js/duty.js` rules, `js/drives.js` screens, changes in model, days, events, people, help, app. Worker `l3`.
Tests: `duty.test.mjs`, `browser/drives.test.mjs`, additions to server, phones, tour, update.
