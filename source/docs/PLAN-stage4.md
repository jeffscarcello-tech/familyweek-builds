# Stage 4: emails and the private calendar link

- **One set of rules.** `worker.mjs` puts the app's own schedule code (`time`, `model`, `duty`, `chg`) and `workers/write.js` inside the Worker, so an email or calendar can never disagree with the screens.
- **Addresses** are in table `mailset`, not in the family's records: on no other phone, in no backup. An address gets nothing about the family until its owner types in the 6-digit code sent to it.
- **Who may get email:** the secret `MAIL_ONLY_TO`. Empty means nobody. The test site has one address. The live site would have the word `anyone`.
- **Timer:** every 15 minutes. Calendars at :15 and :45, emails every time.
- **When:** the parent picks. A time before noon (5:00 to 11:45 am) is that morning; 5:00 to 10:00 pm is the evening before.
- **Morning plan** at the parent's time, up to 3 hours late, only when something is on. If someone leaves at or before that time, it goes at 8:00 pm the night before instead. **Week ahead** Sundays at 7:00 pm.
- **Once:** table `mailed` has one row per parent and plan, taken before sending. The mail service also gets the same key each time, so a lost answer cannot send twice.
- **In an email:** first names, times, places, drivers, clashes, changes not yet seen. Never notes or packing. No names in the subject or preview line, because those show on a locked phone.
- **No "open the app" link:** on an iPhone it opens Safari, which is a separate phone to the app and asks for a code.
- **Calendar link:** `/cal/<40 letters>.ics`, one per parent, only its fingerprint is kept (table `feed`). Stops when cancelled, replaced, or when its owner is removed or no longer a parent. Times are in UTC because old calendar programs still have Manitoba's old clock rule.
