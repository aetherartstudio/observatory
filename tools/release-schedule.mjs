// Writes release-schedule.json: how many dated entries arrive on each story day.
// The account service reads it (from the published site) to know how many new entries have
// reached a visitor since their last visit, and in which places, for the reminder mails. It holds numbers only:
// no text, no wave, no uid. RUN IT AFTER EVERY CHANGE TO js/data.js OR TO THE WAVE DAYS:
//   node tools/release-schedule.mjs
// The entries counted are the ones the strip counts (stripSources in js/waves.js):
// terminal lines, map dots (world and Shilin), journal pages, pinboard items, tapes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const waves = fs.readFileSync(path.join(root, 'js/waves.js'), 'utf8');
const gates = new Function('return ' + /const TIME_GATES = (\{[^}]*\})/.exec(waves)[1])();
const data = fs.readFileSync(path.join(root, 'js/data.js'), 'utf8');
const names = ['SIGHTINGS', 'MAP_SIGHTINGS', 'SHILIN_DOTS', 'JOURNAL_PAGES', 'PINBOARD_ITEMS', 'CASSETTE_TAPES'];
const lists = new Function(data + '\nreturn [' + names.map(n => `typeof ${n} !== 'undefined' ? ${n} : []`).join(',') + '];')();
// where an entry shows: the reminder mail names only the places that received something
const places = ['terminal', 'map', 'map', 'notebook', 'pinboard', 'tapes'];
const days = {}, where = {};
let total = 0;
lists.forEach((list, i) => list.forEach(it => {
  const d = (gates[it.wave] || 0) + (it.releaseDay || 0);
  days[d] = (days[d] || 0) + 1; total++;
  where[d] = where[d] || {};
  where[d][places[i]] = (where[d][places[i]] || 0) + 1;
}));
const last = Math.max(...Object.keys(days).map(Number));
const out = { note: 'Entries arriving per story day, and in which place; made by tools/release-schedule.mjs', last, total, days, where };
fs.writeFileSync(path.join(root, 'release-schedule.json'), JSON.stringify(out) + '\n');
console.log('release-schedule.json:', total, 'entries, last drop on story day', last);
console.log(Object.keys(days).map(Number).sort((a, b) => a - b).map(d => d + ':' + days[d]).join('  '));
