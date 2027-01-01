'use strict';
// Every text that the window shows has its Greek text.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const EL = require('../src/renderer/lang_el'), PATCHES = require('../src/renderer/patches_el'), CATALOG = require('../data/catalog.json'), D = require('../data/builder-changes.json');
const low = new Map(Object.entries(EL.text).map(([k, v]) => [k.toLowerCase(), v]));
function tr(s) {
  const t = low.get(s.toLowerCase()); if (t !== undefined) return t;
  for (const [re, to] of EL.patterns) { const m = re.exec(s); if (m) return typeof to === 'function' ? to(...m.slice(1).map(x => x === undefined ? '' : x), tr) : to.replace(/\$(\d)/g, (_, n) => m[n] ?? ''); }
  const l = s.split(/(?<=[.!?]) (?=[A-Z0-9])/).map(x => (x === s ? null : tr(x)));
  return l.length > 1 && l.every(x => x !== null) ? l.join(' ') : null;
}
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const greek = (list) => { assert.deepEqual([...new Set(list)].filter(s => tr(s) === null), []); for (const s of list) assert.ok(!/undefined|\$\d/.test(tr(s)), tr(s)); };

test('labels and tips of the window', () => {
  const html = read('src/renderer/index.html').replace(/<(script|style|title)[\s\S]*?<\/\1>/g, '').replace(/<span class="pick notr"[\s\S]*?<\/span>/, '').replace(/&amp;/g, '&');
  greek([...html.matchAll(/>([^<>]+)</g)].map(m => m[1].trim()).concat([...html.matchAll(/ (?:title|placeholder)="([^"]+)"/g)].map(m => m[1])).filter(s => /[a-z]/i.test(s)));
});
test('menu bar and the windows that choose a file', () => {
  const main = read('main.js'), l = [...main.matchAll(/\bT\('((?:[^'\\]|\\.)+)'\)/g)].map(m => m[1].replace(/\\'/g, "'"));
  assert.ok(l.length > 25); assert.deepEqual(l.filter(s => EL.text[s] === undefined), []);
});
test('How To Use, groups and states', () => {
  const app = read('src/renderer/app.js'), part = (a, b) => app.slice(app.indexOf(a), app.indexOf(b, app.indexOf(a)));
  const texts = (s) => [...s.matchAll(/'((?:[^'\\]|\\.)+)'|"([^"]+)"/g)].map(m => (m[1] || m[2]).replace(/\\'/g, "'"));
  const guide = texts(part('const GUIDE = [', '\n];')), groups = texts(part('const GROUPS = [', '\n')), help = [...part('const GROUP_HELP = {', '\n};').matchAll(/: '((?:[^'\\]|\\.)+)'/g)].map(m => m[1]);
  assert.ok(guide.length >= 12 && groups.length === 12 && help.length === 5);
  greek([...guide, ...groups, ...help, ...[...part('const STATE = {', '\n};').matchAll(/', '([^']+)'\]/g)].map(m => m[1])]);
});
test('every patch has a Greek description, and its note and source too', () => {
  for (const p of CATALOG) if (!p.hidden) { assert.match(PATCHES[p.id] || '', /[α-ω]{3}/, p.id); assert.ok(!PATCHES[p.id].includes('—'), p.id); }
  assert.deepEqual(Object.keys(PATCHES).filter(id => !CATALOG.some(p => p.id === id)), []);
  greek(CATALOG.map(p => p.note).filter(Boolean)); greek(CATALOG.filter(p => p.note).map(p => 'Note: ' + p.name + ': ' + p.note));
  for (const p of CATALOG) if (p.note) assert.match(tr('Note: ' + p.name + ': ' + p.note), /[α-ω]{3}[\s\S]*: .*[α-ω]{3}/i);
  greek([...new Set(CATALOG.map(p => p.source))].filter(s => /^(Forum|Exe|Rust)/.test(s)));
});
test('names of the changes of CM Database Builder', () => {
  const l = [];
  for (const [p, s] of Object.entries(D.sizes)) l.push('League sizes of ' + s.season + ': ' + p + ' (CM Database Builder)', p + ', ' + s.season);
  for (const p of Object.keys(D.promotion)) { l.push('Promotion and relegation: ' + p + ' (CM Database Builder)', p); assert.match(tr(p), /[Α-Ω]/, p); }
  for (const c of D.cups) l.push('Cup: ' + c.name + ', number of clubs, rounds, prize money, draw (CM Database Builder)', c.name + ': rounds, draw');
  for (const p of Object.keys(D.places)) l.push('Nation swap: Yugoslavia in the place of ' + p + ' (CM Database Builder or Database Tool)', 'Nation swap: continental cups of ' + p + ' (CM Database Builder or Database Tool)');
  for (const s of D.seasons) for (const k of Object.keys(s.points)) l.push('Time Machine 1980-81: two points for a win' + (k === 'points' ? '' : ', ' + k) + ' (CM Database Builder)');
  for (const p of D.points) l.push('Two points for a win: ' + p.name + ' (CM Database Builder)', 'Three points for a win: ' + p.name + ' (CM Database Builder)', p.name + ', two points', p.name + ', three points');
  l.push('Points For A Win', 'League Sizes', 'League sizes of the user: Greece 20, 18 (CM Database Builder)', 'Names Of The Competitions By Year (CM Database Builder)', 'South American Cups Of The Time (CM Database Builder)', "European Cups Of The Time, With The Cup Winners' Cup (CM Database Builder)", 'No Empty Years In The History Of These Cups (CM Database Builder)');
  for (const p of ['England', 'Italy', 'Germany', 'Spain', 'France', 'Holland', 'Belgium', 'Turkey', 'Russia', 'Croatia', 'Scotland', 'Northern Ireland', 'Sweden', 'Denmark', 'Japan', 'Greece', 'Portugal']) { l.push(p + ' 24, 22'); assert.match(tr(p), /[Α-Ω]/, p); }
  for (const s of D.seasons) for (const k of Object.keys(s.leagues)) l.push('Time Machine ' + s.year + '-' + String(s.year + 1).slice(2) + ': ' + k + ' (CM Database Builder)', k);
  const cure = ' CM Start Year 2.9 or newer puts it right: open this exe there, apply the same start year again and start a new game.';
  l.push('The game starts in 1970, but it still leaves out every season before 1980: no league match is played in them.' + cure, 'The game starts in 1990, but its first World Cup qualifiers are still those of 2004: there are none before.' + cure);
  greek(l);
});
test('questions and errors', () => greek(['Put in X?', 'Take out X, Y?', 'Undo "Put in X"?', 'Put in X (took out Y)', 'Took out X', 'X clashes with Y', 'X is not put in', 'X is not taken out', 'Take Y out and put X in?', 'It also needs: A, B (they are put in too).', 'About 1541 bytes change. All old bytes were checked: they are what the patch expects.',
  'X is not written: a change of this database is there. Cup: English FA Cup, rounds (CM Database Builder). Change it in the tool that made it.', 'X is not taken out: a change of this database is there. Promotion and relegation: Japan (CM Database Builder). Change it in the tool that made it.',
  'X is not written: other code is where it writes (0x10 holds 01, the patch expects 02; 0x11 holds 03, the patch expects 04). The old bytes do not match.', 'X is not taken out: 0x10 holds 01, not the patch byte 02 (changed after the patch).',
  'Code at 0x401000 jumps to 0xde8000, where there is nothing (a patch is missing a part): the game crashes when it gets there.', 'Changes 1 byte in 1 place.', 'Changes 2,929 bytes in 461 places (file A.patch).', 'In this exe: 1 of 3 bytes are the patch\'s, 1 are original, 1 are something else.',
  'Windows did not allow writing cm0102.exe. Close the game if it is running, and check that the folder is not read-only (a game in Program Files may need this tool to be run as administrator).']));
