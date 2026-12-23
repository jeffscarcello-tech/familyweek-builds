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
      ['Does it work with no signal?', 'Yes. You see the last copy, and changes you make wait on the phone. They send by themselves when the signal is back.']
    ]],
    ['events', 'Events', [
      ['Add an event', 'Tap <b>Add</b>, then who, what, the day, the time and the place. Tap <b>Add event</b>. Known places need no typing.', null, 'P'],
      ['An event that repeats', 'In Add, tap <b>Repeat, end time, note</b>, then Repeats every week: <b>Yes</b>. Pick the days, and a last date if there is one.', null, 'P'],
      ['Change one date or all of them', 'Tap the event, then <b>Edit</b>. For a repeating event you are asked: only that date, that one and all later, or all of them. Notes, drivers and packing stay with their date, even when the day or time moves.', null, 'P'],
      ['The time is not known yet', 'Pick <b>TBD</b> under Starts. The event shows at the top of its day until you set a time.', null, 'P'],
      ['Tournaments', 'Pick <b>All day</b> and set the first and last day. It shows on each day. Add each game as its own event when you know the times.', null, 'P'],
      ['Call it off or delete?', '<b>Call it off</b> keeps the event on the list, crossed out, so everyone sees it. <b>Delete</b> takes it away on every phone.', null, 'P'],
      ['I want to change something', 'Ask a parent. Kids\' phones show the schedule and who is driving. The only thing you can change is your own packing.', null, 'K']
    ]],
    ['drives', 'Drivers and packing', [
      ['Say who is driving', 'Tap <b>I\'ll drive</b> under the event on Today or in <b>Drives</b>. <b>Someone else</b> picks another person or a ride with another family. When you add an event you can pick <b>Who is driving</b> right there.', ['Open Drives', 'drives', ''], 'P'],
      ['One way only', 'Tap the event. <b>Drop-off only</b> means the driver does not stay, and the way home still needs someone. <b>Someone else drives home</b> picks that person.', null, 'P'],
      ['The same driver every week', 'Pick the driver for one date, then tap <b>Same every Tuesday</b>. Dates you set one by one stay as they are.', null, 'P'],
      ['What is a clash?', 'One driver needed in two places, or one person at two events at once. Drives shows it with ideas: a free driver, a swap, or a ride. Nothing changes until you tap one.', null, 'P'],
      ['There is no end time. How long is it?', 'For clashes, hockey counts as 75 min, rowing 90 min, volleyball 2 hours, cycling 90 min and anything else 1 hour. Those times say “about”. Set an end time to be exact.', null, 'P'],
      ['Someone took my drive', 'Today tells you, and who has it now. If two people take the same drive, the last one to tap has it.', null, 'P'],
      ['Who can drive?', 'Parents, unless you change it. Settings, <b>Family</b>, tap a person, then <b>Can drive the others</b>. A driver who is going to the event anyway is picked by itself.', ['Open Family', 'settings', 'people'], 'P'],
      ['Packing lists', 'Tap an event, then <b>Packing</b>, and tick things off. Add extras for that one event there. Each sport\'s list is in Settings, <b>Packing lists</b>.', ['Open Packing lists', 'settings', 'packs'], 'P'],
      ['Tick off my packing', 'Tap your event, then <b>Packing</b>. Tap each thing when it is in the bag. Your parents can see how far you are.', null, 'K']
    ]],
    ['family', 'Family, places and phones', [
      ['Add a person or change a look', 'Settings, <b>Family</b>. Each person has one colour everywhere. On hockey, rowing, volleyball and cycling events they wear that sport\'s clothes.', ['Open Family', 'settings', 'people'], 'P'],
      ['Set the drive time', 'Settings, <b>Places</b>. Type the minutes from home once and every event there uses it.', ['Open Places', 'settings', 'places'], 'P'],
      ['Be there earlier or later', 'Settings, <b>Arrive early</b> sets it for a sport. For one event: Edit, then Arrive early.', ['Open Arrive early', 'settings', 'sports'], 'P'],
      ['Add another phone', 'Settings, <b>Phones</b>, <b>Add a phone</b>. Pick whose phone it is and send them the code. It works once, for 48 hours.', ['Open Phones', 'settings', 'phones'], 'P'],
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
    ['private', 'Privacy and problems', [
      ['Who can see our schedule?', 'Only phones that joined with a code from a parent. There are no public pages. Parents see everything. A kid\'s phone gets only the events that include them.'],
      ['What is kept?', 'First names, colours, looks, places, events, notes, drivers and packing. They are kept online and on each connected phone. No photos, no ads, no tracking.'],
      ['Backup', 'Settings, <b>Backup</b> saves a file with everything in it except calendar links, and can put it back.', ['Open Backup', 'settings', 'backup'], 'P'],
      ['Something is wrong', 'Settings, App, <b>Report a problem</b>. Say what happened and what you expected.', ['Open App', 'settings', 'app']]
    ]]
  ];
  const TAB = { today: 'start', week: 'events', drives: 'drives', settings: 'family' }, H = { from: 'settings', open: null, q: '' };
  const mine = q => !q[3] || q[3] === (A().parent() ? 'P' : 'K');
  function html() {
    return '<button class="btn" id="hpBack" style="margin-bottom:12px">‹ Back</button><div class="card"><h2>Help and FAQ</h2><input class="field" id="hpQ" type="search" placeholder="Search the answers" aria-label="Search the answers" autocomplete="off" value="' + U.esc(H.q) + '"><p class="dim" id="hpNone" role="status" hidden>No answers match. Try another word, or Report a problem in Settings.</p></div>' +
      S.map(s => '<details class="card hsec" data-s="' + s[0] + '"' + (H.open === s[0] ? ' open' : '') + '><summary><h2>' + s[1] + '</h2></summary>' + s[2].filter(mine).map(q => '<details class="hq"><summary>' + q[0] + '</summary><div class="ha">' + q[1] + (q[2] ? '<p><button class="btn" data-go="' + q[2][1] + '" data-part="' + q[2][2] + '">' + q[2][0] + ' ›</button></p>' : '') + '</div></details>').join('') + '</details>').join('');
  }
  function filter() {
    const w = H.q.trim().toLowerCase().split(/\s+/).filter(Boolean); let any = 0;
    $$('.hsec').forEach(sec => { let n = 0; $$('.hq', sec).forEach(d => { const hit = w.every(x => d.textContent.toLowerCase().includes(x)); d.hidden = !hit; if (hit) n++; d.open = !!w.length && hit; }); sec.hidden = !n; sec.open = w.length ? n > 0 : sec.dataset.s === H.open; any += n; });
    $('#hpNone').hidden = !!any;
  }
  function mount() { $('#hpBack').onclick = () => A().go(H.from); const q = $('#hpQ'); q.oninput = () => { H.q = q.value; filter(); }; $$('[data-go]').forEach(b => { b.onclick = () => A().go(b.dataset.go, b.dataset.part); }); }
  WG.help = { html, mount, open(from) { H.from = from; H.q = ''; H.open = TAB[from] || null; A().go('help'); }, sections: () => S };
})();
