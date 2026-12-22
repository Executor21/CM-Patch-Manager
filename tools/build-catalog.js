'use strict';
// Builds data/catalog.json: every patch this tool knows, as [file offset, old bytes, new bytes] edits.
// Sources: CM0102Patcher's own options (data/patches.json, from CM0102Patcher 2.33), the .patch files of
// the community (Patch Files folder, data/external_patch), and the settings that CM0102Patcher and
// CM Start Year write (explained, not managed here).
// usage: node tools/build-catalog.js <original cm0102.exe> <Patch Files dir>
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const [, , origPath, patchDir] = process.argv;
const orig = new Uint8Array(fs.readFileSync(origPath));
const sha = crypto.createHash('sha256').update(orig).digest('hex');
if (sha !== '0c78e7da6d0bcb4603fa179449bbe6d1b6b5e1c627a22c445d14d489bd9bff86') throw new Error('not the original 3.9.68 exe');
const P = require('../data/patches.json');
const pt = require('../src/core/patcher');
const hex = (a) => Buffer.from(a).toString('hex');
const pristine = (o, n) => { const out = new Uint8Array(n); for (let i = 0; i < n; i++) out[i] = o + i < orig.length ? orig[o + i] : 0; return out; };

// merge consecutive single-byte edits into runs
// bytes: [[off, old, new, oldInFile?]] ; a run has [off, old, new] or [off, old, new, oldInFile] when
// a .patch file lists other old bytes than the original exe has
function runs(bytes) {
  bytes.sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const [o, ov, nv, fv] of bytes) {
    const f = fv === undefined ? ov : fv;
    const last = out[out.length - 1];
    if (last && last.o + last.old.length === o && (f !== ov) === last.diff) { last.old.push(ov); last.nw.push(nv); last.fo.push(f); }
    else out.push({ o, old: [ov], nw: [nv], fo: [f], diff: f !== ov });
  }
  return out.map(r => r.diff ? [r.o, hex(r.old), hex(r.nw), hex(r.fo)] : [r.o, hex(r.old), hex(r.nw)]);
}
function fromLists(on, reverse) {
  const bytes = [];
  for (const [o, h] of on) {
    const nw = pt.hexBytes(h), old = pristine(o, nw.length);
    for (let i = 0; i < nw.length; i++) bytes.push([o + i, old[i], nw[i]]);
  }
  return runs(bytes);
}

const catalog = [];
// group of each patch in the list (the forum patches say theirs in the header line)
const GROUP = {
  'cp:colouredattributes': 'Screens and menus', 'cp:idlesensitivity': 'Game Speed', 'cp:showstarplayers': 'Screens and menus',
  'cp:showhiddenattributes': 'Screens and menus', 'cp:positionintacticsview': 'Screens and menus',
  'cp:disablesplashscreen': 'Start and system', 'cp:portable': 'Start and system', 'cp:disablecdremove': 'Start and system', 'cp:allowclosewindow': 'Start and system',
  'cp:sevensubs': 'Game rules', 'cp:jobsabroadboost': 'Game rules', 'cp:manageanyteam': 'Game rules', 'cp:disableunprotectedcontracts': 'Game rules',
  'cp:remove3playerlimit': 'Game rules', 'cp:hideprivatebids': 'Game rules', 'cp:tapaninewregencode': 'Game rules', 'cp:makeyourpotential200': 'Game rules',
  'cp:forceloadallplayers': 'Database and competitions',
  'cp:bugfixes': 'Bug fixes', 'cp:regenfixes': 'Bug fixes', 'cp:eurofix': 'Bug fixes', 'cp:worldcupfix': 'Bug fixes',
  'cp:spacemaker': 'Base code', 'cp:res': 'Base code',
  'pf:AI Squad Status Of Players In Contract': 'Game rules', 'pf:All Available Jobs Together': 'Screens and menus',
  'pf:Allow Very Old Players': 'Game rules', 'pf:Allow Very Young Players': 'Game rules', 'pf:Allow Young And Old Staff': 'Game rules',
  'pf:Assistant Pick IX Button': 'Screens and menus', 'pf:Clean Sheet Bonus for All Outfield Players': 'Economy and board',
  "pf:Display Quality Of Club's Facilities": 'Screens and menus', 'pf:Find Player Search - School - PA180U19': 'Screens and menus',
  'pf:Find Player Search - School - PA180U21': 'Screens and menus', 'pf:Global Continent Unlock for Tours': 'Game rules',
  'pf:Load All Competitions': 'Database and competitions', 'pf:Logos UpRight': 'Screens and menus', 'pf:Prevent the Board Cancelling Deals': 'Economy and board',
  'pf:Remove Print Buttons': 'Screens and menus', 'pf:Removes Control All Teams': 'Screens and menus', 'pf:Removes Control Reserve Team': 'Screens and menus',
  'pf:See My Attributes': 'Screens and menus', 'pf:Space to Continue': 'Screens and menus', 'pf:Two Independent Goalkeeper Kit Colors': 'Colours and kits',
};
const add = (e) => { e.group = e.group || GROUP[e.id] || 'Other'; catalog.push(e); };

