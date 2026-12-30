'use strict';
// The problems of an exe with every way out of them, one marked as recommended, and the button that does all the recommended ones in one go.
// Pure functions on Uint8Array: the caller writes the exe once, so one Undo takes everything back.
const cat = require('./catalog');
const known = require('./known');
const sy = require('../cm0102-core/exe/core/startyear');
const check = require('../cm0102-core/exe/core/check');

// what CM0102Patcher ticks by itself for an exe that it never changed (the same set as in CM Start Year)
const USUAL = ['colouredattributes', 'disableunprotectedcontracts', 'disablesplashscreen', 'disablecdremove', 'sevensubs', 'regenfixes', 'idlesensitivity',
  'allowclosewindow', 'showstarplayers', 'jobsabroadboost', 'remove3playerlimit', 'portable', 'positionintacticsview'].map(id => 'cp:' + id);
const LOAD_ALL = 'pf:Load All Competitions';
const nameOf = (id) => cat.byId.get(id).name;
const names = (ids) => ids.map(nameOf).join(', ');
const LEAVE = { id: 'leave', label: 'Leave It', text: 'Nothing is written.' };
/** Make Executable Portable writes the size of a section, which a patch that makes the exe bigger writes again: it is in all the same */
const isOn = (buf, id) => { const s = cat.stateOf(buf, cat.byId.get(id)); return s.state === 'on' || (id === 'cp:portable' && s.nw / s.total > 0.99); };

/** a patch with everything that it needs, in the order in which they go in */
function closure(buf, id, out = []) {
  if (out.includes(id) || isOn(buf, id)) return out;
  for (const q of cat.relations.needs(id)) closure(buf, q, out);
  if (!out.includes(id)) out.push(id);
  return out;
}
/** puts patches in, one after the other; one that cannot go in is left out and told. Those that make the exe bigger come last: they change its header */
function putIn(buf, ids) {
  const put = [], left = [], was = cat.CATALOG.filter(p => isOn(buf, p.id)).map(p => p.id);
  for (const id of [...ids].sort((a, b) => Number(!!cat.byId.get(a).needsExpanded) - Number(!!cat.byId.get(b).needsExpanded))) {
    if (isOn(buf, id)) continue;
    const l = closure(buf, id), r = cat.planApply(buf, l);
    if (r.ok) { buf = r.buf; put.push(...l.filter(x => !put.includes(x))); } else left.push(nameOf(id));
  }
  // a patch goes over the bytes of one that is built on it: that one is written again
  for (const id of was) if (!isOn(buf, id)) { const r = cat.planApply(buf, [id]); if (r.ok) buf = r.buf; }
  return { buf, put, left };
}
/** takes patches out, with those that need them */
function takeOut(buf, ids) {
  const all = new Set(ids);
  for (let n = 0; n !== all.size;) { n = all.size; for (const id of [...all]) for (const q of cat.relations.neededBy(id)) if (isOn(buf, q)) all.add(q); }
  const r = cat.planRemove(buf, [...all]);
  return { ok: r.ok, buf: r.buf, ids: [...all], errors: r.errors };
}
/** how many bytes of a patch are in the exe that nothing else explains */
function ownBytes(buf, p, labels) {
  let n = 0;
  for (const r of p.runs) for (let i = 0; i < r.nw.length; i++) if (r.old[i] !== r.nw[i] && r.o + i < buf.length && buf[r.o + i] === r.nw[i] && labels.get(r.o + i) === p.name) n++;
  return n;
}

/** The exe of a database maker (CM 65-66, Saturn ...): thousands of bytes of the game's code that no patch explains. Its code has its own ways, so nothing is recommended there */
function foreign(buf, orig, labels, states) {
  if (!orig) return Object.values(states).filter(s => s.state === 'changed' || s.state === 'partial-other').length > 2;
  let n = 0;
  for (let i = 0x1000; i < 0x567000; i++) if (buf[i] !== orig[i] && !labels.has(i)) n++;
  return n > 2000;
}

