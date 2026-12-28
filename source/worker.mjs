// Puts the site Worker together: workers/loader.js with the app's own schedule code and the email writer inside, so an email or a
// calendar link can never disagree with the screens. Used by build.mjs and the tests.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), read = f => fs.readFileSync(path.join(here, f), 'utf8'), MARK = '/*__SHARED__*/';
export function workerCode() { const l = read('workers/loader.js'); if (l.split(MARK).length !== 2) throw new Error('no place for the shared code'); return l.replace(MARK, () => ['js/util.js', 'js/time.js', 'js/model.js', 'js/duty.js', 'js/chg.js', 'workers/write.js', 'workers/alert.js'].map(read).join('\n')); }
