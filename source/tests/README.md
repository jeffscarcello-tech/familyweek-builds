# Tests

`source/run-tests.sh` runs all of these except the last. Logs go to `source/tests/logs`, screenshots to `source/tests/shots`. All data is made up.

- `server.test.mjs`: the real Worker code: codes, keys, syncing, what a kid may see, updater.
- `model.test.mjs`: times, repeats, TBD, tournaments, leave times, a repeat across a clock change (pretend rule).
- `duty.test.mjs`: who drives, busy times, clashes, suggestions, packing, and that moving or splitting an event keeps them.
- `cal.test.mjs`: calendar files, league pages, moved, cancelled and missing games, dead links, new IDs, doubles, hand changes, and that a link never leaves the server. The outside web is made up.
- `browser/cal.test.mjs`: the same on the screens, with two parents and a kid.
- `mail.test.mjs`: address codes, morning, night-before and Sunday emails, once only, mail trouble, turning off, the calendar file and cancelled links. The mail service is made up: no test can send a real email.
- `browser/mail.test.mjs`: the same on the screens.
- `in.test.mjs`, `browser/in.test.mjs`: getting in with an email address: who may, guessing, limits, one address for two people, a lost phone, the owner starting an empty family.
- `alert.test.mjs`: phone alerts from the records to a made-up phone that checks the signature and opens them: when, to whom, once only, night time, trouble, phones removed.
- `paste.test.mjs`: reading made-up coaches' messages.
- `browser/new.test.mjs`: team jobs, on my way and got them, a pasted message, the Phone alerts page, and an alert in the real service worker.
- `browser/hostile.test.mjs`: names, notes, calendars and backups full of HTML never become part of a page or an email.
- `browser/along.test.mjs`: taking another kid along.
- `browser/fridge.test.mjs`: Print this week, the PDF read back with pdftotext.
- `browser/roads.test.mjs`: Slow roads. The rules are in `duty.test.mjs`, the emails in `mail.test.mjs`.
- `browser/tally.test.mjs`: Who does the driving, what counts as one drive.
- `browser/find.test.mjs`: Find, coming up and earlier.
- `browser/another.test.mjs`: Add another, and the games of a tournament.
- `browser/away.test.mjs`: time away: the form, clashes with drives, what kids and sent messages leave out. The rules are in `duty.test.mjs`, the emails in `mail.test.mjs`.
- `browser/bin.test.mjs`: Recently deleted: whole events, one date, later dates, two phones, what is not listed.
- `browser/ahead.test.mjs`: This week for one person, and Coming up.
- `browser/send.test.mjs`: Send details: what the message says and never says, the note, copy, share, cancel, kids.
- `browser/start.test.mjs`: the setup list: ticks itself off, hides, comes back from Help, never for kids or phones already in use.
- `browser/site.test.mjs`: the test site says so on every page, the live site never does.
- `browser/move.test.mjs`: a family moving to a new site with a backup file, then adding the calendar again.
- `browser/face.test.mjs`: connecting with a virtual Face ID, forged answers, a lost phone, kids, no signal, no Face ID.
- `updater.test.mjs`: the test and live sites each get only their own build.
- `browser/drives.test.mjs`: the same on the screens, on a packed Saturday of 8 events.
- `browser/app.test.mjs`: every feature by tapping, including adding an event quickly.
- `browser/buttons.test.mjs`: the remaining buttons, and a check that every button in the code is tapped by a test.
- `browser/phones.test.mjs`: several phones, one offline while both change the same event.
- `browser/update.test.mjs`: updating from an older build, offline use. `WG_OLD=folder` uses a real earlier `app.json` and `build.txt`.
- `browser/screens.test.mjs`: the same walk as the tour plus the newer pop-ups, looked at with the layout checker (`browser/layout-check.mjs`): overlaps, covered buttons, words cut off, uneven rows, 320 px, notch. One run per kind: plain, long, xl, none, lots, kid. Pictures in `shots/screens`.
- `browser/selftest.test.mjs`: proves the layout checker catches broken pages and lets good ones pass.
- `browser/untested-buttons.py`: lists buttons no test names.
- `browser/tour.test.mjs`: every screen at every size and theme, notch, tap sizes, contrast, long names, empty, lots, Largest text.
- `browser/live-check.mjs`: three made-up phones on the real test site. Needs one-time codes, see the top of the file. Clear the records after.

Chromium only. Safari on a real iPhone is not covered.
