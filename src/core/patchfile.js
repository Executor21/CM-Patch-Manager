'use strict';
// .patch files: lines "0xOFFSET 0xOLD 0xNEW" (CM0102Patcher / community) or "OFFSET: OLD NEW" (hex, file offsets).
const pt = require('../cm0102-core/exe/core/patcher');
const hex = (a) => Buffer.from(a).toString('hex');

// A byte order mark at the start (read as UTF-8 or as latin1) is dropped, so it cannot hide the first line.
// An offset that a file lists more than once (the GK kit file lists a table of colours): the first line counts,
// bytes.dups says how many later lines were left out.
function parse(text) {
  const bytes = [], seen = new Set();
  bytes.dups = 0;
  for (const line of text.replace(/^(?:\uFEFF|\u00EF\u00BB\u00BF)/, '').split(/\r?\n/)) {
    const m = /^\s*(?:0x)?([0-9A-Fa-f]{1,8})\s*[: ]\s*(?:0x)?([0-9A-Fa-f]{1,2})\s+(?:0x)?([0-9A-Fa-f]{1,2})\s*$/.exec(line);
    if (!m) continue;
    const o = parseInt(m[1], 16);
    if (seen.has(o)) { bytes.dups++; continue; }
    seen.add(o);
    bytes.push([o, parseInt(m[2], 16), parseInt(m[3], 16)]);
  }
  return bytes;
}
// a catalog entry from the text of a .patch file; orig (optional) = the original exe, for the real old bytes
function toEntry(id, name, text, orig) {
  const bytes = parse(text);
  if (!bytes.length) throw new Error('No patch lines found in this file (expected lines like "0x47D33D 0x00 0x90").');
  bytes.sort((a, b) => a[0] - b[0]);
  const runs = [];
  for (const [o, fo, nv] of bytes) {
    const ov = orig ? (o < orig.length ? orig[o] : 0) : fo;
    const last = runs[runs.length - 1];
    const diff = fo !== ov;
    if (last && last.o + last.old.length === o && last.diff === diff) { last.old.push(ov); last.nw.push(nv); last.fo.push(fo); }
    else runs.push({ o, old: [ov], nw: [nv], fo: [fo], diff });
  }
  const edits = runs.map(r => r.diff ? [r.o, hex(r.old), hex(r.nw), hex(r.fo)] : [r.o, hex(r.old), hex(r.nw)]);
  return { id, name, source: 'Your patch file', desc: '', edits, needsExpanded: bytes.some(([o]) => o >= 0x6dc000), user: true,
    note: bytes.dups ? 'The file lists ' + bytes.dups + ' lines for offsets that it already listed before (a table of other values). Only the first line of each offset is used.' : '' };
}
// the text of a .patch file for a list of edits [{o, before, after}]
function toText(edits) {
  const lines = [];
  for (const e of edits) for (let i = 0; i < e.after.length; i++) {
    if ((e.before[i] || 0) === e.after[i]) continue;
    lines.push('0x' + (e.o + i).toString(16).toUpperCase().padStart(6, '0') + ' 0x' + (e.before[i] || 0).toString(16).toUpperCase().padStart(2, '0') + ' 0x' + e.after[i].toString(16).toUpperCase().padStart(2, '0'));
  }
  return lines.join('\r\n') + '\r\n';
}
module.exports = { parse, toEntry, toText };