/** [{ id, level: stop | warn | tip, title, info, options: [{ id, label, text }], recommended }]. orig: the original exe, or null */
function problems(buf, orig, ctx = {}) {
  const out = [], { labels, states } = known.explain(buf), year = sy.currentYear(buf), other = foreign(buf, orig, labels, states);
  const add = (id, level, title, info, options, recommended) => out.push({ id, level, title, info, options: level === 'stop' ? options : [...options, LEAVE], recommended });
  const hand = { id: 'hand', label: 'Change It Yourself', text: 'Take out the patch that you put in last, or restore the backup on the page History.' };

  // patches that are only half there, or stand without the one that they need. A patch under another one that is built on it is whole
  const under = (id) => cat.relations.neededBy(id).some(q => states[q].state === 'on' || states[q].state === 'partial');
  if (!other) for (const p of cat.CATALOG) {
    const st = states[p.id].state;
    if (st === 'partial' && !under(p.id) && ownBytes(buf, p, labels)) {
      const l = closure(buf, p.id), can = cat.planApply(buf, l).ok, off = takeOut(buf, [p.id]).ok, options = [];
      if (can) options.push({ id: 'complete', label: 'Put In The Rest', text: 'The missing bytes of the patch are written.' + (l.length > 1 ? ' It also needs: ' + names(l.filter(x => x !== p.id)) + '.' : '') });
      if (off) options.push({ id: 'remove', label: 'Take It Out', text: 'The original code comes back.' });
      if (!options.length) options.push(hand);
      add('partial:' + p.id, 'warn', p.name + ' is only partly in the exe', states[p.id].nw + ' of ' + states[p.id].total + ' bytes are there.', options, options[0].id === 'hand' ? 'leave' : options[0].id);
    } else if (st === 'on') {
      const miss = cat.relations.needs(p.id).filter(q => !isOn(buf, q) && !(states[q].state === 'partial' && states[q].nw > states[q].total / 2)); if (!miss.length) continue;
      const r = putIn(buf, miss), options = [];
      if (!r.left.length) options.push({ id: 'need', label: 'Put In What It Needs', text: 'These go in: ' + names(r.put) + '.' });
      if (takeOut(buf, [p.id]).ok) options.push({ id: 'remove', label: 'Take It Out', text: 'The original code comes back.' });
      if (!options.length) options.push(hand);
      add('needs:' + p.id, 'warn', p.name + ' stands without a patch that it needs', 'Missing: ' + names(miss) + '.', options, options[0].id === 'hand' ? 'leave' : options[0].id);
    }
  }
  // code that jumps into nothing
  for (const x of check.checkExe(buf, { year })) {
    if (x.kind !== 'hook') {
      const can = cat.byId.has(LOAD_ALL) && takeOut(buf, [LOAD_ALL]).ok;
      add('rule:' + x.id, 'warn', x.label + ' does not suit this start year', check.describe(x), can ? [{ id: 'remove', label: 'Take It Out', text: 'The original code comes back.' }] : [hand], can ? 'remove' : 'leave'); continue;
    }
    // the patch that the jump belongs to is in the list above when it is known: then its ways end this too
    const owner = labels.get(x.at + 1), mine = out.find(p => p.id === 'partial:' + (cat.CATALOG.find(c => c.name === owner) || {}).id);
    if (mine) { mine.level = 'stop'; mine.options = mine.options.filter(o => o.id !== 'leave'); mine.info += ' ' + check.describe(x); if (mine.recommended === 'leave') mine.recommended = 'hand'; } else add('hook:' + x.at, 'stop', 'Code that jumps into nothing', check.describe(x), [hand], 'hand');
  }
  // an old start year whose other numbers are still those of the original. The exe of a database maker has its own ways for that: known.seasonsNote and longAgo look for the original numbers only
  const back = !sy.longAgoRight(buf) && sy.longAgo(buf).every(y => y === 1997), seasons = orig ? known.seasonsNote(buf, orig) : '';
  if (!other && (back || seasons)) add('oldyear', 'warn', 'The start year ' + year + ' is not whole',
    [back && 'A fixed date of the transfer lists is still 1997: a game like this can stop with "transfer_manager..cpp 10691".', seasons && (seasonsStill1980(buf, year) ? 'The game leaves out every season before 1980: no league match is played in them.' : 'The first World Cup qualifiers are still those of 2004.')].filter(Boolean).join(' '),
    [{ id: 'repair', label: 'Repair', text: 'The missing numbers are written, the same as CM Start Year writes. Start a new game after it.' }], 'repair');
  // the usual patches
  if (!other && !ctx.bosman) {
    const miss = USUAL.filter(id => cat.byId.has(id) && !isOn(buf, id)), r = miss.length ? putIn(buf, miss) : null;
    if (r && r.put.length) add('usual', 'tip', 'Some of the usual patches are not in', 'CM0102Patcher ticks these by itself for an exe that it has not changed yet.',
      [{ id: 'put', label: 'Put Them In', text: 'These go in: ' + names(r.put) + '.' }], miss.length > USUAL.length / 2 ? 'put' : 'leave');
  }
  return out;
}
const seasonsStill1980 = (buf, year) => sy.seasonSites(year).some(([o, y]) => o === sy.FIXTURES_FROM && (buf[o] | (buf[o + 1] << 8)) !== y);

/** does the chosen ways: picks { problem id: way }. { buf, notes, ids } */
function solve(buf, orig, picks, ctx = {}) {
  const first = buf, notes = [], ids = new Set(), say = (t) => { if (!notes.includes(t)) notes.push(t); };
  const did = (word, l) => { if (l.length) { say(word + ': ' + names(l) + '.'); l.forEach(i => ids.add(i)); } };
  const list = problems(buf, orig, ctx), of = (way) => list.filter(p => picks[p.id] === way && p.options.some(o => o.id === way)).map(p => p.id.slice(p.id.indexOf(':') + 1)).map(id => (id === 'loadallcomps' ? LOAD_ALL : id));
  for (const id of of('remove')) { if (cat.stateOf(buf, cat.byId.get(id)).nw === 0) continue; const r = takeOut(buf, [id]); if (r.ok) { buf = r.buf; did('Taken out', r.ids); } else say(nameOf(id) + ' is not taken out.'); }
  for (const id of of('complete')) { const r = putIn(buf, [id]); buf = r.buf; did('Put in', r.put); if (r.left.length) say('Not possible: ' + r.left.join(', ') + '.'); }
  for (const id of of('need')) { const r = putIn(buf, cat.relations.needs(id)); buf = r.buf; did('Put in', r.put); if (r.left.length) say('Not possible: ' + r.left.join(', ') + '.'); }
  if (of('repair').length) { buf = Uint8Array.from(buf); sy.writeOldYears(buf, sy.currentYear(buf)); say('The numbers of the start year are whole.'); }
  if (of('put').length) { const r = putIn(buf, USUAL.filter(id => cat.byId.has(id))); buf = r.buf; did('Put in', r.put); }
  // never an exe with a new jump into nothing
  const bad = check.newProblems(first, buf, { year: sy.currentYear(first) }).filter(p => p.level === 'stop'); if (bad.length) throw new Error('These changes would leave code that crashes the game, so nothing was written.');
  return { buf, notes, ids: [...ids] };
}
module.exports = { problems, solve, USUAL, isOn };