// ---- CM0102Patcher options
const DESC = {
  colouredattributes: 'Colours the attribute numbers (red, yellow, green) in player screens.',
  idlesensitivity: 'Makes the game react to the mouse and keyboard while it is idle/continuing (idle sensitivity) in the screens it touches.',
  disablesplashscreen: 'Skips the splash screen at start.',
  sevensubs: 'Allows 7 substitutes on the bench instead of 5.',
  showstarplayers: 'Shows the star players (star marks) on screens.',
  jobsabroadboost: 'Makes it easier to get manager jobs abroad.',
  forceloadallplayers: 'Loads all players of the database at start of a game.',
  manageanyteam: 'Lets you manage any team (no reputation limit).',
  portable: 'Makes the exe portable: no registry key, no memory check, no mutex check, no admin requirement.',
  showhiddenattributes: 'Adds extra columns with hidden attributes to the player screens (needs the 2 MB added section).',
  bugfixes: 'Fixes known bugs of 3.9.68 (needs the 2 MB added section and Tapani\'s space maker).',
  disableunprotectedcontracts: 'Switches off unprotected contracts.',
  disablecdremove: 'Removes the "insert the CD" message.',
  positionintacticsview: 'Shows the position in the tactics condition view.',
  allowclosewindow: 'Lets you close the game window with the X button.',
  regenfixes: 'Fixes regen (newgen) problems.',
  remove3playerlimit: 'Removes the 3 foreign player limit of the UK.',
  hideprivatebids: 'Hides bids that are not public.',
  tapaninewregencode: 'Adds Tapani\'s new regen code (needs Tapani\'s space maker).',
  makeyourpotential200: 'Lets your own player potential grow (up to 200).',
};
for (const o of pt.OPTIONS) {
  let edits = fromLists(pt.onList(o), null);
  if (o.misc) {
    const m = pt.MISC[o.misc];
    const extra = m.map(([off, ov, nv]) => [off, ov, nv]);
    edits = runs([...edits.flatMap(([off, ov, nv]) => { const a = Buffer.from(ov, 'hex'), b = Buffer.from(nv, 'hex'); return [...a].map((x, i) => [off + i, x, b[i]]); }), ...extra]);
  }
  add({ id: 'cp:' + o.id, name: o.label, source: 'CM0102Patcher', desc: DESC[o.id] || '', edits,
    requires: [...(o.spacemaker ? ['cp:spacemaker'] : [])], needsExpanded: !!o.expand || edits.some(([off, h]) => off + h.length / 2 > orig.length) });
}
add({ id: 'cp:spacemaker', name: "Tapani's space maker", source: 'CM0102Patcher',
  desc: 'Frees code space in the game for other patches (bug fixes, regen code, higher resolution). Other patches need it.', edits: fromLists(P.tapanispacemaker), needsExpanded: false });
add({ id: 'cp:eurofix', name: "Tapani's Euro fix", source: 'CM0102Patcher',
  desc: 'Tapani\'s fix for the European Championship code (part of Tapani\'s exe).', edits: fromLists(P.tapanieurofix), needsExpanded: false });
