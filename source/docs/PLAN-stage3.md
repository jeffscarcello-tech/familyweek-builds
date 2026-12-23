# Stage 3: calendars, leagues, change alerts

Approved in BUILD-BRIEF.md. How it was built:

- **Server** (`workers/loader.js`, `l4`): tables `src` (one calendar: locked link, site, settings, last good check, trouble) and `srcev` (the calendar's own ID for an event -> our event, and how many readings it was missing). Links are locked with AES-GCM, key from `LINK_KEY`. No answer, record or log has a link in it.
- **Records only the server writes:** `c_<calendar>` (name, site, status) and `f_<event>` (what the calendar says, and the last changes). Parents answer in `z_<event>` (seen up to, keep, two games). Kids' phones get none of the three.
- **An event follows its calendar only while the two agree.** The server writes 1 millisecond after the value it replaces, so any change made on a phone wins, even one made earlier with no signal. Drivers, ticks and notes are never written by the server.
- **Same event:** the calendar's own ID. For repeats: the ID, the week, and its place in that week. New ID but same day, time and title: same event, silently. Same person, sport and minute on another calendar or typed in: same event, silently. Close but not sure: "Is this the same game?".
- **Missing:** two good readings in a row, then "No longer on the calendar". Never deleted.
- **A failed or empty reading changes nothing.**
- **League pages:** Hockey Winnipeg A male and female (both halves of the season, each on its own page; the female page loads its rows from a second address) and Winnipeg AA. Hockey Winnipeg has no game numbers: a game is its half, division, home, visitor and count. Times without AM are afternoon or evening. Rows dated 1899 have no date yet.
- **Timer:** `7,37 * * * *` on the site Worker.
