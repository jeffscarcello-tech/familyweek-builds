/* parts copied from CrankPulse js/help.js (read only original): sections, search, jump buttons */
(function () {
  const WG = window.WG, U = WG.u, A = () => WG.app, $ = s => document.querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  /* [id, title, [[question, answer, [button, screen, part]?]]] ; P = parents only */
  const S = [
    ['start', 'The basics', [
      ['What does Today show?', 'The big box is the next time someone has to leave. Under it is everything on today, then tomorrow. Tap an event for its details.'],
      ['How is the leave time worked out?', 'Start time, less how early you like to be there, less the drive. A 6:00 pm practice, 45 min early, with a 20 min drive means leave at 4:55 pm.'],
      ['Why is there no leave time on an event?', 'It has no place, the place has no drive time, or the time is still TBD. Tap the event to see which.'],
      ['Which time does it use?', 'Manitoba time, even if the phone is somewhere else. Manitoba stopped changing its clocks in November 2026. If a phone\'s clock is an hour off, the app says so: update the phone\'s software.'],
      ['It snowed. Can everyone leave earlier?', 'On Today, tap <b>Slow roads?</b> at the bottom. Pick how many minutes to add to every drive today or tomorrow. All leave times change, on every phone and in emails sent after that. Clashes are checked again too. It ends by itself after that day.', null, 'P'],
      ['Does it work with no signal?', 'Yes. You see the last copy, and changes you make wait on the phone. They send by themselves when the signal is back.']
    ]],
    ['setup', 'Setting up', [
      ['What is left to set up?', 'New parents get a short list on Today: family, places, calendars, phones and the daily email. Each step ticks itself off. You can hide it and get it back here.', ['Show the list', 'today', 'setup'], 'P'],
      ['Moving from another copy of the app', 'On the old one: Settings, <b>Backup</b>, <b>Save a backup file</b>. Here: Settings, <b>Backup</b>, <b>Restore from a file</b>. Then add calendars, phones and emails again. They are not in the file.', ['Open Backup', 'settings', 'backup'], 'P']
    ]],
    ['events', 'Events', [
      ['Add an event', 'Tap <b>Add</b>, then who, what, the day, the time and the place. Tap <b>Add event</b>. Known places need no typing.', null, 'P'],
      ['Paste a coach\'s message', 'Copy the text or email. Tap <b>Add</b>, then <b>Paste a coach\'s message</b>. The app finds the day, time, place and who it is for, and fills in the form. Check it, then tap <b>Add event</b>. A message with several events gives a list, one to check at a time. If a practice moved, it offers to change the one you have. The message stays on your phone.', null, 'P'],
      ['Snacks, timekeeping and volunteer shifts', 'Tap the event, then <b>Add a team job</b>. Pick the job and who does it: someone in the family, another person, or nobody yet. It shows on the event, in the emails and on the fridge print, for that date only.', null, 'P'],
      ['An event that repeats', 'In Add, tap <b>Repeat, end time, note</b>, then Repeats every week: <b>Yes</b>. Pick the days, and a last date if there is one.', null, 'P'],
      ['Another one like it', 'Tap an event, then <b>Add another</b>. Everything is filled in for the same day a week later. Change what is different. The driver, packing and note are not copied.', null, 'P'],
      ['Change one date or all of them', 'Tap the event, then <b>Edit</b>. For a repeating event you are asked: only that date, that one and all later, or all of them. Notes, drivers and packing stay with their date, even when the day or time moves.', null, 'P'],
      ['The time is not known yet', 'Pick <b>TBD</b> under Starts. The event shows at the top of its day until you set a time.', null, 'P'],
      ['Tournaments', 'Pick <b>All day</b> and set the first and last day. It shows on each day. When you know the times, tap the tournament, then <b>Add a game</b>. The player, sport and place are filled in, so you only pick the day and time. Its games are listed on it.', null, 'P'],
      ['A parent is at work or out of town', 'Tap <b>Add</b>, then <b>Time away</b>. Pick who, the days, and all day or part of the day. It can repeat every week, for work shifts. If they are down to drive then, the app warns you and suggests someone who is free. Kids only see it when they are away too, and the messages you send from the app leave it out. Your emails and calendar link do show it.', null, 'P'],
      ['Call it off or delete?', '<b>Call it off</b> keeps the event on the list, crossed out, so everyone sees it. <b>Delete</b> takes it away on every phone.', null, 'P'],
      ['I deleted something by mistake', 'Settings, <b>Recently deleted</b> keeps events for 30 days: whole events, one date, or all later dates of a repeat. <b>Put back</b> returns it to every phone with its driver, packing and note. Events that went with a calendar you removed are not there. Add the calendar again.', ['Open Recently deleted', 'settings', 'bin'], 'P'],
      ['I want to change something', 'Ask a parent. Kids\' phones show the schedule and who is driving. The only thing you can change is your own packing.', null, 'K']
    ]],
    ['drives', 'Drivers and packing', [
      ['Say who is driving', 'Tap <b>I\'ll drive</b> under the event on Today or in <b>Drives</b>. <b>Someone else</b> picks another person or a ride with another family. When you add an event you can pick <b>Who is driving</b> right there.', ['Open Drives', 'drives', ''], 'P'],
      ['Tell someone who gives a ride', 'Tap the event, then <b>Send details</b>. The message is written for you: who, when, where and a map link. Change it if you like, then send it as a text or copy it. It does not include the time you leave home, and the note goes in only if you choose it. ', null, 'P'],
      ['See only one person', 'On This week, tap a face at the top. <b>All</b> brings everybody back. It also goes back to everybody when you leave the screen, so nothing gets missed. The driver and clash warnings always count everybody.', ['Open This week', 'week', ''], 'P'],
      ['When is the next tournament?', 'On This week, tap <b>Coming up</b>. It lists games, tournaments and everything else that is not a practice or workout, for the next six months. <b>Everything</b> adds those too.', ['Open This week', 'week', '']],
      ['Find a game or a day', 'On This week, tap the magnifying glass. Type a team, a rink, a person or a month, or a few of them, like “hockey January”. It looks a year back and a year ahead, also in notes.'],
      ['Take another kid along', 'Open the event and tap <b>Take someone along</b>. Add a name and how many minutes more the drive takes with the pick-up. The leave time moves earlier, also in the emails, and clashes are checked again. For a weekly event, pick every week or just the one. If another family drives that day, it is left out by itself.', null, 'P'],
      ['Put the week on the fridge', 'On This week, scroll down and tap <b>Print this week</b>. Pick who it is for, then <b>Save as PDF</b> and choose Print from your phone\'s menu. Drives nobody has yet get a line to write a name on. Move to another week first to print that one.', null, 'P'],
      ['Send a whole day', 'For a grandparent or sitter: tap <b>Send</b> beside a day on Today or This week. Everything on that day is in one message. Pick whose events go in, change the words if you like, then send or copy it. Notes and called-off events are left out.', null, 'P'],
      ['A plan I sent has changed', 'Whoever got your message is not told by the app. Today shows <b>A plan you sent has changed</b> on the phone that sent it. Tap it to see what is different, then <b>Send again</b>, or <b>They know</b>. It also shows when the event is called off or deleted.', null, 'P'],
      ['On my way, and got them', 'From an hour before leaving, the driver sees <b>I\'m on my way</b> on Today. Near the end of the event there is also <b>Got them</b>. One tap, and everyone sees it with the time. Other parents can tap it on the event itself, and <b>Undo</b> is there too.', null, 'P'],
      ['One way only', 'Tap the event. <b>Drop-off only</b> means the driver does not stay, and the way home still needs someone. <b>Someone else drives home</b> picks that person.', null, 'P'],
      ['The same driver every week', 'Pick the driver for one date, then tap <b>Same every Tuesday</b>. Dates you set one by one stay as they are.', null, 'P'],
      ['What is a clash?', 'One driver needed in two places, or one person at two events at once. Drives shows it with ideas: a free driver, a swap, or a ride. Nothing changes until you tap one.', null, 'P'],
      ['There is no end time. How long is it?', 'For clashes, hockey counts as 75 min, rowing 90 min, volleyball 2 hours, cycling 90 min and anything else 1 hour. Those times say “about”. Set an end time to be exact.', null, 'P'],
      ['Someone took my drive', 'Today tells you, and who has it now. If two people take the same drive, the last one to tap has it.', null, 'P'],
      ['Who can drive?', 'Parents, unless you change it. Settings, <b>Family</b>, tap a person, then <b>Can drive the others</b>. A driver who is going to the event anyway is picked by itself.', ['Open Family', 'settings', 'people'], 'P'],
      ['Who does most of the driving?', 'At the bottom of <b>Drives</b>, tap <b>Who does the driving</b>. It counts the drives and about how long they took, for the last 4 weeks or the next 2. It also counts the rides other people gave, so you know who to thank.', null, 'P'],
      ['Packing lists', 'Tap an event, then <b>Packing</b>, and tick things off. Add extras for that one event there. Each sport\'s list is in Settings, <b>Packing lists</b>.', ['Open Packing lists', 'settings', 'packs'], 'P'],
      ['Tick off my packing', 'Tap your event, then <b>Packing</b>. Tap each thing when it is in the bag. Your parents can see how far you are.', null, 'K']
    ]],
    ['family', 'Family, places and phones', [
      ['Add a person or change a look', 'Settings, <b>Family</b>. Each person has one colour everywhere. On hockey, rowing, volleyball and cycling events they wear that sport\'s clothes.', ['Open Family', 'settings', 'people'], 'P'],
      ['Set the drive time', 'Settings, <b>Places</b>. Type the minutes from home once and every event there uses it.', ['Open Places', 'settings', 'places'], 'P'],
      ['Be there earlier or later', 'Settings, <b>Arrive early</b> sets it for a sport. For one event: Edit, then Arrive early.', ['Open Arrive early', 'settings', 'sports'], 'P'],
      ['Add another phone', 'Settings, <b>Phones</b>, <b>Add a phone</b>. Pick whose phone it is and send them the code. It works once, for 48 hours.', ['Open Phones', 'settings', 'phones'], 'P'],
      ['Get in with your email', 'On the first page, type your email address and tap <b>Email me a code</b>. It works when the family knows the address: a parent adds it in Settings, <b>Phones</b>, <b>Get in by email</b>. A parent who gets the plan by email is already set. An address nobody added gets no email.', ['Open Phones', 'settings', 'phones'], 'P'],
      ['A lost or old phone', 'Settings, <b>Phones</b>, tap it, then <b>Remove</b>. It stops getting the schedule at once, and clears itself the next time it is online.', ['Open Phones', 'settings', 'phones'], 'P'],
      ['Make the text larger', 'Settings, <b>Look and text size</b>: Normal, Large or Largest.', ['Open Look', 'settings', 'look']]
    ]],
    ['cals', 'Calendars and leagues', [
      ['Bring in a team calendar', 'Settings, <b>Calendars</b>, <b>Add a calendar</b>. Paste the link from the team app (look for Subscribe, Sync or Export), check what it found, pick who it is for, and add it.', ['Open Calendars', 'settings', 'cals'], 'P'],
      ['Hockey Winnipeg and Winnipeg AA', 'Add a calendar, then pick the league, the division and the team. No link needed. For Hockey Winnipeg, both halves of the season come in once they are posted.', ['Open Calendars', 'settings', 'cals'], 'P'],
      ['How fresh is it?', 'Checked every 30 minutes. But Google and some team apps pass changes on hours late, so look at the team app itself on game day.', null, 'P'],
      ['Something changed', 'A new time, place or cancellation shows with the old one crossed out, on Today and This week, until you tap <b>Seen it</b>. The other parents still see it until they tap it too. Drivers, packing and notes stay with the game.', null, 'P'],
      ['I changed a time by hand', 'Yours stays. Open the event to see what the calendar says, and tap <b>Use the calendar\'s</b> to follow it again.', null, 'P'],
      ['Not updated since…', 'The link failed or came back empty. Nothing is changed or deleted. Open the calendar in Settings, tap <b>Check now</b>, or <b>Replace link</b> with a new one from the team app.', ['Open Calendars', 'settings', 'cals'], 'P'],
      ['No longer on the calendar', 'A game was missing two times in a row. It stays until you choose <b>Keep it</b> or <b>Delete it</b>.', null, 'P'],
      ['The same game twice', 'If two calendars have the same person at the same sport at the same time, it comes in once. If it is only close, the app asks <b>Is this the same game?</b>', null, 'P'],
      ['A rink came in under another name', 'Settings, <b>Places</b>, tap the new one, then <b>Same place as…</b>. It gets that place\'s drive time.', ['Open Places', 'settings', 'places'], 'P'],
      ['Are the links safe?', 'A calendar link is like a key: anyone who has it can see those events. It is locked away online, only its name and site show, and no phone can see it again. You can replace or delete it any time.', ['Open Calendars', 'settings', 'cals'], 'P']
    ]],
    ['alerts', 'Phone alerts', [
      ['Turn on alerts', 'Settings, <b>Phone alerts</b>, <b>Turn on alerts</b>, then Allow. Everyone does this on their own phone. On an iPhone the app must be on the Home Screen, with iOS 16.4 or newer.', ['Open Phone alerts', 'settings', 'alerts']],
      ['What do I get?', 'Time to leave, 15 minutes before unless you change it. Something that moved, was called off or taken off. A drive nobody has, at 7:00 pm the evening before and 2 hours before leaving. And when someone taps <b>On my way</b> or <b>Got them</b>. You can turn each one off.', ['Open Phone alerts', 'settings', 'alerts'], 'P'],
      ['What do I get?', 'Time to leave for your own events, when one of them moves, and when someone is on the way to get you. You can turn each one off.', ['Open Phone alerts', 'settings', 'alerts'], 'K'],
      ['No alert came', 'Open Settings, <b>Phone alerts</b> and tap <b>Send a test</b>. If nothing shows, look for Focus or Do Not Disturb on the phone, and in the phone\'s own Settings under Notifications. Alerts need signal, and can be a minute or two late.', ['Open Phone alerts', 'settings', 'alerts']],
      ['Who can read an alert?', 'It can show on a locked phone, with first names, times and places. Notes are never in it. To hide it, set Show Previews to When Unlocked in the phone\'s own notification settings.']
    ]],
    ['mail', 'Emails and my calendar', [
      ['Get the plan by email', 'Settings, <b>Emails and my calendar</b>, <b>Set up my emails</b>. Type your address, then the code we send you. Each parent does this on their own phone.', ['Open Emails', 'settings', 'mail'], 'P'],
      ['When do the emails come?', 'You pick: <b>Evening before</b> or <b>That morning</b>, and the time. It only comes when there is something on. The week ahead comes on Sundays at 7:00 pm. Each one can be up to 15 min late.', ['Open Emails', 'settings', 'mail'], 'P'],
      ['I picked morning. Why did a plan come the night before?', 'Someone leaves before your morning email, so that plan comes at 8:00 pm the evening before instead. You do not get it twice. Later changes are in the app.', null, 'P'],
      ['No email came', 'Look in spam first. Then tap <b>Send one now</b>. Days with nothing on get no email.', ['Open Emails', 'settings', 'mail'], 'P'],
      ['What is in an email?', 'First names, times, places, drivers, clashes and changes. Never notes or packing. Do not forward it: it says where the kids will be.', null, 'P'],
      ['See it in my phone\'s calendar', 'Settings, <b>Emails and my calendar</b>, <b>Make my link</b>, then <b>Add to iPhone Calendar</b>. The link is shown once. Calendars can be hours late, so on game day look in this app.', ['Open Emails', 'settings', 'mail'], 'P'],
      ['Someone else has my calendar link', 'Anyone with the link can see where the kids will be. Tap <b>Replace link</b> or <b>Cancel link</b> and the old one stops at once. A calendar that already copied the events may keep them for a while. Removing a phone does not stop its link, so do both.', ['Open Emails', 'settings', 'mail'], 'P']
    ]],
    ['face', 'Face ID and connecting again', [
      ['Connect without a code', 'Settings, <b>Face ID</b> (or Touch ID, Windows Hello, fingerprint), <b>Turn on for this device</b>. Next time, tap <b>Use Face ID</b> on the first page. Turn it on only on a device that is yours.', ['Open it', 'settings', 'face']],
      ['Does the app see my face?', 'No. Your device does the check and only tells the app it is you.', null],
      ['It is not there, or does not work', 'An iPhone needs iCloud Keychain or another password app switched on. A code from a parent always works.', null],
      ['A phone is lost', 'On another parent\'s phone: Settings, <b>Phones</b>, tap the lost phone, <b>Remove</b>. It stops getting the schedule, and Face ID set up or used on it stops working too. So do join codes nobody has used yet. If that person has a private calendar link, choose <b>Cancel it too</b>, and if they can get in by email, <b>Turn it off too</b>. Without a signal the phone keeps the last copy it had, so also lock or erase it with Apple\'s Find My.', ['Open Phones', 'settings', 'phones'], 'P']
    ]],
    ['private', 'Privacy and problems', [
      ['Who can see our schedule?', 'Only phones that joined with a code from a parent or a code sent to an email address the family knows, or came back with Face ID, a fingerprint or Windows Hello. There are no public pages. A parent can also make a private calendar link, and anyone who has that link can see the events. Parents see everything. A kid\'s phone gets only the events that include them.'],
      ['What is kept?', 'First names, colours, looks, places, events, notes, drivers and packing. They are kept online and on each connected phone. A parent\'s email address is kept online only, and emails go out through a mail service called Resend. No photos, no ads, no tracking.'],
      ['Backup', 'Settings, <b>Backup</b> saves a file with everything in it except calendar links and email addresses, and can put it back.', ['Open Backup', 'settings', 'backup'], 'P'],
      ['Something is wrong', 'Settings, App, <b>Report a problem</b>. Say what happened and what you expected.', ['Open App', 'settings', 'app']]
    ]]
  ];
  const TAB = { today: 'start', week: 'events', drives: 'drives', settings: 'family' }, H = { from: 'settings', open: null, q: '' };
  const mine = q => !q[3] || q[3] === (A().parent() ? 'P' : 'K');
  function html() {
    return '<button class="btn" id="hpBack" style="margin-bottom:12px">‹ Back</button><div class="card"><h2>Help and FAQ</h2><input class="field" id="hpQ" type="search" placeholder="Search the answers" aria-label="Search the answers" autocomplete="off" value="' + U.esc(H.q) + '"><p class="dim" id="hpNone" role="status" hidden>No answers match. Try another word, or Report a problem in Settings.</p></div>' +
      S.filter(s => s[2].some(mine)).map(s => '<details class="card hsec" data-s="' + s[0] + '"' + (H.open === s[0] ? ' open' : '') + '><summary><h2>' + s[1] + '</h2></summary>' + s[2].filter(mine).map(q => '<details class="hq"><summary>' + q[0] + '</summary><div class="ha">' + q[1] + (q[2] ? '<p><button class="btn" data-go="' + q[2][1] + '" data-part="' + q[2][2] + '">' + q[2][0] + ' ›</button></p>' : '') + '</div></details>').join('') + '</details>').join('');
  }
  function filter() {
    const w = H.q.trim().toLowerCase().split(/\s+/).filter(Boolean); let any = 0;
    $$('.hsec').forEach(sec => { let n = 0; $$('.hq', sec).forEach(d => { const hit = w.every(x => d.textContent.toLowerCase().includes(x)); d.hidden = !hit; if (hit) n++; d.open = !!w.length && hit; }); sec.hidden = !n; sec.open = w.length ? n > 0 : sec.dataset.s === H.open; any += n; });
    $('#hpNone').hidden = !!any;
  }
  function mount() { $('#hpBack').onclick = () => A().go(H.from); const q = $('#hpQ'); q.oninput = () => { H.q = q.value; filter(); }; $$('[data-go]').forEach(b => { b.onclick = () => (b.dataset.part === 'setup' ? WG.start.again() : A().go(b.dataset.go, b.dataset.part)); }); }
  WG.help = { html, mount, open(from) { H.from = from; H.q = ''; H.open = TAB[from] || null; A().go('help'); }, sections: () => S };
})();