test('Check And Fix: titles, ways and notes', () => {
  const src = read('src/core/solve.js'), app = read('src/renderer/app.js'), l = [...src.matchAll(/(?:label|text): '((?:[^'\\]|\\.)+)'/g)].map(m => m[1].replace(/\\'/g, "'")).filter(s => !s.endsWith(': '));
  assert.ok(l.length > 14); greek([...l, ...[...app.slice(app.indexOf('const LEVEL'), app.indexOf('async function loadFix')).matchAll(/', '([^']+)'\]/g)].map(m => m[1]),
    '3 of 4 findings are put right in one go with the ways that are marked.', 'X is only partly in the exe', '2 of 3 bytes are there.', 'The missing bytes of the patch are written. It also needs: Y.', 'X stands without a patch that it needs', 'Missing: Y.', 'These go in: X, Y.', 'X does not suit this start year', 'The start year 1965 is not whole',
    'A fixed date of the transfer lists is still 1997: a game like this can stop with "transfer_manager..cpp 10691". The game leaves out every season before 1980: no league match is played in them.', 'The first World Cup qualifiers are still those of 2004.', 'Code that jumps into nothing', 'Some of the usual patches are not in', 'CM0102Patcher ticks these by itself for an exe that it has not changed yet.', 'Put in: X.', 'Taken out: X.', 'Not possible: X.', 'The numbers of the start year are whole.',
    'Everything goes in as one change: Edit > Undo takes all of it back.', 'What is left needs you.', 'What is left does no harm.', 'Everything is in order.']);
});
