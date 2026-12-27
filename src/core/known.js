'use strict';
// Which bytes of an exe are explained by something known, and by what: a patch of the catalog, or one of
// the settings that CM0102Patcher and CM Start Year write (start year, season texts, date-shift code,
// speed, currency, resolution, NO-CD, the added section), or a change that CM Database Builder and CM Database
// Tool make for a database (builder.js). Returns Map(offset -> label).
const sy = require('../cm0102-core/exe/core/startyear');
const pt = require('../cm0102-core/exe/core/patcher');
const cat = require('./catalog');
const builder = require('./builder');
const P = pt.P;

function settings(buf) {
  const out = new Map();
  const label = (o, v, text) => { if (o < buf.length && buf[o] === v && !out.has(o)) out.set(o, text); };
  const list = (l, text) => { for (const [o, h] of l) pt.hexBytes(h).forEach((v, i) => label(o + i, v, text)); };
  const keep = (o, n, text) => { for (let i = 0; i < n; i++) if (o + i < buf.length && !out.has(o + i)) out.set(o + i, text); };

  const year = sy.currentYear(buf);
  if (year !== sy.BASE_YEAR && year >= sy.MIN_YEAR && year <= sy.MAX_YEAR) {
    const rec = new Map();
    sy.writeYear(Uint8Array.from(buf), year, rec);
    sy.writeOldYears(Uint8Array.from(buf), year, rec);
    for (const [o, v] of rec) label(o, v, 'Start year ' + year);
  }
  const t = sy.titles(buf);
  if (/^\d\d\/\d\d$/.test(t.short)) keep(sy.TITLE_SHORT, 6, 'Season text in the window title');
  if (/^\d{4}\/\d\d$/.test(t.long)) keep(sy.TITLE_LONG, 8, 'Season text on the main menu');
  if (sy.hasDateShift(buf).any) {
    const text = 'Date-shift code (CM0102Patcher "change start year")';
    list(sy.PATCHES.datecalcpatch, text); list(sy.PATCHES.datecalcpatchjumps, text); list(sy.PATCHES.comphistory_datecalcpatch, text);
    if (sy.nationStepCode(buf) !== 'other') keep(sy.NATION_STEP_AT, 9, text);
  }
  if (pt.currencyApplied(buf)) {
    list([[0x566a00, 'ff74240468146a96005589e583e4f8e9e28dadffdd05c1969100dc0db89cad00dd1db89cad0083c404c3'], [0x3f7f0, 'e90b72520090']], 'Currency inflation code');
    keep(pt.CURRENCY_AT, 8, 'Currency inflation number');
  }
  const res = pt.getResolution(buf);
  if ((res.width !== 800 || res.height !== 600) && pt.matches(buf, P.to1280x800)) {
    const text = 'Screen resolution ' + res.width + 'x' + res.height;
    list(P.to1280x800, text); list(P.tapanispacemaker, text);
    for (const o of pt.RES.sites) keep(o, 1, text);
  }
  keep(0x5472cd, 5, 'Game speed');
  for (const o of pt.findAll(buf, pt.NOCD_DONE)) { keep(o, 2, 'NO-CD'); keep(o + 19, 3, 'NO-CD'); }
  if (pt.isExpanded(buf)) list(P.addextraspaceheader, 'The 2 MB added section (exe header)');
  for (const c of builder.find(buf)) for (const [o, b] of c.runs) b.forEach((v, i) => label(o + i, v, c.label));
  return out;
}

// The database names that CM Start Year ("Fix names") writes: a text area in .data (signature
// "CM Start Year names 1") and/or a block in the added section (signature "... names 2"), and the pointers
// in the game's code that point into them. Returns { areas: [[from, to]], text } or null.
const NAMES_LABEL = 'Database names (CM Start Year "Fix names")';
function findSig(buf, sig, from, to) {
  const b = Buffer.from(sig, 'latin1');
  const i = Buffer.from(buf.buffer, buf.byteOffset, buf.length).indexOf(b, from);
  return i >= 0 && i < to ? i : -1;
}
function namesAreas(buf) {
  const areas = [];
  if (findSig(buf, 'CM Start Year names 1', 0x5d1070, 0x5d9214) >= 0) areas.push([0x5d1070, 0x5d9214]);
  const n2 = findSig(buf, 'CM Start Year names 2', 0x6dc000, Math.min(buf.length, 0x8dc000));
  if (n2 >= 0) {
    let e = n2 + 22;
    while (e < Math.min(buf.length, 0x8dc000) && !(buf[e] === 0 && buf[e - 1] === 0)) e++;
    areas.push([n2, e]);
  }
  return areas;
}

// per byte: label of what explains a changed byte. Catalog patches count byte by byte (a patch that is only
// partly in the exe still explains the bytes it put there).
function explain(buf) {
  const out = new Map(settings(buf));
  const states = cat.stateAll(buf);
  for (const p of cat.CATALOG) {
    if (states[p.id].state === 'off' || states[p.id].state === 'changed') continue;
    for (const r of p.runs) for (let i = 0; i < r.nw.length; i++) {
      const o = r.o + i;
      // a patch that is not whole in the exe can have the same byte by chance: a setting or a change of the Builder comes first
      if (r.old[i] !== r.nw[i] && o < buf.length && buf[o] === r.nw[i] && (states[p.id].state === 'on' || !out.has(o))) out.set(o, p.name);
    }
  }
  const areas = namesAreas(buf);
  for (const [a, b] of areas) for (let o = a; o < b; o++) if (!out.has(o)) out.set(o, NAMES_LABEL);
  return { labels: out, states, namesAreas: areas };
}

// what is in the way of a patch that cannot go in: the names of the changes at its places
function blockers(buf, p, labels) {
  const out = new Set();
  for (const r of p.runs) for (let i = 0; i < r.nw.length; i++) {
    const o = r.o + i;
    if (r.old[i] === r.nw[i] || o >= buf.length || buf[o] === r.old[i] || buf[o] === r.nw[i]) continue;
    if (labels.has(o) && labels.get(o) !== p.name) out.add(labels.get(o));
  }
  return [...out];
}

// An old start year of CM0102Patcher or of CM Start Year 2.8 and older: the game still reads no season before 1980 and starts
// the first qualifiers for 2004. Only when those numbers are the original ones ('' = nothing to say).
function seasonsNote(buf, orig) {
  const year = sy.currentYear(buf), still = sy.seasonSites(year).filter(([o, y]) => buf[o] === orig[o] && buf[o + 1] === orig[o + 1] && (buf[o] | (buf[o + 1] << 8)) !== y);
  if (!still.length) return '';
  const cure = ' CM Start Year 2.9 or newer puts it right: open this exe there, apply the same start year again and start a new game.';
  return 'The game starts in ' + year + (still.some(([o]) => o === sy.FIXTURES_FROM)
    ? ', but it still leaves out every season before 1980: no league match is played in them.'
    : ', but its first World Cup qualifiers are still those of 2004: there are none before.') + cure;
}

module.exports = { seasonsNote, explain, settings, blockers, NAMES_LABEL };