add({ id: 'cp:worldcupfix', name: 'World Cup fix (before 2000)', source: 'CM0102Patcher',
  desc: 'Fixes the World Cup code for seasons before 2000 (used with an early start year).', edits: fromLists(P.fixworldcuppre2000), needsExpanded: false });
add({ id: 'cp:res', name: 'Screen resolution code (1280x800 base)', source: 'CM0102Patcher',
  desc: 'The code changes CM0102Patcher writes for any resolution other than 800x600 (the exact size is in a few more bytes).', edits: fromLists(P.to1280x800), needsExpanded: false, hidden: true });

// ---- .patch files
const pfile = require('../src/core/patchfile');
const parsePatch = pfile.parse;
const NOTES = {
  'AI Squad Status Of Players In Contract': 'The old bytes of this .patch file (00) are not the 3.9.68 code (0F 84 31 01 00 00): taking it out with the file would damage the code. This tool takes it out with the real original bytes.',
};
const files = new Map();
for (const dir of [patchDir, path.join(__dirname, '..', 'data', 'external_patch')]) {
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.patch') && !files.has(f)) files.set(f, path.join(dir, f));
}
const skip = new Set(['MakeExeRequireAdmin.patch']);   // = the "portable" option
for (const [f, p] of [...files].sort()) {
  if (skip.has(f)) continue;
  const bytes = parsePatch(fs.readFileSync(p, 'latin1'));
  const name = f.replace(/\.patch$/, '');
  let old = bytes.filter(([o, ov]) => (o < orig.length ? orig[o] : 0) !== ov).length;
  add({ id: 'pf:' + name, name, source: 'Patch file', file: f, desc: '', edits: runs(bytes.map(([o, ov, nv]) => [o, o < orig.length ? orig[o] : 0, nv, ov])),
    needsExpanded: bytes.some(([o]) => o >= orig.length), oldMismatch: old, note: [NOTES[name], bytes.dups ? 'The file lists ' + bytes.dups + ' lines for offsets that it already listed before (a table of other values, like colours). Only the first line of each offset is used.' : ''].filter(Boolean).join(' ') });
}
// .patch files that are not in the folders above (the community files the first version was built from) stay as they were
{
  let old = [];
  try { old = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'catalog.json'), 'utf8')); } catch (e) { /* none */ }
  for (const e of old) if (e.id.startsWith('pf:') && !catalog.some(c => c.id === e.id)) add(e);
}
// ---- settings of CM Start Year that are exe patches too (made with its own code, diffed against the original)
{
  const diffEdits = (fn) => {
    const b = new Uint8Array(orig.length); b.set(orig); fn(b);
    const bytes = [];
    for (let i = 0; i < b.length; i++) if (b[i] !== orig[i]) bytes.push([i, orig[i], b[i]]);
    return runs(bytes);
  };
  const S = 'CM Start Year';
  for (const [label, value] of [['0.5 Times', 20000], ['2 Times', 5000], ['4 Times', 2500], ['8 Times', 1250], ['20 Times', 500], ['200 Times', 50]])
    add({ id: 'sy:speed' + value, name: 'Game Speed ' + label, source: S, group: 'Game Speed', desc: '', edits: diffEdits(b => pt.setSpeed(b, value)), needsExpanded: false });
  add({ id: 'sy:nocd', name: 'No CD', source: S, group: 'Start And System', desc: '', edits: diffEdits(b => pt.applyNoCd(b)), needsExpanded: false });
  for (const [w, h] of pt.RESOLUTIONS) {
    if (w === 800 && h === 600) continue;
    add({ id: 'sy:res' + w + 'x' + h, name: 'Screen Resolution ' + w + 'x' + h, source: S, group: 'Screens And Menus', desc: '', edits: diffEdits(b => pt.setResolution(b, w, h)), needsExpanded: false });
  }
}
// ---- patches of agevak (tools/agevak/*.patch; github.com/agevak/CM0102, folder Patches)
{
  const AG = [
    ['PositioningMarkingRemoveMegaBoost', 'Positioning Marking Remove Mega Boost', 'Match Engine Fixes'],
    ['MarkingCap75Repatch', 'Marking Cap 75 Repatch', 'Match Engine Fixes'],
    ['InMatchAttributesRaw', 'In Match Attributes', 'Screens and menus'],
    ['NoManagerSacking', 'No Manager Sacking', 'Game rules'],
    ['NoPause', 'No Pause', 'Game Speed'],
    ['NoSubs', 'No Subs', 'For Testing'],
    ['NoAttributeChanges', 'No Attribute Changes', 'For Testing'],
    ['BenchmarkModeMinimal', 'Benchmark Mode Minimal', 'For Testing'],
    ['BenchmarkModeFull', 'Benchmark Mode Full', 'For Testing'],
  ];
  const NOTE = {
    InMatchAttributesRaw: 'The patch file was made for an exe that has Coloured Attributes and Show Hidden Attributes: it rewrites a part of their code, so both are put in first. Not tested in game by us.',
    NoSubs: 'The author says it works only while a new game is created, not in an old save.',
  };
  for (const [file, name, group] of AG) {
    const bytes = parsePatch(fs.readFileSync(path.join(__dirname, 'agevak', file + '.patch'), 'latin1'));
    const mism = bytes.filter(([o, ov]) => (o < orig.length ? orig[o] : 0) !== ov).length;
    add({ id: 'ag:' + file, name, source: 'Agevak', group, desc: '', edits: runs(bytes.map(([o, ov, nv]) => [o, o < orig.length ? orig[o] : 0, nv, ov])),
      needsExpanded: bytes.some(([o]) => o >= orig.length), oldMismatch: mism,
      note: [NOTE[file], mism && !/^(InMatchAttributesRaw|MarkingCap75Repatch)$/.test(file) ? 'The .patch file lists other old bytes than the original 3.9.68 has in ' + mism + ' places (it was made for another exe). This tool checks the original bytes.' : ''].filter(Boolean).join(' ') });
  }
}
// ---- patches read from the forum (tools/forum/forum-patches.txt)
{
  const hexs = (t) => t.trim().split(/\s+/).map(x => parseInt(x, 16));
  let cur = null;
  const flush = () => {
    if (!cur) return;
    const bytes = [];
    for (const l of cur.lines) {
      const [left, right] = l.split('->');
      const nw = hexs(right);
      const toks = left.trim().split(/\s+/);
      const o = parseInt(toks[0], 16);
      const old = toks.length > 1 ? hexs(toks.slice(1).join(' ')) : Array.from(pristine(o, nw.length));
      if (old.length !== nw.length) throw new Error('length: ' + cur.name + ' ' + l);
      old.forEach((ov, i) => bytes.push([o + i, o + i < orig.length ? orig[o + i] : 0, nw[i], ov]));
    }
    const mism = bytes.filter(b => b[1] !== b[3]).length;
    add({ id: 'fo:' + cur.name, name: cur.name, source: cur.source, desc: cur.desc, group: cur.group, edits: runs(bytes), needsExpanded: bytes.some(b => b[0] >= orig.length),
      note: [cur.fnote, mism ? 'The forum post lists other old bytes than the original 3.9.68 has in ' + mism + ' places (it was made for an exe that other patches changed). This tool checks the original bytes.' : ''].filter(Boolean).join(' ') });
    cur = null;
  };
  for (const line of fs.readFileSync(path.join(__dirname, 'forum', 'forum-patches.txt'), 'utf8').split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('# ')) continue;
    if (line.startsWith('## ')) { flush(); const [name, source, desc, group, fnote] = line.slice(3).split(' | '); cur = { name, source, desc, group, fnote, lines: [] }; }
    else cur.lines.push(line);
  }
  flush();
}
require('./finish-catalog').finish(catalog, orig);   // Rust v2.0 patches, descriptions, Title Case names
fs.writeFileSync(path.join(__dirname, '..', 'data', 'catalog.json'), JSON.stringify(catalog));
console.log(catalog.length, 'patches;', catalog.map(c => c.id + ':' + c.edits.length + (c.oldMismatch ? '!' + c.oldMismatch : '')).join(' '));
