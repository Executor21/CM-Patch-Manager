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
const add = (e) => catalog.push(e);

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
    add({ id: 'fo:' + cur.name, name: cur.name, source: cur.source, desc: cur.desc, edits: runs(bytes), needsExpanded: false,
      note: mism ? 'The forum post lists other old bytes than the original 3.9.68 has in ' + mism + ' places (it was made for an exe that other patches changed). This tool checks the original bytes.' : '' });
    cur = null;
  };
  for (const line of fs.readFileSync(path.join(__dirname, 'forum', 'forum-patches.txt'), 'utf8').split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('# ')) continue;
    if (line.startsWith('## ')) { flush(); const [name, source, desc] = line.slice(3).split(' | '); cur = { name, source, desc, lines: [] }; }
    else cur.lines.push(line);
  }
  flush();
}
fs.writeFileSync(path.join(__dirname, '..', 'data', 'catalog.json'), JSON.stringify(catalog));
console.log(catalog.length, 'patches;', catalog.map(c => c.id + ':' + c.edits.length + (c.oldMismatch ? '!' + c.oldMismatch : '')).join(' '));
