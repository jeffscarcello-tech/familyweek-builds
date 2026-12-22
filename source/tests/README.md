# Tests

`source/run-tests.sh` runs all of these except the last. Logs go to `source/tests/logs`, screenshots to `source/tests/shots`. All data is made up.

- `server.test.mjs`: the real Worker code: codes, keys, syncing, what a kid may see, updater.
- `model.test.mjs`: times, repeats, TBD, tournaments, leave times, a repeat across a clock change (pretend rule).
- `browser/app.test.mjs`: every feature by tapping, including adding an event quickly.
- `browser/buttons.test.mjs`: the remaining buttons, and a check that every button in the code is tapped by a test.
- `browser/phones.test.mjs`: several phones, one offline while both change the same event.
- `browser/update.test.mjs`: updating from an older build, offline use.
- `browser/tour.test.mjs`: every screen at every size and theme, notch, tap sizes, contrast, long names, empty, lots, Largest text.
- `browser/live-check.mjs`: three made-up phones on the real test site. Needs one-time codes, see the top of the file. Clear the records after.

Chromium only. Safari on a real iPhone is not covered.
